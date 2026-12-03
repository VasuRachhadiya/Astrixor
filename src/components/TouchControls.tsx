import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Flame, Zap } from 'lucide-react';
import {
  TouchControlState,
  isTouchDevice,
  resetTouchControls,
  touchControlsState,
} from '../vehicles/touchInput';
import { useGameStore } from '../store/gameStore';
import { soundEngine } from '../audio/soundEngine';

const TouchPadButton: React.FC<{
  controlKey: keyof TouchControlState;
  label?: string;
  children?: React.ReactNode;
  style?: React.CSSProperties;
  activeColor?: string;
  testId?: string;
}> = ({ controlKey, label, children, style, activeColor = '#168BFF', testId }) => {
  const [active, setActive] = useState(false);

  const press = (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
      // ignore if capture unsupported
    }
    soundEngine.init();
    touchControlsState[controlKey] = true;
    setActive(true);
  };

  const release = (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    touchControlsState[controlKey] = false;
    setActive(false);
  };

  return (
    <button
      type="button"
      data-testid={testId}
      onPointerDown={press}
      onPointerUp={release}
      onPointerCancel={release}
      onContextMenu={(e) => e.preventDefault()}
      style={{
        touchAction: 'none',
        userSelect: 'none',
        WebkitUserSelect: 'none',
        WebkitTouchCallout: 'none',
        borderRadius: 14,
        borderWidth: '1.5px',
        borderStyle: 'solid',
        borderColor: active ? activeColor : 'rgba(242,246,255,0.2)',
        background: active ? `${activeColor}44` : 'rgba(16, 24, 39, 0.72)',
        backdropFilter: 'blur(10px)',
        WebkitBackdropFilter: 'blur(10px)',
        color: '#F2F6FF',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 3,
        cursor: 'pointer',
        boxShadow: active ? `0 0 18px ${activeColor}66` : '0 8px 20px rgba(0,0,0,0.45)',
        transition: 'background 0.08s ease, border-color 0.08s ease, transform 0.08s ease',
        transform: active ? 'scale(0.96)' : 'scale(1)',
        ...style,
      }}
    >
      {children}
      {label && (
        <span
          className="font-display"
          style={{ fontSize: '0.62rem', fontWeight: 800, letterSpacing: '0.12em' }}
        >
          {label}
        </span>
      )}
    </button>
  );
};

export const TouchControls: React.FC = () => {
  const mode = useGameStore((s) => s.settings.touchControls);
  const paused = useGameStore((s) => s.paused);
  const raceStatus = useGameStore((s) => s.telemetry.raceStatus);
  const [coarse, setCoarse] = useState(false);

  useEffect(() => {
    const check = () => setCoarse(isTouchDevice() || window.innerWidth <= 900);
    check();
    window.addEventListener('resize', check);
    return () => {
      window.removeEventListener('resize', check);
      resetTouchControls();
    };
  }, []);

  useEffect(() => {
    if (paused) resetTouchControls();
  }, [paused]);

  const show = mode === 'on' || (mode === 'auto' && coarse);
  if (!show || paused || raceStatus === 'finished') return null;

  return (
    <div
      data-testid="touch-controls"
      style={{
        position: 'fixed',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 25,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-end',
        padding: '0 14px calc(14px + env(safe-area-inset-bottom, 0px))',
      }}
    >
      {/* Left Thumb: Steering Controls */}
      <div style={{ display: 'flex', gap: 10, pointerEvents: 'auto' }}>
        <TouchPadButton
          testId="touch-left"
          controlKey="left"
          label="LEFT"
          style={{ width: 68, height: 68 }}
        >
          <ChevronLeft size={28} color="#F2F6FF" />
        </TouchPadButton>
        <TouchPadButton
          testId="touch-right"
          controlKey="right"
          label="RIGHT"
          style={{ width: 68, height: 68 }}
        >
          <ChevronRight size={28} color="#F2F6FF" />
        </TouchPadButton>
      </div>

      {/* Right Thumb: Nitro, Drift, Brake & Gas */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '62px 62px',
          gridTemplateRows: '56px 76px',
          gap: 9,
          pointerEvents: 'auto',
        }}
      >
        <TouchPadButton
          testId="touch-nitro"
          controlKey="nitro"
          label="NITRO"
          activeColor="#38BDF8"
        >
          <Zap size={18} color="#38BDF8" />
        </TouchPadButton>
        <TouchPadButton
          testId="touch-drift"
          controlKey="handbrake"
          label="DRIFT"
          activeColor="#F59E0B"
        >
          <Flame size={18} color="#F59E0B" />
        </TouchPadButton>
        <TouchPadButton
          testId="touch-brake"
          controlKey="backward"
          label="BRAKE"
          activeColor="#EF4444"
        />
        <TouchPadButton
          testId="touch-gas"
          controlKey="forward"
          label="GAS"
          activeColor="#168BFF"
          style={{
            background: 'rgba(22, 139, 255, 0.28)',
            borderColor: 'rgba(22, 139, 255, 0.6)',
          }}
        />
      </div>
    </div>
  );
};
