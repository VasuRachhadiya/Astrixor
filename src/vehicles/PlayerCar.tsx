import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { CuboidCollider, RapierRigidBody, RigidBody, useRapier } from '@react-three/rapier';
import { CarModel, CarDriveVisuals } from './CarModel';
import { useGameStore } from '../store/gameStore';
import { CARS } from '../data/cars';
import {
  ROAD_SAMPLES,
  getBiomeAt,
  getLoopSpawn,
  getNearestRoadInfo,
  getTerrainHeight,
} from '../world/worldMath';
import { soundEngine } from '../audio/soundEngine';
import { resetTouchControls, touchControlsState } from './touchInput';

interface PlayerCarProps {
  playerPosRef: React.MutableRefObject<THREE.Vector3>;
  playerYawRef: React.MutableRefObject<number>;
  controlsLocked: boolean;
}

interface InputState {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  handbrake: boolean;
  nitro: boolean;
}

const WHEEL_MOUNTS: Array<[number, number, number]> = [
  [0.86, 0.44, 1.38],
  [-0.86, 0.44, 1.38],
  [0.86, 0.44, -1.36],
  [-0.86, 0.44, -1.36],
];

export const PlayerCar: React.FC<PlayerCarProps> = ({
  playerPosRef,
  playerYawRef,
  controlsLocked,
}) => {
  const rbRef = useRef<RapierRigidBody>(null);
  const headlightTarget = useMemo(() => new THREE.Object3D(), []);
  const spotlightRef = useRef<THREE.SpotLight>(null);

  const { world, rapier } = useRapier();
  const { camera } = useThree();

  const selectedCarId = useGameStore((s) => s.selectedCarId);
  const customizations = useGameStore((s) => s.customizations);
  const cameraMode = useGameStore((s) => s.cameraMode);
  const paused = useGameStore((s) => s.paused);
  const settings = useGameStore((s) => s.settings);
  const activeEvent = useGameStore((s) => s.activeEvent);
  const spawnOverride = useGameStore((s) => s.spawnOverride);
  const resetCounter = useGameStore((s) => s.resetCounter);

  const carSpec = useMemo(
    () => CARS.find((c) => c.id === selectedCarId) ?? CARS[0],
    [selectedCarId]
  );
  const custom = customizations[carSpec.id] ?? {
    bodyColor: carSpec.defaultColor,
    accentColor: carSpec.defaultAccent,
    rimColor: carSpec.defaultRimColor,
  };

  const keysRef = useRef<InputState>({
    forward: false,
    backward: false,
    left: false,
    right: false,
    handbrake: false,
    nitro: false,
  });

  const driveVisualsRef = useRef<CarDriveVisuals>({
    steerAngle: 0,
    wheelSpin: 0,
    isBraking: false,
    nitroActive: false,
  });

  const simState = useRef({
    steerSmoothed: 0,
    wheelSpin: 0,
    nitro: 100,
    driftBlend: 0,
    driftCurrent: 0,
    driftMultiplier: 1,
    totalDriftScore: 0,
    driftComboTimer: 0,
    telemetryTimer: 0,
    smokeTimer: 0,
    camPos: new THREE.Vector3(0, 6, -850),
    camLook: new THREE.Vector3(0, 2, -840),
    orbitYaw: 0.4,
    orbitPitch: 0.25,
    isDraggingOrbit: false,
    lastMouseX: 0,
    lastMouseY: 0,
    lastImpactTime: 0,
  });

  // Pooled 3D Tire Smoke InstancedMesh
  const smokeMeshRef = useRef<THREE.InstancedMesh>(null);
  const smokeParticles = useMemo(
    () =>
      Array.from({ length: 32 }, () => ({
        active: false,
        life: 0,
        maxLife: 0.65,
        pos: new THREE.Vector3(0, -100, 0),
        vel: new THREE.Vector3(),
      })),
    []
  );
  const smokeIdxRef = useRef(0);
  const smokeDummy = useMemo(() => new THREE.Object3D(), []);

  // Initial spawn transform
  const initialSpawn = useMemo(() => {
    if (activeEvent) {
      return getLoopSpawn(activeEvent.startIndex, -3.5);
    }
    if (spawnOverride) {
      return { pos: spawnOverride.pos, yaw: spawnOverride.yaw };
    }
    return getLoopSpawn(0, -3.0);
  }, [activeEvent, spawnOverride]);

  // Teleport car cleanly on session start / restart / respawn
  useEffect(() => {
    const rb = rbRef.current;
    if (!rb) return;
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, initialSpawn.yaw, 0));
    rb.setTranslation({ x: initialSpawn.pos[0], y: initialSpawn.pos[1], z: initialSpawn.pos[2] }, true);
    rb.setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }, true);
    rb.setLinvel({ x: 0, y: 0, z: 0 }, true);
    rb.setAngvel({ x: 0, y: 0, z: 0 }, true);

    simState.current.nitro = 100;
    simState.current.driftBlend = 0;
    simState.current.driftCurrent = 0;
    simState.current.driftMultiplier = 1;
    simState.current.totalDriftScore = 0;
    simState.current.steerSmoothed = 0;

    const back = new THREE.Vector3(0, 0, -1).applyQuaternion(q);
    simState.current.camPos.set(
      initialSpawn.pos[0] + back.x * 7.5,
      initialSpawn.pos[1] + 3.2,
      initialSpawn.pos[2] + back.z * 7.5
    );
    simState.current.camLook.set(initialSpawn.pos[0], initialSpawn.pos[1] + 1.1, initialSpawn.pos[2]);
  }, [resetCounter, initialSpawn]);

  // Keyboard & Orbit Pointer listeners
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) {
        // still allow holding movement keys
      }
      const code = e.code;
      if (code === 'KeyW' || code === 'ArrowUp') keysRef.current.forward = true;
      if (code === 'KeyS' || code === 'ArrowDown') keysRef.current.backward = true;
      if (code === 'KeyA' || code === 'ArrowLeft') keysRef.current.left = true;
      if (code === 'KeyD' || code === 'ArrowRight') keysRef.current.right = true;
      if (code === 'Space') keysRef.current.handbrake = true;
      if (code === 'ShiftLeft' || code === 'ShiftRight') keysRef.current.nitro = true;

      if (!e.repeat) {
        if (code === 'KeyC') {
          useGameStore.getState().cycleCamera();
        } else if (code === 'Escape') {
          useGameStore.getState().togglePause();
        } else if (code === 'KeyR' && !useGameStore.getState().paused) {
          // Respawn upright on nearest road
          const rb = rbRef.current;
          if (rb) {
            const p = rb.translation();
            const info = getNearestRoadInfo(p.x, p.z);
            const sample = ROAD_SAMPLES[info.closestLoopIndex];
            const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, sample.yaw, 0));
            rb.setTranslation(
              { x: sample.position.x, y: sample.position.y + 1.25, z: sample.position.z },
              true
            );
            rb.setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }, true);
            rb.setLinvel({ x: 0, y: 0, z: 0 }, true);
            rb.setAngvel({ x: 0, y: 0, z: 0 }, true);
          }
        }
      }

      soundEngine.init();
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const code = e.code;
      if (code === 'KeyW' || code === 'ArrowUp') keysRef.current.forward = false;
      if (code === 'KeyS' || code === 'ArrowDown') keysRef.current.backward = false;
      if (code === 'KeyA' || code === 'ArrowLeft') keysRef.current.left = false;
      if (code === 'KeyD' || code === 'ArrowRight') keysRef.current.right = false;
      if (code === 'Space') keysRef.current.handbrake = false;
      if (code === 'ShiftLeft' || code === 'ShiftRight') keysRef.current.nitro = false;
    };

    const clearAll = () => {
      keysRef.current = {
        forward: false,
        backward: false,
        left: false,
        right: false,
        handbrake: false,
        nitro: false,
      };
      resetTouchControls();
    };

    const onPointerDown = (e: PointerEvent) => {
      if (useGameStore.getState().cameraMode !== 'orbit') return;
      simState.current.isDraggingOrbit = true;
      simState.current.lastMouseX = e.clientX;
      simState.current.lastMouseY = e.clientY;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!simState.current.isDraggingOrbit) return;
      const dx = e.clientX - simState.current.lastMouseX;
      const dy = e.clientY - simState.current.lastMouseY;
      simState.current.lastMouseX = e.clientX;
      simState.current.lastMouseY = e.clientY;
      simState.current.orbitYaw -= dx * 0.008;
      simState.current.orbitPitch = Math.max(
        0.08,
        Math.min(1.05, simState.current.orbitPitch + dy * 0.006)
      );
    };
    const onPointerUp = () => {
      simState.current.isDraggingOrbit = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', clearAll);
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', clearAll);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, []);

  // Temporary math vectors reused across frames
  const tmp = useMemo(
    () => ({
      pos: new THREE.Vector3(),
      quat: new THREE.Quaternion(),
      vel: new THREE.Vector3(),
      angVel: new THREE.Vector3(),
      forward: new THREE.Vector3(),
      up: new THREE.Vector3(),
      right: new THREE.Vector3(),
      down: new THREE.Vector3(),
      mountWorld: new THREE.Vector3(),
      euler: new THREE.Euler(),
      desiredCamPos: new THREE.Vector3(),
      desiredLook: new THREE.Vector3(),
    }),
    []
  );

  useFrame((state, rawDt) => {
    const rb = rbRef.current;
    if (!rb) return;

    const dt = Math.min(rawDt, 0.05);
    const s = simState.current;

    const t = rb.translation();
    const r = rb.rotation();
    const lv = rb.linvel();
    const av = rb.angvel();

    rb.resetForces(true);
    rb.resetTorques(true);
    const bodyMass = Math.max(1, rb.mass());

    // Analytical ground floor guard so the car can never tunnel through terrain/roads
    const nearRoad = getNearestRoadInfo(t.x, t.z);
    const groundY =
      nearRoad.dist <= nearRoad.halfWidth + 0.8
        ? nearRoad.roadY
        : getTerrainHeight(t.x, t.z);
    if (t.y < groundY + 0.02) {
      rb.setTranslation({ x: t.x, y: groundY + 0.06, z: t.z }, true);
      if (lv.y < 0) {
        rb.setLinvel({ x: lv.x, y: 0, z: lv.z }, true);
      }
      t.y = groundY + 0.06;
      lv.y = Math.max(0, lv.y);
    }

    tmp.pos.set(t.x, t.y, t.z);
    tmp.quat.set(r.x, r.y, r.z, r.w);
    tmp.vel.set(lv.x, lv.y, lv.z);
    tmp.angVel.set(av.x, av.y, av.z);

    // Local basis in world coordinates (+Z forward, +Y up, +X left)
    tmp.forward.set(0, 0, 1).applyQuaternion(tmp.quat).normalize();
    tmp.up.set(0, 1, 0).applyQuaternion(tmp.quat).normalize();
    tmp.right.set(1, 0, 0).applyQuaternion(tmp.quat).normalize();
    tmp.down.copy(tmp.up).negate();

    // Keep global refs updated for atmosphere & race director
    playerPosRef.current.copy(tmp.pos);
    playerYawRef.current = Math.atan2(tmp.forward.x, tmp.forward.z);

    if (paused) {
      soundEngine.update({
        active: false,
        rpm: 1100,
        throttle: 0,
        speedKmh: 0,
        isDrifting: false,
        nitroActive: false,
        masterVolume: settings.masterVolume,
        engineVolume: settings.engineVolume,
        sfxVolume: settings.sfxVolume,
      });
      return;
    }

    const keys = keysRef.current;
    const touch = touchControlsState;
    const canDrive = !controlsLocked;

    const rawThrottle = canDrive && (keys.forward || touch.forward) ? 1 : 0;
    const rawBrake = canDrive && (keys.backward || touch.backward) ? 1 : 0;
    const rawSteer = canDrive
      ? (keys.left || touch.left ? 1 : 0) - (keys.right || touch.right ? 1 : 0)
      : 0;
    const handbrake = canDrive && (keys.handbrake || touch.handbrake);
    const wantNitro = canDrive && (keys.nitro || touch.nitro) && rawThrottle > 0 && s.nitro > 1;

    // 4-Wheel Raycast Suspension
    const wheelRadius = 0.35;
    const maxRayLen = carSpec.suspensionRest + wheelRadius + 0.14;
    let groundedWheels = 0;

    for (let i = 0; i < 4; i++) {
      const [wx, wy, wz] = WHEEL_MOUNTS[i];
      tmp.mountWorld.set(wx, wy, wz).applyQuaternion(tmp.quat).add(tmp.pos);

      const ray = new rapier.Ray(
        { x: tmp.mountWorld.x, y: tmp.mountWorld.y, z: tmp.mountWorld.z },
        { x: tmp.down.x, y: tmp.down.y, z: tmp.down.z }
      );

      const hit = world.castRayAndGetNormal(
        ray,
        maxRayLen,
        true,
        undefined,
        undefined,
        undefined,
        rb
      );

      if (hit && hit.timeOfImpact <= maxRayLen) {
        groundedWheels++;
        const distToGround = Math.max(0.05, hit.timeOfImpact - wheelRadius);
        const compression = Math.max(
          0,
          Math.min(1.15, 1 - distToGround / carSpec.suspensionRest)
        );
        const velAtWheel = tmp.vel.dot(tmp.up);
        // Equilibrium at compression=0.5 balances gravity (bodyMass * 20) across 4 wheels
        const springMag =
          compression * bodyMass * 10.2 - velAtWheel * bodyMass * 2.4;

        if (springMag > 0) {
          const cappedImpulse = Math.min(springMag, bodyMass * 8.0) * dt;
          rb.applyImpulseAtPoint(
            {
              x: tmp.up.x * cappedImpulse,
              y: tmp.up.y * cappedImpulse,
              z: tmp.up.z * cappedImpulse,
            },
            { x: tmp.mountWorld.x, y: tmp.mountWorld.y, z: tmp.mountWorld.z },
            true
          );
        }
      }
    }

    // Fallback ground contact check against analytical heightfield
    if (groundedWheels === 0 && tmp.pos.y - groundY < 0.72) {
      groundedWheels = 4;
    }

    const vForward = tmp.vel.dot(tmp.forward);
    const vLeft = tmp.vel.dot(tmp.right);
    const speedMs = tmp.vel.length();
    const speedKmh = speedMs * 3.6;

    // Speed-sensitive steering smoothing
    const speedSteerScale = Math.max(0.45, 1 - speedKmh / 360);
    const targetSteer =
      rawSteer * carSpec.steerMaxAngle * speedSteerScale * settings.steeringSensitivity;
    s.steerSmoothed = THREE.MathUtils.lerp(s.steerSmoothed, targetSteer, Math.min(1, dt * 11));

    // Nitro resource update
    if (wantNitro) {
      s.nitro = Math.max(0, s.nitro - dt * 26);
    } else {
      s.nitro = Math.min(100, s.nitro + dt * (handbrake ? 14 : 7));
    }

    const isGrounded = groundedWheels >= 1;
    let isBrakingVisual = false;
    let isDrifting = false;

    if (isGrounded) {
      const tractionFactor = groundedWheels / 4;
      const effectiveMaxKmh = wantNitro ? carSpec.maxSpeedKmh * 1.18 : carSpec.maxSpeedKmh;
      const maxSpeedMs = effectiveMaxKmh / 3.6;
      const engineAccel = carSpec.engineForce / carSpec.mass; // ~10.5 m/s^2
      const brakeAccel = carSpec.brakeForce / carSpec.mass; // ~13.5 m/s^2
      const reverseAccel = carSpec.reverseForce / carSpec.mass; // ~5.4 m/s^2

      // Acceleration / Braking / Reverse (maintain drift drive when Space + W are held)
      if (rawThrottle > 0 && vForward < maxSpeedMs) {
        const boost = wantNitro ? 1.45 : handbrake ? 1.12 : 1.0;
        const imp = bodyMass * engineAccel * boost * tractionFactor * dt;
        rb.applyImpulse(
          {
            x: tmp.forward.x * imp,
            y: tmp.forward.y * imp,
            z: tmp.forward.z * imp,
          },
          true
        );
      }

      if (rawBrake > 0) {
        isBrakingVisual = true;
        if (vForward > 1.2) {
          const stopImp = Math.min(vForward * bodyMass, bodyMass * brakeAccel * tractionFactor * dt);
          rb.applyImpulse(
            {
              x: -tmp.forward.x * stopImp,
              y: -tmp.forward.y * stopImp,
              z: -tmp.forward.z * stopImp,
            },
            true
          );
        } else if (vForward > -24) {
          // Engage Reverse
          const revImp = bodyMass * reverseAccel * tractionFactor * dt;
          rb.applyImpulse(
            {
              x: -tmp.forward.x * revImp,
              y: -tmp.forward.y * revImp,
              z: -tmp.forward.z * revImp,
            },
            true
          );
        }
      }

      if (handbrake && speedKmh > 12) {
        isBrakingVisual = true;
        // Light trail brake when throttling so drift keeps momentum; firmer stop if off-throttle
        const hbFactor = rawThrottle > 0 ? 0.08 : 0.36;
        const hbImp = bodyMass * brakeAccel * hbFactor * tractionFactor * dt;
        rb.applyImpulse(
          {
            x: -tmp.forward.x * hbImp,
            y: -tmp.forward.y * hbImp,
            z: -tmp.forward.z * hbImp,
          },
          true
        );
      }

      // Progressive Arcade-Sim Drift Physics & Slip-Angle Control
      const lateralSlipRatio = Math.abs(vLeft) / Math.max(4, speedMs);
      const slipAngle = Math.atan2(vLeft, Math.max(2.5, Math.abs(vForward)));
      const wantDrift =
        speedKmh > 25 &&
        (handbrake || (speedKmh > 78 && Math.abs(rawSteer) > 0 && lateralSlipRatio > 0.19));

      s.driftBlend = THREE.MathUtils.lerp(
        s.driftBlend,
        wantDrift ? 1 : 0,
        Math.min(1, dt * (wantDrift ? 8.5 : 3.2))
      );

      isDrifting = speedKmh > 26 && ((s.driftBlend > 0.3 && Math.abs(slipAngle) > 0.12) || lateralSlipRatio > 0.22);

      const grip = THREE.MathUtils.lerp(carSpec.lateralGrip, carSpec.driftGrip, s.driftBlend);
      const latKillFrac = Math.min(0.88, grip * tractionFactor * dt);
      const lateralImp = -vLeft * bodyMass * latKillFrac;
      rb.applyImpulse(
        {
          x: tmp.right.x * lateralImp,
          y: tmp.right.y * lateralImp,
          z: tmp.right.z * lateralImp,
        },
        true
      );

      // Steering Yaw Control with Drift Kick-Out & Spin-Out Protection
      const dirSign = vForward >= -0.8 ? 1 : -1;
      const steerSpeedFactor = Math.min(1, Math.abs(vForward) / 7.0);
      const driftTurnBoost = handbrake ? 1.58 : s.driftBlend > 0.35 ? 1.32 : 1.0;
      let yawRateTarget =
        s.steerSmoothed * 4.35 * steerSpeedFactor * dirSign * driftTurnBoost;

      // Prevent 180-degree spin-outs while holding deep 25-48 deg drifts
      if (isDrifting && Math.abs(slipAngle) > 0.82) {
        // Nudge yaw smoothly back toward velocity vector when slip exceeds ~47 degrees
        yawRateTarget = THREE.MathUtils.lerp(yawRateTarget, Math.sign(slipAngle) * 1.1, 0.55);
      }

      const curYaw = tmp.angVel.dot(tmp.up);
      const newYaw = THREE.MathUtils.lerp(curYaw, yawRateTarget, Math.min(1, dt * 9.0));
      const yawDelta = newYaw - curYaw;
      rb.setAngvel(
        {
          x: tmp.angVel.x + tmp.up.x * yawDelta,
          y: tmp.angVel.y + tmp.up.y * yawDelta,
          z: tmp.angVel.z + tmp.up.z * yawDelta,
        },
        true
      );

      // Gentle aerodynamic downforce
      const downImp = Math.min(bodyMass * 6, speedMs * speedMs * 0.002 * bodyMass) * dt;
      rb.applyImpulse(
        {
          x: tmp.down.x * downImp,
          y: tmp.down.y * downImp,
          z: tmp.down.z * downImp,
        },
        true
      );

      if (rawThrottle === 0 && rawBrake === 0) {
        const dragImp = -vForward * bodyMass * 0.35 * dt;
        rb.applyImpulse(
          {
            x: tmp.forward.x * dragImp,
            y: tmp.forward.y * dragImp,
            z: tmp.forward.z * dragImp,
          },
          true
        );
      }
    }

    // Upright Self-Stabilizer
    const worldUp = new THREE.Vector3(0, 1, 0);
    const tiltAxis = new THREE.Vector3().crossVectors(tmp.up, worldUp);
    const tiltStrength = tiltAxis.length();
    if (tiltStrength > 0.05) {
      const restore = (tiltStrength > 0.65 ? 12 : 4.5) * bodyMass * dt;
      rb.applyTorqueImpulse(
        {
          x: tiltAxis.x * restore,
          y: 0,
          z: tiltAxis.z * restore,
        },
        true
      );
    }

    // Velocity sanity cap to prevent physics-explosion launches on severe impacts
    const hardMaxMs = (carSpec.maxSpeedKmh * 1.25) / 3.6;
    const horizSpeed = Math.hypot(lv.x, lv.z);
    if (horizSpeed > hardMaxMs || Math.abs(lv.y) > 28) {
      const hScale = horizSpeed > hardMaxMs ? hardMaxMs / horizSpeed : 1;
      const clampedY = Math.max(-28, Math.min(20, lv.y));
      rb.setLinvel({ x: lv.x * hScale, y: clampedY, z: lv.z * hScale }, true);
    }

    // Update wheel visual spin & steering without React re-renders
    s.wheelSpin += (vForward * dt) / wheelRadius;
    driveVisualsRef.current.steerAngle = s.steerSmoothed;
    driveVisualsRef.current.wheelSpin = s.wheelSpin;
    driveVisualsRef.current.isBraking = isBrakingVisual;
    driveVisualsRef.current.nitroActive = wantNitro;

    // Drift scoring logic
    if (isDrifting) {
      s.driftComboTimer = 1.6;
      s.driftCurrent += dt * (speedKmh * 1.9 + Math.abs(vLeft) * 18);
      s.driftMultiplier = Math.min(5, 1 + Math.floor(s.driftCurrent / 900));
    } else if (s.driftComboTimer > 0) {
      s.driftComboTimer -= dt;
      if (s.driftComboTimer <= 0 && s.driftCurrent > 0) {
        s.totalDriftScore += Math.round(s.driftCurrent * s.driftMultiplier);
        s.driftCurrent = 0;
        s.driftMultiplier = 1;
      }
    }

    // Gear & RPM calculation
    let gear = 'N';
    let rpm = 1150;
    if (vForward < -1.2) {
      gear = 'R';
      rpm = Math.round(Math.min(7800, 1400 + Math.abs(speedKmh) * 95));
    } else if (speedKmh < 3 && rawThrottle === 0) {
      gear = 'N';
      rpm = 1150;
    } else {
      const gearThresholds = [0, 48, 95, 148, 206, 265, 360];
      let g = 1;
      for (let i = 1; i < gearThresholds.length; i++) {
        if (speedKmh >= gearThresholds[i]) g = Math.min(6, i + 1);
      }
      gear = String(g);
      const low = gearThresholds[g - 1];
      const high = gearThresholds[g];
      const norm = Math.max(0, Math.min(1, (speedKmh - low) / (high - low)));
      rpm = Math.round(2300 + norm * 6200 + (wantNitro ? 450 : 0));
    }

    // Update procedural Web Audio
    soundEngine.update({
      active: true,
      rpm,
      throttle: rawThrottle,
      speedKmh,
      isDrifting,
      nitroActive: wantNitro,
      masterVolume: settings.masterVolume,
      engineVolume: settings.engineVolume,
      sfxVolume: settings.sfxVolume,
    });

    // Update headlight target ahead of car
    if (spotlightRef.current) {
      headlightTarget.position.copy(tmp.pos).addScaledVector(tmp.forward, 28);
      headlightTarget.position.y -= 1.2;
      headlightTarget.updateMatrixWorld();
      spotlightRef.current.target = headlightTarget;
    }

    // Camera Perspectives
    const perspCam = camera as THREE.PerspectiveCamera;
    if (cameraMode === 'chase') {
      tmp.desiredCamPos
        .copy(tmp.pos)
        .addScaledVector(tmp.forward, -7.2)
        .addScaledVector(tmp.up, 3.05);
      tmp.desiredLook.copy(tmp.pos).addScaledVector(tmp.forward, 8.5).add(new THREE.Vector3(0, 1.0, 0));
      s.camPos.lerp(tmp.desiredCamPos, Math.min(1, dt * 8.5));
      s.camLook.lerp(tmp.desiredLook, Math.min(1, dt * 11));
      perspCam.fov = THREE.MathUtils.lerp(perspCam.fov, 58 + Math.min(18, speedKmh * 0.055), dt * 5);
    } else if (cameraMode === 'close') {
      tmp.desiredCamPos
        .copy(tmp.pos)
        .addScaledVector(tmp.forward, -5.0)
        .addScaledVector(tmp.up, 2.05);
      tmp.desiredLook.copy(tmp.pos).addScaledVector(tmp.forward, 10.0).add(new THREE.Vector3(0, 0.9, 0));
      s.camPos.lerp(tmp.desiredCamPos, Math.min(1, dt * 10));
      s.camLook.lerp(tmp.desiredLook, Math.min(1, dt * 12));
      perspCam.fov = THREE.MathUtils.lerp(perspCam.fov, 62 + Math.min(16, speedKmh * 0.05), dt * 5);
    } else if (cameraMode === 'hood') {
      tmp.desiredCamPos
        .copy(tmp.pos)
        .addScaledVector(tmp.forward, 0.72)
        .addScaledVector(tmp.up, 1.24);
      tmp.desiredLook.copy(tmp.pos).addScaledVector(tmp.forward, 22).addScaledVector(tmp.up, 0.85);
      s.camPos.copy(tmp.desiredCamPos);
      s.camLook.copy(tmp.desiredLook);
      perspCam.fov = THREE.MathUtils.lerp(perspCam.fov, 68, dt * 6);
    } else if (cameraMode === 'bumper') {
      tmp.desiredCamPos
        .copy(tmp.pos)
        .addScaledVector(tmp.forward, 2.28)
        .addScaledVector(tmp.up, 0.68);
      tmp.desiredLook.copy(tmp.pos).addScaledVector(tmp.forward, 26).addScaledVector(tmp.up, 0.55);
      s.camPos.copy(tmp.desiredCamPos);
      s.camLook.copy(tmp.desiredLook);
      perspCam.fov = THREE.MathUtils.lerp(perspCam.fov, 72, dt * 6);
    } else {
      // Orbit camera
      const dist = 8.4;
      const ox = Math.sin(s.orbitYaw) * Math.cos(s.orbitPitch) * dist;
      const oy = Math.sin(s.orbitPitch) * dist + 1.2;
      const oz = Math.cos(s.orbitYaw) * Math.cos(s.orbitPitch) * dist;
      tmp.desiredCamPos.set(tmp.pos.x + ox, tmp.pos.y + oy, tmp.pos.z + oz);
      tmp.desiredLook.copy(tmp.pos).add(new THREE.Vector3(0, 0.9, 0));
      s.camPos.lerp(tmp.desiredCamPos, Math.min(1, dt * 10));
      s.camLook.lerp(tmp.desiredLook, Math.min(1, dt * 12));
      perspCam.fov = THREE.MathUtils.lerp(perspCam.fov, 58, dt * 5);
    }

    perspCam.updateProjectionMatrix();
    camera.position.copy(s.camPos);
    camera.lookAt(s.camLook);

    // Update tire smoke particle pool when drifting
    s.smokeTimer += dt;
    if (isDrifting && s.smokeTimer >= 0.04) {
      s.smokeTimer = 0;
      for (const sideX of [0.85, -0.85]) {
        const p = smokeParticles[smokeIdxRef.current];
        smokeIdxRef.current = (smokeIdxRef.current + 1) % smokeParticles.length;
        p.active = true;
        p.life = 0;
        p.maxLife = 0.65;
        p.pos
          .set(sideX, 0.16, -1.4)
          .applyQuaternion(tmp.quat)
          .add(tmp.pos);
        p.vel.set(
          (Math.random() - 0.5) * 1.4,
          1.2 + Math.random() * 0.9,
          (Math.random() - 0.5) * 1.4
        );
      }
    }

    if (smokeMeshRef.current) {
      for (let i = 0; i < smokeParticles.length; i++) {
        const p = smokeParticles[i];
        if (p.active) {
          p.life += dt;
          if (p.life >= p.maxLife) {
            p.active = false;
            smokeDummy.scale.set(0, 0, 0);
          } else {
            p.pos.addScaledVector(p.vel, dt);
            const tNorm = p.life / p.maxLife;
            const sc = (0.35 + tNorm * 1.35) * (1 - tNorm * 0.55);
            smokeDummy.position.copy(p.pos);
            smokeDummy.scale.set(sc, sc, sc);
          }
        } else {
          smokeDummy.position.set(0, -100, 0);
          smokeDummy.scale.set(0, 0, 0);
        }
        smokeDummy.updateMatrix();
        smokeMeshRef.current.setMatrixAt(i, smokeDummy.matrix);
      }
      smokeMeshRef.current.instanceMatrix.needsUpdate = true;
    }

    // Push HUD telemetry at ~20Hz to keep React UI crisp without overhead
    s.telemetryTimer += dt;
    if (s.telemetryTimer >= 0.05) {
      s.telemetryTimer = 0;
      useGameStore.getState().setTelemetry({
        speedKmh: Math.round(speedKmh),
        rpm,
        gear,
        nitro: Math.round(s.nitro),
        isDrifting,
        driftScoreCurrent: Math.round(s.driftCurrent),
        driftMultiplier: s.driftMultiplier,
        totalDriftScore: s.totalDriftScore,
        currentBiome: getBiomeAt(tmp.pos.x, tmp.pos.z),
        steerAngle: s.steerSmoothed,
        throttle: rawThrottle,
        brake: rawBrake,
        position: [tmp.pos.x, tmp.pos.y, tmp.pos.z],
        heading: playerYawRef.current,
      });
    }

    void state;
  });

  const isHeadlights = settings.weather === 'night' || settings.weather === 'rain';

  return (
    <>
      {/* World-space Tire Drift Smoke */}
      <instancedMesh ref={smokeMeshRef} args={[undefined, undefined, 32]} frustumCulled={false}>
        <dodecahedronGeometry args={[0.45, 0]} />
        <meshStandardMaterial
          color="#CBD5E1"
          transparent
          opacity={0.42}
          roughness={1}
          depthWrite={false}
        />
      </instancedMesh>

      <RigidBody
        ref={rbRef}
        type="dynamic"
        ccd
        position={initialSpawn.pos}
        rotation={[0, initialSpawn.yaw, 0]}
        colliders={false}
        linearDamping={0.14}
        angularDamping={1.5}
        canSleep={false}
        onCollisionEnter={() => {
          const now = performance.now();
          const rb = rbRef.current;
          if (!rb) return;
          const v = rb.linvel();
          const speed = Math.hypot(v.x, v.y, v.z);
          if (speed > 4.5 && now - simState.current.lastImpactTime > 240) {
            simState.current.lastImpactTime = now;
            soundEngine.playImpact(
              Math.min(1.4, speed / 22),
              settings.sfxVolume,
              settings.masterVolume
            );
          }
        }}
      >
        {/* Main Vehicle Chassis Collider */}
        <CuboidCollider
          args={[0.92, 0.36, 2.12]}
          position={[0, 0.56, 0]}
          mass={carSpec.mass}
          friction={0.08}
          restitution={0.14}
        />
        {/* Upper Cabin Collider */}
        <CuboidCollider
          args={[0.7, 0.22, 0.95]}
          position={[0, 0.92, -0.15]}
          mass={20}
          friction={0.08}
          restitution={0.1}
        />

        {/* Headlight Beam */}
        <primitive object={headlightTarget} />
        {isHeadlights && (
          <spotLight
            ref={spotlightRef}
            position={[0, 0.85, 2.25]}
            angle={0.55}
            penumbra={0.5}
            intensity={18}
            distance={95}
            color="#DCEEFF"
          />
        )}

        <CarModel
          spec={carSpec}
          bodyColor={custom.bodyColor}
          accentColor={custom.accentColor}
          rimColor={custom.rimColor}
          headlightsOn={isHeadlights}
          driveVisualsRef={driveVisualsRef}
        />
      </RigidBody>
    </>
  );
};
