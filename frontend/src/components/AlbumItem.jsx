import React from "react";
import { useNavigate } from "react-router-dom";
import { FaPause, FaPlay } from "react-icons/fa";
import CoverImage from "./CoverImage";
import { SongData } from "../context/Song";

const AlbumItem = ({ image, mirrors = [], name, artist, desc, id }) => {
  const navigate = useNavigate();
  const { songs, selectedSong, isPlaying, playTrack } = SongData();

  const albumTracks = (songs || []).filter(
    (s) => (s.album?._id || s.album) === id
  );
  const isAlbumActive =
    isPlaying && albumTracks.some((t) => t._id === selectedSong);

  const handlePlayAlbum = (e) => {
    e.stopPropagation();
    if (albumTracks.length > 0) {
      const target =
        albumTracks.find((t) => t._id === selectedSong) || albumTracks[0];
      playTrack(target, albumTracks);
    } else {
      navigate(`/album/${id}`);
    }
  };

  return (
    <div
      onClick={() => navigate(`/album/${id}`)}
      className="w-[170px] sm:w-[180px] shrink-0 p-3 rounded-xl hover:bg-[#1f1f1f] cursor-pointer transition group"
    >
      <div className="relative overflow-hidden rounded-lg shadow-md">
        <CoverImage
          src={image}
          mirrors={mirrors}
          className="rounded-lg w-full aspect-square object-cover group-hover:scale-105 transition duration-300"
          alt={name || "Album cover"}
        />

        <button
          type="button"
          onClick={handlePlayAlbum}
          aria-label={isAlbumActive ? `Pause ${name}` : `Play ${name}`}
          className={`absolute bottom-2 right-2 bg-[#1ed760] text-black w-11 h-11 rounded-full flex items-center justify-center shadow-xl transition-all duration-200 hover:scale-105 hover:bg-[#3be477] ${
            isAlbumActive
              ? "opacity-100 translate-y-0"
              : "opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0"
          }`}
        >
          {isAlbumActive ? (
            <FaPause size={14} />
          ) : (
            <FaPlay size={14} className="ml-0.5" />
          )}
        </button>
      </div>

      <p
        className={`font-semibold text-sm mt-2.5 mb-0.5 truncate ${
          isAlbumActive ? "text-[#1ed760]" : "text-white"
        }`}
      >
        {name || "Untitled Album"}
      </p>

      <p className="text-gray-400 text-xs truncate">
        {artist || desc || "Curated Album"}
      </p>
    </div>
  );
};

export default AlbumItem;
