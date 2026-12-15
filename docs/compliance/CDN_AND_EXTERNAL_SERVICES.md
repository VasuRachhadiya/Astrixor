# CDN_AND_EXTERNAL_SERVICES.md

Inventory of external CDNs, font providers, network endpoints, relays, and hosting platforms inspected before and after remediation.

## 1. Remediated External Resources (Removed)

| Resource Previously Present | Original Purpose | Privacy / Security Issue Found | Remediation Implemented | Verification |
|---|---|---|---|---|
| `https://fonts.googleapis.com/css2?...` & `https://fonts.gstatic.com` (`index.html`) | Load Orbitron, Rajdhani, JetBrains Mono fonts | Transmitted visitor IP addresses and User-Agent headers to Google LLC on every page load without consent; relied on inline `onload="this.media='all'"` script blocking strict CSP | Replaced with locally bundled `@fontsource/orbitron`, `@fontsource/rajdhani`, `@fontsource/jetbrains-mono` (OFL-1.1) imported in `src/main.tsx`; removed `<link>` and inline `onload` from `index.html` | **PASSED** (`External requests prior to Multiplayer: []` in Playwright audit) |

## 2. Active External Services & Network Endpoints (Required Only for Opt-In Multiplayer or Hosting)

| Provider / Endpoint | When Activated | Purpose | Exact Resource / SDK | Privacy & Data Transmitted | Cost & Usage Terms | Availability & Security Notes |
|---|---|---|---|---|---|---|
| **Vercel Inc.** (`astrixor.vercel.app`) | Initial page/asset load | Static SPA hosting & TLS edge delivery | Static HTML/JS/CSS/WASM/WOFF2 from `dist/` | Edge HTTP access logs (IP address, request headers, TLS metadata processed by Vercel) | Free Hobby tier (`team_zrGWaRCJJ0eda9fNxYLsNMfU` personal workspace). **Hobby restricts use to personal/non-commercial projects.** | Controlled via `vercel.json` HTTP security headers & CSP |
| **GitHub** (`VasuRachhadiya/Astrixor`) | Developer push / Vercel CI auto-deploy | Source repository & CI trigger | Git push to `main` triggers Vercel production build | Developer commit metadata only (zero end-user data) | GitHub Free public/private repo limits | Ensure no secrets/credentials exist in commits (none detected) |
| **Public Nostr Relays** (`wss://relay.primal.net`, `wss://relay.snort.social`, `wss://relay.nostr.com`, `wss://relay.nostr.net`, `wss://relay.ditto.pub`) | **Only** when user enters `MULTIPLAYER` screen / joins room | WebRTC SDP signaling discovery via `trystero@0.27.0` (`@trystero-p2p/nostr`) | `@trystero-p2p/nostr` filtered allowlist in `src/multiplayer/multiplayerClient.ts` | Ephemeral Nostr signaling events containing room topic hash, peer key, WebRTC SDP/ICE candidates (may expose IP to relays & peers) | Community-operated public WebSocket relays (zero billing, no API keys, no SLA guarantee) | Restricted in `vercel.json` `connect-src`; mitigated broken legacy default relays (`nostr.chaima.info`, etc.) |
| **Browser WebRTC ICE / STUN / Direct Peer DataChannels** | **Only** during multi-device P2P sessions | Synchronize multiplayer vehicle pose, room chat-free callsign, and race triggers | `RTCPeerConnection` via `trystero` (with `BroadcastChannel` for same-origin tabs) | Peer IP candidates (inherent to WebRTC), sanitized callsign, car choice, 3D position/yaw/speed | Zero external billing | Incoming P2P JSON strictly validated & clamped in `sanitizeIncomingPose` & `sanitizeIncomingCmd` |

## 3. Explicitly Absent Services
- **No** external analytics (Google Analytics, Plausible, Mixpanel, Vercel Analytics disabled/not installed).
- **No** ad networks, CAPTCHAs, payment gateways, email/SMS APIs, AI/LLM APIs, or external databases.
- **No** external CSS/JS CDNs (`unpkg`, `jsdelivr`, `cdnjs`, Bootstrap CDN, Tailwind CDN) anywhere in HTML/JS/CSS.
