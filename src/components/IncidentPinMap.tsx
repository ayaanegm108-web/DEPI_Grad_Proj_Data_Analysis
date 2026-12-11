import React, { useCallback, useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import {
  Crosshair,
  Loader2,
  Search,
  AlertCircle,
  LocateFixed,
  CheckCircle2,
  Navigation,
  MapPin,
} from 'lucide-react';
import { BoroughId, CivicTicket, Language } from '../types';
import { CATEGORY_META, NYC_ADDRESS_PRESETS } from '../data/nycData';
import {
  createDraggablePinIcon,
  createIncidentPinIcon,
  createTileLayer,
  inferBoroughFromTextOrCoords,
  OsmAddressSuggestion,
  reverseGeocodeOsm,
  searchNycAddressOsm,
} from '../utils/leafletMapUtils';

export type GpsLocationMode =
  | 'preset'
  | 'map_pin'
  | 'live_nyc'
  | 'live_outside_nyc'
  | 'simulated_nyc';

interface IncidentPinMapProps {
  language: Language;
  darkMode: boolean;
  hasMapsKey?: boolean;
  lat: number;
  lng: number;
  address: string;
  gpsMode: GpsLocationMode;
  hasDuplicateWithin200m: boolean;
  existingTickets: CivicTicket[];
  onLocationResolved: (payload: {
    lat: number;
    lng: number;
    address?: string;
    borough?: BoroughId;
    gpsMode?: GpsLocationMode;
  }) => void;
}

function isInsideNYC(lat: number, lng: number): boolean {
  return lat >= 40.4774 && lat <= 40.9176 && lng >= -74.2591 && lng <= -73.7004;
}

function escapePopupHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export const IncidentPinMap: React.FC<IncidentPinMapProps> = ({
  language,
  darkMode,
  lat,
  lng,
  address,
  gpsMode,
  hasDuplicateWithin200m,
  existingTickets,
  onLocationResolved,
}) => {
  const isAr = language === 'ar';

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const pinMarkerRef = useRef<L.Marker | null>(null);
  const radarCircleRef = useRef<L.Circle | null>(null);
  const existingLayerRef = useRef<L.LayerGroup | null>(null);

  const [searchText, setSearchText] = useState(address);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [suggestions, setSuggestions] = useState<OsmAddressSuggestion[]>([]);
  const [searchingAddress, setSearchingAddress] = useState(false);
  const [resolvingPin, setResolvingPin] = useState(false);
  const [locatingGps, setLocatingGps] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [zoomTrigger, setZoomTrigger] = useState(0);
  const [simIndex, setSimIndex] = useState(0);

  // Sync external address changes (e.g. from quick sector or intersection preset)
  useEffect(() => {
    setSearchText(address);
  }, [address]);

  // Zero-API-key NYC street address autocomplete (curated presets + OpenStreetMap Nominatim)
  useEffect(() => {
    if (!dropdownOpen) return;
    const trimmed = searchText.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      setSearchingAddress(false);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setSearchingAddress(true);
      const results = await searchNycAddressOsm(trimmed, language, controller.signal);
      if (!controller.signal.aborted) {
        setSuggestions(results);
        setSearchingAddress(false);
      }
    }, 260);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [searchText, dropdownOpen, language]);

  const reverseGeocodeCoordinates = useCallback(
    async (
      nextLat: number,
      nextLng: number,
      nextMode: GpsLocationMode = 'map_pin',
      fallbackBorough?: BoroughId
    ) => {
      const roundedLat = Number(nextLat.toFixed(6));
      const roundedLng = Number(nextLng.toFixed(6));
      const inferredBorough =
        fallbackBorough ?? inferBoroughFromTextOrCoords('', roundedLat, roundedLng);

      onLocationResolved({
        lat: roundedLat,
        lng: roundedLng,
        borough: inferredBorough,
        gpsMode: nextMode,
      });

      setResolvingPin(true);
      try {
        const resolved = await reverseGeocodeOsm(roundedLat, roundedLng, language);
        if (resolved?.formattedAddress) {
          setSearchText(resolved.formattedAddress);
          onLocationResolved({
            lat: roundedLat,
            lng: roundedLng,
            address: resolved.formattedAddress,
            borough: resolved.borough,
            gpsMode: nextMode,
          });
        }
      } finally {
        setResolvingPin(false);
      }
    },
    [language, onLocationResolved]
  );

  const reverseGeocodeRef = useRef(reverseGeocodeCoordinates);
  reverseGeocodeRef.current = reverseGeocodeCoordinates;

  const handleSelectSuggestion = useCallback(
    (item: OsmAddressSuggestion) => {
      setSearchText(item.label);
      setDropdownOpen(false);
      setGpsError(null);
      setZoomTrigger((z) => z + 1);
      onLocationResolved({
        lat: item.lat,
        lng: item.lng,
        address: item.label,
        borough: item.borough,
        gpsMode: 'map_pin',
      });
    },
    [onLocationResolved]
  );

  const handleUseLiveGps = useCallback(() => {
    setGpsError(null);
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsError(
        isAr
          ? 'المتصفح لا يدعم تحديد الموقع التلقائي. يمكنك استخدام محاكاة موقع شارع في نيويورك أدناه.'
          : 'Browser geolocation is unavailable on this device. Use "Simulate NYC Street GPS" below.'
      );
      return;
    }

    setLocatingGps(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocatingGps(false);
        const realLat = Number(position.coords.latitude.toFixed(6));
        const realLng = Number(position.coords.longitude.toFixed(6));
        const withinNyc = isInsideNYC(realLat, realLng);
        const detectedMode: GpsLocationMode = withinNyc
          ? 'live_nyc'
          : 'live_outside_nyc';

        setZoomTrigger((z) => z + 1);
        void reverseGeocodeCoordinates(realLat, realLng, detectedMode);
      },
      (err) => {
        setLocatingGps(false);
        if (err.code === err.PERMISSION_DENIED) {
          setGpsError(
            isAr
              ? 'تم رفض إذن الموقع الجغرافي في المتصفح. يمكنك السماح به أو استخدام محاكاة موقع شارع في نيويورك.'
              : 'Location permission was declined. Enable browser GPS or click "Simulate NYC Street GPS" to test instantly.'
          );
        } else {
          setGpsError(
            isAr
              ? 'تعذر قراءة إشارة GPS الحالية. جرّب محاكاة موقع شارع في نيويورك.'
              : 'Unable to lock live GPS signal right now. Try "Simulate NYC Street GPS" for an instant NYC street lock.'
          );
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  }, [isAr, reverseGeocodeCoordinates]);

  const handleSimulateNycGps = useCallback(() => {
    const preset = NYC_ADDRESS_PRESETS[simIndex % NYC_ADDRESS_PRESETS.length];
    setSimIndex((prev) => (prev + 1) % NYC_ADDRESS_PRESETS.length);
    setGpsError(null);
    setSearchText(preset.address);
    setZoomTrigger((z) => z + 1);
    onLocationResolved({
      lat: preset.lat,
      lng: preset.lng,
      address: preset.address,
      borough: preset.borough,
      gpsMode: 'simulated_nyc',
    });
  }, [simIndex, onLocationResolved]);

  // Initialize Leaflet interactive NYC street map once container mounts
  useEffect(() => {
    const container = mapContainerRef.current;
    if (!(container instanceof HTMLElement)) return;

    const map = L.map(container, {
      center: [lat, lng],
      zoom: 15,
      zoomControl: true,
      scrollWheelZoom: true,
    });

    const tiles = createTileLayer(darkMode);
    tiles.addTo(map);
    tileLayerRef.current = tiles;

    // 200-meter proximity radar circle
    const circle = L.circle([lat, lng], {
      radius: 200,
      color: hasDuplicateWithin200m ? '#D97706' : '#10B981',
      opacity: 0.9,
      weight: 2,
      fillColor: hasDuplicateWithin200m ? '#F59E0B' : '#10B981',
      fillOpacity: 0.18,
      interactive: false,
    }).addTo(map);
    radarCircleRef.current = circle;

    // Layer group for existing active 311 tickets
    const existingGroup = L.layerGroup().addTo(map);
    existingLayerRef.current = existingGroup;

    // Draggable proposed incident pin
    const draggableMarker = L.marker([lat, lng], {
      draggable: true,
      icon: createDraggablePinIcon(hasDuplicateWithin200m),
      zIndexOffset: 1000,
      title: 'Proposed 311 Incident Location (Drag to adjust)',
    }).addTo(map);

    draggableMarker.on('dragend', () => {
      const next = draggableMarker.getLatLng();
      if (Number.isFinite(next.lat) && Number.isFinite(next.lng)) {
        setGpsError(null);
        void reverseGeocodeRef.current(next.lat, next.lng, 'map_pin');
      }
    });
    pinMarkerRef.current = draggableMarker;

    // Click anywhere on the street map to move pin and resolve street address
    map.on('click', (e: L.LeafletMouseEvent) => {
      const clicked = e.latlng;
      if (Number.isFinite(clicked.lat) && Number.isFinite(clicked.lng)) {
        setGpsError(null);
        void reverseGeocodeRef.current(clicked.lat, clicked.lng, 'map_pin');
      }
    });

    mapInstanceRef.current = map;

    // Keep tiles sized cleanly when layout or tabs resize
    const resizeObserver = new ResizeObserver(() => {
      try {
        map.invalidateSize({ animate: false });
      } catch {
        // ignore during teardown
      }
    });
    resizeObserver.observe(container);

    const rafId = window.requestAnimationFrame(() => {
      try {
        map.invalidateSize({ animate: false });
      } catch {
        // ignore
      }
    });

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      map.remove();
      mapInstanceRef.current = null;
      tileLayerRef.current = null;
      pinMarkerRef.current = null;
      radarCircleRef.current = null;
      existingLayerRef.current = null;
    };
  }, []);

  // Sync dark-mode CSS filter class cleanly on theme toggle without reloading OSM tiles
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;
    map.getContainer().classList.toggle('cp-osm-dark', darkMode);
  }, [darkMode]);

  // Sync pin position, 200m radar circle, and map camera on lat/lng or duplicate state change
  useEffect(() => {
    const map = mapInstanceRef.current;
    const marker = pinMarkerRef.current;
    const circle = radarCircleRef.current;
    if (!map || !marker || !circle || !Number.isFinite(lat) || !Number.isFinite(lng)) {
      return;
    }

    marker.setLatLng([lat, lng]);
    marker.setIcon(createDraggablePinIcon(hasDuplicateWithin200m));

    circle.setLatLng([lat, lng]);
    circle.setStyle({
      color: hasDuplicateWithin200m ? '#D97706' : '#10B981',
      fillColor: hasDuplicateWithin200m ? '#F59E0B' : '#10B981',
    });

    map.panTo([lat, lng], { animate: true, duration: 0.4 });
  }, [lat, lng, hasDuplicateWithin200m]);

  // Zoom in cleanly when live GPS / preset / search result triggers
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || zoomTrigger === 0 || !Number.isFinite(lat) || !Number.isFinite(lng)) {
      return;
    }
    map.setView([lat, lng], 16, { animate: true });
  }, [zoomTrigger, lat, lng]);

  // Render clickable existing 311 tickets around the neighborhood
  useEffect(() => {
    const group = existingLayerRef.current;
    if (!group) return;
    group.clearLayers();

    for (const ticket of existingTickets) {
      if (!Number.isFinite(ticket.lat) || !Number.isFinite(ticket.lng)) continue;
      const meta = CATEGORY_META[ticket.category];
      const marker = L.marker([ticket.lat, ticket.lng], {
        icon: createIncidentPinIcon({
          color: meta.color,
          borderColor: meta.borderColor,
          glyph: meta.glyph,
          compact: true,
        }),
        zIndexOffset: 200,
        title: `${ticket.id}: ${ticket.title}`,
      });

      marker.bindPopup(
        `<div style="min-width:190px;max-width:240px;font-size:12px;line-height:1.4;">
          <div style="font-size:10px;font-weight:700;color:#10B981;text-transform:uppercase;">${escapePopupHtml(
            ticket.id
          )} · ${escapePopupHtml(ticket.agency)}</div>
          <div style="font-weight:700;margin-top:2px;">${escapePopupHtml(
            ticket.title
          )}</div>
          <div style="font-size:11px;opacity:0.8;margin-top:2px;">${escapePopupHtml(
            ticket.address
          )}</div>
        </div>`
      );
      marker.addTo(group);
    }
  }, [existingTickets]);

  return (
    <div className="space-y-3">
      {/* Street Address Search + Prominent One-Tap Live GPS & NYC Street Simulator Buttons */}
      <div className="relative space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            {isAr
              ? 'عنوان الشارع أو التقاطع (يتحدث تلقائياً عبر GPS أو النقر على الخريطة)'
              : 'Street Address / Intersection (Auto-filled via Live GPS, Search, or Map Pin)'}
          </label>
          <span className="text-[11px] font-mono-tabular text-slate-500 dark:text-[#38BDF8]">
            {lat.toFixed(5)}, {lng.toFixed(5)}
          </span>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <div className="relative flex-1 flex items-center">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute start-3 pointer-events-none" />
            <input
              type="text"
              value={searchText}
              onFocus={() => setDropdownOpen(true)}
              onBlur={() => window.setTimeout(() => setDropdownOpen(false), 180)}
              onChange={(e) => {
                setSearchText(e.target.value);
                setDropdownOpen(true);
                onLocationResolved({ lat, lng, address: e.target.value });
              }}
              placeholder={
                isAr
                  ? 'ابحث عن شارع أو تقاطع في نيويورك...'
                  : 'Type any NYC street or intersection (e.g. Junction Blvd & Roosevelt Ave)...'
              }
              required
              className="w-full ps-9 pe-9 py-2.5 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#090D16] text-[#0F172A] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#10B981]"
            />
            {(searchingAddress || resolvingPin) && (
              <Loader2 className="w-3.5 h-3.5 text-[#10B981] animate-spin absolute end-3" />
            )}
          </div>

          <button
            type="button"
            onClick={handleUseLiveGps}
            disabled={locatingGps}
            className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-md bg-[#10B981] hover:bg-[#059669] disabled:opacity-60 text-xs font-semibold text-[#06130E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {locatingGps ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <LocateFixed className="w-4 h-4" />
            )}
            <span>
              {locatingGps
                ? isAr
                  ? 'جارٍ تحديد موقعك...'
                  : 'Locking Live GPS...'
                : isAr
                ? 'تحديد موقعي الحالي'
                : 'Use My Live GPS Location'}
            </span>
          </button>

          <button
            type="button"
            onClick={handleSimulateNycGps}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] hover:border-[#38BDF8] text-xs font-semibold text-[#0F172A] dark:text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <MapPin className="w-3.5 h-3.5 text-[#38BDF8]" />
            <span>
              {isAr ? 'محاكاة GPS نيويورك' : 'Simulate NYC Street GPS'}
            </span>
          </button>
        </div>

        {dropdownOpen && suggestions.length > 0 && (
          <ul className="absolute z-30 mt-1 w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F1624] shadow-lg max-h-52 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
            {suggestions.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    handleSelectSuggestion(item);
                  }}
                  className="w-full text-start px-3 py-2 text-xs text-[#0F172A] dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  {item.label}
                </button>
              </li>
            ))}
          </ul>
        )}

        {/* Outside-NYC Live GPS Status Banner with 1-Click NYC Street GPS Simulator */}
        {gpsMode === 'live_outside_nyc' && (
          <div className="p-3 rounded-md border border-sky-300 dark:border-sky-800/80 bg-sky-50 dark:bg-sky-950/35 flex flex-wrap items-center justify-between gap-2.5 text-xs">
            <div className="flex items-center gap-2 text-sky-900 dark:text-sky-200">
              <Navigation className="w-4 h-4 text-[#38BDF8] shrink-0" />
              <div>
                <span className="font-semibold">
                  {isAr
                    ? 'تم تحديد الموقع الحقيقي — خارج نيويورك'
                    : 'Live GPS Locked — Outside NYC'}
                </span>
                <span className="ms-1.5 text-[11px] text-sky-700 dark:text-sky-300">
                  {isAr
                    ? 'يمكنك التبديل بنقرة واحدة إلى شارع في نيويورك لاختبار نطاق 200 متر.'
                    : 'Switch to a simulated NYC corridor anytime to test the 200m duplicate detector.'}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={handleSimulateNycGps}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#0F172A] dark:bg-[#38BDF8] text-white dark:text-[#06131E] text-xs font-semibold hover:opacity-95 whitespace-nowrap cursor-pointer"
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>
                {isAr ? 'محاكاة موقع شارع في نيويورك' : 'Simulate NYC Street GPS'}
              </span>
            </button>
          </div>
        )}

        {/* Live NYC or Simulated NYC GPS Lock Confirmation */}
        {(gpsMode === 'live_nyc' || gpsMode === 'simulated_nyc') && (
          <div className="px-3 py-2 rounded-md border border-emerald-300 dark:border-emerald-800/80 bg-emerald-50 dark:bg-emerald-950/35 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-900 dark:text-emerald-200">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0" />
              <span className="font-semibold">
                {gpsMode === 'live_nyc'
                  ? isAr
                    ? 'تم تثبيت موقع GPS الحقيقي داخل نيويورك'
                    : 'Live NYC GPS Locked'
                  : isAr
                  ? 'تم تفعيل محاكاة موقع شارع في نيويورك لاختبار نطاق 200 متر'
                  : 'NYC Street GPS Simulation Active'}
              </span>
            </div>
            {gpsMode === 'simulated_nyc' && (
              <button
                type="button"
                onClick={handleSimulateNycGps}
                className="text-[11px] font-semibold text-[#059669] dark:text-[#38BDF8] hover:underline cursor-pointer"
              >
                {isAr ? 'تبديل إلى شارع آخر' : 'Try Next NYC Street'}
              </button>
            )}
          </div>
        )}

        {/* Geolocation Permission Error + 1-Click NYC Demo Fallback */}
        {gpsError && (
          <div className="p-3 rounded-md border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/35 flex flex-wrap items-center justify-between gap-2.5 text-xs text-amber-900 dark:text-amber-200">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <span>{gpsError}</span>
            </div>
            <button
              type="button"
              onClick={handleSimulateNycGps}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>
                {isAr ? 'محاكاة موقع شارع في نيويورك' : 'Simulate NYC Street GPS'}
              </span>
            </button>
          </div>
        )}
      </div>

      {/* Interactive Leaflet + OpenStreetMap Pin-Drop Map with Live 200m Proximity Circle */}
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <Crosshair className="w-3.5 h-3.5 text-[#38BDF8]" />
            <span>
              {isAr
                ? 'انقر على الخريطة أو اسحب الدبوس لتحديث اسم الشارع ونطاق 200 متر تلقائياً'
                : 'Click anywhere or drag the pin — Street Address & 200m duplicate scan update automatically'}
            </span>
          </span>
          <span
            className={`font-semibold ${
              hasDuplicateWithin200m
                ? 'text-amber-600 dark:text-amber-400'
                : 'text-[#059669] dark:text-[#10B981]'
            }`}
          >
            {hasDuplicateWithin200m
              ? isAr
                ? 'تم العثور على بلاغ مشابه ضمن 200 متر'
                : 'Duplicate found inside 200m circle'
              : isAr
              ? 'نطاق 200 متر خالٍ من التكرار'
              : 'Clear 200m radius'}
          </span>
        </div>

        <div className="relative w-full h-[300px] rounded-md overflow-hidden border border-slate-300 dark:border-slate-700 bg-[#071527]">
          <div ref={mapContainerRef} className="w-full h-full" />
        </div>
      </div>
    </div>
  );
};
