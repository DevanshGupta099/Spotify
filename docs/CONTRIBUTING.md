# Contributing & Release Workflow

Thank you for contributing to the Spotify Web Player repository!

## Branching Strategy

- **`main`**: Production-ready default branch. Only verified changes passing all CI checks should land here.
- **`develop`**: Integration branch for combining feature work prior to releasing to `main`.
- **Feature & Fix Branches**:
  - `feat/<short-topic>` for new capabilities
  - `fix/<short-topic>` for bug fixes
  - `docs/<short-topic>` for documentation updates
  - `ci/<short-topic>` for GitHub Actions and tooling improvements

## Commit Guidelines

Use clear, imperative commit subjects (Conventional Commits encouraged):
- `feat: add LRCLIB synced lyrics endpoint and full-screen view`
- `fix: allow liking and playlisting external Audius tracks`
- `docs: update API reference for podcast RSS endpoints`
- `ci: add MongoDB service container to CI test job`

## Local Verification Before Pushing

Every pull request must pass these checks locally and in GitHub Actions:

1. **Backend Integration Suite**:
   ```bash
   npm test
   ```
2. **Frontend ESLint**:
   ```bash
   cd frontend && npm run lint
   ```
3. **Frontend Production Build**:
   ```bash
   cd frontend && npm run build
   ```
4. **Hygiene**:
   - Do not commit `.env`, `node_modules/`, `frontend/dist/`, or `*.mp4` recordings.
   - Keep `AGENTS.md` and `.agents/skills/` accurate when adding new patterns or services.
