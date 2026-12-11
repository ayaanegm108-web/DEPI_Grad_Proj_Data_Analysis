import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Map as GoogleMap,
  InfoWindow,
  ColorScheme,
  useMap,
  useMapsLibrary,
  useApiLoadingStatus,
  APILoadingStatus,
} from '@vis.gl/react-google-maps';
import {
  MapPin,
  ExternalLink,
  Navigation,
  Sparkles,
  Loader2,
  FileDown,
  X,
  ZoomIn,
} from 'lucide-react';
import {
  BoroughId,
  CivicTicket,
  GroundingLink,
  Language,
} from '../types';
import { BOROUGH_DATA, CATEGORY_META } from '../data/nycData';
import { downloadIncidentReportPdf } from '../utils/generateIncidentPdf';
import { ChatMarkdown } from './ChatMarkdown';
import { NycFallbackVectorMap } from './NycFallbackVectorMap';
import {
  isMapContainerReady,
  isMapsGloballyOffline,
  MapRuntimeErrorBoundary,
  SafeAdvancedMarker,
} from './SafeGoogleMapMarkers';

interface CityExplorerGoogleMapProps {
  language: Language;
  darkMode: boolean;
  hasMapsKey: boolean;
  selectedBorough: BoroughId | 'all';
  tickets: CivicTicket[];
  selectedTicket: CivicTicket | null;
  onSelectTicket: (ticket: CivicTicket) => void;
  onSelectBorough: (borough: BoroughId) => void;
}

interface NearbyCivicPlace {
  id: string;
  name: string;
  address: string;
  googleMapsURI?: string;
  primaryType?: string;
}

const EXPLORER_MAP_ID = 'DEMO_MAP_ID';
const NYC_DEFAULT_CENTER = { lat: 40.7282, lng: -73.9442 };

const BOROUGH_VIEWS: Record<
  BoroughId | 'all',
  { center: { lat: number; lng: number }; zoom: number }
> = {
  all: { center: { lat: 40.7128, lng: -73.96 }, zoom: 11 },
  manhattan: { center: { lat: 40.775, lng: -73.968 }, zoom: 12.5 },
  brooklyn: { center: { lat: 40.668, lng: -73.95 }, zoom: 12.2 },
  queens: { center: { lat: 40.742, lng: -73.84 }, zoom: 12.0 },
  bronx: { center: { lat: 40.8448, lng: -73.875 }, zoom: 12.5 },
  staten_island: { center: { lat: 40.595, lng: -74.12 }, zoom: 12.0 },
};

const MapCameraController: React.FC<{
  selectedBorough: BoroughId | 'all';
  selectedTicket: CivicTicket | null;
}> = ({ selectedBorough, selectedTicket }) => {
  const map = useMap();

  useEffect(() => {
    if (!isMapContainerReady(map)) return;
    try {
      const view = BOROUGH_VIEWS[selectedBorough];
      map.panTo(view.center);
      map.setZoom(view.zoom);
    } catch {
      // Ignore camera errors if map is tearing down
    }
  }, [map, selectedBorough]);

  useEffect(() => {
    if (!isMapContainerReady(map) || !selectedTicket) return;
    try {
      map.panTo({ lat: selectedTicket.lat, lng: selectedTicket.lng });
    } catch {
      // Ignore camera errors if map is tearing down
    }
  }, [map, selectedTicket?.id]);

  return null;
};

