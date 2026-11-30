# Changelog

All notable changes to the **Spotify Web Player** project are documented here.

## [2.0.0] - 2026-11-30

### Added
- **Open-Source Media Integrations**:
  - Live **Audius Open Audio API** integration for trending tracks, playlists, multi-genre catalog auto-hydration, live search, artist profiles, and one-click/automatic MongoDB track import.
  - Synchronized LRC & plain lyrics powered by **LRCLIB** with clickable timestamp seeking and live Now Playing preview.
  - Public **Podcasts & Shows** discovery via **iTunes Search API** and SSRF-safe server-side RSS XML episode parsing.
- **Web Player Shell & Pages**:
  - 3-column desktop shell (`Sidebar`, scrollable `main` stage with dominant-color extraction, toggleable/expandable `NowPlayingPanel`) and mobile bottom navigation.
  - New pages: `/discover`, `/podcasts`, `/lyrics`, `/artist/:name`, `/whats-new`, `/recents`, `/settings`, and enhanced `/profile` and `/search` (24-tile Browse All grid + filter pills).
  - Playlist upgrades: 2x2 `PlaylistMosaic` artwork, List/Compact density toggle, in-playlist search & sort, inline catalog + Audius track search panel, and `CreatePlaylistModal`.
  - Player enhancements: Interactive Queue drawer, 6-band Equalizer popover & Settings SVG frequency response curve, Canvas `AudioVisualizer` ("Switch to video"), Devices/Speed (`0.75x`–`2x`) & Sleep Timer popover, Floating Miniplayer, Fullscreen Player, Media Session API, and keyboard shortcuts (`?` modal).
- **Backend & Testing**:
  - Persisted user settings (`language`, `expandedViewOnVideo`, `eqPreset`, `eqBands`, `compactLibrary`, `showNowPlayingOnPlay`, `keyboardShortcuts`, `streamingQuality`, `normalizeVolume`, `showActivity`, `publicPlaylists`).
  - Followed artists, playlist entry timestamps, `DELETE /api/user/recently-played`, and centralized error handling.
  - Automated backend API integration test suite (`npm test` against `SpotifyTest`) and GitHub Actions CI workflow.

### Fixed
- Eliminated duplicate playlist/like issues with idempotent `addSongToPlaylist` and cascade cleanup on song/album deletion.
- Resolved third-party audio CORS playback blocks by removing forced `crossOrigin="anonymous"` from `<audio>` elements and adding artwork CDN mirror fallback chains (`CoverImage`).
- Hardened password reset responses, ObjectId validation, email normalization, and `sanitizeUser` secret projection.
