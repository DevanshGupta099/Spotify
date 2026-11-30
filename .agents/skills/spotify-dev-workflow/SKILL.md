---
name: spotify-dev-workflow
description: >-
  Run local development servers, verify MongoDB connectivity, manage admin roles,
  and run test/lint/build verification for the Spotify Web Player workspace.
---

# Local Development & Verification Workflow

Use this skill when starting servers, checking database health, promoting admin users, or validating changes locally.

## Prerequisites
- MongoDB running locally on `127.0.0.1:27017` (or configured via `MONGO_URL` in `.env`).
- Root and `frontend/` dependencies installed (`npm install && cd frontend && npm install`).

## Steps

1. **Verify Environment & Database**
   - Ensure `.env` exists at the repository root (copy from `.env.example` if missing).
   - Confirm `MONGO_URL`, `Jwt_secret`, and `FRONTEND_URL` are set.

2. **Start Development Servers**
   - Backend API (`http://localhost:5000`):
     `npm run dev` (or `npm start` for production mode)
   - Frontend Vite Dev Server (`http://localhost:5173`, proxying `/api` to `:5000`):
     `cd frontend && npm run dev`

3. **Verify Health Endpoint**
   - Check `GET http://localhost:5000/api/health` returns `{ status: "ok", db: true }`.
   - On an empty catalog, startup automatically runs `ensureInitialCatalog()` to sync initial multi-genre tracks and playlists from Audius.

4. **Admin Promotion**
   - The first user registered on an empty database automatically receives `role: "admin"`.
   - To promote an existing user later:
     `npm run make-admin -- user@example.com`

5. **Verification Suite**
   - Backend integration tests: `npm test`
   - Frontend ESLint: `cd frontend && npm run lint`
   - Frontend production bundle: `cd frontend && npm run build`
