# Spotify Web Player

A full-stack **Spotify Web Player** powered by **Express 5**, **Mongoose 9**, **React 19**, **Vite 8**, **Tailwind CSS 4**, and live open-source media providers (**Audius**, **LRCLIB**, and **iTunes Podcasts & RSS**).

## Key Features

- **Open-Source Music Catalog (Zero Hardcoded Tracks)**
  - Automatically hydrates an empty MongoDB database with multi-genre trending playlists, tracks, artwork mirrors, and streamable audio from the public [Audius Open Audio API](https://api.audius.co/v1).
  - Live **Discover** (`/discover`) and **Search / Browse All** (`/search`) across your MongoDB library, Audius catalog, and podcast feeds.
  - Seamless **auto-import**: liking, adding to playlists, or playing any live Audius track persists it cleanly into MongoDB.
- **Synchronized Lyrics & Podcasts**
  - Real-time synced LRC and plain lyrics via [LRCLIB](https://lrclib.net/api) in both the **Now Playing** preview card and dedicated **Lyrics** stage (`/lyrics`) with click-to-seek lines.
  - Public **Podcasts & Shows** directory (`/podcasts`) powered by the iTunes Search API with server-side SSRF-safe RSS XML episode streaming.
- **Rich Web Player Shell**
  - 3-column responsive layout (`Sidebar`, scrollable center `main` stage with dynamic dominant-color hero gradients, toggleable/expandable `NowPlayingPanel`), top `Navbar` with Recent Searches & Listening Activity popovers, bottom `Player`, and mobile bottom navigation.
  - Playback controls: play/pause, seek bar, Fisher-Yates shuffle, repeat (`off` / `all` / `one`), interactive Queue drawer, 6-band Equalizer with live SVG frequency curve, Canvas Visualizer (`Switch to video`), Playback Speed (`0.75x`–`2x`), Sleep Timer, Floating Miniplayer, Fullscreen Player, Media Session API integration, and keyboard shortcuts (`Space`, `Ctrl+K`, `ArrowLeft`/`ArrowRight`, `Shift+N`/`Shift+P`, `M`, `S`, `R`, `L`, `?`).
- **Library, Playlists, Artists & Personalization**
  - Liked Songs, custom playlists with 2x2 cover mosaics, inline track search/add, List/Compact density toggle, sorting, and editing.
  - Artist pages (`/artist/:name`) with Follow/Unfollow, Discography, Popular tracks, and Audius artist bios.
  - What's New (`/whats-new`), Listening Timeline (`/recents`), Profile (`/profile`), Settings (`/settings`), and Admin Dashboard (`/admin`).
- **Security & Auth**
  - JWT `HttpOnly` cookie sessions, normalized email uniqueness, `bcrypt` password hashing, `helmet` headers, auth rate-limiting, `isAdmin` role guards, and cascade cleanup when songs/albums are deleted.

## Quick Start

1. **Install dependencies**:
   ```bash
   npm install
   cd frontend && npm install
   ```

2. **Configure environment**:
   Copy `.env.example` to `.env` and fill in `MONGO_URL`, `MONGO_DB_NAME`, `Jwt_secret`, and `FRONTEND_URL`.
   *(Cloudinary and Gmail credentials are optional — Audius, LRCLIB, and iTunes Podcasts work out of the box with no API keys.)*

3. **Run in development**:
   - Backend API (`http://localhost:5000`):
     ```bash
     npm run dev
     ```
   - Frontend Vite dev server (`http://localhost:5173`, proxies `/api` to `:5000`):
     ```bash
     cd frontend && npm run dev
     ```

4. **Promote a user to admin** *(the first registered account on an empty database is automatically promoted)*:
   ```bash
   npm run make-admin -- you@example.com
   ```

5. **Run verification checks**:
   ```bash
   npm test
   cd frontend && npm run lint && npm run build
   ```

## Documentation

- [Architecture Overview](docs/ARCHITECTURE.md)
- [REST API Reference](docs/API.md)
- [Contributing & Branching Guide](CONTRIBUTING.md)
- [Changelog](CHANGELOG.md)
