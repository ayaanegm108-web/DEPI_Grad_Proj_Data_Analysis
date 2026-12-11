import React, { useCallback, useEffect, useState } from 'react';
import {
  Map as GoogleMap,
  AdvancedMarker,
  Pin,
  Circle,
  ColorScheme,
  useMap,
  useMapsLibrary,
  useApiLoadingStatus,
  APILoadingStatus,
} from '@vis.gl/react-google-maps';
import type { MapMouseEvent } from '@vis.gl/react-google-maps';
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
import { useAutocompleteSuggestions } from '../hooks/useAutocompleteSuggestions';

export type GpsLocationMode =
  | 'preset'
  | 'map_pin'
  | 'live_nyc'
  | 'live_outside_nyc'
  | 'simulated_nyc';

interface IncidentPinMapProps {
  language: Language;
  darkMode: boolean;
  hasMapsKey: boolean;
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

const PinMapSync: React.FC<{ lat: number; lng: number; zoomTrigger: number }> = ({
  lat,
  lng,
  zoomTrigger,
}) => {
  const map = useMap();
  useEffect(() => {
    if (!map) return;
    map.panTo({ lat, lng });
  }, [map, lat, lng]);

  useEffect(() => {
    if (!map || zoomTrigger === 0) return;
    map.setZoom(16);
  }, [map, zoomTrigger]);

  return null;
};

function isInsideNYC(lat: number, lng: number): boolean {
  return lat >= 40.4774 && lat <= 40.9176 && lng >= -74.2591 && lng <= -73.7004;
}

function inferBoroughFromComponents(
  components?: Array<{ longText?: string | null; long_name?: string }>,
  fallbackText = ''
): BoroughId | undefined {
  const joined = [
    fallbackText,
    ...(components ?? []).map((c) => c.longText ?? c.long_name ?? ''),
  ]
    .join(' ')
    .toLowerCase();

  if (joined.includes('brooklyn') || joined.includes('kings county')) {
    return 'brooklyn';
  }
  if (joined.includes('queens')) return 'queens';
  if (joined.includes('bronx')) return 'bronx';
  if (joined.includes('staten island') || joined.includes('richmond county')) {
    return 'staten_island';
  }
  if (
    joined.includes('manhattan') ||
    joined.includes('new york county') ||
    joined.includes('new york, ny')
  ) {
    return 'manhattan';
  }
  return undefined;
}

export const IncidentPinMap: React.FC<IncidentPinMapProps> = ({
  language,
  darkMode,
  hasMapsKey,
  lat,
  lng,
  address,
  gpsMode,
  hasDuplicateWithin200m,
  existingTickets,
  onLocationResolved,
}) => {
  const isAr = language === 'ar';
  const apiStatus = useApiLoadingStatus();
  const placesLib = useMapsLibrary('places');
  const geocodingLib = useMapsLibrary('geocoding');

  const [searchText, setSearchText] = useState(address);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [resolvingPin, setResolvingPin] = useState(false);
  const [locatingGps, setLocatingGps] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [zoomTrigger, setZoomTrigger] = useState(0);
  const [simIndex, setSimIndex] = useState(0);

  // Sync external address changes (e.g. from quick intersection preset)
  useEffect(() => {
    setSearchText(address);
  }, [address]);

  const { suggestions, isLoading, error: autocompleteError, resetSession } =
    useAutocompleteSuggestions(searchText, hasMapsKey && dropdownOpen);

  const handleSelectSuggestion = useCallback(
    async (suggestion: google.maps.places.AutocompleteSuggestion) => {
      if (!placesLib || !suggestion.placePrediction) return;
      try {
        const place = suggestion.placePrediction.toPlace();
        await place.fetchFields({
          fields: ['displayName', 'formattedAddress', 'location', 'addressComponents'],
        });
        const loc = place.location;
        const formatted =
          place.formattedAddress ||
          suggestion.placePrediction.text.text ||
          searchText;
        const detectedBorough = inferBoroughFromComponents(
          place.addressComponents,
          formatted
        );

        setSearchText(formatted);
        setDropdownOpen(false);
        setGpsError(null);
        resetSession();

        if (loc) {
          setZoomTrigger((z) => z + 1);
          onLocationResolved({
            lat: Number(loc.lat().toFixed(6)),
            lng: Number(loc.lng().toFixed(6)),
            address: formatted,
            borough: detectedBorough,
            gpsMode: 'map_pin',
          });
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        if (
          msg.includes('OVER_QUERY_LIMIT') ||
          msg.includes('RESOURCE_EXHAUSTED') ||
          msg.includes('429')
        ) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        setDropdownOpen(false);
      }
    },
    [placesLib, searchText, resetSession, onLocationResolved]
  );

  const reverseGeocodeCoordinates = useCallback(
    async (
      nextLat: number,
      nextLng: number,
      nextMode: GpsLocationMode = 'map_pin'
    ) => {
      const roundedLat = Number(nextLat.toFixed(6));
      const roundedLng = Number(nextLng.toFixed(6));
      onLocationResolved({ lat: roundedLat, lng: roundedLng, gpsMode: nextMode });

      setResolvingPin(true);
      try {
        // 1. Primary: Server-side Google Geocoding API proxy
        const res = await fetch('/api/maps/reverse-geocode', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            lat: roundedLat,
            lng: roundedLng,
            language,
          }),
        });
        const data = (await res.json()) as {
          formattedAddress?: string;
          borough?: BoroughId | null;
          quotaExceeded?: boolean;
        };
        if (res.status === 429 || data.quotaExceeded) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        } else if (res.ok && data.formattedAddress) {
          setSearchText(data.formattedAddress);
          onLocationResolved({
            lat: roundedLat,
            lng: roundedLng,
            address: data.formattedAddress,
            borough: data.borough ?? undefined,
            gpsMode: nextMode,
          });
          return;
        }

        // 2. Secondary Fallback: Client-side Google Maps Geocoder SDK
        if (geocodingLib) {
          const geocoder = new geocodingLib.Geocoder();
          const result = await geocoder.geocode({
            location: { lat: roundedLat, lng: roundedLng },
          });
          const top = result.results?.[0];
          if (top?.formatted_address) {
            const detectedBorough = inferBoroughFromComponents(
              top.address_components,
              top.formatted_address
            );
            setSearchText(top.formatted_address);
            onLocationResolved({
              lat: roundedLat,
              lng: roundedLng,
              address: top.formatted_address,
              borough: detectedBorough,
              gpsMode: nextMode,
            });
            return;
          }
        }
      } catch {
        // Keep exact resolved coordinates even if reverse geocode fails
      } finally {
        setResolvingPin(false);
      }
    },
    [language, geocodingLib, onLocationResolved]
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

  const handleMapClick = useCallback(
    (ev: MapMouseEvent) => {
      const clicked = ev.detail.latLng;
      if (!clicked) return;
      setGpsError(null);
      void reverseGeocodeCoordinates(clicked.lat, clicked.lng, 'map_pin');
    },
    [reverseGeocodeCoordinates]
  );

  // Keep map widgets and markers unmounted until the Maps API has fully loaded.
  const mapReady = hasMapsKey && apiStatus === APILoadingStatus.LOADED;

  return (
    <div className="space-y-3">
      {/* Street Address Search + Prominent One-Tap Live GPS Button */}
      <div className="relative space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            {isAr
              ? 'عنوان الشارع أو التقاطع (يتحدث تلقائياً عبر GPS أو النقر على الخريطة)'
              : 'Street Address / Intersection (Auto-filled via Live GPS, Search, or Map Pin)'}
          </label>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <div className="relative flex-1 flex items-center">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute start-3 pointer-events-none" />
            <input
              type="text"
              value={searchText}
              onFocus={() => setDropdownOpen(true)}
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
            {(isLoading || resolvingPin) && (
              <Loader2 className="w-3.5 h-3.5 text-[#10B981] animate-spin absolute end-3" />
            )}
          </div>

          <button
            type="button"
            onClick={handleUseLiveGps}
            disabled={locatingGps}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-[#10B981] hover:bg-[#059669] disabled:opacity-60 text-xs font-semibold text-[#06130E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
                ? 'تحديد موقعي الحالي تلقائياً'
                : 'Use My Live GPS Location'}
            </span>
          </button>
        </div>

        {dropdownOpen && suggestions.length > 0 && (
          <ul className="absolute z-30 mt-1 w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F1624] shadow-lg max-h-52 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
            {suggestions.map((s, idx) => {
              const label = s.placePrediction?.text.text ?? '';
              if (!label) return null;
              return (
                <li key={`${label}-${idx}`}>
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      void handleSelectSuggestion(s);
                    }}
                    className="w-full text-start px-3 py-2 text-xs text-[#0F172A] dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    {label}
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        {autocompleteError && (
          <p className="text-[11px] text-amber-700 dark:text-amber-400">
            {autocompleteError}
          </p>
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

      {/* Interactive Pin-Drop Map with Live 200-Meter Duplicate Radius Circle */}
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

        <div className="w-full h-[280px] rounded-md overflow-hidden border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-950">
          {mapReady ? (
            <GoogleMap
              mapId="DEMO_MAP_ID"
              defaultCenter={{ lat, lng }}
              defaultZoom={15}
              gestureHandling="greedy"
              colorScheme={darkMode ? ColorScheme.DARK : ColorScheme.LIGHT}
              internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
              style={{ width: '100%', height: '100%' }}
              onClick={handleMapClick}
            >
              <PinMapSync lat={lat} lng={lng} zoomTrigger={zoomTrigger} />

              {/* Visual 200-meter geospatial duplicate detection radius */}
              <Circle
                center={{ lat, lng }}
                radius={200}
                strokeColor={hasDuplicateWithin200m ? '#D97706' : '#10B981'}
                strokeOpacity={0.9}
                strokeWeight={2}
                fillColor={hasDuplicateWithin200m ? '#F59E0B' : '#10B981'}
                fillOpacity={0.16}
              />

              {/* Citizen Dropped Incident Pin (Draggable) */}
              <AdvancedMarker
                position={{ lat, lng }}
                draggable
                zIndex={1000}
                title="Proposed 311 Incident Location (Drag to adjust)"
                onDragEnd={(e) => {
                  if (e.latLng) {
                    setGpsError(null);
                    void reverseGeocodeCoordinates(
                      e.latLng.lat(),
                      e.latLng.lng(),
                      'map_pin'
                    );
                  }
                }}
              >
                <Pin
                  background={hasDuplicateWithin200m ? '#D97706' : '#10B981'}
                  borderColor="#FFFFFF"
                  glyphColor="#FFFFFF"
                  scale={1.15}
                />
              </AdvancedMarker>

              {/* Existing Active 311 Tickets for visual comparison */}
              {existingTickets.map((t) => {
                const meta = CATEGORY_META[t.category];
                return (
                  <AdvancedMarker
                    key={t.id}
                    position={{ lat: t.lat, lng: t.lng }}
                    title={`${t.id}: ${t.title}`}
                    zIndex={200}
                  >
                    <Pin
                      background={meta.color}
                      borderColor={meta.borderColor}
                      glyphColor="#FFFFFF"
                      glyphText={meta.glyph}
                      scale={0.85}
                    />
                  </AdvancedMarker>
                );
              })}
            </GoogleMap>
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center text-xs text-slate-600 dark:text-slate-300 gap-2">
              <AlertCircle className="w-5 h-5 text-amber-500" />
              <span>
                {isAr
                  ? 'معاينة الخريطة غير متاحة حالياً. يمكنك استخدام زر تحديد الموقع التلقائي أو البحث بالشارع أعلاه.'
                  : 'Google Map pin-drop preview unavailable. Use Live GPS or select a street intersection preset above.'}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
