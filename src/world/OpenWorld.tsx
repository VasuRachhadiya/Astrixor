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

function createRoadTexture(isNightOrRain: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = isNightOrRain ? '#1D2432' : '#242B3A';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 4500; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 24 + Math.floor(Math.random() * 24);
    ctx.fillStyle = `rgb(${v},${v + 4},${v + 10})`;
    ctx.fillRect(x, y, 2, 2);
  }

  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(18, 0, 8, 512);
  ctx.fillRect(486, 0, 8, 512);

  ctx.fillStyle = '#168BFF';
  ctx.fillRect(4, 0, 10, 512);
  ctx.fillRect(498, 0, 10, 512);

  ctx.fillStyle = '#F2F6FF';
  for (let y = 16; y < 512; y += 64) {
    ctx.fillRect(252, y, 8, 34);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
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
      positions.push(x - shoulderW, y - 0.65, coord);
      positions.push(x - halfW, y + 0.06, coord);
      positions.push(x + halfW, y + 0.06, coord);
      positions.push(x + shoulderW, y - 0.65, coord);
    } else {
      const z = av.fixedCoord;
      positions.push(coord, y - 0.65, z + shoulderW);
      positions.push(coord, y + 0.06, z + halfW);
      positions.push(coord, y + 0.06, z - halfW);
      positions.push(coord, y - 0.65, z - shoulderW);
    }

    const v = t * (len / 14);
    uvs.push(0, v);
    uvs.push(0.02, v);
    uvs.push(0.98, v);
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
}

export const CITY_BUILDINGS_DATA: CityBuildingData[] = (() => {
  const list: CityBuildingData[] = [];
  let seed = 8821;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const tones = ['#0E1624', '#131D2F', '#182438', '#0C1320', '#1B283E'];

  for (let gx = -540; gx <= 540; gx += 62) {
    for (let gz = -1030; gz <= -230; gz += 62) {
      const x = gx + (rand() - 0.5) * 14;
      const z = gz + (rand() - 0.5) * 14;
      const near = getNearestRoadInfo(x, z);
      if (near.dist < near.halfWidth + 22) continue;
      const w = 22 + rand() * 20;
      const d = 22 + rand() * 20;
      const distDowntown = Math.hypot(x, z + 560);
      const tallBonus = distDowntown < 280 ? 45 : 10;
      const h = 28 + tallBonus + rand() * 88;
      const y = getTerrainHeight(x, z);
      list.push({
        x,
        y,
        z,
        w,
        h,
        d,
        accent: rand() > 0.3,
        tone: tones[Math.floor(rand() * tones.length)],
      });
    }
  }
  return list;
})();

