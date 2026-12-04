import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { RigidBody, CuboidCollider, CylinderCollider } from '@react-three/rapier';
import {
  CITY_AVENUES,
  CityAvenue,
  MAIN_ROAD_CURVE,
  MAIN_ROAD_WIDTH,
  ROAD_SAMPLES,
  WORLD_SIZE,
  getBiomeAt,
  getExpresswayY,
  getNearestRoadInfo,
  getTerrainHeight,
} from './worldMath';
import { WeatherMode } from '../types/game';

interface OpenWorldProps {
  weather: WeatherMode;
  quality: 'low' | 'medium' | 'high';
}

/**
 * Realistic multi-lane asphalt texture with weathered aggregate, tire-wear tracks,
 * crisp white outer edge lines, dashed lane markings, and grey concrete shoulders.
 */
function createRoadTexture(isNightOrRain: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Outer concrete/gravel shoulder (u in [0..0.08] and [0.92..1.0])
  ctx.fillStyle = isNightOrRain ? '#2C3340' : '#4B5563';
  ctx.fillRect(0, 0, 512, 512);

  // Raised curb edge shadow
  ctx.fillStyle = '#1E2430';
  ctx.fillRect(36, 0, 6, 512);
  ctx.fillRect(470, 0, 6, 512);

  // Main realistic weathered asphalt deck
  ctx.fillStyle = isNightOrRain ? '#1C2029' : '#2A2F3A';
  ctx.fillRect(42, 0, 428, 512);

  // Subtle darker rubber tire-wear tracks in both lanes
  ctx.fillStyle = isNightOrRain ? 'rgba(10,12,18,0.28)' : 'rgba(20,24,32,0.24)';
  ctx.fillRect(110, 0, 46, 512);
  ctx.fillRect(175, 0, 46, 512);
  ctx.fillRect(290, 0, 46, 512);
  ctx.fillRect(355, 0, 46, 512);

  // Fine asphalt mineral aggregate speckle
  for (let i = 0; i < 6500; i++) {
    const x = 42 + Math.random() * 428;
    const y = Math.random() * 512;
    const v = 32 + Math.floor(Math.random() * 34);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 6})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Crisp solid white road edge markings
  ctx.fillStyle = '#E5ECF6';
  ctx.fillRect(50, 0, 7, 512);
  ctx.fillRect(455, 0, 7, 512);

  // Realistic double-amber highway center line (dashed)
  ctx.fillStyle = '#F5B82E';
  for (let y = 14; y < 512; y += 64) {
    ctx.fillRect(247, y, 6, 36);
    ctx.fillRect(259, y, 6, 36);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Clean intersection pad texture with asphalt and white zebra crosswalks.
 */
function createCrosswalkTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#2A2F3A';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 2000; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const v = 34 + Math.floor(Math.random() * 26);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // 4-way zebra crosswalk stripes
  ctx.fillStyle = '#E5ECF6';
  for (let p = 44; p <= 204; p += 20) {
    ctx.fillRect(p, 8, 10, 26);    // North crosswalk
    ctx.fillRect(p, 222, 10, 26);  // South crosswalk
    ctx.fillRect(8, p, 26, 10);    // West crosswalk
    ctx.fillRect(222, p, 26, 10);  // East crosswalk
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Architectural glass curtain-wall & lit office window facade texture for colorful skyscrapers.
 */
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

  // Light neutral structural cladding so instanceColor tints each building cleanly
  ctx.fillStyle = '#D8E0EC';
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
    // Horizontal architectural spandrel band
    ctx.fillStyle = '#BCC6D6';
    ctx.fillRect(0, r * cellH, 256, 4);

    for (let c = 0; c < cols; c++) {
      const wx = c * cellW + padX;
      const wy = r * cellH + padY;
      const ww = cellW - padX * 2;
      const wh = cellH - padY * 1.6;

      const litRoll = rand();
      if (litRoll > 0.58) {
        // Warm / cool lit glass window
        const warm = rand() > 0.45;
        ctx.fillStyle = isNight ? (warm ? '#FDE68A' : '#BAE6FD') : '#93C5FD';
        emCtx.fillStyle = warm ? '#FBBF24' : '#60A5FA';
      } else {
        // Reflective tinted architectural glass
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
  const steps = Math.max(24, Math.round(Math.abs(av.end - av.start) / 26));
  const halfW = av.width * 0.5;
  const shoulderW = halfW + 4.2;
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
      positions.push(x - shoulderW, y - 0.55, coord);
      positions.push(x - halfW, y + 0.05, coord);
      positions.push(x + halfW, y + 0.05, coord);
      positions.push(x + shoulderW, y - 0.55, coord);
    } else {
      const z = av.fixedCoord;
      positions.push(coord, y - 0.55, z + shoulderW);
      positions.push(coord, y + 0.05, z + halfW);
      positions.push(coord, y + 0.05, z - halfW);
      positions.push(coord, y - 0.55, z - shoulderW);
    }

    const v = t * (len / 15);
    uvs.push(0, v);
    uvs.push(0.08, v);
    uvs.push(0.92, v);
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
  // Vibrant realistic architectural tones: glass blues, sandstone, terracotta, emerald, pearl, slate
  const tones = [
    '#5B8EC9', // Curtain-wall Sky Blue
    '#E2E8F0', // Pearl Limestone
    '#D99B52', // Warm Sandstone
    '#3E9C8B', // Emerald Glass Tower
    '#C9684B', // Terracotta / Brick
    '#8EA2BD', // Silver Aluminum
    '#A78BFA', // Modern Violet Glass
    '#64748B', // Steel Grey
  ];
  const crownColors = ['#168BFF', '#38BDF8', '#F59E0B', '#10B981', '#EC4899'];

  for (let gx = -540; gx <= 540; gx += 64) {
    for (let gz = -1030; gz <= -230; gz += 64) {
      const x = gx + (rand() - 0.5) * 10;
      const z = gz + (rand() - 0.5) * 10;
      const w = 22 + rand() * 18;
      const d = 22 + rand() * 18;
      const halfDiag = Math.max(w, d) * 0.5;
      const near = getNearestRoadInfo(x, z);
      // Guarantee clean sidewalk clearance so no building ever overlaps roads/shoulders
      if (near.dist < near.halfWidth + halfDiag + 11) continue;

      const distDowntown = Math.hypot(x, z + 560);
      const tallBonus = distDowntown < 280 ? 48 : 12;
      const h = 28 + tallBonus + rand() * 86;
      const y = getTerrainHeight(x, z);
      list.push({
        x,
        y,
        z,
        w,
        h,
        d,
        accent: rand() > 0.25,
        tone: tones[Math.floor(rand() * tones.length)],
        crownColor: crownColors[Math.floor(rand() * crownColors.length)],
      });
    }
  }
  return list;
})();

const CITY_INTERSECTIONS: Array<[number, number]> = [
  [-300, -840],
  [0, -840],
  [300, -840],
  [-300, -560],
  [0, -560],
  [300, -560],
  [-300, -280],
  [0, -280],
  [300, -280],
];

export const OpenWorld: React.FC<OpenWorldProps> = ({ weather, quality }) => {
  const waterRef = useRef<THREE.Mesh>(null);
  const segs = quality === 'low' ? 88 : 112;

  const bldMeshRef = useRef<THREE.InstancedMesh>(null);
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

  // 1. Vertex-colored continuous 2400m x 2400m terrain geometry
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

      if (x > 955) {
        c.set('#D4BF98').offsetHSL(0, 0, noise * 0.4);
      } else if (biome === 'city') {
        // Paved urban concrete / parkland tones instead of dreary black
        c.set('#475569').offsetHSL(0, 0, noise * 0.25);
      } else if (biome === 'forest') {
        c.set('#1F4D30').offsetHSL(0, 0, noise);
      } else if (biome === 'coast') {
        c.set('#3E7553').offsetHSL(0, 0, noise);
      } else if (biome === 'desert') {
        c.set('#B3653C').offsetHSL(0, 0, noise);
      } else {
        if (y > 30) {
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

  // 2. Smooth 360° Main Loop Highway with Sloped Concrete Shoulders (0.065m height avoids avenue z-fighting)
  const mainRoadGeometry = useMemo(() => {
    const steps = 600;
    const halfW = MAIN_ROAD_WIDTH * 0.5;
    const shoulderW = halfW + 4.8;
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    const up = new THREE.Vector3(0, 1, 0);

    for (let i = 0; i <= steps; i++) {
      const t = (i % steps) / steps;
      const p = MAIN_ROAD_CURVE.getPointAt(t);
      const tan = MAIN_ROAD_CURVE.getTangentAt(t).normalize();
      const right = new THREE.Vector3().crossVectors(tan, up).normalize();

      const ol = p.clone().addScaledVector(right, -shoulderW);
      const il = p.clone().addScaledVector(right, -halfW);
      const ir = p.clone().addScaledVector(right, halfW);
      const or = p.clone().addScaledVector(right, shoulderW);

      positions.push(ol.x, ol.y - 0.55, ol.z);
      positions.push(il.x, il.y + 0.065, il.z);
      positions.push(ir.x, ir.y + 0.065, ir.z);
      positions.push(or.x, or.y - 0.55, or.z);

      const v = (i / steps) * 320;
      uvs.push(0, v);
      uvs.push(0.08, v);
      uvs.push(0.92, v);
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

  // 3. Interconnected City Boulevards & Central Expressway
  const avenueGeometries = useMemo(
    () => CITY_AVENUES.map((av) => ({ id: av.id, geo: buildAvenueGeometry(av) })),
    []
  );

  const roadTexture = useMemo(
    () => createRoadTexture(weather === 'night' || weather === 'rain'),
    [weather]
  );
  const crosswalkTexture = useMemo(() => createCrosswalkTexture(), []);
  const facadeTextures = useMemo(
    () => createBuildingFacadeTexture(weather === 'night' || weather === 'sunset'),
    [weather]
  );

  // 4. World Props Data with strict road clearances & properly pitched guardrails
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

    for (let i = 0; i < 180; i++) {
      const x = 340 + rand() * 640;
      const z = -660 + rand() * 720;
      const near = getNearestRoadInfo(x, z);
      if (near.dist < near.halfWidth + 14) continue;
      if (x > 945) continue;
      const y = getTerrainHeight(x, z);
      pines.push({ x, y, z, scale: 1.0 + rand() * 1.1 });
    }

    for (let i = 0; i < 100; i++) {
      const isBayfront = i < 40;
      const x = isBayfront ? -480 + rand() * 960 : 520 + rand() * 440;
      const z = isBayfront ? -255 + rand() * 55 : 80 + rand() * 820;
      const near = getNearestRoadInfo(x, z);
      if (near.dist < near.halfWidth + 12) continue;
      if (x > 955) continue;
      const y = getTerrainHeight(x, z);
      palms.push({ x, y, z, scale: 0.9 + rand() * 0.65 });
    }

    for (let i = 0; i < 140; i++) {
      const isDesert = i < 75;
      const x = isDesert ? -880 + rand() * 1260 : -1120 + rand() * 640;
      const z = isDesert ? 340 + rand() * 740 : -720 + rand() * 1160;
      const sx = isDesert ? 8 + rand() * 18 : 7 + rand() * 16;
      const sy = isDesert ? 6 + rand() * 24 : 9 + rand() * 28;
      const sz = isDesert ? 8 + rand() * 18 : 7 + rand() * 16;
      const near = getNearestRoadInfo(x, z);
      if (near.dist < near.halfWidth + Math.max(sx, sz) + 14) continue;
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

    // Properly pitched & centered guardrails along outer mountain & coastal edges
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

    return { pines, palms, rocks, guardrails, streetLamps };
  }, []);

  const accentBuildings = useMemo(() => CITY_BUILDINGS_DATA.filter((b) => b.accent), []);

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

        // Street-level commercial podium base
        dummy.position.set(b.x, b.y + 3.2, b.z);
        dummy.scale.set(b.w + 2.4, 6.4, b.d + 2.4);
        dummy.updateMatrix();
        bldBaseMeshRef.current!.setMatrixAt(i, dummy.matrix);
        bldBaseMeshRef.current!.setColorAt(i, color.set('#334155'));
      });
      bldMeshRef.current.instanceMatrix.needsUpdate = true;
      if (bldMeshRef.current.instanceColor) bldMeshRef.current.instanceColor.needsUpdate = true;
      bldBaseMeshRef.current.instanceMatrix.needsUpdate = true;
      if (bldBaseMeshRef.current.instanceColor) bldBaseMeshRef.current.instanceColor.needsUpdate = true;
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
  }, [accentBuildings, worldObjects]);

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

      {/* Main 360° Highway Loop */}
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

      {/* Interconnected City Grid Avenues & Central Expressway */}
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

      {/* Clean Crosswalk Intersection Pads (avoids z-fighting at 4-way city junctions) */}
      {CITY_INTERSECTIONS.map(([ix, iz], idx) => (
        <mesh
          key={`int-${idx}`}
          position={[ix, 1.675, iz]}
          rotation={[-Math.PI / 2, 0, 0]}
          receiveShadow
        >
          <planeGeometry args={[18.5, 18.5]} />
          <meshStandardMaterial
            map={crosswalkTexture}
            roughness={isWet ? 0.24 : 0.72}
            metalness={isWet ? 0.3 : 0.06}
          />
        </mesh>
      ))}

      {/* Central Observatory Roundabout Hub */}
      <RigidBody type="fixed" colliders="cuboid" friction={1.1}>
        <mesh position={[0, getExpresswayY(0) + 0.04, 0]} receiveShadow>
          <cylinderGeometry args={[46, 46, 0.3, 40]} />
          <meshStandardMaterial color="#2A2F3A" roughness={0.68} />
        </mesh>
        <mesh position={[0, getExpresswayY(0) + 14, 0]} castShadow>
          <cylinderGeometry args={[2.0, 4.8, 28, 6]} />
          <meshStandardMaterial
            color="#1E293B"
            emissive="#168BFF"
            emissiveIntensity={isNight ? 1.5 : 0.55}
            metalness={0.7}
            roughness={0.25}
          />
        </mesh>
      </RigidBody>

      {/* Ocean Plane on East / South-East Coast */}
      <mesh ref={waterRef} position={[1480, -0.45, 180]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1100, 2800]} />
        <meshStandardMaterial
          color={isNight ? '#061D36' : '#0B5A9E'}
          roughness={0.14}
          metalness={0.65}
        />
      </mesh>

      {/* Static Colliders (Boundary Walls, Buildings, Roadside Trees/Rocks, Pitched Guardrails) */}
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[1240, 140, 8]} position={[0, 70, -1180]} />
        <CuboidCollider args={[1240, 140, 8]} position={[0, 70, 1180]} />
        <CuboidCollider args={[8, 140, 1240]} position={[-1180, 70, 0]} />
        <CuboidCollider args={[8, 140, 1240]} position={[1040, 70, 0]} />

        {CITY_BUILDINGS_DATA.map((b, i) => (
          <CuboidCollider
            key={`bc-${i}`}
            args={[b.w * 0.5 + 1.2, b.h * 0.5, b.d * 0.5 + 1.2]}
            position={[b.x, b.y + b.h * 0.5, b.z]}
          />
        ))}
        {worldObjects.pines
          .filter((t) => getNearestRoadInfo(t.x, t.z).dist < 95)
          .map((t, i) => (
            <CylinderCollider
              key={`tc-${i}`}
              args={[2.2 * t.scale, 0.55 * t.scale]}
              position={[t.x, t.y + 2.2 * t.scale, t.z]}
            />
          ))}
        {worldObjects.palms
          .filter((p) => getNearestRoadInfo(p.x, p.z).dist < 95)
          .map((p, i) => (
            <CylinderCollider
              key={`pc-${i}`}
              args={[2.8 * p.scale, 0.45 * p.scale]}
              position={[p.x, p.y + 2.8 * p.scale, p.z]}
            />
          ))}
        {worldObjects.rocks
          .filter((r) => getNearestRoadInfo(r.x, r.z).dist < 110)
          .map((r, i) => (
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

      {/* ASTRIXOR Metropolis Start/Finish Grand Gantry */}
      <group position={[0, 1.6, -840]} rotation={[0, Math.PI / 2, 0]}>
        <RigidBody type="fixed" colliders="cuboid">
          <mesh position={[-11.0, 4.5, 0]}>
            <boxGeometry args={[1.3, 9.5, 1.5]} />
            <meshStandardMaterial color="#1E293B" metalness={0.6} roughness={0.3} />
          </mesh>
          <mesh position={[11.0, 4.5, 0]}>
            <boxGeometry args={[1.3, 9.5, 1.5]} />
            <meshStandardMaterial color="#1E293B" metalness={0.6} roughness={0.3} />
          </mesh>
        </RigidBody>
        <mesh position={[0, 9.0, 0]}>
          <boxGeometry args={[23.5, 1.7, 1.7]} />
          <meshStandardMaterial
            color="#0F172A"
            emissive="#168BFF"
            emissiveIntensity={isNight ? 1.5 : 0.75}
            metalness={0.7}
            roughness={0.25}
          />
        </mesh>
        <mesh position={[0, 8.0, 0]}>
          <boxGeometry args={[21, 0.28, 1.8]} />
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

      {/* Commercial Podium Bases */}
      <instancedMesh
        ref={bldBaseMeshRef}
        args={[undefined, undefined, CITY_BUILDINGS_DATA.length]}
        frustumCulled={false}
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial roughness={0.55} metalness={0.25} />
      </instancedMesh>

      {/* Colorful Rooftop Architectural Crowns */}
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

      {/* Instanced Forest Pines */}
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

      {/* Instanced Palms */}
      <instancedMesh ref={palmTrunkRef} args={[undefined, undefined, worldObjects.palms.length]} frustumCulled={false}>
        <cylinderGeometry args={[0.2, 0.36, 6.4, 6]} />
        <meshStandardMaterial color="#735538" roughness={0.92} />
      </instancedMesh>
      <instancedMesh ref={palmCrownRef} args={[undefined, undefined, worldObjects.palms.length]} frustumCulled={false}>
        <coneGeometry args={[2.4, 2.2, 6]} />
        <meshStandardMaterial color="#277844" roughness={0.85} />
      </instancedMesh>

      {/* Instanced Desert Mesas & Mountain Rocks */}
      <instancedMesh ref={rockMeshRef} args={[undefined, undefined, worldObjects.rocks.length]} frustumCulled={false}>
        <dodecahedronGeometry args={[1, 0]} />
        <meshStandardMaterial roughness={0.94} flatShading />
      </instancedMesh>

      {/* Instanced Pitched Guardrails */}
      <instancedMesh ref={railMeshRef} args={[undefined, undefined, worldObjects.guardrails.length]} frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#94A3B8" metalness={0.65} roughness={0.32} />
      </instancedMesh>

      {/* Instanced Street Lamps */}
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
