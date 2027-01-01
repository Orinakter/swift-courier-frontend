# Google OAuth Production Report — Swift Courier Frontend

**Date:** 2026-12-30
**Production Frontend URL:** `https://swift-courier-frontend-rust.vercel.app`
**Production Backend URL:** `https://swift-courier-backend.vercel.app/api/v1`
**Active Frontend Deployment:** `dpl_HwMNUkcJ95gUec2Sbox5Ft7kkkKd` (READY)
**Active Backend Deployment:** `dpl_DpirKnH4R2syx6SiugLo3D1CfhjN` (READY)
**Status:** **BLOCKED on Google Cloud Console Authorized Origins / Redirect URIs (user interaction required)**

## Live Visible Chrome Diagnosis (Before/After Inspection)

A real, visible (non-headless) Google Chrome window (`1280×860`) was launched on `https://swift-courier-frontend-rust.vercel.app/login` and inspected via CDP:

| Step | Observed Result | Status |
| --- | --- | --- |
| Live frontend bundle `NEXT_PUBLIC_API_BASE_URL` | `https://swift-courier-backend.vercel.app/api/v1` (len 47, clean — no quotes/whitespace) | **PASS** |
| Live frontend bundle `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | `1004793965708-cmrks37j88k6uc3ceipkg69ogit0q780.apps.googleusercontent.com` (len 73, exact match to backend) | **PASS** |
| Response headers on `/login` | No restrictive `Cross-Origin-Opener-Policy` or `CSP` blocking Google popup | **PASS** |
| `GET https://accounts.google.com/gsi/client` | `HTTP 200` | **PASS** |
| `GET https://accounts.google.com/gsi/style` | `HTTP 200` | **PASS** |
| `GET https://accounts.google.com/gsi/button?...` | **`HTTP 403`** — iframe `document.body.innerText === ""` | **FAIL (External)** |
| Real mouse click (`Input.dispatchMouseEvent`) on Google button (`320×40` at `x: 275, y: 787`) | **No Google popup window opened** | **FAIL (External)** |
| Google `o/oauth2/v2/auth` check with `redirect_uri=http://localhost:3000` | `302` to `accounts.google.com/v3/signin/identifier` (registered!) | **INFO** |
| Google `o/oauth2/v2/auth` check with `redirect_uri=https://swift-courier-frontend-rust.vercel.app` | `302` to `signin/oauth/error` (**`redirect_uri_mismatch`**) | **BLOCKED (External)** |
| Google `gsi/status` check (`Origin: https://swift-courier-frontend-rust.vercel.app`) | `HTTP 403` (`[9]` — unregistered origin) | **BLOCKED (External)** |

## Why Previous Code Fixes Did Not Make the Button Open

- Both frontend (`GoogleAuthProvider`, `GoogleLogin.tsx`, `useGoogleOAuth`, `googleOAuth`) and backend (`POST /api/v1/auth/google`, CORS, `HttpOnly; Secure; SameSite=None` cookies, Zod validation) are wired correctly.
- Because the OAuth client in Google Cloud Console does **not** authorize `https://swift-courier-frontend-rust.vercel.app`, Google itself returns `HTTP 403` for the button iframe, causing clicks on the button to do nothing.

## Final Acceptance Matrix

| Stage | Status |
| --- | --- |
| Original Google Login failure reproduced in visible browser | **PASS** |
| Root cause identified with live Google error evidence | **PASS** |
| Backend OAuth hardening & validation | **PASS** |
| Frontend OAuth integration & error handling | **PASS** |
| Production env vars verified (no secrets exposed) | **PASS** |
| Backend & frontend redeployed and live | **PASS** |
| Google Cloud Console authorized origin added | **BLOCKED (Owner action required)** |
| Interactive Google account sign-in & callback | **BLOCKED (Waiting for Console update + user consent)** |
| Authenticated redirect, refresh persistence & logout via Google | **BLOCKED (Waiting for Google sign-in)** |

## Next Step (Owner Action)

1. Open [Google Cloud Console → APIs & Services → Credentials](https://console.cloud.google.com/apis/credentials) (opened in your default browser).
2. Edit OAuth 2.0 Web Client ID `1004793965708-cmrks37j88k6uc3ceipkg69ogit0q780.apps.googleusercontent.com`.
3. Add **both** origins under **Authorized JavaScript origins** (and **Authorized redirect URIs**):
   - `https://swift-courier-frontend-rust.vercel.app`
   - `http://localhost:3000`
4. Confirm OAuth consent screen allows your account (In Production, or listed under Test users).
5. Save, wait 1–5 minutes, and click **Continue with Google** on `https://swift-courier-frontend-rust.vercel.app/login`.
