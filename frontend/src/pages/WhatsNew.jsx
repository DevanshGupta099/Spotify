import React, { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import Layout from "../components/Layout";
import CoverImage from "../components/CoverImage";
import Footer from "../components/Footer";
import { SongData } from "../context/Song";
import { UserData } from "../context/User";
import { formatDuration } from "../utils/media";
import {
  FaCheckCircle,
  FaInfoCircle,
  FaPause,
  FaPlay,
  FaPlusCircle,
  FaPodcast,
  FaTimes,
} from "react-icons/fa";
import { MdQueueMusic } from "react-icons/md";

const WhatsNew = () => {
  const navigate = useNavigate();
  const { songs, selectedSong, isPlaying, playTrack, addToQueue } = SongData();
  const { user, isAuth, toggleLike } = UserData();

  const [tab, setTab] = useState("all"); // all | music | podcasts | following
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [tracks, setTracks] = useState([]);
  const [podcasts, setPodcasts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([
      axios
        .get("/api/discover/trending", { params: { time: "week", limit: 18 } })
        .catch(() => ({ data: { tracks: [] } })),
      axios
        .get("/api/discover/podcasts", { params: { category: "music", limit: 8 } })
        .catch(() => ({ data: { podcasts: [] } })),
    ])
      .then(([musicRes, podRes]) => {
        if (!active) return;
        setTracks(musicRes.data?.tracks || []);
        setPodcasts(podRes.data?.podcasts || []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const followedSet = new Set(
    (user?.followedArtists || []).map((a) => a.name?.trim().toLowerCase())
  );
  const followedCatalogTracks = (songs || []).filter((s) =>
    followedSet.has(s.singer?.trim().toLowerCase())
  );

  return (
    <Layout>
      <div className="max-w-4xl pb-6">
        {!bannerDismissed && (
          <div className="mb-5 flex items-center justify-between gap-3 rounded-xl bg-[#2563eb] px-4 py-2.5 text-xs font-medium text-white shadow-lg">
            <div className="flex items-center gap-2.5 min-w-0">
              <FaInfoCircle className="shrink-0" size={14} />
              <p className="truncate">
                Looking for the latest releases from creators you follow? Check the{" "}
                <button
                  onClick={() => navigate("/")}
                  className="font-bold underline hover:text-white/90"
                >
                  Music
                </button>{" "}
                or{" "}
                <button
                  onClick={() => navigate("/podcasts")}
                  className="font-bold underline hover:text-white/90"
                >
                  Podcasts
                </button>{" "}
                feed on Home.
              </p>
            </div>
            <button
              onClick={() => setBannerDismissed(true)}
              aria-label="Dismiss info banner"
              className="p-1 rounded-full hover:bg-black/20 shrink-0"
            >
              <FaTimes size={12} />
            </button>
          </div>
        )}

        <div className="mb-6">
          <h1 className="text-3xl font-extrabold mb-1">What&apos;s New</h1>
          <p className="text-sm text-gray-400">
            The latest releases from artists, playlists, and podcasts across Audius &amp; open feeds.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 mb-6">
          {[
            { id: "all", label: "All" },
            { id: "music", label: "Music" },
            { id: "podcasts", label: "Podcasts & Shows" },
            ...(followedSet.size > 0
              ? [{ id: "following", label: "Followed Artists" }]
              : []),
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
                tab === item.id
                  ? "bg-white text-black"
                  : "bg-[#232323] text-gray-200 hover:bg-[#303030]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex flex-col gap-3">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-24 rounded-xl bg-white/5 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {tab === "following" &&
              (followedCatalogTracks.length === 0 ? (
                <p className="text-sm text-gray-400 py-4">
                  No releases in your local catalog yet for artists you follow.
                </p>
              ) : (
                followedCatalogTracks.map((track) => {
                  const active = selectedSong === track._id && isPlaying;
                  const liked = Boolean(user?.likedSongs?.includes(track._id));
                  return (
                    <div
                      key={track._id}
                      className="flex flex-col gap-3 p-4 rounded-xl bg-[#181818]/75 hover:bg-[#242424] border border-white/5 transition"
                    >
                      <div className="flex items-center gap-4 min-w-0">
                        <CoverImage
                          src={track.thumbnail?.url}
                          mirrors={track.thumbnail?.mirrors}
                          alt={track.title}
                          className="w-16 h-16 rounded-lg object-cover shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <p
                            className={`font-bold text-sm md:text-base truncate ${
                              active ? "text-[#1ed760]" : "text-white"
                            }`}
                          >
                            {track.title}
                          </p>
                          <button
                            onClick={() =>
                              navigate(`/artist/${encodeURIComponent(track.singer)}`)
                            }
                            className="text-xs text-gray-300 hover:underline truncate block"
                          >
                            {track.singer}
                          </button>
                          <p className="text-[11px] text-gray-400 mt-1">
                            Followed Artist • {track.genre} • {formatDuration(track.duration)}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center justify-between pt-1">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => toggleLike(track._id)}
                            aria-label={liked ? "Unlike" : "Save"}
                            className={`p-1.5 rounded-full ${
                              liked ? "text-[#1ed760]" : "text-gray-400 hover:text-white"
                            }`}
                          >
                            {liked ? <FaCheckCircle size={17} /> : <FaPlusCircle size={17} />}
                          </button>
                          <button
                            onClick={() => addToQueue(track)}
                            title="Add to queue"
                            className="p-1.5 rounded-full text-gray-400 hover:text-white"
                          >
                            <MdQueueMusic size={18} />
                          </button>
                        </div>
                        <button
                          onClick={() => playTrack(track, followedCatalogTracks)}
                          aria-label={active ? "Pause" : "Play"}
                          className="w-9 h-9 rounded-full bg-white text-black flex items-center justify-center hover:scale-105 transition"
                        >
                          {active ? <FaPause size={12} /> : <FaPlay size={12} className="ml-0.5" />}
                        </button>
                      </div>
                    </div>
                  );
                })
              ))}

            {(tab === "all" || tab === "music") &&
              tracks.map((track) => {
                const runtimeId = `audius-${track.audiusId}`;
                const active = selectedSong === runtimeId && isPlaying;
                const matchedDb = (songs || []).find(
                  (s) => s.externalId === track.externalId
                );
                const liked = Boolean(
                  matchedDb && user?.likedSongs?.includes(matchedDb._id)
                );

                return (
                  <div
                    key={track.audiusId}
                    className="flex items-center justify-between gap-4 p-3 rounded-xl bg-[#181818]/70 hover:bg-[#242424] border border-white/5 transition"
                  >
                    <div className="flex items-center gap-4 min-w-0 flex-1">
                      <CoverImage
                        src={track.thumbnail?.url}
                        mirrors={track.thumbnail?.mirrors}
                        alt={track.title}
                        className="w-16 h-16 rounded-lg object-cover shrink-0"
                      />
                      <div className="min-w-0">
                        <p
                          className={`font-bold text-sm md:text-base truncate ${
                            active ? "text-[#1ed760]" : "text-white"
                          }`}
                        >
                          {track.title}
                        </p>
                        <button
                          onClick={() =>
                            navigate(`/artist/${encodeURIComponent(track.singer)}`)
                          }
                          className="text-xs text-gray-300 hover:underline truncate block"
                        >
                          {track.singer}
                        </button>
                        <p className="text-[11px] text-gray-400 mt-1">
                          Single • {track.genre} • {formatDuration(track.duration)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {isAuth && (
                        <button
                          onClick={() => toggleLike(matchedDb?._id || runtimeId)}
                          aria-label={liked ? "Unlike" : "Save"}
                          className={`p-2 rounded-full ${
                            liked
                              ? "text-[#1ed760]"
                              : "text-gray-400 hover:text-white"
                          }`}
                        >
                          {liked ? (
                            <FaCheckCircle size={17} />
                          ) : (
                            <FaPlusCircle size={17} />
                          )}
                        </button>
                      )}
                      <button
                        onClick={() => addToQueue(track)}
                        title="Add to queue"
                        className="p-2 rounded-full text-gray-400 hover:text-white"
                      >
                        <MdQueueMusic size={18} />
                      </button>
                      <button
                        onClick={() => playTrack(track, tracks)}
                        aria-label={active ? "Pause" : "Play"}
                        className="w-10 h-10 rounded-full bg-white text-black flex items-center justify-center hover:scale-105 transition"
                      >
                        {active ? (
                          <FaPause size={13} />
                        ) : (
                          <FaPlay size={13} className="ml-0.5" />
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}

            {(tab === "all" || tab === "podcasts") &&
              podcasts.map((pod) => (
                <div
                  key={pod.collectionId}
                  onClick={() =>
                    navigate(
                      `/podcasts?feedUrl=${encodeURIComponent(pod.feedUrl)}&title=${encodeURIComponent(pod.title)}&artwork=${encodeURIComponent(pod.artwork)}`
                    )
                  }
                  className="flex items-center justify-between gap-4 p-3 rounded-xl bg-[#181818]/70 hover:bg-[#242424] border border-white/5 cursor-pointer transition"
                >
                  <div className="flex items-center gap-4 min-w-0 flex-1">
                    <CoverImage
                      src={pod.artwork}
                      alt={pod.title}
                      className="w-16 h-16 rounded-lg object-cover shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="font-bold text-sm md:text-base truncate text-white">
                        {pod.title}
                      </p>
                      <p className="text-xs text-gray-300 truncate">
                        {pod.author}
                      </p>
                      <p className="text-[11px] text-[#1ed760] mt-1 flex items-center gap-1">
                        <FaPodcast size={10} />
                        <span>
                          Podcast • {pod.genre} ({pod.episodeCount} episodes)
                        </span>
                      </p>
                    </div>
                  </div>

                  <span className="px-3.5 py-1.5 rounded-full bg-white/10 text-xs font-bold text-white shrink-0">
                    Episodes
                  </span>
                </div>
              ))}
          </div>
        )}

        <Footer />
      </div>
    </Layout>
  );
};

export default WhatsNew;
