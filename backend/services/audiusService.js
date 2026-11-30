import { Album } from "../models/Albums.js";
import { Song } from "../models/Song.js";

const AUDIUS_BASE = process.env.AUDIUS_API_URL || "https://api.audius.co/v1";
const APP_NAME = process.env.AUDIUS_APP_NAME || "SpotifyWeb";

const DEFAULT_SYNC_GENRES = [
  "",
  "Electronic",
  "Hip-Hop/Rap",
  "Pop",
  "House",
  "Lo-Fi",
  "Rock",
  "Ambient",
];

const RELIABLE_CDN_HOSTS = [
  "https://creatornode.audius.co",
  "https://v.monophonic.digital",
  "https://audius-creator-10.theblueprint.xyz",
];

let initialSeedPromise = null;

/**
 * Extract ordered artwork candidate URLs (primary + mirrors + reliable gateways).
 */
export const buildArtworkCandidates = (artwork) => {
  if (!artwork || typeof artwork !== "object") return [];

  const primary =
    artwork["480x480"] || artwork["1000x1000"] || artwork["150x150"] || "";
  if (!primary) return [];

  const candidates = [];
  const seen = new Set();
  const pushUrl = (u) => {
    if (u && !seen.has(u)) {
      seen.add(u);
      candidates.push(u);
    }
  };

  let contentPath = "";
  try {
    contentPath = new URL(primary).pathname;
  } catch {
    contentPath = "";
  }

  // Prefer reliable hosts & explicit mirrors alongside the primary URL
  if (contentPath.startsWith("/content/")) {
    for (const host of RELIABLE_CDN_HOSTS) {
      pushUrl(`${host.replace(/\/+$/, "")}${contentPath}`);
    }
    if (Array.isArray(artwork.mirrors)) {
      for (const mirror of artwork.mirrors) {
        if (typeof mirror === "string" && mirror.startsWith("http")) {
          pushUrl(`${mirror.replace(/\/+$/, "")}${contentPath}`);
        }
      }
    }
  }

  pushUrl(primary);
  return candidates;
};

/**
 * Probe candidate artwork URLs quickly and pick the first working fast URL.
 */
export const resolveFastArtwork = async (artwork) => {
  const candidates = buildArtworkCandidates(artwork);
  if (candidates.length === 0) return { url: "", mirrors: [] };

  for (const candidate of candidates.slice(0, 4)) {
    try {
      const res = await fetch(candidate, {
        method: "HEAD",
        signal: AbortSignal.timeout(2200),
      });
      if (res.ok) {
        return {
          url: candidate,
          mirrors: candidates.filter((c) => c !== candidate),
        };
      }
    } catch {
      // Try next mirror
    }
  }

  return {
    url: candidates[0],
    mirrors: candidates.slice(1),
  };
};

/**
 * Perform a GET request against the Audius public REST API.
 */
const audiusFetch = async (path, params = {}) => {
  const url = new URL(`${AUDIUS_BASE}${path}`);
  url.searchParams.set("app_name", APP_NAME);

  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") {
      url.searchParams.set(key, String(value));
    }
  }

  const response = await fetch(url.toString(), {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(12000),
  });

  if (!response.ok) {
    throw new Error(`Audius API responded with HTTP ${response.status}`);
  }

  const payload = await response.json();
  return payload?.data;
};

/**
 * Normalize a raw Audius track object into a clean application shape.
 */
export const mapAudiusTrack = (track) => {
  if (!track || !track.id || !track.title || track.is_streamable === false) {
    return null;
  }

  const singer =
    track.user?.name?.trim() || track.user?.handle || "Independent Artist";
  const genre = track.genre?.trim() || "Music";
  const candidates = buildArtworkCandidates(track.artwork);

  return {
    audiusId: track.id,
    externalId: `audius-track-${track.id}`,
    title: track.title.trim(),
    singer,
    genre,
    duration: Number(track.duration) || 0,
    description:
      track.description?.trim() || `${genre} track by ${singer} via Audius`,
    rawArtwork: track.artwork,
    thumbnail: {
      id: "",
      url: candidates[0] || "",
      mirrors: candidates.slice(1),
    },
    audio: {
      id: "",
      url: `${AUDIUS_BASE}/tracks/${encodeURIComponent(track.id)}/stream?app_name=${encodeURIComponent(APP_NAME)}`,
    },
    source: "audius",
  };
};

