---
name: repo-release-checks
description: >-
  Execute pre-commit quality gates, documentation updates, branching rules, and CI
  verification before pushing changes to GitHub.
---

# Repository Release & CI Checks

Use this skill before creating commits, opening pull requests, or pushing branches to GitHub.

## Branching Model
- `main`: Production-ready branch; all CI checks must pass before merging.
- `develop`: Active integration branch for upcoming releases.
- Feature / Fix / Docs branches: `feat/<topic>`, `fix/<topic>`, `docs/<topic>`, `ci/<topic>`.

## Required Checks
1. **Backend Integration Suite**:
   `npm test` (runs `node --test backend/tests/*.test.js` against MongoDB).
2. **Frontend Lint**:
   `cd frontend && npm run lint`
3. **Frontend Production Build**:
   `cd frontend && npm run build`
4. **Hygiene Check**:
   - Confirm `.env`, `*.mp4`, `node_modules/`, and `frontend/dist/` are untracked / ignored.
   - Verify documentation (`README.md`, `docs/API.md`, `docs/ARCHITECTURE.md`, `CHANGELOG.md`) reflects any new routes, models, or pages.
   - Verify CI workflow (`.github/workflows/ci.yml`) matches local test and build scripts.
