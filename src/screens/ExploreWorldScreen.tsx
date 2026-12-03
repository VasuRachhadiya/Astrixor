import React, { useMemo, useState } from 'react';
import { ArrowLeft, Compass, MapPin, Play } from 'lucide-react';
import { AstrixorLogo } from '../components/AstrixorLogo';
import { BIOMES } from '../data/biomes';
import { CITY_AVENUES, ROAD_SAMPLES, WORLD_HALF, WORLD_SIZE } from '../world/worldMath';
import { CITY_BUILDINGS_DATA } from '../world/OpenWorld';
import { useGameStore } from '../store/gameStore';
import { BiomeId } from '../types/game';
import { soundEngine } from '../audio/soundEngine';

export const ExploreWorldScreen: React.FC = () => {
  const setScreen = useGameStore((s) => s.setScreen);
  const startFreeRoam = useGameStore((s) => s.startFreeRoam);
  const [selectedBiomeId, setSelectedBiomeId] = useState<BiomeId>('city');

  const selectedBiome = useMemo(
    () => BIOMES.find((b) => b.id === selectedBiomeId) ?? BIOMES[0],
    [selectedBiomeId]
  );

  // Convert world (x, z) in [-1200..1200] to SVG [0..500]
  const toSvg = (x: number, z: number) => ({
    sx: ((x + WORLD_HALF) / WORLD_SIZE) * 500,
    sy: ((z + WORLD_HALF) / WORLD_SIZE) * 500,
  });

  const roadPathD = useMemo(() => {
    return (
      ROAD_SAMPLES.map((s, idx) => {
        const { sx, sy } = toSvg(s.position.x, s.position.z);
        return `${idx === 0 ? 'M' : 'L'} ${sx.toFixed(1)} ${sy.toFixed(1)}`;
      }).join(' ') + ' Z'
    );
  }, []);

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'radial-gradient(circle at 60% 50%, #101827 0%, #080B12 75%)',
        display: 'flex',
        flexDirection: 'column',
        padding: '28px 42px',
        overflow: 'auto',
      }}
    >
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 26 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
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
            EXPLORE WORLD · 2.4 KM METROPOLIS & REGIONS
          </span>
        </div>

        <button
          data-testid="explore-spawn"
          className="btn-primary font-display"
          onClick={() => {
            soundEngine.init();
            startFreeRoam(selectedBiome.id);
          }}
          style={{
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
          <Play size={16} fill="#F2F6FF" /> SPAWN IN {selectedBiome.name.split(' ')[0]}
        </button>
      </div>

      {/* Main Split View */}
      <div
        style={{
          flex: 1,
          display: 'grid',
          gridTemplateColumns: '1.15fr 1fr',
          gap: 28,
          alignItems: 'center',
          minHeight: 0,
        }}
      >
        {/* Interactive Tactical World Map */}
        <div
          className="glass-panel"
          style={{
            borderRadius: 16,
            padding: 22,
            height: '100%',
            maxHeight: 560,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            position: 'relative',
          }}
        >
          <svg viewBox="0 0 500 500" style={{ width: '100%', height: '100%', maxHeight: 500 }}>
            <defs>
              <radialGradient id="ocean-fade" cx="90%" cy="65%" r="45%">
                <stop offset="0%" stopColor="rgba(22,139,255,0.32)" />
                <stop offset="100%" stopColor="rgba(22,139,255,0)" />
              </radialGradient>
            </defs>

            {/* Grid Lines */}
            {[100, 200, 300, 400].map((v) => (
              <g key={v} opacity={0.12}>
                <line x1={v} y1={0} x2={v} y2={500} stroke="#93A4BE" strokeWidth={1} />
                <line x1={0} y1={v} x2={500} y2={v} stroke="#93A4BE" strokeWidth={1} />
              </g>
            ))}

            {/* Ocean Zone */}
            <rect x={445} y={0} width={55} height={500} fill="url(#ocean-fade)" />

            {/* City Building Footprints */}
            {CITY_BUILDINGS_DATA.map((b, idx) => {
              const { sx, sy } = toSvg(b.x - b.w * 0.5, b.z - b.d * 0.5);
              const sw = (b.w / WORLD_SIZE) * 500;
              const sd = (b.d / WORLD_SIZE) * 500;
              return (
                <rect
                  key={idx}
                  x={sx}
                  y={sy}
                  width={Math.max(2, sw)}
                  height={Math.max(2, sd)}
                  fill="rgba(37, 44, 56, 0.9)"
                  stroke="rgba(22, 139, 255, 0.2)"
                  strokeWidth={0.5}
                />
              );
            })}

            {/* Interconnected City Boulevards & Central Expressway */}
            {CITY_AVENUES.map((av) => {
              const p1 =
                av.axis === 'x'
                  ? toSvg(av.fixedCoord, av.start)
                  : toSvg(av.start, av.fixedCoord);
              const p2 =
                av.axis === 'x'
                  ? toSvg(av.fixedCoord, av.end)
                  : toSvg(av.end, av.fixedCoord);
              return (
                <g key={av.id}>
                  <line
                    x1={p1.sx}
                    y1={p1.sy}
                    x2={p2.sx}
                    y2={p2.sy}
                    stroke="#252C38"
                    strokeWidth={7}
                    strokeLinecap="round"
                  />
                  <line
                    x1={p1.sx}
                    y1={p1.sy}
                    x2={p2.sx}
                    y2={p2.sy}
                    stroke="#168BFF"
                    strokeWidth={1.5}
                    strokeDasharray="4 4"
                  />
                </g>
              );
            })}

            {/* Main 360° Highway Loop */}
            <path d={roadPathD} fill="none" stroke="#252C38" strokeWidth={11} strokeLinejoin="round" />
            <path d={roadPathD} fill="none" stroke="#168BFF" strokeWidth={2.2} strokeLinejoin="round" />

            {/* Central Plaza Hub */}
            <circle cx={250} cy={250} r={11} fill="#101827" stroke="#168BFF" strokeWidth={2.2} />

            {/* Biome Interactive Spawn Pins */}
            {BIOMES.map((biome) => {
              const s = ROAD_SAMPLES[biome.spawnLoopIndex];
              const { sx, sy } = toSvg(s.position.x, s.position.z);
              const isActive = biome.id === selectedBiome.id;
              return (
                <g
                  key={biome.id}
                  style={{ cursor: 'pointer' }}
                  onClick={() => setSelectedBiomeId(biome.id)}
                >
                  {isActive && (
                    <circle
                      cx={sx}
                      cy={sy}
                      r={20}
                      fill="rgba(22,139,255,0.22)"
                      stroke="#168BFF"
                      strokeWidth={1.5}
                    />
                  )}
                  <circle
                    cx={sx}
                    cy={sy}
                    r={isActive ? 8.5 : 6.5}
                    fill={isActive ? '#168BFF' : biome.accentHex}
                    stroke="#F2F6FF"
                    strokeWidth={2}
                  />
                  <text
                    x={sx}
                    y={sy - 14}
                    textAnchor="middle"
                    fill="#F2F6FF"
                    fontSize="9.5"
                    fontFamily="Orbitron, sans-serif"
                    fontWeight="700"
                  >
                    {biome.name.split(' ')[0]}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Biome Cards & Selected Info */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {BIOMES.map((biome) => {
            const active = biome.id === selectedBiome.id;
            return (
              <div
                key={biome.id}
                onClick={() => setSelectedBiomeId(biome.id)}
                className="glass-panel"
                style={{
                  padding: '16px 20px',
                  borderRadius: 12,
                  cursor: 'pointer',
                  borderColor: active ? '#168BFF' : 'rgba(242,246,255,0.1)',
                  background: active ? 'rgba(22,139,255,0.16)' : 'rgba(16,24,39,0.68)',
                  transition: 'all 0.16s ease',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <MapPin size={17} color={biome.accentHex} />
                    <span className="font-display" style={{ fontSize: '1rem', fontWeight: 800 }}>
                      {biome.name}
                    </span>
                  </div>
                  <span style={{ fontSize: '0.75rem', color: biome.accentHex, letterSpacing: '0.14em' }}>
                    {biome.subtitle}
                  </span>
                </div>
                <p style={{ fontSize: '0.88rem', color: '#93A4BE', marginTop: 6, lineHeight: 1.4 }}>
                  {biome.description}
                </p>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 8, fontSize: '0.76rem', color: '#CBD5E1' }}>
                  <Compass size={13} color="#168BFF" /> {biome.roadFocus}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
