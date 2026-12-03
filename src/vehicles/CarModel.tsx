import React, { useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { CarSpec } from '../types/game';

export interface CarDriveVisuals {
  steerAngle: number;
  wheelSpin: number;
  isBraking: boolean;
  nitroActive: boolean;
}

interface CarModelProps {
  spec: CarSpec;
  bodyColor: string;
  accentColor: string;
  rimColor: string;
  steerAngle?: number;
  wheelSpin?: number;
  isBraking?: boolean;
  headlightsOn?: boolean;
  nitroActive?: boolean;
  driveVisualsRef?: React.MutableRefObject<CarDriveVisuals>;
}

const WheelAssembly: React.FC<{
  position: [number, number, number];
  isFront: boolean;
  isLeft: boolean;
  steerAngle: number;
  wheelSpin: number;
  rimColor: string;
  accentColor: string;
  knuckleRef?: React.RefObject<THREE.Group>;
  spinRef?: React.RefObject<THREE.Group>;
}> = ({
  position,
  isFront,
  isLeft,
  steerAngle,
  wheelSpin,
  rimColor,
  accentColor,
  knuckleRef,
  spinRef,
}) => {
  return (
    <group ref={knuckleRef} position={position} rotation={[0, isFront ? steerAngle : 0, 0]}>
      {/* Brake Caliper (stationary relative to spin) */}
      <mesh position={[isLeft ? 0.08 : -0.08, 0.04, -0.14]}>
        <boxGeometry args={[0.1, 0.16, 0.14]} />
        <meshStandardMaterial color={accentColor} metalness={0.5} roughness={0.3} />
      </mesh>

      {/* Rotating Tire + Alloy Rim */}
      <group ref={spinRef} rotation={[wheelSpin, 0, 0]}>
        {/* Tire */}
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.35, 0.35, 0.28, 22]} />
          <meshStandardMaterial color="#14171F" roughness={0.85} metalness={0.08} />
        </mesh>
        {/* Outer Rim Lip */}
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.24, 0.24, 0.29, 18]} />
          <meshStandardMaterial color={rimColor} metalness={0.85} roughness={0.22} />
        </mesh>
        {/* Inner Brake Rotor */}
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.18, 0.18, 0.3, 14]} />
          <meshStandardMaterial color="#384152" metalness={0.8} roughness={0.35} />
        </mesh>
        {/* 5-Spoke Crossbars */}
        {[0, 1, 2, 3, 4].map((idx) => (
          <mesh
            key={idx}
            rotation={[idx * ((Math.PI * 2) / 5), 0, 0]}
            position={[isLeft ? 0.145 : -0.145, 0, 0]}
          >
            <boxGeometry args={[0.03, 0.44, 0.055]} />
            <meshStandardMaterial color={rimColor} metalness={0.9} roughness={0.18} />
          </mesh>
        ))}
        {/* Center Hub Cap */}
        <mesh rotation={[0, 0, Math.PI / 2]} position={[isLeft ? 0.148 : -0.148, 0, 0]}>
          <cylinderGeometry args={[0.06, 0.06, 0.03, 12]} />
          <meshStandardMaterial color={accentColor} metalness={0.7} roughness={0.25} />
        </mesh>
      </group>
    </group>
  );
};

/**
 * Detailed multi-part 3D motorsport car model.
 * Forward is +Z, Up is +Y, Left is +X.
 */
