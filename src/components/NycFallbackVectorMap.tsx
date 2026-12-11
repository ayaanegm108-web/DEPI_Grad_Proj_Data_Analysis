import React, { useMemo, useRef } from 'react';
import { Crosshair, MapPin, RefreshCw } from 'lucide-react';
import { BoroughId, CivicTicket, Language } from '../types';
import { CATEGORY_META } from '../data/nycData';

interface NycFallbackVectorMapProps {
  mode: 'explorer' | 'picker';
  language: Language;
  darkMode: boolean;
  tickets: CivicTicket[];
  selectedBorough?: BoroughId | 'all';
  selectedTicket?: CivicTicket | null;
  onSelectTicket?: (ticket: CivicTicket) => void;
  onSelectBorough?: (borough: BoroughId) => void;
  // Picker mode props
  pinLat?: number;
  pinLng?: number;
  hasDuplicateWithin200m?: boolean;
  onPickLocation?: (lat: number, lng: number, borough: BoroughId) => void;
  // Optional retry callback when user wants to re-attempt Google Maps
  onRetryLiveMap?: () => void;
  statusNote?: string;
}

// Accurate NYC bounding box for equirectangular SVG projection (viewBox 0 0 640 460)
const NYC_BOUNDS = {
  minLat: 40.485,
  maxLat: 40.925,
  minLng: -74.265,
  maxLng: -73.695,
};

const SVG_W = 640;
const SVG_H = 460;

function projectToSvg(lat: number, lng: number): { x: number; y: number } {
  const clampedLat = Math.max(NYC_BOUNDS.minLat, Math.min(NYC_BOUNDS.maxLat, lat));
  const clampedLng = Math.max(NYC_BOUNDS.minLng, Math.min(NYC_BOUNDS.maxLng, lng));
  const x =
    ((clampedLng - NYC_BOUNDS.minLng) / (NYC_BOUNDS.maxLng - NYC_BOUNDS.minLng)) *
    SVG_W;
  const y =
    ((NYC_BOUNDS.maxLat - clampedLat) / (NYC_BOUNDS.maxLat - NYC_BOUNDS.minLat)) *
    SVG_H;
  return { x, y };
}

function unprojectFromSvg(x: number, y: number): { lat: number; lng: number } {
  const lng =
    NYC_BOUNDS.minLng + (x / SVG_W) * (NYC_BOUNDS.maxLng - NYC_BOUNDS.minLng);
  const lat =
    NYC_BOUNDS.maxLat - (y / SVG_H) * (NYC_BOUNDS.maxLat - NYC_BOUNDS.minLat);
  return {
    lat: Number(lat.toFixed(6)),
    lng: Number(lng.toFixed(6)),
  };
}

const BOROUGH_CENTERS: Record<BoroughId, { lat: number; lng: number }> = {
  manhattan: { lat: 40.7831, lng: -73.9712 },
  brooklyn: { lat: 40.6782, lng: -73.9442 },
  queens: { lat: 40.7282, lng: -73.7949 },
  bronx: { lat: 40.8448, lng: -73.8648 },
  staten_island: { lat: 40.5795, lng: -74.1502 },
};

function inferNearestBorough(lat: number, lng: number): BoroughId {
  let best: BoroughId = 'manhattan';
  let bestDist = Number.POSITIVE_INFINITY;
  for (const [id, center] of Object.entries(BOROUGH_CENTERS) as Array<
    [BoroughId, { lat: number; lng: number }]
  >) {
    const dLat = center.lat - lat;
    const dLng = center.lng - lng;
    const dist = dLat * dLat + dLng * dLng;
    if (dist < bestDist) {
      bestDist = dist;
      best = id;
    }
  }
  return best;
}

