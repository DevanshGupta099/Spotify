import React, { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import Layout from "../components/Layout";
import HorizontalShelf from "../components/HorizontalShelf";
import CoverImage from "../components/CoverImage";
import PlaylistMosaic from "../components/PlaylistMosaic";
import AlbumItem from "../components/AlbumItem";
import SongItem from "../components/SongItem";
import Footer from "../components/Footer";
import { SongData } from "../context/Song";
import { UserData } from "../context/User";
import { getSeedColor } from "../utils/color";
import {
  FaBroadcastTower,
  FaChevronLeft,
  FaChevronRight,
  FaHeart,
  FaKeyboard,
  FaPause,
  FaPlay,
  FaPodcast,
  FaTimes,
} from "react-icons/fa";

const GETTING_STARTED_TIPS = [
  {
    step: "1. Start playing",
    title: "Search, browse and play your favourite artists and creators.",
    desc: "Pick any track, album, or radio station below — or explore trending Audius releases.",
    ctaLabel: "Search",
    actionType: "search",
    accent: "from-[#a18806] via-[#8d7404] to-[#5e4d03]",
  },
  {
    step: "2. Explore live indie audio",
    title: "Stream fresh independent music directly from Audius.",
    desc: "Switch genres anytime and import or like tracks straight into your library.",
    ctaLabel: "Explore Audius",
    actionType: "discover",
    accent: "from-[#1ed760] via-[#14b8a6] to-[#0284c7]",
  },
  {
    step: "3. Curate your library",
    title: "Build custom playlists & follow artists you love.",
    desc: "Every liked track, playlist, and followed artist syncs straight to your profile and sidebar.",
    ctaLabel: "Create playlist",
    actionType: "createPlaylist",
    accent: "from-[#f59e0b] via-[#ef4444] to-[#be185d]",
  },
  {
    step: "4. Lyrics & open podcasts",
    title: "Sing along with synced LRCLIB lyrics and listen to RSS podcasts.",
    desc: "Open the Lyrics view from the bottom bar or browse thousands of public podcast feeds.",
    ctaLabel: "Open Podcasts",
    actionType: "podcasts",
    accent: "from-[#7c3aed] via-[#6366f1] to-[#0ea5e9]",
  },
  {
    step: "5. Become a pro",
    title: "Press Ctrl + K or ? to explore keyboard shortcuts to boost your flow.",
    desc: "Control playback, seek, shuffle, like tracks, and search faster without leaving your keyboard.",
    ctaLabel: "View shortcuts",
    actionType: "shortcuts",
    accent: "from-[#1d4ed8] via-[#2563eb] to-[#0f172a]",
  },
];

const MIX_BACKGROUNDS = [
  "from-emerald-600/80 to-teal-950",
  "from-violet-600/80 to-indigo-950",
  "from-amber-600/80 to-orange-950",
  "from-rose-600/80 to-pink-950",
  "from-sky-600/80 to-blue-950",
];

const Home = () => {
  const {
    songs,
    albums,
    songLoading,
    selectedSong,
    isPlaying,
    playTrack,
    setShortcutsOpen,
    setCreatePlaylistOpen,
  } = SongData();
  const { user } = UserData();
  const navigate = useNavigate();

  const [selectedChip, setSelectedChip] = useState("All");
  const [tipIndex, setTipIndex] = useState(0);
  const [tipDismissed, setTipDismissed] = useState(false);
  const [hoverGlow, setHoverGlow] = useState("#1e293b");
  const [podcastState, setPodcastState] = useState({ loaded: false, items: [] });

  useEffect(() => {
    if (selectedChip !== "Podcasts" || podcastState.loaded) return;
    let active = true;
    axios
      .get("/api/discover/podcasts", { params: { category: "music", limit: 12 } })
      .then(({ data }) => {
        if (active) setPodcastState({ loaded: true, items: data.podcasts || [] });
      })
      .catch(() => {
        if (active) setPodcastState({ loaded: true, items: [] });
      });
    return () => {
      active = false;
    };
  }, [selectedChip, podcastState.loaded]);

  const podcasts = podcastState.items;
  const podcastsLoading = selectedChip === "Podcasts" && !podcastState.loaded;

  // Dynamic genre chips derived from MongoDB catalog
  const genreCounts = new Map();
  for (const s of songs || []) {
    const g = s.genre?.trim();
    if (g) genreCounts.set(g, (genreCounts.get(g) || 0) + 1);
  }
  const topGenres = Array.from(genreCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([g]) => g)
    .slice(0, 6);

  const primaryChips = ["All", "Music", "Following", "Podcasts", ...topGenres];

  const filteredByGenre =
    selectedChip === "All" || selectedChip === "Music"
      ? songs || []
      : (songs || []).filter(
          (s) => s.genre?.toLowerCase() === selectedChip.toLowerCase()
        );

  // Recently played tracks resolved from DB
  const recentSongs = [];
  for (const entry of user?.recentlyPlayed || []) {
    const songObj =
      typeof entry.song === "object" && entry.song?._id
        ? entry.song
        : (songs || []).find((s) => s._id === entry.song);
    if (songObj) recentSongs.push(songObj);
  }

  // Group unique artists dynamically for "Recommended Stations"
  const artistMap = new Map();
  for (const s of songs || []) {
    const artistName = s.singer?.trim();
    if (!artistName) continue;
    if (!artistMap.has(artistName)) {
      artistMap.set(artistName, {
        name: artistName,
        leadSong: s,
        tracks: [],
      });
    }
    artistMap.get(artistName).tracks.push(s);
  }
  const artistStations = Array.from(artistMap.values()).slice(0, 12);

  // Dynamic top mixes (curated from populated genres)
  const topMixes = topGenres
    .slice(0, 5)
    .map((genreName, idx) => {
      const tracks = (songs || []).filter(
        (s) => s.genre?.toLowerCase() === genreName.toLowerCase()
      );
      const artists = Array.from(new Set(tracks.map((t) => t.singer))).slice(0, 3);
      return {
        genreName,
        tracks,
        artists,
        cover: tracks[0]?.thumbnail,
        gradient: MIX_BACKGROUNDS[idx % MIX_BACKGROUNDS.length],
      };
    })
    .filter((m) => m.tracks.length >= 2);

  // Following tracks
  const followedSet = new Set(
    (user?.followedArtists || []).map((a) => a.name?.trim().toLowerCase())
  );
  const followingTracks = (songs || []).filter((s) =>
    followedSet.has(s.singer?.trim().toLowerCase())
  );

  // Quick-access top 8 grid (Liked Songs + up to 2 user playlists + top albums)
  const quickPlaylists = (user?.playlists || []).slice(0, 2);
  const quickAlbums = (albums || []).slice(0, Math.max(0, 7 - quickPlaylists.length));

  const currentTip = GETTING_STARTED_TIPS[tipIndex];

  const handleTipCta = () => {
    if (currentTip.actionType === "shortcuts") setShortcutsOpen(true);
    else if (currentTip.actionType === "createPlaylist") setCreatePlaylistOpen(true);
    else if (currentTip.actionType === "search") navigate("/search");
    else if (currentTip.actionType === "podcasts") navigate("/podcasts");
    else navigate("/discover");
  };

  const likedTracks = (songs || []).filter((s) =>
    user?.likedSongs?.includes(s._id)
  );
  const isLikedPlaying =
    isPlaying && likedTracks.some((t) => t._id === selectedSong);

  return (
    <Layout>
      {/* AMBIENT TOP GLOW */}
      <div
        className="-mx-4 md:-mx-6 -mt-4 px-4 md:px-6 pt-4 pb-2 transition-colors duration-500"
        style={{
          background: `linear-gradient(180deg, ${hoverGlow}55 0%, transparent 100%)`,
        }}
      >
        {/* FILTER CHIPS */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-4">
          {primaryChips.map((chip) => (
            <button
              key={chip}
              onClick={() => setSelectedChip(chip)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition ${
                selectedChip === chip
                  ? "bg-white text-black"
                  : "bg-white/10 text-gray-200 hover:bg-white/20"
              }`}
            >
              {chip}
            </button>
          ))}
        </div>

        {/* QUICK ACCESS 8-CARD GRID */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5 mb-7">
          <div
            onMouseEnter={() => setHoverGlow("#4c1d95")}
            onClick={() => navigate("/playlist")}
            className="h-14 rounded-md bg-white/[0.08] hover:bg-white/[0.16] flex items-center gap-3 overflow-hidden cursor-pointer transition group pr-2.5"
          >
            <div className="w-14 h-14 bg-gradient-to-br from-indigo-600 via-violet-500 to-teal-300 flex items-center justify-center shrink-0">
              <FaHeart className="text-white text-lg" />
            </div>
            <span className="font-bold text-sm truncate flex-1">Liked Songs</span>
            {likedTracks.length > 0 && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  playTrack(likedTracks[0], likedTracks);
                }}
                aria-label={isLikedPlaying ? "Pause Liked Songs" : "Play Liked Songs"}
                className={`w-9 h-9 rounded-full bg-[#1ed760] text-black flex items-center justify-center shadow-lg transition shrink-0 ${
                  isLikedPlaying
                    ? "opacity-100"
                    : "opacity-0 group-hover:opacity-100"
                }`}
              >
                {isLikedPlaying ? (
                  <FaPause size={12} />
                ) : (
                  <FaPlay size={12} className="ml-0.5" />
                )}
              </button>
            )}
          </div>

          {quickPlaylists.map((pl) => {
            const plTracks = (pl.songs || [])
              .map((id) => (songs || []).find((s) => s._id === id))
              .filter(Boolean);
            const isPlPlaying =
              isPlaying && plTracks.some((t) => t._id === selectedSong);

            return (
              <div
                key={`quick-pl-${pl._id}`}
                onMouseEnter={() => setHoverGlow(getSeedColor(pl.name))}
                onClick={() => navigate(`/playlist/${pl._id}`)}
                className="h-14 rounded-md bg-white/[0.08] hover:bg-white/[0.16] flex items-center gap-3 overflow-hidden cursor-pointer transition group pr-2.5"
              >
                <PlaylistMosaic tracks={plTracks} className="w-14 h-14" />
                <span className="font-bold text-sm truncate flex-1">{pl.name}</span>
                {plTracks.length > 0 && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      playTrack(plTracks[0], plTracks);
                    }}
                    aria-label={isPlPlaying ? "Pause" : `Play ${pl.name}`}
                    className={`w-9 h-9 rounded-full bg-[#1ed760] text-black flex items-center justify-center shadow-lg transition shrink-0 ${
                      isPlPlaying
                        ? "opacity-100"
                        : "opacity-0 group-hover:opacity-100"
                    }`}
                  >
                    {isPlPlaying ? (
                      <FaPause size={12} />
                    ) : (
                      <FaPlay size={12} className="ml-0.5" />
                    )}
                  </button>
                )}
              </div>
            );
          })}

          {quickAlbums.map((alb) => {
            const albumTracks = (songs || []).filter(
              (s) => (s.album?._id || s.album) === alb._id
            );
            const firstAlbumTrack = albumTracks[0];
            const isAlbumPlaying =
              isPlaying && albumTracks.some((t) => t._id === selectedSong);

            return (
              <div
                key={`quick-${alb._id}`}
                onMouseEnter={() => setHoverGlow(getSeedColor(alb.title))}
                onClick={() => navigate(`/album/${alb._id}`)}
                className="h-14 rounded-md bg-white/[0.08] hover:bg-white/[0.16] flex items-center gap-3 overflow-hidden cursor-pointer transition group pr-2.5"
              >
                <CoverImage
                  src={alb.thumbnail?.url}
                  mirrors={alb.thumbnail?.mirrors}
                  alt={alb.title}
                  className="w-14 h-14 object-cover shrink-0"
                />
                <span className="font-bold text-sm truncate flex-1">
                  {alb.title}
                </span>
                {firstAlbumTrack && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      playTrack(firstAlbumTrack, albumTracks);
                    }}
                    aria-label={isAlbumPlaying ? "Pause" : `Play ${alb.title}`}
                    className={`w-9 h-9 rounded-full bg-[#1ed760] text-black flex items-center justify-center shadow-lg transition shrink-0 ${
                      isAlbumPlaying
                        ? "opacity-100"
                        : "opacity-0 group-hover:opacity-100"
                    }`}
                  >
                    {isAlbumPlaying ? (
                      <FaPause size={12} />
                    ) : (
                      <FaPlay size={12} className="ml-0.5" />
                    )}
                  </button>
                )}
              </div>
            );
          })}
        </section>
      </div>

      {/* GETTING STARTED / BECOME A PRO INTERACTIVE BANNER */}
      {!tipDismissed && (selectedChip === "All" || selectedChip === "Music") && (
        <section className="mb-8">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xl font-bold tracking-tight">Getting started</h2>
            <div className="flex items-center gap-2">
              <button
                onClick={() =>
                  setTipIndex(
                    (i) =>
                      (i - 1 + GETTING_STARTED_TIPS.length) %
                      GETTING_STARTED_TIPS.length
                  )
                }
                aria-label="Previous tip"
                className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 text-gray-200 flex items-center justify-center transition"
              >
                <FaChevronLeft size={10} />
              </button>
              <button
                onClick={() =>
                  setTipIndex((i) => (i + 1) % GETTING_STARTED_TIPS.length)
                }
                aria-label="Next tip"
                className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 text-gray-200 flex items-center justify-center transition"
              >
                <FaChevronRight size={10} />
              </button>
              <button
                onClick={() => setTipDismissed(true)}
                aria-label="Dismiss getting started banner"
                className="text-xs text-gray-400 hover:text-white flex items-center gap-1 ml-1"
              >
                <FaTimes size={11} />
                <span>Hide</span>
              </button>
            </div>
          </div>

          <div
            className={`relative rounded-2xl p-5 md:p-6 bg-gradient-to-r ${currentTip.accent} overflow-hidden shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-5`}
          >
            <div className="max-w-xl">
              <p className="text-xs font-extrabold uppercase tracking-wider text-black/80 mb-1">
                {currentTip.step}
              </p>
              <h3 className="text-xl md:text-2xl font-extrabold text-white leading-snug mb-1.5">
                {currentTip.title}
              </h3>
              <p className="text-xs md:text-sm text-white/85 mb-4">
                {currentTip.desc}
              </p>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  onClick={handleTipCta}
                  className="px-4 py-2 rounded-full bg-white text-black font-bold text-xs hover:scale-105 transition flex items-center gap-1.5"
                >
                  {currentTip.actionType === "shortcuts" && <FaKeyboard size={12} />}
                  <span>{currentTip.ctaLabel}</span>
                </button>
                <button
                  onClick={() =>
                    setTipIndex((i) => (i + 1) % GETTING_STARTED_TIPS.length)
                  }
                  className="px-4 py-2 rounded-full bg-black/30 hover:bg-black/45 text-white font-semibold text-xs transition"
                >
                  Show more tips ({tipIndex + 1}/{GETTING_STARTED_TIPS.length})
                </button>
              </div>
            </div>

            <div className="hidden md:flex items-center gap-2 bg-black/25 backdrop-blur-md border border-white/15 rounded-xl px-4 py-3 text-xs text-white/90">
              <kbd className="px-2 py-1 rounded bg-black/40 font-mono">Ctrl</kbd>
              <span>+</span>
              <kbd className="px-2 py-1 rounded bg-black/40 font-mono">K</kbd>
              <span className="ml-1 text-white/80">Quick search</span>
            </div>
          </div>
        </section>
      )}

      {songLoading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
          {[1, 2, 3, 4, 5].map((n) => (
            <div key={n} className="h-56 rounded-xl bg-white/5 animate-pulse" />
          ))}
        </div>
      ) : selectedChip === "Podcasts" ? (
        /* INLINE PODCASTS DISCOVERY */
        <section className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-2xl font-bold flex items-center gap-2">
                <FaPodcast className="text-[#1ed760]" />
                <span>Podcasts & Shows</span>
              </h2>
              <p className="text-xs text-gray-400 mt-0.5">
                Real RSS shows powered by open iTunes Podcast Search
              </p>
            </div>
            <button
              onClick={() => navigate("/podcasts")}
              className="text-xs font-bold text-[#1ed760] hover:underline"
            >
              Open Podcast Hub →
            </button>
          </div>

          {podcastsLoading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="h-52 rounded-xl bg-white/5 animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {podcasts.map((pod) => (
                <button
                  key={pod.collectionId}
                  onClick={() =>
                    navigate(
                      `/podcasts?feedUrl=${encodeURIComponent(pod.feedUrl)}&title=${encodeURIComponent(pod.title)}&artwork=${encodeURIComponent(pod.artwork)}`
                    )
                  }
                  className="bg-[#181818] hover:bg-[#242424] p-3 rounded-xl text-left transition group"
                >
                  <CoverImage
                    src={pod.artwork}
                    alt={pod.title}
                    className="w-full aspect-square rounded-lg object-cover mb-2.5 group-hover:scale-105 transition"
                  />
                  <p className="font-semibold text-sm truncate text-white">
                    {pod.title}
                  </p>
                  <p className="text-xs text-gray-400 truncate mt-0.5">
                    {pod.author}
                  </p>
                </button>
              ))}
            </div>
          )}
        </section>
      ) : selectedChip === "Following" ? (
        /* FOLLOWING FEED */
        <section className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-2xl font-bold">Following</h2>
              <p className="text-xs text-gray-400 mt-0.5">
                Tracks from artists you follow ({user?.followedArtists?.length || 0})
              </p>
            </div>
            <button
              onClick={() => setSelectedChip("All")}
              className="text-xs font-semibold text-gray-400 hover:text-white"
            >
              Back to All
            </button>
          </div>

          {followingTracks.length === 0 ? (
            <div className="bg-[#181818] border border-white/10 rounded-xl p-8 text-center">
              <p className="text-sm text-gray-300 mb-3">
                Follow artists on any song or artist page to see their latest releases here.
              </p>
              <button
                onClick={() => navigate("/discover")}
                className="px-5 py-2 rounded-full bg-[#1ed760] text-black text-xs font-bold"
              >
                Explore Artists
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap gap-4">
              {followingTracks.map((track) => (
                <SongItem
                  key={track._id}
                  image={track.thumbnail?.url}
                  mirrors={track.thumbnail?.mirrors}
                  name={track.title}
                  singer={track.singer}
                  desc={track.description}
                  duration={track.duration}
                  id={track._id}
                  songObj={track}
                  trackList={followingTracks}
                />
              ))}
            </div>
          )}
        </section>
      ) : selectedChip !== "All" && selectedChip !== "Music" ? (
        /* FILTERED GENRE GRID */
        <section className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-2xl font-bold">{selectedChip} Tracks</h2>
            <button
              onClick={() => setSelectedChip("All")}
              className="text-xs font-semibold text-gray-400 hover:text-white"
            >
              Back to All
            </button>
          </div>
          <div className="flex flex-wrap gap-4">
            {filteredByGenre.map((track) => (
              <SongItem
                key={track._id}
                image={track.thumbnail?.url}
                mirrors={track.thumbnail?.mirrors}
                name={track.title}
                singer={track.singer}
                desc={track.description}
                duration={track.duration}
                id={track._id}
                songObj={track}
                trackList={filteredByGenre}
              />
            ))}
          </div>
        </section>
      ) : (
        <>
          {/* NEW RELEASES & FEATURED ALBUMS */}
          {albums?.length > 0 && (
            <HorizontalShelf
              title="New releases for you"
              subtitle="Brand new music & curated playlists from Audius"
              onShowAll={() => navigate("/discover")}
            >
              {albums.map((album) => (
                <AlbumItem
                  key={album._id}
                  image={album.thumbnail?.url}
                  mirrors={album.thumbnail?.mirrors}
                  name={album.title}
                  artist={album.artist}
                  desc={album.description}
                  id={album._id}
                />
              ))}
            </HorizontalShelf>
          )}

          {/* RECOMMENDED STATIONS (Spotify Radio Cards) */}
          {artistStations.length > 0 && (
            <HorizontalShelf
              title="Recommended Stations"
              subtitle="Non-stop music based on independent artists"
              onShowAll={() => navigate("/discover")}
            >
              {artistStations.map((station) => {
                const isStationPlaying =
                  isPlaying &&
                  station.tracks.some((t) => t._id === selectedSong);
                const radioAccent = getSeedColor(station.name);
                return (
                  <div
                    key={`station-${station.name}`}
                    onClick={() => navigate(`/artist/${encodeURIComponent(station.name)}`)}
                    className="w-[175px] sm:w-[185px] shrink-0 p-3 rounded-xl hover:bg-[#1f1f1f] transition cursor-pointer group"
                  >
                    <div
                      className="relative aspect-square rounded-lg overflow-hidden p-3 flex flex-col justify-between shadow-lg"
                      style={{
                        background: `linear-gradient(155deg, ${radioAccent} 0%, #161616 100%)`,
                      }}
                    >
                      <div className="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-widest text-white/90">
                        <span className="flex items-center gap-1">
                          <FaBroadcastTower size={10} />
                          Radio
                        </span>
                      </div>

                      <div className="flex justify-center my-1">
                        <CoverImage
                          src={station.leadSong.thumbnail?.url}
                          mirrors={station.leadSong.thumbnail?.mirrors}
                          alt={station.name}
                          className="w-24 h-24 rounded-full object-cover shadow-2xl border-2 border-white/25 group-hover:scale-105 transition"
                        />
                      </div>

                      <p className="text-xs font-extrabold text-white truncate">
                        {station.name}
                      </p>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          playTrack(station.leadSong, station.tracks);
                        }}
                        aria-label={`Play ${station.name} Radio`}
                        className={`absolute bottom-2 right-2 bg-[#1ed760] text-black w-10 h-10 rounded-full flex items-center justify-center shadow-xl transition ${
                          isStationPlaying
                            ? "opacity-100"
                            : "opacity-0 group-hover:opacity-100"
                        }`}
                      >
                        {isStationPlaying ? (
                          <FaPause size={12} />
                        ) : (
                          <FaPlay size={12} className="ml-0.5" />
                        )}
                      </button>
                    </div>

                    <p className="text-sm font-semibold text-white truncate mt-2.5">
                      {station.name} Radio
                    </p>
                    <p className="text-xs text-gray-400 truncate mt-0.5">
                      With {station.leadSong.genre || "Indie"} &amp; more
                    </p>
                  </div>
                );
              })}
            </HorizontalShelf>
          )}

          {/* RECENTS */}
          {recentSongs.length > 0 && (
            <HorizontalShelf
              title="Recents"
              subtitle="Jump right back in"
              onShowAll={() => navigate("/recents")}
            >
              {recentSongs.slice(0, 12).map((track) => (
                <SongItem
                  key={`recent-${track._id}`}
                  image={track.thumbnail?.url}
                  mirrors={track.thumbnail?.mirrors}
                  name={track.title}
                  singer={track.singer}
                  desc={track.description}
                  duration={track.duration}
                  id={track._id}
                  songObj={track}
                  trackList={recentSongs}
                />
              ))}
            </HorizontalShelf>
          )}

          {/* YOUR TOP MIXES */}
          {topMixes.length > 0 && (
            <HorizontalShelf
              title="Your top mixes"
              subtitle="Auto-curated mixes tailored to your catalog"
              onShowAll={() => setSelectedChip(topMixes[0].genreName)}
            >
              {topMixes.map((mix) => (
                <div
                  key={`mix-${mix.genreName}`}
                  onClick={() => playTrack(mix.tracks[0], mix.tracks)}
                  className="w-[175px] sm:w-[185px] shrink-0 p-3 rounded-xl hover:bg-[#1f1f1f] transition cursor-pointer group"
                >
                  <div className="relative aspect-square rounded-lg overflow-hidden shadow-lg">
                    <CoverImage
                      src={mix.cover?.url}
                      mirrors={mix.cover?.mirrors}
                      alt={mix.genreName}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                    />
                    <div
                      className={`absolute inset-0 bg-gradient-to-t ${mix.gradient} opacity-75`}
                    />
                    <div className="absolute bottom-3 left-3 right-3">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded bg-black/45 text-white">
                        Mix
                      </span>
                      <p className="text-base font-extrabold text-white mt-1 truncate">
                        {mix.genreName} Mix
                      </p>
                    </div>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        playTrack(mix.tracks[0], mix.tracks);
                      }}
                      aria-label={`Play ${mix.genreName} Mix`}
                      className="absolute bottom-2 right-2 bg-[#1ed760] text-black w-10 h-10 rounded-full flex items-center justify-center shadow-xl opacity-0 group-hover:opacity-100 transition"
                    >
                      <FaPlay size={12} className="ml-0.5" />
                    </button>
                  </div>

                  <p className="text-sm font-semibold text-white truncate mt-2.5">
                    {mix.genreName} Mix
                  </p>
                  <p className="text-xs text-gray-400 truncate mt-0.5">
                    {mix.artists.join(", ")}
                  </p>
                </div>
              ))}
            </HorizontalShelf>
          )}

          {/* TODAY'S BIGGEST HITS */}
          {songs?.length > 0 && (
            <HorizontalShelf
              title="Today's Biggest Hits"
              subtitle="Free open-source tracks synced to your library"
              onShowAll={() => navigate("/search")}
            >
              {songs.slice(0, 18).map((track) => (
                <SongItem
                  key={track._id}
                  image={track.thumbnail?.url}
                  mirrors={track.thumbnail?.mirrors}
                  name={track.title}
                  singer={track.singer}
                  desc={track.description}
                  duration={track.duration}
                  id={track._id}
                  songObj={track}
                  trackList={songs}
                />
              ))}
            </HorizontalShelf>
          )}

          {/* DYNAMIC GENRE SHELVES */}
          {topMixes.slice(0, 3).map((shelf) => (
            <HorizontalShelf
              key={shelf.genreName}
              title={`Top ${shelf.genreName}`}
              subtitle={`Best ${shelf.genreName} tracks in your catalog`}
              onShowAll={() => setSelectedChip(shelf.genreName)}
            >
              {shelf.tracks.slice(0, 15).map((track) => (
                <SongItem
                  key={`${shelf.genreName}-${track._id}`}
                  image={track.thumbnail?.url}
                  mirrors={track.thumbnail?.mirrors}
                  name={track.title}
                  singer={track.singer}
                  desc={track.description}
                  duration={track.duration}
                  id={track._id}
                  songObj={track}
                  trackList={shelf.tracks}
                />
              ))}
            </HorizontalShelf>
          ))}
        </>
      )}

      <Footer />
    </Layout>
  );
};

export default Home;
