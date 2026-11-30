---
name: spotify-ui-design
description: >-
  Maintain consistent visual layout, color extraction, responsive shell, keyboard shortcuts,
  and component patterns across the React + Tailwind CSS frontend.
---

# Web Player UI & UX Standards

Use this skill when building or styling pages, components, or player controls in `frontend/src/`.

## Layout Shell (`Layout.jsx`)
- **Top Bar (`Navbar.jsx`)**: Logo, back/forward history, Home button, Search bar with shortcut badge (`Ctrl+K`) + Browse trigger + Recent Searches popover (with artwork & per-item clear), What's New bell (`/whats-new`), Activity popover, Premium link, and User Avatar dropdown (Account, Profile, Admin if applicable, Settings, Log out).
- **Left Library (`Sidebar.jsx`)**: Collapsible `Your Library` with `+ Create` modal/action, filter chips (`Playlists`, `Artists`, `Albums`), inline library search/sort, compact mode support (controlled via Settings), pinned `Liked Songs`, custom playlists, and followed artists.
- **Center Stage (`main`)**: Scrollable card container (`#121212`, `rounded-xl`) with dynamic dominant-color hero gradients on Playlists, Albums, and Artist pages.
- **Right Sidebar (`NowPlayingPanel.jsx`)**: Toggleable panel with album header, expand-to-cinema mode toggle, artwork / Canvas Visualizer switch, live Lyrics Preview (`lrclib`), About the Artist card with Follow toggle, Credits, and Next in Queue.
- **Bottom Player (`Player.jsx`)**: Left track info + Like + Add to Playlist; Center Shuffle / Prev / Play-Pause / Next / Repeat + interactive seek bar; Right Equalizer/Lyrics/Queue/Device/Volume/Miniplayer/Fullscreen controls.

## Component Rules
- Reuse `CoverImage` for all thumbnails and `HorizontalShelf` for scrollable carousels.
- Use `PlaylistMosaic` for multi-track playlists (2x2 cover collage when 4+ unique covers exist).
- Extract dominant hero colors client-side with safe CORS fallback (`utils/color.js`).
- Guard global keyboard shortcuts (`Space`, `ArrowLeft`, `ArrowRight`, `M`, `Ctrl+K`, `?`) whenever focus is inside an input, textarea, select, or `contenteditable` element, and respect `user.settings.keyboardShortcuts`.
