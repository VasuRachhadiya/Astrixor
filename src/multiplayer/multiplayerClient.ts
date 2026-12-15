import { joinRoom, Room } from 'trystero';
import { BiomeId, MultiplayerMode, RemotePlayerPose } from '../types/game';
import { useGameStore } from '../store/gameStore';
import { CARS } from '../data/cars';
import { RACING_EVENTS } from '../data/events';
import { BIOMES } from '../data/biomes';

const APP_ID = 'astrixor-mp-v1';
const PEER_TTL_MS = 12000;
const MAX_ROOM_PEERS = 24;
const SAFE_ID_RE = /^[A-Za-z0-9_-]{3,32}$/;
const HEX_COLOR_RE = /^#[0-9A-Fa-f]{6}$/;
const CAR_ID_SET = new Set(CARS.map((c) => c.id));
const EVENT_ID_SET = new Set(RACING_EVENTS.map((e) => e.id));
const BIOME_ID_SET = new Set<string>(BIOMES.map((b) => b.id));

function clampFinite(val: unknown, min: number, max: number, fallback: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.max(min, Math.min(max, val));
}

function sanitizeIncomingPose(raw: unknown, localId: string): RemotePlayerPose | null {
  if (!raw || typeof raw !== 'object') return null;
  const p = raw as Record<string, unknown>;
  if (typeof p.id !== 'string' || !SAFE_ID_RE.test(p.id)) return null;
  if (p.id === localId || p.id === '__proto__' || p.id === 'constructor' || p.id === 'prototype') {
    return null;
  }

  const cleanName =
    typeof p.name === 'string'
      ? p.name.replace(/[^\w\s-]/g, '').trim().slice(0, 16) || 'RACER'
      : 'RACER';
  const carId = typeof p.carId === 'string' && CAR_ID_SET.has(p.carId) ? p.carId : CARS[0].id;
  const bodyColor =
    typeof p.bodyColor === 'string' && HEX_COLOR_RE.test(p.bodyColor) ? p.bodyColor : '#111827';
  const accentColor =
    typeof p.accentColor === 'string' && HEX_COLOR_RE.test(p.accentColor) ? p.accentColor : '#168BFF';
  const rimColor =
    typeof p.rimColor === 'string' && HEX_COLOR_RE.test(p.rimColor) ? p.rimColor : '#D6E2F5';
  const mode: MultiplayerMode = p.mode === 'race' ? 'race' : 'free_roam';
  const eventId =
    typeof p.eventId === 'string' && EVENT_ID_SET.has(p.eventId) ? p.eventId : null;

  return {
    id: p.id,
    name: cleanName,
    carId,
    bodyColor,
    accentColor,
    rimColor,
    x: clampFinite(p.x, -2000, 2000, 0),
    y: clampFinite(p.y, -50, 500, 3),
    z: clampFinite(p.z, -2000, 2000, -980),
    yaw: clampFinite(p.yaw, -100, 100, 0),
    speedKmh: clampFinite(p.speedKmh, 0, 600, 0),
    steerAngle: clampFinite(p.steerAngle, -1.5, 1.5, 0),
    isBraking: Boolean(p.isBraking),
    nitroActive: Boolean(p.nitroActive),
    isDrifting: Boolean(p.isDrifting),
    inWorld: Boolean(p.inWorld),
    mode,
    eventId,
    lap: Math.floor(clampFinite(p.lap, 1, 20, 1)),
    checkpoint: Math.floor(clampFinite(p.checkpoint, 0, 100, 0)),
    progress: clampFinite(p.progress, -2, 30, 0),
    finished: Boolean(p.finished),
    finishTimeSec: clampFinite(p.finishTimeSec, 0, 86400, 0),
    lastSeenMs: Date.now(),
  };
}

function sanitizeIncomingCmd(raw: unknown, localId: string): RaceCommandPayload | null {
  if (!raw || typeof raw !== 'object') return null;
  const c = raw as Record<string, unknown>;
  if (typeof c.senderId !== 'string' || !SAFE_ID_RE.test(c.senderId) || c.senderId === localId) {
    return null;
  }
  if (c.type !== 'start_race' && c.type !== 'start_free_roam') return null;
  if (typeof c.startAtEpoch !== 'number' || !Number.isFinite(c.startAtEpoch)) return null;

  const eventId =
    typeof c.eventId === 'string' && EVENT_ID_SET.has(c.eventId) ? c.eventId : undefined;
  const biomeId =
    typeof c.biomeId === 'string' && BIOME_ID_SET.has(c.biomeId)
      ? (c.biomeId as BiomeId)
      : undefined;

  return {
    type: c.type,
    senderId: c.senderId,
    eventId,
    biomeId,
    startAtEpoch: c.startAtEpoch,
  };
}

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

  private handleIncomingPose(rawPose: RemotePlayerPose, localId: string): void {
    const pose = sanitizeIncomingPose(rawPose, localId);
    if (!pose) return;
    const hadPeer = this.livePoses.has(pose.id);
    if (!hadPeer && this.livePoses.size >= MAX_ROOM_PEERS) return;
    this.livePoses.set(pose.id, pose);
    if (!hadPeer) {
      this.pushSnapshotToStore();
    }
  }

  private handleIncomingCmd(rawCmd: RaceCommandPayload, localId: string): void {
    const cmd = sanitizeIncomingCmd(rawCmd, localId);
    if (!cmd) return;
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
