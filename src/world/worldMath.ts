import * as THREE from 'three';
import { BiomeId } from '../types/game';

export const WORLD_SIZE = 3200; // -1600 to +1600 (10.24 km^2 open world)
export const WORLD_HALF = WORLD_SIZE / 2;
export const ROAD_SAMPLE_COUNT = 240;
export const MAIN_ROAD_WIDTH = 28; // True 6-lane highway width (3 lanes each direction + median)
export const CITY_STREET_WIDTH = 26; // True 6-lane city boulevard width

export interface RoadSample {
  index: number;
  position: THREE.Vector3;
  tangent: THREE.Vector3;
  right: THREE.Vector3;
  yaw: number;
  biome: BiomeId;
  width: number;
}

export interface CityAvenue {
  id: string;
  axis: 'x' | 'z';
  fixedCoord: number;
  start: number;
  end: number;
  width: number;
  inCity: boolean;
  getY: (coord: number) => number;
}

// Massive ~8.2 km 360-degree 6-lane highway loop spanning all 5 regions
const CONTROL_POINTS: THREE.Vector3[] = [
  // Metropolis North Expressway (strictly flat y = 1.6 across x in [-520..+520])
  new THREE.Vector3(0, 1.6, -980),
  new THREE.Vector3(260, 1.6, -980),
  new THREE.Vector3(520, 1.6, -980),
  new THREE.Vector3(740, 2.5, -860),
  // Silverpine Ridge Forest (NE)
  new THREE.Vector3(960, 9.0, -620),
  new THREE.Vector3(1120, 15.0, -300),
  new THREE.Vector3(990, 10.0, -20),
  // Azurite Coastway & Vice Bay Viaduct (E & SE)
  new THREE.Vector3(1180, 6.0, 250),
  new THREE.Vector3(1220, 5.2, 560),
  new THREE.Vector3(1020, 5.2, 880),
  new THREE.Vector3(580, 5.8, 1080),
  // Redrock Canyon Desert (S & SW)
  new THREE.Vector3(0, 6.4, 1120),
  new THREE.Vector3(-460, 7.5, 1070),
  new THREE.Vector3(-860, 13.5, 860),
  new THREE.Vector3(-1060, 20.0, 520),
  // Titan Pass Mountain Hairpins (W & NW)
  new THREE.Vector3(-1180, 28.0, 220),
  new THREE.Vector3(-880, 38.0, 30),
  new THREE.Vector3(-1240, 48.0, -190),
  new THREE.Vector3(-910, 40.0, -430),
  new THREE.Vector3(-1140, 25.0, -680),
  new THREE.Vector3(-820, 9.0, -880),
  new THREE.Vector3(-520, 1.6, -980),
  new THREE.Vector3(-260, 1.6, -980),
];

export const MAIN_ROAD_CURVE = new THREE.CatmullRomCurve3(CONTROL_POINTS, true, 'catmullrom', 0.45);

export function getExpresswayY(z: number): number {
  if (z <= -240) return 1.6;
  const t = Math.max(0, Math.min(1, (z - -240) / (1120 - -240)));
  const smooth = t * t * (3 - 2 * t);
  return 1.6 + smooth * 4.8;
}

export function isInsideCityDatum(x: number, z: number): boolean {
  return x >= -660 && x <= 660 && z >= -1040 && z <= -210;
}

// 4x4 Big City 6-Lane Boulevard Grid + South Desert Expressway
export const CITY_AVENUES: CityAvenue[] = [
  // North-South Avenues
  {
    id: 'ave-westside',
    axis: 'x',
    fixedCoord: -520,
    start: -980,
    end: -240,
    width: CITY_STREET_WIDTH,
    inCity: true,
    getY: () => 1.6,
  },
  {
    id: 'ave-financial',
    axis: 'x',
    fixedCoord: -180,
    start: -980,
    end: -240,
    width: CITY_STREET_WIDTH,
    inCity: true,
    getY: () => 1.6,
  },
  {
    id: 'ave-tech',
    axis: 'x',
    fixedCoord: 180,
    start: -980,
    end: -240,
    width: CITY_STREET_WIDTH,
    inCity: true,
    getY: () => 1.6,
  },
  {
    id: 'ave-harbor',
    axis: 'x',
    fixedCoord: 520,
    start: -980,
    end: -240,
    width: CITY_STREET_WIDTH,
    inCity: true,
    getY: () => 1.6,
  },
  // Central South Expressway (Bayfront -> Observatory Hub -> Redrock Desert)
  {
    id: 'central-expressway',
    axis: 'x',
    fixedCoord: 0,
    start: -240,
    end: 1120,
    width: CITY_STREET_WIDTH,
    inCity: false,
    getY: (z) => getExpresswayY(z),
  },
  // East-West Boulevards
  {
    id: 'blvd-downtown-north',
    axis: 'z',
    fixedCoord: -740,
    start: -680,
    end: 680,
    width: CITY_STREET_WIDTH,
    inCity: true,
    getY: () => 1.6,
  },
  {
    id: 'blvd-midtown',
    axis: 'z',
    fixedCoord: -490,
    start: -680,
    end: 680,
    width: CITY_STREET_WIDTH,
    inCity: true,
    getY: () => 1.6,
  },
  {
    id: 'blvd-bayfront',
    axis: 'z',
    fixedCoord: -240,
    start: -660,
    end: 680,
    width: CITY_STREET_WIDTH,
    inCity: true,
    getY: () => 1.6,
  },
];

