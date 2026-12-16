import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { CuboidCollider, RapierRigidBody, RigidBody } from '@react-three/rapier';
import {
  MAIN_ROAD_CURVE,
  ROAD_SAMPLES,
  ROAD_SAMPLE_COUNT,
  getExpresswayY,
} from './worldMath';
import { useGameStore } from '../store/gameStore';
import { CarModel, CarDriveVisuals } from '../vehicles/CarModel';
import { CARS } from '../data/cars';
import { soundEngine } from '../audio/soundEngine';
import { multiplayerClient } from '../multiplayer/multiplayerClient';

interface RaceAndTrafficManagerProps {
  playerPosRef: React.MutableRefObject<THREE.Vector3>;
  onControlsLockedChange: (locked: boolean) => void;
}

interface TrafficAgent {
  id: string;
  curve: THREE.CatmullRomCurve3;
  curveLen: number;
  t: number; // [0..1] along curve
  speedMs: number; // signed m/s (+ forward, - reverse)
  laneOffset: number;
  bodyColor: string;
  accentColor: string;
  carSpecIndex: number;
  visuals: CarDriveVisuals;
}

interface RacerAgent {
  id: string;
  t: number;
  startT: number;
  progress: number;
  speedMs: number;
  targetSpeedMs: number;
  laneOffset: number;
  bodyColor: string;
  accentColor: string;
  carSpecIndex: number;
  visuals: CarDriveVisuals;
}

const TRAFFIC_COLORS = [
  '#F8FAFC', // Pearl White
  '#1E293B', // Graphite Dark
  '#DC2626', // Crimson Sedan
  '#0284C7', // Cerulean Blue
  '#D97706', // Amber Taxi/Coupe
  '#334155', // Slate Metallic
  '#059669', // Emerald Coupe
  '#94A3B8', // Silver Arrow
];

function buildCityCornerLoop(corners: Array<[number, number]>, y = 1.62): THREE.CatmullRomCurve3 {
  const pts: THREE.Vector3[] = [];
  const lead = 16;
  for (let i = 0; i < corners.length; i++) {
    const [cx, cz] = corners[i];
    const [px, pz] = corners[(i - 1 + corners.length) % corners.length];
    const [nx, nz] = corners[(i + 1) % corners.length];
    const inDx = cx - px;
    const inDz = cz - pz;
    const inLen = Math.hypot(inDx, inDz) || 1;
    const outDx = nx - cx;
    const outDz = nz - cz;
    const outLen = Math.hypot(outDx, outDz) || 1;

    pts.push(new THREE.Vector3(cx - (inDx / inLen) * lead, y, cz - (inDz / inLen) * lead));
    pts.push(new THREE.Vector3(cx + (outDx / outLen) * lead, y, cz + (outDz / outLen) * lead));
  }
  return new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.25);
}

const CITY_TRAFFIC_CURVES: THREE.CatmullRomCurve3[] = [
  // Loop 0: Inner Financial & Central Hub (-320..+320 x -1120..-520)
  buildCityCornerLoop([
    [-320, -1120],
    [320, -1120],
    [320, -520],
    [-320, -520],
  ]),
  // Loop 1: Grand 5x4 Downtown Outer Perimeter (-640..+640 x -1120..-220)
  buildCityCornerLoop([
    [-640, -1120],
    [640, -1120],
    [640, -220],
    [-640, -220],
  ]),
  // Loop 2: Midtown North & Bayfront Loop (-640..+640 x -820..-220)
  buildCityCornerLoop([
    [-640, -820],
    [640, -820],
    [640, -220],
    [-640, -220],
  ]),
  // Loop 3: East Tech & Harbor Loop (0..+640 x -820..-520)
  buildCityCornerLoop([
    [0, -820],
    [640, -820],
    [640, -520],
    [0, -520],
  ]),
  // Loop 4: South Observatory & Desert Connector (along x=0 & Bayfront/South Highway)
  new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(0, getExpresswayY(-220), -220),
      new THREE.Vector3(0, getExpresswayY(260), 260),
      new THREE.Vector3(0, getExpresswayY(820), 820),
      new THREE.Vector3(0, getExpresswayY(1340), 1340),
      new THREE.Vector3(480, 6.2, 1300),
      new THREE.Vector3(640, 1.6, -220),
      new THREE.Vector3(320, 1.6, -220),
    ],
    true,
    'catmullrom',
    0.2
  ),
];

