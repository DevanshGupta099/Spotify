# Architecture Overview

## Stack Summary

| Layer | Technology | Purpose |
| --- | --- | --- |
| **Backend API** | Node.js (ESM), Express 5, Mongoose 9 | REST API, auth cookies, MongoDB persistence, open-media aggregation |
| **Database** | MongoDB | `User`, `Song`, and `Album` collections |
| **Frontend UI** | React 19, Vite 8, Tailwind CSS 4 | Single-page web player, responsive shell, Canvas Visualizer |
| **Routing & State** | React Router 7, React Context (`UserContext`, `SongContext`) | Protected/admin routes, queue & playback telemetry |
| **External Open APIs** | Audius v1, LRCLIB, iTunes Search + RSS | Music catalog/streams, synced LRC lyrics, podcast episodes |
| **Optional Services** | Cloudinary, Nodemailer (Gmail) | Admin media uploads & password reset emails |

## Directory Structure

```text
.
├── .agents/skills/          # Workspace agent skills (audio APIs, dev workflow, UI design, release checks)
├── .github/                 # CI workflow and PR/issue templates
├── backend/
│   ├── controllers/         # Express route handlers (user, song/album, discover)
│   ├── database/            # MongoDB connection & health tracking
│   ├── middlewares/         # JWT auth, admin guard, Multer uploads, centralized error handler
│   ├── models/              # Mongoose schemas (User, Song, Album)
│   ├── routes/              # Express routers mounted at /api/user, /api/song, /api/discover
│   ├── services/            # Open-source media integrations (audiusService, lyricsService, podcastService)
│   ├── tests/               # Node built-in test runner API integration suite (SpotifyTest DB)
│   └── utils/               # TryCatch wrapper, token cookies, Cloudinary helpers, datauri
├── docs/                    # Architecture & API documentation
├── frontend/
│   ├── public/              # Static assets (default-cover.svg)
│   └── src/
│       ├── components/      # Layout, Navbar, Sidebar, Player, NowPlayingPanel, AudioVisualizer, modals
│       ├── context/         # UserContext and SongContext providers
│       ├── pages/           # Home, Search, Discover, Podcasts, Lyrics, PlayList, Album, Artist, Profile, Settings, Recents, WhatsNew, Admin
│       └── utils/           # Cover/duration/formatting helpers, dominant color extraction
├── scripts/                 # CLI maintenance scripts (makeAdmin.js)
├── AGENTS.md                # Workspace rules & engineering guidelines
└── package.json             # Root backend scripts & dependencies
```

## Media Resilience & Auto-Import Flow

1. **Startup Hydration**: `ensureInitialCatalog()` runs after MongoDB connects and populates initial multi-genre albums and tracks from Audius when `Song.countDocuments() === 0`.
2. **Artwork Mirror Fallback**: `audiusService` probes/orders CDN mirrors and stores `thumbnail.url` + `thumbnail.mirrors[]`. Every UI image passes through `CoverImage`, which automatically advances through mirrors and falls back to `/default-cover.svg` if any CDN node fails.
3. **Seamless User Actions on External Tracks**: External discovery tracks carry runtime IDs (`audius-<id>`). When an authenticated user likes a track, adds it to a playlist, or plays it for history, `resolveSongDocument()` upserts the track via `importAudiusTrackToDb()` so MongoDB references remain consistent.
4. **Cross-Origin Audio Safety**: Third-party audio streams are played on `<audio>` without forcing `crossOrigin="anonymous"`, preventing CORS playback blocks while `AudioVisualizer` renders smooth playback-reactive canvas visuals.
