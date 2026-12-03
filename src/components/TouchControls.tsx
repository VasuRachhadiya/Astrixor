import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Flame, Smartphone, Disc, Zap } from 'lucide-react';
import {
  TouchControlState,
  isTouchDevice,
  resetTouchControls,
  touchControlsState,
} from '../vehicles/touchInput';
import { useGameStore } from '../store/gameStore';
import { soundEngine } from '../audio/soundEngine';
import { MobileSteerMode } from '../types/game';

const TouchPadButton: React.FC<{
  controlKey: keyof Omit<TouchControlState, 'steerAxis'>;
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

/**
 * Interactive rotatable motorsport steering wheel for touch screens.
 * Drag left/right across the wheel to smoothly steer [-1 .. +1].
 */
const TouchSteeringWheel: React.FC = () => {
  const wheelRef = useRef<HTMLDivElement>(null);
  const startXRef = useRef<number | null>(null);
  const [angleDeg, setAngleDeg] = useState(0); // negative = left, positive = right in CSS

  const updateFromClientX = (clientX: number) => {
    if (startXRef.current === null) return;
    const dx = clientX - startXRef.current;
    // +dx = dragging right -> steerAxis negative (right), visual rotation positive (clockwise)
    const norm = Math.max(-1, Math.min(1, -dx / 56));
    touchControlsState.steerAxis = norm;
    setAngleDeg(-norm * 105);
  };

  const handleDown = (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    soundEngine.init();
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    const rect = wheelRef.current?.getBoundingClientRect();
    startXRef.current = rect ? rect.left + rect.width / 2 : e.clientX;
    updateFromClientX(e.clientX);
  };

  const handleMove = (e: React.PointerEvent) => {
    if (startXRef.current === null) return;
    e.preventDefault();
    updateFromClientX(e.clientX);
  };

  const handleUp = (e: React.PointerEvent) => {
    e.preventDefault();
    startXRef.current = null;
    touchControlsState.steerAxis = 0;
    setAngleDeg(0);
  };

  return (
    <div
      ref={wheelRef}
      data-testid="touch-wheel"
      onPointerDown={handleDown}
      onPointerMove={handleMove}
      onPointerUp={handleUp}
      onPointerCancel={handleUp}
      onContextMenu={(e) => e.preventDefault()}
      style={{
        width: 132,
        height: 132,
        borderRadius: '50%',
        touchAction: 'none',
        userSelect: 'none',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'rgba(8, 11, 18, 0.55)',
        backdropFilter: 'blur(10px)',
        border: '1px solid rgba(22, 139, 255, 0.35)',
        boxShadow: '0 8px 24px rgba(0, 0, 0, 0.55)',
        cursor: 'grab',
      }}
    >
      <svg
        width={116}
        height={116}
        viewBox="0 0 120 120"
        style={{
          transform: `rotate(${angleDeg}deg)`,
          transition: startXRef.current === null ? 'transform 0.14s ease-out' : 'none',
        }}
      >
        {/* Outer Steering Rim */}
        <circle cx="60" cy="60" r="49" fill="none" stroke="#1E293B" strokeWidth="13" />
        <circle cx="60" cy="60" r="49" fill="none" stroke="#475569" strokeWidth="2.5" />
        {/* Electric Blue 12-o'clock Center Band */}
        <path d="M54 7 L66 7 L65 16 L55 16 Z" fill="#168BFF" />
        {/* Three Racing Spokes */}
        <rect x="13" y="55" width="32" height="10" rx="4" fill="#334155" />
        <rect x="75" y="55" width="32" height="10" rx="4" fill="#334155" />
        <rect x="55" y="72" width="10" height="34" rx="4" fill="#334155" />
        {/* Center Hub */}
        <circle cx="60" cy="60" r="18" fill="#101827" stroke="#168BFF" strokeWidth="2.2" />
        {/* Mini ASTRIXOR Apex Delta */}
        <path d="M51 67 L60 50 L69 67 L64.5 67 L60 58.5 L55.5 67 Z" fill="#F2F6FF" />
      </svg>
    </div>
  );
};

export const TouchControls: React.FC = () => {
  const mode = useGameStore((s) => s.settings.touchControls);
  const steerMode = useGameStore((s) => s.settings.mobileSteerMode);
  const updateSettings = useGameStore((s) => s.updateSettings);
  const paused = useGameStore((s) => s.paused);
  const raceStatus = useGameStore((s) => s.telemetry.raceStatus);
  const [coarse, setCoarse] = useState(false);
  const [tiltValue, setTiltValue] = useState(0);
  const [iosNeedsPerm, setIosNeedsPerm] = useState(false);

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

  // DeviceOrientation tilt-to-steer listener when steerMode === 'tilt'
  useEffect(() => {
    if (steerMode !== 'tilt' || paused) {
      touchControlsState.steerAxis = 0;
      setTiltValue(0);
      return;
    }

    const DevOrient = window.DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };
    if (typeof DevOrient?.requestPermission === 'function') {
      setIosNeedsPerm(true);
    }

    const onOrientation = (e: DeviceOrientationEvent) => {
      const isLandscape = window.innerWidth > window.innerHeight;
      const rawAngle = isLandscape ? (e.beta ?? 0) : (e.gamma ?? 0);
      if (rawAngle === null) return;
      const deadzone = 3.5;
      const maxTilt = 28;
      let norm = 0;
      if (Math.abs(rawAngle) > deadzone) {
        const sign = Math.sign(rawAngle);
        norm = -sign * Math.min(1, (Math.abs(rawAngle) - deadzone) / (maxTilt - deadzone));
      }
      touchControlsState.steerAxis = norm;
      setTiltValue(norm);
    };

    window.addEventListener('deviceorientation', onOrientation);
    return () => {
      window.removeEventListener('deviceorientation', onOrientation);
      touchControlsState.steerAxis = 0;
    };
  }, [steerMode, paused]);

  const requestTiltPerm = async () => {
    const DevOrient = window.DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };
    if (typeof DevOrient?.requestPermission === 'function') {
      try {
        const res = await DevOrient.requestPermission();
        if (res === 'granted') setIosNeedsPerm(false);
      } catch {
        // ignore
      }
    }
  };

  const cycleSteerMode = () => {
    const order: MobileSteerMode[] = ['buttons', 'wheel', 'tilt'];
    const next = order[(order.indexOf(steerMode) + 1) % order.length];
    resetTouchControls();
    updateSettings({ mobileSteerMode: next });
  };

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
        padding: '0 14px calc(12px + env(safe-area-inset-bottom, 0px))',
      }}
    >
      {/* Left Thumb Area: Steering Mode Switcher + Buttons / Steering Wheel / Tilt */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'flex-start', pointerEvents: 'auto' }}>
        <button
          type="button"
          data-testid="touch-steer-mode"
          onClick={cycleSteerMode}
          className="glass-subtle font-display"
          style={{
            padding: '5px 10px',
            borderRadius: 8,
            fontSize: '0.62rem',
            letterSpacing: '0.12em',
            color: '#60A5FA',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 5,
            cursor: 'pointer',
          }}
        >
          {steerMode === 'wheel' ? <Disc size={12} /> : <Smartphone size={12} />}
          STEER: {steerMode.toUpperCase()}
        </button>

        {steerMode === 'buttons' && (
          <div style={{ display: 'flex', gap: 10 }}>
            <TouchPadButton
              testId="touch-left"
              controlKey="left"
              label="LEFT"
              style={{ width: 66, height: 66 }}
            >
              <ChevronLeft size={28} color="#F2F6FF" />
            </TouchPadButton>
            <TouchPadButton
              testId="touch-right"
              controlKey="right"
              label="RIGHT"
              style={{ width: 66, height: 66 }}
            >
              <ChevronRight size={28} color="#F2F6FF" />
            </TouchPadButton>
          </div>
        )}

        {steerMode === 'wheel' && <TouchSteeringWheel />}

        {steerMode === 'tilt' && (
          <div
            className="glass-panel"
            style={{
              width: 146,
              padding: '10px 12px',
              borderRadius: 12,
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
            }}
          >
            <div className="font-display" style={{ fontSize: '0.62rem', color: '#93A4BE', letterSpacing: '0.12em' }}>
              TILT PHONE TO STEER
            </div>
            <div style={{ height: 8, background: '#172030', borderRadius: 4, position: 'relative', overflow: 'hidden' }}>
              <div
                style={{
                  position: 'absolute',
                  top: 0,
                  bottom: 0,
                  left: `${50 - tiltValue * 45}%`,
                  width: 12,
                  transform: 'translateX(-50%)',
                  background: '#168BFF',
                  borderRadius: 4,
                }}
              />
            </div>
            {iosNeedsPerm && (
              <button
                type="button"
                className="btn-primary font-display"
                onClick={requestTiltPerm}
                style={{ padding: '5px 8px', borderRadius: 6, fontSize: '0.6rem' }}
              >
                ENABLE GYRO
              </button>
            )}
          </div>
        )}
      </div>

      {/* Right Thumb: Nitro, Drift, Brake & Gas */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '60px 60px',
          gridTemplateRows: '54px 72px',
          gap: 8,
          pointerEvents: 'auto',
        }}
      >
        <TouchPadButton
          testId="touch-nitro"
          controlKey="nitro"
          label="NITRO"
          activeColor="#38BDF8"
        >
          <Zap size={17} color="#38BDF8" />
        </TouchPadButton>
        <TouchPadButton
          testId="touch-drift"
          controlKey="handbrake"
          label="DRIFT"
          activeColor="#F59E0B"
        >
          <Flame size={17} color="#F59E0B" />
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
