# Google OAuth Test Report — Swift Courier Frontend

**Date:** 2026-12-30
**Frontend URL:** `https://swift-courier-frontend-rust.vercel.app`
**Backend URL:** `https://swift-courier-backend.vercel.app/api/v1`
**Active Frontend Deployment:** `dpl_HwMNUkcJ95gUec2Sbox5Ft7kkkKd` (READY)
**Overall Status:** **Frontend & Backend Code Verified / Live Google Button BLOCKED on Google Cloud Console Authorized JavaScript Origins (`HTTP 403`)**

## Root Cause Confirmed via Live Headless Chrome (CDP)

Network trace on `https://swift-courier-frontend-rust.vercel.app/login`:
- `GET https://accounts.google.com/gsi/client` → `HTTP 200`
- `GET https://accounts.google.com/gsi/style` → `HTTP 200`
- `GET https://accounts.google.com/gsi/button?...&client_id=1004793965708-cmrks37j88k6uc3ceipkg69ogit0q780.apps.googleusercontent.com...` → **`HTTP 403`**

Checks verified clean:
- `NEXT_PUBLIC_GOOGLE_CLIENT_ID` (frontend, 73 chars) matches `GOOGLE_CLIENT_ID` (backend, 73 chars) exactly.
- `NEXT_PUBLIC_API_BASE_URL` points to `https://swift-courier-backend.vercel.app/api/v1`.
- Backend CORS returns `Access-Control-Allow-Origin: https://swift-courier-frontend-rust.vercel.app` and `Access-Control-Allow-Credentials: true`.
- Backend `POST /api/v1/auth/google` enforces Zod validation (`{}` → `400`) and rejects invalid tokens (`401`).
- Frontend `GoogleLogin.tsx` centers the button with explicit width (`320`), sends `{ idToken }` with `credentials: "include"`, invalidates the `["user"]` query, redirects to `/`, and displays backend error messages clearly.

## Required Action to Unblock End-to-End Google Sign-In

In **Google Cloud Console → APIs & Services → Credentials → OAuth 2.0 Client IDs**, open client `1004793965708-cmrks37j88k6uc3ceipkg69ogit0q780.apps.googleusercontent.com` and add:

- **Authorized JavaScript origins:**
  - `https://swift-courier-frontend-rust.vercel.app`
  - `http://localhost:3000`
- **Authorized redirect URIs** (if redirect mode is enabled):
  - `https://swift-courier-frontend-rust.vercel.app`
  - `http://localhost:3000`

Then verify the OAuth consent screen publishing status is **In Production** (or your Google account is listed under **Test users**), save, wait 1–5 minutes for propagation, and complete an interactive Google Sign-In test on `https://swift-courier-frontend-rust.vercel.app/login`.
