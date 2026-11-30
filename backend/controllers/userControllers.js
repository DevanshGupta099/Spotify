import crypto from "crypto";
import bcrypt from "bcrypt";
import mongoose from "mongoose";
import nodemailer from "nodemailer";
import TryCatch from "../utils/TryCatch.js";
import generateToken, { getCookieOptions } from "../utils/generateToken.js";
import { User } from "../models/User.js";
import { Song } from "../models/Song.js";
import { importAudiusTrackToDb } from "../services/audiusService.js";

const EMAIL_PLACEHOLDERS = new Set([
  "",
  "your_gmail_address",
  "your_gmail_app_password",
]);

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const isEmailConfigured = () => {
  const user = (process.env.EMAIL_USER || "").trim();
  const pass = (process.env.EMAIL_PASS || "").trim();
  return !EMAIL_PLACEHOLDERS.has(user) && !EMAIL_PLACEHOLDERS.has(pass);
};

const DEFAULT_SETTINGS = {
  compactLibrary: false,
  showNowPlayingOnPlay: true,
  keyboardShortcuts: true,
  streamingQuality: "auto",
  normalizeVolume: false,
  eqPreset: "Flat",
  eqBands: [0, 0, 0, 0, 0, 0],
  language: "English (United Kingdom)",
  expandedViewOnVideo: false,
  showActivity: true,
  publicPlaylists: true,
};

const resolveSongDocument = async (rawId) => {
  if (!rawId) return null;
  const strId = String(rawId).trim();

  if (mongoose.isValidObjectId(strId)) {
    return Song.findById(strId);
  }

  if (strId.startsWith("audius-")) {
    const audiusId = strId.slice("audius-".length).trim();
    if (!audiusId) return null;
    const existing = await Song.findOne({ externalId: `audius-track-${audiusId}` });
    if (existing) return existing;
    const imported = await importAudiusTrackToDb(audiusId);
    return imported?.song || null;
  }

  return undefined;
};

export const sanitizeUser = (user) => {
  if (!user) return null;
  const s = user.settings || {};
  return {
    _id: user._id,
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    plan: user.plan || "free",
    likedSongs: (user.likedSongs || []).map((id) => String(id)),
    playlists: (user.playlists || []).map((p) => {
      const entryMap = new Map(
        (p.songEntries || []).map((e) => [String(e.song), e.addedAt])
      );
      return {
        _id: p._id,
        name: p.name,
        description: p.description || "",
        songs: (p.songs || []).map((id) => String(id)),
        songEntries: (p.songs || []).map((id) => ({
          song: String(id),
          addedAt: entryMap.get(String(id)) || p.updatedAt || p.createdAt,
        })),
        createdAt: p.createdAt,
        updatedAt: p.updatedAt,
      };
    }),
    recentlyPlayed: (user.recentlyPlayed || [])
      .filter((entry) => entry && entry.song)
      .map((entry) => ({
        song: entry.song?._id ? entry.song : String(entry.song),
        playedAt: entry.playedAt,
      })),
    followedArtists: (user.followedArtists || []).map((a) => ({
      name: a.name,
      image: a.image || "",
      genre: a.genre || "Music",
      audiusId: a.audiusId || "",
      followedAt: a.followedAt,
    })),
    settings: {
      compactLibrary: Boolean(s.compactLibrary ?? DEFAULT_SETTINGS.compactLibrary),
      showNowPlayingOnPlay: Boolean(
        s.showNowPlayingOnPlay ?? DEFAULT_SETTINGS.showNowPlayingOnPlay
      ),
      keyboardShortcuts: Boolean(
        s.keyboardShortcuts ?? DEFAULT_SETTINGS.keyboardShortcuts
      ),
      streamingQuality: s.streamingQuality || DEFAULT_SETTINGS.streamingQuality,
      normalizeVolume: Boolean(
        s.normalizeVolume ?? DEFAULT_SETTINGS.normalizeVolume
      ),
      eqPreset: s.eqPreset || DEFAULT_SETTINGS.eqPreset,
      eqBands:
        Array.isArray(s.eqBands) && s.eqBands.length === 6
          ? s.eqBands
          : DEFAULT_SETTINGS.eqBands,
      language: s.language || DEFAULT_SETTINGS.language,
      expandedViewOnVideo: Boolean(
        s.expandedViewOnVideo ?? DEFAULT_SETTINGS.expandedViewOnVideo
      ),
      showActivity: Boolean(s.showActivity ?? DEFAULT_SETTINGS.showActivity),
      publicPlaylists: Boolean(
        s.publicPlaylists ?? DEFAULT_SETTINGS.publicPlaylists
      ),
    },
    createdAt: user.createdAt,
  };
};

