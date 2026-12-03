import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Sky, Stars, Environment, Lightformer } from '@react-three/drei';
import { WeatherMode } from '../types/game';

interface AtmosphereProps {
  weather: WeatherMode;
  quality: 'low' | 'medium' | 'high';
  playerPosRef: React.MutableRefObject<THREE.Vector3>;
}

export const Atmosphere: React.FC<AtmosphereProps> = ({
  weather,
  quality,
  playerPosRef,
}) => {
  const rainRef = useRef<THREE.Points>(null);

  const rainGeo = useMemo(() => {
    const count = quality === 'low' ? 400 : 1100;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 90;
      positions[i * 3 + 1] = Math.random() * 38;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 90;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geo;
  }, [quality]);

  useFrame((_, dt) => {
    if (weather === 'rain' && rainRef.current) {
      const p = playerPosRef.current;
      rainRef.current.position.set(p.x, p.y, p.z);
      const attr = rainRef.current.geometry.attributes.position as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      for (let i = 0; i < attr.count; i++) {
        arr[i * 3 + 1] -= dt * 36;
        if (arr[i * 3 + 1] < -2) {
          arr[i * 3 + 1] = 36;
        }
      }
      attr.needsUpdate = true;
    }
  });

  const config = useMemo(() => {
    switch (weather) {
      case 'sunset':
        return {
          bg: '#1E1B2E',
          fogColor: '#C2744E',
          fogNear: 140,
          fogFar: 620,
          sunPos: [-120, 26, 180] as [number, number, number],
          sunColor: '#FF9E64',
          sunIntensity: 2.2,
          ambient: 0.75,
        };
      case 'night':
        return {
          bg: '#080D1A',
          fogColor: '#0A1120',
          fogNear: 120,
          fogFar: 520,
          sunPos: [-80, 90, -100] as [number, number, number],
          sunColor: '#7DB5FF',
          sunIntensity: 0.95,
          ambient: 0.62,
        };
      case 'rain':
        return {
          bg: '#151E2B',
          fogColor: '#222F3F',
          fogNear: 75,
          fogFar: 380,
          sunPos: [60, 80, 50] as [number, number, number],
          sunColor: '#B8CBE0',
          sunIntensity: 1.0,
          ambient: 0.62,
        };
      case 'clear':
      default:
        return {
          bg: '#5B9BD5',
          fogColor: '#8FBCE6',
          fogNear: 180,
          fogFar: 720,
          sunPos: [140, 110, -90] as [number, number, number],
          sunColor: '#FFF7E8',
          sunIntensity: 2.4,
          ambient: 0.88,
        };
    }
  }, [weather]);

  return (
    <>
      <color attach="background" args={[config.bg]} />
      <fog attach="fog" args={[config.fogColor, config.fogNear, config.fogFar]} />

      {/* Local Procedural Sky/Horizon Reflections for Realistic Car Clearcoat */}
      <Environment resolution={128} frames={1}>
        <Lightformer
          form="rect"
          intensity={weather === 'night' ? 1.4 : 2.6}
          position={[0, 12, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[30, 30, 1]}
          color={weather === 'sunset' ? '#FFB07A' : weather === 'night' ? '#3B82F6' : '#E0F2FE'}
        />
        <Lightformer
          form="rect"
          intensity={1.6}
          position={[0, 2, 16]}
          rotation={[0, Math.PI, 0]}
          scale={[24, 4, 1]}
          color={weather === 'night' ? '#168BFF' : '#FFFFFF'}
        />
      </Environment>

      {weather === 'clear' && (
        <Sky sunPosition={config.sunPos} turbidity={4} rayleigh={1.4} mieCoefficient={0.005} />
      )}
      {weather === 'sunset' && (
        <Sky sunPosition={config.sunPos} turbidity={9} rayleigh={3.2} mieCoefficient={0.012} />
      )}
      {weather === 'night' && (
        <Stars radius={320} depth={80} count={2500} factor={4} saturation={0.2} fade />
      )}

      <ambientLight intensity={config.ambient} color="#D8E6FF" />
      <hemisphereLight
        args={[weather === 'night' ? '#1E3A5F' : '#BCE0FF', '#1C2331', weather === 'night' ? 0.35 : 0.65]}
      />
      <directionalLight
        position={config.sunPos}
        intensity={config.sunIntensity}
        color={config.sunColor}
        castShadow={quality !== 'low'}
        shadow-mapSize-width={quality === 'high' ? 2048 : 1024}
        shadow-mapSize-height={quality === 'high' ? 2048 : 1024}
        shadow-camera-near={10}
        shadow-camera-far={650}
        shadow-camera-left={-260}
        shadow-camera-right={260}
        shadow-camera-top={260}
        shadow-camera-bottom={-260}
      />

      {weather === 'rain' && (
        <points ref={rainRef} geometry={rainGeo}>
          <pointsMaterial color="#A8CEFF" size={0.32} transparent opacity={0.62} />
        </points>
      )}
    </>
  );
};
