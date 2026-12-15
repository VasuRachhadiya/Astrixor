# THIRD_PARTY_PROCESSORS.md

| Entity | Role / Service | Data Potentially Accessible | Trigger Condition | Transfer / Region Risk | Notes |
|---|---|---|---|---|---|
| **Vercel Inc.** | Static Web Hosting & Edge CDN | Transient HTTP metadata (visitor IP, request URL, User-Agent, TLS info) | Every HTTP load of hosted site | Global Anycast CDN edge routing | Verify plan compliance (`Hobby` = non-commercial only) |
| **Public Nostr Relay Operators** (`relay.primal.net`, `relay.snort.social`, `relay.nostr.com`, `relay.nostr.net`, `relay.ditto.pub`) | Public WebSocket SDP Signaling Relays | WebSocket client IP, room topic hash, ephemeral WebRTC SDP offers | **Only** when user enters Online Multiplayer | Independent global volunteer/third-party servers | No DPA exists; disclosed via in-app `ONLINE P2P NOTICE` |
| **Remote WebRTC Room Peers** | Peer-to-peer game clients in the same room | Peer IP/ICE candidates, callsign, selected car/colors, vehicle position/speed | **Only** when user enters Online Multiplayer with another peer in the same room | Direct client-to-client across user geographies | Payload fields sanitized/clamped client-side |
| **Google LLC (Fonts)** | **REMOVED** | Previously received IP/User-Agent on every page load | **Never (Removed)** | N/A | Replaced with locally bundled Fontsource OFL-1.1 assets |
