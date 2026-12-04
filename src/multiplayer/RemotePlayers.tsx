import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { CuboidCollider, RapierRigidBody, RigidBody } from '@react-three/rapier';
import { useGameStore } from '../store/gameStore';
import { multiplayerClient } from './multiplayerClient';
import { CarModel, CarDriveVisuals } from '../vehicles/CarModel';
import { CARS } from '../data/cars';
import { RemotePlayerPose } from '../types/game';

interface RemotePlayersProps {
  playerPosRef: React.MutableRefObject<THREE.Vector3>;
  playerYawRef: React.MutableRefObject<number>;
}

const tmpQuat = new THREE.Quaternion();
const tmpEuler = new THREE.Euler(0, 0, 0, 'YXZ');

function shortestAngleLerp(current: number, target: number, alpha: number): number {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * alpha;
}

const RemotePlayerCar: React.FC<{ initialPose: RemotePlayerPose; headlightsOn: boolean }> = ({
  initialPose,
  headlightsOn,
}) => {
  const rbRef = useRef<RapierRigidBody | null>(null);
  const spec = useMemo(
    () => CARS.find((c) => c.id === initialPose.carId) ?? CARS[0],
    [initialPose.carId]
  );

  const smoothState = useRef({
    x: initialPose.x,
    y: Math.max(0.1, initialPose.y - 0.4),
    z: initialPose.z,
    yaw: initialPose.yaw,
  });

  const visualsRef = useRef<CarDriveVisuals>({
    steerAngle: initialPose.steerAngle,
    wheelSpin: 0,
    isBraking: initialPose.isBraking,
    nitroActive: initialPose.nitroActive,
  });

  const badgeSpeedRef = useRef<HTMLSpanElement | null>(null);
  const latestPoseRef = useRef<RemotePlayerPose>(initialPose);

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const live = multiplayerClient.getLivePoses().find((p) => p.id === initialPose.id);
    if (live) {
      latestPoseRef.current = live;
    }
    const target = latestPoseRef.current;

    const alpha = Math.min(1, dt * 13);
    const sm = smoothState.current;
    sm.x = THREE.MathUtils.lerp(sm.x, target.x, alpha);
    sm.y = THREE.MathUtils.lerp(sm.y, Math.max(0.1, target.y - 0.4), alpha);
    sm.z = THREE.MathUtils.lerp(sm.z, target.z, alpha);
    sm.yaw = shortestAngleLerp(sm.yaw, target.yaw, alpha);

    visualsRef.current.steerAngle = target.steerAngle;
    visualsRef.current.isBraking = target.isBraking;
    visualsRef.current.nitroActive = target.nitroActive;
    visualsRef.current.wheelSpin += ((target.speedKmh / 3.6) * dt) / 0.34;

    if (badgeSpeedRef.current) {
      badgeSpeedRef.current.textContent = `${Math.round(target.speedKmh)} KM/H`;
    }

    const rb = rbRef.current;
    if (rb) {
      tmpEuler.set(0, sm.yaw, 0, 'YXZ');
      tmpQuat.setFromEuler(tmpEuler);
      rb.setNextKinematicTranslation({ x: sm.x, y: sm.y, z: sm.z });
      rb.setNextKinematicRotation({ x: tmpQuat.x, y: tmpQuat.y, z: tmpQuat.z, w: tmpQuat.w });
    }
  });

  return (
    <RigidBody
      ref={rbRef}
      type="kinematicPosition"
      colliders={false}
      position={[initialPose.x, Math.max(0.1, initialPose.y - 0.4), initialPose.z]}
    >
      <CuboidCollider args={[0.92, 0.45, 2.1]} position={[0, 0.6, 0]} />
      <CarModel
        spec={spec}
        bodyColor={initialPose.bodyColor}
        accentColor={initialPose.accentColor}
        rimColor={initialPose.rimColor}
        headlightsOn={headlightsOn}
        driveVisualsRef={visualsRef}
      />
      <Html position={[0, 2.35, 0]} center distanceFactor={10}>
        <div
          style={{
            pointerEvents: 'none',
            userSelect: 'none',
            background: 'rgba(8, 11, 18, 0.86)',
            border: '1px solid rgba(22, 139, 255, 0.72)',
            borderRadius: 4,
            padding: '2px 6px',
            display: 'flex',
            alignItems: 'center',
            gap: 5,
            whiteSpace: 'nowrap',
            boxShadow: '0 2px 8px rgba(0,0,0,0.45)',
          }}
        >
          <span
            style={{
              width: 5,
              height: 5,
              borderRadius: '50%',
              background: '#22C55E',
              boxShadow: '0 0 5px #22C55E',
            }}
          />
          <span
            style={{
              fontFamily: 'Orbitron, sans-serif',
              fontSize: 8.5,
              fontWeight: 800,
              color: '#F2F6FF',
              letterSpacing: '0.07em',
            }}
          >
            {initialPose.name}
          </span>
          <span
            ref={badgeSpeedRef}
            style={{
              fontFamily: 'JetBrains Mono, monospace',
              fontSize: 8,
              fontWeight: 700,
              color: '#38BDF8',
            }}
          >
            {Math.round(initialPose.speedKmh)} KM/H
          </span>
        </div>
      </Html>
    </RigidBody>
  );
};

