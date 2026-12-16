import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { RigidBody, CuboidCollider, CylinderCollider } from '@react-three/rapier';
import {
  CITY_AVENUES,
  CITY_INTERSECTIONS,
  CityAvenue,
  MAIN_ROAD_CURVE,
  MAIN_ROAD_WIDTH,
  ROAD_SAMPLES,
  WORLD_SIZE,
  getBiomeAt,
  getExpresswayY,
  getNearestRoadInfo,
  getTerrainHeight,
  isInsideCityDatum,
} from './worldMath';
import { WeatherMode } from '../types/game';

interface OpenWorldProps {
  weather: WeatherMode;
  quality: 'low' | 'medium' | 'high';
}

/**
 * High-resolution 6-lane road texture:
 * Concrete curbs/shoulders + 3 lanes each direction + double solid yellow center divider.
 */
function createSixLaneRoadTexture(isNightOrRain: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Outer concrete curb / shoulder (u in [0..0.05] and [0.95..1.0])
  ctx.fillStyle = isNightOrRain ? '#2E3543' : '#647082';
  ctx.fillRect(0, 0, 1024, 512);

  // Inner curb shadow line
  ctx.fillStyle = '#1B212C';
  ctx.fillRect(46, 0, 6, 512);
  ctx.fillRect(972, 0, 6, 512);

  // Main weathered 6-lane asphalt surface
  ctx.fillStyle = isNightOrRain ? '#1B202A' : '#292E39';
  ctx.fillRect(52, 0, 920, 512);

  // Subtle tire-wear tracks across all 6 lanes
  const laneCenters = [128, 280, 428, 596, 744, 896];
  ctx.fillStyle = isNightOrRain ? 'rgba(8,10,16,0.28)' : 'rgba(18,22,30,0.22)';
  laneCenters.forEach((cx) => {
    ctx.fillRect(cx - 28, 0, 18, 512);
    ctx.fillRect(cx + 10, 0, 18, 512);
  });

  // Fine asphalt mineral grain
  for (let i = 0; i < 8000; i++) {
    const x = 52 + Math.random() * 920;
    const y = Math.random() * 512;
    const v = 30 + Math.floor(Math.random() * 34);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 6})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Solid crisp white outer edge lines
  ctx.fillStyle = '#E8EEF8';
  ctx.fillRect(58, 0, 7, 512);
  ctx.fillRect(959, 0, 7, 512);

  // Dashed white lane dividers separating 3 outbound + 3 inbound lanes
  ctx.fillStyle = '#E2E8F0';
  const laneDividers = [204, 354, 670, 820];
  for (let y = 16; y < 512; y += 64) {
    laneDividers.forEach((lx) => {
      ctx.fillRect(lx - 3, y, 6, 32);
    });
  }

  // Central double solid yellow divider + painted median
  ctx.fillStyle = '#1E2430';
  ctx.fillRect(496, 0, 32, 512);
  ctx.fillStyle = '#F5B82E';
  ctx.fillRect(498, 0, 7, 512);
  ctx.fillRect(519, 0, 7, 512);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Clean junction asphalt pad covering center lane lines cleanly (matching road asphalt tone).
 */
function createJunctionBoxTexture(isNightOrRain: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = isNightOrRain ? '#1B202A' : '#292E39';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 2200; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const v = 28 + Math.floor(Math.random() * 28);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 6})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Subtle corner turning guide arcs for 6-lane intersection
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.25)';
  ctx.lineWidth = 3;
  ctx.setLineDash([10, 12]);
  const r = 44;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 0.5); ctx.stroke();
  ctx.beginPath(); ctx.arc(256, 0, r, Math.PI * 0.5, Math.PI); ctx.stroke();
  ctx.beginPath(); ctx.arc(256, 256, r, Math.PI, Math.PI * 1.5); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 256, r, Math.PI * 1.5, Math.PI * 2); ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Crisp dedicated zebra crossing band (runs across all 6 lanes, strictly inside curbs)
 * with directional solid stop line on the right-hand approaching lanes.
 */
