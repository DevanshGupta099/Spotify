import React, { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import Layout from "../components/Layout";
import CoverImage from "../components/CoverImage";
import Footer from "../components/Footer";
import { SongData } from "../context/Song";
import { UserData } from "../context/User";
import { formatDuration } from "../utils/media";
import {
  FaCheck,
  FaCheckCircle,
  FaCompass,
  FaDownload,
  FaPause,
  FaPlay,
  FaPlusCircle,
  FaSyncAlt,
} from "react-icons/fa";
import { MdQueueMusic } from "react-icons/md";

const DISCOVER_GENRES = [
  "",
  "Electronic",
  "Hip-Hop/Rap",
  "Pop",
  "House",
  "Rock",
  "Lo-Fi",
  "R&B/Soul",
  "Ambient",
  "Jazz",
];

const Discover = () => {
  const navigate = useNavigate();
  const {
    songs,
    selectedSong,
    isPlaying,
    playTrack,
    addToQueue,
    syncAudiusCatalog,
    importAudiusTrack,
    loading,
  } = SongData();
  const { user, isAuth, toggleLike } = UserData();

  const [genre, setGenre] = useState("");
  const [tracks, setTracks] = useState([]);
  const [fetching, setFetching] = useState(true);
  const [importingId, setImportingId] = useState(null);

  useEffect(() => {
    let active = true;
    (async () => {
      setFetching(true);
      try {
        const { data } = await axios.get("/api/discover/trending", {
          params: { genre, limit: 24 },
        });
        if (active) {
          setTracks(data.tracks || []);
        }
      } catch (error) {
        if (active) {
          toast.error(
            error?.response?.data?.message || "Failed to load Audius catalog"
          );
        }
      } finally {
        if (active) setFetching(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [genre]);

  const importedExternalIds = new Set(
    (songs || []).map((s) => s.externalId).filter(Boolean)
  );

  const handleImport = async (track) => {
    setImportingId(track.audiusId);
    await importAudiusTrack(track.audiusId);
    setImportingId(null);
  };

  const handleSyncPack = async () => {
    await syncAudiusCatalog({ genre, playlistLimit: 3, trackLimit: 12 });
  };

  return (
    <Layout>
      <div className="pb-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
          <div>
            <div className="flex items-center gap-2 text-green-400 text-xs font-semibold uppercase tracking-wider mb-1">
              <FaCompass />
              <span>Powered by Audius Open Audio API</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-bold">
              Discover Free Independent Music
            </h1>
            <p className="text-gray-400 text-sm mt-1">
              Stream live trending tracks directly — zero hardcoded tracks.
            </p>
          </div>

          {user?.role === "admin" && (
            <button
              onClick={handleSyncPack}
              disabled={loading}
              className="flex items-center gap-2 bg-green-500 text-black font-bold text-xs px-4 py-2.5 rounded-full hover:bg-green-400 transition disabled:opacity-50"
            >
              <FaSyncAlt className={loading ? "animate-spin" : ""} />
              <span>
                {loading ? "Syncing..." : "Sync Trending Pack to Library"}
              </span>
            </button>
          )}
        </div>

        {/* GENRE FILTER BAR */}
        <div className="flex gap-2 overflow-x-auto pb-3 mb-5">
          {DISCOVER_GENRES.map((g) => (
            <button
              key={g || "all"}
              onClick={() => setGenre(g)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition ${
                genre === g
                  ? "bg-white text-black"
                  : "bg-[#232323] text-gray-300 hover:bg-[#303030]"
              }`}
            >
              {g || "All Trending"}
            </button>
          ))}
        </div>

        {fetching ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="h-24 rounded-xl bg-[#1c1c1c] animate-pulse"
              />
            ))}
          </div>
        ) : tracks.length === 0 ? (
          <p className="text-gray-400 text-sm">
            No live tracks returned for this genre right now.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {tracks.map((track) => {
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
                  className={`flex items-center gap-3 p-3 rounded-xl bg-[#181818] hover:bg-[#242424] transition group ${
                    active ? "ring-1 ring-[#1ed760] bg-[#1f2922]" : ""
                  }`}
                >
                  <div className="relative w-16 h-16 shrink-0">
                    <CoverImage
                      src={track.thumbnail?.url}
                      mirrors={track.thumbnail?.mirrors}
                      alt={track.title}
                      className="w-16 h-16 rounded-lg object-cover"
                    />
                    <button
                      onClick={() => playTrack(track, tracks)}
                      aria-label={active ? `Pause ${track.title}` : `Play ${track.title}`}
                      className={`absolute inset-0 flex items-center justify-center rounded-lg bg-black/55 text-white transition ${
                        active ? "opacity-100" : "opacity-0 group-hover:opacity-100"
                      }`}
                    >
                      {active ? (
                        <FaPause className="text-[#1ed760]" />
                      ) : (
                        <FaPlay />
                      )}
                    </button>
                  </div>

                  <div className="flex-1 min-w-0">
                    <p
                      className={`font-semibold text-sm truncate ${
                        active ? "text-[#1ed760]" : "text-white"
                      }`}
                    >
                      {track.title}
                    </p>
                    <button
                      onClick={() =>
                        track.singer &&
                        navigate(`/artist/${encodeURIComponent(track.singer)}`)
                      }
                      className="text-xs text-gray-400 hover:text-white hover:underline truncate block max-w-full text-left"
                    >
                      {track.singer}
                    </button>
                    <div className="flex items-center gap-2 mt-1 text-[11px] text-gray-500">
                      <span className="px-2 py-0.5 rounded bg-white/5 text-gray-300 truncate max-w-[110px]">
                        {track.genre}
                      </span>
                      <span className="tabular-nums">
                        {formatDuration(track.duration)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {isAuth && (
                      <button
                        onClick={() => toggleLike(matchedDb?._id || runtimeId)}
                        title={liked ? "Unlike" : "Save to Liked Songs"}
                        className={`p-2 rounded-full transition ${
                          liked
                            ? "text-[#1ed760]"
                            : "text-gray-400 hover:text-white hover:bg-white/10"
                        }`}
                      >
                        {liked ? <FaCheckCircle size={15} /> : <FaPlusCircle size={15} />}
                      </button>
                    )}

                    <button
                      onClick={() => addToQueue(track)}
                      title="Add to Queue"
                      className="p-2 rounded-full text-gray-400 hover:text-white hover:bg-white/10 transition"
                    >
                      <MdQueueMusic size={17} />
                    </button>

                    {user?.role === "admin" && (
                      <button
                        onClick={() => handleImport(track)}
                        disabled={isImported || importingId === track.audiusId}
                        title={
                          isImported
                            ? "Already in Library"
                            : "Import to Library"
                        }
                        className={`p-2 rounded-full transition ${
                          isImported
                            ? "text-[#1ed760] bg-[#1ed760]/10 cursor-default"
                            : "text-gray-300 hover:text-black hover:bg-[#1ed760]"
                        }`}
                      >
                        {isImported ? (
                          <FaCheck size={12} />
                        ) : (
                          <FaDownload size={12} />
                        )}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
        <Footer />
      </div>
    </Layout>
  );
};

export default Discover;