/**
 * Fetch trending tracks directly from the Audius API.
 */
export const fetchTrendingAudiusTracks = async ({
  genre = "",
  time = "week",
  limit = 20,
} = {}) => {
  const data = await audiusFetch("/tracks/trending", { genre, time, limit });
  if (!Array.isArray(data)) return [];
  return data.map(mapAudiusTrack).filter(Boolean);
};

/**
 * Search free tracks on the Audius API.
 */
export const searchAudiusTracks = async ({ query, limit = 20 }) => {
  if (!query?.trim()) return [];
  const data = await audiusFetch("/tracks/search", {
    query: query.trim(),
    limit,
  });
  if (!Array.isArray(data)) return [];
  return data.map(mapAudiusTrack).filter(Boolean);
};

/**
 * Fetch trending playlists directly from the Audius API.
 */
export const fetchTrendingAudiusPlaylists = async ({
  time = "week",
  limit = 6,
} = {}) => {
  const data = await audiusFetch("/playlists/trending", { time, limit });
  if (!Array.isArray(data)) return [];

  return data
    .filter((p) => p && p.id && p.playlist_name)
    .map((playlist) => {
      const candidates = buildArtworkCandidates(playlist.artwork);
      return {
        audiusPlaylistId: playlist.id,
        externalId: `audius-playlist-${playlist.id}`,
        title: playlist.playlist_name.trim(),
        artist: playlist.user?.name?.trim() || "Audius Curators",
        description:
          playlist.description?.trim() ||
          `Curated playlist by ${playlist.user?.name?.trim() || "Audius"}`,
        rawArtwork: playlist.artwork,
        thumbnailUrl: candidates[0] || "",
        thumbnailMirrors: candidates.slice(1),
        tracks: Array.isArray(playlist.tracks)
          ? playlist.tracks.map(mapAudiusTrack).filter(Boolean)
          : [],
      };
    });
};

const upsertAlbumByExternalId = async ({
  externalId,
  title,
  description,
  artist,
  thumbnail,
}) => {
  const existing = await Album.findOne({ externalId });
  if (existing) {
    // Refresh thumbnail if missing or pointing at a slow unverified host
    if (
      thumbnail?.url &&
      (!existing.thumbnail?.url || existing.thumbnail.url !== thumbnail.url)
    ) {
      existing.thumbnail = { id: "", url: thumbnail.url, mirrors: thumbnail.mirrors || [] };
      await existing.save();
    }
    return { doc: existing, created: false };
  }

  const doc = await Album.create({
    title,
    description,
    artist,
    thumbnail: {
      id: "",
      url: thumbnail?.url || "",
      mirrors: thumbnail?.mirrors || [],
    },
    source: "audius",
    externalId,
  });
  return { doc, created: true };
};

const upsertTrackForAlbum = async (mappedTrack, albumId) => {
  const existing = await Song.findOne({ externalId: mappedTrack.externalId });
  if (existing) {
    if (
      mappedTrack.thumbnail?.url &&
      (!existing.thumbnail?.url ||
        existing.thumbnail.url !== mappedTrack.thumbnail.url)
    ) {
      existing.thumbnail = mappedTrack.thumbnail;
      await existing.save();
    }
    return { doc: existing, created: false };
  }

  try {
    const doc = await Song.create({
      title: mappedTrack.title,
      description: mappedTrack.description,
      singer: mappedTrack.singer,
      genre: mappedTrack.genre,
      duration: mappedTrack.duration,
      thumbnail: mappedTrack.thumbnail,
      audio: mappedTrack.audio,
      album: albumId,
      source: "audius",
      externalId: mappedTrack.externalId,
    });
    return { doc, created: true };
  } catch (err) {
    if (err?.code === 11000) {
      const concurrent = await Song.findOne({ externalId: mappedTrack.externalId });
      if (concurrent) return { doc: concurrent, created: false };
    }
    throw err;
  }
};

