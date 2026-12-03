import React, { useMemo, useRef } from 'react';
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
  simplified?: boolean;
  driveVisualsRef?: React.MutableRefObject<CarDriveVisuals>;
}

const GEOMETRY_CACHE = new Map<CarSpec['bodyStyle'], ReturnType<typeof createCarGeometries>>();

function getCachedCarGeometries(bodyStyle: CarSpec['bodyStyle']) {
  let cached = GEOMETRY_CACHE.get(bodyStyle);
  if (!cached) {
    cached = createCarGeometries(bodyStyle);
    GEOMETRY_CACHE.set(bodyStyle, cached);
  }
  return cached;
}

/**
 * Shared procedural geometries for sculpted supercar/GT bodywork and rounded performance tires.
 */
function createCarGeometries(bodyStyle: CarSpec['bodyStyle']) {
  const isHyper = bodyStyle === 'hypercar';
  const isRally = bodyStyle === 'rally';
  const isDrift = bodyStyle === 'drift';

  // 1. Main sculpted aerodynamic lower body profile (Shape X -> Car +Z forward, Shape Y -> +Y up)
  const bodyShape = new THREE.Shape();
  const noseY = isRally ? 0.34 : 0.25;
  const hoodPeakY = isHyper ? 0.62 : isRally ? 0.72 : 0.66;
  const haunchY = isHyper ? 0.78 : isRally ? 0.84 : 0.77;

  bodyShape.moveTo(-2.14, 0.26); // Rear diffuser bottom
  bodyShape.lineTo(2.16, 0.21);  // Undertray to front splitter
  bodyShape.quadraticCurveTo(2.28, 0.24, 2.24, noseY + 0.14); // Front bumper lip
  bodyShape.quadraticCurveTo(2.1, hoodPeakY - 0.06, 1.48, hoodPeakY); // Sloped nose over front axle
  bodyShape.quadraticCurveTo(1.02, hoodPeakY + 0.02, 0.78, hoodPeakY - 0.01); // Hood cowl
  bodyShape.lineTo(-0.35, haunchY - 0.05); // Beltline
  bodyShape.quadraticCurveTo(-1.25, haunchY + 0.04, -1.96, haunchY - 0.04); // Muscular rear haunch
  bodyShape.quadraticCurveTo(-2.22, haunchY - 0.12, -2.18, 0.42); // Kammback rear fascia
  bodyShape.closePath();

  const mainBodyGeo = new THREE.ExtrudeGeometry(bodyShape, {
    depth: isDrift ? 1.62 : 1.54,
    bevelEnabled: true,
    bevelThickness: 0.17,
    bevelSize: 0.1,
    bevelSegments: 4,
    curveSegments: 16,
  });
  mainBodyGeo.translate(0, 0, -(isDrift ? 1.62 : 1.54) * 0.5);
  mainBodyGeo.rotateY(-Math.PI / 2);
  mainBodyGeo.computeVertexNormals();

  // 2. Curved teardrop glass canopy / greenhouse
  const cabinShape = new THREE.Shape();
  const roofY = isHyper ? 1.07 : isRally ? 1.18 : 1.11;
  cabinShape.moveTo(-1.54, 0.66);
  cabinShape.lineTo(0.92, 0.63);
  cabinShape.quadraticCurveTo(0.55, roofY - 0.03, 0.18, roofY); // Raked windshield
  cabinShape.quadraticCurveTo(-0.35, roofY + 0.03, -0.78, roofY - 0.04); // Curved roof arc
  cabinShape.quadraticCurveTo(-1.18, roofY - 0.14, -1.54, 0.66); // Fastback rear glass
  cabinShape.closePath();

  const cabinGeo = new THREE.ExtrudeGeometry(cabinShape, {
    depth: 1.18,
    bevelEnabled: true,
    bevelThickness: 0.11,
    bevelSize: 0.06,
    bevelSegments: 4,
    curveSegments: 16,
  });
  cabinGeo.translate(0, 0, -0.59);
  cabinGeo.rotateY(-Math.PI / 2);
  cabinGeo.computeVertexNormals();

  // 3. Roof paint cap
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-0.78, roofY - 0.02);
  roofShape.quadraticCurveTo(-0.3, roofY + 0.045, 0.2, roofY + 0.005);
  roofShape.lineTo(0.14, roofY - 0.04);
  roofShape.lineTo(-0.72, roofY - 0.05);
  roofShape.closePath();

  const roofGeo = new THREE.ExtrudeGeometry(roofShape, {
    depth: 1.04,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.03,
    bevelSegments: 3,
    curveSegments: 12,
  });
  roofGeo.translate(0, 0, -0.52);
  roofGeo.rotateY(-Math.PI / 2);
  roofGeo.computeVertexNormals();

  // 4. Sculpted flared fenders / side pods (left & right)
  const fenderShape = new THREE.Shape();
  fenderShape.moveTo(-1.95, 0.3);
  fenderShape.lineTo(1.92, 0.28);
  fenderShape.quadraticCurveTo(1.78, 0.64, 1.38, 0.66); // Front arch peak
  fenderShape.quadraticCurveTo(0.95, 0.6, 0.72, 0.56);
  fenderShape.lineTo(-0.62, 0.6);
  fenderShape.quadraticCurveTo(-1.26, 0.75, -1.65, 0.71); // Rear haunch swell
  fenderShape.quadraticCurveTo(-1.98, 0.62, -1.95, 0.3);
  fenderShape.closePath();

  const fenderGeo = new THREE.ExtrudeGeometry(fenderShape, {
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.05,
    bevelSegments: 3,
    curveSegments: 14,
  });
  fenderGeo.translate(0, 0, -0.12);
  fenderGeo.rotateY(-Math.PI / 2);
  fenderGeo.computeVertexNormals();

  // 5. Realistic curved tire tread + rounded sidewall via LatheGeometry
  const tirePts: THREE.Vector2[] = [
    new THREE.Vector2(0.22, -0.135),
    new THREE.Vector2(0.30, -0.148),
    new THREE.Vector2(0.352, -0.125),
    new THREE.Vector2(0.36, 0),
    new THREE.Vector2(0.352, 0.125),
    new THREE.Vector2(0.30, 0.148),
    new THREE.Vector2(0.22, 0.135),
  ];
  const tireGeo = new THREE.LatheGeometry(tirePts, 28);
  tireGeo.rotateZ(Math.PI / 2);
  tireGeo.computeVertexNormals();

  return { mainBodyGeo, cabinGeo, roofGeo, fenderGeo, tireGeo };
}

