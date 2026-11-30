import express from "express";
import { isAdmin, isAuth } from "../middlewares/isAuth.js";
import {
  getDiscoverArtist,
  getPodcastEpisodes,
  getPodcasts,
  getTrackLyrics,
  getTrendingDiscover,
  importDiscoverTrack,
  searchDiscover,
  syncDiscoverCatalog,
} from "../controllers/discoverController.js";

const router = express.Router();

router.get("/trending", getTrendingDiscover);
router.get("/search", searchDiscover);
router.get("/lyrics", getTrackLyrics);
router.get("/podcasts", getPodcasts);
router.get("/podcasts/episodes", getPodcastEpisodes);
router.get("/artist", getDiscoverArtist);

router.post("/sync", isAuth, isAdmin, syncDiscoverCatalog);
router.post("/import", isAuth, isAdmin, importDiscoverTrack);

export default router;
