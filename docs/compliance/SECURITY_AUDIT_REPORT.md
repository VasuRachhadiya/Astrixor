# SECURITY_AUDIT_REPORT.md

Assessment guided by **OWASP Application Security Verification Standard (ASVS)** & **OWASP Web Security Testing Guide (WSTG)** controls applicable to a client-side 3D WebGL SPA with P2P WebRTC networking.

## Executive Summary
- **Dependency Vulnerabilities (`npm audit`)**: `0` critical, `0` high, `0` moderate, `0` low (`206` total packages post-remediation).
- **Secrets / Credential Exposure**: `0` API keys, tokens, `.env` files, or private secrets present in tracked source or build artifacts (`dist/`).
- **Backend / Database Surface**: **None** (no server endpoints, SQL/NoSQL stores, auth tokens, or file upload APIs).
- **Primary Attack Surface**: Client DOM/XSS, HTTP response headers/CSP, third-party supply chain / CDNs, URL query parameters (`?room=`, `?event=`), and untrusted JSON messages arriving over WebRTC / `BroadcastChannel` in Multiplayer.

## Security Findings & Hardening Applied

| ID | Category | Finding (Pre-Audit) | Severity | Remediation Applied | Test Result |
|---|---|---|---|---|---|
| SEC-01 | CSP & Inline Scripts | Missing `vercel.json` HTTP security headers; `index.html` contained external Google Fonts + inline `onload="this.media='all'"` script | **HIGH** | Removed Google Fonts & inline `onload`; added strict `Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, and `Cross-Origin-Opener-Policy` in `vercel.json` | **PASSED** (Playwright verified `CSP violations: []` while running Rapier WASM + WebGL) |
| SEC-02 | Untrusted P2P Input | `multiplayerClient.ts` trusted raw peer objects from WebRTC/`BroadcastChannel`, risking `NaN`/out-of-bounds physics/camera corruption, invalid hex strings, oversized names, spoofed event IDs, and unbounded peer map growth | **MEDIUM** | Added `sanitizeIncomingPose` and `sanitizeIncomingCmd`: regex ID validation, prototype-pollution key rejection, coordinate/speed finite clamping, strict `#RRGGBB` check, `CARS`/`RACING_EVENTS`/`BIOMES` allowlists, `MAX_ROOM_PEERS = 24` | **PASSED** (Playwright injected poisoned `BroadcastChannel` payloads; malicious peer dropped, malformed values clamped) |
| SEC-03 | Query Parameter Validation | `LoadingScreen.tsx` accepted unsanitized `?event=` and minimally filtered `?room=` from URL search params | **LOW** | Normalized `?room=` strictly to `[A-Z0-9_-]{1,24}` and verified `?event=` against `RACING_EVENTS` allowlist | **PASSED** (Typecheck + build clean) |
| SEC-04 | XSS / DOM Sinks | Scanned codebase via regex (`Select-String`): `0` uses of `dangerouslySetInnerHTML`, `innerHTML`, `eval`, `new Function`, or `document.write` | **INFO** | Confirmed clean JSX auto-escaping everywhere (`RemotePlayers.tsx` `<Html>` renders sanitized text safely) | **PASSED** |
| SEC-05 | Third-Party Relay Exposure | Legacy `trystero` default relay pool triggered dead-relay WebSocket `403`/`502`/`503`/timeout errors & broad WebSocket origins | **LOW** | Restricted `trystero` signaling relays & CSP `connect-src` explicitly to 5 working Nostr relays; added in-app P2P IP/relay notice | **PASSED** (`0` console errors in live Chrome multiplayer test) |

## Remaining Risks (Cannot Be Solved Solely in Frontend Code)
- **WebRTC IP Visibility**: Standard browser WebRTC peer connections reveal IP addresses / ICE candidates among room participants unless routed through a paid TURN relay server. Users are informed before joining.
- **Public Relay Availability & Abuse**: Public Nostr relays are unauthenticated third-party infrastructure outside operator control.
- **Vercel Dashboard / GitHub Account Security**: Maintainer MFA/branch protection must be verified in hosting accounts (`MANUAL REVIEW REQUIRED`).
- **`'wasm-unsafe-eval'` & `style-src 'unsafe-inline'`**: Required by Rapier WebAssembly execution and React/Three.js inline style objects, slightly broadening CSP compared to strict static HTML.