export const CarModel: React.FC<CarModelProps> = ({
  spec,
  bodyColor,
  accentColor,
  rimColor,
  steerAngle = 0,
  wheelSpin = 0,
  isBraking = false,
  headlightsOn = false,
  nitroActive = false,
  driveVisualsRef,
}) => {
  const isRally = spec.bodyStyle === 'rally';
  const isDrift = spec.bodyStyle === 'drift';
  const rideLift = isRally ? 0.09 : 0;

  const flKnuckle = useRef<THREE.Group>(null);
  const frKnuckle = useRef<THREE.Group>(null);
  const flSpin = useRef<THREE.Group>(null);
  const frSpin = useRef<THREE.Group>(null);
  const rlSpin = useRef<THREE.Group>(null);
  const rrSpin = useRef<THREE.Group>(null);
  const tailMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const nitroLeftRef = useRef<THREE.Mesh>(null);
  const nitroRightRef = useRef<THREE.Mesh>(null);

  useFrame(() => {
    if (!driveVisualsRef) return;
    const v = driveVisualsRef.current;
    if (flKnuckle.current) flKnuckle.current.rotation.y = v.steerAngle;
    if (frKnuckle.current) frKnuckle.current.rotation.y = v.steerAngle;
    if (flSpin.current) flSpin.current.rotation.x = v.wheelSpin;
    if (frSpin.current) frSpin.current.rotation.x = v.wheelSpin;
    if (rlSpin.current) rlSpin.current.rotation.x = v.wheelSpin;
    if (rrSpin.current) rrSpin.current.rotation.x = v.wheelSpin;
    if (tailMatRef.current) {
      tailMatRef.current.emissiveIntensity = v.isBraking ? 4.4 : 1.1;
    }
    if (nitroLeftRef.current) nitroLeftRef.current.visible = v.nitroActive;
    if (nitroRightRef.current) nitroRightRef.current.visible = v.nitroActive;
  });

  return (
    <group position={[0, rideLift, 0]}>
      {/* Lower Carbon Aero Undertray & Side Skirts */}
      <mesh position={[0, 0.24, 0]} castShadow>
        <boxGeometry args={[isDrift ? 1.98 : 1.9, 0.14, 4.38]} />
        <meshStandardMaterial color="#0D111A" roughness={0.55} metalness={0.4} />
      </mesh>

      {/* Front Carbon Splitter */}
      <mesh position={[0, 0.18, 2.18]} castShadow>
        <boxGeometry args={[1.92, 0.06, 0.34]} />
        <meshStandardMaterial color="#0B0F18" roughness={0.45} metalness={0.5} />
      </mesh>
      {/* Front Splitter Accent Lip */}
      <mesh position={[0, 0.18, 2.34]}>
        <boxGeometry args={[1.86, 0.035, 0.04]} />
        <meshStandardMaterial color={accentColor} emissive={accentColor} emissiveIntensity={0.45} />
      </mesh>

      {/* Main Sculpted Chassis Lower Body */}
      <mesh position={[0, 0.44, -0.02]} castShadow receiveShadow>
        <boxGeometry args={[isDrift ? 1.94 : 1.86, 0.38, 4.24]} />
        <meshStandardMaterial color={bodyColor} metalness={0.68} roughness={0.22} />
      </mesh>

      {/* Sloped Nose / Hood */}
      <mesh position={[0, 0.56, 1.32]} rotation={[0.14, 0, 0]} castShadow>
        <boxGeometry args={[1.76, 0.22, 1.56]} />
        <meshStandardMaterial color={bodyColor} metalness={0.7} roughness={0.2} />
      </mesh>

      {/* Hood Center Racing Stripe */}
      <mesh position={[0, 0.675, 1.32]} rotation={[0.14, 0, 0]}>
        <boxGeometry args={[0.28, 0.02, 1.48]} />
        <meshStandardMaterial color={accentColor} metalness={0.5} roughness={0.25} />
      </mesh>

      {/* Front Wheel Arches / Fender Flares */}
      <mesh position={[0.88, 0.48, 1.38]} castShadow>
        <boxGeometry args={[0.24, 0.32, 0.94]} />
        <meshStandardMaterial color={bodyColor} metalness={0.68} roughness={0.22} />
      </mesh>
      <mesh position={[-0.88, 0.48, 1.38]} castShadow>
        <boxGeometry args={[0.24, 0.32, 0.94]} />
        <meshStandardMaterial color={bodyColor} metalness={0.68} roughness={0.22} />
      </mesh>

      {/* Rear Quarter Haunches */}
      <mesh position={[0.9, 0.52, -1.32]} castShadow>
        <boxGeometry args={[isDrift ? 0.32 : 0.26, 0.36, 1.15]} />
        <meshStandardMaterial color={bodyColor} metalness={0.68} roughness={0.22} />
      </mesh>
      <mesh position={[-0.9, 0.52, -1.32]} castShadow>
        <boxGeometry args={[isDrift ? 0.32 : 0.26, 0.36, 1.15]} />
        <meshStandardMaterial color={bodyColor} metalness={0.68} roughness={0.22} />
      </mesh>

      {/* Side Door Accent Blades */}
      <mesh position={[0.945, 0.42, 0.02]}>
        <boxGeometry args={[0.04, 0.09, 1.65]} />
        <meshStandardMaterial color={accentColor} metalness={0.6} roughness={0.25} />
      </mesh>
      <mesh position={[-0.945, 0.42, 0.02]}>
        <boxGeometry args={[0.04, 0.09, 1.65]} />
        <meshStandardMaterial color={accentColor} metalness={0.6} roughness={0.25} />
      </mesh>

      {/* Sleek Cockpit Cabin & Tinted Windshield */}
      <mesh position={[0, 0.82, -0.14]} castShadow>
        <boxGeometry args={[1.42, 0.38, 1.95]} />
        <meshStandardMaterial color="#0A101B" metalness={0.92} roughness={0.08} />
      </mesh>
      {/* Roof Panel */}
      <mesh position={[0, 1.01, -0.22]} castShadow>
        <boxGeometry args={[1.28, 0.05, 1.18]} />
        <meshStandardMaterial color={bodyColor} metalness={0.72} roughness={0.2} />
      </mesh>
      {/* Sloped Windshield Visor */}
      <mesh position={[0, 0.8, 0.9]} rotation={[-0.58, 0, 0]}>
        <boxGeometry args={[1.38, 0.04, 0.78]} />
        <meshStandardMaterial color="#0B1324" metalness={0.95} roughness={0.06} />
      </mesh>
      {/* Rear Fastback Deck */}
      <mesh position={[0, 0.78, -1.25]} rotation={[0.26, 0, 0]} castShadow>
        <boxGeometry args={[1.36, 0.14, 0.96]} />
        <meshStandardMaterial color={bodyColor} metalness={0.7} roughness={0.22} />
      </mesh>

      {/* Roof Intake Scoop for Hypercar / Rally */}
      {(spec.bodyStyle === 'hypercar' || spec.bodyStyle === 'rally') && (
        <mesh position={[0, 1.07, -0.28]}>
          <boxGeometry args={[0.32, 0.1, 0.54]} />
          <meshStandardMaterial color="#0D111A" metalness={0.6} roughness={0.3} />
        </mesh>
      )}

      {/* Side Mirrors */}
      <mesh position={[0.92, 0.72, 0.56]}>
        <boxGeometry args={[0.2, 0.08, 0.14]} />
        <meshStandardMaterial color={accentColor} metalness={0.6} roughness={0.25} />
      </mesh>
      <mesh position={[-0.92, 0.72, 0.56]}>
        <boxGeometry args={[0.2, 0.08, 0.14]} />
        <meshStandardMaterial color={accentColor} metalness={0.6} roughness={0.25} />
      </mesh>

      {/* Rear Spoiler Variants */}
      {spec.spoilerStyle !== 'ducktail' ? (
        <group position={[0, 0.86, -1.96]}>
          {/* Twin Pylons */}
          <mesh position={[0.48, -0.06, 0]}>
            <boxGeometry args={[0.06, 0.34, 0.24]} />
            <meshStandardMaterial color="#101827" metalness={0.6} roughness={0.3} />
          </mesh>
          <mesh position={[-0.48, -0.06, 0]}>
            <boxGeometry args={[0.06, 0.34, 0.24]} />
            <meshStandardMaterial color="#101827" metalness={0.6} roughness={0.3} />
          </mesh>
          {/* Main Wing Airfoil */}
          <mesh position={[0, 0.12, -0.04]} rotation={[0.08, 0, 0]} castShadow>
            <boxGeometry args={[spec.spoilerStyle === 'blade' ? 1.96 : 1.84, 0.055, 0.34]} />
            <meshStandardMaterial color="#0D121C" metalness={0.7} roughness={0.25} />
          </mesh>
          {/* Endplates */}
          <mesh position={[spec.spoilerStyle === 'blade' ? 0.98 : 0.92, 0.1, -0.04]}>
            <boxGeometry args={[0.04, 0.22, 0.42]} />
            <meshStandardMaterial color={accentColor} metalness={0.5} roughness={0.25} />
          </mesh>
          <mesh position={[spec.spoilerStyle === 'blade' ? -0.98 : -0.92, 0.1, -0.04]}>
            <boxGeometry args={[0.04, 0.22, 0.42]} />
            <meshStandardMaterial color={accentColor} metalness={0.5} roughness={0.25} />
          </mesh>
        </group>
      ) : (
        /* Ducktail Drift Lip */
        <mesh position={[0, 0.72, -2.02]} rotation={[-0.38, 0, 0]} castShadow>
          <boxGeometry args={[1.76, 0.18, 0.26]} />
          <meshStandardMaterial color={bodyColor} metalness={0.7} roughness={0.2} />
        </mesh>
      )}

      {/* Front LED Headlights */}
      <mesh position={[0.64, 0.46, 2.11]}>
        <boxGeometry args={[0.42, 0.09, 0.08]} />
        <meshStandardMaterial
          color="#F2F6FF"
          emissive="#CBE6FF"
          emissiveIntensity={headlightsOn ? 3.5 : 1.2}
        />
      </mesh>
      <mesh position={[-0.64, 0.46, 2.11]}>
        <boxGeometry args={[0.42, 0.09, 0.08]} />
        <meshStandardMaterial
          color="#F2F6FF"
          emissive="#CBE6FF"
          emissiveIntensity={headlightsOn ? 3.5 : 1.2}
        />
      </mesh>

      {/* Rear LED Tail Light Bar */}
      <mesh position={[0, 0.56, -2.14]}>
        <boxGeometry args={[1.74, 0.075, 0.06]} />
        <meshStandardMaterial
          ref={tailMatRef}
          color="#FF1E38"
          emissive="#FF1E38"
          emissiveIntensity={isBraking ? 4.2 : 1.1}
        />
      </mesh>

      {/* Rear Diffuser & Twin Exhausts */}
      <mesh position={[0, 0.25, -2.12]}>
        <boxGeometry args={[1.55, 0.18, 0.12]} />
        <meshStandardMaterial color="#0A0E15" roughness={0.6} />
      </mesh>
      {[-0.42, 0.42].map((ex, i) => (
        <group key={i} position={[ex, 0.24, -2.18]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.07, 0.07, 0.16, 12]} />
            <meshStandardMaterial color="#94A3B8" metalness={0.9} roughness={0.2} />
          </mesh>
          <mesh
            ref={i === 0 ? nitroLeftRef : nitroRightRef}
            visible={nitroActive}
            position={[0, 0, -0.32]}
            rotation={[-Math.PI / 2, 0, 0]}
          >
            <coneGeometry args={[0.09, 0.65, 10]} />
            <meshBasicMaterial color="#168BFF" transparent opacity={0.88} />
          </mesh>
        </group>
      ))}

      {/* 4 Animated Wheels */}
      <WheelAssembly
        position={[0.88, 0.34 - rideLift * 0.4, 1.38]}
        isFront
        isLeft
        steerAngle={steerAngle}
        wheelSpin={wheelSpin}
        rimColor={rimColor}
        accentColor={accentColor}
        knuckleRef={flKnuckle}
        spinRef={flSpin}
      />
      <WheelAssembly
        position={[-0.88, 0.34 - rideLift * 0.4, 1.38]}
        isFront
        isLeft={false}
        steerAngle={steerAngle}
        wheelSpin={wheelSpin}
        rimColor={rimColor}
        accentColor={accentColor}
        knuckleRef={frKnuckle}
        spinRef={frSpin}
      />
      <WheelAssembly
        position={[0.88, 0.34 - rideLift * 0.4, -1.36]}
        isFront={false}
        isLeft
        steerAngle={0}
        wheelSpin={wheelSpin}
        rimColor={rimColor}
        accentColor={accentColor}
        spinRef={rlSpin}
      />
      <WheelAssembly
        position={[-0.88, 0.34 - rideLift * 0.4, -1.36]}
        isFront={false}
        isLeft={false}
        steerAngle={0}
        wheelSpin={wheelSpin}
        rimColor={rimColor}
        accentColor={accentColor}
        spinRef={rrSpin}
      />
    </group>
  );
};
