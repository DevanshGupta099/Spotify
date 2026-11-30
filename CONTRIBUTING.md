# Contributing Guidelines

## Branching Model

- `main`: Production-ready branch. All CI checks must pass before merging.
- `develop`: Active integration branch for upcoming releases.
- Feature / Fix / Docs / CI branches:
  - `feat/<topic>` (e.g., `feat/podcast-player`)
  - `fix/<topic>` (e.g., `fix/playlist-lint`)
  - `docs/<topic>` (e.g., `docs/api-reference`)
  - `ci/<topic>` (e.g., `ci/github-actions`)

## Local Development

1. Ensure MongoDB is running locally on `127.0.0.1:27017` (or set `MONGO_URL` in `.env`).
2. Install dependencies:
   ```bash
   npm install
   cd frontend && npm install
   ```
3. Start backend (`:5000`) and frontend (`:5173`):
   ```bash
   npm run dev
   cd frontend && npm run dev
   ```

## Pre-Commit & PR Quality Gate

Run all checks locally before committing or pushing:

```bash
npm test
cd frontend && npm run lint && npm run build
```

Verify repository hygiene:
- Never commit `.env`, `*.mp4`, `node_modules/`, or `frontend/dist/`.
- Never use placeholder copycat branding anywhere in code, UI copy, or documentation.
- Keep `README.md`, `docs/API.md`, `docs/ARCHITECTURE.md`, and `CHANGELOG.md` updated when adding routes or pages.
