import React from 'react';
import { Language, MinimapMarkerType, MinimapSnapshot } from './types';

interface RadarMinimapProps {
  minimap: MinimapSnapshot;
  lang: Language;
}

const MARKER_STYLE: Record<MinimapMarkerType, { fill: string; stroke: string; r: number }> = {
  hazard: { fill: '#ef4444', stroke: '#fecaca', r: 4.5 },
  tool: { fill: '#f59e0b', stroke: '#fef3c7', r: 4.2 },
  step: { fill: '#38bdf8', stroke: '#e0f2fe', r: 4.2 },
  goal: { fill: '#10b981', stroke: '#d1fae5', r: 4.8 },
  npc: { fill: '#cbd5e1', stroke: '#334155', r: 2.3 },
};

export const RadarMinimap: React.FC<RadarMinimapProps> = ({ minimap, lang }) => {
  const size = 132;
  const center = size / 2;
  const radius = size / 2 - 6;
  const worldScale = minimap.isOutdoor ? 2.6 : 4.2;

  // Rotate world markers into camera-relative tactical PUBG radar coordinates
  const cosC = Math.cos(minimap.camYaw);
  const sinC = Math.sin(minimap.camYaw);

  const projectPoint = (wx: number, wz: number) => {
    const dx = wx - minimap.playerX;
    const dz = wz - minimap.playerZ;
    // Camera forward is (-sin(camYaw), -cos(camYaw)); right is (cos(camYaw), -sin(camYaw))
    const rx = dx * cosC - dz * sinC;
    const ry = dx * sinC + dz * cosC;
    let sx = rx * worldScale;
    let sy = ry * worldScale;
    const dist = Math.hypot(sx, sy);
    const maxR = radius - 6;
    const clamped = dist > maxR;
    if (clamped && dist > 0.001) {
      sx = (sx / dist) * maxR;
      sy = (sy / dist) * maxR;
    }
    return { x: center + sx, y: center + sy, clamped };
  };

  // Cardinal North indicator rotated with camera yaw
  const northX = center - sinC * (radius - 2);
  const northY = center - cosC * (radius - 2);

  // Player heading relative to camera forward
  const relHeadingDeg = ((-minimap.playerYaw + minimap.camYaw + Math.PI) * 180) / Math.PI;

  return (
    <div className="bg-[#0b1320]/90 border border-slate-600/70 rounded-2xl p-2 shadow-2xl select-none">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <defs>
            <clipPath id="radar-clip">
              <circle cx={center} cy={center} r={radius} />
            </clipPath>
            <radialGradient id="radar-bg" cx="50%" cy="50%" r="55%">
              <stop offset="0%" stopColor="#122338" />
              <stop offset="100%" stopColor="#070e18" />
            </radialGradient>
          </defs>

          {/* Radar Base Disc */}
          <circle cx={center} cy={center} r={radius} fill="url(#radar-bg)" stroke="#38bdf8" strokeOpacity="0.45" strokeWidth="1.5" />

          {/* Rotated Street / Hallway Footprint */}
          <g clipPath="url(#radar-clip)">
            <g
              transform={`translate(${center}, ${center}) rotate(${(minimap.camYaw * 180) / Math.PI}) translate(${-minimap.playerX * worldScale}, ${-minimap.playerZ * worldScale})`}
            >
              {minimap.isOutdoor ? (
                <>
                  {/* Sidewalks */}
                  <rect x={-13.2 * worldScale} y={-40 * worldScale} width={7.2 * worldScale} height={80 * worldScale} fill="#334155" fillOpacity="0.55" />
                  <rect x={6.0 * worldScale} y={-40 * worldScale} width={7.2 * worldScale} height={80 * worldScale} fill="#334155" fillOpacity="0.55" />
                  {/* Asphalt Road */}
                  <rect x={-6.0 * worldScale} y={-40 * worldScale} width={12.0 * worldScale} height={80 * worldScale} fill="#1e293b" fillOpacity="0.88" />
                  {/* Double yellow center line */}
                  <line x1={0} y1={-40 * worldScale} x2={0} y2={40 * worldScale} stroke="#facc15" strokeOpacity="0.55" strokeWidth="1" strokeDasharray="3 3" />
                  {/* Park green zone */}
                  <rect x={6.8 * worldScale} y={-24 * worldScale} width={8.5 * worldScale} height={18 * worldScale} fill="#166534" fillOpacity="0.5" />
                </>
              ) : (
                <>
                  {/* Indoor Manhattan Hallway */}
                  <rect x={-4.3 * worldScale} y={-14.5 * worldScale} width={8.6 * worldScale} height={29 * worldScale} fill="#1e293b" stroke="#64748b" strokeWidth="1.2" />
                </>
              )}
            </g>

            {/* Tactical Concentric Range Rings + Crosshairs */}
            <circle cx={center} cy={center} r={radius * 0.36} fill="none" stroke="#38bdf8" strokeOpacity="0.18" strokeWidth="0.9" />
            <circle cx={center} cy={center} r={radius * 0.7} fill="none" stroke="#38bdf8" strokeOpacity="0.18" strokeWidth="0.9" />
            <line x1={center} y1={6} x2={center} y2={size - 6} stroke="#38bdf8" strokeOpacity="0.12" strokeWidth="0.8" />
            <line x1={6} y1={center} x2={size - 6} y2={center} stroke="#38bdf8" strokeOpacity="0.12" strokeWidth="0.8" />

            {/* Camera FOV Cone */}
            <path
              d={`M ${center} ${center} L ${center - 24} ${center - 44} A 50 50 0 0 1 ${center + 24} ${center - 44} Z`}
              fill="#38bdf8"
              fillOpacity="0.15"
            />

            {/* World Markers (Hazards, Tools, Steps, 311 Goals, NPCs) */}
            {minimap.markers.map((m) => {
              const p = projectPoint(m.x, m.z);
              const st = MARKER_STYLE[m.type];
              if (m.type === 'hazard') {
                return (
                  <g key={m.id} transform={`translate(${p.x}, ${p.y})`}>
                    <polygon points="0,-5 4.8,4 -4.8,4" fill={st.fill} stroke={st.stroke} strokeWidth="1" />
                  </g>
                );
              }
              if (m.type === 'tool') {
                return (
                  <g key={m.id} transform={`translate(${p.x}, ${p.y})`}>
                    <rect x="-3.4" y="-3.4" width="6.8" height="6.8" transform="rotate(45)" fill={st.fill} stroke={st.stroke} strokeWidth="1" />
                  </g>
                );
              }
              return (
                <circle
                  key={m.id}
                  cx={p.x}
                  cy={p.y}
                  r={p.clamped && m.type !== 'npc' ? st.r * 0.85 : st.r}
                  fill={st.fill}
                  stroke={st.stroke}
                  strokeWidth={m.type === 'npc' ? 0.6 : 1.2}
                />
              );
            })}

            {/* Player Arrow in Center */}
            <g transform={`translate(${center}, ${center}) rotate(${relHeadingDeg})`}>
              <polygon points="0,-6.5 4.8,5 0,2.5 -4.8,5" fill="#facc15" stroke="#0f172a" strokeWidth="1" />
            </g>
          </g>

          {/* Rotating North Compass Tag */}
          <circle cx={northX} cy={northY} r="6.5" fill="#0f172a" stroke="#38bdf8" strokeWidth="1" />
          <text
            x={northX}
            y={northY + 2.6}
            textAnchor="middle"
            fill="#38bdf8"
            fontSize="7.5"
            fontWeight="800"
            fontFamily="sans-serif"
          >
            N
          </text>
        </svg>
      </div>

      {/* Compact Legend */}
      <div className="mt-1.5 flex items-center justify-between px-1 text-[9px] font-semibold text-slate-300">
        <span className="inline-flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-rose-500 inline-block" />
          {lang === 'ar' ? 'خطر' : 'Hazard'}
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-amber-400 inline-block" />
          {lang === 'ar' ? 'أداة' : 'Tool'}
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block" />
          {lang === 'ar' ? 'هدف' : '311'}
        </span>
      </div>
    </div>
  );
};
