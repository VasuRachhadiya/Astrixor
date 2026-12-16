import React, { Suspense, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import { Physics } from '@react-three/rapier';
import { useGameStore } from '../store/gameStore';
import { OpenWorld } from './OpenWorld';
import { Atmosphere } from './Atmosphere';
import { PlayerCar } from '../vehicles/PlayerCar';
import { RaceAndTrafficManager } from './RaceAndTrafficManager';
import { RemotePlayers } from '../multiplayer/RemotePlayers';
import { isMobilePortraitViewport, isTouchDevice } from '../vehicles/touchInput';

export const GameCanvas: React.FC = () => {
  const settings = useGameStore((s) => s.settings);
  const paused = useGameStore((s) => s.paused);
  const playerPosRef = useRef(new THREE.Vector3(0, 3, -980));
  const playerYawRef = useRef(Math.PI / 2);
  const [controlsLocked, setControlsLocked] = useState(false);
  const [portraitBlocked, setPortraitBlocked] = useState<boolean>(() => isMobilePortraitViewport());

  useEffect(() => {
    const sync = () => setPortraitBlocked(isMobilePortraitViewport());
    window.addEventListener('resize', sync);
    window.addEventListener('orientationchange', sync);
    return () => {
      window.removeEventListener('resize', sync);
      window.removeEventListener('orientationchange', sync);
    };
  }, []);

  const isMobile = typeof window !== 'undefined' && (isTouchDevice() || window.innerWidth <= 900);
  const effectiveQuality = isMobile && settings.graphicsQuality === 'high' ? 'medium' : settings.graphicsQuality;

  return (
    <div style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', touchAction: 'none' }}>
      <Canvas
        shadows={effectiveQuality === 'high'}
        dpr={isMobile ? [1, 1.25] : effectiveQuality === 'high' ? [1, 1.5] : [1, 1.15]}
        camera={{ fov: 60, near: 0.25, far: 1800, position: [0, 6, -990] }}
        gl={{
          antialias: !isMobile && effectiveQuality !== 'low',
          powerPreference: 'high-performance',
        }}
      >
        <Atmosphere
          weather={settings.weather}
          quality={effectiveQuality}
          playerPosRef={playerPosRef}
        />
        <Suspense fallback={null}>
          <Physics gravity={[0, -20, 0]} timeStep={1 / 60} interpolate paused={paused || portraitBlocked}>
            <OpenWorld weather={settings.weather} quality={effectiveQuality} />
            <PlayerCar
              playerPosRef={playerPosRef}
              playerYawRef={playerYawRef}
              controlsLocked={controlsLocked}
            />
            <RaceAndTrafficManager
              playerPosRef={playerPosRef}
              onControlsLockedChange={setControlsLocked}
            />
            <RemotePlayers playerPosRef={playerPosRef} playerYawRef={playerYawRef} />
          </Physics>
        </Suspense>
      </Canvas>
    </div>
  );
};
