# Workspace Guidelines & Engineering Rules

## Project Identity
- This repository powers the **Spotify Web Player** full-stack music, podcast, and lyrics streaming platform.
- Never use generic placeholder, replica, or derivative branding anywhere in source code, UI copy, comments, documentation, environment templates, tests, or commit messages. Use **Spotify Web Player** consistently.

## Tech Stack & Directory Layout
- **Backend (`backend/`)**: Node.js (ES Modules), Express 5, Mongoose 9, JWT (`HttpOnly` cookie auth), Helmet, CORS, `express-rate-limit`, Multer, Cloudinary (optional uploads).
- **Frontend (`frontend/`)**: React 19, Vite 8, Tailwind CSS 4 (`@tailwindcss/vite`), React Router 7, Axios, Framer Motion, React Icons, React Hot Toast.
- **Database**: MongoDB (`MONGO_URL`, `MONGO_DB_NAME` defaulting to `Spotify`).

## Open-Source Media API Policy
- **Zero hardcoded tracks or mock audio streams.** All music, playlists, lyrics, and podcasts must originate from live open-source/public APIs or authenticated admin uploads:
  1. **Audius Open Audio API** (`https://api.audius.co/v1`): Trending tracks, playlists, search, artist catalogs, and streamable audio.
  2. **LRCLIB API** (`https://lrclib.net/api`): Synchronized LRC and plain track lyrics.
  3. **iTunes Podcast Search & RSS** (`https://itunes.apple.com/search`): Public podcast discovery and RSS audio episodes.
- Always implement strict request timeouts (`AbortSignal.timeout`), graceful fallback mirrors (`CoverImage`), and safe error responses when upstream APIs are slow or unavailable.
- Never force `crossOrigin="anonymous"` on `<audio>` elements playing external third-party streams unless upstream CORS headers explicitly allow it.

## Backend & Security Rules
- Always wrap async Express controllers with `TryCatch`.
- Never expose `password`, `resetPasswordToken`, or `resetPasswordExpire` in API responses; always route user serialization through `sanitizeUser`.
- Always validate `mongoose.isValidObjectId` before querying by ID and return HTTP `400` on malformed IDs.
- Protect all admin routes with both `isAuth` and `isAdmin`.
- Maintain cascade cleanup when deleting songs or albums (`User.likedSongs`, `User.recentlyPlayed`, `User.playlists.$[].songs`, and optional Cloudinary assets).
- Keep `backend/tests/api.test.js` independent and green against a dedicated test database (`SpotifyTest`).

## Frontend & UI Standards
- Match the dark player visual system: `#000000` outer frame, `#121212` panel surfaces, `#181818` / `#242424` elevated cards, `#1ed760` primary action accent, `#b3b3b3` secondary text, and tabular numbers for durations.
- Keep the 3-column desktop shell (`Sidebar`, scrollable `main`, toggleable `NowPlayingPanel`) with full-width top `Navbar`, bottom `Player`, and mobile bottom navigation.
- Always render cover art via `CoverImage` so mirror fallback chains and `/default-cover.svg` prevent broken images.
- Keep `frontend/dist` out of git tracking; verify production builds cleanly with `vite build`.

## Verification Gate Before Committing or Pushing
1. Run backend API tests: `npm test`
2. Run frontend lint and production build: `cd frontend && npm run lint && npm run build`
3. Verify no secrets (`.env`), recordings (`*.mp4`), or `node_modules` are staged.
4. Keep documentation (`README.md`, `docs/API.md`, `docs/ARCHITECTURE.md`, `CHANGELOG.md`, `CONTRIBUTING.md`) and `.github/workflows/ci.yml` aligned with all routes, models, and pages.