const TrafficCarMesh: React.FC<{ bodyColor: string; accentColor: string; headlightsOn: boolean }> =
  React.memo(({ bodyColor, accentColor, headlightsOn }) => (
    <group>
      {/* Low-draw-call aerodynamic chassis */}
      <mesh position={[0, 0.56, 0]}>
        <boxGeometry args={[1.82, 0.54, 4.15]} />
        <meshStandardMaterial color={bodyColor} metalness={0.55} roughness={0.32} />
      </mesh>
      {/* Sleek tinted cabin */}
      <mesh position={[0, 0.98, -0.18]}>
        <boxGeometry args={[1.48, 0.42, 2.05]} />
        <meshStandardMaterial color="#0F172A" metalness={0.7} roughness={0.18} />
      </mesh>
      {/* Axle/wheel silhouettes */}
      <mesh position={[0, 0.34, 1.32]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.34, 0.34, 1.94, 12]} />
        <meshStandardMaterial color="#111827" roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.34, -1.32]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.34, 0.34, 1.94, 12]} />
        <meshStandardMaterial color="#111827" roughness={0.85} />
      </mesh>
      {/* Tail/head accent bar */}
      <mesh position={[0, 0.62, -2.09]}>
        <boxGeometry args={[1.5, 0.1, 0.04]} />
        <meshStandardMaterial color="#EF4444" emissive="#EF4444" emissiveIntensity={1.4} />
      </mesh>
      {headlightsOn && (
        <mesh position={[0, 0.56, 2.09]}>
          <boxGeometry args={[1.45, 0.1, 0.04]} />
          <meshStandardMaterial color={accentColor} emissive="#E0F2FE" emissiveIntensity={1.8} />
        </mesh>
      )}
    </group>
  ));

const RACER_COLORS = [
  { body: '#DC2626', accent: '#FBBF24' },
  { body: '#E8EEF9', accent: '#168BFF' },
  { body: '#10B981', accent: '#F2F6FF' },
  { body: '#F59E0B', accent: '#111827' },
];