export const RemotePlayers: React.FC<RemotePlayersProps> = ({ playerPosRef, playerYawRef }) => {
  const mpEnabled = useGameStore((s) => s.multiplayer.enabled);
  const remotePlayers = useGameStore((s) => s.multiplayer.remotePlayers);
  const weather = useGameStore((s) => s.settings.weather);

  const sendAccumRef = useRef(0);

  // Ensure room connection persists if entered directly
  useEffect(() => {
    if (!mpEnabled) return;
    const st = useGameStore.getState();
    multiplayerClient.join(
      st.multiplayer.roomCode,
      st.multiplayer.mode,
      st.multiplayer.eventId,
      st.multiplayer.biomeId
    );
  }, [mpEnabled]);

  useFrame((_, rawDt) => {
    if (!mpEnabled) return;
    const dt = Math.min(rawDt, 0.05);
    sendAccumRef.current += dt;
    if (sendAccumRef.current < 0.05) return; // 20 Hz broadcast
    sendAccumRef.current = 0;

    const st = useGameStore.getState();
    const cust = st.customizations[st.selectedCarId] ?? {
      bodyColor: '#111827',
      accentColor: '#168BFF',
      rimColor: '#D6E2F5',
    };
    const tel = st.telemetry;
    const cpCount = Math.max(1, tel.totalCheckpoints || 1);
    const progress =
      st.activeEvent && tel.raceStatus !== 'idle'
        ? tel.raceStatus === 'finished'
          ? (st.activeEvent.laps || 1) + 1
          : tel.currentLap - 1 + tel.currentCheckpoint / cpCount
        : 0;

    multiplayerClient.broadcastPose({
      id: st.multiplayer.playerId,
      name: st.multiplayer.playerName || 'DRIVER',
      carId: st.selectedCarId,
      bodyColor: cust.bodyColor,
      accentColor: cust.accentColor,
      rimColor: cust.rimColor,
      x: playerPosRef.current.x,
      y: playerPosRef.current.y,
      z: playerPosRef.current.z,
      yaw: playerYawRef.current,
      speedKmh: tel.speedKmh,
      steerAngle: tel.steerAngle,
      isBraking: tel.brake > 0.1,
      nitroActive: false,
      isDrifting: tel.isDrifting,
      inWorld: true,
      mode: st.multiplayer.mode,
      eventId: st.activeEvent?.id ?? null,
      lap: tel.currentLap,
      checkpoint: tel.currentCheckpoint,
      progress,
      finished: tel.raceStatus === 'finished',
      finishTimeSec: tel.finishTimeSec,
      lastSeenMs: Date.now(),
    });
  });

  if (!mpEnabled) return null;

  const inWorldPeers = Object.values(remotePlayers).filter((p) => p.inWorld);
  const headlightsOn = weather === 'night' || weather === 'rain';

  return (
    <group name="astrixor-remote-players">
      {inWorldPeers.map((peer) => (
        <RemotePlayerCar
          key={`${peer.id}-${peer.carId}-${peer.bodyColor}`}
          initialPose={peer}
          headlightsOn={headlightsOn}
        />
      ))}
    </group>
  );
};
