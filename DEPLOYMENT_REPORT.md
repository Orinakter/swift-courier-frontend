# Frontend Deployment Report — Swift Courier

**Project:** `swift-courier-frontend` (`prj_pT2g4J0P0ZP4ECrLU5LaH6chynJX`)
**Team / Owner:** `orin-akthers-projects`
**Production URL:** `https://swift-courier-frontend-rust.vercel.app`
**Active Deployment ID:** `dpl_HwMNUkcJ95gUec2Sbox5Ft7kkkKd`
**Deployment Status:** READY (Production, Next.js 16.3.5 static export)
**Connected Backend API:** `https://swift-courier-backend.vercel.app/api/v1`
**Date:** 2026-12-30

## Build & Typecheck Results

- `npx tsc --noEmit`: **PASS** (exit 0)
- `pnpm run build` (`next build` Turbopack): **PASS** (`54/54` static pages prerendered, including `/track`)
- Vercel Production Deploy (`npx vercel --prod --yes`): **PASS** (1m16s, aliased to `https://swift-courier-frontend-rust.vercel.app`)

## Modified & Added Files (This Pass)

- `src/app/(public)/(marketing)/track/page.tsx` — New public `/track` route (wrapped in `<Suspense>` for static export)
- `src/components/layout/public/Track/TrackShipmentContent.tsx` — Complete responsive shipment tracking UI connected to `GET /api/v1/shipments/track/:trackingNumber`
- `src/api/shipment.api.ts` — Added `trackShipmentByNumber()`
- `src/hooks/shipment.hook.ts` — Added `useTrackShipment()`
- `src/types/shipment.type.ts` — Added `IPublicShipmentTracking`, `PublicTrackingEvent`, `PublicTrackingZone`
- `src/lib/constants.ts` — Added `Track` (`/track`) navigation link
- `src/components/layout/modules/GoogleLogin.tsx` — Centered Google button container, set explicit width, and improved error messaging
- `src/components/layout/public/Footer/Footer.tsx` — Fixed broken `mailto:`/`tel:` hrefs to match Orin Akther's contact info, updated footer links to include `/track`, polished copyright line
- `README.md` — Updated live URLs, `/track` docs, demo tracking numbers, Google OAuth setup note, and Orin Akther's About the Developer section
- `FRONTEND_QA_REPORT.md` — Updated with live Chrome E2E verification evidence
- `GOOGLE_OAUTH_TEST_REPORT.md` — Google OAuth root cause and owner action report

*(Previous uncommitted fixes preserved: `LoginForm.tsx`, `RegisterForm.tsx`, `ResendOtpSend.tsx`, `verify-account-form.tsx`.)*

## Live Production Verification Summary

- `https://swift-courier-frontend-rust.vercel.app/about` → `Track` & `Track a Shipment` links verified; footer `mailto:orin.akter9013@gmail.com` and `tel:+8801987798527` verified.
- Clicking `Track a Shipment` navigates cleanly to `/track` (no longer 404).
- Demo tracking `SC-DEMO-2026-1001` (`DELIVERED`, 8 events, `leaksDemoEmail: false`) and deep-link reload `/track?number=SC-DEMO-2026-1003` (`IN_TRANSIT`, 6 events) verified **PASS**.
- `SC-NOPE-9999` → `HTTP 404` (`Shipment not found` UI) and `AB` → inline validation error verified **PASS**.
- Zero runtime console errors (`consoleErrors: []`).

## Remaining External Blockers

1. **Google Cloud Console Authorized JavaScript Origins:** Add `https://swift-courier-frontend-rust.vercel.app` and `http://localhost:3000` to OAuth Client ID `1004793965708-cmrks37j88k6uc3ceipkg69ogit0q780.apps.googleusercontent.com` (see `GOOGLE_OAUTH_TEST_REPORT.md`).
2. **Backend Redis Cloud DNS (`NXDOMAIN`):** Affects email OTP sign-up/verification/password-reset flows on `/register`.
