import mongoose from "mongoose";
import TryCatch from "../utils/TryCatch.js";
import getDataurl from "../utils/urlGenerator.js";
import cloudinary, {
  destroyCloudinaryAsset,
  isCloudinaryConfigured,
} from "../utils/cloudinary.js";
import { Album } from "../models/Albums.js";
import { Song } from "../models/Song.js";
import { User } from "../models/User.js";

const requireCloudinary = (res) => {
  if (!isCloudinaryConfigured()) {
    res.status(503).json({
      message:
        "Cloudinary credentials are not configured in .env. Add Cloud_Name, Cloud_Api, and Cloud_Secret to upload local files, or use Discover to sync free Audius tracks.",
    });
    return false;
  }
  return true;
};

/* ================= CREATE ALBUM ================= */
export const createAlbum = TryCatch(async (req, res) => {
  const title = req.body?.title?.trim();
  const description = req.body?.description?.trim();
  const artist = req.body?.artist?.trim() || "Various Artists";

  if (!title || !description) {
    return res
      .status(400)
      .json({ message: "Album title and description are required" });
  }

  if (!req.file) {
    return res.status(400).json({ message: "Album thumbnail image is required" });
  }

  if (!requireCloudinary(res)) return;

  const fileUrl = getDataurl(req.file);
  const cloud = await cloudinary.uploader.upload(fileUrl.content, {
    folder: "spotify/albums",
  });

  const album = await Album.create({
    title,
    description,
    artist,
    thumbnail: {
      id: cloud.public_id,
      url: cloud.secure_url,
    },
    source: "upload",
  });

  res.status(201).json({ message: "Album added successfully", album });
});

/* ================= UPDATE ALBUM ================= */
export const updateAlbum = TryCatch(async (req, res) => {
  const album = await Album.findById(req.params.id);
  if (!album) {
    return res.status(404).json({ message: "Album not found" });
  }

  const { title, description, artist } = req.body;
  if (title !== undefined) {
    if (!title.trim()) {
      return res.status(400).json({ message: "Album title cannot be empty" });
    }
    album.title = title.trim();
  }
  if (description !== undefined) {
    if (!description.trim()) {
      return res.status(400).json({ message: "Album description cannot be empty" });
    }
    album.description = description.trim();
  }
  if (artist !== undefined) {
    album.artist = artist.trim() || "Various Artists";
  }

  if (req.file) {
    if (!requireCloudinary(res)) return;
    const oldId = album.thumbnail?.id;
    const fileUrl = getDataurl(req.file);
    const cloud = await cloudinary.uploader.upload(fileUrl.content, {
      folder: "spotify/albums",
    });
    album.thumbnail = { id: cloud.public_id, url: cloud.secure_url };
    await destroyCloudinaryAsset(oldId, "image");
  }

  await album.save();
  res.json({ message: "Album updated successfully", album });
});

/* ================= DELETE ALBUM ================= */
export const deleteAlbum = TryCatch(async (req, res) => {
  const album = await Album.findById(req.params.id);
  if (!album) {
    return res.status(404).json({ message: "Album not found" });
  }

  const albumSongs = await Song.find({ album: album._id });
  const songIds = albumSongs.map((s) => s._id);

  await Promise.all([
    destroyCloudinaryAsset(album.thumbnail?.id, "image"),
    ...albumSongs.flatMap((s) => [
      destroyCloudinaryAsset(s.audio?.id, "video"),
      destroyCloudinaryAsset(s.thumbnail?.id, "image"),
    ]),
  ]);

  if (songIds.length > 0) {
    await User.updateMany(
      {},
      {
        $pull: {
          likedSongs: { $in: songIds },
          recentlyPlayed: { song: { $in: songIds } },
          "playlists.$[].songs": { $in: songIds },
        },
      }
    );
    await Song.deleteMany({ _id: { $in: songIds } });
  }

  await album.deleteOne();
  res.json({
    message: `Album deleted (${songIds.length} associated song${songIds.length === 1 ? "" : "s"} removed)`,
  });
});

/* ================= GET ALL ALBUMS ================= */
export const getAllAlbums = TryCatch(async (req, res) => {
  const albums = await Album.find().sort({ createdAt: -1 });
  res.json(albums);
});

