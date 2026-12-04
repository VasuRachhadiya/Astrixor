import { joinRoom, Room } from 'trystero';
import { BiomeId, MultiplayerMode, RemotePlayerPose } from '../types/game';
import { useGameStore } from '../store/gameStore';

const APP_ID = 'astrixor-mp-v1';
const PEER_TTL_MS = 12000;

export interface RaceCommandPayload {
  type: 'start_race' | 'start_free_roam';
  senderId: string;
  eventId?: string;
  biomeId?: BiomeId;
  startAtEpoch: number;
}

interface LeavePayload {
  id: string;
}

class AstrixorMultiplayerClient {
  private room: Room | null = null;
  private bc: BroadcastChannel | null = null;
  private roomCode: string | null = null;

  private sendPoseAction: ((data: RemotePlayerPose) => Promise<void>) | null = null;
  private sendCmdAction: ((data: RaceCommandPayload) => Promise<void>) | null = null;
  private sendLeaveAction: ((data: LeavePayload) => Promise<void>) | null = null;

  // High-frequency pose store read directly in 3D useFrame & MiniMap without React churn
  private livePoses = new Map<string, RemotePlayerPose>();
  private snapshotTimer: number | null = null;
  private lobbyHeartbeatTimer: number | null = null;
  private lastCmdKey = '';
  private joinedAtMs = 0;

  public getLivePoses(): RemotePlayerPose[] {
    return Array.from(this.livePoses.values());
  }

  public getInWorldPoses(): RemotePlayerPose[] {
    const res: RemotePlayerPose[] = [];
    this.livePoses.forEach((p) => {
      if (p.inWorld) res.push(p);
    });
    return res;
  }

  public join(roomCodeInput: string, mode: MultiplayerMode, eventId: string, biomeId: BiomeId): void {
    const cleanCode = roomCodeInput
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, '')
      .slice(0, 24) || 'FREE-CITY';

    const store = useGameStore.getState();
    const localId = store.multiplayer.playerId;

    // Already joined this room — update metadata only
    if (this.roomCode === cleanCode && this.room) {
      store.setMultiplayerPatch({
        enabled: true,
        connected: true,
        roomCode: cleanCode,
        mode,
        eventId,
        biomeId,
      });
      return;
    }

    this.leave(false);

    this.roomCode = cleanCode;
    this.joinedAtMs = Date.now();
    this.livePoses.clear();

    store.setMultiplayerPatch({
      enabled: true,
      connected: true,
      roomCode: cleanCode,
      mode,
      eventId,
      biomeId,
      remotePlayers: {},
    });

    // 1. BroadcastChannel for instant local tab-to-tab / same-origin multiplayer
    if (typeof BroadcastChannel !== 'undefined') {
      try {
        const bc = new BroadcastChannel(`${APP_ID}:${cleanCode}`);
        bc.onmessage = (ev: MessageEvent) => {
          const msg = ev.data;
          if (!msg || typeof msg !== 'object') return;
          if (msg.kind === 'pose') {
            this.handleIncomingPose(msg.payload as RemotePlayerPose, localId);
          } else if (msg.kind === 'cmd') {
            this.handleIncomingCmd(msg.payload as RaceCommandPayload, localId);
          } else if (msg.kind === 'leave') {
            this.removePeer((msg.payload as LeavePayload).id);
          }
        };
        this.bc = bc;
      } catch {
        this.bc = null;
      }
    }

    // 2. Trystero WebRTC P2P room over public Nostr relays for cross-device internet play
    try {
      const room = joinRoom(
        {
          appId: APP_ID,
          relayConfig: {
            urls: [
              'wss://relay.primal.net',
              'wss://relay.snort.social',
              'wss://relay.nostr.com',
              'wss://relay.nostr.net',
              'wss://relay.ditto.pub',
            ],
            warnOnRelayFailure: false,
          },
        },
        cleanCode
      );
      this.room = room;

      const poseAction = room.makeAction<RemotePlayerPose>('pose');
      const cmdAction = room.makeAction<RaceCommandPayload>('cmd');
      const leaveAction = room.makeAction<LeavePayload>('leave');

      this.sendPoseAction = (data) => poseAction.send(data);
      this.sendCmdAction = (data) => cmdAction.send(data);
      this.sendLeaveAction = (data) => leaveAction.send(data);

      poseAction.onMessage((data) => {
        this.handleIncomingPose(data, localId);
      });

      cmdAction.onMessage((data) => {
        this.handleIncomingCmd(data, localId);
      });

      leaveAction.onMessage((data) => {
        this.removePeer(data.id);
      });

      room.onPeerJoin(() => {
        // Immediately greet newly joined WebRTC peer with current lobby/world presence
        this.broadcastLobbyPresence();
      });

      room.onPeerLeave(() => {
        // Stale timer cleans disconnected peers gracefully even if ID differs from localId
        this.pushSnapshotToStore();
      });
    } catch (err) {
      console.warn('ASTRIXOR P2P room fallback to BroadcastChannel:', err);
    }

    // Periodic pruning & Zustand roster snapshot sync (2.5 Hz)
    this.snapshotTimer = window.setInterval(() => {
      const now = Date.now();
      let changed = false;
      this.livePoses.forEach((pose, id) => {
        if (now - pose.lastSeenMs > PEER_TTL_MS) {
          this.livePoses.delete(id);
          changed = true;
        }
      });
      if (changed || this.livePoses.size > 0) {
        this.pushSnapshotToStore();
      }
    }, 400);

