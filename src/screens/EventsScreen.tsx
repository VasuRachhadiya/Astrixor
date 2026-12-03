import React from 'react';
import { ArrowLeft, Flag, Flame, Timer, Trophy, Users } from 'lucide-react';
import { AstrixorLogo } from '../components/AstrixorLogo';
import { RACING_EVENTS } from '../data/events';
import { useGameStore } from '../store/gameStore';
import { soundEngine } from '../audio/soundEngine';

function formatTime(sec: number): string {
  const mins = Math.floor(sec / 60);
  const rem = sec % 60;
  return `${mins}:${rem.toFixed(2).padStart(5, '0')}`;
}

export const EventsScreen: React.FC = () => {
  const setScreen = useGameStore((s) => s.setScreen);
  const startEvent = useGameStore((s) => s.startEvent);
  const records = useGameStore((s) => s.records);

  const badgeLabel = (type: string) => {
    switch (type) {
      case 'circuit':
        return 'CIRCUIT RACE';
      case 'sprint':
        return 'POINT-TO-POINT';
      case 'time_trial':
        return 'TIME TRIAL';
      case 'drift':
        return 'DRIFT CHALLENGE';
      default:
        return 'EVENT';
    }
  };

  return (
    <div
      className="screen-shell"
      style={{
        position: 'fixed',
        inset: 0,
        background: 'radial-gradient(circle at 25% 20%, #101827 0%, #080B12 75%)',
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
            onClick={() => setScreen('menu')}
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
            <ArrowLeft size={17} /> MENU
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
            OFFICIAL RACING EVENTS
          </span>
        </div>
      </div>

      {/* Events Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: 16,
        }}
      >
        {RACING_EVENTS.map((ev) => {
          const rec = records[ev.id];
          return (
            <div
              key={ev.id}
              className="glass-panel"
              style={{
                borderRadius: 14,
                padding: 22,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 16,
              }}
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span
                    className="font-display"
                    style={{
                      fontSize: '0.7rem',
                      letterSpacing: '0.16em',
                      color: '#168BFF',
                      background: 'rgba(22,139,255,0.14)',
                      border: '1px solid rgba(22,139,255,0.35)',
                      padding: '4px 10px',
                      borderRadius: 6,
                    }}
                  >
                    {badgeLabel(ev.type)}
                  </span>
                  <span className="font-display" style={{ fontSize: '0.72rem', color: '#93A4BE' }}>
                    CLASS: <strong style={{ color: '#F2F6FF' }}>{ev.difficulty}</strong>
                  </span>
                </div>

                <h2 className="font-display" style={{ fontSize: '1.35rem', fontWeight: 800, marginTop: 12 }}>
                  {ev.name}
                </h2>
                <div style={{ fontSize: '0.84rem', color: '#60A5FA', marginTop: 2 }}>
                  {ev.subtitle}
                </div>
                <p style={{ fontSize: '0.9rem', color: '#93A4BE', marginTop: 10, lineHeight: 1.45 }}>
                  {ev.description}
                </p>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {/* Event Specs */}
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: 14,
                    padding: '10px 12px',
                    background: 'rgba(8,11,18,0.55)',
                    borderRadius: 8,
                    fontSize: '0.8rem',
                    color: '#CBD5E1',
                  }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <Flag size={14} color="#168BFF" /> {ev.laps} {ev.laps > 1 ? 'Laps' : 'Run'}
                  </span>
                  {ev.opponents > 0 && (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <Users size={14} color="#168BFF" /> {ev.opponents} Rivals
                    </span>
                  )}
                  {ev.targetTimeSec && (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <Timer size={14} color="#168BFF" /> Target {ev.targetTimeSec}s
                    </span>
                  )}
                  {ev.targetDriftScore && (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <Flame size={14} color="#168BFF" /> Target {ev.targetDriftScore.toLocaleString()} PTS
                    </span>
                  )}
                  <span style={{ marginLeft: 'auto', textTransform: 'uppercase', color: '#93A4BE' }}>
                    {ev.weatherPreset}
                  </span>
                </div>

                {/* Personal Best Record */}
                {rec?.completed && (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      fontSize: '0.8rem',
                      color: '#38BDF8',
                      padding: '0 4px',
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <Trophy size={14} /> COMPLETED
                    </span>
                    <span className="font-mono-num">
                      {rec.bestPosition ? `P${rec.bestPosition} · ` : ''}
                      {rec.bestTimeSec ? formatTime(rec.bestTimeSec) : ''}
                      {ev.type === 'drift' && rec.bestDriftScore
                        ? ` · ${rec.bestDriftScore.toLocaleString()} PTS`
                        : ''}
                    </span>
                  </div>
                )}

                <button
                  data-testid={`event-start-${ev.id}`}
                  className="btn-primary font-display"
                  onClick={() => {
                    soundEngine.init();
                    startEvent(ev.id);
                  }}
                  style={{
                    width: '100%',
                    padding: '13px',
                    borderRadius: 8,
                    fontSize: '0.85rem',
                    fontWeight: 800,
                    letterSpacing: '0.14em',
                  }}
                >
                  START {ev.name.toUpperCase()}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