// Simplified geographic silhouettes of all 5 NYC boroughs projected cleanly into 640x460
const BOROUGH_POLYGONS: Array<{
  id: BoroughId;
  nameEn: string;
  nameAr: string;
  labelX: number;
  labelY: number;
  points: Array<[number, number]>; // [lat, lng]
}> = [
  {
    id: 'bronx',
    nameEn: 'The Bronx',
    nameAr: 'برونكس',
    labelX: 432,
    labelY: 78,
    points: [
      [40.915, -73.912],
      [40.903, -73.835],
      [40.88, -73.78],
      [40.845, -73.785],
      [40.808, -73.812],
      [40.8, -73.905],
      [40.818, -73.932],
      [40.875, -73.922],
    ],
  },
  {
    id: 'manhattan',
    nameEn: 'Manhattan',
    nameAr: 'مانهاتن',
    labelX: 300,
    labelY: 185,
    points: [
      [40.876, -73.926],
      [40.869, -73.911],
      [40.804, -73.932],
      [40.768, -73.946],
      [40.728, -73.972],
      [40.701, -74.015],
      [40.715, -74.018],
      [40.764, -73.998],
      [40.815, -73.964],
      [40.855, -73.944],
    ],
  },
  {
    id: 'queens',
    nameEn: 'Queens',
    nameAr: 'كوينز',
    labelX: 486,
    labelY: 224,
    points: [
      [40.796, -73.915],
      [40.798, -73.83],
      [40.778, -73.74],
      [40.735, -73.706],
      [40.66, -73.735],
      [40.585, -73.775],
      [40.562, -73.885],
      [40.642, -73.855],
      [40.692, -73.895],
      [40.728, -73.932],
      [40.766, -73.938],
    ],
  },
  {
    id: 'brooklyn',
    nameEn: 'Brooklyn',
    nameAr: 'بروكلين',
    labelX: 356,
    labelY: 318,
    points: [
      [40.736, -73.956],
      [40.722, -73.928],
      [40.69, -73.896],
      [40.645, -73.862],
      [40.585, -73.895],
      [40.572, -73.978],
      [40.618, -74.038],
      [40.668, -74.015],
      [40.704, -73.996],
    ],
  },
  {
    id: 'staten_island',
    nameEn: 'Staten Island',
    nameAr: 'ستاتن آيلاند',
    labelX: 130,
    labelY: 358,
    points: [
      [40.648, -74.162],
      [40.646, -74.072],
      [40.605, -74.055],
      [40.548, -74.122],
      [40.498, -74.248],
      [40.535, -74.252],
      [40.604, -74.205],
    ],
  },
];

