# REST API Reference

Base URL (local dev): `http://localhost:5000` (Vite dev server proxies `/api/*` automatically).

Authentication uses an `HttpOnly` JWT cookie named `token` (15-day expiry).

---

## Health

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Returns `{ status: "ok" \| "degraded", db: boolean, uptime: number }` |

---

## Users, Auth, Playlists & Settings (`/api/user`)

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/user/register` | Public (rate-limited) | Register user (`name`, `email`, `password`). First user becomes `admin`. |
| `POST` | `/api/user/login` | Public (rate-limited) | Login (`email`, `password`). Sets `token` cookie and returns sanitized user. |
| `POST` | `/api/user/forgot-password` | Public (rate-limited) | Sends password reset link via Gmail SMTP (`503` if unconfigured). |
| `POST` | `/api/user/reset-password/:token` | Public (rate-limited) | Resets password using one-time SHA-256 hashed token. |
| `GET` | `/api/user/me` | `isAuth` | Returns sanitized current user profile, playlists, followed artists, settings, and populated `recentlyPlayed`. |
| `PUT` | `/api/user/profile` | `isAuth` | Update `name` and/or password (`currentPassword`, `newPassword`). |
| `PUT` | `/api/user/plan` | `isAuth` | Switch membership tier (`free` or `premium`). |
| `PUT` | `/api/user/settings` | `isAuth` | Persist user preferences (`compactLibrary`, `showNowPlayingOnPlay`, `expandedViewOnVideo`, `keyboardShortcuts`, `streamingQuality`, `normalizeVolume`, `eqPreset`, `eqBands`, `language`, `showActivity`, `publicPlaylists`). |
| `GET` | `/api/user/logout` | `isAuth` | Clears `token` cookie. |
| `POST` | `/api/user/like/:id` | `isAuth` | Toggle song like (`ObjectId` or `audius-<id>` auto-imported). |
| `POST` | `/api/user/follow-artist` | `isAuth` | Toggle follow/unfollow artist (`{ name, image, genre, audiusId }`). |
| `POST` | `/api/user/recently-played/:id` | `isAuth` | Record listening event & increment track play count. |
| `DELETE` | `/api/user/recently-played` | `isAuth` | Clear current user's listening history. |
| `POST` | `/api/user/playlist/new` | `isAuth` | Create custom playlist (`{ name, description }`). |
| `PUT` | `/api/user/playlist/:id` | `isAuth` | Update playlist `name` and/or `description`. |
| `DELETE` | `/api/user/playlist/:id` | `isAuth` | Delete custom playlist. |
| `POST` | `/api/user/playlist/add-song` | `isAuth` | Idempotently add track (`{ playlistId, songId }`, supports `audius-<id>`). |
| `POST` | `/api/user/playlist/remove-song` | `isAuth` | Remove track (`{ playlistId, songId }`). |

---

## Catalog, Albums, Songs & Artists (`/api/song`)

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/song/all` | Public | Query tracks (`?search=`, `?genre=`, `?album=`). |
| `GET` | `/api/song/artists` | Public | Aggregate directory of catalog artists with play counts and tracks. |
| `GET` | `/api/song/artist/:name` | Public | Fetch catalog tracks, albums, and play stats for an artist. |
| `GET` | `/api/song/album/all` | Public | List all albums sorted newest-first. |
| `GET` | `/api/song/album/:id` | Public | Get single album metadata and all belonging tracks. |
| `GET` | `/api/song/single/:id` | Public | Fetch single track metadata. |
| `POST` | `/api/song/:id/play` | Public | Increment play count for anonymous playback. |
| `POST` | `/api/song/album/new` | `isAuth` + `isAdmin` | Create album with thumbnail (`multipart/form-data`). |
| `PUT` | `/api/song/album/:id` | `isAuth` + `isAdmin` | Update album metadata and/or thumbnail. |
| `DELETE` | `/api/song/album/:id` | `isAuth` + `isAdmin` | Delete album, belonging tracks, user references, and Cloudinary assets. |
| `POST` | `/api/song/new` | `isAuth` + `isAdmin` | Upload new song with audio + optional thumbnail. |
| `POST` | `/api/song/:id` | `isAuth` + `isAdmin` | Replace song thumbnail image. |
| `PUT` | `/api/song/:id` | `isAuth` + `isAdmin` | Update song metadata (`title`, `description`, `singer`, `genre`, `album`). |
| `DELETE` | `/api/song/:id` | `isAuth` + `isAdmin` | Delete song with cascade user cleanup and Cloudinary deletion. |

---

## Open-Source Media Discovery (`/api/discover`)

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/discover/trending` | Public | Fetch live trending tracks & curated playlists from Audius (`?genre=`, `?time=`, `?limit=`). |
| `GET` | `/api/discover/search` | Public | Search free Audius tracks (`?q=`, `?limit=`). |
| `GET` | `/api/discover/artist` | Public | Fetch live Audius artist bio, follower stats, and tracks (`?name=`). |
| `GET` | `/api/discover/lyrics` | Public | Fetch synchronized LRC & plain lyrics from LRCLIB (`?title=`, `?artist=`). |
| `GET` | `/api/discover/podcasts` | Public | Search public podcasts via iTunes Search API (`?q=`, `?category=`, `?limit=`). |
| `GET` | `/api/discover/podcasts/episodes` | Public | Parse SSRF-validated RSS XML podcast episodes (`?feedUrl=`, `?title=`, `?artwork=`, `?limit=`). |
| `POST` | `/api/discover/sync` | `isAuth` + `isAdmin` | Sync trending genre/playlist packs from Audius into MongoDB. |
| `POST` | `/api/discover/import` | `isAuth` + `isAdmin` | Import a specific Audius track by `audiusId` into MongoDB. |
