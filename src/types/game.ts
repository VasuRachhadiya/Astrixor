export type ScreenId =
  | 'loading'
  | 'menu'
  | 'garage'
  | 'world'
  | 'events'
  | 'settings'
  | 'playing';

export type CameraMode = 'chase' | 'close' | 'hood' | 'bumper' | 'orbit';

export type WeatherMode = 'clear' | 'sunset' | 'night' | 'rain';

export type GraphicsQuality = 'low' | 'medium' | 'high';

export type BiomeId = 'city' | 'coast' | 'mountain' | 'desert' | 'forest';

export type EventType = 'free_roam' | 'circuit' | 'sprint' | 'drift' | 'time_trial';

export interface CarSpec {
  id: string;
  name: string;
  series: string;
  tagline: string;
  defaultColor: string;
  defaultAccent: string;
  defaultRimColor: string;
  bodyStyle: 'hypercar' | 'gt' | 'drift' | 'rally';
  // Physics tuning
  maxSpeedKmh: number;
  engineForce: number;
  brakeForce: number;
  reverseForce: number;
  steerMaxAngle: number; // radians
  lateralGrip: number;
  driftGrip: number;
  suspensionRest: number;
  suspensionStiffness: number;
  suspensionDamping: number;
  mass: number;
  spoilerStyle: 'gt' | 'blade' | 'ducktail' | 'rally';
  // Normalized 0-100 UI stats
  stats: {
    topSpeed: number;
    acceleration: number;
    handling: number;
    drift: number;
    braking: number;
  };
}

export interface BiomeDefinition {
  id: BiomeId;
  name: string;
  subtitle: string;
  description: string;
  spawnLoopIndex: number;
  accentHex: string;
  roadFocus: string;
}

export interface RacingEvent {
  id: string;
  name: string;
  type: EventType;
  biome: BiomeId;
  subtitle: string;
  description: string;
  difficulty: 'PRO' | 'ELITE' | 'APEX';
  laps: number;
  opponents: number;
  targetTimeSec?: number;
  targetDriftScore?: number;
  startIndex: number; // index along main road loop
  checkpointIndices: number[];
  weatherPreset: WeatherMode;
}

export interface EventRecord {
  bestTimeSec?: number;
  bestDriftScore?: number;
  bestPosition?: number;
  completed: boolean;
}

export type MobileSteerMode = 'buttons' | 'wheel' | 'tilt';

export interface GameSettings {
  speedUnit: 'kmh' | 'mph';
  graphicsQuality: GraphicsQuality;
  weather: WeatherMode;
  masterVolume: number;
  engineVolume: number;
  sfxVolume: number;
  steeringSensitivity: number;
  defaultCamera: CameraMode;
  showTraffic: boolean;
  touchControls: 'auto' | 'on' | 'off';
  mobileSteerMode: MobileSteerMode;
}

export interface LiveTelemetry {
  speedKmh: number;
  rpm: number; // 1000 - 9000
  gear: string; // 'R', 'N', '1'..'6'
  nitro: number; // 0 - 100
  isDrifting: boolean;
  driftScoreCurrent: number;
  driftMultiplier: number;
  totalDriftScore: number;
  currentBiome: BiomeId;
  steerAngle: number;
  throttle: number;
  brake: number;
  position: [number, number, number];
  heading: number; // radians
  // Race state
  raceStatus: 'idle' | 'countdown' | 'racing' | 'finished';
  countdownValue: number; // 3, 2, 1, 0
  elapsedTimeSec: number;
  currentLap: number;
  totalLaps: number;
  currentCheckpoint: number;
  totalCheckpoints: number;
  playerRank: number;
  totalRacers: number;
  finishPosition: number;
  finishTimeSec: number;
  finishDriftScore: number;
  aiPositions: Array<{ id: string; x: number; z: number; yaw: number; isRacer: boolean; color: string }>;
}
