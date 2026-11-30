import mongoose from "mongoose";

const schema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    singer: { type: String, required: true, trim: true },
    genre: { type: String, default: "Music", trim: true },
    duration: { type: Number, default: 0, min: 0 },
    plays: { type: Number, default: 0, min: 0 },

    thumbnail: {
      id: String,
      url: String,
      mirrors: [{ type: String }],
    },

    audio: {
      id: String,
      url: { type: String, required: true },
    },

    album: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Album",
      required: true,
    },

    source: {
      type: String,
      enum: ["upload", "audius"],
      default: "upload",
    },

    externalId: {
      type: String,
      unique: true,
      sparse: true,
    },
  },
  { timestamps: true }
);

schema.index({ title: "text", singer: "text", description: "text", genre: "text" });

export const Song = mongoose.model("Song", schema);