export const registerUser = TryCatch(async (req, res) => {
  let { name, email, password } = req.body;

  if (!name?.trim() || !email?.trim() || !password) {
    return res.status(400).json({ message: "All fields are required" });
  }

  email = email.toLowerCase().trim();
  name = name.trim();

  if (!EMAIL_REGEX.test(email)) {
    return res.status(400).json({ message: "Please provide a valid email address" });
  }

  if (password.length < 6) {
    return res
      .status(400)
      .json({ message: "Password must be at least 6 characters long" });
  }

  const existing = await User.findOne({ email });
  if (existing) {
    return res.status(409).json({ message: "An account with this email already exists" });
  }

  const isFirstUser = (await User.countDocuments()) === 0;
  const hashedPassword = await bcrypt.hash(password, 10);

  const user = await User.create({
    name,
    email,
    password: hashedPassword,
    role: isFirstUser ? "admin" : "user",
  });

  generateToken(user._id, res);

  res.status(201).json({
    message: isFirstUser
      ? "Registered as admin (first account)"
      : "User registered successfully",
    user: sanitizeUser(user),
  });
});

export const loginUser = TryCatch(async (req, res) => {
  const rawEmail = req.body?.email;
  const password = req.body?.password;

  if (!rawEmail?.trim() || !password) {
    return res.status(400).json({ message: "Email and password are required" });
  }

  const email = rawEmail.toLowerCase().trim();
  const user = await User.findOne({ email }).select("+password");

  if (!user) {
    return res.status(401).json({ message: "Invalid email or password" });
  }

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    return res.status(401).json({ message: "Invalid email or password" });
  }

  generateToken(user._id, res);

  const populated = await User.findById(user._id).populate({
    path: "recentlyPlayed.song",
    populate: { path: "album" },
  });

  res.status(200).json({
    message: "Login successful",
    user: sanitizeUser(populated || user),
  });
});

export const forgotPassword = TryCatch(async (req, res) => {
  const rawEmail = req.body?.email;
  if (!rawEmail?.trim()) {
    return res.status(400).json({ message: "Email is required" });
  }

  if (!isEmailConfigured()) {
    return res.status(503).json({
      message:
        "Password reset email service is not configured yet. Configure EMAIL_USER and EMAIL_PASS in .env.",
    });
  }

  const email = rawEmail.toLowerCase().trim();
  const user = await User.findOne({ email });
  if (!user) {
    return res.status(404).json({ message: "No user found with this email" });
  }

  const resetToken = crypto.randomBytes(32).toString("hex");
  user.resetPasswordToken = crypto
    .createHash("sha256")
    .update(resetToken)
    .digest("hex");
  user.resetPasswordExpire = Date.now() + 15 * 60 * 1000;

  await user.save();

  const frontendBase = (process.env.FRONTEND_URL || "http://localhost:5173").replace(
    /\/+$/,
    ""
  );
  const resetUrl = `${frontendBase}/reset-password/${resetToken}`;

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });

  try {
    await transporter.sendMail({
      to: user.email,
      subject: "Reset Your Spotify Password",
      html: `<p>Click below to reset your password (valid for 15 minutes):</p>
             <p><a href="${resetUrl}">${resetUrl}</a></p>`,
    });
  } catch (mailError) {
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save();
    return res.status(502).json({
      message: `Failed to send reset email: ${mailError.message}`,
    });
  }

  res.json({ message: "Reset link sent to email" });
});

