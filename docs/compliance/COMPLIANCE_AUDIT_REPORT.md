# COMPLIANCE_AUDIT_REPORT.md — ASTRIXOR Comprehensive Audit Report

## A. Project Details
- **Project Name**: **ASTRIXOR** ("UNLEASH THE ROAD")
- **Version / Baseline Commit**: `astrixor@1.0.0` (Baseline `1e8bd802300eed39ad613d5c083ca7b0ceeeebd2`, backed up on branch `backup/pre-compliance-audit`)
- **Technology Stack**: React `18.3.1`, TypeScript `~5.6.2`, Vite `^6.0.3`, Three.js `^0.170.0`, `@react-three/fiber` `^8.17.10`, `@react-three/drei` `^9.117.3`, `@react-three/rapier` `^1.5.0` / `@dimforge/rapier3d-compat` `^0.14.0`, Zustand `^5.0.2`, Lucide React `^0.468.0`, Trystero `^0.27.0` (`@trystero-p2p/nostr`), Fontsource (`@fontsource/orbitron`, `@fontsource/rajdhani`, `@fontsource/jetbrains-mono`).
- **Architecture**: Strictly client-side Single Page Application (SPA) combining 3D WebGL rendering, client-side Rapier WASM physics, procedural Web Audio synthesis, client `localStorage` persistence, same-origin `BroadcastChannel`, and opt-in P2P WebRTC multiplayer via public Nostr relays. No backend server, no database, and no user account system.
- **Hosting & Deployment**: Static Vite build (`dist/`) deployed on Vercel (`astrixor.vercel.app`, `prj_eLKcovwmq9SQw0ffY0JbDRQUiMYX`) via GitHub `VasuRachhadiya/Astrixor` (`main`).
- **Project Purpose**: Browser-based desktop and mobile 3D open-world racing game (Single-Player Free Roam, Racing Events, Drift Challenges, Time Trials, Vehicle Garage, and Opt-In P2P Multiplayer).

## B. External Resource Inventory (Summary)
- **CDNs & Google Fonts**: **Eliminated.** Google Fonts CDN (`fonts.googleapis.com`, `fonts.gstatic.com`) and inline script loader in `index.html` were replaced with locally bundled Fontsource OFL-1.1 packages (`@fontsource/orbitron`, `@fontsource/rajdhani`, `@fontsource/jetbrains-mono`). Verified `0` third-party network requests during normal startup/gameplay.
- **External Signaling Relays (Opt-In Multiplayer Only)**: 5 public Nostr WebSocket relays (`wss://relay.primal.net`, `wss://relay.snort.social`, `wss://relay.nostr.com`, `wss://relay.nostr.net`, `wss://relay.ditto.pub`) + direct WebRTC peer connections.
- **Analytics / Ads / AI APIs / Captchas / Payment Widgets**: **None present.**

## C. Cost Inventory (Summary)
- **Total Monthly Recurring Cost**: **$0** (Vercel Hobby free hosting + open-source dependencies + community Nostr relays).
- **Key Billing & Policy Warning**: **Vercel Hobby strictly prohibits commercial use.** No automated paid APIs or hidden metered usage APIs exist in the codebase. See [`API_AND_COST_INVENTORY.md`](API_AND_COST_INVENTORY.md).

