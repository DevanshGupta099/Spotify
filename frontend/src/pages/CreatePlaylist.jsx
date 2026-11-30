import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import Layout from "../components/Layout";
import { UserData } from "../context/User";

const CreatePlaylist = () => {
  const { createPlaylist } = UserData();
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const submitHandler = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;

    setSubmitting(true);
    const created = await createPlaylist(name.trim(), description.trim());
    setSubmitting(false);

    if (created?._id) {
      navigate(`/playlist/${created._id}`);
    }
  };

  return (
    <Layout>
      <div className="max-w-lg mt-6 mx-auto text-white pb-6">
        <h1 className="text-2xl md:text-3xl font-bold mb-6">
          Create New Playlist
        </h1>

        <form onSubmit={submitHandler} className="flex flex-col gap-4">
          <div>
            <label className="block text-xs text-gray-400 mb-1.5">
              Playlist Name
            </label>
            <input
              type="text"
              placeholder="e.g., Late Night Lo-Fi"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-[#1f1f1f] p-3.5 rounded-lg outline-none border border-white/10 focus:border-green-500 text-sm"
              required
            />
          </div>

          <div>
            <label className="block text-xs text-gray-400 mb-1.5">
              Description (optional)
            </label>
            <textarea
              rows={3}
              placeholder="What's the vibe of this playlist?"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full bg-[#1f1f1f] p-3.5 rounded-lg outline-none border border-white/10 focus:border-green-500 text-sm resize-none"
            />
          </div>

          <button
            disabled={submitting}
            className="bg-green-500 text-black py-3 rounded-full font-bold hover:bg-green-400 transition disabled:opacity-50"
          >
            {submitting ? "Creating..." : "Create Playlist"}
          </button>
        </form>
      </div>
    </Layout>
  );
};

export default CreatePlaylist;
