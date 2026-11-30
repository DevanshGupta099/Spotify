import mongoose from "mongoose";

const playlistEntrySchema = new mongoose.Schema(
  {
    song: { type: mongoose.Schema.Types.ObjectId, ref: "Song", required: true },
    addedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const playlistSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    description: { type: String, default: "", trim: true, maxlength: 240 },
    songs: [{ type: mongoose.Schema.Types.ObjectId, ref: "Song" }],
    songEntries: [playlistEntrySchema],
  },
  { timestamps: true }
);

const recentlyPlayedSchema = new mongoose.Schema(
  {
    song: { type: mongoose.Schema.Types.ObjectId, ref: "Song", required: true },
    playedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const followedArtistSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    image: { type: String, default: "" },
    genre: { type: String, default: "Music" },
    audiusId: { type: String, default: "" },
    followedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const settingsSchema = new mongoose.Schema(
  {
    compactLibrary: { type: Boolean, default: false },
    showNowPlayingOnPlay: { type: Boolean, default: true },
    keyboardShortcuts: { type: Boolean, default: true },
    streamingQuality: {
      type: String,
      enum: ["auto", "normal", "high", "very_high"],
      default: "auto",
    },
    normalizeVolume: { type: Boolean, default: false },
    eqPreset: { type: String, default: "Flat" },
    eqBands: { type: [Number], default: () => [0, 0, 0, 0, 0, 0] },
    language: { type: String, default: "English (United Kingdom)" },
    expandedViewOnVideo: { type: Boolean, default: false },
    showActivity: { type: Boolean, default: true },
    publicPlaylists: { type: Boolean, default: true },
  },
  { _id: false }
);

const schema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 60,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    password: {
      type: String,
      required: true,
      select: false,
    },

    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user",
    },

    plan: {
      type: String,
      enum: ["free", "premium"],
      default: "free",
    },

    likedSongs: [{ type: mongoose.Schema.Types.ObjectId, ref: "Song" }],

    playlists: [playlistSchema],

    recentlyPlayed: [recentlyPlayedSchema],

    followedArtists: [followedArtistSchema],

    settings: { type: settingsSchema, default: () => ({}) },

    resetPasswordToken: { type: String, select: false },
    resetPasswordExpire: { type: Date, select: false },
  },
  { timestamps: true }
);

export const User = mongoose.model("User", schema);