/**
 * Sync trending playlists and tracks from Audius into MongoDB without duplicates.
 */
export const syncAudiusCatalogToDb = async ({
  playlistLimit = 6,
  trackLimit = 15,
  genre = "",
  multiGenre = false,
} = {}) => {
  const targetGenres = multiGenre ? DEFAULT_SYNC_GENRES : [genre];

  const [playlists, ...genreResults] = await Promise.all([
    fetchTrendingAudiusPlaylists({ limit: playlistLimit }),
    ...targetGenres.map((g) =>
      fetchTrendingAudiusTracks({ genre: g, limit: trackLimit }).catch(() => [])
    ),
  ]);

  let albumsAdded = 0;
  let songsAdded = 0;

  for (const pl of playlists) {
    if (!pl.tracks.length) continue;

    const resolvedPlThumb = pl.rawArtwork
      ? await resolveFastArtwork(pl.rawArtwork)
      : { url: pl.tracks[0]?.thumbnail?.url || "", mirrors: pl.tracks[0]?.thumbnail?.mirrors || [] };

    const { doc: albumDoc, created } = await upsertAlbumByExternalId({
      externalId: pl.externalId,
      title: pl.title,
      description: pl.description,
      artist: pl.artist,
      thumbnail: resolvedPlThumb,
    });
    if (created) albumsAdded += 1;

    const tracksSlice = pl.tracks.slice(0, 8);
    const resolvedTracks = await Promise.all(
      tracksSlice.map(async (track) => {
        const fastThumb = track.rawArtwork
          ? await resolveFastArtwork(track.rawArtwork)
          : track.thumbnail;
        return { ...track, thumbnail: { id: "", ...fastThumb } };
      })
    );

    for (const track of resolvedTracks) {
      const res = await upsertTrackForAlbum(track, albumDoc._id);
      if (res.created) songsAdded += 1;
    }
  }

  for (let i = 0; i < targetGenres.length; i++) {
    const g = targetGenres[i];
    const tracks = genreResults[i] || [];
    if (!tracks.length) continue;

    const externalId = g
      ? `audius-trending-${g.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`
      : "audius-trending-weekly";

    const firstFastThumb = tracks[0]?.rawArtwork
      ? await resolveFastArtwork(tracks[0].rawArtwork)
      : tracks[0]?.thumbnail;

    const { doc: genreAlbum, created } = await upsertAlbumByExternalId({
      externalId,
      title: g ? `${g} Mix` : "Audius Weekly Hits",
      description: g
        ? `Free trending ${g} tracks streamed live from Audius`
        : "Free trending tracks curated from the open Audius catalog",
      artist: "Audius Mixes",
      thumbnail: firstFastThumb,
    });
    if (created) albumsAdded += 1;

    const resolvedGenreTracks = await Promise.all(
      tracks.map(async (track) => {
        const fastThumb = track.rawArtwork
          ? await resolveFastArtwork(track.rawArtwork)
          : track.thumbnail;
        return { ...track, thumbnail: { id: "", ...fastThumb } };
      })
    );

    for (const track of resolvedGenreTracks) {
      const res = await upsertTrackForAlbum(track, genreAlbum._id);
      if (res.created) songsAdded += 1;
    }
  }

  const [totalAlbums, totalSongs] = await Promise.all([
    Album.countDocuments(),
    Song.countDocuments(),
  ]);

  return { albumsAdded, songsAdded, totalAlbums, totalSongs };
};

/**
 * Fetch a single track by ID from Audius API and import it into MongoDB.
 */