const WheelAssembly: React.FC<{
  position: [number, number, number];
  isFront: boolean;
  isLeft: boolean;
  steerAngle: number;
  wheelSpin: number;
  rimColor: string;
  accentColor: string;
  tireGeo: THREE.BufferGeometry;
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
  tireGeo,
  knuckleRef,
  spinRef,
}) => {
  const outerSign = isLeft ? 1 : -1;

  return (
    <group ref={knuckleRef} position={position} rotation={[0, isFront ? steerAngle : 0, 0]}>
      {/* Painted Brembo-style Brake Caliper */}
      <mesh position={[outerSign * 0.04, 0.06, -0.15]} rotation={[0.35, 0, 0]}>
        <boxGeometry args={[0.09, 0.16, 0.12]} />
        <meshPhysicalMaterial color={accentColor} clearcoat={0.8} metalness={0.5} roughness={0.25} />
      </mesh>

      {/* Rotating Tire + Concave 10-Spoke Alloy Wheel */}
      <group ref={spinRef} rotation={[wheelSpin, 0, 0]}>
        {/* Sculpted Rounded Rubber Tire */}
        <mesh geometry={tireGeo} castShadow>
          <meshStandardMaterial color="#13161D" roughness={0.82} metalness={0.08} />
        </mesh>

        {/* Outer Alloy Rim Barrel */}
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.235, 0.235, 0.27, 24, 1, true]} />
          <meshStandardMaterial color={rimColor} metalness={0.88} roughness={0.18} side={THREE.DoubleSide} />
        </mesh>

        {/* Drilled Metallic Brake Rotor */}
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.185, 0.185, 0.04, 22]} />
          <meshStandardMaterial color="#64748B" metalness={0.85} roughness={0.32} />
        </mesh>

        {/* 5 Twin-Spoke Y-Alloy Spokes */}
        {[0, 1, 2, 3, 4].map((idx) => {
          const ang = idx * ((Math.PI * 2) / 5);
          return (
            <group key={idx} rotation={[ang, 0, 0]}>
              <mesh position={[outerSign * 0.115, 0.11, 0.025]} rotation={[0.18, 0, outerSign * -0.16]}>
                <boxGeometry args={[0.028, 0.22, 0.026]} />
                <meshStandardMaterial color={rimColor} metalness={0.92} roughness={0.16} />
              </mesh>
              <mesh position={[outerSign * 0.115, 0.11, -0.025]} rotation={[-0.18, 0, outerSign * -0.16]}>
                <boxGeometry args={[0.028, 0.22, 0.026]} />
                <meshStandardMaterial color={rimColor} metalness={0.92} roughness={0.16} />
              </mesh>
            </group>
          );
        })}

        {/* Center Lock Hub Nut */}
        <mesh rotation={[0, 0, Math.PI / 2]} position={[outerSign * 0.11, 0, 0]}>
          <cylinderGeometry args={[0.055, 0.062, 0.05, 16]} />
          <meshStandardMaterial color={accentColor} metalness={0.8} roughness={0.2} />
        </mesh>
      </group>
    </group>
  );
};

