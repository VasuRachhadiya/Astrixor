import React, { useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, ContactShadows, Environment, Lightformer } from '@react-three/drei';
import { CarModel } from '../vehicles/CarModel';
import { CarSpec } from '../types/game';

interface ShowroomStageProps {
  car: CarSpec;
  bodyColor: string;
  accentColor: string;
  rimColor: string;
  interactive?: boolean;
}

const RotatingCarPedestal: React.FC<ShowroomStageProps> = ({
  car,
  bodyColor,
  accentColor,
  rimColor,
  interactive,
}) => {
  const groupRef = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (groupRef.current && !interactive) {
      groupRef.current.rotation.y += dt * 0.28;
    }
  });

  return (
    <group ref={groupRef}>
      <CarModel
        spec={car}
        bodyColor={bodyColor}
        accentColor={accentColor}
        rimColor={rimColor}
        steerAngle={0.22}
        headlightsOn
      />
      {/* Illuminated Turntable Ring */}
      <mesh position={[0, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.75, 2.95, 64]} />
        <meshBasicMaterial color="#168BFF" transparent opacity={0.75} />
      </mesh>
      <mesh position={[0, -0.04, 0]}>
        <cylinderGeometry args={[3.1, 3.3, 0.08, 48]} />
        <meshStandardMaterial color="#101827" metalness={0.8} roughness={0.25} />
      </mesh>
    </group>
  );
};

export const ShowroomStage: React.FC<ShowroomStageProps> = ({
  car,
  bodyColor,
  accentColor,
  rimColor,
  interactive = false,
}) => {
  return (
    <Canvas
      shadows
      dpr={[1, 1.75]}
      camera={{ position: interactive ? [4.4, 2.0, 4.6] : [4.6, 1.85, 5.2], fov: 42 }}
      gl={{ antialias: true }}
    >
      <color attach="background" args={['#080B12']} />
      <fog attach="fog" args={['#080B12', 12, 34]} />

      {/* Local Procedural Studio Reflections for Clearcoat Car Paint & Glass */}
      <Environment resolution={256} frames={1}>
        <Lightformer form="rect" intensity={3.2} position={[0, 7, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[12, 5, 1]} color="#F2F6FF" />
        <Lightformer form="rect" intensity={2.4} position={[-7, 3, 4]} rotation={[0, Math.PI / 2, 0]} scale={[10, 3, 1]} color="#168BFF" />
        <Lightformer form="rect" intensity={2.0} position={[7, 3, -3]} rotation={[0, -Math.PI / 2, 0]} scale={[10, 3, 1]} color="#93C5FD" />
        <Lightformer form="ring" intensity={1.8} position={[0, 4, -8]} scale={5} color="#FFFFFF" />
      </Environment>

      <ambientLight intensity={1.15} color="#DCE9FF" />
      <hemisphereLight args={['#8FC5FF', '#141B29', 0.9]} />
      <directionalLight position={[6, 9, 5]} intensity={2.8} color="#F2F6FF" castShadow />
      <directionalLight position={[-6, 5, 4]} intensity={1.4} color="#60A5FA" />
      <pointLight position={[-5, 3, -4]} intensity={28} color="#168BFF" distance={22} />
      <pointLight position={[4, 2.5, -5]} intensity={16} color="#93C5FD" distance={20} />

      <RotatingCarPedestal
        car={car}
        bodyColor={bodyColor}
        accentColor={accentColor}
        rimColor={rimColor}
        interactive={interactive}
      />

      {/* Reflective Dark Showroom Floor */}
      <mesh position={[0, -0.08, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[50, 50]} />
        <meshStandardMaterial color="#0A0E17" metalness={0.65} roughness={0.28} />
      </mesh>

      <ContactShadows position={[0, 0.01, 0]} opacity={0.55} scale={12} blur={2.2} far={4} />

      {interactive && (
        <OrbitControls
          enablePan={false}
          minDistance={3.4}
          maxDistance={8.5}
          minPolarAngle={0.25}
          maxPolarAngle={Math.PI / 2 - 0.08}
          autoRotate
          autoRotateSpeed={0.9}
        />
      )}
    </Canvas>
  );
};