export const importAudiusTrackToDb = async (
  audiusTrackId,
  targetAlbumId = null
) => {
  const rawTrack = await audiusFetch(
    `/tracks/${encodeURIComponent(audiusTrackId)}`
  );
  const mapped = mapAudiusTrack(rawTrack);

  if (!mapped) {
    throw new Error("Track is unavailable or not streamable on Audius");
  }

  const fastThumb = mapped.rawArtwork
    ? await resolveFastArtwork(mapped.rawArtwork)
    : mapped.thumbnail;
  const enriched = {
    ...mapped,
    thumbnail: { id: "", ...fastThumb },
  };

  let albumDoc = null;
  if (targetAlbumId) {
    albumDoc = await Album.findById(targetAlbumId);
  }

  if (!albumDoc) {
    const res = await upsertAlbumByExternalId({
      externalId: "audius-community-imports",
      title: "Community Discoveries",
      description: "Free tracks imported from the Audius Open Audio library",
      artist: "Audius Artists",
      thumbnail: enriched.thumbnail,
    });
    albumDoc = res.doc;
  }

  const { doc: song, created } = await upsertTrackForAlbum(
    enriched,
    albumDoc._id
  );
  const populated = await Song.findById(song._id).populate("album");

  return { song: populated, created };
};

/**
 * Automatically populate a rich multi-genre catalog from Audius on startup
 * when the database has fewer than 60 songs or missing/unverified album mirrors.
 */
export const ensureInitialCatalog = async () => {
  if (initialSeedPromise) return initialSeedPromise;

  initialSeedPromise = (async () => {
    try {
      const [existingSongs, needsMirrorUpgrade] = await Promise.all([
        Song.countDocuments(),
        Album.exists({ "thumbnail.url": /zeogrid/i }),
      ]);

      if (existingSongs >= 60 && !needsMirrorUpgrade) return;

      console.log(
        "Expanding catalog & verifying artwork mirrors via Audius API..."
      );
      const summary = await syncAudiusCatalogToDb({
        playlistLimit: 6,
        trackLimit: 12,
        multiGenre: true,
      });
      console.log(
        `Audius catalog ready: +${summary.albumsAdded} albums (total ${summary.totalAlbums}), +${summary.songsAdded} songs (total ${summary.totalSongs})`
      );
    } catch (error) {
      console.warn("Initial Audius sync skipped:", error.message);
    } finally {
      initialSeedPromise = null;
    }
  })();

  return initialSeedPromise;
};

/**
 * Fetch artist profile metadata and top tracks from Audius by artist name.
 */
export const fetchAudiusArtistProfile = async (artistName) => {
  if (!artistName?.trim()) return null;
  try {
    const users = await audiusFetch("/users/search", {
      query: artistName.trim(),
      limit: 3,
    });
    if (!Array.isArray(users) || users.length === 0) return null;

    const normalized = artistName.trim().toLowerCase();
    const matched =
      users.find((u) => u.name?.trim().toLowerCase() === normalized) || users[0];

    const avatarCandidates = buildArtworkCandidates(matched.profile_picture);
    const coverCandidates = buildArtworkCandidates(matched.cover_photo);

    const rawTracks = await audiusFetch(
      `/users/${encodeURIComponent(matched.id)}/tracks`,
      { limit: 15 }
    ).catch(() => []);

    return {
      audiusUserId: matched.id,
      name: matched.name?.trim() || artistName.trim(),
      handle: matched.handle || "",
      bio: matched.bio?.trim() || "",
      location: matched.location?.trim() || "",
      isVerified: Boolean(matched.is_verified),
      followerCount: Number(matched.follower_count) || 0,
      trackCount: Number(matched.track_count) || 0,
      avatar: avatarCandidates[0] || "",
      avatarMirrors: avatarCandidates.slice(1),
      cover: coverCandidates[0] || "",
      tracks: Array.isArray(rawTracks)
        ? rawTracks.map(mapAudiusTrack).filter(Boolean)
        : [],
    };
  } catch {
    return null;
  }
};
