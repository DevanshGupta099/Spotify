import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Layout from "../components/Layout";
import CoverImage from "../components/CoverImage";
import { SongData } from "../context/Song";
import { UserData } from "../context/User";
import { assets } from "../assets/assets";
import { extractDominantColor } from "../utils/color";
import {
  formatDuration,
  formatTotalDuration,
  shuffleArray,
} from "../utils/media";
import {
  FaCheckCircle,
  FaClock,
  FaPause,
  FaPlay,
  FaPlus,
  FaPlusCircle,
  FaRandom,
} from "react-icons/fa";
import { MdQueueMusic } from "react-icons/md";

const Album = () => {
  const {
    fetchAlbumSong,
    albumSong,
    albumData,
    albumLoading,
    selectedSong,
    isPlaying,
    playTrack,
    addToQueue,
  } = SongData();

  const { user, isAuth, toggleLike, addSongToPlaylist } = UserData();
  const { id } = useParams();
  const navigate = useNavigate();
  const [openMenuFor, setOpenMenuFor] = useState(null);
  const [heroColor, setHeroColor] = useState("#064e3b");

  useEffect(() => {
    if (id) fetchAlbumSong(id);
  }, [id, fetchAlbumSong]);

  useEffect(() => {
    if (!albumData) return;
    extractDominantColor(albumData.thumbnail?.url, albumData.title).then(
      setHeroColor
    );
  }, [albumData]);

  const isThisAlbumPlaying =
    isPlaying && albumSong.some((t) => t._id === selectedSong);

  const playAlbum = () => {
    if (!albumSong.length) return;
    const active = albumSong.find((t) => t._id === selectedSong) || albumSong[0];
    playTrack(active, albumSong);
  };

  const shuffleAlbum = () => {
    if (!albumSong.length) return;
    const shuffled = shuffleArray(albumSong);
    playTrack(shuffled[0], shuffled);
  };

  const totalDurLabel = formatTotalDuration(albumSong);

  return (
    <Layout>
      {albumLoading ? (
        <p className="mt-10 text-gray-400">Loading album...</p>
      ) : !albumData ? (
        <p className="mt-10 text-gray-400">Album not found.</p>
      ) : (
        <div className="pb-8 -mx-4 md:-mx-6 -mt-4">
          {/* DOMINANT COLOR GRADIENT HERO HEADER */}
          <div
            className="px-4 md:px-6 pt-7 pb-6 flex gap-6 flex-col md:flex-row md:items-end transition-colors duration-500"
            style={{
              background: `linear-gradient(180deg, ${heroColor} 0%, rgba(18,18,18,0.68) 100%)`,
            }}
          >
            <CoverImage
              src={albumData.thumbnail?.url}
              mirrors={albumData.thumbnail?.mirrors}
              className="w-44 h-44 md:w-52 md:h-52 rounded-xl object-cover shadow-2xl shrink-0"
              alt={albumData.title}
            />

            <div className="flex flex-col min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-200">
                Album
              </p>
              <h1 className="text-3xl font-extrabold mb-2 md:text-5xl lg:text-6xl leading-tight">
                {albumData.title}
              </h1>
              <p className="text-gray-200 text-sm mb-3 max-w-2xl line-clamp-2">
                {albumData.description}
              </p>
              <div className="flex flex-wrap items-center gap-2 text-xs text-gray-200 font-medium">
                <img src={assets.spotify_logo} className="w-5" alt="" />
                <button
                  onClick={() =>
                    albumData.artist &&
                    navigate(`/artist/${encodeURIComponent(albumData.artist)}`)
                  }
                  className="text-white font-bold hover:underline"
                >
                  {albumData.artist || "Spotify"}
                </button>
                <span>•</span>
                <span>{albumSong.length} songs</span>
                {totalDurLabel && (
                  <>
                    <span>,</span>
                    <span className="text-gray-300">{totalDurLabel}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* ACTION BAR */}
          <div className="px-4 md:px-6 py-4 flex items-center gap-4">
            <button
              onClick={playAlbum}
              disabled={!albumSong.length}
              aria-label="Play album"
              className="w-14 h-14 rounded-full bg-[#1ed760] text-black flex items-center justify-center hover:scale-105 hover:bg-[#3be477] transition shadow-xl disabled:opacity-40"
            >
              {isThisAlbumPlaying ? (
                <FaPause size={18} />
              ) : (
                <FaPlay size={18} className="ml-0.5" />
              )}
            </button>

            <button
              onClick={shuffleAlbum}
              disabled={!albumSong.length}
              title="Shuffle album"
              className="p-3 rounded-full text-gray-300 hover:text-white hover:bg-white/10 transition disabled:opacity-40"
            >
              <FaRandom size={18} />
            </button>
          </div>

          {/* TRACK TABLE */}
          <div className="px-4 md:px-6">
            <div className="grid grid-cols-12 pb-2 px-3 text-xs uppercase tracking-wider text-gray-400 border-b border-white/10">
              <p className="col-span-6 sm:col-span-5"># Title</p>
              <p className="col-span-3 hidden sm:block">Artist</p>
              <p className="col-span-2 hidden md:block">Genre</p>
              <p className="col-span-6 sm:col-span-4 md:col-span-2 flex justify-end items-center">
                <FaClock />
              </p>
            </div>

            {albumSong.length === 0 ? (
              <p className="mt-6 text-gray-400 text-sm">
                No tracks added to this album yet.
              </p>
            ) : (
              <div className="mt-2 flex flex-col gap-0.5">
                {albumSong.map((track, idx) => {
                  const active = selectedSong === track._id && isPlaying;
                  const liked = Boolean(user?.likedSongs?.includes(track._id));

                  return (
                    <div
                      key={track._id}
                      onClick={() => playTrack(track, albumSong)}
                      className={`grid grid-cols-12 items-center px-3 py-2 rounded-lg hover:bg-white/10 cursor-pointer transition group ${
                        active ? "bg-white/10" : ""
                      }`}
                    >
                      <div className="col-span-6 sm:col-span-5 flex items-center gap-3 min-w-0 pr-2">
                        <div className="w-5 text-center shrink-0">
                          {active ? (
                            <div className="flex items-end justify-center gap-[2px] h-3.5 group-hover:hidden">
                              {[1, 2, 3].map((b) => (
                                <span
                                  key={b}
                                  className="w-[2.5px] bg-[#1ed760] rounded-full animate-eq"
                                  style={{ animationDelay: `${b * 0.12}s` }}
                                />
                              ))}
                            </div>
                          ) : (
                            <span className="text-xs tabular-nums text-gray-400 group-hover:hidden">
                              {idx + 1}
                            </span>
                          )}
                          <span className="hidden group-hover:inline-flex items-center justify-center text-white">
                            {active ? <FaPause size={11} /> : <FaPlay size={11} />}
                          </span>
                        </div>

                        <CoverImage
                          src={track.thumbnail?.url}
                          mirrors={track.thumbnail?.mirrors}
                          className="w-10 h-10 rounded object-cover shrink-0"
                          alt={track.title}
                        />

                        <div className="min-w-0">
                          <p
                            className={`text-sm font-semibold truncate ${
                              active ? "text-[#1ed760]" : "text-white"
                            }`}
                          >
                            {track.title}
                          </p>
                          <p className="text-xs text-gray-400 truncate sm:hidden">
                            {track.singer}
                          </p>
                        </div>
                      </div>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          if (track.singer) {
                            navigate(`/artist/${encodeURIComponent(track.singer)}`);
                          }
                        }}
                        className="col-span-3 hidden sm:block text-sm text-gray-400 hover:text-white hover:underline truncate pr-2 text-left"
                      >
                        {track.singer}
                      </button>

                      <p className="col-span-2 hidden md:block text-xs text-gray-400 truncate pr-2">
                        {track.genre || "Music"}
                      </p>

                      <div
                        className="col-span-6 sm:col-span-4 md:col-span-2 flex justify-end items-center gap-2 relative"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {isAuth && (
                          <button
                            onClick={() => toggleLike(track._id)}
                            aria-label={liked ? "Unlike" : "Like"}
                            className={`p-1.5 rounded-full transition ${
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

                        <button
                          onClick={() => addToQueue(track)}
                          title="Add to Queue"
                          className="p-1.5 rounded-full text-gray-400 opacity-0 group-hover:opacity-100 hover:text-white"
                        >
                          <MdQueueMusic size={16} />
                        </button>

                        {isAuth && (
                          <button
                            onClick={() =>
                              setOpenMenuFor((prev) =>
                                prev === track._id ? null : track._id
                              )
                            }
                            title="Add to Playlist"
                            className="p-1.5 rounded-full text-gray-400 opacity-0 group-hover:opacity-100 hover:text-white"
                          >
                            <FaPlus size={12} />
                          </button>
                        )}

                        <span className="text-xs text-gray-400 tabular-nums w-9 text-right">
                          {formatDuration(track.duration)}
                        </span>

                        {openMenuFor === track._id && (
                          <div className="absolute right-0 top-10 bg-[#282828] border border-white/10 rounded-lg shadow-2xl w-44 z-50 overflow-hidden">
                            <p className="px-3 py-1.5 text-[11px] text-gray-400 border-b border-white/10">
                              Add to Playlist
                            </p>
                            {(!user?.playlists || user.playlists.length === 0) && (
                              <p className="px-3 py-2 text-xs text-gray-400">
                                No playlists yet
                              </p>
                            )}
                            {user?.playlists?.map((pl) => (
                              <button
                                key={pl._id}
                                onClick={() => {
                                  addSongToPlaylist(pl._id, track._id);
                                  setOpenMenuFor(null);
                                }}
                                className="block w-full text-left px-3 py-2 text-xs hover:bg-white/10 truncate"
                              >
                                {pl.name}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </Layout>
  );
};

export default Album;
