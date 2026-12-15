import React, { useEffect, useState } from 'react';
import { AstrixorLogo } from '../components/AstrixorLogo';
import { RACING_EVENTS } from '../data/events';
import { useGameStore } from '../store/gameStore';

const LOADING_PHASES = [
  'INITIALIZING RAPIER 3D PHYSICS ENGINE',
  'GENERATING 360° CONNECTED ROAD NETWORK',
  'CALIBRATING VEHICLE SUSPENSION & TELEMETRY',
  'ASTRIXOR SYSTEMS ONLINE',
];

export const LoadingScreen: React.FC = () => {
  const setScreen = useGameStore((s) => s.setScreen);
  const [progress, setProgress] = useState(0);
  const [phaseIdx, setPhaseIdx] = useState(0);

  useEffect(() => {
    let mounted = true;
    let rapierReady = false;

    // Pre-initialize Rapier WASM so gameplay starts instantaneously
    import('@dimforge/rapier3d-compat')
      .then((RAPIER) => RAPIER.init())
      .then(() => {
        rapierReady = true;
      })
      .catch(() => {
        rapierReady = true;
      });

    const start = performance.now();
    const timer = window.setInterval(() => {
      if (!mounted) return;
      const elapsed = performance.now() - start;
      if (elapsed > 2600) rapierReady = true;
      const target = rapierReady ? Math.min(100, (elapsed / 1400) * 100) : Math.min(82, (elapsed / 1400) * 82);
      setProgress(Math.round(target));

      if (target < 32) setPhaseIdx(0);
      else if (target < 65) setPhaseIdx(1);
      else if (target < 95) setPhaseIdx(2);
      else setPhaseIdx(3);

      if (target >= 100 && rapierReady) {
        window.clearInterval(timer);
        window.setTimeout(() => {
          if (!mounted) return;
          const params = new URLSearchParams(window.location.search);
          const rawRoom = params.get('room');
          const sanitizedRoom = rawRoom
            ? rawRoom.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 24)
            : '';
          if (sanitizedRoom) {
            const inviteMode = params.get('mode') === 'race' ? 'race' : 'free_roam';
            const rawEvent = params.get('event');
            const validEvent = RACING_EVENTS.find((e) => e.id === rawEvent)?.id;
            const st = useGameStore.getState();
            st.setMultiplayerPatch({
              roomCode: sanitizedRoom,
              mode: inviteMode,
              ...(validEvent ? { eventId: validEvent } : {}),
            });
            setScreen('multiplayer');
          } else {
            setScreen('menu');
          }
        }, 280);
      }
    }, 35);

    return () => {
      mounted = false;
      window.clearInterval(timer);
    };
  }, [setScreen]);

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'radial-gradient(circle at 50% 38%, #101827 0%, #080B12 70%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '32px',
        zIndex: 50,
      }}
    >
      {/* Subtle geometric background grid */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage:
            'linear-gradient(rgba(22,139,255,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(22,139,255,0.05) 1px, transparent 1px)',
          backgroundSize: '64px 64px',
          pointerEvents: 'none',
        }}
      />

      <div className="animate-in" style={{ position: 'relative', textAlign: 'center', maxWidth: 560, width: '100%' }}>
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 44 }}>
          <AstrixorLogo size="xl" showTagline />
        </div>

        {/* Telemetry Progress Bar */}
        <div
          style={{
            width: '100%',
            height: 6,
            background: '#172030',
            borderRadius: 999,
            overflow: 'hidden',
            border: '1px solid rgba(242,246,255,0.1)',
          }}
        >
          <div
            style={{
              width: `${progress}%`,
              height: '100%',
              background: 'linear-gradient(90deg, #168BFF 0%, #6CC2FF 100%)',
              boxShadow: '0 0 16px rgba(22,139,255,0.8)',
              transition: 'width 0.08s linear',
            }}
          />
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginTop: 14,
            fontSize: '0.82rem',
            letterSpacing: '0.16em',
            color: '#93A4BE',
          }}
        >
          <span className="font-display">{LOADING_PHASES[phaseIdx]}</span>
          <span className="font-mono-num" style={{ color: '#168BFF', fontWeight: 700 }}>
            {progress}%
          </span>
        </div>
      </div>
    </div>
  );
};
