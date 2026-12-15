import React from 'react';
import { ArrowLeft, RotateCcw } from 'lucide-react';
import { AstrixorLogo } from '../components/AstrixorLogo';
import { useGameStore } from '../store/gameStore';
import { CameraMode, GraphicsQuality, WeatherMode } from '../types/game';

export const SettingsScreen: React.FC = () => {
  const setScreen = useGameStore((s) => s.setScreen);
  const previousScreen = useGameStore((s) => s.previousScreen);
  const settings = useGameStore((s) => s.settings);
  const updateSettings = useGameStore((s) => s.updateSettings);
  const resetProgress = useGameStore((s) => s.resetProgress);
  const clearAllLocalData = useGameStore((s) => s.clearAllLocalData);

  const backTarget = previousScreen === 'playing' ? 'playing' : 'menu';

  return (
    <div
      className="screen-shell"
      style={{
        position: 'fixed',
        inset: 0,
        background: 'radial-gradient(circle at 30% 20%, #101827 0%, #080B12 75%)',
        display: 'flex',
        flexDirection: 'column',
        overflowY: 'auto',
      }}
    >
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <button
            className="btn-secondary"
            onClick={() => setScreen(backTarget)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              padding: '10px 14px',
              borderRadius: 8,
              fontWeight: 700,
              letterSpacing: '0.1em',
            }}
          >
            <ArrowLeft size={17} /> {backTarget === 'playing' ? 'RESUME' : 'MENU'}
          </button>
          <AstrixorLogo size="sm" />
          <span
            className="font-display screen-subtitle-tag"
            style={{
              fontSize: '0.9rem',
              letterSpacing: '0.2em',
              color: '#168BFF',
              borderLeft: '1px solid rgba(242,246,255,0.16)',
              paddingLeft: 18,
            }}
          >
            SYSTEM SETTINGS
          </span>
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: 18,
          maxWidth: 1180,
        }}
      >
        {/* Display & World Conditions */}
        <div className="glass-panel" style={{ padding: 24, borderRadius: 14, display: 'flex', flexDirection: 'column', gap: 18 }}>
          <h3 className="font-display" style={{ fontSize: '0.95rem', letterSpacing: '0.16em', color: '#168BFF' }}>
            GRAPHICS & ENVIRONMENT
          </h3>

          <div>
            <div style={{ fontSize: '0.82rem', color: '#93A4BE', marginBottom: 8 }}>GRAPHICS QUALITY</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
              {(['low', 'medium', 'high'] as GraphicsQuality[]).map((q) => (
                <button
                  key={q}
                  onClick={() => updateSettings({ graphicsQuality: q })}
                  className={settings.graphicsQuality === q ? 'btn-primary' : 'btn-secondary'}
                  style={{ padding: '9px', borderRadius: 6, textTransform: 'uppercase', fontWeight: 700 }}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div style={{ fontSize: '0.82rem', color: '#93A4BE', marginBottom: 8 }}>WEATHER & TIME OF DAY</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
              {(['clear', 'sunset', 'night', 'rain'] as WeatherMode[]).map((w) => (
                <button
                  key={w}
                  onClick={() => updateSettings({ weather: w })}
                  className={settings.weather === w ? 'btn-primary' : 'btn-secondary'}
                  style={{ padding: '9px', borderRadius: 6, textTransform: 'uppercase', fontWeight: 700 }}
                >
                  {w}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.9rem', color: '#F2F6FF' }}>AI TRAFFIC VEHICLES</span>
            <button
              onClick={() => updateSettings({ showTraffic: !settings.showTraffic })}
              className={settings.showTraffic ? 'btn-primary' : 'btn-secondary'}
              style={{ padding: '8px 18px', borderRadius: 6, fontWeight: 700 }}
            >
              {settings.showTraffic ? 'ENABLED' : 'OFF'}
            </button>
          </div>

          <div>
            <div style={{ fontSize: '0.82rem', color: '#93A4BE', marginBottom: 8 }}>PHONE TOUCH CONTROLS</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
              {(['auto', 'on', 'off'] as const).map((mode) => (
                <button
                  key={mode}
                  onClick={() => updateSettings({ touchControls: mode })}
                  className={settings.touchControls === mode ? 'btn-primary' : 'btn-secondary'}
                  style={{ padding: '8px', borderRadius: 6, textTransform: 'uppercase', fontWeight: 700 }}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div style={{ fontSize: '0.82rem', color: '#93A4BE', marginBottom: 8 }}>MOBILE STEERING MODE</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
              {(['buttons', 'wheel', 'tilt'] as const).map((mode) => (
                <button
                  key={mode}
                  onClick={() => updateSettings({ mobileSteerMode: mode })}
                  className={settings.mobileSteerMode === mode ? 'btn-primary' : 'btn-secondary'}
                  style={{ padding: '8px', borderRadius: 6, textTransform: 'uppercase', fontWeight: 700 }}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Telemetry, Camera & Audio */}
        <div className="glass-panel" style={{ padding: 24, borderRadius: 14, display: 'flex', flexDirection: 'column', gap: 18 }}>
          <h3 className="font-display" style={{ fontSize: '0.95rem', letterSpacing: '0.16em', color: '#168BFF' }}>
            DRIVING & AUDIO
          </h3>

          <div>
            <div style={{ fontSize: '0.82rem', color: '#93A4BE', marginBottom: 8 }}>SPEEDOMETER UNITS</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              {(['kmh', 'mph'] as const).map((unit) => (
                <button
                  key={unit}
                  onClick={() => updateSettings({ speedUnit: unit })}
                  className={settings.speedUnit === unit ? 'btn-primary' : 'btn-secondary'}
                  style={{ padding: '9px', borderRadius: 6, textTransform: 'uppercase', fontWeight: 700 }}
                >
                  {unit === 'kmh' ? 'KM/H' : 'MPH'}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div style={{ fontSize: '0.82rem', color: '#93A4BE', marginBottom: 8 }}>DEFAULT CAMERA</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {(['chase', 'close', 'hood', 'bumper', 'orbit'] as CameraMode[]).map((cam) => (
                <button
                  key={cam}
                  onClick={() => updateSettings({ defaultCamera: cam })}
                  className={settings.defaultCamera === cam ? 'btn-primary' : 'btn-secondary'}
                  style={{ padding: '7px 12px', borderRadius: 6, textTransform: 'uppercase', fontWeight: 700, fontSize: '0.8rem' }}
                >
                  {cam}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', color: '#93A4BE' }}>
              <span>STEERING SENSITIVITY</span>
              <span className="font-mono-num">{settings.steeringSensitivity.toFixed(2)}x</span>
            </div>
            <input
              type="range"
              min={0.6}
              max={1.4}
              step={0.05}
              value={settings.steeringSensitivity}
              onChange={(e) => updateSettings({ steeringSensitivity: parseFloat(e.target.value) })}
              style={{ width: '100%', accentColor: '#168BFF', marginTop: 6 }}
            />
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', color: '#93A4BE' }}>
              <span>MASTER VOLUME</span>
              <span className="font-mono-num">{Math.round(settings.masterVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.masterVolume}
              onChange={(e) => updateSettings({ masterVolume: parseFloat(e.target.value) })}
              style={{ width: '100%', accentColor: '#168BFF', marginTop: 6 }}
            />
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', color: '#93A4BE' }}>
              <span>ENGINE & EXHAUST</span>
              <span className="font-mono-num">{Math.round(settings.engineVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.engineVolume}
              onChange={(e) => updateSettings({ engineVolume: parseFloat(e.target.value) })}
              style={{ width: '100%', accentColor: '#168BFF', marginTop: 6 }}
            />
          </div>
        </div>

        {/* Controls Guide & Reset */}
        <div className="glass-panel" style={{ padding: 24, borderRadius: 14, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 18 }}>
          <div>
            <h3 className="font-display" style={{ fontSize: '0.95rem', letterSpacing: '0.16em', color: '#168BFF', marginBottom: 14 }}>
              PC KEYBOARD CONTROLS
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 9, fontSize: '0.9rem' }}>
              {[
                ['W / Arrow Up', 'Accelerate'],
                ['S / Arrow Down', 'Brake / Reverse'],
                ['A / D or Left / Right', 'Steer Vehicle'],
                ['Spacebar', 'Handbrake / Initiate Drift'],
                ['Left / Right Shift', 'Nitro Boost'],
                ['C', 'Switch Camera Perspective'],
                ['R', 'Respawn on Nearest Road'],
                ['Esc', 'Pause Menu'],
              ].map(([key, action]) => (
                <div key={key} style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(242,246,255,0.08)', paddingBottom: 6 }}>
                  <span className="font-mono-num" style={{ color: '#168BFF', fontWeight: 700 }}>{key}</span>
                  <span style={{ color: '#CBD5E1' }}>{action}</span>
                </div>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ fontSize: '0.76rem', color: '#93A4BE', lineHeight: 1.45 }}>
              PRIVACY NOTICE: Game settings, vehicle liveries, records, and your callsign are stored locally in browser storage only. No tracking cookies or analytics servers are used.
            </div>
            <button
              className="btn-secondary"
              onClick={resetProgress}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                padding: '10px',
                borderRadius: 8,
                color: '#FBBF24',
              }}
            >
              <RotateCcw size={16} /> RESET SAVED EVENT RECORDS
            </button>
            <button
              data-testid="settings-clear-all-data"
              className="btn-secondary"
              onClick={clearAllLocalData}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                padding: '10px',
                borderRadius: 8,
                color: '#FCA5A5',
              }}
            >
              <RotateCcw size={16} /> CLEAR ALL LOCAL DATA
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
