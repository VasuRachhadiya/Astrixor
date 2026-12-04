import * as THREE from 'three';
import { BiomeId } from '../types/game';

export const WORLD_SIZE = 2400; // -1200 to +1200 (5.76 km^2 open world)
export const WORLD_HALF = WORLD_SIZE / 2;
export const ROAD_SAMPLE_COUNT = 240;
export const MAIN_ROAD_WIDTH = 18;
export const CITY_STREET_WIDTH = 14;

export interface RoadSample {
  index: number;
  position: THREE.Vector3;
  tangent: THREE.Vector3;
  right: THREE.Vector3;
  yaw: number; // angle around Y where forward = (sin(yaw), 0, cos(yaw))
  biome: BiomeId;
  width: number;
}

export interface CityAvenue {
  id: string;
  axis: 'x' | 'z';
  fixedCoord: number; // x for N-S avenues, z for E-W boulevards
  start: number;
  end: number;
  width: number;
  getY: (coord: number) => number;
}

// Massive ~6.5 km 360-degree highway loop spanning all 5 biomes
const CONTROL_POINTS: THREE.Vector3[] = [
  // Metropolis Waterfront & Downtown North (coplanar y = 1.6 for flawless intersections)
  new THREE.Vector3(0, 1.6, -840),
  new THREE.Vector3(260, 1.6, -840),
  new THREE.Vector3(510, 2.2, -760),
  // Silverpine Ridge Forest (NE)
  new THREE.Vector3(700, 8.5, -540),
  new THREE.Vector3(840, 14.0, -280),
  new THREE.Vector3(730, 9.5, -35),
  // Azurite Coastway & Vice Bay Viaduct (E & SE)
  new THREE.Vector3(900, 5.5, 190),
  new THREE.Vector3(940, 5.0, 450),
  new THREE.Vector3(770, 5.0, 720),
  new THREE.Vector3(440, 5.5, 885),
  // Redrock Canyon Desert (S & SW)
  new THREE.Vector3(0, 6.0, 920),
  new THREE.Vector3(-340, 7.0, 880),
  new THREE.Vector3(-660, 12.5, 720),
  new THREE.Vector3(-820, 18.5, 450),
  // Titan Pass Mountain Hairpins (W & NW)
  new THREE.Vector3(-920, 26.0, 195),
  new THREE.Vector3(-680, 35.0, 35),
  new THREE.Vector3(-970, 44.0, -145),
  new THREE.Vector3(-710, 38.0, -340),
  new THREE.Vector3(-895, 24.0, -560),
  new THREE.Vector3(-615, 9.0, -760),
  new THREE.Vector3(-300, 1.6, -840),
];

export const MAIN_ROAD_CURVE = new THREE.CatmullRomCurve3(CONTROL_POINTS, true, 'catmullrom', 0.45);

export function getExpresswayY(z: number): number {
  if (z <= -280) return 1.6;
  const t = Math.max(0, Math.min(1, (z - -280) / (920 - -280)));
  const smooth = t * t * (3 - 2 * t);
  return 1.6 + smooth * 4.4;
}

// Interconnected GTA-style Big Metropolis Street Grid + Central North-South Expressway
export const CITY_AVENUES: CityAvenue[] = [
  // Central North-South Expressway connecting North Downtown -> Central Hub -> South Desert
  {
    id: 'central-expressway',
    axis: 'x',
    fixedCoord: 0,
    start: -840,
    end: 920,
    width: CITY_STREET_WIDTH,
    getY: (z) => getExpresswayY(z),
  },
  // West Metro Avenue (connects z=-840 highway down to z=-280 Bayfront Blvd)
  {
    id: 'west-metro-ave',
    axis: 'x',
    fixedCoord: -300,
    start: -840,
    end: -280,
    width: CITY_STREET_WIDTH,
    getY: () => 1.6,
  },
  // East Metro Avenue
  {
    id: 'east-metro-ave',
    axis: 'x',
    fixedCoord: 300,
    start: -840,
    end: -280,
    width: CITY_STREET_WIDTH,
    getY: () => 1.6,
  },
  // Midtown Cross Boulevard (cuts straight across Downtown E-W)
  {
    id: 'midtown-blvd',
    axis: 'z',
    fixedCoord: -560,
    start: -560,
    end: 580,
    width: CITY_STREET_WIDTH,
    getY: () => 1.6,
  },
  // Bayfront Crosstown Boulevard (Southern Downtown border connecting W/E avenues)
  {
    id: 'bayfront-blvd',
    axis: 'z',
    fixedCoord: -280,
    start: -480,
    end: 520,
    width: CITY_STREET_WIDTH,
    getY: () => 1.6,
  },
];

