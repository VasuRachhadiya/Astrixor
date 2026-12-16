import React, { useEffect, useState } from 'react';
import { Home, Maximize2, RotateCw } from 'lucide-react';
import { AstrixorLogo } from './AstrixorLogo';
import { isMobilePortraitViewport, requestMobileLandscapeLock } from '../vehicles/touchInput';
import { useGameStore } from '../store/gameStore';
import { soundEngine } from '../audio/soundEngine';
import { multiplayerClient } from '../multiplayer/multiplayerClient';

export const LandscapeGuard: React.FC = () => {
  const [portraitBlocked, setPortraitBlocked] = useState<boolean>(() => isMobilePortraitViewport());
  const setScreen = useGameStore((s) => s.setScreen);

  useEffect(() => {
    const sync = () => setPortraitBlocked(isMobilePortraitViewport());
    sync();
    window.addEventListener('resize', sync);
    window.addEventListener('orientationchange', sync);
    return () => {
      window.removeEventListener('resize', sync);
      window.removeEventListener('orientationchange', sync);
    };
  }, []);

  if (!portraitBlocked) return null;

  return (
    <div
      data-testid="mobile-landscape-guard"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 60,
        background: 'radial-gradient(circle at 50% 35%, #101827 0%, #080B12 75%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 28,
        textAlign: 'center',
      }}
    >
      <div
        className="glass-panel"
        style={{
          maxWidth: 360,
          width: '100%',
          padding: 28,
          borderRadius: 18,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 16,
          borderColor: 'rgba(22, 139, 255, 0.45)',
        }}
      >
        <AstrixorLogo size="sm" />

        <div
          style={{
            width: 68,
            height: 68,
            borderRadius: 18,
            background: 'rgba(22, 139, 255, 0.14)',
            border: '1px solid rgba(56, 189, 248, 0.4)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <RotateCw size={32} color="#38BDF8" />
        </div>

        <div>
          <h2 className="font-display" style={{ fontSize: '1.1rem', fontWeight: 800, color: '#F8FAFC' }}>
            LANDSCAPE MODE ONLY
          </h2>
          <p style={{ marginTop: 8, fontSize: '0.92rem', lineHeight: 1.45, color: '#94A3B8' }}>
            ASTRIXOR gameplay on mobile browsers requires landscape orientation for steering, drift controls, and full-width 3D visibility. Rotate your phone sideways to continue.
          </p>
        </div>

        <button
          data-testid="landscape-fullscreen-btn"
          className="hero-cta-primary"
          onClick={() => {
            void requestMobileLandscapeLock();
          }}
          style={{ width: '100%', padding: '12px 18px', fontSize: '0.9rem' }}
        >
          <Maximize2 size={16} />
          <span>Switch to Fullscreen Landscape</span>
        </button>

        <button
          className="btn-secondary"
          onClick={() => {
            soundEngine.silence();
            multiplayerClient.leave();
            setScreen('menu');
          }}
          style={{
            width: '100%',
            padding: '10px 16px',
            borderRadius: 999,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            fontSize: '0.84rem',
          }}
        >
          <Home size={15} /> Back to Main Menu
        </button>
      </div>
    </div>
  );
};
