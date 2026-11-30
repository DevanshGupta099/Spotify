import TryCatch from "../utils/TryCatch.js";
import {
  fetchAudiusArtistProfile,
  fetchTrendingAudiusPlaylists,
  fetchTrendingAudiusTracks,
  importAudiusTrackToDb,
  searchAudiusTracks,
  syncAudiusCatalogToDb,
} from "../services/audiusService.js";
import { fetchTrackLyrics } from "../services/lyricsService.js";
import {
  fetchPodcastEpisodes,
  searchPodcasts,
} from "../services/podcastService.js";

/**
 * Fetch live trending tracks and curated playlists from the open-source Audius API.
 */
export const getTrendingDiscover = TryCatch(async (req, res) => {
  const genre = req.query.genre?.trim() || "";
  const time = ["week", "month", "year", "allTime"].includes(req.query.time)
    ? req.query.time
    : "week";
  const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 40);

  const [tracks, playlists] = await Promise.all([
    fetchTrendingAudiusTracks({ genre, time, limit }),
    fetchTrendingAudiusPlaylists({ time, limit: 4 }),
  ]);

  res.json({ tracks, playlists });
});

/**
 * Search free open-source music tracks live on Audius.
 */
export const searchDiscover = TryCatch(async (req, res) => {
  const query = req.query.q?.trim() || "";
  const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 40);

  if (!query) {
    return res.json({ tracks: [] });
  }

  const tracks = await searchAudiusTracks({ query, limit });
  res.json({ tracks });
});

/**
 * Sync trending tracks & playlists from Audius into MongoDB (admin only).
 */
export const syncDiscoverCatalog = TryCatch(async (req, res) => {
  const playlistLimit = Math.min(Math.max(Number(req.body?.playlistLimit) || 6, 1), 10);
  const trackLimit = Math.min(Math.max(Number(req.body?.trackLimit) || 12, 1), 30);
  const genre = req.body?.genre?.trim() || "";
  const multiGenre = Boolean(req.body?.multiGenre) || (!genre && req.body?.multiGenre !== false);

  const result = await syncAudiusCatalogToDb({
    playlistLimit,
    trackLimit,
    genre,
    multiGenre,
  });

  res.json({
    message: `Synced from Audius: +${result.albumsAdded} albums, +${result.songsAdded} songs`,
    ...result,
  });
});

/**
 * Import a single Audius track by ID into the MongoDB library (admin only).
 */
export const importDiscoverTrack = TryCatch(async (req, res) => {
  const { audiusId, albumId } = req.body;
  if (!audiusId?.trim()) {
    return res.status(400).json({ message: "audiusId is required" });
  }

  const { song, created } = await importAudiusTrackToDb(audiusId.trim(), albumId);

  res.status(created ? 201 : 200).json({
    message: created
      ? `"${song.title}" imported to library`
      : `"${song.title}" is already in the library`,
    song,
    created,
  });
});

/**
 * Fetch synchronized and plain lyrics for the active track via LRCLIB.
 */
export const getTrackLyrics = TryCatch(async (req, res) => {
  const title = req.query.title?.trim() || "";
  const artist = req.query.artist?.trim() || "";
  if (!title) {
    return res.status(400).json({ message: "Track title is required" });
  }

  const lyrics = await fetchTrackLyrics({ title, artist });
  res.json(lyrics);
});

/**
 * Search public podcasts via iTunes Search API.
 */
export const getPodcasts = TryCatch(async (req, res) => {
  const query = req.query.q?.trim() || "";
  const category = req.query.category?.trim() || "all";
  const limit = Math.min(Math.max(Number(req.query.limit) || 16, 1), 30);

  const podcasts = await searchPodcasts({ query, category, limit });
  res.json({ podcasts });
});

/**
 * Parse playable podcast episodes from an RSS feed URL.
 */
export const getPodcastEpisodes = TryCatch(async (req, res) => {
  const feedUrl = req.query.feedUrl?.trim() || "";
  const showTitle = req.query.title?.trim() || "Podcast";
  const showArtwork = req.query.artwork?.trim() || "";
  const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 40);

  if (!feedUrl) {
    return res.status(400).json({ message: "feedUrl query parameter is required" });
  }

  try {
    const data = await fetchPodcastEpisodes({
      feedUrl,
      showTitle,
      showArtwork,
      limit,
    });
    res.json(data);
  } catch (err) {
    res.status(400).json({ message: err.message || "Could not load podcast feed" });
  }
});

/**
 * Fetch live artist profile & tracks from Audius API.
 */
export const getDiscoverArtist = TryCatch(async (req, res) => {
  const name = req.query.name?.trim() || "";
  if (!name) {
    return res.status(400).json({ message: "Artist name is required" });
  }
  const artist = await fetchAudiusArtistProfile(name);
  res.json({ artist });
});