export const NycFallbackVectorMap: React.FC<NycFallbackVectorMapProps> = ({
  mode,
  language,
  darkMode,
  tickets,
  selectedBorough = 'all',
  selectedTicket,
  onSelectTicket,
  onSelectBorough,
  pinLat,
  pinLng,
  hasDuplicateWithin200m = false,
  onPickLocation,
  onRetryLiveMap,
  statusNote,
}) => {
  const isAr = language === 'ar';
  const svgRef = useRef<SVGSVGElement | null>(null);

  const polygonPaths = useMemo(
    () =>
      BOROUGH_POLYGONS.map((b) => {
        const pts = b.points
          .map(([lat, lng]) => {
            const p = projectToSvg(lat, lng);
            return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
          })
          .join(' ');
        return { ...b, svgPoints: pts };
      }),
    []
  );

  const projectedPin = useMemo(() => {
    if (
      mode !== 'picker' ||
      typeof pinLat !== 'number' ||
      typeof pinLng !== 'number' ||
      !Number.isFinite(pinLat) ||
      !Number.isFinite(pinLng)
    ) {
      return null;
    }
    return projectToSvg(pinLat, pinLng);
  }, [mode, pinLat, pinLng]);

  const handleSvgClick = (event: React.MouseEvent<SVGSVGElement>) => {
    if (mode !== 'picker' || !onPickLocation || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const x = ((event.clientX - rect.left) / rect.width) * SVG_W;
    const y = ((event.clientY - rect.top) / rect.height) * SVG_H;
    const { lat, lng } = unprojectFromSvg(x, y);
    const detectedBorough = inferNearestBorough(lat, lng);
    onPickLocation(lat, lng, detectedBorough);
  };

  return (
    <div
      className={`relative w-full h-full select-none overflow-hidden ${
        darkMode ? 'bg-[#071527]' : 'bg-[#EBF4F8]'
      }`}
    >
      {/* Top Vector Map Context Bar */}
      <div className="absolute top-2.5 inset-x-2.5 z-10 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div
          className={`pointer-events-auto inline-flex items-center gap-2 px-2.5 py-1 rounded-md border text-[11px] font-medium backdrop-blur-sm ${
            darkMode
              ? 'bg-[#061324]/85 border-teal-500/30 text-slate-200'
              : 'bg-white/90 border-slate-300 text-slate-700'
          }`}
        >
          <MapPin className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
          <span>
            {statusNote ||
              (isAr
                ? 'خريطة الأحياء الخمسة التفاعلية (وضع المتجهات دون اتصال)'
                : 'NYC 5-Borough Interactive Vector Map (Offline Fallback)')}
          </span>
        </div>

        {onRetryLiveMap && (
          <button
            type="button"
            onClick={onRetryLiveMap}
            className={`pointer-events-auto inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-semibold transition-colors cursor-pointer ${
              darkMode
                ? 'bg-[#0A1E36]/90 border-slate-700 text-slate-200 hover:border-teal-400/60 hover:text-white'
                : 'bg-white/90 border-slate-300 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <RefreshCw className="w-3 h-3 text-[#38BDF8]" />
            <span>{isAr ? 'إعادة المحاولة' : 'Retry Live Tiles'}</span>
          </button>
        )}
      </div>

      {/* Pure React SVG 5-Borough NYC Map (Zero marker.js dependency) */}
      <svg
        ref={svgRef}
        viewBox={`0 0 ${SVG_W} ${SVG_H}`}
        preserveAspectRatio="xMidYMid meet"
        onClick={handleSvgClick}
        className={`w-full h-full ${mode === 'picker' ? 'cursor-crosshair' : ''}`}
        role="img"
        aria-label={
          isAr
            ? 'خريطة نيويورك التفاعلية للأحياء الخمسة'
            : 'Interactive New York City 5-borough vector map'
        }
      >
        <defs>
          <pattern
            id="nyc-vector-grid"
            width="32"
            height="32"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 32 0 L 0 0 0 32"
              fill="none"
              stroke={darkMode ? 'rgba(56, 189, 248, 0.08)' : 'rgba(15, 23, 42, 0.06)'}
              strokeWidth="1"
            />
          </pattern>
        </defs>

        {/* Harbor / Water Grid Backdrop */}
        <rect width={SVG_W} height={SVG_H} fill="url(#nyc-vector-grid)" />

        {/* Subtle Harbor Water Label */}
        <text
          x="230"
          y="330"
          fill={darkMode ? 'rgba(148, 163, 184, 0.25)' : 'rgba(15, 23, 42, 0.2)'}
          fontSize="10"
          fontWeight="600"
          letterSpacing="2"
        >
          NEW YORK HARBOR
        </text>

        {/* Five NYC Borough Polygons */}
        {polygonPaths.map((b) => {
          const isSelected = selectedBorough === b.id;
          const isDimmed =
            mode === 'explorer' && selectedBorough !== 'all' && !isSelected;

          const fill = isSelected
            ? darkMode
              ? 'rgba(16, 185, 129, 0.26)'
              : 'rgba(16, 185, 129, 0.22)'
            : darkMode
            ? 'rgba(15, 34, 58, 0.92)'
            : 'rgba(255, 255, 255, 0.92)';

          const stroke = isSelected
            ? '#10B981'
            : darkMode
            ? 'rgba(56, 189, 248, 0.35)'
            : 'rgba(100, 116, 139, 0.45)';

          return (
            <g
              key={b.id}
              opacity={isDimmed ? 0.45 : 1}
              className={mode === 'explorer' && onSelectBorough ? 'cursor-pointer' : ''}
              onClick={(e) => {
                if (mode === 'explorer' && onSelectBorough) {
                  e.stopPropagation();
                  onSelectBorough(b.id);
                }
              }}
            >
              <polygon
                points={b.svgPoints}
                fill={fill}
                stroke={stroke}
                strokeWidth={isSelected ? 2.2 : 1.25}
                strokeLinejoin="round"
              />
              <text
                x={b.labelX}
                y={b.labelY}
                textAnchor="middle"
                fill={
                  isSelected
                    ? darkMode
                      ? '#34D399'
                      : '#047857'
                    : darkMode
                    ? '#94A3B8'
                    : '#334155'
                }
                fontSize="11"
                fontWeight="700"
                className="pointer-events-none"
              >
                {isAr ? b.nameAr : b.nameEn}
              </text>
            </g>
          );
        })}

        {/* Active 311 Incident Markers */}
        {tickets.slice(0, 60).map((ticket) => {
          if (!Number.isFinite(ticket.lat) || !Number.isFinite(ticket.lng)) {
            return null;
          }
          const pos = projectToSvg(ticket.lat, ticket.lng);
          const meta = CATEGORY_META[ticket.category];
          const isSelected = selectedTicket?.id === ticket.id;

          return (
            <g
              key={ticket.id}
              transform={`translate(${pos.x.toFixed(1)}, ${pos.y.toFixed(1)})`}
              className={mode === 'explorer' && onSelectTicket ? 'cursor-pointer' : ''}
              onClick={(e) => {
                if (mode === 'explorer' && onSelectTicket) {
                  e.stopPropagation();
                  onSelectTicket(ticket);
                  onSelectBorough?.(ticket.borough);
                }
              }}
            >
              <title>{`${ticket.id}: ${ticket.title} (${ticket.address})`}</title>
              {isSelected && (
                <circle
                  r={13}
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="2"
                  opacity="0.85"
                />
              )}
              <circle
                r={isSelected ? 8 : mode === 'picker' ? 4.5 : 6}
                fill={meta.color}
                stroke={isSelected ? '#FFFFFF' : darkMode ? '#061324' : '#FFFFFF'}
                strokeWidth={isSelected ? 2.2 : 1.4}
              />
            </g>
          );
        })}

        {/* Citizen Picker Dropped Pin + 200m Duplicate Detection Ring */}
        {projectedPin && (
          <g
            transform={`translate(${projectedPin.x.toFixed(1)}, ${projectedPin.y.toFixed(1)})`}
            className="pointer-events-none"
          >
            <circle
              r={26}
              fill={hasDuplicateWithin200m ? 'rgba(245, 158, 11, 0.22)' : 'rgba(16, 185, 129, 0.22)'}
              stroke={hasDuplicateWithin200m ? '#F59E0B' : '#10B981'}
              strokeWidth="2"
              strokeDasharray="4 3"
            />
            <circle
              r={7.5}
              fill={hasDuplicateWithin200m ? '#D97706' : '#10B981'}
              stroke="#FFFFFF"
              strokeWidth="2.2"
            />
          </g>
        )}
      </svg>

      {/* Picker Mode Coordinate Hint Footer */}
      {mode === 'picker' && typeof pinLat === 'number' && typeof pinLng === 'number' && (
        <div
          className={`absolute bottom-2.5 inset-x-2.5 z-10 flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 rounded-md border text-[11px] backdrop-blur-sm ${
            darkMode
              ? 'bg-[#061324]/88 border-slate-700/80 text-slate-300'
              : 'bg-white/92 border-slate-300 text-slate-700'
          }`}
        >
          <span className="inline-flex items-center gap-1.5">
            <Crosshair className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
            <span>
              {isAr
                ? 'انقر في أي مكان داخل الأحياء الخمسة لتحديد نقطة البلاغ'
                : 'Click anywhere across the 5 boroughs to place your 311 pin'}
            </span>
          </span>
          <span className="font-mono-tabular text-[10px] text-[#38BDF8]">
            {pinLat.toFixed(4)}, {pinLng.toFixed(4)}
          </span>
        </div>
      )}

      {/* Explorer Mode Selected Ticket Quick Overlay */}
      {mode === 'explorer' && selectedTicket && (
        <div
          className={`absolute bottom-2.5 start-2.5 max-w-[300px] z-10 px-3 py-2 rounded-lg border text-xs backdrop-blur-md shadow-lg ${
            darkMode
              ? 'bg-[#061324]/92 border-slate-700 text-slate-100'
              : 'bg-white/95 border-slate-300 text-slate-900'
          }`}
        >
          <div className="text-[10px] font-mono-tabular font-semibold text-[#10B981]">
            {selectedTicket.id} · {selectedTicket.agency}
          </div>
          <div className="font-bold truncate mt-0.5">{selectedTicket.title}</div>
          <div className="text-[11px] text-slate-400 truncate">
            {selectedTicket.address}
          </div>
        </div>
      )}
    </div>
  );
};
