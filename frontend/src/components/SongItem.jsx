import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  FaCompactDisc,
  FaHeart,
  FaMicrophoneAlt,
  FaPause,
  FaPlay,
  FaPlus,
  FaRegHeart,
  FaUser,
} from "react-icons/fa";
import { MdQueueMusic } from "react-icons/md";
import CoverImage from "./CoverImage";
import { UserData } from "../context/User";
import { SongData } from "../context/Song";
import { formatDuration } from "../utils/media";

const SongItem = ({
  image,
  mirrors = [],
  name,
  singer,
  desc,
  duration,
  id,
  songObj,
  trackList,
  circular = false,
  onCardClick,
}) => {
  const [showMenu, setShowMenu] = useState(false);
  const menuRef = useRef(null);
  const navigate = useNavigate();

  const { toggleLike, addSongToPlaylist, user, isAuth } = UserData();
  const { songs, selectedSong, isPlaying, playTrack, addToQueue } = SongData();

  const resolvedDbId =
    songObj?.externalId && songs?.length
      ? songs.find((s) => s.externalId === songObj.externalId)?._id || id
      : id;

  const isSelected = selectedSong === id || selectedSong === resolvedDbId;
  const isActive = isSelected && isPlaying;
  const liked = Boolean(
    user?.likedSongs?.includes(resolvedDbId) || user?.likedSongs?.includes(id)
  );

  useEffect(() => {
    if (!showMenu) return;
    const handleOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setShowMenu(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [showMenu]);

  const handlePlay = (e) => {
    e.stopPropagation();
    playTrack(songObj || id, trackList);
  };

  const handleCardPress = (e) => {
    if (onCardClick) {
      onCardClick(e);
      return;
    }
    handlePlay(e);
  };

  const handleLike = (e) => {
    e.stopPropagation();
    toggleLike(resolvedDbId);
  };

  const addToPlaylistHandler = (e, playlistId) => {
    e.stopPropagation();
    addSongToPlaylist(playlistId, resolvedDbId);
    setShowMenu(false);
  };

  const artistTarget = songObj?.singer || (circular ? name : singer);

  return (
    <div
      ref={menuRef}
      onClick={handleCardPress}
      className="relative w-[170px] sm:w-[180px] shrink-0 p-3 rounded-xl hover:bg-[#1f1f1f] transition group cursor-pointer"
    >
      {/* IMAGE WRAPPER */}
      <div className="relative">
        <div
          className={`overflow-hidden ${
            circular ? "rounded-full shadow-lg" : "rounded-lg shadow-md"
          }`}
        >
          <CoverImage
            src={image}
            mirrors={mirrors}
            className={`w-full aspect-square object-cover transition-transform duration-300 group-hover:scale-105 ${
              isActive ? "ring-2 ring-green-500" : ""
            }`}
            alt={name}
          />
        </div>

        {/* PLAY / PAUSE BUTTON */}
        <button
          onClick={handlePlay}
          aria-label={isActive ? `Pause ${name}` : `Play ${name}`}
          className={`absolute bottom-2 right-2 bg-[#1ed760] text-black w-11 h-11 rounded-full flex items-center justify-center transition-all duration-200 shadow-xl hover:scale-105 hover:bg-[#3be477] ${
            isActive
              ? "opacity-100 translate-y-0"
              : "opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0"
          }`}
        >
          {isActive ? <FaPause size={14} /> : <FaPlay size={14} className="ml-0.5" />}
        </button>

        {/* LIKE BUTTON */}
        {isAuth && !circular && (
          <button
            onClick={handleLike}
            aria-label={liked ? "Unlike song" : "Like song"}
            className={`absolute top-2 right-2 bg-black/75 backdrop-blur p-2 rounded-full transition hover:scale-110 ${
              liked
                ? "opacity-100 text-[#1ed760]"
                : "opacity-0 group-hover:opacity-100 text-white"
            }`}
          >
            {liked ? <FaHeart size={12} /> : <FaRegHeart size={12} />}
          </button>
        )}

        {/* MENU BUTTON */}
        {!circular && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              setShowMenu((prev) => !prev);
            }}
            aria-label="Song options"
            className="absolute top-2 left-2 bg-black/75 backdrop-blur text-white p-2 rounded-full opacity-0 group-hover:opacity-100 transition hover:scale-110"
          >
            <FaPlus size={11} />
          </button>
        )}

        {/* DROPDOWN MENU */}
        {showMenu && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute top-10 left-2 bg-[#282828] border border-white/10 text-white rounded-lg shadow-2xl w-52 z-50 overflow-hidden"
          >
            {songObj && (
              <button
                onClick={() => {
                  addToQueue(songObj);
                  setShowMenu(false);
                }}
                className="flex items-center gap-2 w-full text-left px-3 py-2 text-xs hover:bg-white/10"
              >
                <MdQueueMusic size={15} className="text-[#1ed760]" />
                <span>Add to queue</span>
              </button>
            )}

            {artistTarget && (
              <button
                onClick={() => {
                  setShowMenu(false);
                  navigate(`/artist/${encodeURIComponent(artistTarget)}`);
                }}
                className="flex items-center gap-2 w-full text-left px-3 py-2 text-xs hover:bg-white/10"
              >
                <FaUser size={12} className="text-gray-300" />
                <span>Go to artist</span>
              </button>
            )}

            {songObj?.album?._id && (
              <button
                onClick={() => {
                  setShowMenu(false);
                  navigate(`/album/${songObj.album._id}`);
                }}
                className="flex items-center gap-2 w-full text-left px-3 py-2 text-xs hover:bg-white/10"
              >
                <FaCompactDisc size={12} className="text-gray-300" />
                <span>Go to album</span>
              </button>
            )}

            {songObj && (
              <button
                onClick={() => {
                  setShowMenu(false);
                  playTrack(songObj, trackList);
                  navigate("/lyrics");
                }}
                className="flex items-center gap-2 w-full text-left px-3 py-2 text-xs hover:bg-white/10 border-b border-white/10"
              >
                <FaMicrophoneAlt size={12} className="text-gray-300" />
                <span>View lyrics</span>
              </button>
            )}

            {isAuth && (
              <>
                <p className="px-3 py-1.5 text-[11px] text-gray-400 border-b border-white/10">
                  Add to playlist
                </p>
                {(!user?.playlists || user.playlists.length === 0) && (
                  <p className="px-3 py-2 text-xs text-gray-400">
                    No playlists yet
                  </p>
                )}
                {user?.playlists?.map((playlist) => (
                  <button
                    key={playlist._id}
                    onClick={(e) => addToPlaylistHandler(e, playlist._id)}
                    className="block w-full text-left px-3 py-2 text-xs truncate hover:bg-white/10"
                  >
                    {playlist.name}
                  </button>
                ))}
              </>
            )}
          </div>
        )}

        {/* ACTIVE PLAYING BARS */}
        {isActive && (
          <div className="absolute bottom-2 left-2 flex items-end gap-[2.5px] h-5 bg-black/70 px-1.5 py-1 rounded">
            {[1, 2, 3, 4].map((bar) => (
              <span
                key={bar}
                className="w-[2.5px] bg-[#1ed760] rounded-full animate-eq"
                style={{ animationDelay: `${bar * 0.1}s` }}
              />
            ))}
          </div>
        )}
      </div>

      {/* TEXT */}
      <div className="flex items-center justify-between gap-2 mt-2.5">
        <p
          className={`font-semibold text-sm truncate transition ${
            isActive ? "text-[#1ed760]" : "text-white"
          }`}
        >
          {name}
        </p>
        {Number(duration) > 0 && (
          <span className="text-[11px] text-gray-500 shrink-0 tabular-nums">
            {formatDuration(duration)}
          </span>
        )}
      </div>

      <p
        onClick={(e) => {
          if (artistTarget && !circular) {
            e.stopPropagation();
            navigate(`/artist/${encodeURIComponent(artistTarget)}`);
          }
        }}
        className={`text-gray-400 text-xs truncate mt-0.5 ${
          artistTarget && !circular ? "hover:underline" : ""
        }`}
      >
        {singer || desc || "Independent Artist"}
      </p>
    </div>
  );
};

export default SongItem;
