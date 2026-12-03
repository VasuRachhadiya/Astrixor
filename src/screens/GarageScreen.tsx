import React, { useMemo } from 'react';
import { ArrowLeft, Check, Play } from 'lucide-react';
import { AstrixorLogo } from '../components/AstrixorLogo';
import { ShowroomStage } from '../components/ShowroomStage';
import { useGameStore } from '../store/gameStore';
import { CARS, PAINT_SWATCHES } from '../data/cars';
import { soundEngine } from '../audio/soundEngine';

const ACCENT_SWATCHES = ['#168BFF', '#38BDF8', '#F2F6FF', '#F59E0B', '#EF4444', '#10B981'];
const RIM_SWATCHES = ['#D6E2F5', '#252C38', '#111827', '#94A3B8', '#F59E0B'];

export const GarageScreen: React.FC = () => {
  const setScreen = useGameStore((s) => s.setScreen);
  const selectedCarId = useGameStore((s) => s.selectedCarId);
  const selectCar = useGameStore((s) => s.selectCar);
  const customizations = useGameStore((s) => s.customizations);
  const updateCarCustomization = useGameStore((s) => s.updateCarCustomization);
  const startFreeRoam = useGameStore((s) => s.startFreeRoam);

  const activeCar = useMemo(
    () => CARS.find((c) => c.id === selectedCarId) ?? CARS[0],
    [selectedCarId]
  );
  const custom = customizations[activeCar.id] ?? {
    bodyColor: activeCar.defaultColor,
    accentColor: activeCar.defaultAccent,
    rimColor: activeCar.defaultRimColor,
  };

  return (
    <div style={{ position: 'fixed', inset: 0, background: '#080B12', overflow: 'hidden' }}>
      {/* Interactive 3D Garage Showroom */}
      <div style={{ position: 'absolute', inset: 0 }}>
        <ShowroomStage
          car={activeCar}
          bodyColor={custom.bodyColor}
          accentColor={custom.accentColor}
          rimColor={custom.rimColor}
          interactive
        />
      </div>

      {/* Top Bar */}
      <div
        style={{
          position: 'relative',
          zIndex: 10,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '24px 36px',
          pointerEvents: 'none',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 20, pointerEvents: 'auto' }}>
          <button
            className="btn-secondary"
            onClick={() => setScreen('menu')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              padding: '10px 16px',
              borderRadius: 8,
              fontWeight: 700,
              letterSpacing: '0.1em',
            }}
          >
            <ArrowLeft size={17} /> MENU
          </button>
          <AstrixorLogo size="sm" />
          <span
            className="font-display"
            style={{
              fontSize: '0.9rem',
              letterSpacing: '0.2em',
              color: '#168BFF',
              borderLeft: '1px solid rgba(242,246,255,0.16)',
              paddingLeft: 18,
            }}
          >
            VEHICLE GARAGE
          </span>
        </div>

        <button
          data-testid="garage-drive"
          className="btn-primary font-display"
          onClick={() => {
            soundEngine.init();
            startFreeRoam('city');
          }}
          style={{
            pointerEvents: 'auto',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 10,
            padding: '12px 24px',
            borderRadius: 8,
            fontSize: '0.88rem',
            fontWeight: 800,
            letterSpacing: '0.14em',
          }}
        >
          <Play size={16} fill="#F2F6FF" /> DRIVE NOW
        </button>
      </div>

      {/* Left Vehicle Selector */}
      <div
        style={{
          position: 'absolute',
          left: 36,
          top: 96,
          bottom: 32,
          width: 320,
          zIndex: 10,
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
          overflowY: 'auto',
        }}
      >
        {CARS.map((car) => {
          const isSelected = car.id === activeCar.id;
          return (
            <button
              key={car.id}
              data-testid={`car-select-${car.id}`}
              onClick={() => selectCar(car.id)}
              className="glass-panel"
              style={{
                textAlign: 'left',
                padding: '15px 18px',
                borderRadius: 12,
                cursor: 'pointer',
                borderColor: isSelected ? '#168BFF' : 'rgba(242,246,255,0.12)',
                background: isSelected ? 'rgba(22,139,255,0.18)' : 'rgba(16,24,39,0.72)',
                transition: 'all 0.18s ease',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.72rem', letterSpacing: '0.16em', color: '#168BFF' }}>
                  {car.series}
                </span>
                {isSelected && <Check size={16} color="#168BFF" />}
              </div>
              <div className="font-display" style={{ fontSize: '1.05rem', fontWeight: 800, marginTop: 4, color: '#F2F6FF' }}>
                {car.name}
              </div>
              <div style={{ fontSize: '0.82rem', color: '#93A4BE', marginTop: 4, lineHeight: 1.35 }}>
                {car.tagline}
              </div>
            </button>
          );
        })}
      </div>

      {/* Right Specs & Livery Customization */}
      <div
        className="glass-panel"
        style={{
          position: 'absolute',
          right: 36,
          top: 96,
          width: 340,
          padding: 22,
          borderRadius: 14,
          zIndex: 10,
          display: 'flex',
          flexDirection: 'column',
          gap: 18,
        }}
      >
        <div>
          <div style={{ fontSize: '0.74rem', letterSpacing: '0.18em', color: '#168BFF' }}>
            PERFORMANCE TELEMETRY
          </div>
          <div className="font-display" style={{ fontSize: '1.25rem', fontWeight: 800, marginTop: 2 }}>
            {activeCar.name}
          </div>
        </div>

        {/* Stat Bars */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {[
            { label: 'TOP SPEED', value: activeCar.stats.topSpeed, tag: `${activeCar.maxSpeedKmh} KM/H` },
            { label: 'ACCELERATION', value: activeCar.stats.acceleration },
            { label: 'HANDLING', value: activeCar.stats.handling },
            { label: 'DRIFT CONTROL', value: activeCar.stats.drift },
            { label: 'BRAKING', value: activeCar.stats.braking },
          ].map((stat) => (
            <div key={stat.label}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginBottom: 4 }}>
                <span style={{ color: '#93A4BE', letterSpacing: '0.1em' }}>{stat.label}</span>
                <span className="font-mono-num" style={{ color: '#F2F6FF', fontWeight: 700 }}>
                  {stat.tag ?? `${stat.value}/100`}
                </span>
              </div>
              <div style={{ height: 6, background: '#172030', borderRadius: 4, overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${stat.value}%`,
                    height: '100%',
                    background: 'linear-gradient(90deg, #168BFF, #60A5FA)',
                    transition: 'width 0.35s ease',
                  }}
                />
              </div>
            </div>
          ))}
        </div>

        <div style={{ height: 1, background: 'rgba(242,246,255,0.1)' }} />

        {/* Paint Swatches */}
        <div>
          <div style={{ fontSize: '0.76rem', letterSpacing: '0.14em', color: '#93A4BE', marginBottom: 8 }}>
            BODY FINISH
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {PAINT_SWATCHES.map((sw) => (
              <button
                key={sw.hex}
                title={sw.name}
                onClick={() => updateCarCustomization(activeCar.id, { bodyColor: sw.hex })}
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 6,
                  background: sw.hex,
                  border:
                    custom.bodyColor === sw.hex
                      ? '2px solid #168BFF'
                      : '1px solid rgba(242,246,255,0.2)',
                  cursor: 'pointer',
                }}
              />
            ))}
          </div>
        </div>

        <div>
          <div style={{ fontSize: '0.76rem', letterSpacing: '0.14em', color: '#93A4BE', marginBottom: 8 }}>
            AERO ACCENT
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            {ACCENT_SWATCHES.map((hex) => (
              <button
                key={hex}
                onClick={() => updateCarCustomization(activeCar.id, { accentColor: hex })}
                style={{
                  width: 26,
                  height: 26,
                  borderRadius: 6,
                  background: hex,
                  border:
                    custom.accentColor === hex
                      ? '2px solid #F2F6FF'
                      : '1px solid rgba(242,246,255,0.2)',
                  cursor: 'pointer',
                }}
              />
            ))}
          </div>
        </div>

        <div>
          <div style={{ fontSize: '0.76rem', letterSpacing: '0.14em', color: '#93A4BE', marginBottom: 8 }}>
            ALLOY RIMS
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            {RIM_SWATCHES.map((hex) => (
              <button
                key={hex}
                onClick={() => updateCarCustomization(activeCar.id, { rimColor: hex })}
                style={{
                  width: 26,
                  height: 26,
                  borderRadius: '50%',
                  background: hex,
                  border:
                    custom.rimColor === hex
                      ? '2px solid #168BFF'
                      : '1px solid rgba(242,246,255,0.2)',
                  cursor: 'pointer',
                }}
              />
            ))}
          </div>
        </div>

        <div style={{ fontSize: '0.75rem', color: '#64748B', textAlign: 'center' }}>
          Drag 3D viewport to inspect vehicle · Scroll to zoom
        </div>
      </div>
    </div>
  );
};
