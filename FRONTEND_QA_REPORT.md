# Frontend QA Report — Swift Courier

**Production URL:** `https://swift-courier-frontend-rust.vercel.app`
**Backend URL:** `https://swift-courier-backend.vercel.app/api/v1`
**Vercel Deployment ID:** `dpl_HwMNUkcJ95gUec2Sbox5Ft7kkkKd` (READY, Next.js 16.3.5 static export)
**Verification Method:** Live headless Google Chrome (CDP) against production URLs
**Test Date:** 2026-12-30

## Issues Found & Fixed (This Pass)

1. **Broken About CTA (`/track` returned 404):** `about-content.tsx` linked to `/track`, which did not exist. Implemented the full `/track` route and `TrackShipmentContent` component wired to the real backend `GET /api/v1/shipments/track/:trackingNumber`.
2. **Broken footer contact links:** `Footer.tsx` displayed Orin Akther's email and phone visually while `href` attributes still pointed to `mailto:hayderbd4290@gmail.com` and `tel:+8801771814597`. Fixed both hrefs and copyright line.
3. **Missing Courier demo user:** The `Courier` button on `/login` (`testcourierdhaka@swift.com`) previously failed because `couriers` had `0` rows. Backend demo seed restored it; live production login now returns `HTTP 200`.
4. **Google Sign-In UX & backend hardening:** Centered the Google button widget with explicit width and improved error messaging; backend now enforces Zod validation and prevents `P2002` errors for non-customer accounts.

## Live Chrome E2E Verification Results

| # | Scenario | Network / Browser Evidence | Result |
| --- | --- | --- | --- |
| 1 | About page loads with Track CTA & fixed footer links | `hasTrackCta: true`, `mailLink: "mailto:orin.akter9013@gmail.com"`, `telLink: "tel:+8801987798527"` | **PASS** |
| 2 | Clicking `Track a Shipment` navigates to `/track` | `path: "/track"`, `h1: "Track your shipment."` | **PASS** |
| 3 | Demo shipment lookup (`SC-DEMO-2026-1001`) | `GET /api/v1/shipments/track/SC-DEMO-2026-1001` → `200`; shows `Mechanical Keyboard & Accessories`, `Dhaka Central Hub`, `Chattogram Port Hub`, `8 events recorded`, `leaksDemoEmail: false` | **PASS** |
| 4 | Direct URL / deep-link reload (`/track?number=SC-DEMO-2026-1003`) | `GET /api/v1/shipments/track/SC-DEMO-2026-1003` → `200`; shows `In Transit`, `6 events recorded` | **PASS** |
| 5 | Shipment not found (`SC-NOPE-9999`) | `GET /api/v1/shipments/track/SC-NOPE-9999` → `404`; UI shows `"Shipment not found"` | **PASS** |
| 6 | Short invalid tracking number (`AB`) | Client validation alert `"at least 4 characters"` shown | **PASS** |
| 7 | Login page renders Courier quick-login button | `loginHasCourierButton: true` (backed by seeded `testcourierdhaka@swift.com` verified `HTTP 200`) | **PASS** |
| 8 | Runtime console errors | `consoleErrors: []` (`0` errors) | **PASS** |
| 9 | Google OAuth button authorization (`/login`) | `accounts.google.com/gsi/button` → `HTTP 403` (missing origin in Google Cloud Console) | **BLOCKED (External)** |

*(Prior verified flows from earlier pass: valid customer login/logout, protected route redirects, reload cookie persistence, `/payment/success`, `/payment/cancel` — all PASS; `/register` OTP sign-up blocked on external Redis Cloud DNS `NXDOMAIN`.)*

## Remaining External Blockers

1. **Google Cloud OAuth Authorized JavaScript Origins:** Add `https://swift-courier-frontend-rust.vercel.app` and `http://localhost:3000` in Google Cloud Console for client ID `1004793965708-cmrks37j88k6uc3ceipkg69ogit0q780.apps.googleusercontent.com`.
2. **Backend Redis Cloud DNS (`NXDOMAIN`):** Replace the dead Redis host (`macrosmooth-hot-sidewalk-66907.db.redis.io`) to restore OTP sign-up/verification/password reset.
