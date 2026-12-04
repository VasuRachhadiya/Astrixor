import React from 'react';
import { Camera, Home, Play, RotateCcw, Settings, Wrench } from 'lucide-react';
import { AstrixorLogo } from './AstrixorLogo';
import { useGameStore } from '../store/gameStore';
import { soundEngine } from '../audio/soundEngine';
import { multiplayerClient } from '../multiplayer/multiplayerClient';

export const PauseMenu: React.FC = () => {
  const paused = useGameStore((s) => s.paused);
  const setPaused = useGameStore((s) => s.setPaused);
  const restartSession = useGameStore((s) => s.restartSession);
  const cycleCamera = useGameStore((s) => s.cycleCamera);
  const cameraMode = useGameStore((s) => s.cameraMode);
  const setScreen = useGameStore((s) => s.setScreen);
  const activeEvent = useGameStore((s) => s.activeEvent);

  if (!paused) return null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 40,
        background: 'rgba(8, 11, 18, 0.78)',
        backdropFilter: 'blur(12px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <div
        className="glass-panel animate-in"
        style={{
          width: '100%',
          maxWidth: 420,
          padding: 32,
          borderRadius: 16,
          display: 'flex',
          flexDirection: 'column',
          gap: 20,
          alignItems: 'center',
        }}
      >
        <AstrixorLogo size="md" showTagline />
        <div
          className="font-display"
          style={{ fontSize: '0.82rem', letterSpacing: '0.24em', color: '#168BFF' }}
        >
          SESSION PAUSED · {activeEvent ? activeEvent.name.toUpperCase() : 'FREE ROAM'}
        </div>

        <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 10 }}>
          <button
            data-testid="pause-resume"
            className="btn-primary font-display"
            onClick={() => setPaused(false)}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 10,
              padding: '13px',
              borderRadius: 8,
              fontWeight: 800,
              letterSpacing: '0.14em',
            }}
          >
            <Play size={16} fill="#F2F6FF" /> RESUME DRIVE
          </button>

          <button
            className="btn-secondary font-display"
            onClick={restartSession}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 10,
              padding: '12px',
              borderRadius: 8,
              fontSize: '0.84rem',
              letterSpacing: '0.12em',
            }}
          >
            <RotateCcw size={15} /> {activeEvent ? 'RESTART EVENT' : 'RESET POSITION'}
          </button>

          <button
            className="btn-secondary font-display"
            onClick={cycleCamera}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 10,
              padding: '12px',
              borderRadius: 8,
              fontSize: '0.84rem',
              letterSpacing: '0.12em',
            }}
          >
            <Camera size={15} /> CAMERA: {cameraMode.toUpperCase()}
          </button>

          <button
            className="btn-secondary font-display"
            onClick={() => {
              soundEngine.silence();
              setScreen('garage');
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 10,
              padding: '12px',
              borderRadius: 8,
              fontSize: '0.84rem',
              letterSpacing: '0.12em',
            }}
          >
            <Wrench size={15} /> OPEN GARAGE
          </button>

          <button
            className="btn-secondary font-display"
            onClick={() => {
              soundEngine.silence();
              setScreen('settings');
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 10,
              padding: '12px',
              borderRadius: 8,
              fontSize: '0.84rem',
              letterSpacing: '0.12em',
            }}
          >
            <Settings size={15} /> SETTINGS
          </button>

          <button
            data-testid="pause-exit-menu"
            className="btn-secondary font-display"
            onClick={() => {
              soundEngine.silence();
              multiplayerClient.leave();
              setScreen('menu');
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 10,
              padding: '12px',
              borderRadius: 8,
              fontSize: '0.84rem',
              letterSpacing: '0.12em',
              color: '#FCA5A5',
            }}
          >
            <Home size={15} /> MAIN MENU
          </button>
        </div>
      </div>
    </div>
  );
};
