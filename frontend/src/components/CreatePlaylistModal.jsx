import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { FaMusic, FaTimes } from "react-icons/fa";
import { SongData } from "../context/Song";
import { UserData } from "../context/User";

const CreatePlaylistModal = () => {
  const { createPlaylistOpen, setCreatePlaylistOpen } = SongData();
  const { createPlaylist } = UserData();
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!createPlaylistOpen) return null;

  const handleClose = () => {
    if (submitting) return;
    setCreatePlaylistOpen(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSubmitting(true);
    const created = await createPlaylist(name.trim(), description.trim());
    setSubmitting(false);
    if (created?._id) {
      setName("");
      setDescription("");
      setCreatePlaylistOpen(false);
      navigate(`/playlist/${created._id}`);
    }
  };

  return (
    <div
      onClick={handleClose}
      className="fixed inset-0 z-[80] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-[#282828] border border-white/10 rounded-2xl shadow-2xl p-6 text-white"
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-[#1ed760]/15 text-[#1ed760] flex items-center justify-center">
              <FaMusic size={15} />
            </div>
            <h2 className="text-lg font-bold">Create playlist</h2>
          </div>
          <button
            onClick={handleClose}
            aria-label="Close create playlist modal"
            className="p-2 rounded-full text-gray-400 hover:text-white hover:bg-white/10 transition"
          >
            <FaTimes />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1">
              Name
            </label>
            <input
              type="text"
              autoFocus
              maxLength={80}
              placeholder="My Playlist #1"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#181818] border border-white/10 text-sm outline-none focus:border-[#1ed760]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1">
              Description (optional)
            </label>
            <textarea
              rows={3}
              maxLength={240}
              placeholder="Add an optional description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#181818] border border-white/10 text-sm outline-none focus:border-[#1ed760] resize-none"
            />
          </div>

          <div className="flex justify-end gap-2 mt-1">
            <button
              type="button"
              onClick={handleClose}
              className="px-4 py-2 rounded-full text-xs font-bold text-gray-300 hover:text-white hover:bg-white/10 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || !name.trim()}
              className="px-5 py-2 rounded-full text-xs font-bold bg-[#1ed760] text-black hover:bg-[#3be477] transition disabled:opacity-50"
            >
              {submitting ? "Creating..." : "Create"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreatePlaylistModal;