function createZebraStripTexture(isNightOrRain: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = isNightOrRain ? '#1B202A' : '#292E39';
  ctx.fillRect(0, 0, 512, 128);

  for (let i = 0; i < 1600; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 128;
    const v = 28 + Math.floor(Math.random() * 28);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 6})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Crisp parallel zebra bars across road width (11 uniform bars inside asphalt)
  ctx.fillStyle = '#F1F5F9';
  const barCount = 11;
  const marginX = 20;
  const usableW = 512 - marginX * 2;
  const step = usableW / barCount;
  const barW = step * 0.52;
  for (let i = 0; i < barCount; i++) {
    const bx = marginX + i * step + (step - barW) * 0.5;
    ctx.fillRect(bx, 18, barW, 68);
  }

  // Solid white stop bar outside the zebra stripes on approaching right-hand side
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(262, 102, 232, 10);

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function createBuildingFacadeTexture(isNight: boolean): {
  map: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
} {
  const mapCanvas = document.createElement('canvas');
  mapCanvas.width = 256;
  mapCanvas.height = 512;
  const ctx = mapCanvas.getContext('2d')!;

  const emCanvas = document.createElement('canvas');
  emCanvas.width = 256;
  emCanvas.height = 512;
  const emCtx = emCanvas.getContext('2d')!;

  ctx.fillStyle = '#DCE4F0';
  ctx.fillRect(0, 0, 256, 512);

  emCtx.fillStyle = '#000000';
  emCtx.fillRect(0, 0, 256, 512);

  const cols = 8;
  const rows = 16;
  const padX = 5;
  const padY = 6;
  const cellW = 256 / cols;
  const cellH = 512 / rows;

  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let r = 0; r < rows; r++) {
    ctx.fillStyle = '#BEC8D8';
    ctx.fillRect(0, r * cellH, 256, 4);

    for (let c = 0; c < cols; c++) {
      const wx = c * cellW + padX;
      const wy = r * cellH + padY;
      const ww = cellW - padX * 2;
      const wh = cellH - padY * 1.6;

      const litRoll = rand();
      if (litRoll > 0.56) {
        const warm = rand() > 0.45;
        ctx.fillStyle = isNight ? (warm ? '#FDE68A' : '#BAE6FD') : '#93C5FD';
        emCtx.fillStyle = warm ? '#FBBF24' : '#60A5FA';
      } else {
        ctx.fillStyle = isNight ? '#1E293B' : '#475569';
        emCtx.fillStyle = '#0B1220';
      }
      ctx.fillRect(wx, wy, ww, wh);
      emCtx.fillRect(wx, wy, ww, wh);
    }
  }

  const map = new THREE.CanvasTexture(mapCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 4;
  map.needsUpdate = true;

  const emissiveMap = new THREE.CanvasTexture(emCanvas);
  emissiveMap.wrapS = THREE.RepeatWrapping;
  emissiveMap.wrapT = THREE.RepeatWrapping;
  emissiveMap.needsUpdate = true;

  return { map, emissiveMap };
}

