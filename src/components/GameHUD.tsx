import React, { useEffect, useState } from 'react';
import { Camera, Flame, Pause, RotateCcw, Trophy } from 'lucide-react';
import { AstrixorLogo } from './AstrixorLogo';
import { MiniMap } from './MiniMap';
import { useGameStore } from '../store/gameStore';
import { soundEngine } from '../audio/soundEngine';
import { isTouchDevice } from '../vehicles/touchInput';

function formatRaceTime(sec: number): string {
  const mins = Math.floor(sec / 60);
  const rem = sec % 60;
  return `${mins}:${rem.toFixed(2).padStart(5, '0')}`;
}

export const GameHUD: React.FC = () => {
  const telemetry = useGameStore((s) => s.telemetry);
  const settings = useGameStore((s) => s.settings);
  const activeEvent = useGameStore((s) => s.activeEvent);
  const mp = useGameStore((s) => s.multiplayer);
  const cameraMode = useGameStore((s) => s.cameraMode);
  const cycleCamera = useGameStore((s) => s.cycleCamera);
  const togglePause = useGameStore((s) => s.togglePause);
  const restartSession = useGameStore((s) => s.restartSession);
  const startFreeRoam = useGameStore((s) => s.startFreeRoam);
  const setScreen = useGameStore((s) => s.setScreen);

  const displayedSpeed =
    settings.speedUnit === 'mph'
      ? Math.round(telemetry.speedKmh * 0.621371)
      : telemetry.speedKmh;
  const speedLabel = settings.speedUnit === 'mph' ? 'MPH' : 'KM/H';
  const rpmPct = Math.max(0, Math.min(100, ((telemetry.rpm - 1000) / 8000) * 100));

  const [isMobileOrTouch, setIsMobileOrTouch] = useState(false);
  useEffect(() => {
    const check = () => setIsMobileOrTouch(isTouchDevice() || window.innerWidth <= 900);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  const showTouchLayout =
    settings.touchControls === 'on' || (settings.touchControls === 'auto' && isMobileOrTouch);

  return (
    <div
      className={`hud-shell ${showTouchLayout ? 'with-touch' : ''}`}
      style={{
        position: 'fixed',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 20,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
      }}
    >
      {/* Top HUD Row */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16 }}>
        {/* Left: ASTRIXOR Brand + Mode/Biome */}
        <div
          className="glass-subtle"
          style={{
            padding: '10px 16px',
            borderRadius: 10,
            display: 'flex',
            alignItems: 'center',
            gap: 14,
          }}
        >
          <AstrixorLogo size="sm" showWordmark={false} />
          <div>
            <div className="font-display" style={{ fontSize: '0.78rem', fontWeight: 800, letterSpacing: '0.16em' }}>
              ASTRIXOR
            </div>
            <div style={{ fontSize: '0.72rem', color: '#168BFF', letterSpacing: '0.14em' }}>
              {activeEvent ? activeEvent.name.toUpperCase() : `FREE ROAM · ${telemetry.currentBiome.toUpperCase()}`}
            </div>
            {mp.enabled && (
              <div
                data-testid="hud-mp-badge"
                className="font-display"
                style={{ fontSize: '0.64rem', color: '#22C55E', letterSpacing: '0.12em', marginTop: 2 }}
              >
                ONLINE · {mp.roomCode} · {Object.keys(mp.remotePlayers).length + 1} DRIVERS
              </div>
            )}
          </div>
        </div>

        {/* Center: Live Drift Combo Banner */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
          {(telemetry.isDrifting || telemetry.driftScoreCurrent > 0) && (
            <div
              className="glass-panel"
              style={{
                padding: '8px 20px',
                borderRadius: 10,
                borderColor: '#168BFF',
                display: 'flex',
                alignItems: 'center',
                gap: 10,
              }}
            >
              <Flame size={18} color="#168BFF" />
              <span className="font-display" style={{ fontSize: '0.9rem', letterSpacing: '0.14em' }}>
                DRIFT
              </span>
              <span className="font-mono-num" style={{ fontSize: '1.15rem', fontWeight: 800, color: '#168BFF' }}>
                +{telemetry.driftScoreCurrent.toLocaleString()}
              </span>
              <span
                className="font-display"
                style={{
                  fontSize: '0.78rem',
                  background: '#168BFF',
                  color: '#F2F6FF',
                  padding: '2px 7px',
                  borderRadius: 4,
                  fontWeight: 800,
                }}
              >
                x{telemetry.driftMultiplier}
              </span>
            </div>
          )}
        </div>

        {/* Right: Race Telemetry & Quick Action Buttons */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {activeEvent && (
            <div
              className="glass-panel"
              style={{
                padding: '8px 16px',
                borderRadius: 10,
                display: 'flex',
                gap: 18,
                alignItems: 'center',
              }}
            >
              {activeEvent.opponents > 0 && (
                <div>
                  <div style={{ fontSize: '0.65rem', color: '#93A4BE', letterSpacing: '0.14em' }}>POS</div>
                  <div className="font-mono-num" style={{ fontSize: '1.05rem', fontWeight: 800, color: '#168BFF' }}>
                    {telemetry.playerRank}/{telemetry.totalRacers}
                  </div>
                </div>
              )}
              <div>
                <div style={{ fontSize: '0.65rem', color: '#93A4BE', letterSpacing: '0.14em' }}>LAP</div>
                <div className="font-mono-num" style={{ fontSize: '1.05rem', fontWeight: 800 }}>
                  {telemetry.currentLap}/{telemetry.totalLaps}
                </div>
              </div>
              <div>
                <div style={{ fontSize: '0.65rem', color: '#93A4BE', letterSpacing: '0.14em' }}>GATE</div>
                <div className="font-mono-num" style={{ fontSize: '1.05rem', fontWeight: 800 }}>
                  {telemetry.currentCheckpoint + 1}/{telemetry.totalCheckpoints}
                </div>
              </div>
              <div>
                <div style={{ fontSize: '0.65rem', color: '#93A4BE', letterSpacing: '0.14em' }}>TIME</div>
                <div className="font-mono-num" style={{ fontSize: '1.05rem', fontWeight: 800 }}>
                  {formatRaceTime(telemetry.elapsedTimeSec)}
                </div>
              </div>
              {activeEvent.type === 'drift' && (
                <div>
                  <div style={{ fontSize: '0.65rem', color: '#93A4BE', letterSpacing: '0.14em' }}>SCORE</div>
                  <div className="font-mono-num" style={{ fontSize: '1.05rem', fontWeight: 800, color: '#38BDF8' }}>
                    {(telemetry.totalDriftScore + telemetry.driftScoreCurrent).toLocaleString()}
                  </div>
                </div>
              )}
            </div>
          )}

          <div style={{ display: 'flex', gap: 8, pointerEvents: 'auto' }}>
            <button
              data-testid="hud-camera"
              className="btn-secondary"
              onClick={cycleCamera}
              title="Switch Camera (C)"
              style={{
                padding: '9px 12px',
                borderRadius: 8,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontSize: '0.76rem',
                fontWeight: 700,
              }}
            >
              <Camera size={15} color="#168BFF" />
              <span className="font-display">{cameraMode.toUpperCase()}</span>
            </button>

            <button
              data-testid="hud-respawn"
              className="btn-secondary"
              onClick={() => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyR' }))}
              title="Respawn on Road (R)"
              style={{ padding: '9px 11px', borderRadius: 8 }}
            >
              <RotateCcw size={15} />
            </button>

            <button
              data-testid="hud-pause"
              className="btn-secondary"
              onClick={togglePause}
              title="Pause (Esc)"
              style={{ padding: '9px 11px', borderRadius: 8 }}
            >
              <Pause size={15} />
            </button>
          </div>
        </div>
      </div>

      {/* Pre-Race Countdown & Event Intro Overlay */}
      {activeEvent && telemetry.raceStatus === 'countdown' && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            pointerEvents: 'none',
          }}
        >
          <div
            className="glass-panel"
            style={{
              padding: '22px 44px',
              borderRadius: 16,
              textAlign: 'center',
              borderColor: 'rgba(22,139,255,0.55)',
            }}
          >
            <div className="font-display" style={{ fontSize: '0.78rem', letterSpacing: '0.28em', color: '#168BFF' }}>
              ASTRIXOR OFFICIAL EVENT
            </div>
            <div className="font-display" style={{ fontSize: '1.65rem', fontWeight: 900, marginTop: 4 }}>
              {activeEvent.name.toUpperCase()}
            </div>
            <div
              className="font-display"
              style={{
                fontSize: '4.4rem',
                fontWeight: 900,
                color: '#168BFF',
                lineHeight: 1.1,
                marginTop: 8,
              }}
            >
              {telemetry.countdownValue > 0 ? telemetry.countdownValue : 'GO!'}
            </div>
          </div>
        </div>
      )}

      {/* Race Completion Modal */}
      {activeEvent && telemetry.raceStatus === 'finished' && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(8, 11, 18, 0.8)',
            backdropFilter: 'blur(12px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            pointerEvents: 'auto',
            zIndex: 35,
          }}
        >
          <div
            className="glass-panel animate-in"
            style={{
              maxWidth: 460,
              width: '100%',
              padding: 34,
              borderRadius: 18,
              textAlign: 'center',
              borderColor: 'rgba(22,139,255,0.55)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 14 }}>
              <AstrixorLogo size="sm" />
            </div>
            <Trophy size={42} color="#168BFF" style={{ margin: '6px auto' }} />
            <div className="font-display" style={{ fontSize: '0.78rem', letterSpacing: '0.24em', color: '#168BFF' }}>
              EVENT COMPLETE
            </div>
            <h2 className="font-display" style={{ fontSize: '1.8rem', fontWeight: 900, marginTop: 4 }}>
              {activeEvent.name.toUpperCase()}
            </h2>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 12,
                margin: '22px 0',
              }}
            >
              <div className="glass-subtle" style={{ padding: 14, borderRadius: 10 }}>
                <div style={{ fontSize: '0.72rem', color: '#93A4BE' }}>FINISH TIME</div>
                <div className="font-mono-num" style={{ fontSize: '1.35rem', fontWeight: 800, marginTop: 4 }}>
                  {formatRaceTime(telemetry.finishTimeSec)}
                </div>
              </div>
              <div className="glass-subtle" style={{ padding: 14, borderRadius: 10 }}>
                <div style={{ fontSize: '0.72rem', color: '#93A4BE' }}>
                  {activeEvent.type === 'drift' ? 'DRIFT SCORE' : 'POSITION'}
                </div>
                <div className="font-mono-num" style={{ fontSize: '1.35rem', fontWeight: 800, color: '#168BFF', marginTop: 4 }}>
                  {activeEvent.type === 'drift'
                    ? telemetry.finishDriftScore.toLocaleString()
                    : `P${telemetry.finishPosition}`}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <button
                className="btn-primary font-display"
                onClick={restartSession}
                style={{ padding: 13, borderRadius: 8, fontWeight: 800, letterSpacing: '0.14em' }}
              >
                RACE AGAIN
              </button>
              <button
                className="btn-secondary font-display"
                onClick={() => startFreeRoam(activeEvent.biome)}
                style={{ padding: 12, borderRadius: 8, fontSize: '0.84rem', letterSpacing: '0.12em' }}
              >
                CONTINUE FREE ROAM
              </button>
              <button
                className="btn-secondary font-display"
                onClick={() => {
                  soundEngine.silence();
                  setScreen('menu');
                }}
                style={{ padding: 12, borderRadius: 8, fontSize: '0.84rem', letterSpacing: '0.12em' }}
              >
                MAIN MENU
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bottom HUD Row: Mini-Map + Digital Speedometer */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <MiniMap />

        {/* Glass Digital Speedometer & RPM Cluster */}
        <div
          className="glass-panel hud-speed-card"
          style={{
            borderRadius: 14,
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <div>
              <span
                data-testid="hud-speed"
                className="font-mono-num hud-speed-val"
                style={{ fontSize: '2.75rem', fontWeight: 800, lineHeight: 1, color: '#F2F6FF' }}
              >
                {displayedSpeed}
              </span>
              <span
                className="font-display"
                style={{ fontSize: '0.78rem', color: '#93A4BE', marginLeft: 8, letterSpacing: '0.12em' }}
              >
                {speedLabel}
              </span>
            </div>

            <div
              className="font-mono-num"
              style={{
                width: 40,
                height: 40,
                borderRadius: 8,
                background: 'rgba(22,139,255,0.16)',
                border: '1px solid rgba(22,139,255,0.45)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '1.25rem',
                fontWeight: 800,
                color: telemetry.gear === 'R' ? '#F59E0B' : '#168BFF',
              }}
            >
              {telemetry.gear}
            </div>
          </div>

          {/* RPM Bar */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.68rem', color: '#93A4BE', marginBottom: 4 }}>
              <span>RPM</span>
              <span className="font-mono-num">{telemetry.rpm}</span>
            </div>
            <div style={{ height: 7, background: '#172030', borderRadius: 4, overflow: 'hidden' }}>
              <div
                style={{
                  width: `${rpmPct}%`,
                  height: '100%',
                  background:
                    rpmPct > 84
                      ? 'linear-gradient(90deg, #168BFF, #EF4444)'
                      : 'linear-gradient(90deg, #168BFF, #60A5FA)',
                  transition: 'width 0.06s linear',
                }}
              />
            </div>
          </div>

          {/* Nitro Bar */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.68rem', color: '#93A4BE', marginBottom: 4 }}>
              <span>NITRO [SHIFT]</span>
              <span className="font-mono-num" style={{ color: '#38BDF8' }}>{telemetry.nitro}%</span>
            </div>
            <div style={{ height: 5, background: '#172030', borderRadius: 4, overflow: 'hidden' }}>
              <div
                style={{
                  width: `${telemetry.nitro}%`,
                  height: '100%',
                  background: 'linear-gradient(90deg, #0EA5E9, #38BDF8)',
                  transition: 'width 0.08s linear',
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
