import React, { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import axios from "axios";
import Layout from "../components/Layout";
import CoverImage from "../components/CoverImage";
import AlbumItem from "../components/AlbumItem";
import Footer from "../components/Footer";
import { SongData } from "../context/Song";
import { UserData } from "../context/User";
import { formatDuration, saveRecentSearchEntry } from "../utils/media";
import {
  FaCheck,
  FaCheckCircle,
  FaDownload,
  FaPause,
  FaPlay,
  FaPlusCircle,
  FaSearch,
} from "react-icons/fa";
import { MdQueueMusic } from "react-icons/md";

const BROWSE_CATEGORIES = [
  { title: "Music", query: "Electronic", bg: "from-[#e11d48] to-[#9f1239]" },
  { title: "Podcasts", route: "/podcasts", bg: "from-[#047857] to-[#064e3b]" },
  { title: "Live Events", route: "/discover", bg: "from-[#7c3aed] to-[#4c1d95]" },
  { title: "Made For You", route: "/", bg: "from-[#1d4ed8] to-[#1e3a8a]" },
  { title: "New Releases", route: "/whats-new", bg: "from-[#65a30d] to-[#3f6212]" },
  { title: "Electronic", query: "Electronic", bg: "from-[#0891b2] to-[#155e75]" },
  { title: "Hip-Hop", query: "Hip-Hop", bg: "from-[#ea580c] to-[#9a3412]" },
  { title: "Pop", query: "Pop", bg: "from-[#db2777] to-[#831843]" },
  { title: "House", query: "House", bg: "from-[#6d28d9] to-[#3b0764]" },
  { title: "Lo-Fi", query: "Lo-Fi", bg: "from-[#475569] to-[#1e293b]" },
  { title: "Rock", query: "Rock", bg: "from-[#dc2626] to-[#7f1d1d]" },
  { title: "Ambient", query: "Ambient", bg: "from-[#0d9488] to-[#134e4a]" },
  { title: "Jazz", query: "Jazz", bg: "from-[#ca8a04] to-[#713f12]" },
  { title: "Indie", query: "Indie", bg: "from-[#0284c7] to-[#0c4a6e]" },
  { title: "Mood", query: "Mood", bg: "from-[#c026d3] to-[#701a75]" },
  { title: "Party", query: "Party", bg: "from-[#9333ea] to-[#581c87]" },
  { title: "Decades", query: "Retro", bg: "from-[#b45309] to-[#78350f]" },
  { title: "Chill", query: "Chill", bg: "from-[#2563eb] to-[#1e40af]" },
  { title: "Workout", query: "Dance", bg: "from-[#e11d48] to-[#be123c]" },
  { title: "Gaming", query: "Synth", bg: "from-[#7e22ce] to-[#3b0764]" },
  { title: "Focus", query: "Focus", bg: "from-[#57534e] to-[#292524]" },
  { title: "Instrumental", query: "Instrumental", bg: "from-[#0f766e] to-[#115e59]" },
  { title: "Folk & Acoustic", query: "Acoustic", bg: "from-[#a16207] to-[#422006]" },
  { title: "Sleep", query: "Sleep", bg: "from-[#334155] to-[#0f172a]" },
];

const Search = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const query = searchParams.get("q") || "";
  const trimmed = query.trim();

  const {
    songs,
    albums,
    selectedSong,
    isPlaying,
    playTrack,
    addToQueue,
    importAudiusTrack,
  } = SongData();
  const { user, isAuth, toggleLike } = UserData();

  const [filterTab, setFilterTab] = useState("All");
  const [remoteState, setRemoteState] = useState({
    query: "",
    library: [],
    audius: [],
    podcasts: [],
    loading: false,
  });

  useEffect(() => {
    if (!trimmed) return;

    let active = true;
    const timer = setTimeout(async () => {
      setRemoteState((prev) => ({ ...prev, query: trimmed, loading: true }));
      try {
        const [dbRes, audiusRes, podcastRes] = await Promise.all([
          axios.get("/api/song/all", { params: { search: trimmed } }),
          axios
            .get("/api/discover/search", { params: { q: trimmed, limit: 15 } })
            .catch(() => ({ data: { tracks: [] } })),
          axios
            .get("/api/discover/podcasts", { params: { q: trimmed, limit: 6 } })
            .catch(() => ({ data: { podcasts: [] } })),
        ]);
        if (!active) return;
        setRemoteState({
          query: trimmed,
          library: dbRes.data || [],
          audius: audiusRes.data?.tracks || [],
          podcasts: podcastRes.data?.podcasts || [],
          loading: false,
        });
      } catch {
        if (active) {
          setRemoteState({
            query: trimmed,
            library: [],
            audius: [],
            podcasts: [],
            loading: false,
          });
        }
      }
    }, 280);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [trimmed]);

  const handleInputChange = (e) => {
    const val = e.target.value;
    if (val.trimStart()) {
      setSearchParams({ q: val }, { replace: true });
    } else {
      setSearchParams({}, { replace: true });
    }
  };

  const libraryResults =
    trimmed && remoteState.query === trimmed ? remoteState.library : [];
  const audiusResults =
    trimmed && remoteState.query === trimmed ? remoteState.audius : [];
  const podcastResults =
    trimmed && remoteState.query === trimmed ? remoteState.podcasts : [];

  const matchingAlbums = (() => {
    if (!trimmed) return [];
    const q = trimmed.toLowerCase();
    return (albums || []).filter(
      (a) =>
        a.title?.toLowerCase().includes(q) ||
        a.artist?.toLowerCase().includes(q)
    );
  })();

  const matchingArtists = (() => {
    if (!trimmed) return [];
    const q = trimmed.toLowerCase();
    const map = new Map();
    for (const t of [...libraryResults, ...audiusResults]) {
      if (t.singer?.toLowerCase().includes(q) && !map.has(t.singer)) {
        map.set(t.singer, { name: t.singer, image: t.thumbnail?.url || "" });
      }
    }
    return Array.from(map.values()).slice(0, 8);
  })();

  const searching =
    Boolean(trimmed) && (remoteState.loading || remoteState.query !== trimmed);

  const importedExternalIds = new Set(
    (songs || []).map((s) => s.externalId).filter(Boolean)
  );

  const topResult = libraryResults[0] || audiusResults[0] || null;
  const topSongsList = (libraryResults.length ? libraryResults : audiusResults).slice(0, 4);

  const rememberTrack = (track) => {
    if (!track?.title) return;
    saveRecentSearchEntry({
      id: `song-${track._id || track.audiusId || track.title}`,
      title: track.title,
      subtitle: `Song • ${track.singer || "Artist"}`,
      type: "song",
      image: track.thumbnail?.url || "",
      query: trimmed || track.title,
    });
  };

  return (
    <Layout>
      <div className="pb-6">
        {/* SEARCH INPUT (for mobile & direct access) */}
        <div className="relative mb-5 lg:hidden">
          <FaSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="What do you want to play?"
            value={query}
            onChange={handleInputChange}
            className="w-full pl-11 pr-4 py-3 rounded-full bg-[#242424] outline-none focus:ring-2 focus:ring-white/80 text-sm transition"
          />
        </div>

        {!trimmed ? (
          /* BROWSE ALL CATEGORIES (matches Spotify Browse All screen) */
          <section>
            <h1 className="text-2xl font-bold mb-5">Browse all</h1>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {BROWSE_CATEGORIES.map((cat, idx) => {
                const sampleCover = songs?.[idx % Math.max(1, songs.length)]?.thumbnail?.url;
                return (
                  <button
                    key={cat.title}
                    onClick={() => {
                      if (cat.route) navigate(cat.route);
                      else setSearchParams({ q: cat.query });
                    }}
                    className={`relative h-28 sm:h-32 rounded-xl bg-gradient-to-br ${cat.bg} p-4 text-left overflow-hidden hover:brightness-110 transition group shadow-lg`}
                  >
                    <span className="text-base sm:text-lg font-extrabold text-white relative z-10 block">
                      {cat.title}
                    </span>
                    {sampleCover && (
                      <CoverImage
                        src={sampleCover}
                        alt={cat.title}
                        className="w-16 h-16 sm:w-20 sm:h-20 rounded-lg object-cover absolute -bottom-2 -right-2 rotate-[24deg] shadow-2xl group-hover:scale-105 transition"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </section>
        ) : (
          <>
            {/* SEARCH FILTER PILLS */}
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar mb-6">
              {["All", "Songs", "Artists", "Albums", "Podcasts", "Live Audius"].map(
                (tab) => (
                  <button
                    key={tab}
                    onClick={() => setFilterTab(tab)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition ${
                      filterTab === tab
                        ? "bg-white text-black"
                        : "bg-white/10 text-gray-200 hover:bg-white/20"
                    }`}
                  >
                    {tab}
                  </button>
                )
              )}
            </div>

            {searching && (
              <p className="text-xs text-gray-400 mb-4">
                Searching library, Audius &amp; podcasts...
              </p>
            )}

            {/* TOP RESULT + SONGS HERO SPLIT */}
            {filterTab === "All" && topResult && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-8">
                <div className="lg:col-span-5">
                  <h2 className="text-xl font-bold mb-3">Top result</h2>
                  <div
                    onClick={() => {
                      rememberTrack(topResult);
                      playTrack(
                        topResult,
                        libraryResults.length ? libraryResults : audiusResults
                      );
                    }}
                    className="relative p-5 rounded-xl bg-[#181818] hover:bg-[#242424] transition cursor-pointer group h-[220px] flex flex-col justify-between"
                  >
                    <CoverImage
                      src={topResult.thumbnail?.url}
                      mirrors={topResult.thumbnail?.mirrors}
                      alt={topResult.title}
                      className="w-24 h-24 rounded-lg object-cover shadow-xl"
                    />
                    <div>
                      <h3 className="text-2xl font-extrabold truncate">
                        {topResult.title}
                      </h3>
                      <p className="text-xs text-gray-400 mt-1">
                        Song •{" "}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            if (topResult.singer) {
                              navigate(
                                `/artist/${encodeURIComponent(topResult.singer)}`
                              );
                            }
                          }}
                          className="text-white hover:underline font-semibold"
                        >
                          {topResult.singer}
                        </button>
                      </p>
                    </div>
                    <button
                      aria-label="Play top result"
                      className="absolute bottom-5 right-5 w-12 h-12 rounded-full bg-[#1ed760] text-black flex items-center justify-center shadow-2xl opacity-0 group-hover:opacity-100 translate-y-2 group-hover:translate-y-0 transition"
                    >
                      <FaPlay size={15} className="ml-0.5" />
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-7">
                  <h2 className="text-xl font-bold mb-3">Songs</h2>
                  <div className="flex flex-col gap-1">
                    {topSongsList.map((track) => {
                      const trackId = track._id || `audius-${track.audiusId}`;
                      const active = selectedSong === trackId && isPlaying;
                      const liked = Boolean(user?.likedSongs?.includes(trackId));
                      return (
                        <div
                          key={trackId}
                          onClick={() => {
                            rememberTrack(track);
                            playTrack(track, topSongsList);
                          }}
                          className="flex items-center justify-between gap-3 p-2 rounded-lg hover:bg-white/10 transition cursor-pointer group"
                        >
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            <CoverImage
                              src={track.thumbnail?.url}
                              mirrors={track.thumbnail?.mirrors}
                              alt={track.title}
                              className="w-10 h-10 rounded object-cover shrink-0"
                            />
                            <div className="min-w-0">
                              <p
                                className={`text-sm font-semibold truncate ${
                                  active ? "text-[#1ed760]" : "text-white"
                                }`}
                              >
                                {track.title}
                              </p>
                              <p className="text-xs text-gray-400 truncate">
                                {track.singer}
                              </p>
                            </div>
                          </div>
                          <div
                            className="flex items-center gap-2 shrink-0"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {isAuth && (
                              <button
                                onClick={() => toggleLike(trackId)}
                                className={`p-1.5 ${
                                  liked
                                    ? "text-[#1ed760]"
                                    : "text-gray-400 opacity-0 group-hover:opacity-100 hover:text-white"
                                }`}
                              >
                                {liked ? (
                                  <FaCheckCircle size={13} />
                                ) : (
                                  <FaPlusCircle size={13} />
                                )}
                              </button>
                            )}
                            <span className="text-xs text-gray-400 tabular-nums w-9 text-right">
                              {formatDuration(track.duration)}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* ARTISTS */}
            {(filterTab === "All" || filterTab === "Artists") &&
              matchingArtists.length > 0 && (
                <section className="mb-8">
                  <h2 className="text-xl font-bold mb-3">Artists</h2>
                  <div className="flex gap-4 overflow-x-auto no-scrollbar">
                    {matchingArtists.map((art) => (
                      <div
                        key={art.name}
                        onClick={() => {
                          saveRecentSearchEntry({
                            id: `artist-${art.name}`,
                            title: art.name,
                            subtitle: "Artist",
                            type: "artist",
                            image: art.image || "",
                            query: art.name,
                          });
                          navigate(`/artist/${encodeURIComponent(art.name)}`);
                        }}
                        className="w-40 shrink-0 p-3 rounded-xl bg-[#181818] hover:bg-[#242424] transition text-left cursor-pointer group relative"
                      >
                        <div className="relative mb-2.5">
                          <CoverImage
                            src={art.image}
                            alt={art.name}
                            className="w-full aspect-square rounded-full object-cover shadow-lg"
                          />
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              const artistTrack = [...libraryResults, ...audiusResults].find(
                                (t) => t.singer === art.name
                              );
                              if (artistTrack) playTrack(artistTrack);
                              else navigate(`/artist/${encodeURIComponent(art.name)}`);
                            }}
                            aria-label={`Play ${art.name}`}
                            className="absolute bottom-1 right-1 w-10 h-10 rounded-full bg-[#1ed760] text-black flex items-center justify-center shadow-xl opacity-0 group-hover:opacity-100 translate-y-1 group-hover:translate-y-0 transition"
                          >
                            <FaPlay size={12} className="ml-0.5" />
                          </button>
                        </div>
                        <p className="text-sm font-bold truncate text-white">
                          {art.name}
                        </p>
                        <p className="text-xs text-gray-400">Artist</p>
                      </div>
                    ))}
                  </div>
                </section>
              )}

            {/* ALBUMS */}
            {(filterTab === "All" || filterTab === "Albums") &&
              matchingAlbums.length > 0 && (
                <section className="mb-8">
                  <h2 className="text-xl font-bold mb-3">Albums</h2>
                  <div className="flex gap-4 overflow-x-auto no-scrollbar">
                    {matchingAlbums.map((alb) => (
                      <AlbumItem
                        key={alb._id}
                        id={alb._id}
                        image={alb.thumbnail?.url}
                        mirrors={alb.thumbnail?.mirrors}
                        name={alb.title}
                        artist={alb.artist}
                      />
                    ))}
                  </div>
                </section>
              )}

            {/* LIBRARY TRACKS */}
            {(filterTab === "All" || filterTab === "Songs") && (
              <section className="mb-8">
                <h2 className="text-lg font-bold mb-3">
                  In Library ({libraryResults.length})
                </h2>

                {!searching && libraryResults.length === 0 ? (
                  <p className="text-gray-400 text-sm">
                    No library tracks matched &quot;{query}&quot;.
                  </p>
                ) : (
                  <div className="flex flex-col gap-1.5">
                    {libraryResults.map((track) => {
                      const active = selectedSong === track._id && isPlaying;
                      return (
                        <div
                          key={track._id}
                          onClick={() => playTrack(track, libraryResults)}
                          className={`flex items-center justify-between p-2.5 rounded-xl hover:bg-white/10 transition group cursor-pointer ${
                            active ? "bg-[#1ed760]/10" : ""
                          }`}
                        >
                          <div className="flex items-center gap-3.5 min-w-0 flex-1">
                            <CoverImage
                              src={track.thumbnail?.url}
                              mirrors={track.thumbnail?.mirrors}
                              className="w-12 h-12 rounded-lg object-cover shrink-0"
                              alt={track.title}
                            />
                            <div className="min-w-0">
                              <p
                                className={`font-semibold text-sm truncate ${
                                  active ? "text-[#1ed760]" : "text-white"
                                }`}
                              >
                                {track.title}
                              </p>
                              <p className="text-xs text-gray-400 truncate">
                                {track.singer || "Unknown Artist"}
                                {track.album?.title ? ` • ${track.album.title}` : ""}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2.5 shrink-0">
                            <span className="hidden sm:inline text-xs text-gray-500 tabular-nums">
                              {formatDuration(track.duration)}
                            </span>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                addToQueue(track);
                              }}
                              title="Add to Queue"
                              className="p-2 rounded-full text-gray-400 hover:text-white hover:bg-white/10"
                            >
                              <MdQueueMusic size={17} />
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                playTrack(track, libraryResults);
                              }}
                              aria-label={active ? "Pause" : "Play"}
                              className="bg-[#1ed760] text-black p-2.5 rounded-full hover:scale-105 transition"
                            >
                              {active ? <FaPause size={12} /> : <FaPlay size={12} />}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {/* LIVE AUDIUS RESULTS */}
            {(filterTab === "All" || filterTab === "Live Audius") &&
              audiusResults.length > 0 && (
                <section className="mb-8">
                  <h2 className="text-lg font-bold mb-3">
                    Live Free Tracks from Audius ({audiusResults.length})
                  </h2>
                  <div className="flex flex-col gap-1.5">
                    {audiusResults.map((track) => {
                      const runtimeId = `audius-${track.audiusId}`;
                      const active = selectedSong === runtimeId && isPlaying;
                      const isImported = importedExternalIds.has(track.externalId);
                      const matchedDb = (songs || []).find(
                        (s) => s.externalId === track.externalId
                      );
                      const liked = Boolean(
                        matchedDb && user?.likedSongs?.includes(matchedDb._id)
                      );

                      return (
                        <div
                          key={track.audiusId}
                          onClick={() => playTrack(track, audiusResults)}
                          className="flex items-center justify-between p-2.5 rounded-xl bg-[#181818] hover:bg-[#242424] transition cursor-pointer"
                        >
                          <div className="flex items-center gap-3.5 min-w-0 flex-1">
                            <CoverImage
                              src={track.thumbnail?.url}
                              mirrors={track.thumbnail?.mirrors}
                              className="w-12 h-12 rounded-lg object-cover shrink-0"
                              alt={track.title}
                            />
                            <div className="min-w-0">
                              <p
                                className={`font-semibold text-sm truncate ${
                                  active ? "text-[#1ed760]" : "text-white"
                                }`}
                              >
                                {track.title}
                              </p>
                              <p className="text-xs text-gray-400 truncate">
                                {track.singer} • {track.genre}
                              </p>
                            </div>
                          </div>

                          <div
                            className="flex items-center gap-2 shrink-0"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {isAuth && (
                              <button
                                onClick={() => toggleLike(matchedDb?._id || runtimeId)}
                                title={liked ? "Unlike" : "Save to Liked Songs"}
                                className={`p-2 rounded-full ${
                                  liked
                                    ? "text-[#1ed760]"
                                    : "text-gray-400 hover:text-white"
                                }`}
                              >
                                {liked ? (
                                  <FaCheckCircle size={14} />
                                ) : (
                                  <FaPlusCircle size={14} />
                                )}
                              </button>
                            )}

                            <button
                              onClick={() => addToQueue(track)}
                              title="Add to Queue"
                              className="p-2 rounded-full text-gray-400 hover:text-white hover:bg-white/10"
                            >
                              <MdQueueMusic size={17} />
                            </button>

                            {user?.role === "admin" && (
                              <button
                                onClick={() => {
                                  if (!isImported) importAudiusTrack(track.audiusId);
                                }}
                                disabled={isImported}
                                title={isImported ? "Imported" : "Import to Library"}
                                className={`p-2 rounded-full ${
                                  isImported
                                    ? "text-[#1ed760]"
                                    : "text-gray-300 hover:bg-[#1ed760] hover:text-black"
                                }`}
                              >
                                {isImported ? (
                                  <FaCheck size={12} />
                                ) : (
                                  <FaDownload size={12} />
                                )}
                              </button>
                            )}

                            <button
                              onClick={() => playTrack(track, audiusResults)}
                              aria-label={active ? "Pause" : "Play"}
                              className="bg-[#1ed760] text-black p-2.5 rounded-full hover:scale-105 transition"
                            >
                              {active ? <FaPause size={12} /> : <FaPlay size={12} />}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

            {/* PODCASTS */}
            {(filterTab === "All" || filterTab === "Podcasts") &&
              podcastResults.length > 0 && (
                <section className="mb-8">
                  <h2 className="text-lg font-bold mb-3">Podcasts &amp; Shows</h2>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4">
                    {podcastResults.map((pod) => (
                      <button
                        key={pod.collectionId}
                        onClick={() =>
                          navigate(
                            `/podcasts?feedUrl=${encodeURIComponent(pod.feedUrl)}&title=${encodeURIComponent(pod.title)}&artwork=${encodeURIComponent(pod.artwork)}`
                          )
                        }
                        className="bg-[#181818] hover:bg-[#242424] p-3 rounded-xl text-left transition"
                      >
                        <CoverImage
                          src={pod.artwork}
                          alt={pod.title}
                          className="w-full aspect-square rounded-lg object-cover mb-2"
                        />
                        <p className="text-sm font-semibold truncate">{pod.title}</p>
                        <p className="text-xs text-gray-400 truncate">
                          {pod.author}
                        </p>
                      </button>
                    ))}
                  </div>
                </section>
              )}
          </>
        )}
      </div>

      <Footer />
    </Layout>
  );
};

export default Search;