/**
 * Realistic sculpted 3D supercar / GT / drift / rally vehicle with clearcoat paint,
 * curved glass canopy, flared fenders, LED light signatures, and animated wheels.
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
  simplified = false,
  driveVisualsRef,
}) => {
  const isRally = spec.bodyStyle === 'rally';
  const isDrift = spec.bodyStyle === 'drift';
  const rideLift = isRally ? 0.08 : 0;

  const geos = useMemo(() => getCachedCarGeometries(spec.bodyStyle), [spec.bodyStyle]);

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
      tailMatRef.current.emissiveIntensity = v.isBraking ? 4.8 : 1.3;
    }
    if (nitroLeftRef.current) nitroLeftRef.current.visible = v.nitroActive;
    if (nitroRightRef.current) nitroRightRef.current.visible = v.nitroActive;
  });

  const fenderX = isDrift ? 0.87 : 0.82;
  const wheelX = isDrift ? 0.94 : 0.89;

  // Lightweight LOD for AI traffic & opponent cars (5 draw calls instead of 28)
  if (simplified) {
    return (
      <group position={[0, rideLift, 0]}>
        <mesh geometry={geos.mainBodyGeo}>
          <meshStandardMaterial color={bodyColor} metalness={0.55} roughness={0.32} />
        </mesh>
        <mesh geometry={geos.cabinGeo}>
          <meshStandardMaterial color="#0A101C" metalness={0.7} roughness={0.18} />
        </mesh>
        <mesh position={[0, 0.6, -2.23]}>
          <boxGeometry args={[1.65, 0.07, 0.06]} />
          <meshStandardMaterial color="#FF1E38" emissive="#FF1E38" emissiveIntensity={1.6} />
        </mesh>
        <mesh position={[0, 0.46, 2.26]}>
          <boxGeometry args={[1.55, 0.06, 0.06]} />
          <meshStandardMaterial
            color="#F2F6FF"
            emissive="#D8EEFF"
            emissiveIntensity={headlightsOn ? 2.4 : 0.8}
          />
        </mesh>
        {[
          [wheelX, 0.35, 1.4],
          [-wheelX, 0.35, 1.4],
          [wheelX, 0.35, -1.36],
          [-wheelX, 0.35, -1.36],
        ].map((wp, idx) => (
          <mesh key={idx} geometry={geos.tireGeo} position={wp as [number, number, number]}>
            <meshStandardMaterial color="#141820" roughness={0.85} />
          </mesh>
        ))}
      </group>
    );
  }

  return (
    <group position={[0, rideLift, 0]}>
      {/* Main Sculpted Clearcoat Body */}
      <mesh geometry={geos.mainBodyGeo} castShadow receiveShadow>
        <meshPhysicalMaterial
          color={bodyColor}
          metalness={0.72}
          roughness={0.2}
          clearcoat={1.0}
          clearcoatRoughness={0.07}
          envMapIntensity={1.5}
        />
      </mesh>

      {/* Left & Right Flared Sculpted Wheel-Arch Fenders */}
      <mesh geometry={geos.fenderGeo} position={[fenderX, 0, 0]} castShadow receiveShadow>
        <meshPhysicalMaterial
          color={bodyColor}
          metalness={0.72}
          roughness={0.2}
          clearcoat={1.0}
          clearcoatRoughness={0.07}
          envMapIntensity={1.5}
        />
      </mesh>
      <mesh geometry={geos.fenderGeo} position={[-fenderX, 0, 0]} castShadow receiveShadow>
        <meshPhysicalMaterial
          color={bodyColor}
          metalness={0.72}
          roughness={0.2}
          clearcoat={1.0}
          clearcoatRoughness={0.07}
          envMapIntensity={1.5}
        />
      </mesh>

      {/* Curved Panoramic Glass Canopy */}
      <mesh geometry={geos.cabinGeo} castShadow>
        <meshPhysicalMaterial
          color="#090F1A"
          metalness={0.2}
          roughness={0.05}
          clearcoat={1.0}
          clearcoatRoughness={0.03}
          reflectivity={1.0}
          envMapIntensity={1.8}
        />
      </mesh>

      {/* Painted Roof Cap */}
      <mesh geometry={geos.roofGeo} castShadow>
        <meshPhysicalMaterial
          color={bodyColor}
          metalness={0.75}
          roughness={0.18}
          clearcoat={1.0}
          clearcoatRoughness={0.06}
          envMapIntensity={1.5}
        />
      </mesh>

      {/* Dark Carbon Lower Aero Skirt & Diffuser Floor */}
      <mesh position={[0, 0.18, 0.02]}>
        <boxGeometry args={[isDrift ? 1.98 : 1.9, 0.07, 4.38]} />
        <meshStandardMaterial color="#0A0D14" roughness={0.48} metalness={0.35} />
      </mesh>

      {/* Sculpted Front Carbon Splitter + Accent Lip */}
      <mesh position={[0, 0.16, 2.2]} rotation={[0.04, 0, 0]} castShadow>
        <boxGeometry args={[1.92, 0.05, 0.36]} />
        <meshStandardMaterial color="#0B0F18" roughness={0.42} metalness={0.45} />
      </mesh>
      <mesh position={[0, 0.165, 2.38]}>
        <boxGeometry args={[1.82, 0.028, 0.035]} />
        <meshStandardMaterial color={accentColor} emissive={accentColor} emissiveIntensity={0.65} />
      </mesh>

      {/* Recessed Front Grille Intake */}
      <mesh position={[0, 0.3, 2.26]} rotation={[0.18, 0, 0]}>
        <boxGeometry args={[1.28, 0.18, 0.08]} />
        <meshStandardMaterial color="#06080D" roughness={0.75} metalness={0.3} />
      </mesh>

      {/* Twin Hood Racing Accent Striping */}
      <mesh position={[0.16, 0.715, 1.48]} rotation={[0.1, 0, 0]}>
        <boxGeometry args={[0.11, 0.014, 1.12]} />
        <meshPhysicalMaterial color={accentColor} clearcoat={1.0} roughness={0.18} />
      </mesh>
      <mesh position={[-0.16, 0.715, 1.48]} rotation={[0.1, 0, 0]}>
        <boxGeometry args={[0.11, 0.014, 1.12]} />
        <meshPhysicalMaterial color={accentColor} clearcoat={1.0} roughness={0.18} />
      </mesh>

      {/* Side Aero Intake Channels & Accent Blades */}
      <mesh position={[wheelX + 0.02, 0.44, -0.35]}>
        <boxGeometry args={[0.05, 0.24, 0.85]} />
        <meshStandardMaterial color="#070A10" roughness={0.6} />
      </mesh>
      <mesh position={[-(wheelX + 0.02), 0.44, -0.35]}>
        <boxGeometry args={[0.05, 0.24, 0.85]} />
        <meshStandardMaterial color="#070A10" roughness={0.6} />
      </mesh>
      <mesh position={[wheelX + 0.04, 0.26, 0.0]}>
        <boxGeometry args={[0.035, 0.045, 1.85]} />
        <meshStandardMaterial color={accentColor} emissive={accentColor} emissiveIntensity={0.35} />
      </mesh>
      <mesh position={[-(wheelX + 0.04), 0.26, 0.0]}>
        <boxGeometry args={[0.035, 0.045, 1.85]} />
        <meshStandardMaterial color={accentColor} emissive={accentColor} emissiveIntensity={0.35} />
      </mesh>

      {/* Aerodynamic Wing Mirrors */}
      <group position={[0.88, 0.76, 0.54]} rotation={[0, -0.2, 0.1]}>
        <mesh>
          <boxGeometry args={[0.22, 0.075, 0.13]} />
          <meshPhysicalMaterial color={accentColor} clearcoat={1.0} metalness={0.6} roughness={0.2} />
        </mesh>
      </group>
      <group position={[-0.88, 0.76, 0.54]} rotation={[0, 0.2, -0.1]}>
        <mesh>
          <boxGeometry args={[0.22, 0.075, 0.13]} />
          <meshPhysicalMaterial color={accentColor} clearcoat={1.0} metalness={0.6} roughness={0.2} />
        </mesh>
      </group>

      {/* Roof Air Scoop for Hypercar / Rally */}
      {(spec.bodyStyle === 'hypercar' || spec.bodyStyle === 'rally') && (
        <mesh position={[0, 1.15, -0.32]} rotation={[-0.08, 0, 0]}>
          <boxGeometry args={[0.28, 0.09, 0.62]} />
          <meshStandardMaterial color="#0A0E16" metalness={0.6} roughness={0.28} />
        </mesh>
      )}

      {/* Angled LED Headlight Signatures & DRL Blades */}
      {[1, -1].map((side) => (
        <group key={side} position={[side * 0.63, 0.47, 2.27]} rotation={[0.24, side * 0.18, side * -0.06]}>
          {/* Dark Projector Housing */}
          <mesh>
            <boxGeometry args={[0.42, 0.095, 0.14]} />
            <meshStandardMaterial color="#070A10" roughness={0.2} metalness={0.8} />
          </mesh>
          {/* LED Light Blade */}
          <mesh position={[0, -0.015, 0.065]}>
            <boxGeometry args={[0.4, 0.036, 0.035]} />
            <meshStandardMaterial
              color="#F2F6FF"
              emissive="#D8EEFF"
              emissiveIntensity={headlightsOn ? 4.4 : 1.8}
            />
          </mesh>
          {/* Accent Corner Brow */}
          <mesh position={[side * 0.12, 0.03, 0.062]}>
            <boxGeometry args={[0.16, 0.022, 0.035]} />
            <meshStandardMaterial color={accentColor} emissive={accentColor} emissiveIntensity={1.8} />
          </mesh>
        </group>
      ))}

      {/* Full-Width Rear OLED Tail Light Bar */}
      <mesh position={[0, 0.6, -2.23]}>
        <boxGeometry args={[1.68, 0.065, 0.06]} />
        <meshStandardMaterial
          ref={tailMatRef}
          color="#FF1E38"
          emissive="#FF1E38"
          emissiveIntensity={isBraking ? 4.6 : 1.3}
        />
      </mesh>
      {/* Rear Dark Fascia Mesh */}
      <mesh position={[0, 0.44, -2.22]}>
        <boxGeometry args={[1.64, 0.24, 0.05]} />
        <meshStandardMaterial color="#090C12" roughness={0.65} />
      </mesh>

      {/* Rear Carbon Diffuser Fins & Quad Titanium Exhausts */}
      {[-0.45, -0.15, 0.15, 0.45].map((fx, i) => (
        <mesh key={i} position={[fx, 0.21, -2.2]}>
          <boxGeometry args={[0.04, 0.14, 0.22]} />
          <meshStandardMaterial color="#0A0E16" roughness={0.45} />
        </mesh>
      ))}
      {[-0.58, -0.4, 0.4, 0.58].map((ex, i) => (
        <group key={i} position={[ex, 0.26, -2.24]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.062, 0.062, 0.14, 16]} />
            <meshStandardMaterial color="#CBD5E1" metalness={0.92} roughness={0.18} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.02]}>
            <cylinderGeometry args={[0.046, 0.046, 0.12, 12]} />
            <meshStandardMaterial color="#05070B" />
          </mesh>
        </group>
      ))}
      {/* Twin Nitro Exhaust Afterburners */}
      {[-0.49, 0.49].map((nx, i) => (
        <mesh
          key={i}
          ref={i === 0 ? nitroLeftRef : nitroRightRef}
          visible={nitroActive}
          position={[nx, 0.26, -2.56]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <coneGeometry args={[0.11, 0.72, 12]} />
          <meshBasicMaterial color="#168BFF" transparent opacity={0.88} />
        </mesh>
      ))}

      {/* Sculpted Rear Spoiler Variants */}
      {spec.spoilerStyle !== 'ducktail' ? (
        <group position={[0, 0.9, -2.02]}>
          {/* Swan-Neck Aero Pylons */}
          <mesh position={[0.48, -0.07, 0.06]} rotation={[-0.22, 0, 0]}>
            <boxGeometry args={[0.045, 0.34, 0.22]} />
            <meshStandardMaterial color="#0E1420" metalness={0.65} roughness={0.28} />
          </mesh>
          <mesh position={[-0.48, -0.07, 0.06]} rotation={[-0.22, 0, 0]}>
            <boxGeometry args={[0.045, 0.34, 0.22]} />
            <meshStandardMaterial color="#0E1420" metalness={0.65} roughness={0.28} />
          </mesh>
          {/* Main Carbon Airfoil */}
          <mesh position={[0, 0.1, -0.04]} rotation={[0.09, 0, 0]} castShadow>
            <boxGeometry args={[spec.spoilerStyle === 'blade' ? 1.98 : 1.86, 0.048, 0.32]} />
            <meshPhysicalMaterial color="#0B0F18" clearcoat={0.8} metalness={0.55} roughness={0.25} />
          </mesh>
          {/* Sculpted Endplates */}
          <mesh position={[spec.spoilerStyle === 'blade' ? 0.99 : 0.93, 0.08, -0.04]}>
            <boxGeometry args={[0.035, 0.2, 0.4]} />
            <meshPhysicalMaterial color={accentColor} clearcoat={0.9} metalness={0.5} roughness={0.25} />
          </mesh>
          <mesh position={[spec.spoilerStyle === 'blade' ? -0.99 : -0.93, 0.08, -0.04]}>
            <boxGeometry args={[0.035, 0.2, 0.4]} />
            <meshPhysicalMaterial color={accentColor} clearcoat={0.9} metalness={0.5} roughness={0.25} />
          </mesh>
        </group>
      ) : (
        <mesh position={[0, 0.78, -2.08]} rotation={[-0.42, 0, 0]} castShadow>
          <boxGeometry args={[1.76, 0.16, 0.24]} />
          <meshPhysicalMaterial color={bodyColor} clearcoat={1.0} metalness={0.72} roughness={0.2} />
        </mesh>
      )}

      {/* 4 Animated Wheels with Rounded Tire Profiles */}
      <WheelAssembly
        position={[wheelX, 0.35 - rideLift * 0.4, 1.4]}
        isFront
        isLeft
        steerAngle={steerAngle}
        wheelSpin={wheelSpin}
        rimColor={rimColor}
        accentColor={accentColor}
        tireGeo={geos.tireGeo}
        knuckleRef={flKnuckle}
        spinRef={flSpin}
      />
      <WheelAssembly
        position={[-wheelX, 0.35 - rideLift * 0.4, 1.4]}
        isFront
        isLeft={false}
        steerAngle={steerAngle}
        wheelSpin={wheelSpin}
        rimColor={rimColor}
        accentColor={accentColor}
        tireGeo={geos.tireGeo}
        knuckleRef={frKnuckle}
        spinRef={frSpin}
      />
      <WheelAssembly
        position={[wheelX, 0.35 - rideLift * 0.4, -1.36]}
        isFront={false}
        isLeft
        steerAngle={0}
        wheelSpin={wheelSpin}
        rimColor={rimColor}
        accentColor={accentColor}
        tireGeo={geos.tireGeo}
        spinRef={rlSpin}
      />
      <WheelAssembly
        position={[-wheelX, 0.35 - rideLift * 0.4, -1.36]}
        isFront={false}
        isLeft={false}
        steerAngle={0}
        wheelSpin={wheelSpin}
        rimColor={rimColor}
        accentColor={accentColor}
        tireGeo={geos.tireGeo}
        spinRef={rrSpin}
      />
    </group>
  );
};