export const resetPassword = TryCatch(async (req, res) => {
  const newPassword = req.body?.password;
  if (!newPassword || newPassword.length < 6) {
    return res
      .status(400)
      .json({ message: "Password must be at least 6 characters long" });
  }

  const token = crypto
    .createHash("sha256")
    .update(req.params.token)
    .digest("hex");

  const user = await User.findOne({
    resetPasswordToken: token,
    resetPasswordExpire: { $gt: Date.now() },
  }).select("+resetPasswordToken +resetPasswordExpire");

  if (!user) {
    return res.status(400).json({ message: "Reset token is invalid or expired" });
  }

  user.password = await bcrypt.hash(newPassword, 10);
  user.resetPasswordToken = undefined;
  user.resetPasswordExpire = undefined;
  await user.save();

  res.json({ message: "Password reset successful" });
});

export const myProfile = TryCatch(async (req, res) => {
  const user = await User.findById(req.user._id).populate({
    path: "recentlyPlayed.song",
    populate: { path: "album" },
  });

  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  res.json(sanitizeUser(user));
});

export const updateProfile = TryCatch(async (req, res) => {
  const { name, currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select("+password");

  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  if (name !== undefined) {
    if (!name.trim() || name.trim().length < 2) {
      return res.status(400).json({ message: "Name must be at least 2 characters" });
    }
    user.name = name.trim();
  }

  if (newPassword) {
    if (!currentPassword) {
      return res
        .status(400)
        .json({ message: "Current password is required to set a new password" });
    }
    const matches = await bcrypt.compare(currentPassword, user.password);
    if (!matches) {
      return res.status(401).json({ message: "Current password is incorrect" });
    }
    if (newPassword.length < 6) {
      return res
        .status(400)
        .json({ message: "New password must be at least 6 characters" });
    }
    user.password = await bcrypt.hash(newPassword, 10);
  }

  await user.save();

  const updated = await User.findById(user._id).populate({
    path: "recentlyPlayed.song",
    populate: { path: "album" },
  });

  res.json({
    message: "Profile updated successfully",
    user: sanitizeUser(updated || user),
  });
});

export const updatePlan = TryCatch(async (req, res) => {
  const { plan } = req.body;
  if (!["free", "premium"].includes(plan)) {
    return res.status(400).json({ message: "Plan must be 'free' or 'premium'" });
  }

  const user = await User.findByIdAndUpdate(
    req.user._id,
    { plan },
    { returnDocument: "after" }
  ).populate({
    path: "recentlyPlayed.song",
    populate: { path: "album" },
  });

  res.json({
    message:
      plan === "premium"
        ? "Switched to Premium tier"
        : "Switched to Free tier",
    user: sanitizeUser(user),
  });
});

export const logoutUser = TryCatch(async (req, res) => {
  const opts = getCookieOptions();
  res.clearCookie("token", {
    httpOnly: opts.httpOnly,
    sameSite: opts.sameSite,
    secure: opts.secure,
  });

  res.json({ message: "Logged out successfully" });
});

export const toggleLikeSong = TryCatch(async (req, res) => {
  const rawId = req.params.id;
  const resolvedSong = await resolveSongDocument(rawId);
  if (resolvedSong === undefined) {
    return res.status(400).json({ message: "Invalid song ID" });
  }
  if (!resolvedSong) {
    return res.status(404).json({ message: "Song not found" });
  }

  const songId = resolvedSong._id.toString();
  const user = await User.findById(req.user._id);
  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  const alreadyLiked = user.likedSongs.some((id) => id.toString() === songId);
  if (alreadyLiked) {
    user.likedSongs = user.likedSongs.filter((id) => id.toString() !== songId);
  } else {
    user.likedSongs.push(resolvedSong._id);
  }

  await user.save();

  res.json({
    message: alreadyLiked ? "Removed from liked songs" : "Added to liked songs",
    liked: !alreadyLiked,
    songId,
    likedSongs: user.likedSongs.map(String),
  });
});

export const createPlaylist = TryCatch(async (req, res) => {
  const name = req.body?.name?.trim();
  const description = req.body?.description?.trim() || "";

  if (!name) {
    return res.status(400).json({ message: "Playlist name is required" });
  }

  const user = await User.findById(req.user._id);
  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  user.playlists.push({ name, description, songs: [] });
  await user.save();

  const created = user.playlists[user.playlists.length - 1];
  res.status(201).json({
    message: "Playlist created",
    playlist: created,
    playlists: sanitizeUser(user).playlists,
  });
});

export const updatePlaylist = TryCatch(async (req, res) => {
  const playlistId = req.params.id;
  const { name, description } = req.body;

  const user = await User.findById(req.user._id);
  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  const playlist = user.playlists.id(playlistId);
  if (!playlist) {
    return res.status(404).json({ message: "Playlist not found" });
  }

  if (name !== undefined) {
    if (!name.trim()) {
      return res.status(400).json({ message: "Playlist name cannot be empty" });
    }
    playlist.name = name.trim();
  }

  if (description !== undefined) {
    playlist.description = description.trim();
  }

  await user.save();

  res.json({
    message: "Playlist updated",
    playlist,
    playlists: sanitizeUser(user).playlists,
  });
});

export const addSongToPlaylist = TryCatch(async (req, res) => {
  const { playlistId, songId: rawSongId } = req.body;

  if (!playlistId || !rawSongId) {
    return res.status(400).json({ message: "playlistId and songId are required" });
  }

  const resolvedSong = await resolveSongDocument(rawSongId);
  if (resolvedSong === undefined) {
    return res.status(400).json({ message: "Invalid song ID" });
  }
  if (!resolvedSong) {
    return res.status(404).json({ message: "Song not found" });
  }

  const songId = resolvedSong._id.toString();
  const user = await User.findById(req.user._id);
  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  const playlist = user.playlists.id(playlistId);
  if (!playlist) {
    return res.status(404).json({ message: "Playlist not found" });
  }

  const existsInPlaylist = playlist.songs.some((id) => id.toString() === songId);
  if (existsInPlaylist) {
    return res.json({
      message: "Song is already in this playlist",
      alreadyExists: true,
      songId,
      playlists: sanitizeUser(user).playlists,
    });
  }

  playlist.songs.push(resolvedSong._id);
  playlist.songEntries = playlist.songEntries || [];
  playlist.songEntries.push({ song: resolvedSong._id, addedAt: new Date() });
  await user.save();

  res.json({
    message: `Added to "${playlist.name}"`,
    alreadyExists: false,
    songId,
    playlists: sanitizeUser(user).playlists,
  });
});

export const removeSongFromPlaylist = TryCatch(async (req, res) => {
  const { playlistId, songId } = req.body;
  if (!playlistId || !songId) {
    return res.status(400).json({ message: "playlistId and songId are required" });
  }

  const user = await User.findById(req.user._id);
  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  const playlist = user.playlists.id(playlistId);
  if (!playlist) {
    return res.status(404).json({ message: "Playlist not found" });
  }

  playlist.songs = playlist.songs.filter((id) => id.toString() !== songId);
  playlist.songEntries = (playlist.songEntries || []).filter(
    (entry) => entry.song.toString() !== songId
  );
  await user.save();

  res.json({
    message: "Song removed from playlist",
    playlists: sanitizeUser(user).playlists,
  });
});

export const deletePlaylist = TryCatch(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  const playlistId = req.params.id;
  const playlistExists = user.playlists.id(playlistId);
  if (!playlistExists) {
    return res.status(404).json({ message: "Playlist not found" });
  }

  user.playlists = user.playlists.filter((p) => p._id.toString() !== playlistId);
  await user.save();

  res.json({
    message: "Playlist deleted successfully",
    playlists: sanitizeUser(user).playlists,
  });
});

