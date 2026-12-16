import { create } from 'zustand';
import {
  BiomeId,
  CameraMode,
  EventRecord,
  GameSettings,
  LiveTelemetry,
  MultiplayerSession,
  RacingEvent,
  ScreenId,
} from '../types/game';
import { CARS } from '../data/cars';
import { BIOMES } from '../data/biomes';
import { RACING_EVENTS } from '../data/events';
import { getLoopSpawn } from '../world/worldMath';
import { requestMobileLandscapeLock } from '../vehicles/touchInput';

const STORAGE_KEY_SETTINGS = 'astrixor_settings_v1';
const STORAGE_KEY_GARAGE = 'astrixor_garage_v1';
const STORAGE_KEY_RECORDS = 'astrixor_records_v1';
const STORAGE_KEY_MP_NAME = 'astrixor_mp_name_v1';

function createLocalPlayerId(): string {
  return `AX-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
}

function loadPlayerName(): string {
  try {
    const saved = localStorage.getItem(STORAGE_KEY_MP_NAME);
    if (saved && saved.trim()) return saved.trim().slice(0, 16);
  } catch {
    // ignore
  }
  return `RACER-${Math.floor(100 + Math.random() * 900)}`;
}

const INITIAL_MULTIPLAYER: MultiplayerSession = {
  enabled: false,
  roomCode: 'PUBLIC-CITY',
  playerId: createLocalPlayerId(),
  playerName: loadPlayerName(),
  mode: 'free_roam',
  eventId: RACING_EVENTS[0].id,
  biomeId: 'city',
  isHost: true,
  connected: false,
  remotePlayers: {},
};

const DEFAULT_SETTINGS: GameSettings = {
  speedUnit: 'kmh',
  graphicsQuality: 'high',
  weather: 'clear',
  masterVolume: 0.7,
  engineVolume: 0.75,
  sfxVolume: 0.75,
  steeringSensitivity: 1.0,
  defaultCamera: 'chase',
  showTraffic: true,
  touchControls: 'auto',
  mobileSteerMode: 'buttons',
};

function loadJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return { ...fallback, ...JSON.parse(raw) };
  } catch {
    return fallback;
  }
}

function loadRecords(): Record<string, EventRecord> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_RECORDS);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export interface CarCustomization {
  bodyColor: string;
  accentColor: string;
  rimColor: string;
}

interface GarageState {
  selectedCarId: string;
  customizations: Record<string, CarCustomization>;
}

const DEFAULT_GARAGE: GarageState = {
  selectedCarId: CARS[0].id,
  customizations: Object.fromEntries(
    CARS.map((c) => [
      c.id,
      {
        bodyColor: c.defaultColor,
        accentColor: c.defaultAccent,
        rimColor: c.defaultRimColor,
      },
    ])
  ),
};

const INITIAL_TELEMETRY: LiveTelemetry = {
  speedKmh: 0,
  rpm: 1100,
  gear: 'N',
  nitro: 100,
  isDrifting: false,
  driftScoreCurrent: 0,
  driftMultiplier: 1,
  totalDriftScore: 0,
  currentBiome: 'city',
  steerAngle: 0,
  throttle: 0,
  brake: 0,
  position: [0, 3, -1120],
  heading: Math.PI / 2,
  raceStatus: 'idle',
  countdownValue: 3,
  elapsedTimeSec: 0,
  currentLap: 1,
  totalLaps: 1,
  currentCheckpoint: 0,
  totalCheckpoints: 0,
  playerRank: 1,
  totalRacers: 1,
  finishPosition: 1,
  finishTimeSec: 0,
  finishDriftScore: 0,
  aiPositions: [],
};

interface GameStore {
  screen: ScreenId;
  previousScreen: ScreenId;
  paused: boolean;
  cameraMode: CameraMode;
  selectedCarId: string;
  customizations: Record<string, CarCustomization>;
  activeEvent: RacingEvent | null;
  spawnOverride: { pos: [number, number, number]; yaw: number; biome: BiomeId } | null;
  resetCounter: number;
  settings: GameSettings;
  records: Record<string, EventRecord>;
  telemetry: LiveTelemetry;
  multiplayer: MultiplayerSession;

  // Actions
  setScreen: (screen: ScreenId) => void;
  setPaused: (paused: boolean) => void;
  togglePause: () => void;
  cycleCamera: () => void;
  setCameraMode: (mode: CameraMode) => void;
  selectCar: (carId: string) => void;
  updateCarCustomization: (carId: string, patch: Partial<CarCustomization>) => void;
  startFreeRoam: (biomeId?: BiomeId) => void;
  startEvent: (eventId: string) => void;
  startMultiplayerFreeRoam: (biomeId?: BiomeId) => void;
  startMultiplayerRace: (eventId?: string) => void;
  setMultiplayerPatch: (patch: Partial<MultiplayerSession>) => void;
  setMultiplayerName: (name: string) => void;
  restartSession: () => void;
  triggerRespawn: () => void;
  updateSettings: (patch: Partial<GameSettings>) => void;
  resetProgress: () => void;
  clearAllLocalData: () => void;
  setTelemetry: (patch: Partial<LiveTelemetry>) => void;
  recordEventCompletion: (
    eventId: string,
    result: { timeSec: number; driftScore: number; position: number }
  ) => void;
}

const initialSettings = loadJSON<GameSettings>(STORAGE_KEY_SETTINGS, DEFAULT_SETTINGS);
const initialGarage = loadJSON<GarageState>(STORAGE_KEY_GARAGE, DEFAULT_GARAGE);

export const useGameStore = create<GameStore>((set, get) => ({
  screen: 'loading',
  previousScreen: 'menu',
  paused: false,
  cameraMode: initialSettings.defaultCamera,
  selectedCarId: initialGarage.selectedCarId,
  customizations: initialGarage.customizations,
  activeEvent: null,
  spawnOverride: null,
  resetCounter: 0,
  settings: initialSettings,
  records: loadRecords(),
  telemetry: INITIAL_TELEMETRY,
  multiplayer: INITIAL_MULTIPLAYER,

  setScreen: (screen) =>
    set((state) => ({
      previousScreen: state.screen === 'loading' ? 'menu' : state.screen,
      screen,
      paused: false,
    })),

  setPaused: (paused) => set({ paused }),

  togglePause: () =>
    set((state) => (state.screen === 'playing' ? { paused: !state.paused } : state)),

  cycleCamera: () => {
    const order: CameraMode[] = ['chase', 'close', 'hood', 'bumper', 'orbit'];
    const cur = get().cameraMode;
    const next = order[(order.indexOf(cur) + 1) % order.length];
    set({ cameraMode: next });
  },

  setCameraMode: (cameraMode) => set({ cameraMode }),

  selectCar: (selectedCarId) =>
    set((state) => {
      const next = { selectedCarId, customizations: state.customizations };
      try {
        localStorage.setItem(STORAGE_KEY_GARAGE, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return { selectedCarId };
    }),

  updateCarCustomization: (carId, patch) =>
    set((state) => {
      const existing = state.customizations[carId] ?? {
        bodyColor: '#111827',
        accentColor: '#168BFF',
        rimColor: '#D6E2F5',
      };
      const updated = {
        ...state.customizations,
        [carId]: { ...existing, ...patch },
      };
      try {
        localStorage.setItem(
          STORAGE_KEY_GARAGE,
          JSON.stringify({ selectedCarId: state.selectedCarId, customizations: updated })
        );
      } catch {
        // ignore
      }
      return { customizations: updated };
    }),

  startFreeRoam: (biomeId = 'city') => {
    void requestMobileLandscapeLock();
    const biome = BIOMES.find((b) => b.id === biomeId) ?? BIOMES[0];
    const spawn = getLoopSpawn(biome.spawnLoopIndex, -3);
    set((state) => ({
      screen: 'playing',
      paused: false,
      activeEvent: null,
      multiplayer: { ...state.multiplayer, enabled: false, connected: false },
      spawnOverride: {
        pos: spawn.pos,
        yaw: spawn.yaw,
        biome: biome.id,
      },
      cameraMode: state.settings.defaultCamera,
      resetCounter: state.resetCounter + 1,
      telemetry: {
        ...INITIAL_TELEMETRY,
        position: spawn.pos,
        heading: spawn.yaw,
        currentBiome: biome.id,
        raceStatus: 'idle',
      },
    }));
  },

  startEvent: (eventId) => {
    void requestMobileLandscapeLock();
    const ev = RACING_EVENTS.find((e) => e.id === eventId) ?? RACING_EVENTS[0];
    set((state) => ({
      screen: 'playing',
      paused: false,
      activeEvent: ev,
      multiplayer: { ...state.multiplayer, enabled: false, connected: false },
      spawnOverride: null,
      cameraMode: state.settings.defaultCamera,
      settings: { ...state.settings, weather: ev.weatherPreset },
      resetCounter: state.resetCounter + 1,
      telemetry: {
        ...INITIAL_TELEMETRY,
        currentBiome: ev.biome,
        raceStatus: 'countdown',
        countdownValue: 3,
        totalLaps: ev.laps,
        totalCheckpoints: ev.checkpointIndices.length,
        totalRacers: ev.opponents + 1,
      },
    }));
  },

  startMultiplayerFreeRoam: (biomeId = 'city') => {
    void requestMobileLandscapeLock();
    const biome = BIOMES.find((b) => b.id === biomeId) ?? BIOMES[0];
    // Deterministic lane separation across the 6-lane avenue so peers never collide on spawn
    const state = get();
    let hash = 0;
    for (let i = 0; i < state.multiplayer.playerId.length; i++) {
      hash = (hash * 31 + state.multiplayer.playerId.charCodeAt(i)) | 0;
    }
    const slot = Math.abs(hash) % 6;
    const laneOffset = -9 + (slot % 3) * 9;
    const rowOffset = Math.floor(slot / 3);
    const spawn = getLoopSpawn((biome.spawnLoopIndex + rowOffset) % 240, laneOffset);
    set((s) => ({
      screen: 'playing',
      paused: false,
      activeEvent: null,
      multiplayer: {
        ...s.multiplayer,
        enabled: true,
        connected: true,
        mode: 'free_roam',
        biomeId: biome.id,
      },
      spawnOverride: {
        pos: spawn.pos,
        yaw: spawn.yaw,
        biome: biome.id,
      },
      cameraMode: s.settings.defaultCamera,
      resetCounter: s.resetCounter + 1,
      telemetry: {
        ...INITIAL_TELEMETRY,
        position: spawn.pos,
        heading: spawn.yaw,
        currentBiome: biome.id,
        raceStatus: 'idle',
      },
    }));
  },

  startMultiplayerRace: (eventId) => {
    void requestMobileLandscapeLock();
    const state = get();
    const targetId = eventId ?? state.multiplayer.eventId;
    const ev = RACING_EVENTS.find((e) => e.id === targetId) ?? RACING_EVENTS[0];
    const remoteCount = Object.keys(state.multiplayer.remotePlayers).length;
    let hash = 0;
    for (let i = 0; i < state.multiplayer.playerId.length; i++) {
      hash = (hash * 31 + state.multiplayer.playerId.charCodeAt(i)) | 0;
    }
    const slot = Math.abs(hash) % 4;
    const laneOffset = -6 + (slot % 2) * 12;
    const spawn = getLoopSpawn((ev.startIndex - Math.floor(slot / 2) + 240) % 240, laneOffset);
    set((s) => ({
      screen: 'playing',
      paused: false,
      activeEvent: ev,
      multiplayer: {
        ...s.multiplayer,
        enabled: true,
        connected: true,
        mode: 'race',
        eventId: ev.id,
      },
      spawnOverride: {
        pos: spawn.pos,
        yaw: spawn.yaw,
        biome: ev.biome,
      },
      cameraMode: s.settings.defaultCamera,
      settings: { ...s.settings, weather: ev.weatherPreset },
      resetCounter: s.resetCounter + 1,
      telemetry: {
        ...INITIAL_TELEMETRY,
        currentBiome: ev.biome,
        raceStatus: 'countdown',
        countdownValue: 3,
        totalLaps: ev.laps,
        totalCheckpoints: ev.checkpointIndices.length,
        totalRacers: ev.opponents + 1 + remoteCount,
      },
    }));
  },

  setMultiplayerPatch: (patch) =>
    set((state) => ({
      multiplayer: { ...state.multiplayer, ...patch },
    })),

  setMultiplayerName: (name) => {
    const cleaned = name.replace(/[^\w\s-]/g, '').slice(0, 16);
    try {
      localStorage.setItem(STORAGE_KEY_MP_NAME, cleaned);
    } catch {
      // ignore
    }
    set((state) => ({
      multiplayer: { ...state.multiplayer, playerName: cleaned },
    }));
  },

  restartSession: () =>
    set((state) => ({
      paused: false,
      resetCounter: state.resetCounter + 1,
      telemetry: {
        ...INITIAL_TELEMETRY,
        raceStatus: state.activeEvent ? 'countdown' : 'idle',
        countdownValue: 3,
        totalLaps: state.activeEvent?.laps ?? 1,
        totalCheckpoints: state.activeEvent?.checkpointIndices.length ?? 0,
        totalRacers: (state.activeEvent?.opponents ?? 0) + 1,
      },
    })),

  triggerRespawn: () =>
    set((state) => ({
      paused: false,
      resetCounter: state.resetCounter + 1,
    })),

  updateSettings: (patch) =>
    set((state) => {
      const next = { ...state.settings, ...patch };
      try {
        localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(next));
      } catch {
        // ignore
      }
      return { settings: next };
    }),

  resetProgress: () => {
    try {
      localStorage.removeItem(STORAGE_KEY_RECORDS);
    } catch {
      // ignore
    }
    set({ records: {} });
  },

  clearAllLocalData: () => {
    try {
      localStorage.removeItem(STORAGE_KEY_SETTINGS);
      localStorage.removeItem(STORAGE_KEY_GARAGE);
      localStorage.removeItem(STORAGE_KEY_RECORDS);
      localStorage.removeItem(STORAGE_KEY_MP_NAME);
    } catch {
      // ignore
    }
    set((state) => ({
      settings: DEFAULT_SETTINGS,
      cameraMode: DEFAULT_SETTINGS.defaultCamera,
      selectedCarId: DEFAULT_GARAGE.selectedCarId,
      customizations: DEFAULT_GARAGE.customizations,
      records: {},
      multiplayer: {
        ...state.multiplayer,
        playerName: `RACER-${Math.floor(100 + Math.random() * 900)}`,
      },
    }));
  },

  setTelemetry: (patch) =>
    set((state) => ({
      telemetry: { ...state.telemetry, ...patch },
    })),

  recordEventCompletion: (eventId, result) =>
    set((state) => {
      const prev = state.records[eventId] ?? { completed: false };
      const nextRec: EventRecord = {
        completed: true,
        bestTimeSec:
          prev.bestTimeSec !== undefined
            ? Math.min(prev.bestTimeSec, result.timeSec)
            : result.timeSec,
        bestDriftScore:
          prev.bestDriftScore !== undefined
            ? Math.max(prev.bestDriftScore, result.driftScore)
            : result.driftScore,
        bestPosition:
          prev.bestPosition !== undefined
            ? Math.min(prev.bestPosition, result.position)
            : result.position,
      };
      const updated = { ...state.records, [eventId]: nextRec };
      try {
        localStorage.setItem(STORAGE_KEY_RECORDS, JSON.stringify(updated));
      } catch {
        // ignore
      }
      return { records: updated };
    }),
}));

if (typeof window !== 'undefined') {
  (window as unknown as { __ASTRIXOR_STORE__?: typeof useGameStore }).__ASTRIXOR_STORE__ =
    useGameStore;
}
