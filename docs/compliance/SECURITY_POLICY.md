# SECURITY_POLICY.md

## Supported Version

Only the latest deployment built from the `main` branch (`astrixor@1.0.0`) is maintained.

## Architectural Security Model

ASTRIXOR is a strictly client-side Single Page Application (SPA) with:
- Zero backend servers, databases, user accounts, or stored credentials.
- No server-side API secrets or API keys bundled in frontend source or build artifacts.
- Opt-in client-to-client P2P multiplayer (`trystero` over Nostr relays + `BroadcastChannel`), where all incoming peer JSON messages are untrusted external input validated before use.

## Hardening Controls Enforced
1. **Strict HTTP Headers & Content Security Policy (`vercel.json`)**: Restricts scripts (`'self' 'wasm-unsafe-eval'`), blocks inline `<script>` tags, blocks embedding (`frame-ancestors 'none'`, `X-Frame-Options: DENY`), enforces MIME sniffing protection (`nosniff`), limits hardware permissions (`camera=()`, `microphone=()`, `geolocation=()`, `payment=()`, `usb=()`), and restricts `connect-src` WebSockets to the 5 allowlisted Nostr signaling relays.
2. **Zero External Font/Script CDNs**: Fonts are bundled locally via `@fontsource/*`; all JavaScript/WebAssembly dependencies are bundled via Vite at build time.
3. **P2P Input Validation**: Untrusted peer packets (`pose` and `race_cmd`) undergo prototype-pollution key rejection, regex color/ID sanitization, numeric range clamping (`clampFinite`), and allowlist validation against known vehicle/event/biome IDs (`src/multiplayer/multiplayerClient.ts`).
4. **Dependency Hygiene**: Maintain `package-lock.json` integrity, regenerate `docs/compliance/sbom.cdx.json` on dependency updates, and run `npm audit` before releases.

## Vulnerability Reporting

Because ASTRIXOR has no dedicated security team email configured in this repository yet (`MANUAL_REVIEW_REQUIRED.md`), the project owner should configure GitHub Private Vulnerability Reporting or add a verified maintainer contact email before publishing broadly.