export const recordRecentlyPlayed = TryCatch(async (req, res) => {
  const resolvedSong = await resolveSongDocument(req.params.id);
  if (resolvedSong === undefined) {
    return res.status(400).json({ message: "Invalid song ID" });
  }
  if (!resolvedSong) {
    return res.status(404).json({ message: "Song not found" });
  }

  const song = await Song.findByIdAndUpdate(
    resolvedSong._id,
    { $inc: { plays: 1 } },
    { returnDocument: "after" }
  );

  const songId = song._id.toString();
  const user = await User.findById(req.user._id);
  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  const filtered = (user.recentlyPlayed || []).filter(
    (entry) => entry.song && entry.song.toString() !== songId
  );

  user.recentlyPlayed = [
    { song: song._id, playedAt: new Date() },
    ...filtered,
  ].slice(0, 40);

  await user.save();

  const updated = await User.findById(user._id).populate({
    path: "recentlyPlayed.song",
    populate: { path: "album" },
  });

  res.json({
    plays: song.plays,
    recentlyPlayed: sanitizeUser(updated).recentlyPlayed,
  });
});

export const clearRecentlyPlayed = TryCatch(async (req, res) => {
  const user = await User.findByIdAndUpdate(
    req.user._id,
    { recentlyPlayed: [] },
    { returnDocument: "after" }
  );
  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }
  res.json({
    message: "Listening history cleared",
    recentlyPlayed: [],
  });
});