/* ================= ADD SONG ================= */
export const addSong = TryCatch(async (req, res) => {
  const title = req.body?.title?.trim();
  const description = req.body?.description?.trim();
  const singer = req.body?.singer?.trim();
  const albumId = req.body?.album;
  const genre = req.body?.genre?.trim() || "Music";
  const duration = Number(req.body?.duration) || 0;

  if (!title || !description || !singer || !albumId) {
    return res.status(400).json({
      message: "Title, description, singer, and album are required",
    });
  }

  if (!mongoose.isValidObjectId(albumId)) {
    return res.status(400).json({ message: "Invalid album ID" });
  }

  const albumExists = await Album.exists({ _id: albumId });
  if (!albumExists) {
    return res.status(404).json({ message: "Selected album does not exist" });
  }

  const audioFile = req.files?.audio?.[0] || (req.file?.fieldname === "audio" ? req.file : null);
  const thumbFile = req.files?.thumbnail?.[0] || null;

  if (!audioFile) {
    return res.status(400).json({ message: "Audio file is required" });
  }

  if (!requireCloudinary(res)) return;

  const audioUrl = getDataurl(audioFile);
  const audioCloud = await cloudinary.uploader.upload(audioUrl.content, {
    resource_type: "video",
    folder: "spotify/songs",
  });

  let thumbnail = { id: "", url: "" };
  if (thumbFile) {
    const thumbUrl = getDataurl(thumbFile);
    const thumbCloud = await cloudinary.uploader.upload(thumbUrl.content, {
      folder: "spotify/thumbnails",
    });
    thumbnail = {
      id: thumbCloud.public_id,
      url: thumbCloud.secure_url,
    };
  }

  const song = await Song.create({
    title,
    description,
    singer,
    genre,
    duration,
    album: albumId,
    thumbnail,
    audio: {
      id: audioCloud.public_id,
      url: audioCloud.secure_url,
    },
    source: "upload",
  });

  const populated = await Song.findById(song._id).populate("album");
  res.status(201).json({ message: "Song added successfully", song: populated });
});

/* ================= UPDATE SONG ================= */
export const updateSong = TryCatch(async (req, res) => {
  const song = await Song.findById(req.params.id);
  if (!song) {
    return res.status(404).json({ message: "Song not found" });
  }

  const { title, description, singer, genre, album } = req.body;
  if (title !== undefined) {
    if (!title.trim()) {
      return res.status(400).json({ message: "Song title cannot be empty" });
    }
    song.title = title.trim();
  }
  if (description !== undefined) {
    if (!description.trim()) {
      return res.status(400).json({ message: "Description cannot be empty" });
    }
    song.description = description.trim();
  }
  if (singer !== undefined) {
    if (!singer.trim()) {
      return res.status(400).json({ message: "Singer name cannot be empty" });
    }
    song.singer = singer.trim();
  }
  if (genre !== undefined) {
    song.genre = genre.trim() || "Music";
  }
  if (album !== undefined) {
    if (!mongoose.isValidObjectId(album)) {
      return res.status(400).json({ message: "Invalid album ID" });
    }
    const albumExists = await Album.exists({ _id: album });
    if (!albumExists) {
      return res.status(404).json({ message: "Target album not found" });
    }
    song.album = album;
  }

  await song.save();
  const populated = await Song.findById(song._id).populate("album");
  res.json({ message: "Song updated successfully", song: populated });
});

/* ================= ADD THUMBNAIL TO SONG ================= */
export const addThumbnail = TryCatch(async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: "Thumbnail image is required" });
  }

  const song = await Song.findById(req.params.id);
  if (!song) {
    return res.status(404).json({ message: "Song not found" });
  }

  if (!requireCloudinary(res)) return;

  const oldThumbId = song.thumbnail?.id;
  const fileUrl = getDataurl(req.file);

  const cloud = await cloudinary.uploader.upload(fileUrl.content, {
    folder: "spotify/thumbnails",
  });

  song.thumbnail = {
    id: cloud.public_id,
    url: cloud.secure_url,
  };

  await song.save();
  await destroyCloudinaryAsset(oldThumbId, "image");

  const populated = await Song.findById(song._id).populate("album");
  res.json({ message: "Thumbnail updated", song: populated });
});

