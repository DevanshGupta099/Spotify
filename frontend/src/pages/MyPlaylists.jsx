import React from "react";
import { Link } from "react-router-dom";
import Layout from "../components/Layout";
import PlaylistMosaic from "../components/PlaylistMosaic";
import Footer from "../components/Footer";
import { UserData } from "../context/User";
import { SongData } from "../context/Song";
import { FaHeart, FaPlus } from "react-icons/fa";

const MyPlaylists = () => {
  const { user } = UserData();
  const { songs, setCreatePlaylistOpen } = SongData();

  return (
    <Layout>
      <div className="pb-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mt-2 mb-6">
          <h1 className="text-2xl md:text-3xl font-bold">Your Library</h1>

          <button
            onClick={() => setCreatePlaylistOpen(true)}
            className="flex items-center gap-2 bg-[#1ed760] text-black font-bold text-xs px-4 py-2.5 rounded-full hover:bg-[#3be477] transition"
          >
            <FaPlus />
            <span>New Playlist</span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5">
          {/* LIKED SONGS CARD */}
          <Link
            to="/playlist"
            className="bg-gradient-to-br from-indigo-700/75 to-teal-500/55 p-4 rounded-xl hover:brightness-110 transition flex flex-col justify-between min-h-[210px]"
          >
            <div className="w-12 h-12 rounded-full bg-white/15 flex items-center justify-center">
              <FaHeart className="text-white text-xl" />
            </div>
            <div>
              <h3 className="font-bold text-lg">Liked Songs</h3>
              <p className="text-xs text-gray-200">
                {user?.likedSongs?.length || 0} liked songs
              </p>
            </div>
          </Link>

          {/* CUSTOM PLAYLISTS */}
          {user?.playlists?.map((playlist) => {
            const tracks = (playlist.songs || [])
              .map((id) => (songs || []).find((s) => s._id === id))
              .filter(Boolean);
            return (
              <Link
                to={`/playlist/${playlist._id}`}
                key={playlist._id}
                className="bg-[#181818] p-4 rounded-xl hover:bg-[#242424] transition"
              >
                <PlaylistMosaic
                  tracks={tracks}
                  className="rounded-lg mb-3 w-full aspect-square"
                  iconSize={28}
                />

                <h3 className="font-bold text-sm truncate">{playlist.name}</h3>
                <p className="text-xs text-gray-400 mt-0.5">
                  Playlist • {playlist.songs?.length || 0} songs
                </p>
              </Link>
            );
          })}
        </div>

        {(!user?.playlists || user.playlists.length === 0) && (
          <p className="text-gray-400 text-sm mt-6">
            You haven&apos;t created any custom playlists yet. Click &quot;New Playlist&quot; to get started.
          </p>
        )}

        <Footer />
      </div>
    </Layout>
  );
};

export default MyPlaylists;
