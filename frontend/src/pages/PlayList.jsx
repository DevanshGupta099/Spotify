import React, { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate, useParams } from "react-router-dom";
import Layout from "../components/Layout";
import CoverImage from "../components/CoverImage";
import PlaylistMosaic from "../components/PlaylistMosaic";
import { SongData } from "../context/Song";
import { UserData } from "../context/User";
import { extractDominantColor } from "../utils/color";
import {
  formatDuration,
  formatRelativeDate,
  formatTotalDuration,
  shuffleArray,
} from "../utils/media";
import {
  FaBars,
  FaCheck,
  FaCheckCircle,
  FaClock,
  FaEdit,
  FaHeart,
  FaListUl,
  FaPause,
  FaPlay,
  FaPlus,
  FaRandom,
  FaSearch,
  FaTimes,
  FaTrash,
} from "react-icons/fa";

const PlayList = () => {
  const { songs, selectedSong, isPlaying, playTrack } = SongData();
  const {
    user,
    toggleLike,
    addSongToPlaylist,
    removeSongFromPlaylist,
    deletePlaylist,
    updatePlaylist,
  } = UserData();
  const { id } = useParams();
  const navigate = useNavigate();

  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);

  const [filterQuery, setFilterQuery] = useState("");
  const [sortBy, setSortBy] = useState("custom"); // custom | title | artist | duration
  const [viewMode, setViewMode] = useState("list"); // list | compact
  const [addPanelOpen, setAddPanelOpen] = useState(false);
  const [addSearch, setAddSearch] = useState("");
  const [audiusAddHits, setAudiusAddHits] = useState([]);
  const [heroColor, setHeroColor] = useState("#4338ca");

  const playlistObj =
    id && user?.playlists
      ? user.playlists.find((p) => p._id === id) || null
      : null;

  const isCustom = Boolean(id);
  const notFound = isCustom && !playlistObj;
  const playlistTitle = isCustom ? playlistObj?.name || "" : "Liked Songs";

  const playlistSongs = (() => {
    if (!songs || !user) return [];
    if (!id) {
      return songs.filter((s) => user.likedSongs?.includes(s._id.toString()));
    }
    const target = user.playlists?.find((p) => p._id === id);
    if (!target) return [];
    const songMap = new Map(songs.map((s) => [s._id.toString(), s]));
    const entryDates = new Map(
      (target.songEntries || []).map((e) => [String(e.song), e.addedAt])
    );

    return (target.songs || [])
      .map((songId) => {
        const s = songMap.get(String(songId));
        if (!s) return null;
        return {
          ...s,
          _addedAt:
            entryDates.get(String(songId)) ||
            target.updatedAt ||
            target.createdAt,
        };
      })
      .filter(Boolean);
  })();

  const leadUrl = playlistSongs[0]?.thumbnail?.url || "";

  useEffect(() => {
    if (!isCustom) return;
    extractDominantColor(leadUrl, playlistTitle).then(setHeroColor);
  }, [isCustom, leadUrl, playlistTitle]);

  const effectiveHeroColor = isCustom ? heroColor : "#4f46e5";

  useEffect(() => {
    if (!addPanelOpen || !addSearch.trim()) return;
    const timer = setTimeout(() => {
      axios
        .get("/api/discover/search", { params: { q: addSearch.trim(), limit: 8 } })
        .then(({ data }) => setAudiusAddHits(data.tracks || []))
        .catch(() => setAudiusAddHits([]));
    }, 300);
    return () => clearTimeout(timer);
  }, [addPanelOpen, addSearch]);

  const displayedAudiusHits =
    addPanelOpen && addSearch.trim() ? audiusAddHits : [];

  const displayedSongs = (() => {
    let list = [...playlistSongs];
    const q = filterQuery.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (t) =>
          t.title?.toLowerCase().includes(q) ||
          t.singer?.toLowerCase().includes(q) ||
          t.album?.title?.toLowerCase().includes(q)
      );
    }
    if (sortBy === "title") {
      list.sort((a, b) => (a.title || "").localeCompare(b.title || ""));
    } else if (sortBy === "artist") {
      list.sort((a, b) => (a.singer || "").localeCompare(b.singer || ""));
    } else if (sortBy === "duration") {
      list.sort((a, b) => (Number(b.duration) || 0) - (Number(a.duration) || 0));
    }
    return list;
  })();

  const isThisPlaylistPlaying =
    isPlaying && playlistSongs.some((s) => s._id === selectedSong);

  const playAll = () => {
    if (!displayedSongs.length) return;
    const active = displayedSongs.find((s) => s._id === selectedSong) || displayedSongs[0];
    playTrack(active, displayedSongs);
  };

  const shufflePlay = () => {
    if (!displayedSongs.length) return;
    const shuffled = shuffleArray(displayedSongs);
    playTrack(shuffled[0], shuffled);
  };

  const startEditing = () => {
    setEditName(playlistObj?.name || "");
    setEditDesc(playlistObj?.description || "");
    setEditing(true);
  };

  const saveEdit = async (e) => {
    e.preventDefault();
    if (!editName.trim()) return;
    const ok = await updatePlaylist(id, {
      name: editName.trim(),
      description: editDesc.trim(),
    });
    if (ok) setEditing(false);
  };

  const handleDeletePlaylist = async () => {
    const ok = await deletePlaylist(id);
    if (ok) navigate("/my-playlists");
  };

  const removeSong = (songId) => {
    if (!id) toggleLike(songId);
    else removeSongFromPlaylist(id, songId);
  };

  const localAddSuggestions = (() => {
    const existing = new Set(playlistSongs.map((s) => s._id));
    const q = addSearch.trim().toLowerCase();
    const candidates = (songs || []).filter((s) => !existing.has(s._id));
    if (!q) return candidates.slice(0, 8);
    return candidates
      .filter(
        (s) =>
          s.title?.toLowerCase().includes(q) ||
          s.singer?.toLowerCase().includes(q)
      )
      .slice(0, 8);
  })();

  const totalDurLabel = formatTotalDuration(playlistSongs);

  return (
    <Layout>
      {notFound ? (
        <div className="mt-10 text-center">
          <p className="text-gray-400 mb-4">Playlist not found.</p>
          <button
            onClick={() => navigate("/my-playlists")}
            className="px-5 py-2 rounded-full bg-[#1ed760] text-black font-semibold text-sm"
          >
            Back to Playlists
          </button>
        </div>
      ) : (
        <div className="pb-8 -mx-4 md:-mx-6 -mt-4">
          {/* DOMINANT COLOR GRADIENT HERO HEADER */}
          <div
            className="px-4 md:px-6 pt-7 pb-6 flex gap-6 flex-col md:flex-row md:items-end transition-colors duration-500"
            style={{
              background: `linear-gradient(180deg, ${effectiveHeroColor} 0%, rgba(18,18,18,0.65) 100%)`,
            }}
          >
            {!isCustom ? (
              <div className="w-44 h-44 md:w-52 md:h-52 rounded-xl bg-gradient-to-br from-indigo-600 via-violet-500 to-teal-300 flex items-center justify-center shadow-2xl shrink-0">
                <FaHeart className="text-white text-6xl drop-shadow" />
              </div>
            ) : (
              <PlaylistMosaic
                tracks={playlistSongs}
                className="w-44 h-44 md:w-52 md:h-52 rounded-xl shadow-2xl"
                iconSize={48}
              />
            )}

            <div className="flex flex-col flex-1 min-w-0">
              <p className="text-xs uppercase tracking-wider text-gray-200 font-semibold">
                {isCustom ? "Public Playlist" : "Playlist"}
              </p>

              {editing ? (
                <form
                  onSubmit={saveEdit}
                  className="mt-2 flex flex-col gap-2 max-w-md"
                >
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="bg-[#222] border border-white/15 rounded-lg px-3 py-2 text-lg font-bold outline-none focus:border-[#1ed760]"
                    required
                  />
                  <input
                    type="text"
                    value={editDesc}
                    onChange={(e) => setEditDesc(e.target.value)}
                    placeholder="Optional description"
                    className="bg-[#222] border border-white/15 rounded-lg px-3 py-1.5 text-sm outline-none focus:border-[#1ed760]"
                  />
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      className="flex items-center gap-1.5 bg-[#1ed760] text-black px-4 py-1.5 rounded-full text-xs font-bold"
                    >
                      <FaCheck /> Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditing(false)}
                      className="flex items-center gap-1.5 bg-white/10 text-white px-4 py-1.5 rounded-full text-xs"
                    >
                      <FaTimes /> Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <>
                  <h1 className="text-3xl font-extrabold md:text-5xl lg:text-6xl truncate mt-1">
                    {playlistTitle}
                  </h1>

                  {playlistObj?.description && (
                    <p className="text-sm text-gray-200 mt-2">
                      {playlistObj.description}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-1.5 text-gray-200 text-xs font-medium mt-3">
                    <span className="w-5 h-5 rounded-full bg-[#1ed760] text-black font-bold text-[10px] inline-flex items-center justify-center">
                      {(user?.name?.[0] || "U").toUpperCase()}
                    </span>
                    <span className="text-white font-bold">{user?.name}</span>
                    <span>•</span>
                    <span>
                      {playlistSongs.length}{" "}
                      {playlistSongs.length === 1 ? "song" : "songs"}
                    </span>
                    {totalDurLabel && (
                      <>
                        <span>,</span>
                        <span className="text-gray-300">{totalDurLabel}</span>
                      </>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* ACTION BAR */}
          <div className="px-4 md:px-6 py-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={playAll}
                disabled={!displayedSongs.length}
                aria-label="Play playlist"
                className="w-14 h-14 rounded-full bg-[#1ed760] text-black flex items-center justify-center hover:scale-105 hover:bg-[#3be477] transition shadow-xl disabled:opacity-40"
              >
                {isThisPlaylistPlaying ? (
                  <FaPause size={18} />
                ) : (
                  <FaPlay size={18} className="ml-0.5" />
                )}
              </button>

              <button
                onClick={shufflePlay}
                disabled={!displayedSongs.length}
                title="Shuffle playlist"
                className="p-3 rounded-full text-gray-300 hover:text-white hover:bg-white/10 transition disabled:opacity-40"
              >
                <FaRandom size={18} />
              </button>

              {playlistObj && (
                <>
                  <button
                    onClick={() => setAddPanelOpen((p) => !p)}
                    className={`flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold border transition ${
                      addPanelOpen
                        ? "bg-white text-black border-white"
                        : "border-white/20 text-white hover:border-white"
                    }`}
                  >
                    <FaPlus size={11} />
                    <span>Add</span>
                  </button>

                  <button
                    onClick={startEditing}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold border border-white/20 text-gray-200 hover:text-white hover:border-white transition"
                  >
                    <FaEdit size={12} />
                    <span>Name and details</span>
                  </button>
                </>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5 ml-auto">
              {/* IN-PLAYLIST SEARCH & SORT */}
              <div className="flex items-center bg-white/10 rounded-full px-3 py-1.5 gap-2">
                <FaSearch className="text-gray-400" size={12} />
                <input
                  type="text"
                  value={filterQuery}
                  onChange={(e) => setFilterQuery(e.target.value)}
                  placeholder="Search in playlist"
                  className="bg-transparent outline-none text-xs text-white placeholder-gray-400 w-32 sm:w-40"
                />
                {filterQuery && (
                  <button
                    onClick={() => setFilterQuery("")}
                    className="text-gray-400 hover:text-white"
                  >
                    <FaTimes size={10} />
                  </button>
                )}
              </div>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                aria-label="Sort playlist tracks"
                className="bg-[#242424] border border-white/10 rounded-full px-3 py-1.5 text-xs text-gray-200 outline-none"
              >
                <option value="custom">Custom order</option>
                <option value="title">Title</option>
                <option value="artist">Artist</option>
                <option value="duration">Duration</option>
              </select>

              <button
                type="button"
                onClick={() =>
                  setViewMode((v) => (v === "list" ? "compact" : "list"))
                }
                title={`View: ${viewMode === "list" ? "List" : "Compact"}`}
                aria-label="Toggle playlist row density"
                className="flex items-center gap-1.5 bg-[#242424] border border-white/10 rounded-full px-3 py-1.5 text-xs text-gray-200 hover:text-white transition"
              >
                <span>{viewMode === "list" ? "List" : "Compact"}</span>
                {viewMode === "list" ? <FaListUl size={11} /> : <FaBars size={11} />}
              </button>

              {playlistObj && !confirmDelete && (
                <button
                  onClick={() => setConfirmDelete(true)}
                  className="bg-red-500/15 text-red-400 border border-red-500/30 px-3.5 py-1.5 rounded-full hover:bg-red-500 hover:text-white transition text-xs font-semibold"
                >
                  Delete
                </button>
              )}

              {playlistObj && confirmDelete && (
                <div className="flex items-center gap-2 bg-red-950/60 border border-red-500/40 px-3 py-1 rounded-full">
                  <span className="text-xs text-red-200">Delete?</span>
                  <button
                    onClick={handleDeletePlaylist}
                    className="bg-red-500 text-white px-2.5 py-0.5 rounded-full text-xs font-bold"
                  >
                    Yes
                  </button>
                  <button
                    onClick={() => setConfirmDelete(false)}
                    className="text-gray-300 px-1.5 text-xs"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* INLINE ADD SONGS PANEL */}
          {playlistObj && addPanelOpen && (
            <div className="mx-4 md:mx-6 mb-6 p-4 rounded-xl bg-[#1a1a1a] border border-white/10">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-base font-bold">
                  Let&apos;s find something for your playlist
                </h3>
                <button
                  onClick={() => setAddPanelOpen(false)}
                  className="text-gray-400 hover:text-white p-1"
                >
                  <FaTimes />
                </button>
              </div>
              <div className="relative mb-4 max-w-md">
                <FaSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={13} />
                <input
                  type="text"
                  value={addSearch}
                  onChange={(e) => setAddSearch(e.target.value)}
                  placeholder="Search songs in catalog or Audius..."
                  className="w-full pl-9 pr-4 py-2 rounded-lg bg-[#282828] text-sm outline-none focus:ring-1 focus:ring-white/40"
                />
              </div>

              <div className="flex flex-col gap-1.5 max-h-72 overflow-y-auto">
                {[...localAddSuggestions, ...displayedAudiusHits].map((candidate) => {
                  const candId = candidate._id || `audius-${candidate.audiusId}`;
                  return (
                    <div
                      key={candId}
                      className="flex items-center justify-between gap-3 p-2 rounded-lg hover:bg-white/5"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <CoverImage
                          src={candidate.thumbnail?.url}
                          mirrors={candidate.thumbnail?.mirrors}
                          alt={candidate.title}
                          className="w-10 h-10 rounded object-cover shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold truncate">
                            {candidate.title}
                          </p>
                          <p className="text-xs text-gray-400 truncate">
                            {candidate.singer}
                            {!candidate._id && " • Audius"}
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={() => addSongToPlaylist(id, candId)}
                        className="px-4 py-1.5 rounded-full border border-white/25 hover:border-white text-xs font-bold text-white transition shrink-0"
                      >
                        Add
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TRACK TABLE */}
          <div className="px-4 md:px-6">
            <div className="grid grid-cols-12 pb-2 px-3 text-xs uppercase tracking-wider text-gray-400 border-b border-white/10">
              <p className="col-span-6 sm:col-span-5"># Title</p>
              <p className="col-span-3 hidden sm:block">Album</p>
              <p className="col-span-2 hidden md:block">Date added</p>
              <p className="col-span-6 sm:col-span-4 md:col-span-2 flex justify-end items-center">
                <FaClock />
              </p>
            </div>

            {displayedSongs.length === 0 ? (
              <div className="mt-6 text-gray-400 text-sm">
                <p>
                  {filterQuery
                    ? `No tracks matching "${filterQuery}".`
                    : "No songs in this playlist yet."}
                </p>
                {playlistObj && !addPanelOpen && (
                  <button
                    onClick={() => setAddPanelOpen(true)}
                    className="mt-3 px-4 py-2 rounded-full bg-white text-black text-xs font-bold"
                  >
                    Find songs to add
                  </button>
                )}
              </div>
            ) : (
              <div className="mt-2 flex flex-col gap-0.5">
                {displayedSongs.map((track, i) => {
                  const active = selectedSong === track._id && isPlaying;
                  const liked = Boolean(user?.likedSongs?.includes(track._id));

                  return (
                    <div
                      key={track._id}
                      onClick={() => playTrack(track, displayedSongs)}
                      className={`grid grid-cols-12 items-center px-3 ${
                        viewMode === "compact" ? "py-1.5" : "py-2"
                      } rounded-lg hover:bg-white/10 cursor-pointer transition group ${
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
                              {i + 1}
                            </span>
                          )}
                          <span className="hidden group-hover:inline-flex items-center justify-center text-white">
                            {active ? <FaPause size={11} /> : <FaPlay size={11} />}
                          </span>
                        </div>

                        {viewMode === "list" && (
                          <CoverImage
                            src={track.thumbnail?.url}
                            mirrors={track.thumbnail?.mirrors}
                            className="w-10 h-10 rounded object-cover shrink-0"
                            alt={track.title}
                          />
                        )}
                        <div className="min-w-0">
                          <p
                            className={`text-sm font-semibold truncate ${
                              active ? "text-[#1ed760]" : "text-white"
                            }`}
                          >
                            {track.title}
                          </p>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              if (track.singer) {
                                navigate(`/artist/${encodeURIComponent(track.singer)}`);
                              }
                            }}
                            className="text-xs text-gray-400 hover:text-white hover:underline truncate block text-left max-w-full"
                          >
                            {track.singer}
                          </button>
                        </div>
                      </div>

                      <p
                        onClick={(e) => {
                          if (track.album?._id) {
                            e.stopPropagation();
                            navigate(`/album/${track.album._id}`);
                          }
                        }}
                        className="col-span-3 hidden sm:block text-xs text-gray-400 hover:text-white hover:underline truncate pr-2"
                      >
                        {track.album?.title || "Single"}
                      </p>

                      <p className="col-span-2 hidden md:block text-xs text-gray-400 truncate pr-2">
                        {formatRelativeDate(track._addedAt || track.createdAt)}
                      </p>

                      <div
                        className="col-span-6 sm:col-span-4 md:col-span-2 flex justify-end items-center gap-2"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {isCustom && (
                          <button
                            onClick={() => toggleLike(track._id)}
                            title={liked ? "Liked" : "Save to Liked Songs"}
                            className={`p-1 rounded-full transition ${
                              liked
                                ? "text-[#1ed760]"
                                : "text-gray-400 opacity-0 group-hover:opacity-100 hover:text-white"
                            }`}
                          >
                            <FaCheckCircle size={13} />
                          </button>
                        )}
                        <button
                          onClick={() => removeSong(track._id)}
                          title={id ? "Remove from playlist" : "Unlike"}
                          className="p-1.5 rounded-full text-red-400 opacity-0 group-hover:opacity-100 hover:bg-red-500/10 hover:text-red-500 transition"
                        >
                          <FaTrash size={12} />
                        </button>
                        <span className="text-xs text-gray-400 tabular-nums w-9 text-right">
                          {formatDuration(track.duration)}
                        </span>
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

export default PlayList;