export const CityExplorerGoogleMap: React.FC<CityExplorerGoogleMapProps> = ({
  language,
  darkMode,
  hasMapsKey,
  selectedBorough,
  tickets,
  selectedTicket,
  onSelectTicket,
  onSelectBorough,
}) => {
  const apiStatus = useApiLoadingStatus();
  const placesLib = useMapsLibrary('places');

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const [containerReady, setContainerReady] = useState(false);
  const [mapsFallbackActive, setMapsFallbackActive] = useState<boolean>(() =>
    isMapsGloballyOffline()
  );
  const [mapRetryCount, setMapRetryCount] = useState(0);

  const [anchoredMarker, setAnchoredMarker] =
    useState<google.maps.marker.AdvancedMarkerElement | null>(null);
  const [infoOpen, setInfoOpen] = useState(false);

  // Real Nearby Place Details from Places API (New)
  const [nearbyPlaces, setNearbyPlaces] = useState<NearbyCivicPlace[]>([]);
  const [loadingPlaces, setLoadingPlaces] = useState(false);

  // Gemini Maps Grounding Field Brief
  const [groundingBrief, setGroundingBrief] = useState<string | null>(null);
  const [groundingLinks, setGroundingLinks] = useState<GroundingLink[]>([]);
  const [loadingBrief, setLoadingBrief] = useState(false);
  const [briefError, setBriefError] = useState<string | null>(null);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [photoModalOpen, setPhotoModalOpen] = useState(false);

  // Verify container DOM HTMLElement is mounted before creating GoogleMap or markers
  useEffect(() => {
    const el = mapContainerRef.current;
    if (el instanceof HTMLElement && el.isConnected) {
      setContainerReady(true);
    }
    return () => setContainerReady(false);
  }, []);

  // Listen for global Maps offline / quota / auth failure events
  useEffect(() => {
    const handleMapsOffline = () => {
      setAnchoredMarker(null);
      setInfoOpen(false);
      setMapsFallbackActive(true);
    };
    window.addEventListener('gmp-maps-offline', handleMapsOffline);
    window.addEventListener('gmp-quota-exceeded', handleMapsOffline);
    return () => {
      window.removeEventListener('gmp-maps-offline', handleMapsOffline);
      window.removeEventListener('gmp-quota-exceeded', handleMapsOffline);
    };
  }, []);

  const handleMarkerSelect = useCallback(
    (
      ticket: CivicTicket,
      marker: google.maps.marker.AdvancedMarkerElement
    ) => {
      onSelectTicket(ticket);
      onSelectBorough(ticket.borough);
      setAnchoredMarker(marker);
      setInfoOpen(true);
      setGroundingBrief(null);
      setGroundingLinks([]);
      setBriefError(null);
    },
    [onSelectTicket, onSelectBorough]
  );

  const handleMarkerRuntimeError = useCallback(() => {
    setAnchoredMarker(null);
    setInfoOpen(false);
    setMapsFallbackActive(true);
  }, []);

  const handleRetryLiveMap = useCallback(() => {
    if (typeof window !== 'undefined') {
      window.__citypulseMapsOffline = false;
    }
    setMapsFallbackActive(false);
    setMapRetryCount((c) => c + 1);
  }, []);

  // Fetch nearby civic places using Places API (New) when Maps is online
  useEffect(() => {
    if (
      !placesLib ||
      !selectedTicket ||
      mapsFallbackActive ||
      isMapsGloballyOffline()
    ) {
      setNearbyPlaces([]);
      return;
    }

    let cancelled = false;

    const fetchNearby = async () => {
      setLoadingPlaces(true);

      try {
        const { Place } = placesLib;
        const { places } = await Place.searchNearby({
          fields: [
            'id',
            'displayName',
            'formattedAddress',
            'googleMapsURI',
            'primaryTypeDisplayName',
          ],
          locationRestriction: {
            center: { lat: selectedTicket.lat, lng: selectedTicket.lng },
            radius: 450,
          },
          includedPrimaryTypes: [
            'fire_station',
            'police',
            'subway_station',
            'park',
            'hospital',
            'local_government_office',
          ],
          maxResultCount: 3,
        });

        if (!cancelled) {
          const parsed: NearbyCivicPlace[] = (places ?? []).map((place) => ({
            id: place.id,
            name: place.displayName ?? 'NYC Civic Landmark',
            address: place.formattedAddress ?? '',
            googleMapsURI: place.googleMapsURI ?? undefined,
            primaryType: place.primaryTypeDisplayName ?? undefined,
          }));

          setNearbyPlaces(parsed);
        }
      } catch (err: unknown) {
        if (!cancelled) {
          const message = err instanceof Error ? err.message : String(err);

          if (
            message.includes('OVER_QUERY_LIMIT') ||
            message.includes('RESOURCE_EXHAUSTED') ||
            message.includes('429')
          ) {
            window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          }

          setNearbyPlaces([]);
        }
      } finally {
        if (!cancelled) {
          setLoadingPlaces(false);
        }
      }
    };

    void fetchNearby();

    return () => {
      cancelled = true;
    };
  }, [placesLib, selectedTicket?.id, mapsFallbackActive]);

  const handleRunMapsGrounding = async () => {
    if (!selectedTicket || loadingBrief) return;

    setLoadingBrief(true);
    setBriefError(null);

    try {
      const boroughMeta = BOROUGH_DATA.find(
        (borough) => borough.id === selectedTicket.borough
      );
      const categoryMeta = CATEGORY_META[selectedTicket.category];

      const response = await fetch('/api/gemini/maps-grounding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lat: selectedTicket.lat,
          lng: selectedTicket.lng,
          address: selectedTicket.address,
          categoryLabel: categoryMeta.label,
          boroughName: boroughMeta?.name ?? 'New York City',
          language,
          nearbyPlaces,
        }),
      });

      const data = (await response.json()) as {
        brief?: string;
        groundingLinks?: GroundingLink[];
        error?: string;
      };

      if (!response.ok) {
        throw new Error(data.error || `HTTP ${response.status}`);
      }

      setGroundingBrief(data.brief || '');
      setGroundingLinks(data.groundingLinks ?? []);
    } catch (err: unknown) {
      setBriefError(
        err instanceof Error
          ? err.message
          : 'Unable to fetch Maps Grounding brief.'
      );
    } finally {
      setLoadingBrief(false);
    }
  };

  const legendCategories = useMemo(
    () =>
      [
        'noise_complaint',
        'sanitation',
        'street_infrastructure',
        'illegal_parking',
        'housing_heat',
        'park_hazards',
        'taxi_tlc',
        'fire_smoke',
      ] as const,
    []
  );

  // Strictly wait for Maps API LOADED, container DOM Element mounted, and non-offline state
  const mapReady =
    hasMapsKey &&
    !mapsFallbackActive &&
    !isMapsGloballyOffline() &&
    containerReady &&
    apiStatus === APILoadingStatus.LOADED &&
    typeof window !== 'undefined' &&
    Boolean(window.google?.maps);

  const vectorFallbackElement = (
    <NycFallbackVectorMap
      mode="explorer"
      language={language}
      darkMode={darkMode}
      tickets={tickets}
      selectedBorough={selectedBorough}
      selectedTicket={selectedTicket}
      onSelectTicket={(ticket) => {
        onSelectTicket(ticket);
        onSelectBorough(ticket.borough);
        setGroundingBrief(null);
        setGroundingLinks([]);
        setBriefError(null);
      }}
      onSelectBorough={onSelectBorough}
      onRetryLiveMap={
        hasMapsKey && apiStatus === APILoadingStatus.LOADED
          ? handleRetryLiveMap
          : undefined
      }
    />
  );

  return (
    <div className="space-y-3">
      <div
        ref={mapContainerRef}
        className="relative h-[460px] w-full overflow-hidden rounded-md border border-slate-300 bg-slate-100 dark:border-slate-700 dark:bg-slate-950"
      >
        {mapReady ? (
          <MapRuntimeErrorBoundary
            fallback={vectorFallbackElement}
            onError={handleMarkerRuntimeError}
            resetKey={mapRetryCount}
          >
            <GoogleMap
              mapId={EXPLORER_MAP_ID}
              defaultCenter={NYC_DEFAULT_CENTER}
              defaultZoom={11}
              gestureHandling="greedy"
              colorScheme={darkMode ? ColorScheme.DARK : ColorScheme.LIGHT}
              internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
              style={{ width: '100%', height: '100%' }}
              onClick={() => setInfoOpen(false)}
            >
              <MapCameraController
                selectedBorough={selectedBorough}
                selectedTicket={selectedTicket}
              />

              {tickets.map((ticket) => {
                const meta = CATEGORY_META[ticket.category];
                const isSelected = selectedTicket?.id === ticket.id;
                return (
                  <SafeAdvancedMarker
                    key={ticket.id}
                    position={{ lat: ticket.lat, lng: ticket.lng }}
                    mapId={EXPLORER_MAP_ID}
                    title={`${meta.label}: ${ticket.title}`}
                    zIndex={
                      isSelected
                        ? 1000
                        : ticket.severity === 'Critical'
                        ? 500
                        : 100
                    }
                    pinBackground={meta.color}
                    pinBorderColor={isSelected ? '#FFFFFF' : meta.borderColor}
                    pinGlyphColor="#FFFFFF"
                    pinGlyphText={meta.glyph}
                    pinScale={isSelected ? 1.25 : 1.0}
                    isOffline={mapsFallbackActive}
                    onClick={(marker) => handleMarkerSelect(ticket, marker)}
                    onMarkerError={handleMarkerRuntimeError}
                  />
                );
              })}

              {infoOpen && selectedTicket && anchoredMarker && (
                <InfoWindow
                  anchor={anchoredMarker}
                  onCloseClick={() => setInfoOpen(false)}
                >
                  <div className="max-w-[260px] space-y-1.5 p-0.5 text-slate-900">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      {CATEGORY_META[selectedTicket.category].label} ·{' '}
                      {selectedTicket.agency}
                    </div>

                    <div className="text-sm font-bold leading-snug text-slate-900">
                      {selectedTicket.title}
                    </div>

                    <div className="text-xs text-slate-700">
                      {selectedTicket.address}
                    </div>

                    {selectedTicket.evidencePreviewUrl && (
                      <button
                        type="button"
                        onClick={() => setPhotoModalOpen(true)}
                        className="mt-1 block w-full cursor-pointer overflow-hidden rounded border border-slate-300"
                      >
                        <img
                          src={selectedTicket.evidencePreviewUrl}
                          alt={`Evidence for ${selectedTicket.id}`}
                          referrerPolicy="no-referrer"
                          className="h-24 w-full object-cover"
                        />
                      </button>
                    )}

                    <div className="flex items-center justify-between gap-2 border-t border-slate-200 pt-1 text-[11px] text-slate-600">
                      <span>{selectedTicket.severity}</span>
                      <span>{selectedTicket.confirmations} merged reports</span>
                    </div>
                  </div>
                </InfoWindow>
              )}
            </GoogleMap>
          </MapRuntimeErrorBoundary>
        ) : (
          vectorFallbackElement
        )}
      </div>

      {/* 8-category color legend */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 px-1 text-xs text-slate-600 dark:text-slate-300">
        {legendCategories.map((category) => {
          const meta = CATEGORY_META[category];

          return (
            <span
              key={category}
              className="inline-flex items-center gap-1.5"
            >
              <span
                className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: meta.color }}
              />
              <span>{language === 'ar' ? meta.labelAr : meta.label}</span>
            </span>
          );
        })}
      </div>

      {/* AI neighborhood hotspot and emergency brief */}
      {selectedTicket && (
        <div className="space-y-4 rounded-md border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-[#0D1322]">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
            <div className="space-y-1">
              <div className="text-xs font-semibold text-[#10B981]">
                {language === 'ar'
                  ? 'تحليل الذكاء الاصطناعي للمنطقة والطوارئ'
                  : 'AI Neighborhood Hotspot & Emergency Brief'}
              </div>

              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                {language === 'ar'
                  ? 'يعرض تحليلاً فورياً بالذكاء الاصطناعي ومعالم الطوارئ القريبة للشارع والحي المحدد.'
                  : 'Live AI + location intelligence for the selected street, borough corridor, and nearby emergency facilities.'}
              </div>

              <div className="pt-1 font-mono-tabular text-xs text-slate-500 dark:text-slate-400">
                {selectedTicket.id} ·{' '}
                {CATEGORY_META[selectedTicket.category].label} ·{' '}
                {selectedTicket.agency} · {selectedTicket.confirmations} merged
              </div>

              <div className="text-sm font-bold text-[#0F172A] dark:text-white">
                {selectedTicket.title}
              </div>

              <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-[#38BDF8]" />
                <span>{selectedTicket.address}</span>
              </div>

              {selectedTicket.evidencePreviewUrl && (
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => setPhotoModalOpen(true)}
                    className="group inline-flex cursor-pointer items-center gap-2.5 rounded-lg border border-slate-200 bg-white p-1.5 pe-3 transition-colors hover:border-[#38BDF8]/60 dark:border-slate-700 dark:bg-[#0F172A]"
                  >
                    <div className="relative h-11 w-16 shrink-0 overflow-hidden rounded border border-slate-300 dark:border-slate-700">
                      <img
                        src={selectedTicket.evidencePreviewUrl}
                        alt={`Citizen photo evidence for ${selectedTicket.id}`}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                      />

                      <span className="absolute inset-0 flex items-center justify-center bg-slate-950/0 transition-colors group-hover:bg-slate-950/35">
                        <ZoomIn className="h-3.5 w-3.5 text-white opacity-0 transition-opacity group-hover:opacity-100" />
                      </span>
                    </div>

                    <div className="text-start">
                      <div className="text-[11px] font-semibold text-[#0F172A] dark:text-white">
                        {language === 'ar'
                          ? 'صورة الدليل المرفقة'
                          : 'Attached Photo Evidence'}
                      </div>

                      <div className="text-[10px] text-[#0284C7] dark:text-[#38BDF8]">
                        {language === 'ar'
                          ? 'انقر للتكبير'
                          : 'Click thumbnail to inspect'}
                      </div>
                    </div>
                  </button>
                </div>
              )}
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={exportingPdf}
                onClick={async () => {
                  if (!selectedTicket || exportingPdf) return;

                  setExportingPdf(true);

                  try {
                    await downloadIncidentReportPdf(selectedTicket);
                  } finally {
                    setExportingPdf(false);
                  }
                }}
                className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-100 disabled:opacity-60 dark:border-slate-700 dark:bg-[#111827] dark:text-white dark:hover:bg-slate-800"
              >
                {exportingPdf ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <FileDown className="h-3.5 w-3.5" />
                )}
                <span>{language === 'ar' ? 'ملخص PDF' : 'Ticket PDF'}</span>
              </button>

              <button
                type="button"
                onClick={handleRunMapsGrounding}
                disabled={loadingBrief}
                style={{ backgroundColor: 'var(--cp-accent)' }}
                className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md px-3.5 py-2 text-xs font-semibold text-white hover:opacity-95 disabled:opacity-60"
              >
                {loadingBrief ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" />
                )}

                <span>
                  {language === 'ar'
                    ? 'تشغيل تحليل الذكاء الاصطناعي للمنطقة'
                    : 'Run AI Hotspot Brief'}
                </span>
              </button>
            </div>
          </div>

          {/* Nearby civic places from Google Places API */}
          <div className="border-t border-slate-200 pt-3 dark:border-slate-800">
            <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              <Navigation className="h-3.5 w-3.5 text-[#38BDF8]" />
              <span>
                {language === 'ar'
                  ? 'المعالم والخدمات المدنية القريبة (Google Places)'
                  : 'Nearby NYC Civic & Emergency Landmarks (450m Radius)'}
              </span>
            </div>

            {loadingPlaces ? (
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {language === 'ar'
                  ? 'جارٍ تحميل المعالم المدنية القريبة...'
                  : 'Loading nearby civic landmarks...'}
              </div>
            ) : nearbyPlaces.length > 0 ? (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {nearbyPlaces.map((place) => (
                  <div
                    key={place.id}
                    className="space-y-1 rounded border border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-[#0F1624]"
                  >
                    <div className="truncate text-xs font-semibold text-[#0F172A] dark:text-white">
                      {place.name}
                    </div>

                    {place.primaryType && (
                      <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                        {place.primaryType}
                      </div>
                    )}

                    <div className="truncate text-[11px] text-slate-600 dark:text-slate-300">
                      {place.address}
                    </div>

                    {place.googleMapsURI && (
                      <a
                        href={place.googleMapsURI}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 pt-0.5 text-[11px] font-medium text-[#0284C7] hover:underline dark:text-[#38BDF8]"
                      >
                        <span>Google Maps</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {language === 'ar'
                  ? 'اختر أي نقطة على الخريطة أو اضغط تشغيل التحليل لعرض أقرب مراكز الشرطة والإطفاء والنقل.'
                  : 'Select any hotspot pin or run the AI Hotspot Brief to inspect verified nearby precincts, firehouses, and transit hubs.'}
              </div>
            )}
          </div>

          {briefError && (
            <div className="rounded border border-red-300 bg-red-50 p-3 text-xs text-red-700 dark:border-red-800 dark:bg-red-950/30 dark:text-red-300">
              {briefError}
            </div>
          )}

          {groundingBrief && (
            <div className="space-y-2.5 rounded border border-sky-200 bg-white p-3.5 dark:border-sky-900/70 dark:bg-[#0F1624]">
              <div className="text-[11px] font-semibold text-[#0284C7] dark:text-[#38BDF8]">
                {language === 'ar'
                  ? 'تحليل الذكاء الاصطناعي للمنطقة · رؤى حية للموقع والطوارئ'
                  : 'AI Neighborhood Hotspot & Emergency Brief · Live Location Insights'}
              </div>

              <div className="text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                <ChatMarkdown text={groundingBrief} />
              </div>

              {groundingLinks.length > 0 && (
                <div className="space-y-1 border-t border-slate-200 pt-2 dark:border-slate-800">
                  <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {language === 'ar'
                      ? 'مصادر خرائط Google الموثقة'
                      : 'Verified Google Maps Sources'}
                  </div>

                  <div className="flex flex-wrap gap-x-4 gap-y-1">
                    {groundingLinks.map((link) => (
                      <a
                        key={link.uri}
                        href={link.uri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#0284C7] hover:underline dark:text-[#38BDF8]"
                      >
                        <span>{link.title}</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Full-size evidence photo lightbox */}
      {photoModalOpen && selectedTicket?.evidencePreviewUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Photo evidence for ${selectedTicket.id}`}
          onClick={() => setPhotoModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(event) => event.stopPropagation()}
            className="w-full max-w-2xl overflow-hidden rounded-xl border border-[#1E293B] bg-[#0F172A] shadow-2xl"
          >
            <div className="flex items-center justify-between gap-3 border-b border-[#1E293B] px-4 py-3">
              <div className="min-w-0">
                <div className="font-mono-tabular text-xs font-semibold text-[#38BDF8]">
                  {selectedTicket.id} · {selectedTicket.status}
                </div>

                <div className="truncate text-sm font-bold text-white">
                  {selectedTicket.title}
                </div>

                <div className="truncate text-[11px] text-slate-400">
                  {selectedTicket.address}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setPhotoModalOpen(false)}
                aria-label="Close photo preview"
                className="shrink-0 cursor-pointer rounded-lg p-1.5 text-slate-300 hover:bg-[#1E293B] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex items-center justify-center bg-[#090D16] p-3">
              <img
                src={selectedTicket.evidencePreviewUrl}
                alt={`Full photo evidence for ${selectedTicket.id}`}
                referrerPolicy="no-referrer"
                className="max-h-[70vh] w-auto rounded-lg object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
