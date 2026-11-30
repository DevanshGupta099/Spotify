import express from "express";
import { isAdmin, isAuth } from "../middlewares/isAuth.js";
import {
  uploadSongFiles,
  uploadThumbnail,
} from "../middlewares/multer.js";
import {
  addSong,
  addThumbnail,
  createAlbum,
  deleteAlbum,
  deleteSong,
  getAllAlbums,
  getAllSongs,
  getAllSongsByAlbum,
  getArtistDetails,
  getArtistsDirectory,
  getSingleSong,
  recordSongPlay,
  updateAlbum,
  updateSong,
} from "../controllers/songController.js";

const router = express.Router();

// Public catalog reads
router.get("/all", getAllSongs);
router.get("/artists", getArtistsDirectory);
router.get("/artist/:name", getArtistDetails);
router.get("/album/all", getAllAlbums);
router.get("/album/:id", getAllSongsByAlbum);
router.get("/single/:id", getSingleSong);
router.post("/:id/play", recordSongPlay);

// Admin catalog writes
router.post("/album/new", isAuth, isAdmin, uploadThumbnail, createAlbum);
router.put("/album/:id", isAuth, isAdmin, uploadThumbnail, updateAlbum);
router.delete("/album/:id", isAuth, isAdmin, deleteAlbum);

router.post("/new", isAuth, isAdmin, uploadSongFiles, addSong);
router.post("/:id", isAuth, isAdmin, uploadThumbnail, addThumbnail);
router.put("/:id", isAuth, isAdmin, updateSong);
router.delete("/:id", isAuth, isAdmin, deleteSong);

export default router;
