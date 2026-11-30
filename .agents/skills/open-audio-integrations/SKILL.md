---
name: open-audio-integrations
description: >-
  Integrate and maintain open-source media providers (Audius, LRCLIB, iTunes Podcasts)
  with mirror fallbacks, MongoDB auto-import, and resilient error handling.
---

# Open-Source Media API Integrations

Use this skill when modifying or debugging music discovery, track streaming, lyrics synchronization, or podcast playback.

## Providers & Responsibilities

1. **Audius Open Audio API (`backend/services/audiusService.js`)**
   - Base URL: `https://api.audius.co/v1` (no API key required; passes `app_name`).
   - Provides trending tracks, trending playlists, track search, artist/user search, and artist track listings.
   - Artwork URLs use `buildArtworkCandidates` + `resolveFastArtwork` to store a primary URL plus `mirrors[]` so `CoverImage` automatically falls back on CDN latency or errors.
   - **Auto-import on User Action**: When an authenticated user likes, adds to a playlist, or records recently played for an external `audius-<id>` track, backend helpers resolve and upsert that track into MongoDB automatically via `importAudiusTrackToDb` so every discovered track works seamlessly across user libraries.

2. **LRCLIB Lyrics API (`backend/services/lyricsService.js`)**
   - Base URL: `https://lrclib.net/api` (open-source, no API key).
   - Queries `/get` or `/search` by track title and artist name, returning parsed synced LRC lines (`[{ time, text }]`) plus plain lyrics.
   - Results should handle network timeouts gracefully (`404`/empty lyrics payload instead of crashing playback).

3. **Podcast Discovery & RSS Episodes (`backend/services/podcastService.js`)**
   - Uses iTunes public Search API (`https://itunes.apple.com/search?media=podcast`) for show metadata and RSS feed URLs.
   - Fetches and parses RSS XML `<item>` enclosures server-side (SSRF-safe `http`/`https` validation and timeout cap) so podcast episodes stream directly in the global audio player.

## Playback & CORS Guidelines
- Do **not** attach `crossOrigin="anonymous"` to the `<audio>` element for arbitrary external streams that omit `Access-Control-Allow-Origin` headers, or browsers will block audio output.
- Implement canvas visualizers safely without breaking cross-origin `<audio>` playback.