## D. Intellectual Property & Dependency Licenses
- **Total Dependencies Audited (`package-lock.json`)**: **206** resolved packages (`93` runtime/prod + `114` devDependencies post-remediation).
- **Copyleft Exposure (GPL/LGPL/AGPL)**: **0 packages.**
- **Resolved Licenses**: Permissive open-source licenses (`MIT`, `Apache-2.0`, `BSD-3-Clause`, `ISC`, plus bundled `OFL-1.1` fonts; build-time devDependency `caniuse-lite` is `CC-BY-4.0`). Two packages lacking a `license` field in `package.json` (`@react-three/rapier@1.5.0`, `webgl-constants@1.1.1`) were verified `MIT` via repository `LICENSE` documentation.
- **First-Party Assets**: Bespoke procedural SVG logo/favicon, procedural WebGL meshes/textures, and procedural Web Audio synthesis. Zero unverified stock images/audio/models. See [`ASSET_PROVENANCE.md`](ASSET_PROVENANCE.md), [`THIRD_PARTY_LICENSES.md`](THIRD_PARTY_LICENSES.md), [`DEPENDENCY_INVENTORY.md`](DEPENDENCY_INVENTORY.md), and [`sbom.cdx.json`](sbom.cdx.json).

## E. Security Assessment
- **`npm audit` Result**: **PASSED** (`0` vulnerabilities across 206 packages).
- **Protections Implemented**:
  1. Strict `Content-Security-Policy` + anti-clickjacking (`X-Frame-Options: DENY`), `nosniff`, `Referrer-Policy`, `Permissions-Policy`, and `COOP` added to `vercel.json`.
  2. Removed inline `onload` font loader from `index.html` and eliminated third-party font CDN dependency.
  3. Added schema validation, prototype-pollution guards, hex color regex validation, coordinate/speed clamping, and allowlist enforcement (`CARS`, `RACING_EVENTS`, `BIOMES`) on all incoming P2P WebRTC/`BroadcastChannel` payloads (`src/multiplayer/multiplayerClient.ts`) and URL invite params (`src/screens/LoadingScreen.tsx`).
- **Verification Evidence**: Playwright end-to-end test under active `vercel.json` HTTP headers & CSP passed (`CSP violations: []`, `Console/Page errors: []`, `External requests prior to Multiplayer: []`, `driveTelemetry: {"speedKmh":16,"biome":"city"}`, poisoned payload sanitized/blocked). See [`SECURITY_AUDIT_REPORT.md`](SECURITY_AUDIT_REPORT.md).

## F. Legal & Regulatory Assessment (India & International)
- **India**:
  - *IT Act 2000*: Security hardening & CSP safeguards implemented; no centralized sensitive personal data repository operated.
  - *DPDP Act 2023 & DPDP Rules 2025* (MeitY `G.S.R. 846(E)`): Phase 1 (Nov 13, 2025) & Phase 2 (Nov 13, 2026) commenced; Phase 3 Data Fiduciary rules commence **May 13, 2027**. Local-only single-player data is user-erasable; opt-in P2P IP/callsign notice added; formal privacy page & contact details flagged for Phase 3/commercial rollout.
  - *Copyright Act 1957 & Trade Marks Act 1999*: Open-source attributions created (`NOTICE`); trademark search for `ASTRIXOR` flagged for manual review.
  - *Consumer Protection (E-Commerce) Rules, 2020*: **NOT APPLICABLE** (no sales/commerce/payments).
- **International**:
  - *GDPR / UK GDPR / ePrivacy*: External Google Fonts IP transfer **eliminated**; zero tracking cookies; `CLEAR ALL LOCAL DATA` implemented; P2P IP notice shown prior to joining rooms; operator privacy notice recommended before commercial promotion.
  - *EU AI Act*: **NOT APPLICABLE** (zero runtime AI/LLM inference).

## G. Test & Check Results Ledger

| Check Executed | Command / Harness | Outcome |
|---|---|---|
| TypeScript & Vite Production Build | `npm.cmd run build` (`tsc -b && vite build`) | **PASSED** (0 errors; local `.woff2`/`.woff` fonts bundled) |
| Post-Remediation Dependency Vulnerability Scan | `npm.cmd audit --json` | **PASSED** (`0` vulnerabilities across 206 packages) |
| Strict CSP Header, Zero-CDN, Local Erasure, Sanitization & 3D Drive Audit | `node scratch/verify_compliance_csp.cjs` (Chrome headless) | **PASSED** (`0` CSP violations, `0` console/page errors, `0` pre-MP external requests, storage cleared `null`, P2P injection blocked, `speedKmh: 16`) |
| Live Vercel Production Header Verification (post-deploy) | Pending push + `curl -I` / header inspection | **NOT VERIFIED YET** (verify right after deploying `vercel.json`) |
| Manual Screen-Reader & Real-Device WCAG 2.2 Evaluation | Manual assistive tech review | **NOT TESTED** (`MANUAL_REVIEW_REQUIRED.md`) |

