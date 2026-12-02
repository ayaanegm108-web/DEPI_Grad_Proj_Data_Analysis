import React, { useId } from 'react';

interface CityPulseLogoProps {
  className?: string;
  showGlow?: boolean;
}

/**
 * Crisp transparent vector version of the City Pulse skyline + heartbeat pulse emblem
 * (emerald green #10B981 -> sky cyan #38BDF8 gradient).
 */
export const CityPulseLogo: React.FC<CityPulseLogoProps> = ({
  className = 'h-9 w-auto',
  showGlow = true,
}) => {
  const uid = useId().replace(/:/g, '');
  const gradId = `cp-grad-${uid}`;
  const glowId = `cp-glow-${uid}`;

  return (
    <svg
      viewBox="0 0 180 118"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="12" y1="60" x2="168" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#059669" />
          <stop offset="32%" stopColor="#10B981" />
          <stop offset="62%" stopColor="#06B6D4" />
          <stop offset="100%" stopColor="#38BDF8" />
        </linearGradient>
        {showGlow && (
          <filter id={glowId} x="-25%" y="-25%" width="150%" height="150%">
            <feGaussianBlur stdDeviation="3.4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        )}
      </defs>

      {/* NYC Skyline Outlines */}
      <g
        stroke={`url(#${gradId})`}
        strokeWidth="3.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {/* 1. Far-left low building */}
        <path d="M26 78 V62 H36" />
        {/* 2. Left medium building + connector */}
        <path d="M40 78 V48 H53 V78" />
        <path d="M53 60 H60" />
        {/* 3. Slanted mid-left tower */}
        <path d="M60 76 V42 L74 33 V64" />
        <line x1="69" y1="45" x2="69" y2="57" />
        <path d="M74 56 H82" />
        {/* 4. Tallest diagonal-roof central tower + 4 horizontal right window slits */}
        <path d="M82 65 V21 L106 9 V61" />
        <line x1="97" y1="24" x2="104" y2="24" />
        <line x1="97" y1="31" x2="104" y2="31" />
        <line x1="97" y1="38" x2="104" y2="38" />
        <line x1="97" y1="45" x2="104" y2="45" />
        {/* 5. Stepped Empire-style spire skyscraper */}
        <path d="M106 47 H115" />
        <path d="M115 65 V29 H127 V76" />
        <path d="M118 29 V23 H124 V29" />
        <line x1="121" y1="12" x2="121" y2="23" />
        {/* 6. Right medium tower + fin + 3 stacked square window dots */}
        <path d="M134 76 V49 H146 V76" />
        <line x1="140" y1="41" x2="140" y2="49" />
        <rect x="139" y="55" width="2.2" height="2.2" fill={`url(#${gradId})`} stroke="none" />
        <rect x="139" y="61" width="2.2" height="2.2" fill={`url(#${gradId})`} stroke="none" />
        <rect x="139" y="67" width="2.2" height="2.2" fill={`url(#${gradId})`} stroke="none" />
        {/* 7. Far-right small building */}
        <path d="M151 62 H160 V76" />
      </g>

      {/* Heartbeat Pulse Waveform across the skyline base */}
      <path
        d="M16 84 H66 L74 68 L83 94 L92 46 L101 107 L110 66 L118 84 H166"
        stroke={`url(#${gradId})`}
        strokeWidth="4.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        filter={showGlow ? `url(#${glowId})` : undefined}
      />
    </svg>
  );
};
