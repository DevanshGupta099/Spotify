import React from "react";
import { FaHeart, FaThumbtack, FaVolumeUp } from "react-icons/fa";
import { UserData } from "../context/User.jsx";
import { SongData } from "../context/Song.jsx";
import PlaylistMosaic from "./PlaylistMosaic";
import { useLocation, useNavigate } from "react-router-dom";

const PlayListCard = ({
  searchQuery = "",
  sortBy = "recents",
  collapsed = false,
  compact = false,
}) => {
  const { user } = UserData();
  const { songs, selectedSong, isPlaying } = SongData();
  const navigate = useNavigate();
  const location = useLocation();

  const resolvePlaylistTracks = (playlist) => {
    const idSet = playlist.songs || [];
    return idSet
      .map((id) => songs.find((s) => s._id === id))
      .filter(Boolean);
  };

  const q = searchQuery.trim().toLowerCase();
  const showLiked = !q || "liked songs".includes(q);

  let playlists = [...(user?.playlists || [])];
  if (q) {
    playlists = playlists.filter((p) =>
      p.name?.toLowerCase().includes(q)
    );
  }
  if (sortBy === "alpha") {
    playlists.sort((a, b) => (a.name || "").localeCompare(b.name || ""));
  } else if (sortBy === "recents") {
    playlists.sort(
      (a, b) =>
        new Date(b.updatedAt || b.createdAt || 0) -
        new Date(a.updatedAt || a.createdAt || 0)
    );
  }

  return (
    <div className="flex flex-col gap-0.5 px-1.5 pb-1">
      {/* LIKED SONGS (PINNED) */}
      {showLiked && (
        <div
          onClick={() => navigate("/playlist")}
          title={collapsed ? `Liked Songs (${user?.likedSongs?.length || 0} songs)` : undefined}
          className={`flex items-center gap-3 p-2 rounded-lg cursor-pointer transition ${
            location.pathname === "/playlist"
              ? "bg-white/15"
              : "hover:bg-white/10"
          } ${collapsed ? "justify-center" : ""}`}
        >
          <div
            className={`${
              compact ? "w-9 h-9" : "w-11 h-11"
            } bg-gradient-to-br from-indigo-600 via-violet-500 to-teal-300 flex items-center justify-center rounded-md shrink-0 shadow`}
          >
            <FaHeart className="text-white text-sm" />
          </div>

          {!collapsed && (
            <div className="min-w-0 flex-1">
              <h2 className="text-sm font-semibold truncate text-white">
                Liked Songs
              </h2>
              {!compact && (
                <p className="text-gray-400 text-xs truncate flex items-center gap-1.5">
                  <FaThumbtack className="text-[#1ed760] rotate-45 shrink-0" size={10} />
                  <span>Playlist • {user?.likedSongs?.length || 0} songs</span>
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {/* USER PLAYLISTS */}
      {playlists.map((playlist) => {
        const tracks = resolvePlaylistTracks(playlist);
        const isCurrentRoute = location.pathname === `/playlist/${playlist._id}`;
        const containsPlaying =
          isPlaying && tracks.some((t) => t._id === selectedSong);

        return (
          <div
            key={playlist._id}
            onClick={() => navigate(`/playlist/${playlist._id}`)}
            title={collapsed ? `${playlist.name} (${playlist.songs?.length || 0} songs)` : undefined}
            className={`flex items-center gap-3 p-2 rounded-lg cursor-pointer transition ${
              isCurrentRoute ? "bg-white/15" : "hover:bg-white/10"
            } ${collapsed ? "justify-center" : ""}`}
          >
            <PlaylistMosaic
              tracks={tracks}
              className={`${compact ? "w-9 h-9" : "w-11 h-11"} rounded-md`}
            />

            {!collapsed && (
              <>
                <div className="flex-1 min-w-0">
                  <h2
                    className={`text-sm font-semibold truncate ${
                      containsPlaying ? "text-[#1ed760]" : "text-white"
                    }`}
                  >
                    {playlist.name}
                  </h2>
                  {!compact && (
                    <p className="text-gray-400 text-xs truncate">
                      Playlist • {user?.name || "You"} • {playlist.songs?.length || 0} songs
                    </p>
                  )}
                </div>
                {containsPlaying && (
                  <FaVolumeUp className="text-[#1ed760] shrink-0" size={13} />
                )}
              </>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default PlayListCard;