## H. Outstanding Issues (Classified)

| Severity | Finding | Why It Matters & Potential Impact | Recommended Solution & Review Type |
|---|---|---|---|
| **HIGH** | **Vercel Hobby Plan Non-Commercial Restriction** | Hosting on free Hobby tier is strictly restricted to non-commercial/personal use; monetization or business promotion risks suspension | Confirm billing plan in Vercel Dashboard; upgrade to Pro or commercially permitted static host if commercialized (**Legal / Developer Action Required**) |
| **MEDIUM** | **No First-Party Repository `LICENSE` or Contact/Privacy Route Hosted Yet** | Source defaults to all-rights-reserved and lacks a live hosted Privacy Policy contact email prior to commercial/DPDP Rules Phase 3 enforcement | Choose licensing model (`LICENSE`), populate `PRIVACY_POLICY_DRAFT.md`, and link from menu/footer (**Legal / Owner Review**) |
| **MEDIUM** | **WebRTC Direct Peer IP Visibility & Unauthenticated Public Nostr Relays** | WebRTC natively exposes ICE IP candidates between peers in a room; community relays lack SLA guarantees and can drop under load | In-app `ONLINE P2P NOTICE` added; consider self-hosted signaling or optional TURN relay only if scaling commercially (**Technical / Legal Review**) |
| **LOW** | **Viewport Zoom & Full WCAG 2.2 Manual Verification** | `<Canvas>` WebGL 3D gameplay is visual; full keyboard/screen-reader accessibility was not manually tested | Viewport lock removed (`index.html`); perform manual assistive-tech check (**Developer / UX Review**) |
| **INFO** | **No Automated Trademark Search Performed for `ASTRIXOR`** | Commercial franchise naming conflicts cannot be verified via code inspection alone | Conduct IP India / USPTO / EUIPO search before commercial release (**Legal Review**) |

## I. Final Assessment Summary

| Domain | Assessment Rating |
|---|---|
| External CDNs, Fonts & Cost Control | **COMPLIANT WITH CHECKED REQUIREMENT** (Google Fonts removed; $0 cost; external P2P opt-in disclosed) |
| Open-Source Licenses & Attribution | **COMPLIANT WITH CHECKED REQUIREMENT** (All 206 packages permissive/dev-only; `NOTICE`, SBOM & license docs generated) |
| Technical Application Security (Client SPA) | **COMPLIANT WITH CHECKED REQUIREMENT** (CSP/headers configured, 0 npm vulnerabilities, P2P input sanitized; hosting headers pending live re-deploy check) |
| Hosting Platform Commercial Eligibility | **POTENTIAL RISK** (Vercel Hobby restricts commercial use — requires owner confirmation / upgrade before commercial use) |
| Regulatory Privacy Readiness (India DPDP / GDPR) | **POTENTIAL RISK** (Technical safeguards & zero-tracking implemented; operator identity/contact privacy page requires human completion before commercial/Phase 3 operation) |
| Formal Accessibility (WCAG 2.2) & Trademark Clearance | **NOT VERIFIED** (`MANUAL_REVIEW_REQUIRED.md`) |

> **Disclaimer**: This technical compliance, security, and licensing review identifies and mitigates preventable technical and compliance risks based on repository inspection and automated tests as of December 15, 2026. It does not constitute formal legal advice and does not guarantee immunity from regulatory action, claims, or security incidents.