export const CITY_INTERSECTIONS: Array<[number, number]> = [
  [-520, -980],
  [-180, -980],
  [180, -980],
  [520, -980],
  [-520, -740],
  [-180, -740],
  [180, -740],
  [520, -740],
  [-520, -490],
  [-180, -490],
  [180, -490],
  [520, -490],
  [-520, -240],
  [-180, -240],
  [0, -240],
  [180, -240],
  [520, -240],
];

export function getBiomeAt(x: number, z: number): BiomeId {
  if (z < -180 && x > -760 && x < 760) return 'city';
  if (x >= 460 && z < 100 && z >= -820) return 'forest';
  if (x >= 460 && z >= 100) return 'coast';
  if (z >= 460 && x < 460) return 'desert';
  if (x <= -540 && z < 540) return 'mountain';
  if (z < -140) return 'city';
  return x >= 0 ? 'forest' : 'desert';
}

export const ROAD_SAMPLES: RoadSample[] = (() => {
  const samples: RoadSample[] = [];
  const up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < ROAD_SAMPLE_COUNT; i++) {
    const t = i / ROAD_SAMPLE_COUNT;
    const position = MAIN_ROAD_CURVE.getPointAt(t);
    const tangent = MAIN_ROAD_CURVE.getTangentAt(t).normalize();
    const right = new THREE.Vector3().crossVectors(tangent, up).normalize();
    const yaw = Math.atan2(tangent.x, tangent.z);
    samples.push({
      index: i,
      position,
      tangent,
      right,
      yaw,
      biome: getBiomeAt(position.x, position.z),
      width: MAIN_ROAD_WIDTH,
    });
  }
  return samples;
})();

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Natural biome terrain height before road flattening.
 * Keeps Downtown Metropolis completely flat at 1.56m for seamless 6-lane avenues & sidewalks.
 */
export function getRawBiomeHeight(x: number, z: number): number {
  if (isInsideCityDatum(x, z)) {
    return 1.56;
  }

  const biome = getBiomeAt(x, z);

  // Ocean basin on far east coast
  if (x > 1250) {
    const oceanDrop = smoothstep(1250, 1380, x);
    return 1.2 - oceanDrop * 10.5;
  }

  let h = 1.6;
  const wave1 = Math.sin(x * 0.0055) * Math.cos(z * 0.0055) * 7.0;
  const wave2 = Math.sin(x * 0.015 + 1.4) * Math.sin(z * 0.014) * 2.5;

  if (biome === 'city') {
    h = 1.56;
  } else if (biome === 'forest') {
    h = 8.0 + wave1 * 1.1 + wave2;
  } else if (biome === 'coast') {
    const coastFactor = smoothstep(680, 1240, x);
    h = 5.4 + wave1 * 0.45 * (1 - coastFactor * 0.75);
  } else if (biome === 'desert') {
    const mesa = Math.max(0, Math.sin(x * 0.009) * Math.cos(z * 0.009)) * 20;
    h = 6.4 + wave1 * 0.55 + mesa * 0.45;
  } else if (biome === 'mountain') {
    const westRise = smoothstep(-580, -1420, x);
    const peak =
      (Math.sin(x * 0.011) * 0.5 + 0.5) * (Math.cos(z * 0.01) * 0.5 + 0.5) * 52;
    h = 13.0 + westRise * 42 + peak * 0.65 + wave2 * 1.5;
  }

  const distCenter = Math.hypot(x, z);
  if (distCenter < 180) {
    const blend = smoothstep(60, 180, distCenter);
    h = getExpresswayY(0) * (1 - blend) + h * blend;
  }

  return h;
}

