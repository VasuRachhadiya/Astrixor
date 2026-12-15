# PRIVACY_POLICY_DRAFT.md (Template — Requires Operator Review Before Publishing)

> **[PLACEHOLDER / TEMPLATE]**: The operator must insert verified entity/individual contact details and review with qualified legal counsel before publishing on the live site. Never treat a template as final legal advice.

**Last Updated**: `[INSERT DATE]`  
**Application**: ASTRIXOR ("UNLEASH THE ROAD") — `[INSERT PUBLIC URL, e.g., https://astrixor.vercel.app]`  
**Operator / Contact**: `[INSERT OWNER NAME OR ENTITY NAME]` · `[INSERT CONTACT EMAIL]`

## 1. Overview & Minimal Data Architecture
ASTRIXOR is a browser-based 3D open-world racing game built to operate without user accounts, passwords, analytics trackers, or centralized backend databases.

## 2. Information Stored Locally on Your Device
ASTRIXOR stores the following non-sensitive preferences solely inside your browser (`localStorage`):
- Graphics, weather, camera, control, and audio preferences (`astrixor_settings_v1`)
- Vehicle choice and livery color customizations (`astrixor_garage_v1`)
- Best event times, lap positions, and drift scores (`astrixor_records_v1`)
- Your chosen multiplayer callsign (`astrixor_mp_name_v1`)

You can delete all locally stored data at any time via **Settings -> CLEAR ALL LOCAL DATA**.

## 3. Opt-In Peer-to-Peer Multiplayer
If you choose to enter **Online Multiplayer** and join a room:
- Your browser connects via WebSockets to public Nostr relays (`wss://relay.primal.net`, `wss://relay.snort.social`, `wss://relay.nostr.com`, `wss://relay.nostr.net`, `wss://relay.ditto.pub`) and direct WebRTC peer connections.
- During multiplayer signaling and gameplay, your **IP address / WebRTC ICE candidates**, **room code**, **chosen callsign**, **vehicle model/colors**, and **real-time driving coordinates** are shared with participants in the same room.
- **Recommendation**: Use a non-identifying nickname rather than your real name or email address.

## 4. Static Hosting Logs (Vercel Inc.)
Static files are delivered over HTTPS via Vercel Inc. Vercel's edge infrastructure processes transient HTTP connection metadata (such as IP addresses and User-Agent headers) for routing, security, and abuse prevention under Vercel's privacy terms.

## 5. Third-Party Analytics & Cookies
ASTRIXOR sets **no tracking cookies** and runs **no third-party analytics or advertising scripts**. Fonts are bundled locally with the application.

## 6. Contact & Data Requests
For privacy inquiries, contact: `[INSERT VERIFIED CONTACT EMAIL]`.
