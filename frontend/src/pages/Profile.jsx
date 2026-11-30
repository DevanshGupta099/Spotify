import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import Layout from "../components/Layout";
import CoverImage from "../components/CoverImage";
import PlaylistMosaic from "../components/PlaylistMosaic";
import Footer from "../components/Footer";
import { UserData } from "../context/User";
import { SongData } from "../context/Song";
import { formatDuration } from "../utils/media";
import {
  FaCrown,
  FaEdit,
  FaHeart,
  FaPause,
  FaPlay,
  FaShareAlt,
  FaShieldAlt,
  FaSlidersH,
  FaTimes,
  FaUser,
} from "react-icons/fa";

const Profile = () => {
  const navigate = useNavigate();
  const { user, settings, updateProfile, btnLoading } = UserData();
  const { songs, selectedSong, isPlaying, playTrack } = SongData();

  const [editOpen, setEditOpen] = useState(false);
  const [name, setName] = useState(user?.name || "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = { name: name.trim() };
    if (newPassword) {
      payload.currentPassword = currentPassword;
      payload.newPassword = newPassword;
    }

    const ok = await updateProfile(payload);
    if (ok) {
      setCurrentPassword("");
      setNewPassword("");
      setEditOpen(false);
    }
  };

  // Top artists derived from user's recently played + catalog plays
  const topArtists = (() => {
    const map = new Map();
    const recents = (user?.recentlyPlayed || [])
      .map((entry) =>
        typeof entry.song === "object" && entry.song?._id
          ? entry.song
          : (songs || []).find((s) => s._id === entry.song)
      )
      .filter(Boolean);

    const source = recents.length ? recents : songs || [];
    for (const s of source) {
      if (!s.singer) continue;
      if (!map.has(s.singer)) {
        map.set(s.singer, {
          name: s.singer,
          image: s.thumbnail?.url || "",
          mirrors: s.thumbnail?.mirrors || [],
          score: 0,
        });
      }
      map.get(s.singer).score += Math.max(1, s.plays || 1);
    }
    return Array.from(map.values())
      .sort((a, b) => b.score - a.score)
      .slice(0, 6);
  })();

  const topTracks = [...(songs || [])]
    .sort((a, b) => (b.plays || 0) - (a.plays || 0))
    .slice(0, 5);

  const userInitial = (user?.name?.trim()?.[0] || "U").toUpperCase();

  return (
    <Layout>
      <div className="-mx-4 md:-mx-6 -mt-4 pb-8">
        {/* SPOTIFY PROFILE HERO */}
        <div className="px-4 md:px-6 pt-8 pb-6 bg-gradient-to-b from-[#3b3b3b] via-[#222222] to-transparent flex flex-col sm:flex-row items-start sm:items-end gap-6">
          <div className="w-32 h-32 md:w-44 md:h-44 rounded-full bg-[#282828] border-4 border-white/10 shadow-2xl flex items-center justify-center shrink-0">
            <span className="text-5xl md:text-6xl font-extrabold text-[#1ed760]">
              {userInitial}
            </span>
          </div>

          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-200">
              Profile
            </p>
            <h1 className="text-3xl sm:text-5xl md:text-6xl font-extrabold truncate mt-1 mb-3">
              {user?.name}
            </h1>
            <div className="flex flex-wrap items-center gap-2 text-xs text-gray-200">
              <span>{user?.playlists?.length || 0} Public Playlists</span>
              <span>•</span>
              <span>{user?.followedArtists?.length || 0} Following</span>
              <span>•</span>
              <span>{user?.likedSongs?.length || 0} Liked Songs</span>
            </div>

            <div className="flex flex-wrap items-center gap-2 mt-4">
              <span className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-full bg-white/10 text-gray-200 capitalize">
                <FaShieldAlt className="text-[#1ed760]" />
                {user?.role}
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-full bg-[#1ed760]/15 text-[#1ed760] capitalize">
                <FaCrown />
                {user?.plan || "free"} Plan
              </span>
              <button
                onClick={() => {
                  setName(user?.name || "");
                  setEditOpen((p) => !p);
                }}
                className="inline-flex items-center gap-1.5 text-xs px-3.5 py-1 rounded-full bg-white/10 hover:bg-white/20 text-white font-semibold transition"
              >
                <FaEdit size={11} />
                <span>Edit profile</span>
              </button>
              <Link
                to="/settings"
                className="inline-flex items-center gap-1.5 text-xs px-3.5 py-1 rounded-full bg-white/10 hover:bg-white/20 text-white font-semibold transition"
              >
                <FaSlidersH size={11} />
                <span>Settings</span>
              </Link>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(window.location.href).catch(() => {});
                  toast.success("Profile link copied");
                }}
                className="inline-flex items-center gap-1.5 text-xs px-3.5 py-1 rounded-full bg-white/10 hover:bg-white/20 text-white font-semibold transition"
              >
                <FaShareAlt size={11} />
                <span>Share</span>
              </button>
            </div>
          </div>
        </div>

        <div className="px-4 md:px-6 pt-4">
          {/* EDIT PROFILE DRAWER */}
          {editOpen && (
            <form
              onSubmit={handleSubmit}
              className="bg-[#181818] p-6 rounded-xl border border-white/10 mb-8 max-w-2xl flex flex-col gap-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold">Profile details</h2>
                <button
                  type="button"
                  onClick={() => setEditOpen(false)}
                  className="text-gray-400 hover:text-white p-1"
                >
                  <FaTimes />
                </button>
              </div>

              <div>
                <label className="block text-xs text-gray-400 mb-1">
                  Display Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  minLength={2}
                  className="w-full p-3 bg-[#242424] rounded-lg text-sm outline-none border border-white/10 focus:border-[#1ed760]"
                />
              </div>

              <div className="pt-2 border-t border-white/10">
                <p className="text-xs text-gray-400 mb-3">
                  Change Password (leave blank to keep current password)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="password"
                    placeholder="Current password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="w-full p-3 bg-[#242424] rounded-lg text-sm outline-none border border-white/10 focus:border-[#1ed760]"
                  />
                  <input
                    type="password"
                    placeholder="New password (min 6 chars)"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    minLength={newPassword ? 6 : undefined}
                    className="w-full p-3 bg-[#242424] rounded-lg text-sm outline-none border border-white/10 focus:border-[#1ed760]"
                  />
                </div>
              </div>

              <button
                disabled={btnLoading}
                className="self-start bg-[#1ed760] text-black font-bold text-sm px-6 py-2.5 rounded-full hover:bg-[#3be477] transition disabled:opacity-50"
              >
                {btnLoading ? "Saving..." : "Save Changes"}
              </button>
            </form>
          )}

          {/* TOP ARTISTS THIS MONTH */}
          {topArtists.length > 0 && (
            <section className="mb-8">
              <div className="flex items-end justify-between mb-3">
                <div>
                  <h2 className="text-xl font-bold">Top artists this month</h2>
                  <p className="text-xs text-gray-400">Only visible to you</p>
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4">
                {topArtists.map((art) => {
                  const artistSongs = (songs || []).filter(
                    (s) => s.singer?.toLowerCase() === art.name.toLowerCase()
                  );
                  return (
                    <div
                      key={art.name}
                      onClick={() =>
                        navigate(`/artist/${encodeURIComponent(art.name)}`)
                      }
                      className="bg-[#181818] hover:bg-[#242424] p-3 rounded-xl text-left transition group cursor-pointer"
                    >
                      <div className="relative mb-2.5">
                        <CoverImage
                          src={art.image}
                          mirrors={art.mirrors}
                          alt={art.name}
                          className="w-full aspect-square rounded-full object-cover shadow-lg group-hover:scale-105 transition"
                        />
                        {artistSongs.length > 0 && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              playTrack(artistSongs[0], artistSongs);
                            }}
                            aria-label={`Play ${art.name}`}
                            className="absolute bottom-1 right-1 w-10 h-10 rounded-full bg-[#1ed760] text-black flex items-center justify-center shadow-xl opacity-0 group-hover:opacity-100 translate-y-1 group-hover:translate-y-0 transition"
                          >
                            <FaPlay size={12} className="ml-0.5" />
                          </button>
                        )}
                      </div>
                      <p className="text-sm font-semibold truncate">{art.name}</p>
                      <p className="text-xs text-gray-400">Artist</p>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* TOP TRACKS THIS MONTH */}
          {topTracks.length > 0 && (
            <section className="mb-8">
              <div className="flex items-end justify-between mb-3">
                <div>
                  <h2 className="text-xl font-bold">Top tracks this month</h2>
                  <p className="text-xs text-gray-400">Only visible to you</p>
                </div>
              </div>
              <div className="flex flex-col gap-1">
                {topTracks.map((track, idx) => {
                  const active = selectedSong === track._id && isPlaying;
                  return (
                    <div
                      key={track._id}
                      onClick={() => playTrack(track, topTracks)}
                      className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg hover:bg-white/10 cursor-pointer transition group"
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <span className="w-5 text-center text-xs text-gray-400 group-hover:hidden">
                          {idx + 1}
                        </span>
                        <span className="w-5 text-center hidden group-hover:inline-flex items-center justify-center text-white">
                          {active ? <FaPause size={11} /> : <FaPlay size={11} />}
                        </span>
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
                      <span className="hidden md:block text-xs text-gray-400 truncate max-w-[160px]">
                        {track.album?.title || "Single"}
                      </span>
                      <span className="text-xs text-gray-400 tabular-nums w-12 text-right">
                        {formatDuration(track.duration)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* PUBLIC PLAYLISTS */}
          {settings.publicPlaylists && (
            <section className="mb-8">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-xl font-bold">Public Playlists</h2>
              <Link
                to="/my-playlists"
                className="text-xs font-bold text-gray-400 hover:text-white hover:underline"
              >
                Show all
              </Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
              <Link
                to="/playlist"
                className="bg-[#181818] hover:bg-[#242424] p-3 rounded-xl transition"
              >
                <div className="w-full aspect-square rounded-lg bg-gradient-to-br from-indigo-600 via-violet-500 to-teal-300 flex items-center justify-center mb-2.5">
                  <FaHeart className="text-white text-3xl" />
                </div>
                <p className="text-sm font-semibold truncate">Liked Songs</p>
                <p className="text-xs text-gray-400">
                  {user?.likedSongs?.length || 0} songs
                </p>
              </Link>

              {(user?.playlists || []).map((pl) => {
                const tracks = (pl.songs || [])
                  .map((id) => (songs || []).find((s) => s._id === id))
                  .filter(Boolean);
                return (
                  <Link
                    key={pl._id}
                    to={`/playlist/${pl._id}`}
                    className="bg-[#181818] hover:bg-[#242424] p-3 rounded-xl transition"
                  >
                    <PlaylistMosaic
                      tracks={tracks}
                      className="w-full aspect-square rounded-lg mb-2.5"
                      iconSize={28}
                    />
                    <p className="text-sm font-semibold truncate">{pl.name}</p>
                    <p className="text-xs text-gray-400">
                      By {user?.name} • {pl.songs?.length || 0} songs
                    </p>
                  </Link>
                );
              })}
            </div>
            </section>
          )}

          {/* FOLLOWING */}
          <section className="mb-4">
            <h2 className="text-xl font-bold mb-3">Following</h2>
            {!user?.followedArtists?.length ? (
              <p className="text-xs text-gray-400">
                You are not following any artists yet.
              </p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4">
                {user.followedArtists.map((art) => (
                  <button
                    key={art.name}
                    onClick={() =>
                      navigate(`/artist/${encodeURIComponent(art.name)}`)
                    }
                    className="bg-[#181818] hover:bg-[#242424] p-3 rounded-xl text-left transition"
                  >
                    {art.image ? (
                      <CoverImage
                        src={art.image}
                        alt={art.name}
                        className="w-full aspect-square rounded-full object-cover mb-2.5"
                      />
                    ) : (
                      <div className="w-full aspect-square rounded-full bg-[#282828] flex items-center justify-center mb-2.5">
                        <FaUser className="text-gray-400" size={24} />
                      </div>
                    )}
                    <p className="text-sm font-semibold truncate">{art.name}</p>
                    <p className="text-xs text-gray-400">Artist</p>
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>

        <div className="px-4 md:px-6">
          <Footer />
        </div>
      </div>
    </Layout>
  );
};

export default Profile;