export function getBiomeAt(x: number, z: number): BiomeId {
  if (z < -220 && x > -580 && x < 600) return 'city';
  if (x >= 360 && z < 80 && z >= -620) return 'forest';
  if (x >= 360 && z >= 80) return 'coast';
  if (z >= 400 && x < 360) return 'desert';
  if (x <= -420 && z < 440) return 'mountain';
  if (z < -120) return 'city';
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
 */
export function getRawBiomeHeight(x: number, z: number): number {
  const biome = getBiomeAt(x, z);

  // Ocean basin on far east coast
  if (x > 970) {
    const oceanDrop = smoothstep(970, 1080, x);
    return 1.2 - oceanDrop * 9.5;
  }

  let h = 1.6;
  const wave1 = Math.sin(x * 0.007) * Math.cos(z * 0.007) * 6.5;
  const wave2 = Math.sin(x * 0.018 + 1.4) * Math.sin(z * 0.016) * 2.4;

  if (biome === 'city') {
    h = 1.5 + wave2 * 0.12;
  } else if (biome === 'forest') {
    h = 7.5 + wave1 * 1.1 + wave2;
  } else if (biome === 'coast') {
    const coastFactor = smoothstep(520, 960, x);
    h = 5.2 + wave1 * 0.45 * (1 - coastFactor * 0.75);
  } else if (biome === 'desert') {
    const mesa = Math.max(0, Math.sin(x * 0.011) * Math.cos(z * 0.011)) * 18;
    h = 6.0 + wave1 * 0.55 + mesa * 0.45;
  } else if (biome === 'mountain') {
    const westRise = smoothstep(-440, -1080, x);
    const peak =
      (Math.sin(x * 0.013) * 0.5 + 0.5) * (Math.cos(z * 0.012) * 0.5 + 0.5) * 46;
    h = 12.0 + westRise * 38 + peak * 0.65 + wave2 * 1.5;
  }

  // Smooth central hub plaza around (0,0)
  const distCenter = Math.hypot(x, z);
  if (distCenter < 160) {
    const blend = smoothstep(55, 160, distCenter);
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

/**
 * Finds closest point on the main 360 highway loop, city grid avenues, or central plaza.
 */
export function getNearestRoadInfo(x: number, z: number): RoadProximity {
  // Coarse pass every 5 samples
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
  let roadY = 1.5;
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

  // Check City Avenues & Central Expressway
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

  // Check Central Observatory Roundabout Plaza at (0, 0)
  const plazaDist = Math.hypot(x, z);
  if (plazaDist < 54) {
    const ringDist = Math.max(0, plazaDist - 42);
    if (ringDist < minDist) {
      minDist = ringDist;
      roadY = getExpresswayY(0);
      halfWidth = 10;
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

/**
 * Unified heightfield used by BOTH the visual terrain mesh and Rapier physics collider.
 */
export function getTerrainHeight(x: number, z: number): number {
  const raw = getRawBiomeHeight(x, z);
  const info = getNearestRoadInfo(x, z);
  const flatRadius = info.halfWidth + 8.5;
  const blendRadius = info.halfWidth + 36.0;

  if (info.dist <= flatRadius) {
    return info.roadY - 0.65;
  }
  if (info.dist < blendRadius) {
    const t = smoothstep(flatRadius, blendRadius, info.dist);
    return (info.roadY - 0.65) * (1 - t) + raw * t;
  }
  return raw;
}

/**
 * Returns a clean spawn transform on the main road loop for a given sample index.
 */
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
