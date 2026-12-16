import React, { useMemo } from 'react';
import {
  ChevronRight,
  Compass,
  Flag,
  Play,
  Settings,
  Sparkles,
  Sun,
  Trophy,
  Users,
  Wrench,
  Zap,
} from 'lucide-react';
import { AstrixorLogo } from '../components/AstrixorLogo';
import { ShowroomStage } from '../components/ShowroomStage';
import { useGameStore } from '../store/gameStore';
import { CARS } from '../data/cars';
import { WeatherMode } from '../types/game';
import { soundEngine } from '../audio/soundEngine';
import { multiplayerClient } from '../multiplayer/multiplayerClient';

const WEATHER_ORDER: WeatherMode[] = ['clear', 'sunset', 'night', 'rain'];

export const MainMenuScreen: React.FC = () => {
  const setScreen = useGameStore((s) => s.setScreen);
  const startFreeRoam = useGameStore((s) => s.startFreeRoam);
  const startMultiplayerFreeRoam = useGameStore((s) => s.startMultiplayerFreeRoam);
  const startMultiplayerRace = useGameStore((s) => s.startMultiplayerRace);
  const selectedCarId = useGameStore((s) => s.selectedCarId);
  const customizations = useGameStore((s) => s.customizations);
  const settings = useGameStore((s) => s.settings);
  const updateSettings = useGameStore((s) => s.updateSettings);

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

  const handleQuickOnlineFreeRide = () => {
    soundEngine.init();
    multiplayerClient.join('PUBLIC-CITY', 'free_roam', 'midnight-rush', 'city');
    startMultiplayerFreeRoam('city');
  };

  const handleQuickOnlineRace = () => {
    soundEngine.init();
    multiplayerClient.join('PUBLIC-RACE', 'race', 'midnight-rush', 'city');
    startMultiplayerRace('midnight-rush');
  };

  const cycleWeather = () => {
    const next = WEATHER_ORDER[(WEATHER_ORDER.indexOf(settings.weather) + 1) % WEATHER_ORDER.length];
    updateSettings({ weather: next });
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

      {/* Layered Cinematic Scrims */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'linear-gradient(100deg, rgba(8,11,18,0.92) 0%, rgba(8,11,18,0.62) 38%, rgba(8,11,18,0.12) 100%)',
          pointerEvents: 'none',
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'linear-gradient(to top, rgba(8,11,18,0.94) 0%, rgba(8,11,18,0.35) 36%, transparent 70%)',
          pointerEvents: 'none',
        }}
      />

      {/* Main Responsive Viewport */}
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
          gap: 18,
        }}
      >
        {/* Top Floating Glass Bar */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <AstrixorLogo size="md" showTagline />
            <div
              className="menu-top-meta"
              style={{
                padding: '6px 12px',
                borderRadius: 999,
                background: 'rgba(22, 139, 255, 0.14)',
                border: '1px solid rgba(56, 189, 248, 0.32)',
                fontSize: '0.76rem',
                fontWeight: 700,
                color: '#7DD3FC',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <Sparkles size={13} /> 3.2 km Open World · P2P Online
            </div>
          </div>

          {/* Right Quick Pills */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <button
              onClick={() => setScreen('garage')}
              className="btn-secondary menu-top-meta"
              style={{
                padding: '8px 14px',
                borderRadius: 999,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 10,
                fontSize: '0.84rem',
              }}
            >
              <span
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: '50%',
                  background: custom.accentColor,
                  boxShadow: `0 0 8px ${custom.accentColor}`,
                }}
              />
              <span style={{ color: '#93A4BE' }}>Machine</span>
              <strong style={{ color: '#F8FAFC', fontWeight: 700 }}>{selectedCar.name}</strong>
              <ChevronRight size={14} color="#64748B" />
            </button>

            <button
              onClick={cycleWeather}
              className="btn-secondary menu-top-meta"
              title="Cycle time & weather"
              style={{
                padding: '8px 14px',
                borderRadius: 999,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                fontSize: '0.84rem',
              }}
            >
              <Sun size={15} color="#38BDF8" />
              <span style={{ color: '#93A4BE' }}>Sky</span>
              <strong style={{ color: '#38BDF8', textTransform: 'capitalize' }}>
                {settings.weather}
              </strong>
            </button>

            <button
              data-testid="menu-settings"
              onClick={() => setScreen('settings')}
              className="btn-secondary"
              aria-label="Settings"
              style={{
                padding: '9px 14px',
                borderRadius: 999,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                fontSize: '0.84rem',
                fontWeight: 600,
              }}
            >
              <Settings size={15} color="#93A4BE" />
              <span>Settings</span>
            </button>
          </div>
        </div>

        {/* Center Hero Editorial Callout */}
        <div
          style={{
            maxWidth: 560,
            display: 'flex',
            flexDirection: 'column',
            gap: 16,
            marginTop: 'auto',
            marginBottom: 'auto',
            paddingTop: 10,
            paddingBottom: 10,
          }}
        >
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              alignSelf: 'flex-start',
              padding: '5px 12px',
              borderRadius: 999,
              background: 'rgba(16, 24, 39, 0.72)',
              border: '1px solid rgba(242, 246, 255, 0.14)',
              fontSize: '0.78rem',
              color: '#CBD5E1',
            }}
          >
            <span
              style={{
                width: 7,
                height: 7,
                borderRadius: '50%',
                background: '#22C55E',
                boxShadow: '0 0 8px #22C55E',
              }}
            />
            <span>Live 6-Lane Metropolis, Coast &amp; Mountain Pass</span>
          </div>

          <div>
            <h1
              className="font-display"
              style={{
                fontSize: 'clamp(2.1rem, 4.6vw, 3.6rem)',
                fontWeight: 900,
                lineHeight: 1.02,
                letterSpacing: '0.04em',
                color: '#F8FAFC',
                textShadow: '0 8px 32px rgba(0, 0, 0, 0.5)',
              }}
            >
              UNLEASH <span style={{ color: '#168BFF' }}>THE ROAD</span>
            </h1>
            <p
              style={{
                marginTop: 10,
                fontSize: '1.05rem',
                lineHeight: 1.45,
                color: '#CBD5E1',
                maxWidth: 480,
                fontWeight: 500,
              }}
            >
              Tear through crowded 6-lane downtown avenues, coastal viaducts, and alpine hairpins in real-time Rapier 3D physics—solo or side-by-side online.
            </p>
          </div>

          {/* Primary Actions: Play + Easy Multiplayer */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 4 }}>
            <button
              data-testid="menu-play"
              className="hero-cta-primary"
              onClick={handlePlay}
            >
              <Play size={18} fill="#F8FAFC" />
              <span style={{ fontSize: '1.02rem', letterSpacing: '0.03em' }}>
                Drive Free Roam
              </span>
            </button>

            <button
              data-testid="menu-quick-mp-freeroam"
              className="hero-cta-online"
              onClick={handleQuickOnlineFreeRide}
            >
              <Zap size={17} color="#34D399" />
              <span style={{ fontSize: '0.98rem' }}>1-Click Online Ride</span>
            </button>
          </div>

          {/* Quick-Join Multiplayer Row */}
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
            <button
              data-testid="menu-quick-mp-race"
              onClick={handleQuickOnlineRace}
              className="btn-secondary"
              style={{
                padding: '7px 14px',
                borderRadius: 999,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 7,
                fontSize: '0.82rem',
                fontWeight: 600,
                color: '#BAE6FD',
              }}
            >
              <Flag size={13} color="#38BDF8" /> Instant Public Race
            </button>

            <button
              data-testid="menu-multiplayer"
              onClick={() => setScreen('multiplayer')}
              className="btn-secondary"
              style={{
                padding: '7px 14px',
                borderRadius: 999,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 7,
                fontSize: '0.82rem',
                fontWeight: 600,
                color: '#A7F3D0',
              }}
            >
              <Users size={13} color="#34D399" /> Private Rooms &amp; Invite Links
            </button>
          </div>
        </div>

        {/* Bottom Modern Card Navigation Dock */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(185px, 1fr))',
              gap: 12,
            }}
          >
            <button
              data-testid="menu-garage"
              className="menu-dock-card"
              onClick={() => setScreen('garage')}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 10,
                    background: 'rgba(22, 139, 255, 0.16)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Wrench size={17} color="#38BDF8" />
                </span>
                <ChevronRight size={16} color="#64748B" />
              </div>
              <div>
                <div style={{ fontSize: '1.04rem', fontWeight: 700, color: '#F8FAFC' }}>Garage</div>
                <div style={{ fontSize: '0.8rem', color: '#94A3B8' }}>
                  {selectedCar.name} · {selectedCar.maxSpeedKmh} km/h
                </div>
              </div>
            </button>

            <button
              data-testid="menu-explore"
              className="menu-dock-card"
              onClick={() => setScreen('world')}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 10,
                    background: 'rgba(56, 189, 248, 0.16)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Compass size={17} color="#38BDF8" />
                </span>
                <ChevronRight size={16} color="#64748B" />
              </div>
              <div>
                <div style={{ fontSize: '1.04rem', fontWeight: 700, color: '#F8FAFC' }}>Explore World</div>
                <div style={{ fontSize: '0.8rem', color: '#94A3B8' }}>
                  5 Biomes · Spawn anywhere
                </div>
              </div>
            </button>

            <button
              data-testid="menu-events"
              className="menu-dock-card"
              onClick={() => setScreen('events')}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 10,
                    background: 'rgba(245, 158, 11, 0.16)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Trophy size={17} color="#FBBF24" />
                </span>
                <ChevronRight size={16} color="#64748B" />
              </div>
              <div>
                <div style={{ fontSize: '1.04rem', fontWeight: 700, color: '#F8FAFC' }}>Racing Events</div>
                <div style={{ fontSize: '0.8rem', color: '#94A3B8' }}>
                  Circuit, Sprint, Drift &amp; Time Trial
                </div>
              </div>
            </button>

            <button
              className="menu-dock-card"
              onClick={() => setScreen('multiplayer')}
              style={{ borderColor: 'rgba(52, 211, 153, 0.25)' }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 10,
                    background: 'rgba(16, 185, 129, 0.16)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Users size={17} color="#34D399" />
                </span>
                <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#34D399' }}>ONLINE</span>
              </div>
              <div>
                <div style={{ fontSize: '1.04rem', fontWeight: 700, color: '#F8FAFC' }}>Multiplayer Hub</div>
                <div style={{ fontSize: '0.8rem', color: '#94A3B8' }}>
                  Rooms, Friends &amp; Live Grid
                </div>
              </div>
            </button>
          </div>

          {/* Minimal Keyboard Hint Strip */}
          <div
            className="menu-controls-hint"
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: '0.78rem',
              color: '#64748B',
              padding: '2px 4px',
            }}
          >
            <div style={{ display: 'flex', gap: 16 }}>
              <span><strong style={{ color: '#CBD5E1' }}>WASD / Arrows</strong> Drive</span>
              <span><strong style={{ color: '#CBD5E1' }}>Space</strong> Drift</span>
              <span><strong style={{ color: '#CBD5E1' }}>Shift</strong> Nitro</span>
              <span><strong style={{ color: '#CBD5E1' }}>C</strong> Camera</span>
              <span><strong style={{ color: '#CBD5E1' }}>R</strong> Respawn</span>
            </div>
            <span>{selectedCar.series} · Top Speed {selectedCar.maxSpeedKmh} km/h</span>
          </div>
        </div>
      </div>
    </div>
  );
};
