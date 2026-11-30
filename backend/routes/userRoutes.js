import express from "express";
import rateLimit from "express-rate-limit";
import { isAuth } from "../middlewares/isAuth.js";
import {
  addSongToPlaylist,
  clearRecentlyPlayed,
  createPlaylist,
  deletePlaylist,
  forgotPassword,
  loginUser,
  logoutUser,
  myProfile,
  recordRecentlyPlayed,
  registerUser,
  removeSongFromPlaylist,
  resetPassword,
  toggleFollowArtist,
  toggleLikeSong,
  updatePlan,
  updatePlaylist,
  updateProfile,
  updateSettings,
} from "../controllers/userControllers.js";

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === "test" ? 1000 : 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many attempts, please try again later." },
});

router.post("/register", authLimiter, registerUser);
router.post("/login", authLimiter, loginUser);
router.post("/forgot-password", authLimiter, forgotPassword);
router.post("/reset-password/:token", authLimiter, resetPassword);

router.get("/me", isAuth, myProfile);
router.put("/profile", isAuth, updateProfile);
router.put("/plan", isAuth, updatePlan);
router.put("/settings", isAuth, updateSettings);
router.get("/logout", isAuth, logoutUser);

router.post("/like/:id", isAuth, toggleLikeSong);
router.post("/follow-artist", isAuth, toggleFollowArtist);
router.post("/recently-played/:id", isAuth, recordRecentlyPlayed);
router.delete("/recently-played", isAuth, clearRecentlyPlayed);

router.post("/playlist/new", isAuth, createPlaylist);
router.post("/playlist/add-song", isAuth, addSongToPlaylist);
router.post("/playlist/remove-song", isAuth, removeSongFromPlaylist);
router.put("/playlist/:id", isAuth, updatePlaylist);
router.delete("/playlist/:id", isAuth, deletePlaylist);

export default router;