export const toggleFollowArtist = TryCatch(async (req, res) => {
  const name = req.body?.name?.trim();
  const image = req.body?.image?.trim() || "";
  const genre = req.body?.genre?.trim() || "Music";
  const audiusId = req.body?.audiusId?.trim() || "";

  if (!name) {
    return res.status(400).json({ message: "Artist name is required" });
  }

  const user = await User.findById(req.user._id);
  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  const target = name.toLowerCase();
  const existingIdx = (user.followedArtists || []).findIndex(
    (a) => a.name.trim().toLowerCase() === target
  );

  let following = false;
  if (existingIdx !== -1) {
    user.followedArtists.splice(existingIdx, 1);
  } else {
    user.followedArtists.unshift({ name, image, genre, audiusId, followedAt: new Date() });
    following = true;
  }

  await user.save();

  res.json({
    message: following ? `Following ${name}` : `Unfollowed ${name}`,
    following,
    followedArtists: sanitizeUser(user).followedArtists,
  });
});

export const updateSettings = TryCatch(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  const payload = req.body || {};
  const next = { ...(user.settings?.toObject?.() || user.settings || {}) };

  const boolFields = [
    "compactLibrary",
    "showNowPlayingOnPlay",
    "keyboardShortcuts",
    "normalizeVolume",
    "expandedViewOnVideo",
    "showActivity",
    "publicPlaylists",
  ];
  for (const field of boolFields) {
    if (typeof payload[field] === "boolean") {
      next[field] = payload[field];
    }
  }

  if (typeof payload.language === "string" && payload.language.trim()) {
    next.language = payload.language.trim().slice(0, 60);
  }

  if (
    typeof payload.streamingQuality === "string" &&
    ["auto", "normal", "high", "very_high"].includes(payload.streamingQuality)
  ) {
    next.streamingQuality = payload.streamingQuality;
  }

  if (typeof payload.eqPreset === "string" && payload.eqPreset.trim()) {
    next.eqPreset = payload.eqPreset.trim().slice(0, 40);
  }

  if (Array.isArray(payload.eqBands) && payload.eqBands.length === 6) {
    next.eqBands = payload.eqBands.map((v) => {
      const n = Number(v);
      if (!Number.isFinite(n)) return 0;
      return Math.max(-12, Math.min(12, n));
    });
  }

  user.settings = next;
  await user.save();

  const sanitized = sanitizeUser(user);
  res.json({
    message: "Settings saved",
    settings: sanitized.settings,
    user: sanitized,
  });
});
