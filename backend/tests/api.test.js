import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config();

process.env.NODE_ENV = "test";
process.env.Jwt_secret = process.env.Jwt_secret || "test_jwt_secret_value_123456";
process.env.MONGO_DB_NAME = "SpotifyTest";

const { default: connectDb } = await import("../database/db.js");
const { createApp } = await import("../index.js");
const { Album } = await import("../models/Albums.js");
const { Song } = await import("../models/Song.js");
const { User } = await import("../models/User.js");

let server;
let baseUrl;

const request = async (path, { method = "GET", body, cookie } = {}) => {
  const headers = {};
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  if (cookie) {
    headers.Cookie = cookie;
  }

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const setCookie = res.headers.get("set-cookie");
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = text;
  }

  return { status: res.status, json, setCookie, headers: res.headers };
};

const extractTokenCookie = (setCookie) => {
  if (!setCookie) return "";
  return setCookie.split(";")[0];
};

before(async () => {
  await connectDb({ exitOnError: false });
  await Promise.all([
    User.deleteMany({}),
    Song.deleteMany({}),
    Album.deleteMany({}),
  ]);

  const app = createApp();
  await new Promise((resolve) => {
    server = app.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

after(async () => {
  await Promise.all([
    User.deleteMany({}),
    Song.deleteMany({}),
    Album.deleteMany({}),
  ]);
  await mongoose.disconnect();
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
});

describe("Spotify Web API", () => {
  let adminCookie = "";
  let userCookie = "";
  let albumId = "";
  let songId = "";
  let playlistId = "";

  it("returns ok health status and JSON 404 for unknown API paths", async () => {
    const health = await request("/api/health");
    assert.equal(health.status, 200);
    assert.equal(health.json.status, "ok");
    assert.equal(health.json.db, true);

    const notFound = await request("/api/does-not-exist");
    assert.equal(notFound.status, 404);
    assert.match(notFound.json.message, /not found/i);
  });

  it("rejects unauthenticated /api/user/me with 401", async () => {
    const res = await request("/api/user/me");
    assert.equal(res.status, 401);
  });

  it("registers first user as admin, second as user, and hides password hashes", async () => {
    const first = await request("/api/user/register", {
      method: "POST",
      body: {
        name: "Admin Tester",
        email: "  Admin@Example.com ",
        password: "password123",
      },
    });
    assert.equal(first.status, 201);
    assert.equal(first.json.user.role, "admin");
    assert.equal(first.json.user.email, "admin@example.com");
    assert.equal(first.json.user.password, undefined);
    assert.match(first.setCookie, /Max-Age=1296000/i);
    adminCookie = extractTokenCookie(first.setCookie);

    const second = await request("/api/user/register", {
      method: "POST",
      body: {
        name: "Regular Listener",
        email: "listener@example.com",
        password: "password123",
      },
    });
    assert.equal(second.status, 201);
    assert.equal(second.json.user.role, "user");
    userCookie = extractTokenCookie(second.setCookie);

    const me = await request("/api/user/me", { cookie: adminCookie });
    assert.equal(me.status, 200);
    assert.equal(me.json.password, undefined);
    assert.equal(me.json.role, "admin");
  });

  it("normalizes email during login and returns complete user object", async () => {
    const login = await request("/api/user/login", {
      method: "POST",
      body: {
        email: "  ADMIN@EXAMPLE.COM  ",
        password: "password123",
      },
    });
    assert.equal(login.status, 200);
    assert.equal(login.json.user.role, "admin");
    assert.equal(login.json.user.name, "Admin Tester");
    assert.ok(Array.isArray(login.json.user.playlists));
    assert.ok(Array.isArray(login.json.user.likedSongs));
  });

  it("returns 503 for forgot-password when email credentials are not configured", async () => {
    const prevUser = process.env.EMAIL_USER;
    process.env.EMAIL_USER = "your_gmail_address";
    const res = await request("/api/user/forgot-password", {
      method: "POST",
      body: { email: "admin@example.com" },
    });
    assert.equal(res.status, 503);
    process.env.EMAIL_USER = prevUser;
  });

  it("enforces admin authorization on song deletion and cascades cleanup", async () => {
    const album = await Album.create({
      title: "Midnight Coding",
      description: "Chill beats",
      artist: "Open Audio",
    });
    albumId = album._id.toString();

    const song = await Song.create({
      title: "Neon Skyline",
      description: "Synthwave test track",
      singer: "Synth Artist",
      genre: "Electronic",
      duration: 185,
      album: album._id,
      audio: { id: "", url: "https://example.com/audio.mp3" },
      source: "audius",
    });
    songId = song._id.toString();

    // Regular user cannot delete song
    const forbidden = await request(`/api/song/${songId}`, {
      method: "DELETE",
      cookie: userCookie,
    });
    assert.equal(forbidden.status, 403);

    // Search & filter work
    const searchRes = await request("/api/song/all?search=skyline&genre=Electronic");
    assert.equal(searchRes.status, 200);
    assert.equal(searchRes.json.length, 1);
    assert.equal(searchRes.json[0]._id, songId);

    // Like, playlist, recently played workflows
    const likeRes = await request(`/api/user/like/${songId}`, {
      method: "POST",
      cookie: userCookie,
    });
    assert.equal(likeRes.status, 200);
    assert.equal(likeRes.json.liked, true);

    const createPl = await request("/api/user/playlist/new", {
      method: "POST",
      cookie: userCookie,
      body: { name: "Focus Mix", description: "Deep work" },
    });
    assert.equal(createPl.status, 201);
    playlistId = createPl.json.playlist._id;

    // Idempotent add-song (calling twice does not silently remove)
    const add1 = await request("/api/user/playlist/add-song", {
      method: "POST",
      cookie: userCookie,
      body: { playlistId, songId },
    });
    assert.equal(add1.status, 200);
    assert.equal(add1.json.alreadyExists, false);

    const add2 = await request("/api/user/playlist/add-song", {
      method: "POST",
      cookie: userCookie,
      body: { playlistId, songId },
    });
    assert.equal(add2.status, 200);
    assert.equal(add2.json.alreadyExists, true);

    // Update playlist
    const updatePl = await request(`/api/user/playlist/${playlistId}`, {
      method: "PUT",
      cookie: userCookie,
      body: { name: "Deep Focus Mix" },
    });
    assert.equal(updatePl.status, 200);
    assert.equal(updatePl.json.playlist.name, "Deep Focus Mix");

    // Recently played increments play count
    const recent = await request(`/api/user/recently-played/${songId}`, {
      method: "POST",
      cookie: userCookie,
    });
    assert.equal(recent.status, 200);
    assert.equal(recent.json.plays, 1);

    const clearRecent = await request("/api/user/recently-played", {
      method: "DELETE",
      cookie: userCookie,
    });
    assert.equal(clearRecent.status, 200);
    assert.equal(clearRecent.json.recentlyPlayed.length, 0);

    // Admin deletes song and cleans up user references
    const delRes = await request(`/api/song/${songId}`, {
      method: "DELETE",
      cookie: adminCookie,
    });
    assert.equal(delRes.status, 200);

    const userAfter = await request("/api/user/me", { cookie: userCookie });
    assert.equal(userAfter.json.likedSongs.length, 0);
    assert.equal(userAfter.json.playlists[0].songs.length, 0);
  });

  it("handles profile update and deleted-user JWT rejection cleanly", async () => {
    const updateProf = await request("/api/user/profile", {
      method: "PUT",
      cookie: userCookie,
      body: { name: "Updated Listener" },
    });
    assert.equal(updateProf.status, 200);
    assert.equal(updateProf.json.user.name, "Updated Listener");

    await User.deleteOne({ email: "listener@example.com" });
    const meAfterDelete = await request("/api/user/me", { cookie: userCookie });
    assert.equal(meAfterDelete.status, 401);
  });

  it("supports following artists, persisting settings, and aggregating artists", async () => {
    const album = await Album.create({
      title: "Midnight Waves",
      description: "Synth sessions",
      artist: "Wave Runner",
    });
    await Song.create({
      title: "Starlight Drive",
      description: "Synthwave cruise",
      singer: "Wave Runner",
      genre: "Electronic",
      duration: 210,
      plays: 12,
      album: album._id,
      audio: { id: "", url: "https://example.com/starlight.mp3" },
      source: "audius",
    });

    const artists = await request("/api/song/artists");
    assert.equal(artists.status, 200);
    assert.ok(artists.json.some((a) => a.name === "Wave Runner"));

    const artistDetail = await request("/api/song/artist/Wave%20Runner");
    assert.equal(artistDetail.status, 200);
    assert.equal(artistDetail.json.trackCount, 1);
    assert.equal(artistDetail.json.totalPlays, 12);

    const follow = await request("/api/user/follow-artist", {
      method: "POST",
      cookie: adminCookie,
      body: { name: "Wave Runner", genre: "Electronic" },
    });
    assert.equal(follow.status, 200);
    assert.equal(follow.json.following, true);
    assert.equal(follow.json.followedArtists.length, 1);

    const unfollow = await request("/api/user/follow-artist", {
      method: "POST",
      cookie: adminCookie,
      body: { name: "Wave Runner" },
    });
    assert.equal(unfollow.status, 200);
    assert.equal(unfollow.json.following, false);
    assert.equal(unfollow.json.followedArtists.length, 0);

    const settingsRes = await request("/api/user/settings", {
      method: "PUT",
      cookie: adminCookie,
      body: {
        compactLibrary: true,
        streamingQuality: "high",
        language: "English (United States)",
        expandedViewOnVideo: true,
        eqPreset: "Bass Boost",
        eqBands: [5, 3, 0, 1, 2, 1],
      },
    });
    assert.equal(settingsRes.status, 200);
    assert.equal(settingsRes.json.settings.compactLibrary, true);
    assert.equal(settingsRes.json.settings.streamingQuality, "high");
    assert.equal(settingsRes.json.settings.language, "English (United States)");
    assert.equal(settingsRes.json.settings.expandedViewOnVideo, true);
    assert.equal(settingsRes.json.settings.eqPreset, "Bass Boost");
  });

  it("fetches free tracks from open-source Audius API", async () => {
    const discover = await request("/api/discover/trending?limit=3");
    assert.equal(discover.status, 200);
    assert.ok(Array.isArray(discover.json.tracks));
    assert.ok(discover.json.tracks.length > 0);
    assert.ok(discover.json.tracks[0].audio?.url);
  });

  it("exposes open-source LRCLIB lyrics and iTunes podcast discovery endpoints", async () => {
    const lyrics = await request("/api/discover/lyrics?title=Get%20Lucky&artist=Daft%20Punk");
    assert.equal(lyrics.status, 200);
    assert.equal(typeof lyrics.json.found, "boolean");

    const podcasts = await request("/api/discover/podcasts?q=technology&limit=3");
    assert.equal(podcasts.status, 200);
    assert.ok(Array.isArray(podcasts.json.podcasts));

    const badFeed = await request("/api/discover/podcasts/episodes?feedUrl=http://127.0.0.1/feed.xml");
    assert.equal(badFeed.status, 400);
  });
});
