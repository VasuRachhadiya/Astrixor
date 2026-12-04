import React, { useEffect, useRef, useState } from 'react';
import {
  CITY_AVENUES,
  ROAD_SAMPLES,
  ROAD_SAMPLE_COUNT,
} from '../world/worldMath';
import { CITY_BUILDINGS_DATA } from '../world/OpenWorld';
import { useGameStore } from '../store/gameStore';
import { multiplayerClient } from '../multiplayer/multiplayerClient';

export const MiniMap: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const currentBiome = useGameStore((s) => s.telemetry.currentBiome);
  const [compact, setCompact] = useState(
    () => typeof window !== 'undefined' && window.innerWidth <= 900
  );

  useEffect(() => {
    const onResize = () => setCompact(window.innerWidth <= 900);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const size = compact ? 116 : 196;

  // Draw radar at 12.5 FPS directly from store without React re-renders
  useEffect(() => {
    const draw = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const state = useGameStore.getState();
      const telemetry = state.telemetry;
      const activeEvent = state.activeEvent;

      const half = size / 2;
      const radius = half - 3;
      const scale = compact ? 0.11 : 0.17;

      ctx.clearRect(0, 0, size, size);

      ctx.save();
      ctx.beginPath();
      ctx.arc(half, half, radius, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(8, 11, 18, 0.84)';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(22, 139, 255, 0.55)';
      ctx.stroke();
      ctx.clip();

      const [px, , pz] = telemetry.position;
      const heading = telemetry.heading;
      const sinH = Math.sin(heading);
      const cosH = Math.cos(heading);

      const project = (wx: number, wz: number): [number, number] => {
        const dx = wx - px;
        const dz = wz - pz;
        const rightOff = dx * -cosH + dz * sinH;
        const fwdOff = dx * sinH + dz * cosH;
        return [half + rightOff * scale, half - fwdOff * scale];
      };

      // Ocean tint on East coast
      const [o1x, o1y] = project(1240, -1800);
      const [o2x, o2y] = project(1240, 1800);
      const [o3x, o3y] = project(2400, 1800);
      const [o4x, o4y] = project(2400, -1800);
      ctx.beginPath();
      ctx.moveTo(o1x, o1y);
      ctx.lineTo(o2x, o2y);
      ctx.lineTo(o3x, o3y);
      ctx.lineTo(o4x, o4y);
      ctx.closePath();
      ctx.fillStyle = 'rgba(11, 79, 138, 0.35)';
      ctx.fill();

      // City building blocks near player
      ctx.fillStyle = 'rgba(37, 44, 56, 0.72)';
      for (let i = 0; i < CITY_BUILDINGS_DATA.length; i++) {
        const b = CITY_BUILDINGS_DATA[i];
        if (Math.abs(b.x - px) > 650 || Math.abs(b.z - pz) > 650) continue;
        const hw = b.w * 0.5;
        const hd = b.d * 0.5;
        const [c1x, c1y] = project(b.x - hw, b.z - hd);
        const [c2x, c2y] = project(b.x + hw, b.z - hd);
        const [c3x, c3y] = project(b.x + hw, b.z + hd);
        const [c4x, c4y] = project(b.x - hw, b.z + hd);
        ctx.beginPath();
        ctx.moveTo(c1x, c1y);
        ctx.lineTo(c2x, c2y);
        ctx.lineTo(c3x, c3y);
        ctx.lineTo(c4x, c4y);
        ctx.closePath();
        ctx.fill();
      }

      // City Avenues
      for (let i = 0; i < CITY_AVENUES.length; i++) {
        const av = CITY_AVENUES[i];
        const [ax, ay] =
          av.axis === 'x' ? project(av.fixedCoord, av.start) : project(av.start, av.fixedCoord);
        const [bx, by] =
          av.axis === 'x' ? project(av.fixedCoord, av.end) : project(av.end, av.fixedCoord);
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.strokeStyle = '#252C38';
        ctx.lineWidth = 5;
        ctx.stroke();
        ctx.strokeStyle = 'rgba(242, 246, 255, 0.42)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      // Central Hub
      const [hubX, hubY] = project(0, 0);
      ctx.beginPath();
      ctx.arc(hubX, hubY, 44 * scale, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(22, 139, 255, 0.65)';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Main 360° Highway Loop
      ctx.beginPath();
      for (let i = 0; i < ROAD_SAMPLES.length; i += 2) {
        const s = ROAD_SAMPLES[i];
        const [mx, my] = project(s.position.x, s.position.z);
        if (i === 0) ctx.moveTo(mx, my);
        else ctx.lineTo(mx, my);
      }
      ctx.closePath();
      ctx.strokeStyle = '#252C38';
      ctx.lineWidth = 7.5;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(242, 246, 255, 0.72)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // AI Dots
      for (let i = 0; i < telemetry.aiPositions.length; i++) {
        const ai = telemetry.aiPositions[i];
        const [ax, ay] = project(ai.x, ai.z);
        ctx.beginPath();
        ctx.arc(ax, ay, ai.isRacer ? 3.8 : 2.5, 0, Math.PI * 2);
        ctx.fillStyle = ai.isRacer ? '#F59E0B' : '#94A3B8';
        ctx.fill();
      }

      // Live Multiplayer Peer Dots
      const remotePeers = multiplayerClient.getInWorldPoses();
      for (let i = 0; i < remotePeers.length; i++) {
        const rp = remotePeers[i];
        const [rx, ry] = project(rp.x, rp.z);
        ctx.beginPath();
        ctx.arc(rx, ry, 5.2, 0, Math.PI * 2);
        ctx.fillStyle = '#22C55E';
        ctx.fill();
        ctx.strokeStyle = '#F2F6FF';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }

      // Active Checkpoint
      if (activeEvent && telemetry.raceStatus !== 'finished') {
        const cpIdx = activeEvent.checkpointIndices[telemetry.currentCheckpoint] ?? activeEvent.startIndex;
        const cp = ROAD_SAMPLES[cpIdx % ROAD_SAMPLE_COUNT];
        let [cx, cy] = project(cp.position.x, cp.position.z);
        const distFromCenter = Math.hypot(cx - half, cy - half);
        if (distFromCenter > radius - 8) {
          const ratio = (radius - 8) / distFromCenter;
          cx = half + (cx - half) * ratio;
          cy = half + (cy - half) * ratio;
        }
        ctx.beginPath();
        ctx.arc(cx, cy, 6.5, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(22, 139, 255, 0.35)';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(cx, cy, 3.8, 0, Math.PI * 2);
        ctx.fillStyle = '#168BFF';
        ctx.fill();
      }

      ctx.restore();

      // North ("N") indicator
      const nx = half + -sinH * (radius - 10);
      const ny = half - -cosH * (radius - 10);
      ctx.fillStyle = '#168BFF';
      ctx.font = '700 9px Orbitron, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('N', nx, ny);

      // Player Chevron
      ctx.save();
      ctx.translate(half, half);
      ctx.beginPath();
      ctx.moveTo(0, -7);
      ctx.lineTo(5.5, 6.5);
      ctx.lineTo(0, 3.5);
      ctx.lineTo(-5.5, 6.5);
      ctx.closePath();
      ctx.fillStyle = '#168BFF';
      ctx.fill();
      ctx.strokeStyle = '#F2F6FF';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.restore();
    };

    draw();
    const id = window.setInterval(draw, 80);
    return () => window.clearInterval(id);
  }, [size, compact]);

  return (
    <div style={{ position: 'relative', width: size, height: size }}>
      <canvas ref={canvasRef} width={size} height={size} />
      <div
        className="font-display"
        style={{
          position: 'absolute',
          bottom: -17,
          left: '50%',
          transform: 'translateX(-50%)',
          fontSize: compact ? '0.56rem' : '0.68rem',
          letterSpacing: '0.14em',
          color: '#93A4BE',
          whiteSpace: 'nowrap',
        }}
      >
        {currentBiome.toUpperCase()} SECTOR
      </div>
    </div>
  );
};
