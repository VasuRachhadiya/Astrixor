# PRIVACY_COMPLIANCE_NOTES.md

Analysis of personal data exposure, browser storage, P2P multiplayer telemetry, and regional legal applicability for **ASTRIXOR**.

## 1. Personal & Device Data Processed
- **No Accounts / Authentication / PII Database**: ASTRIXOR does **not** collect names (legal names), email addresses, phone numbers, physical addresses, passwords, payment details, GPS coordinates, uploaded documents, or analytics profiles.
- **Browser `localStorage` (Client-Only)**:
  - `astrixor_settings_v1`: speed unit, quality, weather, audio volumes, camera mode, touch controls.
  - `astrixor_garage_v1`: selected vehicle and hex paint colors.
  - `astrixor_records_v1`: best lap times, drift scores, finishing positions.
  - `astrixor_mp_name_v1`: self-chosen nickname/callsign (`RACER-XXX`).
  - Users can delete all 4 keys immediately in `Settings -> CLEAR ALL LOCAL DATA`.
- **Browser Sensors (`DeviceOrientationEvent`)**: Accessed strictly locally when the user selects Mobile `TILT` steering mode (and asks iOS permission explicitly via `requestPermission()`). Orientation angles are never transmitted in single-player or P2P multiplayer.
- **Opt-In Online Multiplayer (`MultiplayerScreen`)**:
  - Connecting to a room establishes WebSocket connections to 5 public Nostr relays and direct WebRTC `RTCPeerConnection` links to peers in that room.
  - Under WebRTC ICE negotiation, **your IP address and ICE candidates** can become visible to other participants in the same room and potentially signaling relays, alongside your chosen callsign, vehicle choice, and 3D pose.
  - **In-App Disclosure Added**: `MultiplayerScreen` now displays an explicit `ONLINE P2P NOTICE` prior to launch.

## 2. Indian Legal & Regulatory Review
1. **Information Technology Act, 2000 & IT (Reasonable Security Practices) Rules, 2011**: Does not store SPDI (passwords, financial/health/biometric data) on any backend; however, unauthorized access / cyber-incident protections remain relevant to hosting configuration and CSP security.
2. **Digital Personal Data Protection Act, 2023 (DPDP Act) & DPDP Rules, 2025**:
   - **Verified Commencement Timeline (MeitY Notification `G.S.R. 846(E)` dated November 13, 2025)**: Rules 1, 2, 17–21 commenced **November 13, 2025**; Rule 4 (Consent Managers) commenced **November 13, 2026**; Rules 3, 5–16, 22–23 (Data Fiduciary notices, security safeguards, retention, breach notification, parental consent) commence **May 13, 2027**.
   - **Applicability Assessment**: Single-player offline-capable client storage (`localStorage` on the user's own browser) generally involves no central collection of digital personal data by an operator, whereas **hosting access logs (Vercel)** and **opt-in WebRTC multiplayer IP/callsign sharing** may trigger DPDP / Privacy transparency obligations if operated commercially or on a large scale. A published Privacy Policy and contact point should be finalized prior to Phase 3 enforcement (**May 13, 2027**) or any commercial launch.
3. **CERT-In Directions (2022)**: Mainly targets data centers, VPS/cloud providers, VPNs, and intermediaries/body corporates for 6-hour incident reporting. While a pure hobby static SPA lacks server PII logs, any domain/hosting compromise should follow `INCIDENT_RESPONSE_PLAN.md` and legal verification.
4. **Copyright Act, 1957 & Trade Marks Act, 1999**: All 3D models, audio synthesis, SVG brand crests, and road/city textures are procedural/original; third-party fonts (`OFL-1.1`) and open-source libraries are attributed in `NOTICE`. Brand trademark clearance (`MANUAL REVIEW REQUIRED`) has not been run.
5. **Consumer Protection Act, 2019 & E-Commerce Rules, 2020**: Currently **NOT APPLICABLE** as no goods/services are sold and no payments are processed; would become applicable if in-app purchases, subscriptions, or paid promotions are added later.

## 3. International Legal Review
- **GDPR (EU) & UK GDPR / DPA**: Because ASTRIXOR is publicly accessible on `astrixor.vercel.app`, EU/UK visitors interact with Vercel edge servers (transient IP logs). Previously, Google Fonts loaded external resources transferring visitor IPs to Google LLC — **this risk was eliminated by bundling fonts locally via Fontsource**. Only strictly necessary `localStorage` preferences and opt-in P2P room connections remain; publishing an accessible Privacy Policy link on the main menu/lobby is recommended if targeting EEA/UK audiences.
- **ePrivacy Directive (Cookie Law)**: **Zero tracking/advertising cookies** are used; only user-requested client preferences (`localStorage`) strictly necessary for game settings and saved records.
- **COPPA / Children's Privacy & CCPA/CPRA**: No personal profiles, behavioral ads, data sales, or cross-context targeted advertising exist. If ever marketed toward children under 13 (US) or 18 (India DPDP), ensure free-form multiplayer callsigns are further restricted or age-gated (`MANUAL REVIEW REQUIRED`).
- **EU AI Act**: **NOT APPLICABLE** at runtime (no AI/LLM model inference runs inside the deployed game; AI traffic/racers are deterministic TypeScript spline logic).
