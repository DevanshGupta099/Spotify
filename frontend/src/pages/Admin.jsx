import React, { useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import Layout from "../components/Layout";
import CoverImage from "../components/CoverImage";
import { SongData } from "../context/Song";
import { MdDelete } from "react-icons/md";
import { FaCheck, FaEdit, FaSyncAlt, FaTimes } from "react-icons/fa";

const SYNC_GENRES = [
  "",
  "Electronic",
  "Hip-Hop/Rap",
  "Pop",
  "House",
  "Lo-Fi",
  "Rock",
  "Ambient",
];

const Admin = () => {
  const {
    albums,
    songs,
    addAlbum,
    updateAlbum,
    deleteAlbum,
    addSong,
    updateSong,
    addThumbnail,
    deleteSong,
    syncAudiusCatalog,
  } = SongData();

  // Album form state
  const [albumTitle, setAlbumTitle] = useState("");
  const [albumDescription, setAlbumDescription] = useState("");
  const [albumArtist, setAlbumArtist] = useState("");
  const [albumFile, setAlbumFile] = useState(null);
  const [albumBusy, setAlbumBusy] = useState(false);

  // Song form state
  const [songTitle, setSongTitle] = useState("");
  const [songDescription, setSongDescription] = useState("");
  const [singer, setSinger] = useState("");
  const [songGenre, setSongGenre] = useState("Music");
  const [album, setAlbum] = useState("");
  const [songAudio, setSongAudio] = useState(null);
  const [songThumb, setSongThumb] = useState(null);
  const [songBusy, setSongBusy] = useState(false);

  // Audius sync state
  const [syncGenre, setSyncGenre] = useState("");
  const [syncBusy, setSyncBusy] = useState(false);

  // Inline edit / delete confirmation state
  const [editingSongId, setEditingSongId] = useState(null);
  const [editSongForm, setEditSongForm] = useState({
    title: "",
    singer: "",
    genre: "",
    description: "",
  });
  const [confirmDeleteSongId, setConfirmDeleteSongId] = useState(null);
  const [confirmDeleteAlbumId, setConfirmDeleteAlbumId] = useState(null);

  const addAlbumHandler = async (e) => {
    e.preventDefault();
    if (!albumFile) {
      toast.error("Please select an album thumbnail image");
      return;
    }

    const formData = new FormData();
    formData.append("title", albumTitle);
    formData.append("description", albumDescription);
    formData.append("artist", albumArtist || "Various Artists");
    formData.append("thumbnail", albumFile);

    setAlbumBusy(true);
    const ok = await addAlbum(formData);
    setAlbumBusy(false);

    if (ok) {
      setAlbumTitle("");
      setAlbumDescription("");
      setAlbumArtist("");
      setAlbumFile(null);
    }
  };

  const addSongHandler = async (e) => {
    e.preventDefault();
    if (!songAudio) {
      toast.error("Please select an audio file");
      return;
    }
    if (!album) {
      toast.error("Please select an album");
      return;
    }

    const formData = new FormData();
    formData.append("title", songTitle);
    formData.append("description", songDescription);
    formData.append("singer", singer);
    formData.append("genre", songGenre);
    formData.append("album", album);
    formData.append("audio", songAudio);
    if (songThumb) {
      formData.append("thumbnail", songThumb);
    }

    setSongBusy(true);
    const ok = await addSong(formData);
    setSongBusy(false);

    if (ok) {
      setSongTitle("");
      setSongDescription("");
      setSinger("");
      setSongGenre("Music");
      setAlbum("");
      setSongAudio(null);
      setSongThumb(null);
    }
  };

  const handleSyncAudius = async () => {
    setSyncBusy(true);
    await syncAudiusCatalog({
      genre: syncGenre,
      playlistLimit: 3,
      trackLimit: 12,
    });
    setSyncBusy(false);
  };

  const startEditSong = (s) => {
    setEditingSongId(s._id);
    setEditSongForm({
      title: s.title || "",
      singer: s.singer || "",
      genre: s.genre || "Music",
      description: s.description || "",
    });
  };

  const saveEditSong = async (id) => {
    const ok = await updateSong(id, editSongForm);
    if (ok) setEditingSongId(null);
  };

  return (
    <Layout>
      <div className="pb-10">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">Admin Dashboard</h1>
            <p className="text-xs text-gray-400 mt-1">
              Manage albums, tracks, or sync free CC/indie tracks from Audius.
            </p>
          </div>
          <Link
            to="/"
            className="bg-white text-black font-bold text-xs py-2 px-4 rounded-full hover:bg-green-400 transition"
          >
            Back to Home
          </Link>
        </div>

        {/* AUDIUS OPEN SOURCE SYNC */}
        <section className="bg-[#181818] border border-green-500/20 p-5 rounded-xl mb-8">
          <h2 className="text-lg font-bold mb-1 text-green-400">
            Sync Free Music via Audius Open Audio API
          </h2>
          <p className="text-xs text-gray-400 mb-4">
            Pulls real trending playlists, tracks, artwork, and streams into MongoDB without duplicate entries or Cloudinary keys.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={syncGenre}
              onChange={(e) => setSyncGenre(e.target.value)}
              className="bg-[#232323] border border-white/10 rounded-lg px-3 py-2 text-sm outline-none"
            >
              {SYNC_GENRES.map((g) => (
                <option key={g || "all"} value={g}>
                  {g ? `Genre: ${g}` : "All Trending Genres"}
                </option>
              ))}
            </select>
            <button
              onClick={handleSyncAudius}
              disabled={syncBusy}
              className="flex items-center gap-2 bg-green-500 text-black font-bold text-xs px-5 py-2.5 rounded-full hover:bg-green-400 transition disabled:opacity-50"
            >
              <FaSyncAlt className={syncBusy ? "animate-spin" : ""} />
              <span>{syncBusy ? "Syncing..." : "Sync from Audius"}</span>
            </button>
          </div>
        </section>

        {/* FORMS GRID */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-10">
          {/* ADD ALBUM */}
          <form
            onSubmit={addAlbumHandler}
            className="bg-[#181818] p-5 rounded-xl border border-white/5"
          >
            <h2 className="text-lg font-bold mb-4">Add Album (Cloudinary)</h2>

            <input
              type="text"
              placeholder="Album Title"
              value={albumTitle}
              onChange={(e) => setAlbumTitle(e.target.value)}
              required
              className="w-full p-3 mb-3 bg-[#242424] rounded-lg text-sm outline-none"
            />
            <input
              type="text"
              placeholder="Artist / Curator Name"
              value={albumArtist}
              onChange={(e) => setAlbumArtist(e.target.value)}
              className="w-full p-3 mb-3 bg-[#242424] rounded-lg text-sm outline-none"
            />
            <input
              type="text"
              placeholder="Album Description"
              value={albumDescription}
              onChange={(e) => setAlbumDescription(e.target.value)}
              required
              className="w-full p-3 mb-3 bg-[#242424] rounded-lg text-sm outline-none"
            />
            <label className="block text-xs text-gray-400 mb-1">
              Cover Image (max 5 MB)
            </label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setAlbumFile(e.target.files?.[0] || null)}
              required
              className="w-full p-2.5 mb-4 bg-[#242424] rounded-lg text-xs"
            />

            <button
              disabled={albumBusy}
              className="bg-green-500 text-black font-bold text-xs px-5 py-2.5 rounded-full hover:bg-green-400 transition disabled:opacity-50"
            >
              {albumBusy ? "Uploading Album..." : "Add Album"}
            </button>
          </form>

          {/* ADD SONG */}
          <form
            onSubmit={addSongHandler}
            className="bg-[#181818] p-5 rounded-xl border border-white/5"
          >
            <h2 className="text-lg font-bold mb-4">Add Song (Cloudinary)</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
              <input
                type="text"
                placeholder="Song Title"
                value={songTitle}
                onChange={(e) => setSongTitle(e.target.value)}
                required
                className="w-full p-3 bg-[#242424] rounded-lg text-sm outline-none"
              />
              <input
                type="text"
                placeholder="Singer / Artist"
                value={singer}
                onChange={(e) => setSinger(e.target.value)}
                required
                className="w-full p-3 bg-[#242424] rounded-lg text-sm outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
              <input
                type="text"
                placeholder="Genre (e.g. Electronic)"
                value={songGenre}
                onChange={(e) => setSongGenre(e.target.value)}
                className="w-full p-3 bg-[#242424] rounded-lg text-sm outline-none"
              />
              <select
                value={album}
                onChange={(e) => setAlbum(e.target.value)}
                required
                className="w-full p-3 bg-[#242424] rounded-lg text-sm outline-none"
              >
                <option value="">Choose Album</option>
                {albums?.map((a) => (
                  <option key={a._id} value={a._id}>
                    {a.title}
                  </option>
                ))}
              </select>
            </div>

            <input
              type="text"
              placeholder="Song Description"
              value={songDescription}
              onChange={(e) => setSongDescription(e.target.value)}
              required
              className="w-full p-3 mb-3 bg-[#242424] rounded-lg text-sm outline-none"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
              <div>
                <label className="block text-xs text-gray-400 mb-1">
                  Audio File (max 25 MB)
                </label>
                <input
                  type="file"
                  accept="audio/*"
                  onChange={(e) => setSongAudio(e.target.files?.[0] || null)}
                  required
                  className="w-full p-2 bg-[#242424] rounded-lg text-xs"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1">
                  Optional Thumbnail
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setSongThumb(e.target.files?.[0] || null)}
                  className="w-full p-2 bg-[#242424] rounded-lg text-xs"
                />
              </div>
            </div>

            <button
              disabled={songBusy}
              className="bg-green-500 text-black font-bold text-xs px-5 py-2.5 rounded-full hover:bg-green-400 transition disabled:opacity-50"
            >
              {songBusy ? "Uploading Song..." : "Add Song"}
            </button>
          </form>
        </div>

        {/* MANAGE ALBUMS */}
        <section className="mb-10">
          <h3 className="text-xl font-bold mb-4">
            Albums ({albums?.length || 0})
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {albums?.map((alb) => (
              <div
                key={alb._id}
                className="bg-[#181818] p-4 rounded-xl flex items-center gap-3 justify-between"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <CoverImage
                    src={alb.thumbnail?.url}
                    mirrors={alb.thumbnail?.mirrors}
                    className="w-14 h-14 rounded-lg object-cover shrink-0"
                    alt={alb.title}
                  />
                  <div className="min-w-0">
                    <p className="font-semibold text-sm truncate">{alb.title}</p>
                    <p className="text-xs text-gray-400 truncate">
                      {alb.artist || alb.source}
                    </p>
                  </div>
                </div>

                {confirmDeleteAlbumId === alb._id ? (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={async () => {
                        await deleteAlbum(alb._id);
                        setConfirmDeleteAlbumId(null);
                      }}
                      className="bg-red-600 text-white px-2.5 py-1 rounded text-xs font-semibold"
                    >
                      Confirm
                    </button>
                    <button
                      onClick={() => setConfirmDeleteAlbumId(null)}
                      className="text-gray-400 px-2 py-1 text-xs"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => {
                        const nextTitle = window.prompt(
                          "Update album title:",
                          alb.title
                        );
                        if (nextTitle && nextTitle.trim()) {
                          updateAlbum(alb._id, { title: nextTitle.trim() });
                        }
                      }}
                      title="Rename album"
                      className="p-2 rounded-full text-gray-400 hover:text-white hover:bg-white/10"
                    >
                      <FaEdit size={13} />
                    </button>
                    <button
                      onClick={() => setConfirmDeleteAlbumId(alb._id)}
                      title="Delete album"
                      className="p-2 rounded-full text-red-400 hover:bg-red-500/10"
                    >
                      <MdDelete size={17} />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* MANAGE SONGS */}
        <section>
          <h3 className="text-xl font-bold mb-4">
            Catalog Songs ({songs?.length || 0})
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {songs?.map((s) => (
              <div
                key={s._id}
                className="bg-[#181818] p-4 rounded-xl flex flex-col justify-between"
              >
                <div>
                  <CoverImage
                    src={s.thumbnail?.url}
                    mirrors={s.thumbnail?.mirrors}
                    className="w-full h-40 object-cover rounded-lg mb-3"
                    alt={s.title}
                  />

                  {!s.thumbnail?.url && (
                    <label className="block mb-2 text-xs text-green-400 cursor-pointer">
                      Upload Thumbnail
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const fd = new FormData();
                          fd.append("thumbnail", file);
                          addThumbnail(s._id, fd);
                        }}
                      />
                    </label>
                  )}

                  {editingSongId === s._id ? (
                    <div className="flex flex-col gap-2">
                      <input
                        value={editSongForm.title}
                        onChange={(e) =>
                          setEditSongForm((f) => ({ ...f, title: e.target.value }))
                        }
                        className="bg-[#252525] rounded px-2.5 py-1.5 text-xs outline-none"
                      />
                      <input
                        value={editSongForm.singer}
                        onChange={(e) =>
                          setEditSongForm((f) => ({ ...f, singer: e.target.value }))
                        }
                        className="bg-[#252525] rounded px-2.5 py-1.5 text-xs outline-none"
                      />
                      <input
                        value={editSongForm.genre}
                        onChange={(e) =>
                          setEditSongForm((f) => ({ ...f, genre: e.target.value }))
                        }
                        className="bg-[#252525] rounded px-2.5 py-1.5 text-xs outline-none"
                      />
                      <div className="flex gap-2">
                        <button
                          onClick={() => saveEditSong(s._id)}
                          className="bg-green-500 text-black px-3 py-1 rounded text-xs font-bold flex items-center gap-1"
                        >
                          <FaCheck size={10} /> Save
                        </button>
                        <button
                          onClick={() => setEditingSongId(null)}
                          className="bg-white/10 px-3 py-1 rounded text-xs flex items-center gap-1"
                        >
                          <FaTimes size={10} /> Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <h4 className="font-semibold text-sm truncate">
                        {s.title}
                      </h4>
                      <p className="text-gray-400 text-xs truncate">
                        {s.singer}
                      </p>
                      <p className="text-[11px] text-gray-500 mt-1">
                        {s.genre || "Music"} • {s.plays || 0} plays
                      </p>
                    </>
                  )}
                </div>

                <div className="flex items-center justify-between mt-3 pt-3 border-t border-white/10">
                  <button
                    onClick={() => startEditSong(s)}
                    className="text-xs text-gray-300 hover:text-white flex items-center gap-1"
                  >
                    <FaEdit /> Edit
                  </button>

                  {confirmDeleteSongId === s._id ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={async () => {
                          await deleteSong(s._id);
                          setConfirmDeleteSongId(null);
                        }}
                        className="bg-red-600 text-white px-2.5 py-1 rounded text-xs font-bold"
                      >
                        Delete
                      </button>
                      <button
                        onClick={() => setConfirmDeleteSongId(null)}
                        className="text-gray-400 text-xs"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => setConfirmDeleteSongId(s._id)}
                      aria-label={`Delete ${s.title}`}
                      className="text-red-400 hover:text-red-500 p-1"
                    >
                      <MdDelete size={18} />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </Layout>
  );
};

export default Admin;