export const RaceAndTrafficManager: React.FC<RaceAndTrafficManagerProps> = ({
  playerPosRef,
  onControlsLockedChange,
}) => {
  const activeEvent = useGameStore((s) => s.activeEvent);
  const paused = useGameStore((s) => s.paused);
  const settings = useGameStore((s) => s.settings);
  const resetCounter = useGameStore((s) => s.resetCounter);

  const trafficRefs = useRef<Array<RapierRigidBody | null>>([]);
  const racerRefs = useRef<Array<RapierRigidBody | null>>([]);

  const curveLen = useMemo(() => MAIN_ROAD_CURVE.getLength(), []);

  // Create AI Traffic agents: 6 on outer 9.8km highway + 12 cruising Downtown 5x4 avenues
  const trafficAgents = useMemo<TrafficAgent[]>(() => {
    const list: TrafficAgent[] = [];
    const loopCount = 6;
    for (let i = 0; i < loopCount; i++) {
      const dir = i % 2 === 0 ? 1 : -1;
      const lane = i % 2 === 0 ? 4.2 : 8.2;
      list.push({
        id: `traffic-loop-${i}`,
        curve: MAIN_ROAD_CURVE,
        curveLen,
        t: ((i / loopCount) + 0.04) % 1,
        speedMs: (24 + (i % 3) * 4) * dir,
        laneOffset: lane,
        bodyColor: TRAFFIC_COLORS[i % TRAFFIC_COLORS.length],
        accentColor: '#94A3B8',
        carSpecIndex: (i + 1) % CARS.length,
        visuals: { steerAngle: 0, wheelSpin: 0, isBraking: false, nitroActive: false },
      });
    }

    const cityCount = 12;
    for (let i = 0; i < cityCount; i++) {
      const curve = CITY_TRAFFIC_CURVES[i % CITY_TRAFFIC_CURVES.length];
      const dir = i % 2 === 0 ? 1 : -1;
      const lane = i % 3 === 0 ? 8.0 : 4.2;
      list.push({
        id: `traffic-city-${i}`,
        curve,
        curveLen: curve.getLength(),
        t: ((i / cityCount) + (i % 5) * 0.07) % 1,
        speedMs: (14 + (i % 4) * 3.2) * dir,
        laneOffset: lane,
        bodyColor: TRAFFIC_COLORS[(i + 3) % TRAFFIC_COLORS.length],
        accentColor: i % 5 === 0 ? '#168BFF' : '#CBD5E1',
        carSpecIndex: i % CARS.length,
        visuals: { steerAngle: 0, wheelSpin: 0, isBraking: false, nitroActive: false },
      });
    }
    return list;
  }, [curveLen]);

  // Create AI Opponents for current event
  const racerAgents = useMemo<RacerAgent[]>(() => {
    if (!activeEvent || activeEvent.opponents <= 0) return [];
    const startT = activeEvent.startIndex / ROAD_SAMPLE_COUNT;
    return Array.from({ length: activeEvent.opponents }, (_, i) => {
      const pair = RACER_COLORS[i % RACER_COLORS.length];
      const gridBack = Math.floor((i + 1) / 2) * 0.0045;
      const lane = i % 2 === 0 ? 3.5 : -3.5;
      const t = (startT - gridBack + 1) % 1;
      return {
        id: `racer-${i}`,
        t,
        startT: t,
        progress: -gridBack,
        speedMs: 0,
        targetSpeedMs: 44 + i * 3.5, // ~158 - 196 km/h
        laneOffset: lane,
        bodyColor: pair.body,
        accentColor: pair.accent,
        carSpecIndex: i % CARS.length,
        visuals: { steerAngle: 0, wheelSpin: 0, isBraking: false, nitroActive: false },
      };
    });
  }, [activeEvent]);

  const raceState = useRef({
    status: 'idle' as 'idle' | 'countdown' | 'racing' | 'finished',
    countdownEndMs: 0,
    lastBeep: 4,
    elapsedTime: 0,
    lap: 1,
    checkpointIdx: 0,
    aiPushTimer: 0,
  });

  // Reset race state whenever event or resetCounter changes
  useEffect(() => {
    const r = raceState.current;
    if (activeEvent) {
      r.status = 'countdown';
      r.countdownEndMs = performance.now() + 3400;
      r.lastBeep = 4;
      r.elapsedTime = 0;
      r.lap = 1;
      r.checkpointIdx = 0;
      onControlsLockedChange(true);

      // Reset AI racers to starting grid
      racerAgents.forEach((agent) => {
        agent.t = agent.startT;
        agent.progress = -0.004;
        agent.speedMs = 0;
      });
    } else {
      r.status = 'idle';
      onControlsLockedChange(false);
    }
  }, [activeEvent, resetCounter, racerAgents, onControlsLockedChange]);

  const upVec = useMemo(() => new THREE.Vector3(0, 1, 0), []);
  const tmpPt = useMemo(() => new THREE.Vector3(), []);
  const tmpTan = useMemo(() => new THREE.Vector3(), []);
  const tmpRight = useMemo(() => new THREE.Vector3(), []);
  const tmpQuat = useMemo(() => new THREE.Quaternion(), []);
  const tmpEuler = useMemo(() => new THREE.Euler(), []);

  const placeOnCurve = (
    rb: RapierRigidBody | null,
    curve: THREE.CatmullRomCurve3,
    t: number,
    laneOffset: number,
    reverseDir: boolean
  ) => {
    if (!rb) return { x: 0, z: 0, yaw: 0 };
    const safeT = ((t % 1) + 1) % 1;
    curve.getPointAt(safeT, tmpPt);
    curve.getTangentAt(safeT, tmpTan).normalize();
    if (reverseDir) tmpTan.negate();
    tmpRight.crossVectors(tmpTan, upVec).normalize();

    const x = tmpPt.x + tmpRight.x * laneOffset;
    const y = tmpPt.y + 0.16;
    const z = tmpPt.z + tmpRight.z * laneOffset;
    const yaw = Math.atan2(tmpTan.x, tmpTan.z);

    // Pitch along road slope
    const pitch = -Math.asin(Math.max(-0.5, Math.min(0.5, tmpTan.y)));
    tmpEuler.set(pitch, yaw, 0, 'YXZ');
    tmpQuat.setFromEuler(tmpEuler);

    rb.setNextKinematicTranslation({ x, y, z });
    rb.setNextKinematicRotation({ x: tmpQuat.x, y: tmpQuat.y, z: tmpQuat.z, w: tmpQuat.w });
    return { x, z, yaw };
  };

  useFrame((_, rawDt) => {
    if (paused) return;
    const dt = Math.min(rawDt, 0.05);
    const rs = raceState.current;
    const store = useGameStore.getState();

    const aiList: Array<{ id: string; x: number; z: number; yaw: number; isRacer: boolean; color: string }> = [];

    // 1. Update AI Traffic (Highway Loop + Dense City Avenues)
    if (settings.showTraffic) {
      trafficAgents.forEach((agent, idx) => {
        agent.t = (agent.t + (agent.speedMs * dt) / agent.curveLen + 1) % 1;
        agent.visuals.wheelSpin += (Math.abs(agent.speedMs) * dt) / 0.34;
        const pos = placeOnCurve(
          trafficRefs.current[idx] ?? null,
          agent.curve,
          agent.t,
          Math.abs(agent.laneOffset),
          agent.speedMs < 0
        );
        aiList.push({
          id: agent.id,
          x: pos.x,
          z: pos.z,
          yaw: pos.yaw,
          isRacer: false,
          color: '#64748B',
        });
      });
    }

    // 2. Race Director & Countdown
    if (activeEvent) {
      if (rs.status === 'countdown') {
        const remainingSec = (rs.countdownEndMs - performance.now()) / 1000;
        const ceilVal = Math.max(0, Math.ceil(remainingSec));
        if (ceilVal < rs.lastBeep && ceilVal >= 1) {
          rs.lastBeep = ceilVal;
          soundEngine.playBeep(false, settings.sfxVolume);
          store.setTelemetry({ countdownValue: ceilVal, raceStatus: 'countdown' });
        }
        // Position racers on grid while waiting
        racerAgents.forEach((agent, idx) => {
          const pos = placeOnCurve(racerRefs.current[idx] ?? null, MAIN_ROAD_CURVE, agent.t, agent.laneOffset, false);
          aiList.push({
            id: agent.id,
            x: pos.x,
            z: pos.z,
            yaw: pos.yaw,
            isRacer: true,
            color: agent.accentColor,
          });
        });

        rs.aiPushTimer += dt;
        if (rs.aiPushTimer >= 0.15) {
          rs.aiPushTimer = 0;
          store.setTelemetry({ aiPositions: aiList });
        }

        if (remainingSec <= 0) {
          rs.status = 'racing';
          onControlsLockedChange(false);
          soundEngine.playBeep(true, settings.sfxVolume);
          store.setTelemetry({ countdownValue: 0, raceStatus: 'racing' });
        }
      } else if (rs.status === 'racing') {
        rs.elapsedTime += dt;

        // Advance AI racing opponents
        racerAgents.forEach((agent, idx) => {
          // Subtle speed variation so races feel dynamic
          const wave = Math.sin(rs.elapsedTime * 0.7 + idx * 1.9) * 5.5;
          const desired = agent.targetSpeedMs + wave;
          agent.speedMs = THREE.MathUtils.lerp(agent.speedMs, desired, dt * 0.85);
          const dT = (agent.speedMs * dt) / curveLen;
          agent.t = (agent.t + dT) % 1;
          agent.progress += dT;
          agent.visuals.wheelSpin += (agent.speedMs * dt) / 0.35;

          const pos = placeOnCurve(racerRefs.current[idx] ?? null, MAIN_ROAD_CURVE, agent.t, agent.laneOffset, false);
          aiList.push({
            id: agent.id,
            x: pos.x,
            z: pos.z,
            yaw: pos.yaw,
            isRacer: true,
            color: agent.accentColor,
          });
        });

        // Check active checkpoint proximity
        const cpRoadIdx = activeEvent.checkpointIndices[rs.checkpointIdx];
        const cpSample = ROAD_SAMPLES[cpRoadIdx % ROAD_SAMPLE_COUNT];
        const pPos = playerPosRef.current;
        const distToCp = Math.hypot(pPos.x - cpSample.position.x, pPos.z - cpSample.position.z);

        if (distToCp < 18.5) {
          soundEngine.playBeep(true, settings.sfxVolume * 0.7);
          const nextCp = rs.checkpointIdx + 1;

          if (nextCp >= activeEvent.checkpointIndices.length) {
            if (rs.lap < activeEvent.laps) {
              rs.lap += 1;
              rs.checkpointIdx = 0;
            } else {
              // Event Finished!
              rs.status = 'finished';
              onControlsLockedChange(false);

              // Calculate rank against AI opponents
              const playerProgress = rs.lap;
              let rank = 1;
              racerAgents.forEach((a) => {
                if (a.progress >= playerProgress - 0.01) rank++;
              });

              const curTel = store.telemetry;
              const finalDrift = curTel.totalDriftScore + curTel.driftScoreCurrent;
              store.recordEventCompletion(activeEvent.id, {
                timeSec: rs.elapsedTime,
                driftScore: finalDrift,
                position: rank,
              });
              store.setTelemetry({
                raceStatus: 'finished',
                finishPosition: rank,
                finishTimeSec: rs.elapsedTime,
                finishDriftScore: finalDrift,
                playerRank: rank,
              });
            }
          } else {
            rs.checkpointIdx = nextCp;
          }
        }

        // Rank estimation during race (AI + live online peers)
        const playerFrac =
          (rs.lap - 1) + rs.checkpointIdx / Math.max(1, activeEvent.checkpointIndices.length);
        let rank = 1;
        racerAgents.forEach((a) => {
          if (a.progress > playerFrac) rank++;
        });
        const livePeers = store.multiplayer.enabled ? multiplayerClient.getInWorldPoses() : [];
        livePeers.forEach((p) => {
          if (p.mode === 'race' && p.progress > playerFrac) rank++;
        });

        rs.aiPushTimer += dt;
        if (rs.aiPushTimer >= 0.08) {
          rs.aiPushTimer = 0;
          store.setTelemetry({
            elapsedTimeSec: rs.elapsedTime,
            currentLap: rs.lap,
            currentCheckpoint: rs.checkpointIdx,
            playerRank: rank,
            totalRacers: activeEvent.opponents + 1 + livePeers.filter((p) => p.mode === 'race').length,
            aiPositions: aiList,
          });
        }
      }
    } else {
      // Free Roam AI list update
      rs.aiPushTimer += dt;
      if (rs.aiPushTimer >= 0.1) {
        rs.aiPushTimer = 0;
        store.setTelemetry({ aiPositions: aiList });
      }
    }
  });

  // Current checkpoint gate position for 3D marker
  const currentCpSample = useMemo(() => {
    if (!activeEvent) return null;
    const cpIdx = activeEvent.checkpointIndices[raceState.current.checkpointIdx] ?? activeEvent.startIndex;
    return ROAD_SAMPLES[cpIdx % ROAD_SAMPLE_COUNT];
  }, [activeEvent]);

  const cpGateIndex = useGameStore((s) => s.telemetry.currentCheckpoint);
  const activeGateSample = useMemo(() => {
    if (!activeEvent) return currentCpSample;
    const cpIdx = activeEvent.checkpointIndices[cpGateIndex] ?? activeEvent.startIndex;
    return ROAD_SAMPLES[cpIdx % ROAD_SAMPLE_COUNT];
  }, [activeEvent, cpGateIndex, currentCpSample]);

  return (
    <group>
      {/* AI Traffic RigidBodies */}
      {settings.showTraffic &&
        trafficAgents.map((agent, idx) => (
          <RigidBody
            key={agent.id}
            ref={(el) => {
              trafficRefs.current[idx] = el;
            }}
            type="kinematicPosition"
            colliders={false}
          >
            <CuboidCollider args={[0.92, 0.45, 2.1]} position={[0, 0.6, 0]} />
            <TrafficCarMesh
              bodyColor={agent.bodyColor}
              accentColor={agent.accentColor}
              headlightsOn={settings.weather === 'night' || settings.weather === 'rain'}
            />
          </RigidBody>
        ))}

      {/* AI Racing Opponents */}
      {racerAgents.map((agent, idx) => (
        <RigidBody
          key={agent.id}
          ref={(el) => {
            racerRefs.current[idx] = el;
          }}
          type="kinematicPosition"
          colliders={false}
        >
          <CuboidCollider args={[0.92, 0.45, 2.1]} position={[0, 0.6, 0]} />
          <CarModel
            spec={CARS[agent.carSpecIndex]}
            bodyColor={agent.bodyColor}
            accentColor={agent.accentColor}
            rimColor="#E2E8F0"
            headlightsOn={settings.weather === 'night' || settings.weather === 'rain'}
            simplified
            driveVisualsRef={{ current: agent.visuals }}
          />
        </RigidBody>
      ))}

      {/* Active Glowing 3D Checkpoint Gate */}
      {activeEvent && activeGateSample && (
        <group
          position={[
            activeGateSample.position.x,
            activeGateSample.position.y,
            activeGateSample.position.z,
          ]}
          rotation={[0, activeGateSample.yaw, 0]}
        >
          <mesh position={[-8.4, 4.2, 0]}>
            <cylinderGeometry args={[0.35, 0.45, 8.4, 10]} />
            <meshStandardMaterial
              color="#168BFF"
              emissive="#168BFF"
              emissiveIntensity={2.2}
            />
          </mesh>
          <mesh position={[8.4, 4.2, 0]}>
            <cylinderGeometry args={[0.35, 0.45, 8.4, 10]} />
            <meshStandardMaterial
              color="#168BFF"
              emissive="#168BFF"
              emissiveIntensity={2.2}
            />
          </mesh>
          <mesh position={[0, 8.2, 0]}>
            <boxGeometry args={[17.4, 0.65, 0.65]} />
            <meshStandardMaterial
              color="#F2F6FF"
              emissive="#168BFF"
              emissiveIntensity={2.5}
            />
          </mesh>
          {/* Ground glowing zone */}
          <mesh position={[0, 0.08, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[7.2, 8.6, 32]} />
            <meshBasicMaterial color="#168BFF" transparent opacity={0.55} side={THREE.DoubleSide} />
          </mesh>
        </group>
      )}
    </group>
  );
};