function buildAvenueGeometry(av: CityAvenue): THREE.BufferGeometry {
  const steps = Math.max(24, Math.round(Math.abs(av.end - av.start) / 24));
  const halfW = av.width * 0.5;
  const shoulderW = av.inCity ? halfW + 1.4 : halfW + 5.0;
  const shoulderDrop = av.inCity ? -0.06 : -1.45;
  const deckLift = av.axis === 'x' ? 0.105 : 0.115; // clearly raised above 1.48m city datum & -1.35m roadbed
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const len = Math.abs(av.end - av.start);

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const coord = av.start + t * (av.end - av.start);
    const y = av.getY(coord);

    if (av.axis === 'x') {
      const x = av.fixedCoord;
      positions.push(x - shoulderW, y + shoulderDrop, coord);
      positions.push(x - halfW, y + deckLift, coord);
      positions.push(x + halfW, y + deckLift, coord);
      positions.push(x + shoulderW, y + shoulderDrop, coord);
    } else {
      const z = av.fixedCoord;
      positions.push(coord, y + shoulderDrop, z + shoulderW);
      positions.push(coord, y + deckLift, z + halfW);
      positions.push(coord, y + deckLift, z - halfW);
      positions.push(coord, y + shoulderDrop, z - shoulderW);
    }

    const v = t * (len / 22);
    uvs.push(0, v);
    uvs.push(0.05, v);
    uvs.push(0.95, v);
    uvs.push(1, v);

    if (i < steps) {
      const b = i * 4;
      indices.push(b, b + 1, b + 4);
      indices.push(b + 1, b + 5, b + 4);
      indices.push(b + 1, b + 2, b + 5);
      indices.push(b + 2, b + 6, b + 5);
      indices.push(b + 2, b + 3, b + 6);
      indices.push(b + 3, b + 7, b + 6);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export interface CityBuildingData {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
  accent: boolean;
  tone: string;
  crownColor: string;
}

export const CITY_BUILDINGS_DATA: CityBuildingData[] = (() => {
  const list: CityBuildingData[] = [];
  let seed = 8821;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const tones = [
    '#5B8EC9', // Sky Blue Glass
    '#E2E8F0', // Pearl Limestone
    '#D99B52', // Warm Sandstone
    '#3E9C8B', // Emerald Glass
    '#C9684B', // Terracotta Brick
    '#8EA2BD', // Silver Aluminum
    '#A78BFA', // Violet Glass
    '#64748B', // Steel Grey
  ];
  const crownColors = ['#168BFF', '#38BDF8', '#F59E0B', '#10B981', '#EC4899'];

  // Expanded 5x4 Downtown Grid & Perimeter Skyline (-820..+820 x -1280..-190)
  for (let gx = -820; gx <= 820; gx += 64) {
    for (let gz = -1280; gz <= -190; gz += 64) {
      const x = gx + (rand() - 0.5) * 10;
      const z = gz + (rand() - 0.5) * 10;
      const w = 22 + rand() * 20;
      const d = 22 + rand() * 20;
      const halfDiag = Math.max(w, d) * 0.5;
      const near = getNearestRoadInfo(x, z);
      // Wide sidewalk margin around 6-lane boulevards — never touches roads
      if (near.dist < near.halfWidth + halfDiag + 12) continue;
      // Leave central plaza park clear at (-160, -670)
      if (Math.hypot(x + 160, z + 670) < 52) continue;

      const distDowntown = Math.hypot(x, z + 680);
      const tallBonus = distDowntown < 440 ? 68 : 16;
      const h = 34 + tallBonus + rand() * 110;
      const y = getTerrainHeight(x, z);
      list.push({
        x,
        y,
        z,
        w,
        h,
        d,
        accent: rand() > 0.22,
        tone: tones[Math.floor(rand() * tones.length)],
        crownColor: crownColors[Math.floor(rand() * crownColors.length)],
      });
    }
  }
  return list;
})();

export const OpenWorld: React.FC<OpenWorldProps> = ({ weather, quality }) => {
  const waterRef = useRef<THREE.Mesh>(null);
  const segs = quality === 'low' ? 68 : 88;

  const bldMeshRef = useRef<THREE.InstancedMesh>(null);
  const bldSetbackRef = useRef<THREE.InstancedMesh>(null);
  const bldCrownMeshRef = useRef<THREE.InstancedMesh>(null);
  const bldBaseMeshRef = useRef<THREE.InstancedMesh>(null);
  const pineTrunkRef = useRef<THREE.InstancedMesh>(null);
  const pineCone1Ref = useRef<THREE.InstancedMesh>(null);
  const pineCone2Ref = useRef<THREE.InstancedMesh>(null);
  const palmTrunkRef = useRef<THREE.InstancedMesh>(null);
  const palmCrownRef = useRef<THREE.InstancedMesh>(null);
  const rockMeshRef = useRef<THREE.InstancedMesh>(null);
  const railMeshRef = useRef<THREE.InstancedMesh>(null);
  const lampPoleRef = useRef<THREE.InstancedMesh>(null);
  const lampHeadRef = useRef<THREE.InstancedMesh>(null);

  const terrainGeometry = useMemo(() => {
    const geo = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, segs, segs);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);
    const c = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = getTerrainHeight(x, z);
      pos.setY(i, y);

      const biome = getBiomeAt(x, z);
      const noise = Math.sin(x * 0.04) * Math.cos(z * 0.04) * 0.04;

      if (x > 1240) {
        c.set('#D4BF98').offsetHSL(0, 0, noise * 0.4);
      } else if (biome === 'city') {
        c.set('#475569').offsetHSL(0, 0, noise * 0.2);
      } else if (biome === 'forest') {
        c.set('#1F4D30').offsetHSL(0, 0, noise);
      } else if (biome === 'coast') {
        c.set('#3E7553').offsetHSL(0, 0, noise);
      } else if (biome === 'desert') {
        c.set('#B3653C').offsetHSL(0, 0, noise);
      } else {
        if (y > 32) {
          c.set('#687387').offsetHSL(0, 0, noise);
        } else {
          c.set('#404B5C').offsetHSL(0, 0, noise);
        }
      }

      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return geo;
  }, [segs]);

  // 2. Smooth 360° 6-Lane Main Highway Loop
  const mainRoadGeometry = useMemo(() => {
    const steps = 360;
    const halfW = MAIN_ROAD_WIDTH * 0.5;
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    const up = new THREE.Vector3(0, 1, 0);

    for (let i = 0; i <= steps; i++) {
      const t = (i % steps) / steps;
      const p = MAIN_ROAD_CURVE.getPointAt(t);
      const tan = MAIN_ROAD_CURVE.getTangentAt(t).normalize();
      const right = new THREE.Vector3().crossVectors(tan, up).normalize();

      const inCity = isInsideCityDatum(p.x, p.z);
      const shoulderW = inCity ? halfW + 1.5 : halfW + 5.2;
      const shoulderDrop = inCity ? -0.06 : -1.45;

      const ol = p.clone().addScaledVector(right, -shoulderW);
      const il = p.clone().addScaledVector(right, -halfW);
      const ir = p.clone().addScaledVector(right, halfW);
      const or = p.clone().addScaledVector(right, shoulderW);

      positions.push(ol.x, ol.y + shoulderDrop, ol.z);
      positions.push(il.x, il.y + 0.12, il.z);
      positions.push(ir.x, ir.y + 0.12, ir.z);
      positions.push(or.x, or.y + shoulderDrop, or.z);

      const v = (i / steps) * 340;
      uvs.push(0, v);
      uvs.push(0.05, v);
      uvs.push(0.95, v);
      uvs.push(1, v);

      if (i < steps) {
        const b = i * 4;
        indices.push(b, b + 1, b + 4);
        indices.push(b + 1, b + 5, b + 4);
        indices.push(b + 1, b + 2, b + 5);
        indices.push(b + 2, b + 6, b + 5);
        indices.push(b + 2, b + 3, b + 6);
        indices.push(b + 3, b + 7, b + 6);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }, []);

  const avenueGeometries = useMemo(
    () => CITY_AVENUES.map((av) => ({ id: av.id, geo: buildAvenueGeometry(av) })),
    []
  );

  const roadTexture = useMemo(
    () => createSixLaneRoadTexture(weather === 'night' || weather === 'rain'),
    [weather]
  );
  const junctionBoxTexture = useMemo(
    () => createJunctionBoxTexture(weather === 'night' || weather === 'rain'),
    [weather]
  );
  const zebraStripTexture = useMemo(
    () => createZebraStripTexture(weather === 'night' || weather === 'rain'),
    [weather]
  );

  // Compute connected road arms (N/S/E/W) at every junction so zebra crossings only appear where roads meet
  const junctionCrossings = useMemo(() => {
    return CITY_INTERSECTIONS.map(([ix, iz]) => {
      const hasN = iz > -1110;
      const hasS = iz < -230 || ix === 0;
      const hasE = true;
      const hasW = true;
      const isHighwayRow = Math.abs(iz - -1120) < 5;
      const boxSize = isHighwayRow ? 26.2 : 24.4;
      const armOffset = boxSize * 0.5 + 2.4;
      const stripWidth = isHighwayRow ? 24.4 : 22.8;
      return { ix, iz, boxSize, armOffset, stripWidth, hasN, hasS, hasE, hasW };
    });
  }, []);
  const facadeTextures = useMemo(
    () => createBuildingFacadeTexture(weather === 'night' || weather === 'sunset'),
    [weather]
  );

  const worldObjects = useMemo(() => {
    const pines: Array<{ x: number; y: number; z: number; scale: number }> = [];
    const palms: Array<{ x: number; y: number; z: number; scale: number }> = [];
    const rocks: Array<{ x: number; y: number; z: number; sx: number; sy: number; sz: number; color: string }> = [];
    const guardrails: Array<{ x: number; y: number; z: number; pitch: number; yaw: number; length: number }> = [];
    const streetLamps: Array<{ x: number; y: number; z: number; yaw: number }> = [];

    let seed = 4219;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < 220; i++) {
      const x = 680 + rand() * 820;
      const z = -980 + rand() * 1080;
      const near = getNearestRoadInfo(x, z);
      if (near.dist < near.halfWidth + 22) continue;
      if (x > 1410) continue;
      const y = getTerrainHeight(x, z);
      pines.push({ x, y, z, scale: 1.0 + rand() * 1.1 });
    }

    for (let i = 0; i < 120; i++) {
      const isBayfront = i < 48;
      const x = isBayfront ? -740 + rand() * 1480 : 800 + rand() * 600;
      const z = isBayfront ? -175 + rand() * 48 : 120 + rand() * 1160;
      const near = getNearestRoadInfo(x, z);
      if (near.dist < near.halfWidth + 18) continue;
      if (x > 1420) continue;
      const y = getTerrainHeight(x, z);
      palms.push({ x, y, z, scale: 0.9 + rand() * 0.65 });
    }

    for (let i = 0; i < 160; i++) {
      const isDesert = i < 85;
      const x = isDesert ? -1250 + rand() * 1850 : -1780 + rand() * 980;
      const z = isDesert ? 520 + rand() * 1080 : -1060 + rand() * 1680;
      const sx = isDesert ? 8 + rand() * 18 : 7 + rand() * 16;
      const sy = isDesert ? 6 + rand() * 24 : 9 + rand() * 28;
      const sz = isDesert ? 8 + rand() * 18 : 7 + rand() * 16;
      const near = getNearestRoadInfo(x, z);
      if (near.dist < near.halfWidth + Math.max(sx, sz) + 20) continue;
      const y = getTerrainHeight(x, z);
      rocks.push({
        x,
        y,
        z,
        sx,
        sy,
        sz,
        color: isDesert ? '#C46839' : '#576375',
      });
    }

    for (let i = 0; i < ROAD_SAMPLES.length; i++) {
      const s = ROAD_SAMPLES[i];
      if (s.biome === 'mountain' || s.biome === 'coast') {
        const next = ROAD_SAMPLES[(i + 1) % ROAD_SAMPLES.length];
        const side = s.biome === 'coast' ? 1 : -1;
        const p0 = s.position.clone().addScaledVector(s.right, side * (MAIN_ROAD_WIDTH * 0.5 + 2.2));
        const p1 = next.position.clone().addScaledVector(next.right, side * (MAIN_ROAD_WIDTH * 0.5 + 2.2));
        const mid = p0.clone().add(p1).multiplyScalar(0.5);
        const dir = p1.clone().sub(p0);
        const length = dir.length();
        dir.normalize();
        const yaw = Math.atan2(dir.x, dir.z);
        const pitch = -Math.asin(Math.max(-0.5, Math.min(0.5, dir.y)));
        guardrails.push({
          x: mid.x,
          y: mid.y + 0.5,
          z: mid.z,
          pitch,
          yaw,
          length: length + 0.2,
        });
      }
      if ((s.biome === 'city' || s.biome === 'coast') && i % 4 === 0) {
        const lampPos = s.position
          .clone()
          .addScaledVector(s.right, -(MAIN_ROAD_WIDTH * 0.5 + 2.2));
        streetLamps.push({
          x: lampPos.x,
          y: lampPos.y,
          z: lampPos.z,
          yaw: s.yaw,
        });
      }
    }

    const nearPines = pines.filter((t) => getNearestRoadInfo(t.x, t.z).dist < 52);
    const nearPalms = palms.filter((p) => getNearestRoadInfo(p.x, p.z).dist < 52);
    const nearRocks = rocks.filter((r) => getNearestRoadInfo(r.x, r.z).dist < 62);

    return { pines, palms, rocks, nearPines, nearPalms, nearRocks, guardrails, streetLamps };
  }, []);

  const accentBuildings = useMemo(() => CITY_BUILDINGS_DATA.filter((b) => b.accent), []);
  const tallBuildings = useMemo(() => CITY_BUILDINGS_DATA.filter((b) => b.h > 85), []);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    if (bldMeshRef.current && bldBaseMeshRef.current) {
      CITY_BUILDINGS_DATA.forEach((b, i) => {
        dummy.position.set(b.x, b.y + b.h * 0.5, b.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(b.w, b.h, b.d);
        dummy.updateMatrix();
        bldMeshRef.current!.setMatrixAt(i, dummy.matrix);
        bldMeshRef.current!.setColorAt(i, color.set(b.tone));

        dummy.position.set(b.x, b.y + 3.2, b.z);
        dummy.scale.set(b.w + 2.2, 6.4, b.d + 2.2);
        dummy.updateMatrix();
        bldBaseMeshRef.current!.setMatrixAt(i, dummy.matrix);
        bldBaseMeshRef.current!.setColorAt(i, color.set('#334155'));
      });
      bldMeshRef.current.instanceMatrix.needsUpdate = true;
      if (bldMeshRef.current.instanceColor) bldMeshRef.current.instanceColor.needsUpdate = true;
      bldBaseMeshRef.current.instanceMatrix.needsUpdate = true;
      if (bldBaseMeshRef.current.instanceColor) bldBaseMeshRef.current.instanceColor.needsUpdate = true;
    }

    if (bldSetbackRef.current) {
      tallBuildings.forEach((b, i) => {
        const tierH = b.h * 0.24;
        dummy.position.set(b.x, b.y + b.h + tierH * 0.5, b.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(b.w * 0.62, tierH, b.d * 0.62);
        dummy.updateMatrix();
        bldSetbackRef.current!.setMatrixAt(i, dummy.matrix);
        bldSetbackRef.current!.setColorAt(i, color.set(b.tone));
      });
      bldSetbackRef.current.instanceMatrix.needsUpdate = true;
      if (bldSetbackRef.current.instanceColor) bldSetbackRef.current.instanceColor.needsUpdate = true;
    }

    if (bldCrownMeshRef.current) {
      accentBuildings.forEach((b, i) => {
        dummy.position.set(b.x, b.y + b.h - 0.8, b.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(b.w + 0.45, 1.1, b.d + 0.45);
        dummy.updateMatrix();
        bldCrownMeshRef.current!.setMatrixAt(i, dummy.matrix);
        bldCrownMeshRef.current!.setColorAt(i, color.set(b.crownColor));
      });
      bldCrownMeshRef.current.instanceMatrix.needsUpdate = true;
      if (bldCrownMeshRef.current.instanceColor) bldCrownMeshRef.current.instanceColor.needsUpdate = true;
    }

    if (pineTrunkRef.current && pineCone1Ref.current && pineCone2Ref.current) {
      worldObjects.pines.forEach((t, i) => {
        dummy.rotation.set(0, 0, 0);
        dummy.position.set(t.x, t.y + 1.6 * t.scale, t.z);
        dummy.scale.set(t.scale, t.scale, t.scale);
        dummy.updateMatrix();
        pineTrunkRef.current!.setMatrixAt(i, dummy.matrix);

        dummy.position.set(t.x, t.y + 4.6 * t.scale, t.z);
        dummy.updateMatrix();
        pineCone1Ref.current!.setMatrixAt(i, dummy.matrix);

        dummy.position.set(t.x, t.y + 7.0 * t.scale, t.z);
        dummy.updateMatrix();
        pineCone2Ref.current!.setMatrixAt(i, dummy.matrix);
      });
      pineTrunkRef.current.instanceMatrix.needsUpdate = true;
      pineCone1Ref.current.instanceMatrix.needsUpdate = true;
      pineCone2Ref.current.instanceMatrix.needsUpdate = true;
    }

    if (palmTrunkRef.current && palmCrownRef.current) {
      worldObjects.palms.forEach((p, i) => {
        dummy.rotation.set(0.06, 0, 0.04);
        dummy.position.set(p.x, p.y + 3.2 * p.scale, p.z);
        dummy.scale.set(p.scale, p.scale, p.scale);
        dummy.updateMatrix();
        palmTrunkRef.current!.setMatrixAt(i, dummy.matrix);

        dummy.rotation.set(0, i * 0.7, 0);
        dummy.position.set(p.x, p.y + 6.3 * p.scale, p.z);
        dummy.scale.set(p.scale, p.scale * 0.45, p.scale);
        dummy.updateMatrix();
        palmCrownRef.current!.setMatrixAt(i, dummy.matrix);
      });
      palmTrunkRef.current.instanceMatrix.needsUpdate = true;
      palmCrownRef.current.instanceMatrix.needsUpdate = true;
    }

    if (rockMeshRef.current) {
      worldObjects.rocks.forEach((r, i) => {
        dummy.position.set(r.x, r.y + r.sy * 0.25, r.z);
        dummy.rotation.set(0, i * 0.5, 0);
        dummy.scale.set(r.sx, r.sy, r.sz);
        dummy.updateMatrix();
        rockMeshRef.current!.setMatrixAt(i, dummy.matrix);
        rockMeshRef.current!.setColorAt(i, color.set(r.color));
      });
      rockMeshRef.current.instanceMatrix.needsUpdate = true;
      if (rockMeshRef.current.instanceColor) rockMeshRef.current.instanceColor.needsUpdate = true;
    }

    if (railMeshRef.current) {
      worldObjects.guardrails.forEach((g, i) => {
        dummy.position.set(g.x, g.y, g.z);
        dummy.rotation.set(g.pitch, g.yaw, 0, 'YXZ');
        dummy.scale.set(0.32, 0.95, g.length);
        dummy.updateMatrix();
        railMeshRef.current!.setMatrixAt(i, dummy.matrix);
      });
      railMeshRef.current.instanceMatrix.needsUpdate = true;
    }

    if (lampPoleRef.current && lampHeadRef.current) {
      worldObjects.streetLamps.forEach((l, i) => {
        dummy.rotation.set(0, l.yaw, 0);
        dummy.scale.set(1, 1, 1);
        dummy.position.set(l.x, l.y + 3.4, l.z);
        dummy.updateMatrix();
        lampPoleRef.current!.setMatrixAt(i, dummy.matrix);

        dummy.position.set(
          l.x + Math.cos(l.yaw) * 0.75,
          l.y + 6.6,
          l.z - Math.sin(l.yaw) * 0.75
        );
        dummy.updateMatrix();
        lampHeadRef.current!.setMatrixAt(i, dummy.matrix);
      });
      lampPoleRef.current.instanceMatrix.needsUpdate = true;
      lampHeadRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [accentBuildings, tallBuildings, worldObjects]);

  useFrame(({ clock }) => {
    if (waterRef.current) {
      waterRef.current.position.y = -0.45 + Math.sin(clock.getElapsedTime() * 1.1) * 0.14;
    }
  });

  const isNight = weather === 'night';
  const isWet = weather === 'rain';

  return (
    <group>
      {/* Unified Terrain Mesh & Physics Trimesh */}
      <RigidBody type="fixed" colliders="trimesh" friction={1.0} restitution={0.05}>
        <mesh geometry={terrainGeometry} receiveShadow>
          <meshStandardMaterial
            vertexColors
            roughness={isWet ? 0.45 : 0.92}
            metalness={0.04}
          />
        </mesh>
      </RigidBody>

      {/* Main 360° 6-Lane Highway Loop */}
      <RigidBody type="fixed" colliders="trimesh" friction={1.1} restitution={0.02}>
        <mesh geometry={mainRoadGeometry} receiveShadow>
          <meshStandardMaterial
            map={roadTexture}
            roughness={isWet ? 0.22 : 0.72}
            metalness={isWet ? 0.35 : 0.08}
            side={THREE.DoubleSide}
          />
        </mesh>
      </RigidBody>

      {/* Interconnected 6-Lane Big City Boulevards & Central Expressway */}
      {avenueGeometries.map((av) => (
        <RigidBody key={av.id} type="fixed" colliders="trimesh" friction={1.1} restitution={0.02}>
          <mesh geometry={av.geo} receiveShadow>
            <meshStandardMaterial
              map={roadTexture}
              roughness={isWet ? 0.22 : 0.72}
              metalness={isWet ? 0.35 : 0.08}
              side={THREE.DoubleSide}
            />
          </mesh>
        </RigidBody>
      ))}

      {/* Clean 6-Lane Junction Boxes + Properly Aligned Arm Zebra Crossings at all 20 Crossroads */}
      {junctionCrossings.map((j, idx) => (
        <group key={`int-${idx}`} position={[j.ix, 1.745, j.iz]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[j.boxSize, j.boxSize]} />
            <meshStandardMaterial
              map={junctionBoxTexture}
              roughness={isWet ? 0.24 : 0.72}
              metalness={isWet ? 0.3 : 0.06}
            />
          </mesh>
          {j.hasN && (
            <mesh position={[0, 0.004, -j.armOffset]} rotation={[-Math.PI / 2, 0, Math.PI]} receiveShadow>
              <planeGeometry args={[j.stripWidth, 4.6]} />
              <meshStandardMaterial map={zebraStripTexture} roughness={isWet ? 0.24 : 0.72} />
            </mesh>
          )}
          {j.hasS && (
            <mesh position={[0, 0.004, j.armOffset]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
              <planeGeometry args={[j.stripWidth, 4.6]} />
              <meshStandardMaterial map={zebraStripTexture} roughness={isWet ? 0.24 : 0.72} />
            </mesh>
          )}
          {j.hasE && (
            <mesh position={[j.armOffset, 0.004, 0]} rotation={[-Math.PI / 2, 0, Math.PI * 0.5]} receiveShadow>
              <planeGeometry args={[j.stripWidth, 4.6]} />
              <meshStandardMaterial map={zebraStripTexture} roughness={isWet ? 0.24 : 0.72} />
            </mesh>
          )}
          {j.hasW && (
            <mesh position={[-j.armOffset, 0.004, 0]} rotation={[-Math.PI / 2, 0, -Math.PI * 0.5]} receiveShadow>
              <planeGeometry args={[j.stripWidth, 4.6]} />
              <meshStandardMaterial map={zebraStripTexture} roughness={isWet ? 0.24 : 0.72} />
            </mesh>
          )}
        </group>
      ))}

      {/* Central Observatory Roundabout Hub */}
      <RigidBody type="fixed" colliders="cuboid" friction={1.1}>
        <mesh position={[0, getExpresswayY(0) + 0.04, 0]} receiveShadow>
          <cylinderGeometry args={[52, 52, 0.3, 40]} />
          <meshStandardMaterial color="#292E39" roughness={0.68} />
        </mesh>
        <mesh position={[0, getExpresswayY(0) + 15, 0]} castShadow>
          <cylinderGeometry args={[2.2, 5.2, 30, 6]} />
          <meshStandardMaterial
            color="#1E293B"
            emissive="#168BFF"
            emissiveIntensity={isNight ? 1.5 : 0.55}
            metalness={0.7}
            roughness={0.25}
          />
        </mesh>
      </RigidBody>

      {/* Downtown Urban Park Plaza & Spire Landmark (-160, -670) */}
      <group position={[-160, 1.54, -670]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
          <circleGeometry args={[42, 32]} />
          <meshStandardMaterial color="#1F4D36" roughness={0.9} />
        </mesh>
        <mesh position={[0, 0.25, 0]}>
          <cylinderGeometry args={[12, 13, 0.5, 24]} />
          <meshStandardMaterial color="#334155" roughness={0.45} />
        </mesh>
        <mesh position={[0, 0.52, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[10.5, 24]} />
          <meshStandardMaterial color="#0EA5E9" emissive="#0284C7" emissiveIntensity={0.45} roughness={0.15} />
        </mesh>
        <mesh position={[0, 18, 0]}>
          <cylinderGeometry args={[0.9, 2.8, 36, 8]} />
          <meshStandardMaterial color="#1E293B" emissive="#168BFF" emissiveIntensity={isNight ? 1.4 : 0.45} metalness={0.75} roughness={0.2} />
        </mesh>
      </group>

      {/* Azurite Coast Oceanfront Boardwalk Pier & Lighthouse (East Coast) */}
      <group position={[1540, 1.8, 520]}>
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[210, 0.8, 18]} />
          <meshStandardMaterial color="#78563A" roughness={0.85} />
        </mesh>
        <mesh position={[95, 11, 0]}>
          <cylinderGeometry args={[3.2, 4.8, 22, 12]} />
          <meshStandardMaterial color="#F1F5F9" roughness={0.5} />
        </mesh>
        <mesh position={[95, 23.5, 0]}>
          <cylinderGeometry args={[3.5, 3.5, 3, 12]} />
          <meshStandardMaterial color="#38BDF8" emissive="#38BDF8" emissiveIntensity={2.0} />
        </mesh>
      </group>

      {/* Ocean Plane on East / South-East Coast */}
      <mesh ref={waterRef} position={[2200, -0.45, 200]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1600, 4200]} />
        <meshStandardMaterial
          color={isNight ? '#061D36' : '#0B5A9E'}
          roughness={0.14}
          metalness={0.65}
        />
      </mesh>

      {/* Static Colliders (Boundary Walls, Buildings, Roadside Trees/Rocks, Pitched Guardrails) */}
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[2040, 150, 8]} position={[0, 75, -1960]} />
        <CuboidCollider args={[2040, 150, 8]} position={[0, 75, 1960]} />
        <CuboidCollider args={[8, 150, 2040]} position={[-1960, 75, 0]} />
        <CuboidCollider args={[8, 150, 2040]} position={[1560, 75, 0]} />

        {CITY_BUILDINGS_DATA.map((b, i) => (
          <CuboidCollider
            key={`bc-${i}`}
            args={[b.w * 0.5 + 1.1, b.h * 0.5, b.d * 0.5 + 1.1]}
            position={[b.x, b.y + b.h * 0.5, b.z]}
          />
        ))}
        {worldObjects.nearPines.map((t, i) => (
          <CylinderCollider
            key={`tc-${i}`}
            args={[2.2 * t.scale, 0.55 * t.scale]}
            position={[t.x, t.y + 2.2 * t.scale, t.z]}
          />
        ))}
        {worldObjects.nearPalms.map((p, i) => (
          <CylinderCollider
            key={`pc-${i}`}
            args={[2.8 * p.scale, 0.45 * p.scale]}
            position={[p.x, p.y + 2.8 * p.scale, p.z]}
          />
        ))}
        {worldObjects.nearRocks.map((r, i) => (
          <CuboidCollider
            key={`rc-${i}`}
            args={[r.sx * 0.65, r.sy * 0.65, r.sz * 0.65]}
            position={[r.x, r.y + r.sy * 0.25, r.z]}
          />
        ))}
        {worldObjects.guardrails.map((g, i) => (
          <CuboidCollider
            key={`grc-${i}`}
            args={[0.25, 0.55, g.length * 0.5]}
            position={[g.x, g.y, g.z]}
            rotation={[g.pitch, g.yaw, 0]}
          />
        ))}
      </RigidBody>

      {/* ASTRIXOR Metropolis Start/Finish Grand 6-Lane Gantry */}
      <group position={[0, 1.6, -1120]} rotation={[0, Math.PI / 2, 0]}>
        <RigidBody type="fixed" colliders="cuboid">
          <mesh position={[-15.5, 5.0, 0]}>
            <boxGeometry args={[1.4, 10.5, 1.6]} />
            <meshStandardMaterial color="#1E293B" metalness={0.6} roughness={0.3} />
          </mesh>
          <mesh position={[15.5, 5.0, 0]}>
            <boxGeometry args={[1.4, 10.5, 1.6]} />
            <meshStandardMaterial color="#1E293B" metalness={0.6} roughness={0.3} />
          </mesh>
        </RigidBody>
        <mesh position={[0, 9.8, 0]}>
          <boxGeometry args={[32.5, 1.8, 1.8]} />
          <meshStandardMaterial
            color="#0F172A"
            emissive="#168BFF"
            emissiveIntensity={isNight ? 1.5 : 0.75}
            metalness={0.7}
            roughness={0.25}
          />
        </mesh>
        <mesh position={[0, 8.7, 0]}>
          <boxGeometry args={[30, 0.3, 1.9]} />
          <meshStandardMaterial color="#168BFF" emissive="#168BFF" emissiveIntensity={1.6} />
        </mesh>
      </group>

      {/* Colorful Textured Metropolis Skyscrapers */}
      <instancedMesh
        ref={bldMeshRef}
        args={[undefined, undefined, CITY_BUILDINGS_DATA.length]}
        frustumCulled={false}
        receiveShadow
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial
          map={facadeTextures.map}
          emissiveMap={facadeTextures.emissiveMap}
          emissive="#FFFFFF"
          emissiveIntensity={isNight ? 1.15 : 0.35}
          metalness={0.38}
          roughness={0.32}
        />
      </instancedMesh>

      <instancedMesh
        ref={bldBaseMeshRef}
        args={[undefined, undefined, CITY_BUILDINGS_DATA.length]}
        frustumCulled={false}
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial roughness={0.55} metalness={0.25} />
      </instancedMesh>

      {/* Stepped Upper Tower Tiers on Tall Landmarks */}
      <instancedMesh
        ref={bldSetbackRef}
        args={[undefined, undefined, tallBuildings.length]}
        frustumCulled={false}
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial
          map={facadeTextures.map}
          emissiveMap={facadeTextures.emissiveMap}
          emissive="#FFFFFF"
          emissiveIntensity={isNight ? 1.15 : 0.35}
          metalness={0.45}
          roughness={0.26}
        />
      </instancedMesh>

      <instancedMesh
        ref={bldCrownMeshRef}
        args={[undefined, undefined, accentBuildings.length]}
        frustumCulled={false}
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial
          emissive="#0F172A"
          emissiveIntensity={isNight ? 0.5 : 0.15}
          roughness={0.22}
          metalness={0.35}
        />
      </instancedMesh>

      <instancedMesh ref={pineTrunkRef} args={[undefined, undefined, worldObjects.pines.length]} frustumCulled={false}>
        <cylinderGeometry args={[0.32, 0.5, 3.2, 6]} />
        <meshStandardMaterial color="#4B3621" roughness={0.95} />
      </instancedMesh>
      <instancedMesh ref={pineCone1Ref} args={[undefined, undefined, worldObjects.pines.length]} frustumCulled={false}>
        <coneGeometry args={[2.5, 5.0, 7]} />
        <meshStandardMaterial color="#1A4F30" roughness={0.88} />
      </instancedMesh>
      <instancedMesh ref={pineCone2Ref} args={[undefined, undefined, worldObjects.pines.length]} frustumCulled={false}>
        <coneGeometry args={[1.7, 3.9, 7]} />
        <meshStandardMaterial color="#23663E" roughness={0.88} />
      </instancedMesh>

      <instancedMesh ref={palmTrunkRef} args={[undefined, undefined, worldObjects.palms.length]} frustumCulled={false}>
        <cylinderGeometry args={[0.2, 0.36, 6.4, 6]} />
        <meshStandardMaterial color="#735538" roughness={0.92} />
      </instancedMesh>
      <instancedMesh ref={palmCrownRef} args={[undefined, undefined, worldObjects.palms.length]} frustumCulled={false}>
        <coneGeometry args={[2.4, 2.2, 6]} />
        <meshStandardMaterial color="#277844" roughness={0.85} />
      </instancedMesh>

      <instancedMesh ref={rockMeshRef} args={[undefined, undefined, worldObjects.rocks.length]} frustumCulled={false}>
        <dodecahedronGeometry args={[1, 0]} />
        <meshStandardMaterial roughness={0.94} flatShading />
      </instancedMesh>

      <instancedMesh ref={railMeshRef} args={[undefined, undefined, worldObjects.guardrails.length]} frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#94A3B8" metalness={0.65} roughness={0.32} />
      </instancedMesh>

      <instancedMesh ref={lampPoleRef} args={[undefined, undefined, worldObjects.streetLamps.length]} frustumCulled={false}>
        <cylinderGeometry args={[0.11, 0.15, 6.8, 6]} />
        <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.3} />
      </instancedMesh>
      <instancedMesh ref={lampHeadRef} args={[undefined, undefined, worldObjects.streetLamps.length]} frustumCulled={false}>
        <boxGeometry args={[1.6, 0.18, 0.36]} />
        <meshStandardMaterial
          color="#F8FAFC"
          emissive={isNight ? '#FDE68A' : '#93C5FD'}
          emissiveIntensity={isNight ? 2.4 : 0.45}
        />
      </instancedMesh>
    </group>
  );
};
