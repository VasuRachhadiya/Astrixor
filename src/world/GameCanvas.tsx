import React, { Suspense, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import { Physics } from '@react-three/rapier';
import { useGameStore } from '../store/gameStore';
import { OpenWorld } from './OpenWorld';
import { Atmosphere } from './Atmosphere';
import { PlayerCar } from '../vehicles/PlayerCar';
import { RaceAndTrafficManager } from './RaceAndTrafficManager';

export const GameCanvas: React.FC = () => {
  const settings = useGameStore((s) => s.settings);
  const paused = useGameStore((s) => s.paused);
  const playerPosRef = useRef(new THREE.Vector3(0, 3, -840));
  const playerYawRef = useRef(Math.PI / 2);
  const [controlsLocked, setControlsLocked] = useState(false);

  return (
    <div style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', touchAction: 'none' }}>
      <Canvas
        shadows={settings.graphicsQuality !== 'low'}
        dpr={settings.graphicsQuality === 'high' ? [1, 1.5] : [1, 1.15]}
        camera={{ fov: 60, near: 0.25, far: 1800, position: [0, 6, -850] }}
        gl={{ antialias: settings.graphicsQuality !== 'low', powerPreference: 'high-performance' }}
      >
        <Atmosphere
          weather={settings.weather}
          quality={settings.graphicsQuality}
          playerPosRef={playerPosRef}
        />
        <Suspense fallback={null}>
          <Physics gravity={[0, -20, 0]} timeStep={1 / 60} paused={paused}>
            <OpenWorld weather={settings.weather} quality={settings.graphicsQuality} />
            <PlayerCar
              playerPosRef={playerPosRef}
              playerYawRef={playerYawRef}
              controlsLocked={controlsLocked}
            />
            <RaceAndTrafficManager
              playerPosRef={playerPosRef}
              onControlsLockedChange={setControlsLocked}
            />
          </Physics>
        </Suspense>
      </Canvas>
    </div>
  );
};