    // Lobby presence heartbeat while on menu/lobby screens
    this.broadcastLobbyPresence();
    this.lobbyHeartbeatTimer = window.setInterval(() => {
      const st = useGameStore.getState();
      if (st.screen !== 'playing' && st.multiplayer.enabled) {
        this.broadcastLobbyPresence();
      }
    }, 900);
  }

  public broadcastLobbyPresence(): void {
    const st = useGameStore.getState();
    if (!this.roomCode) return;
    const cust = st.customizations[st.selectedCarId] ?? {
      bodyColor: '#111827',
      accentColor: '#168BFF',
      rimColor: '#D6E2F5',
    };
    this.broadcastPose({
      id: st.multiplayer.playerId,
      name: st.multiplayer.playerName || 'DRIVER',
      carId: st.selectedCarId,
      bodyColor: cust.bodyColor,
      accentColor: cust.accentColor,
      rimColor: cust.rimColor,
      x: st.telemetry.position[0],
      y: st.telemetry.position[1],
      z: st.telemetry.position[2],
      yaw: st.telemetry.heading,
      speedKmh: 0,
      steerAngle: 0,
      isBraking: false,
      nitroActive: false,
      isDrifting: false,
      inWorld: false,
      mode: st.multiplayer.mode,
      eventId: st.multiplayer.eventId,
      lap: 1,
      checkpoint: 0,
      progress: 0,
      finished: false,
      finishTimeSec: 0,
      lastSeenMs: Date.now(),
    });
  }

  public broadcastPose(pose: RemotePlayerPose): void {
    if (!this.roomCode) return;
    const stamped = { ...pose, lastSeenMs: Date.now() };
    if (this.bc) {
      try {
        this.bc.postMessage({ kind: 'pose', payload: stamped });
      } catch {
        // ignore closed channel
      }
    }
    if (this.sendPoseAction) {
      this.sendPoseAction(stamped).catch(() => {
        // ignore transient peer send failures
      });
    }
  }

  public broadcastRaceCommand(cmd: RaceCommandPayload): void {
    if (!this.roomCode) return;
    if (this.bc) {
      try {
        this.bc.postMessage({ kind: 'cmd', payload: cmd });
      } catch {
        // ignore
      }
    }
    if (this.sendCmdAction) {
      this.sendCmdAction(cmd).catch(() => {
        // ignore
      });
    }
  }

  public leave(resetStore = true): void {
    const st = useGameStore.getState();
    const localId = st.multiplayer.playerId;

    if (this.bc) {
      try {
        this.bc.postMessage({ kind: 'leave', payload: { id: localId } });
        this.bc.close();
      } catch {
        // ignore
      }
      this.bc = null;
    }

    if (this.sendLeaveAction) {
      try {
        void this.sendLeaveAction({ id: localId });
      } catch {
        // ignore
      }
    }

    if (this.room) {
      try {
        void this.room.leave();
      } catch {
        // ignore
      }
      this.room = null;
    }

    if (this.snapshotTimer !== null) {
      window.clearInterval(this.snapshotTimer);
      this.snapshotTimer = null;
    }
    if (this.lobbyHeartbeatTimer !== null) {
      window.clearInterval(this.lobbyHeartbeatTimer);
      this.lobbyHeartbeatTimer = null;
    }

    this.sendPoseAction = null;
    this.sendCmdAction = null;
    this.sendLeaveAction = null;
    this.roomCode = null;
    this.livePoses.clear();

    if (resetStore) {
      st.setMultiplayerPatch({
        enabled: false,
        connected: false,
        remotePlayers: {},
      });
    }
  }

  private handleIncomingPose(pose: RemotePlayerPose, localId: string): void {
    if (!pose || !pose.id || pose.id === localId) return;
    const hadPeer = this.livePoses.has(pose.id);
    this.livePoses.set(pose.id, { ...pose, lastSeenMs: Date.now() });
    if (!hadPeer) {
      this.pushSnapshotToStore();
    }
  }

  private handleIncomingCmd(cmd: RaceCommandPayload, localId: string): void {
    if (!cmd || cmd.senderId === localId) return;
    // Ignore stale commands sent before joining
    if (cmd.startAtEpoch < this.joinedAtMs - 15000) return;
    const key = `${cmd.type}:${cmd.startAtEpoch}:${cmd.senderId}`;
    if (this.lastCmdKey === key) return;
    this.lastCmdKey = key;

    const st = useGameStore.getState();
    if (cmd.type === 'start_race' && cmd.eventId) {
      st.startMultiplayerRace(cmd.eventId);
    } else if (cmd.type === 'start_free_roam') {
      st.startMultiplayerFreeRoam(cmd.biomeId ?? st.multiplayer.biomeId);
    }
  }

  private removePeer(peerId: string): void {
    if (!peerId) return;
    if (this.livePoses.delete(peerId)) {
      this.pushSnapshotToStore();
    }
  }

  private pushSnapshotToStore(): void {
    const obj: Record<string, RemotePlayerPose> = {};
    this.livePoses.forEach((v, k) => {
      obj[k] = v;
    });
    useGameStore.getState().setMultiplayerPatch({ remotePlayers: obj });
  }
}

export const multiplayerClient = new AstrixorMultiplayerClient();

if (typeof window !== 'undefined') {
  window.addEventListener('beforeunload', () => {
    multiplayerClient.leave(false);
  });
}
