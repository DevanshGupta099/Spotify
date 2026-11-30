---
description: Core engineering, open-source media API, security, and UI rules for Spotify Web Player
---

# Spotify Web Player Workspace Rules

1. **Brand Consistency**: Always use **Spotify Web Player**. Never use placeholder copycat wording in code, UI text, docs, or commit messages.
2. **Live Open-Source Media Only**: Music, lyrics, and podcasts must originate from live APIs (`Audius`, `LRCLIB`, `iTunes Podcast Search & RSS`) or authenticated admin uploads — never hardcode tracks or mock streams.
3. **Cross-Origin Media Safety**: Never force `crossOrigin="anonymous"` on `<audio>` elements playing external third-party streams; always render artwork through `CoverImage` for mirror fallback.
4. **Backend Validation & Security**: Wrap async Express routes with `TryCatch`, validate ObjectIds (`mongoose.isValidObjectId`), sanitize user payloads (`sanitizeUser`), guard admin routes (`isAuth` + `isAdmin`), and maintain cascade cleanup on deletions.
5. **Pre-Push Verification**: Ensure `npm test`, `cd frontend && npm run lint`, and `cd frontend && npm run build` pass, and ensure `.env`, `*.mp4`, `node_modules/`, and `frontend/dist/` remain untracked.