export interface RoadProximity {
  dist: number;
  roadY: number;
  halfWidth: number;
  closestLoopIndex: number;
  isCityGrid: boolean;
}

export function getNearestRoadInfo(x: number, z: number): RoadProximity {
  let bestIdx = 0;
  let bestDistSq = Infinity;
  for (let i = 0; i < ROAD_SAMPLE_COUNT; i += 5) {
    const p = ROAD_SAMPLES[i].position;
    const dx = x - p.x;
    const dz = z - p.z;
    const d2 = dx * dx + dz * dz;
    if (d2 < bestDistSq) {
      bestDistSq = d2;
      bestIdx = i;
    }
  }

  let minDist = Infinity;
  let roadY = 1.6;
  let closestIdx = bestIdx;

  for (let offset = -6; offset <= 6; offset++) {
    const i0 = (bestIdx + offset + ROAD_SAMPLE_COUNT) % ROAD_SAMPLE_COUNT;
    const i1 = (i0 + 1) % ROAD_SAMPLE_COUNT;
    const a = ROAD_SAMPLES[i0].position;
    const b = ROAD_SAMPLES[i1].position;
    const abx = b.x - a.x;
    const abz = b.z - a.z;
    const lenSq = abx * abx + abz * abz || 1;
    const t = Math.max(0, Math.min(1, ((x - a.x) * abx + (z - a.z) * abz) / lenSq));
    const px = a.x + abx * t;
    const pz = a.z + abz * t;
    const d = Math.hypot(x - px, z - pz);
    if (d < minDist) {
      minDist = d;
      roadY = a.y + (b.y - a.y) * t;
      closestIdx = t > 0.5 ? i1 : i0;
    }
  }

  let halfWidth = MAIN_ROAD_WIDTH * 0.5;
  let isCityGrid = false;

  for (let i = 0; i < CITY_AVENUES.length; i++) {
    const av = CITY_AVENUES[i];
    if (av.axis === 'x') {
      const cz = Math.max(av.start, Math.min(av.end, z));
      const d = Math.hypot(x - av.fixedCoord, z - cz);
      if (d < minDist) {
        minDist = d;
        roadY = av.getY(cz);
        halfWidth = av.width * 0.5;
        isCityGrid = true;
      }
    } else {
      const cx = Math.max(av.start, Math.min(av.end, x));
      const d = Math.hypot(x - cx, z - av.fixedCoord);
      if (d < minDist) {
        minDist = d;
        roadY = av.getY(cx);
        halfWidth = av.width * 0.5;
        isCityGrid = true;
      }
    }
  }

  const plazaDist = Math.hypot(x, z);
  if (plazaDist < 58) {
    const ringDist = Math.max(0, plazaDist - 46);
    if (ringDist < minDist) {
      minDist = ringDist;
      roadY = getExpresswayY(0);
      halfWidth = 12;
      isCityGrid = true;
    }
  }

  return {
    dist: minDist,
    roadY,
    halfWidth,
    closestLoopIndex: closestIdx,
    isCityGrid,
  };
}

export function getTerrainHeight(x: number, z: number): number {
  if (isInsideCityDatum(x, z)) {
    return 1.56;
  }

  const raw = getRawBiomeHeight(x, z);
  const info = getNearestRoadInfo(x, z);
  const flatRadius = info.halfWidth + 9.0;
  const blendRadius = info.halfWidth + 40.0;

  if (info.dist <= flatRadius) {
    return info.roadY - 0.55;
  }
  if (info.dist < blendRadius) {
    const t = smoothstep(flatRadius, blendRadius, info.dist);
    return (info.roadY - 0.55) * (1 - t) + raw * t;
  }
  return raw;
}

export function getLoopSpawn(index: number, lateralOffset = 0): {
  pos: [number, number, number];
  yaw: number;
} {
  const safeIdx = ((index % ROAD_SAMPLE_COUNT) + ROAD_SAMPLE_COUNT) % ROAD_SAMPLE_COUNT;
  const s = ROAD_SAMPLES[safeIdx];
  return {
    pos: [
      s.position.x + s.right.x * lateralOffset,
      s.position.y + 0.55,
      s.position.z + s.right.z * lateralOffset,
    ],
    yaw: s.yaw,
  };
}

if (typeof window !== 'undefined') {
  (window as unknown as { __ASTRIXOR_ROAD__?: Array<[number, number]> }).__ASTRIXOR_ROAD__ =
    ROAD_SAMPLES.map((s) => [s.position.x, s.position.z]);
}