/* ================= GET ALL SONGS ================= */
export const getAllSongs = TryCatch(async (req, res) => {
  const { search, genre, album, sort } = req.query;
  const filter = {};

  if (genre && genre !== "All") {
    filter.genre = { $regex: new RegExp(`^${genre.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") };
  }

  if (album && mongoose.isValidObjectId(album)) {
    filter.album = album;
  }

  if (search?.trim()) {
    const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(escaped, "i");
    const matchingAlbums = await Album.find({ title: regex }).select("_id");
    const matchingAlbumIds = matchingAlbums.map((a) => a._id);

    filter.$or = [
      { title: regex },
      { singer: regex },
      { description: regex },
      { genre: regex },
      ...(matchingAlbumIds.length ? [{ album: { $in: matchingAlbumIds } }] : []),
    ];
  }

  const sortOrder = sort === "popular" ? { plays: -1, createdAt: -1 } : { createdAt: -1 };
  const songs = await Song.find(filter).populate("album").sort(sortOrder);
  res.json(songs);
});

/* ================= GET SONGS BY ALBUM ================= */
export const getAllSongsByAlbum = TryCatch(async (req, res) => {
  const album = await Album.findById(req.params.id);
  if (!album) {
    return res.status(404).json({ message: "Album not found" });
  }

  const songs = await Song.find({ album: req.params.id })
    .populate("album")
    .sort({ createdAt: 1 });

  res.json({ album, songs });
});

/* ================= DELETE SONG ================= */
export const deleteSong = TryCatch(async (req, res) => {
  const song = await Song.findById(req.params.id);
  if (!song) {
    return res.status(404).json({ message: "Song not found" });
  }

  await Promise.all([
    destroyCloudinaryAsset(song.audio?.id, "video"),
    destroyCloudinaryAsset(song.thumbnail?.id, "image"),
  ]);

  await User.updateMany(
    {},
    {
      $pull: {
        likedSongs: song._id,
        recentlyPlayed: { song: song._id },
        "playlists.$[].songs": song._id,
      },
    }
  );

  await song.deleteOne();
  res.json({ message: "Song deleted successfully" });
});

/* ================= GET SINGLE SONG ================= */
export const getSingleSong = TryCatch(async (req, res) => {
  const song = await Song.findById(req.params.id).populate("album");
  if (!song) {
    return res.status(404).json({ message: "Song not found" });
  }
  res.json(song);
});

/* ================= INCREMENT PLAY COUNT ================= */
export const recordSongPlay = TryCatch(async (req, res) => {
  const song = await Song.findByIdAndUpdate(
    req.params.id,
    { $inc: { plays: 1 } },
    { returnDocument: "after" }
  );
  if (!song) {
    return res.status(404).json({ message: "Song not found" });
  }
  res.json({ plays: song.plays });
});

/* ================= ARTISTS DIRECTORY ================= */
export const getArtistsDirectory = TryCatch(async (req, res) => {
  const songs = await Song.find().populate("album").sort({ plays: -1, createdAt: -1 });
  const map = new Map();

  for (const song of songs) {
    const name = song.singer?.trim();
    if (!name) continue;
    const key = name.toLowerCase();
    if (!map.has(key)) {
      map.set(key, {
        name,
        genre: song.genre || "Music",
        thumbnail: song.thumbnail || { url: "", mirrors: [] },
        trackCount: 0,
        totalPlays: 0,
        leadSongId: song._id,
      });
    }
    const entry = map.get(key);
    entry.trackCount += 1;
    entry.totalPlays += Number(song.plays) || 0;
  }

  const artists = Array.from(map.values()).sort(
    (a, b) => b.totalPlays - a.totalPlays || b.trackCount - a.trackCount
  );

  res.json(artists);
});

/* ================= SINGLE ARTIST DETAILS ================= */
export const getArtistDetails = TryCatch(async (req, res) => {
  const rawName = decodeURIComponent(req.params.name || "").trim();
  if (!rawName) {
    return res.status(400).json({ message: "Artist name is required" });
  }

  const escaped = rawName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const exactRegex = new RegExp(`^${escaped}$`, "i");
  const partialRegex = new RegExp(escaped, "i");

  let tracks = await Song.find({ singer: exactRegex })
    .populate("album")
    .sort({ plays: -1, createdAt: -1 });

  if (!tracks.length) {
    tracks = await Song.find({ singer: partialRegex })
      .populate("album")
      .sort({ plays: -1, createdAt: -1 });
  }

  const albumMap = new Map();
  let totalPlays = 0;
  const genreCounts = new Map();

  for (const t of tracks) {
    totalPlays += Number(t.plays) || 0;
    if (t.genre) genreCounts.set(t.genre, (genreCounts.get(t.genre) || 0) + 1);
    if (t.album?._id) {
      albumMap.set(t.album._id.toString(), t.album);
    }
  }

  const relatedAlbums = await Album.find({ artist: partialRegex }).sort({ createdAt: -1 });
  for (const alb of relatedAlbums) {
    albumMap.set(alb._id.toString(), alb);
  }

  const topGenre =
    Array.from(genreCounts.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] || "Music";

  res.json({
    name: tracks[0]?.singer || rawName,
    genre: topGenre,
    totalPlays,
    trackCount: tracks.length,
    thumbnail: tracks[0]?.thumbnail || relatedAlbums[0]?.thumbnail || { url: "", mirrors: [] },
    tracks,
    albums: Array.from(albumMap.values()),
  });
});
