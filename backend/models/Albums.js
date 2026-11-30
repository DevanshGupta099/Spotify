import mongoose from "mongoose";

const schema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: String,
      required: true,
      trim: true,
    },

    artist: {
      type: String,
      default: "Various Artists",
      trim: true,
    },

    thumbnail: {
      id: String,
      url: String,
      mirrors: [{ type: String }],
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
  {
    timestamps: true,
  }
);

export const Album = mongoose.model("Album", schema);
