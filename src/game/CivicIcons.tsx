import React from 'react';
import { BadgeId } from './types';

export const AcademyCrestSvg: React.FC<{ className?: string }> = ({ className = 'w-10 h-10' }) => (
  <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
    <path
      d="M32 4L56 14V31C56 46 45.2 56.8 32 61C18.8 56.8 8 46 8 31V14L32 4Z"
      fill="#0F172A"
      stroke="#38BDF8"
      strokeWidth="3"
    />
    <path
      d="M32 10L50 17.5V30.5C50 42.3 41.8 50.8 32 54.4C22.2 50.8 14 42.3 14 30.5V17.5L32 10Z"
      fill="#1E3A8A"
      fillOpacity="0.65"
    />
    <path
      d="M21 34H27L30 23L34 41L37 31H43"
      stroke="#FACC15"
      strokeWidth="3.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <text
      x="32"
      y="49"
      textAnchor="middle"
      fill="#E2E8F0"
      fontSize="9"
      fontWeight="800"
      fontFamily="sans-serif"
    >
      311
    </text>
  </svg>
);

const BADGE_PALETTE: Record<BadgeId, { bg: string; stroke: string; label: string }> = {
  peacekeeper: { bg: '#1D4ED8', stroke: '#93C5FD', label: 'NYPD' },
  sanitation_watch: { bg: '#15803D', stroke: '#86EFAC', label: 'DSNY' },
  parking_enforcer: { bg: '#0369A1', stroke: '#7DD3FC', label: 'PARK' },
  dot_road_crew: { bg: '#C2410C', stroke: '#FDBA74', label: 'DOT' },
  housing_advocate: { bg: '#7E22CE', stroke: '#D8B4FE', label: 'HPD' },
  gas_guardian: { bg: '#B45309', stroke: '#FDE047', label: 'GAS' },
  grid_guardian: { bg: '#0284C7', stroke: '#38BDF8', label: 'GRID' },
  park_steward: { bg: '#047857', stroke: '#6EE7B7', label: 'DPR' },
  tlc_inspector: { bg: '#CA8A04', stroke: '#FEF08A', label: 'TLC' },
  dep_sentinel: { bg: '#0E7490', stroke: '#67E8F9', label: 'DEP' },
  dob_watchdog: { bg: '#B91C1C', stroke: '#FCA5A5', label: 'DOB' },
  master_responder: { bg: '#DC2626', stroke: '#FACC15', label: 'FDNY' },
};

export const CivicBadgeSvg: React.FC<{
  badgeId: BadgeId;
  className?: string;
  unlocked?: boolean;
}> = ({ badgeId, className = 'w-6 h-6', unlocked = true }) => {
  const pal = BADGE_PALETTE[badgeId] ?? { bg: '#1E3A8A', stroke: '#38BDF8', label: '311' };
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <path
        d="M24 3L42 10.5V23C42 34.4 33.8 42.5 24 45.5C14.2 42.5 6 34.4 6 23V10.5L24 3Z"
        fill={unlocked ? pal.bg : '#1E293B'}
        stroke={unlocked ? pal.stroke : '#475569'}
        strokeWidth="2.5"
      />
      <polygon
        points="24,11 26.8,17.2 33.5,17.9 28.4,22.3 29.8,28.9 24,25.5 18.2,28.9 19.6,22.3 14.5,17.9 21.2,17.2"
        fill={unlocked ? '#FACC15' : '#64748B'}
        fillOpacity={unlocked ? 0.95 : 0.45}
      />
      <text
        x="24"
        y="38"
        textAnchor="middle"
        fill={unlocked ? '#F8FAFC' : '#94A3B8'}
        fontSize="8.5"
        fontWeight="800"
        fontFamily="sans-serif"
      >
        {pal.label}
      </text>
    </svg>
  );
};