export const OpenWorld: React.FC<OpenWorldProps> = ({ weather, quality }) => {
  const waterRef = useRef<THREE.Mesh>(null);
  const segs = quality === 'low' ? 88 : 112;

  // InstancedMesh refs for blazingly fast single-draw-call rendering
  const bldMeshRef = useRef<THREE.InstancedMesh>(null);
  const bldCrownMeshRef = useRef<THREE.InstancedMesh>(null);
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
        c.set('#161E2C').offsetHSL(0, 0, noise * 0.3);
      } else if (biome === 'forest') {
        c.set('#1D442B').offsetHSL(0, 0, noise);
      } else if (biome === 'coast') {
        c.set('#3A6B4C').offsetHSL(0, 0, noise);
      } else if (biome === 'desert') {
        c.set('#A45D37').offsetHSL(0, 0, noise);
      } else {
        if (y > 30) {
          c.set('#626C7E').offsetHSL(0, 0, noise);
        } else {
          c.set('#3B4554').offsetHSL(0, 0, noise);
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

  // 2. Smooth 360° Main Loop Highway with Sloped Shoulders
  const mainRoadGeometry = useMemo(() => {
    const steps = 480;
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

      positions.push(ol.x, ol.y - 0.65, ol.z);
      positions.push(il.x, il.y + 0.06, il.z);
      positions.push(ir.x, ir.y + 0.06, ir.z);
      positions.push(or.x, or.y - 0.65, or.z);

      const v = (i / steps) * 320;
      uvs.push(0, v);
      uvs.push(0.02, v);
      uvs.push(0.98, v);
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

  // 4. World Props Data
  const worldObjects = useMemo(() => {
    const pines: Array<{ x: number; y: number; z: number; scale: number }> = [];
    const palms: Array<{ x: number; y: number; z: number; scale: number }> = [];
    const rocks: Array<{ x: number; y: number; z: number; sx: number; sy: number; sz: number; color: string }> = [];
    const guardrails: Array<{ x: number; y: number; z: number; yaw: number; length: number }> = [];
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

    for (let i = 0; i < 90; i++) {
      const isBayfront = i < 35;
      const x = isBayfront ? -480 + rand() * 960 : 520 + rand() * 440;
      const z = isBayfront ? -255 + rand() * 60 : 80 + rand() * 820;
      const near = getNearestRoadInfo(x, z);
      if (near.dist < near.halfWidth + 10) continue;
      if (x > 955) continue;
      const y = getTerrainHeight(x, z);
      palms.push({ x, y, z, scale: 0.9 + rand() * 0.65 });
    }

    for (let i = 0; i < 140; i++) {
      const isDesert = i < 75;
      const x = isDesert ? -880 + rand() * 1260 : -1120 + rand() * 640;
      const z = isDesert ? 340 + rand() * 740 : -720 + rand() * 1160;
      const sx = isDesert ? 8 + rand() * 20 : 7 + rand() * 18;
      const sy = isDesert ? 6 + rand() * 26 : 9 + rand() * 32;
      const sz = isDesert ? 8 + rand() * 20 : 7 + rand() * 18;
      const near = getNearestRoadInfo(x, z);
      if (near.dist < near.halfWidth + Math.max(sx, sz) + 12) continue;
      const y = getTerrainHeight(x, z);
      rocks.push({
        x,
        y,
        z,
        sx,
        sy,
        sz,
        color: isDesert ? '#B45D34' : '#4E5869',
      });
    }

    for (let i = 0; i < ROAD_SAMPLES.length; i++) {
      const s = ROAD_SAMPLES[i];
      if (s.biome === 'mountain' || s.biome === 'coast') {
        const next = ROAD_SAMPLES[(i + 1) % ROAD_SAMPLES.length];
        const segLen = s.position.distanceTo(next.position);
        const side = s.biome === 'coast' ? 1 : -1;
        const railPos = s.position
          .clone()
          .addScaledVector(s.right, side * (MAIN_ROAD_WIDTH * 0.5 + 1.55));
        guardrails.push({
          x: railPos.x,
          y: railPos.y + 0.55,
          z: railPos.z,
          yaw: s.yaw,
          length: segLen + 0.5,
        });
      }
      if ((s.biome === 'city' || s.biome === 'coast') && i % 4 === 0) {
        const lampPos = s.position
          .clone()
          .addScaledVector(s.right, -(MAIN_ROAD_WIDTH * 0.5 + 1.8));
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

  // Populate all InstancedMesh matrices once on mount
  useEffect(() => {
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    if (bldMeshRef.current) {
      CITY_BUILDINGS_DATA.forEach((b, i) => {
        dummy.position.set(b.x, b.y + b.h * 0.5, b.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(b.w, b.h, b.d);
        dummy.updateMatrix();
        bldMeshRef.current!.setMatrixAt(i, dummy.matrix);
        bldMeshRef.current!.setColorAt(i, color.set(b.tone));
      });
      bldMeshRef.current.instanceMatrix.needsUpdate = true;
      if (bldMeshRef.current.instanceColor) bldMeshRef.current.instanceColor.needsUpdate = true;
    }

    if (bldCrownMeshRef.current) {
      accentBuildings.forEach((b, i) => {
        dummy.position.set(b.x, b.y + b.h - 0.8, b.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(b.w + 0.35, 0.75, b.d + 0.35);
        dummy.updateMatrix();
        bldCrownMeshRef.current!.setMatrixAt(i, dummy.matrix);
      });
      bldCrownMeshRef.current.instanceMatrix.needsUpdate = true;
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
        dummy.rotation.set(0, g.yaw, 0);
        dummy.scale.set(0.3, 0.95, g.length);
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

      {/* Central Observatory Roundabout Hub */}
      <RigidBody type="fixed" colliders="cuboid" friction={1.1}>
        <mesh position={[0, getExpresswayY(0) + 0.04, 0]} receiveShadow>
          <cylinderGeometry args={[46, 46, 0.3, 40]} />
          <meshStandardMaterial color="#1B2331" roughness={0.65} />
        </mesh>
        <mesh position={[0, getExpresswayY(0) + 14, 0]} castShadow>
          <cylinderGeometry args={[2.0, 4.8, 28, 6]} />
          <meshStandardMaterial
            color="#101827"
            emissive="#168BFF"
            emissiveIntensity={isNight ? 1.5 : 0.5}
            metalness={0.7}
            roughness={0.25}
          />
        </mesh>
      </RigidBody>

      {/* Ocean Plane on East / South-East Coast */}
      <mesh ref={waterRef} position={[1480, -0.45, 180]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1100, 2800]} />
        <meshStandardMaterial
          color={isNight ? '#061D36' : '#0B4F8A'}
          roughness={0.14}
          metalness={0.65}
        />
      </mesh>

      {/* Static Colliders (Boundary Walls, Buildings, Trees, Rocks, Guardrails) */}
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[1240, 140, 8]} position={[0, 70, -1180]} />
        <CuboidCollider args={[1240, 140, 8]} position={[0, 70, 1180]} />
        <CuboidCollider args={[8, 140, 1240]} position={[-1180, 70, 0]} />
        <CuboidCollider args={[8, 140, 1240]} position={[1040, 70, 0]} />

        {CITY_BUILDINGS_DATA.map((b, i) => (
          <CuboidCollider
            key={`bc-${i}`}
            args={[b.w * 0.5, b.h * 0.5, b.d * 0.5]}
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
            rotation={[0, g.yaw, 0]}
          />
        ))}
      </RigidBody>

      {/* ASTRIXOR Metropolis Start/Finish Grand Gantry */}
      <group position={[0, 1.5, -840]} rotation={[0, Math.PI / 2, 0]}>
        <RigidBody type="fixed" colliders="cuboid">
          <mesh position={[-10.5, 4.5, 0]}>
            <boxGeometry args={[1.3, 9.5, 1.5]} />
            <meshStandardMaterial color="#101827" metalness={0.6} roughness={0.3} />
          </mesh>
          <mesh position={[10.5, 4.5, 0]}>
            <boxGeometry args={[1.3, 9.5, 1.5]} />
            <meshStandardMaterial color="#101827" metalness={0.6} roughness={0.3} />
          </mesh>
        </RigidBody>
        <mesh position={[0, 9.0, 0]}>
          <boxGeometry args={[22.5, 1.7, 1.7]} />
          <meshStandardMaterial
            color="#0B111C"
            emissive="#168BFF"
            emissiveIntensity={isNight ? 1.5 : 0.75}
            metalness={0.7}
            roughness={0.25}
          />
        </mesh>
        <mesh position={[0, 8.0, 0]}>
          <boxGeometry args={[20, 0.28, 1.8]} />
          <meshStandardMaterial color="#168BFF" emissive="#168BFF" emissiveIntensity={1.6} />
        </mesh>
      </group>

      {/* Instanced Metropolis Skyscrapers */}
      <instancedMesh
        ref={bldMeshRef}
        args={[undefined, undefined, CITY_BUILDINGS_DATA.length]}
        frustumCulled={false}
        receiveShadow
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial
          metalness={0.58}
          roughness={0.34}
          emissive={isNight ? '#0B2D56' : '#060C16'}
          emissiveIntensity={isNight ? 0.85 : 0.14}
        />
      </instancedMesh>

      <instancedMesh
        ref={bldCrownMeshRef}
        args={[undefined, undefined, accentBuildings.length]}
        frustumCulled={false}
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial
          color="#168BFF"
          emissive="#168BFF"
          emissiveIntensity={isNight ? 1.9 : 0.65}
        />
      </instancedMesh>

      {/* Instanced Forest Pines */}
      <instancedMesh ref={pineTrunkRef} args={[undefined, undefined, worldObjects.pines.length]} frustumCulled={false}>
        <cylinderGeometry args={[0.32, 0.5, 3.2, 6]} />
        <meshStandardMaterial color="#4B3621" roughness={0.95} />
      </instancedMesh>
      <instancedMesh ref={pineCone1Ref} args={[undefined, undefined, worldObjects.pines.length]} frustumCulled={false}>
        <coneGeometry args={[2.5, 5.0, 7]} />
        <meshStandardMaterial color="#18472B" roughness={0.88} />
      </instancedMesh>
      <instancedMesh ref={pineCone2Ref} args={[undefined, undefined, worldObjects.pines.length]} frustumCulled={false}>
        <coneGeometry args={[1.7, 3.9, 7]} />
        <meshStandardMaterial color="#1F5936" roughness={0.88} />
      </instancedMesh>

      {/* Instanced Palms */}
      <instancedMesh ref={palmTrunkRef} args={[undefined, undefined, worldObjects.palms.length]} frustumCulled={false}>
        <cylinderGeometry args={[0.2, 0.36, 6.4, 6]} />
        <meshStandardMaterial color="#6B4F35" roughness={0.92} />
      </instancedMesh>
      <instancedMesh ref={palmCrownRef} args={[undefined, undefined, worldObjects.palms.length]} frustumCulled={false}>
        <coneGeometry args={[2.4, 2.2, 6]} />
        <meshStandardMaterial color="#236B3D" roughness={0.85} />
      </instancedMesh>

      {/* Instanced Desert Mesas & Mountain Rocks */}
      <instancedMesh ref={rockMeshRef} args={[undefined, undefined, worldObjects.rocks.length]} frustumCulled={false}>
        <dodecahedronGeometry args={[1, 0]} />
        <meshStandardMaterial roughness={0.94} flatShading />
      </instancedMesh>

      {/* Instanced Guardrails */}
      <instancedMesh ref={railMeshRef} args={[undefined, undefined, worldObjects.guardrails.length]} frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#64748B" metalness={0.6} roughness={0.35} />
      </instancedMesh>

      {/* Instanced Street Lamps */}
      <instancedMesh ref={lampPoleRef} args={[undefined, undefined, worldObjects.streetLamps.length]} frustumCulled={false}>
        <cylinderGeometry args={[0.11, 0.15, 6.8, 6]} />
        <meshStandardMaterial color="#252C38" metalness={0.7} roughness={0.3} />
      </instancedMesh>
      <instancedMesh ref={lampHeadRef} args={[undefined, undefined, worldObjects.streetLamps.length]} frustumCulled={false}>
        <boxGeometry args={[1.6, 0.18, 0.36]} />
        <meshStandardMaterial
          color="#E2E8F0"
          emissive="#168BFF"
          emissiveIntensity={isNight ? 2.2 : 0.3}
        />
      </instancedMesh>
    </group>
  );
};
