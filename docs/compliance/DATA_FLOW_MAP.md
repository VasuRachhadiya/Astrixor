# DATA_FLOW_MAP.md

```
+-----------------------------------------------------------------------------+
| USER BROWSER (Local Client Execution — No External Auth or Tracking Scripts) |
+-----------------------------------------------------------------------------+
|                                                                             |
|  1. Initial Page Load (HTTPS)                                               |
|     Browser <---> Vercel Edge CDN (dist/index.html, JS/WASM, @fontsource)   |
|     Data: HTTP request headers & IP (transient edge routing logs)           |
|     NOTE: External Google Fonts removed; fonts load from same-origin `'self'`|
|                                                                             |
|  2. Single-Player Gameplay, Settings & Garage                               |
|     UI / Rapier Physics / Three.js <---> window.localStorage                |
|     Keys: astrixor_settings_v1, astrixor_garage_v1, astrixor_records_v1     |
|     Data stays 100% on user's device; erasable via Settings                 |
|                                                                             |
|  3. Mobile Tilt Input (Optional)                                            |
|     DeviceOrientationEvent ---> TouchControls.tsx ---> Vehicle Steering     |
|     Data stays strictly in RAM for live steering input (never transmitted)  |
|                                                                             |
|  4. Same-Browser Multi-Tab Sync (When in MultiplayerScreen / Playing MP)    |
|     Tab A <---> BroadcastChannel('astrixor-mp-v1:<ROOM>') <---> Tab B       |
|     Data: Sanitized pose & race_cmd (validated by sanitizeIncomingPose)     |
|                                                                             |
|  5. Opt-In Cross-Device WebRTC Multiplayer (Only when joining MP room)      |
|     Browser <---> Trystero Nostr Relays (5 allowlisted wss:// endpoints)    |
|             <---> Peer Browser (RTCPeerConnection DataChannel)              |
|     Data: Room topic hash, WebRTC SDP/ICE (IP exposure), callsign,          |
|           carId/hex colors, and bounded x/y/z/yaw/speedKmh/lap telemetry    |
+-----------------------------------------------------------------------------+
```
