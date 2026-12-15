# DATA_RETENTION_POLICY.md

1. **Operator-Owned Databases**: **None.** ASTRIXOR retains **0 bytes** of end-user personal data on developer-controlled servers or databases.
2. **Client `localStorage` (`astrixor_*`)**: Retained locally on the user's device only until the user triggers **Settings -> RESET SAVED EVENT RECORDS** (clears `astrixor_records_v1`), clicks **Settings -> CLEAR ALL LOCAL DATA** (clears all 4 `astrixor_*` keys), or clears browser site data.
3. **Ephemeral In-Memory P2P Telemetry**: Incoming remote peer poses (`RemotePlayerPose`) are stored strictly in volatile client RAM (`livePoses` Map) and automatically pruned after **12 seconds** of inactivity (`PEER_TTL_MS = 12000`), peer `leave`, or navigating out of Multiplayer (`multiplayerClient.leave()`).
4. **Public Nostr Relay Retention**: Community Nostr relays are independent third-party servers; ephemeral signaling messages cannot be retroactively deleted by ASTRIXOR once published. Avoid placing sensitive PII inside room codes or callsigns.
5. **Hosting Edge Logs**: Governed by Vercel Inc.'s standard platform log retention for the active plan tier.
