import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import Layout from "../components/Layout";
import CoverImage from "../components/CoverImage";
import Footer from "../components/Footer";
import { UserData } from "../context/User";
import { SongData } from "../context/Song";
import { formatDateGroupLabel, formatDuration } from "../utils/media";
import {
  FaChevronDown,
  FaChevronUp,
  FaHistory,
  FaPause,
  FaPlay,
  FaTrash,
} from "react-icons/fa";

const Recents = () => {
  const navigate = useNavigate();
  const { user, clearRecentlyPlayed } = UserData();
  const { songs, selectedSong, isPlaying, playTrack } = SongData();
  const [collapsedDates, setCollapsedDates] = useState({});

  const toggleDateCollapse = (dateLabel) => {
    setCollapsedDates((prev) => ({ ...prev, [dateLabel]: !prev[dateLabel] }));
  };

  const grouped = (() => {
    const groups = new Map();
    const resolvedList = [];

    for (const entry of user?.recentlyPlayed || []) {
      const songObj =
        typeof entry.song === "object" && entry.song?._id
          ? entry.song
          : (songs || []).find((s) => s._id === entry.song);
      if (!songObj) continue;

      resolvedList.push(songObj);
      const label = formatDateGroupLabel(entry.playedAt);
      if (!groups.has(label)) groups.set(label, []);
      groups.get(label).push({ song: songObj, playedAt: entry.playedAt });
    }

    return {
      sections: Array.from(groups.entries()),
      allTracks: resolvedList,
    };
  })();

  return (
    <Layout>
      <div className="max-w-4xl pb-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div className="flex items-center gap-3">
            <FaHistory className="text-[#1ed760]" size={22} />
            <div>
              <h1 className="text-3xl font-extrabold">Recents</h1>
              <p className="text-xs text-gray-400">
                Your complete recently played listening timeline
              </p>
            </div>
          </div>
          {grouped.sections.length > 0 && (
            <button
              onClick={clearRecentlyPlayed}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-red-500/20 hover:text-red-300 text-xs font-semibold text-gray-300 transition"
            >
              <FaTrash size={11} />
              <span>Clear history</span>
            </button>
          )}
        </div>

        {grouped.sections.length === 0 ? (
          <div className="bg-[#181818] border border-white/5 rounded-2xl p-8 text-center">
            <p className="text-sm text-gray-300 mb-3">
              No listening history recorded yet. Play any song to start tracking!
            </p>
            <button
              onClick={() => navigate("/")}
              className="px-5 py-2 rounded-full bg-[#1ed760] text-black text-xs font-bold"
            >
              Browse Music
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-7">
            {grouped.sections.map(([dateLabel, items]) => {
              const isCollapsed = Boolean(collapsedDates[dateLabel]);
              const dayTracks = items.map((item) => item.song);
              const leadTrack = dayTracks[0];
              return (
                <section key={dateLabel}>
                  <h2 className="text-lg font-bold mb-3">{dateLabel}</h2>

                  {/* DAY GROUP SUMMARY HEADER CARD */}
                  <div
                    onClick={() => toggleDateCollapse(dateLabel)}
                    className="flex items-center justify-between gap-4 p-3 mb-2 rounded-xl bg-[#181818] hover:bg-[#222222] border border-white/5 cursor-pointer transition"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <CoverImage
                        src={leadTrack?.thumbnail?.url}
                        mirrors={leadTrack?.thumbnail?.mirrors}
                        alt={dateLabel}
                        className="w-12 h-12 rounded-lg object-cover shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-white truncate">
                          {leadTrack?.album?.title || leadTrack?.singer || "Listening session"}
                        </p>
                        <p className="text-xs text-gray-400">
                          {items.length} {items.length === 1 ? "song" : "songs"} played
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (leadTrack) playTrack(leadTrack, dayTracks);
                        }}
                        aria-label={`Play ${dateLabel} session`}
                        className="w-9 h-9 rounded-full bg-[#1ed760] text-black flex items-center justify-center hover:scale-105 transition"
                      >
                        <FaPlay size={11} className="ml-0.5" />
                      </button>
                      <span className="p-2 text-gray-400">
                        {isCollapsed ? <FaChevronDown size={12} /> : <FaChevronUp size={12} />}
                      </span>
                    </div>
                  </div>

                  {!isCollapsed && (
                    <div className="flex flex-col gap-1 pl-2 border-l border-white/10">
                      {items.map(({ song: track, playedAt }) => {
                        const active = selectedSong === track._id && isPlaying;
                        return (
                          <div
                            key={`${track._id}-${playedAt}`}
                            onClick={() => playTrack(track, grouped.allTracks)}
                            className="flex items-center justify-between gap-4 p-2.5 rounded-xl hover:bg-white/10 cursor-pointer transition group"
                          >
                            <div className="flex items-center gap-3.5 min-w-0 flex-1">
                              <div className="relative w-11 h-11 shrink-0">
                                <CoverImage
                                  src={track.thumbnail?.url}
                                  mirrors={track.thumbnail?.mirrors}
                                  alt={track.title}
                                  className="w-11 h-11 rounded-lg object-cover"
                                />
                                <div
                                  className={`absolute inset-0 rounded-lg bg-black/55 flex items-center justify-center transition ${
                                    active
                                      ? "opacity-100"
                                      : "opacity-0 group-hover:opacity-100"
                                  }`}
                                >
                                  {active ? (
                                    <FaPause className="text-[#1ed760]" size={13} />
                                  ) : (
                                    <FaPlay className="text-white ml-0.5" size={13} />
                                  )}
                                </div>
                              </div>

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
                                  {track.album?.title ? ` • ${track.album.title}` : ""}
                                </p>
                              </div>
                            </div>

                            <span className="text-xs text-gray-400 tabular-nums shrink-0">
                              {formatDuration(track.duration)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        )}

        <Footer />
      </div>
    </Layout>
  );
};

export default Recents;
