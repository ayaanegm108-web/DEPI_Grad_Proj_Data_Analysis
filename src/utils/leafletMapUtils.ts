import L from 'leaflet';
import { BoroughId, Language } from '../types';
import { NYC_ADDRESS_PRESETS } from '../data/nycData';

export const OSM_STANDARD_TILE_URL =
  'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';

export const LEAFLET_TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors';

export function createTileLayer(_darkMode?: boolean): L.TileLayer {
  return L.tileLayer(OSM_STANDARD_TILE_URL, {
    attribution: LEAFLET_TILE_ATTRIBUTION,
    subdomains: 'abc',
    maxZoom: 19,
  });
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Pure inline-SVG Leaflet DivIcon for 311 hotspot pins.
 * Avoids Leaflet's default PNG asset path issues in Vite/Vercel production builds.
 */
export function createIncidentPinIcon(options: {
  color: string;
  borderColor: string;
  glyph: string;
  isSelected?: boolean;
  compact?: boolean;
}): L.DivIcon {
  const { color, borderColor, glyph, isSelected = false, compact = false } = options;
  const size = isSelected ? 38 : compact ? 26 : 32;
  const height = Math.round(size * 1.25);
  const stroke = isSelected ? '#FFFFFF' : borderColor;
  const strokeWidth = isSelected ? 2.6 : 1.8;
  const fontSize = isSelected ? 12 : compact ? 9 : 11;

  const html = `
    <div style="position:relative;width:${size}px;height:${height}px;display:flex;align-items:center;justify-content:center;filter:drop-shadow(0 3px 6px rgba(2,6,23,0.55));">
      <svg width="${size}" height="${height}" viewBox="0 0 32 40" fill="none" xmlns="http://www.w3.org/2000/svg">
        ${
          isSelected
            ? `<circle cx="16" cy="15" r="14.5" fill="none" stroke="#FFFFFF" stroke-opacity="0.7" stroke-width="1.8" />`
            : ''
        }
        <path d="M16 2C8.82 2 3 7.82 3 15C3 24.4 16 38 16 38C16 38 29 24.4 29 15C29 7.82 23.18 2 16 2Z" fill="${escapeHtml(color)}" stroke="${escapeHtml(stroke)}" stroke-width="${strokeWidth}" />
        <text x="16" y="19" text-anchor="middle" fill="#FFFFFF" font-family="Plus Jakarta Sans, system-ui, sans-serif" font-size="${fontSize}" font-weight="800">${escapeHtml(glyph)}</text>
      </svg>
    </div>
  `;

  return L.divIcon({
    className: 'cp-leaflet-div-icon',
    html,
    iconSize: [size, height],
    iconAnchor: [size / 2, height],
    popupAnchor: [0, -height + 4],
  });
}

/**
 * Pure inline-SVG Leaflet DivIcon for the citizen's draggable incident drop pin.
 */
export function createDraggablePinIcon(isWarning: boolean): L.DivIcon {
  const fill = isWarning ? '#D97706' : '#10B981';
  const ring = isWarning ? 'rgba(245, 158, 11, 0.32)' : 'rgba(16, 185, 129, 0.32)';

  const html = `
    <div style="position:relative;width:40px;height:48px;display:flex;align-items:center;justify-content:center;filter:drop-shadow(0 4px 8px rgba(2,6,23,0.6));cursor:grab;">
      <svg width="40" height="48" viewBox="0 0 40 48" fill="none" xmlns="http://www.w3.org/2000/svg">
        <circle cx="20" cy="18" r="17" fill="${ring}" />
        <path d="M20 3C11.72 3 5 9.72 5 18C5 29.25 20 45 20 45C20 45 35 29.25 35 18C35 9.72 28.28 3 20 3Z" fill="${fill}" stroke="#FFFFFF" stroke-width="2.5" />
        <circle cx="20" cy="18" r="5.5" fill="#FFFFFF" />
      </svg>
    </div>
  `;

  return L.divIcon({
    className: 'cp-leaflet-div-icon',
    html,
    iconSize: [40, 48],
    iconAnchor: [20, 48],
    popupAnchor: [0, -44],
  });
}

export const BOROUGH_CENTERS: Record<BoroughId, { lat: number; lng: number }> = {
  manhattan: { lat: 40.7831, lng: -73.9712 },
  brooklyn: { lat: 40.6782, lng: -73.9442 },
  queens: { lat: 40.7282, lng: -73.7949 },
  bronx: { lat: 40.8448, lng: -73.8648 },
  staten_island: { lat: 40.5795, lng: -74.1502 },
};

export function inferBoroughFromTextOrCoords(
  text = '',
  lat?: number,
  lng?: number
): BoroughId {
  const lower = text.toLowerCase();
  if (lower.includes('brooklyn') || lower.includes('kings county')) return 'brooklyn';
  if (lower.includes('queens')) return 'queens';
  if (lower.includes('bronx')) return 'bronx';
  if (lower.includes('staten island') || lower.includes('richmond county')) {
    return 'staten_island';
  }
  if (
    lower.includes('manhattan') ||
    lower.includes('new york county') ||
    lower.includes('new york, ny')
  ) {
    return 'manhattan';
  }

  if (typeof lat === 'number' && typeof lng === 'number') {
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

  return 'manhattan';
}

export interface OsmAddressSuggestion {
  id: string;
  label: string;
  lat: number;
  lng: number;
  borough: BoroughId;
}

/**
 * Zero-API-key NYC street address search combining instant curated presets +
 * OpenStreetMap Nominatim (bounded to New York City).
 */
export async function searchNycAddressOsm(
  query: string,
  language: Language,
  signal?: AbortSignal
): Promise<OsmAddressSuggestion[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const lower = trimmed.toLowerCase();
  const presetMatches: OsmAddressSuggestion[] = NYC_ADDRESS_PRESETS.filter(
    (p) =>
      p.address.toLowerCase().includes(lower) ||
      p.label.toLowerCase().includes(lower) ||
      p.borough.toLowerCase().includes(lower)
  )
    .slice(0, 4)
    .map((p, idx) => ({
      id: `preset-${idx}-${p.address}`,
      label: p.address,
      lat: p.lat,
      lng: p.lng,
      borough: p.borough,
    }));

  if (trimmed.length < 3) {
    return presetMatches;
  }

  try {
    const params = new URLSearchParams({
      format: 'jsonv2',
      addressdetails: '1',
      limit: '5',
      countrycodes: 'us',
      viewbox: '-74.26,40.92,-73.70,40.48',
      bounded: '1',
      q: `${trimmed}, New York City`,
      'accept-language': language === 'ar' ? 'en' : language,
    });
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?${params.toString()}`,
      { signal }
    );
    if (!res.ok) return presetMatches;
    const rows = (await res.json()) as Array<{
      place_id: number;
      display_name: string;
      lat: string;
      lon: string;
      address?: Record<string, string>;
    }>;

    const osmMatches: OsmAddressSuggestion[] = rows
      .map((row) => {
        const lat = Number(row.lat);
        const lng = Number(row.lon);
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
        const addr = row.address ?? {};
        const shortStreet = [addr.house_number, addr.road].filter(Boolean).join(' ');
        const neighborhood =
          addr.suburb || addr.borough || addr.city_district || addr.neighbourhood || '';
        const zip = addr.postcode || '';
        const conciseLabel = shortStreet
          ? [shortStreet, neighborhood, 'NY', zip].filter(Boolean).join(', ')
          : row.display_name.split(',').slice(0, 3).join(', ');
        return {
          id: `osm-${row.place_id}`,
          label: conciseLabel,
          lat: Number(lat.toFixed(6)),
          lng: Number(lng.toFixed(6)),
          borough: inferBoroughFromTextOrCoords(row.display_name, lat, lng),
        };
      })
      .filter((item): item is OsmAddressSuggestion => item !== null);

    // Merge deduplicated results (presets first, then live OSM matches)
    const seen = new Set(presetMatches.map((m) => m.label.toLowerCase()));
    const combined = [...presetMatches];
    for (const item of osmMatches) {
      if (!seen.has(item.label.toLowerCase())) {
        seen.add(item.label.toLowerCase());
        combined.push(item);
      }
    }
    return combined.slice(0, 6);
  } catch {
    return presetMatches;
  }
}

/**
 * Zero-API-key reverse geocoding via OpenStreetMap Nominatim with safe fallback.
 */
export async function reverseGeocodeOsm(
  lat: number,
  lng: number,
  language: Language
): Promise<{ formattedAddress: string; borough: BoroughId } | null> {
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 5000);
    const params = new URLSearchParams({
      format: 'jsonv2',
      lat: String(lat),
      lon: String(lng),
      zoom: '18',
      addressdetails: '1',
      'accept-language': language === 'ar' ? 'en' : language,
    });
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?${params.toString()}`,
      { signal: controller.signal }
    );
    window.clearTimeout(timer);
    if (!res.ok) return null;

    const data = (await res.json()) as {
      display_name?: string;
      address?: Record<string, string>;
    };
    const addr = data.address ?? {};
    const street = [addr.house_number, addr.road].filter(Boolean).join(' ');
    const area =
      addr.suburb || addr.borough || addr.city_district || addr.neighbourhood || 'New York';
    const zip = addr.postcode || '';
    const formattedAddress = street
      ? [street, area, 'NY', zip].filter(Boolean).join(', ')
      : data.display_name?.split(',').slice(0, 3).join(', ') || '';

    if (!formattedAddress) return null;

    return {
      formattedAddress,
      borough: inferBoroughFromTextOrCoords(data.display_name || formattedAddress, lat, lng),
    };
  } catch {
    return null;
  }
}

export interface NearbyCivicLandmark {
  id: string;
  name: string;
  address: string;
  primaryType: string;
  borough: BoroughId;
  lat: number;
  lng: number;
  osmUrl: string;
  distanceMeters: number;
}

const NYC_CIVIC_LANDMARKS: Array<Omit<NearbyCivicLandmark, 'osmUrl' | 'distanceMeters'>> = [
  {
    id: 'nypd-115',
    name: 'NYPD 115th Precinct',
    address: '92-15 Northern Blvd, Jackson Heights, NY 11372',
    primaryType: 'Police Precinct',
    borough: 'queens',
    lat: 40.7575,
    lng: -73.8757,
  },
  {
    id: 'fdny-e289',
    name: 'FDNY Engine 289 / Ladder 138',
    address: '97-28 43rd Ave, Corona, NY 11368',
    primaryType: 'Fire Station',
    borough: 'queens',
    lat: 40.7453,
    lng: -73.8644,
  },
  {
    id: 'mta-junction-7',
    name: 'Junction Blvd Subway Station (7 Train)',
    address: 'Junction Blvd & Roosevelt Ave, Corona, NY 11368',
    primaryType: 'Transit Hub',
    borough: 'queens',
    lat: 40.7491,
    lng: -73.8695,
  },
  {
    id: 'nyc-h-elmhurst',
    name: 'NYC Health + Hospitals / Elmhurst',
    address: '79-01 Broadway, Elmhurst, NY 11373',
    primaryType: 'Public Hospital',
    borough: 'queens',
    lat: 40.7445,
    lng: -73.8861,
  },
  {
    id: 'nypd-77',
    name: 'NYPD 77th Precinct',
    address: '127 Utica Ave, Brooklyn, NY 11213',
    primaryType: 'Police Precinct',
    borough: 'brooklyn',
    lat: 40.6746,
    lng: -73.9304,
  },
  {
    id: 'fdny-e219',
    name: 'FDNY Engine 219 / Ladder 105',
    address: '494 Dean St, Brooklyn, NY 11217',
    primaryType: 'Fire Station',
    borough: 'brooklyn',
    lat: 40.6828,
    lng: -73.9742,
  },
  {
    id: 'mta-atlantic-barclays',
    name: 'Atlantic Ave – Barclays Center Hub',
    address: 'Flatbush Ave & Atlantic Ave, Brooklyn, NY 11217',
    primaryType: 'Transit Hub',
    borough: 'brooklyn',
    lat: 40.6844,
    lng: -73.9776,
  },
  {
    id: 'nyc-h-kings',
    name: 'NYC Health + Hospitals / Kings County',
    address: '451 Clarkson Ave, Brooklyn, NY 11203',
    primaryType: 'Public Hospital',
    borough: 'brooklyn',
    lat: 40.6562,
    lng: -73.9445,
  },
  {
    id: 'nypd-19',
    name: 'NYPD 19th Precinct',
    address: '153 E 67th St, New York, NY 10065',
    primaryType: 'Police Precinct',
    borough: 'manhattan',
    lat: 40.7672,
    lng: -73.9636,
  },
  {
    id: 'fdny-e54',
    name: 'FDNY Engine 54 / Ladder 4',
    address: '782 8th Ave, New York, NY 10036',
    primaryType: 'Fire Station',
    borough: 'manhattan',
    lat: 40.7607,
    lng: -73.9873,
  },
  {
    id: 'nyc-h-bellevue',
    name: 'NYC Health + Hospitals / Bellevue',
    address: '462 1st Ave, New York, NY 10016',
    primaryType: 'Public Hospital',
    borough: 'manhattan',
    lat: 40.7392,
    lng: -73.9754,
  },
  {
    id: 'nyc-city-hall',
    name: 'New York City Hall & Civic Center',
    address: 'City Hall Park, New York, NY 10007',
    primaryType: 'Municipal Hub',
    borough: 'manhattan',
    lat: 40.7128,
    lng: -74.006,
  },
  {
    id: 'nypd-44',
    name: 'NYPD 44th Precinct',
    address: '2 E 169th St, Bronx, NY 10452',
    primaryType: 'Police Precinct',
    borough: 'bronx',
    lat: 40.8373,
    lng: -73.9197,
  },
  {
    id: 'fdny-e68',
    name: 'FDNY Engine 68 / Ladder 49',
    address: '1160 Ogden Ave, Bronx, NY 10452',
    primaryType: 'Fire Station',
    borough: 'bronx',
    lat: 40.8364,
    lng: -73.9277,
  },
  {
    id: 'nyc-h-lincoln',
    name: 'NYC Health + Hospitals / Lincoln',
    address: '234 E 149th St, Bronx, NY 10451',
    primaryType: 'Public Hospital',
    borough: 'bronx',
    lat: 40.8178,
    lng: -73.9242,
  },
  {
    id: 'nypd-120',
    name: 'NYPD 120th Precinct',
    address: '78 Richmond Terrace, Staten Island, NY 10301',
    primaryType: 'Police Precinct',
    borough: 'staten_island',
    lat: 40.6448,
    lng: -74.0774,
  },
  {
    id: 'fdny-e155',
    name: 'FDNY Engine 155 / Ladder 78',
    address: '14 Brighton Ave, Staten Island, NY 10301',
    primaryType: 'Fire Station',
    borough: 'staten_island',
    lat: 40.6383,
    lng: -74.0867,
  },
  {
    id: 'si-ferry-stgeorge',
    name: 'St. George Ferry & Bus Terminal',
    address: '1 Bay St, Staten Island, NY 10301',
    primaryType: 'Transit Hub',
    borough: 'staten_island',
    lat: 40.6437,
    lng: -74.0736,
  },
];

function haversineMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

/**
 * Returns the 3 closest real NYC civic & emergency landmarks using Haversine distance
 * (zero Google Places API calls, zero 403 errors).
 */
export function getNearbyNycCivicLandmarks(
  lat: number,
  lng: number,
  borough: BoroughId
): NearbyCivicLandmark[] {
  const withDist = NYC_CIVIC_LANDMARKS.map((item) => ({
    ...item,
    distanceMeters: haversineMeters(lat, lng, item.lat, item.lng),
    osmUrl: `https://www.openstreetmap.org/?mlat=${item.lat}&mlon=${item.lng}#map=17/${item.lat}/${item.lng}`,
  }));

  const sameBorough = withDist
    .filter((item) => item.borough === borough)
    .sort((a, b) => a.distanceMeters - b.distanceMeters);

  if (sameBorough.length >= 3) {
    return sameBorough.slice(0, 3);
  }

  return withDist.sort((a, b) => a.distanceMeters - b.distanceMeters).slice(0, 3);
}
