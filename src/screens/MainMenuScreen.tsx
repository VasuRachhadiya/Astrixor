import React, { useMemo } from 'react';
import { ChevronRight, Play, Wrench, Globe, Trophy, Settings, Users } from 'lucide-react';
import { AstrixorLogo } from '../components/AstrixorLogo';
import { ShowroomStage } from '../components/ShowroomStage';
import { useGameStore } from '../store/gameStore';
import { CARS } from '../data/cars';
import { soundEngine } from '../audio/soundEngine';

export const MainMenuScreen: React.FC = () => {
  const setScreen = useGameStore((s) => s.setScreen);
  const startFreeRoam = useGameStore((s) => s.startFreeRoam);
  const selectedCarId = useGameStore((s) => s.selectedCarId);
  const customizations = useGameStore((s) => s.customizations);
  const settings = useGameStore((s) => s.settings);

  const selectedCar = useMemo(
    () => CARS.find((c) => c.id === selectedCarId) ?? CARS[0],
    [selectedCarId]
  );
  const custom = customizations[selectedCar.id] ?? {
    bodyColor: selectedCar.defaultColor,
    accentColor: selectedCar.defaultAccent,
    rimColor: selectedCar.defaultRimColor,
  };

  const handlePlay = () => {
    soundEngine.init();
    startFreeRoam('city');
  };

  return (
    <div style={{ position: 'fixed', inset: 0, background: '#080B12', overflow: 'hidden' }}>
      {/* Live 3D Showroom Car Background */}
      <div className="menu-stage-bg">
        <ShowroomStage
          car={selectedCar}
          bodyColor={custom.bodyColor}
          accentColor={custom.accentColor}
          rimColor={custom.rimColor}
        />
      </div>

      {/* Atmospheric Dark Gradient Vignette */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'linear-gradient(95deg, rgba(8,11,18,0.96) 0%, rgba(8,11,18,0.82) 38%, rgba(8,11,18,0.18) 100%)',
          pointerEvents: 'none',
        }}
      />

      {/* Main Content Layout */}
      <div
        className="animate-in menu-shell"
        style={{
          position: 'relative',
          zIndex: 10,
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          overflowY: 'auto',
        }}
      >
        {/* Top Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
          <div>
            <AstrixorLogo size="lg" showTagline />
            <div
              className="mobile-title-pill font-display"
              style={{
                display: 'none',
                marginTop: 10,
                padding: '6px 12px',
                borderRadius: 8,
                background: 'rgba(22, 139, 255, 0.16)',
                border: '1px solid rgba(22, 139, 255, 0.4)',
                fontSize: '0.68rem',
                letterSpacing: '0.14em',
                color: '#60A5FA',
              }}
            >
              MOBILE EDITION · {selectedCar.name}
            </div>
          </div>

          <div
            className="glass-subtle menu-top-meta"
            style={{
              padding: '10px 18px',
              borderRadius: 10,
              display: 'flex',
              gap: 18,
              alignItems: 'center',
              fontSize: '0.84rem',
              color: '#93A4BE',
            }}
          >
            <div>
              <span style={{ color: '#64748B', marginRight: 8 }}>ACTIVE MACHINE</span>
              <span className="font-display" style={{ color: '#F2F6FF', fontWeight: 700 }}>
                {selectedCar.name}
              </span>
            </div>
            <div style={{ width: 1, height: 18, background: 'rgba(242,246,255,0.12)' }} />
            <div>
              <span style={{ color: '#64748B', marginRight: 8 }}>CONDITIONS</span>
              <span className="font-display" style={{ color: '#168BFF', textTransform: 'uppercase' }}>
                {settings.weather}
              </span>
            </div>
          </div>
        </div>

        {/* Left Navigation Rail */}
        <div style={{ maxWidth: 410, width: '100%', display: 'flex', flexDirection: 'column', gap: 11 }}>
          <button
            data-testid="menu-play"
            className="menu-rail-btn featured"
            onClick={handlePlay}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <Play size={18} color="#168BFF" fill="#168BFF" />
              PLAY
            </span>
            <span style={{ fontSize: '0.72rem', color: '#93A4BE', letterSpacing: '0.14em' }}>
              FREE ROAM
            </span>
          </button>

          <button
            data-testid="menu-garage"
            className="menu-rail-btn"
            onClick={() => setScreen('garage')}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <Wrench size={18} color="#168BFF" />
              GARAGE
            </span>
            <ChevronRight size={18} color="#93A4BE" />
          </button>

          <button
            data-testid="menu-explore"
            className="menu-rail-btn"
            onClick={() => setScreen('world')}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <Globe size={18} color="#168BFF" />
              EXPLORE WORLD
            </span>
            <ChevronRight size={18} color="#93A4BE" />
          </button>

          <button
            data-testid="menu-events"
            className="menu-rail-btn"
            onClick={() => setScreen('events')}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <Trophy size={18} color="#168BFF" />
              RACING EVENTS
            </span>
            <ChevronRight size={18} color="#93A4BE" />
          </button>

          <button
            data-testid="menu-multiplayer"
            className="menu-rail-btn"
            onClick={() => setScreen('multiplayer')}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <Users size={18} color="#168BFF" />
              MULTIPLAYER
            </span>
            <span style={{ fontSize: '0.68rem', color: '#22C55E', letterSpacing: '0.12em' }}>
              RACE & FREE RIDE
            </span>
          </button>

          <button
            data-testid="menu-settings"
            className="menu-rail-btn"
            onClick={() => setScreen('settings')}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <Settings size={18} color="#168BFF" />
              SETTINGS
            </span>
            <ChevronRight size={18} color="#93A4BE" />
          </button>
        </div>

        {/* Bottom Controls & Franchise Footer */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            flexWrap: 'wrap',
            gap: 16,
          }}
        >
          <div
            className="glass-subtle menu-controls-hint"
            style={{
              padding: '10px 18px',
              borderRadius: 10,
              display: 'flex',
              gap: 18,
              fontSize: '0.82rem',
              color: '#93A4BE',
            }}
          >
            <span><strong style={{ color: '#F2F6FF' }}>W / ↑</strong> Throttle</span>
            <span><strong style={{ color: '#F2F6FF' }}>S / ↓</strong> Brake / Reverse</span>
            <span><strong style={{ color: '#F2F6FF' }}>A / D</strong> Steer</span>
            <span><strong style={{ color: '#F2F6FF' }}>SPACE</strong> Drift</span>
            <span><strong style={{ color: '#F2F6FF' }}>SHIFT</strong> Nitro</span>
            <span><strong style={{ color: '#F2F6FF' }}>C</strong> Camera</span>
            <span><strong style={{ color: '#F2F6FF' }}>R</strong> Respawn</span>
          </div>

          <div
            className="glass-subtle menu-controls-hint"
            style={{
              padding: '12px 18px',
              borderRadius: 10,
              textAlign: 'right',
            }}
          >
            <div style={{ fontSize: '0.72rem', letterSpacing: '0.18em', color: '#168BFF' }}>
              {selectedCar.series}
            </div>
            <div className="font-display" style={{ fontSize: '1.05rem', fontWeight: 800 }}>
              {selectedCar.name}
            </div>
            <div style={{ fontSize: '0.78rem', color: '#93A4BE' }}>
              TOP SPEED {selectedCar.maxSpeedKmh} KM/H · RAPIER 3D VEHICLE DYNAMICS
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
