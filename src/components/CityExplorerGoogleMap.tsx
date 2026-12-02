import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Map as GoogleMap,
  AdvancedMarker,
  Pin,
  InfoWindow,
  ColorScheme,
  useMap,
  useMapsLibrary,
  useAdvancedMarkerRef,
  useApiLoadingStatus,
  APILoadingStatus,
} from '@vis.gl/react-google-maps';
import {
  MapPin,
  ExternalLink,
  Navigation,
  Sparkles,
  Loader2,
  AlertCircle,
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

const HotspotMarker: React.FC<{
  ticket: CivicTicket;
  isSelected: boolean;
  onMarkerSelect: (
    ticket: CivicTicket,
    marker: google.maps.marker.AdvancedMarkerElement
  ) => void;
}> = ({ ticket, isSelected, onMarkerSelect }) => {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const meta = CATEGORY_META[ticket.category];

  return (
    <AdvancedMarker
      ref={markerRef}
      position={{ lat: ticket.lat, lng: ticket.lng }}
      title={`${meta.label}: ${ticket.title}`}
      zIndex={isSelected ? 1000 : ticket.severity === 'Critical' ? 500 : 100}
      onClick={() => {
        if (marker) onMarkerSelect(ticket, marker);
      }}
    >
      <Pin
        background={meta.color}
        borderColor={isSelected ? '#FFFFFF' : meta.borderColor}
        glyphColor="#FFFFFF"
        glyphText={meta.glyph}
        scale={isSelected ? 1.25 : 1.0}
      />
    </AdvancedMarker>
  );
};

const MapCameraController: React.FC<{
  selectedBorough: BoroughId | 'all';
  selectedTicket: CivicTicket | null;
}> = ({ selectedBorough, selectedTicket }) => {
  const map = useMap();

  useEffect(() => {
    if (!map) return;
    const view = BOROUGH_VIEWS[selectedBorough];
    map.panTo(view.center);
    map.setZoom(view.zoom);
  }, [map, selectedBorough]);

  useEffect(() => {
    if (!map || !selectedTicket) return;
    map.panTo({ lat: selectedTicket.lat, lng: selectedTicket.lng });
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

  const [anchoredMarker, setAnchoredMarker] =
    useState<google.maps.marker.AdvancedMarkerElement | null>(null);
  const [infoOpen, setInfoOpen] = useState(false);

  // Real Nearby Place Details from Google Places API (New)
  const [nearbyPlaces, setNearbyPlaces] = useState<NearbyCivicPlace[]>([]);
  const [loadingPlaces, setLoadingPlaces] = useState(false);

  // Gemini Maps Grounding Field Brief
  const [groundingBrief, setGroundingBrief] = useState<string | null>(null);
  const [groundingLinks, setGroundingLinks] = useState<GroundingLink[]>([]);
  const [loadingBrief, setLoadingBrief] = useState(false);
  const [briefError, setBriefError] = useState<string | null>(null);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [photoModalOpen, setPhotoModalOpen] = useState(false);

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

  // Fetch real nearby civic places using Places API (New) Place.searchNearby whenever selectedTicket changes
  useEffect(() => {
    if (!placesLib || !selectedTicket) {
      setNearbyPlaces([]);
      return;
    }

    let cancelled = false;
    const fetchNearby = async () => {
      setLoadingPlaces(true);
      try {
        const { Place } = placesLib;
        const { places } = await Place.searchNearby({
          fields: ['id', 'displayName', 'formattedAddress', 'googleMapsURI', 'primaryTypeDisplayName'],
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
          const parsed: NearbyCivicPlace[] = (places ?? []).map((p) => ({
            id: p.id,
            name: p.displayName ?? 'NYC Civic Landmark',
            address: p.formattedAddress ?? '',
            googleMapsURI: p.googleMapsURI ?? undefined,
            primaryType: p.primaryTypeDisplayName ?? undefined,
          }));
          setNearbyPlaces(parsed);
        }
      } catch (err: unknown) {
        if (!cancelled) {
          const msg = err instanceof Error ? err.message : String(err);
          if (
            msg.includes('OVER_QUERY_LIMIT') ||
            msg.includes('RESOURCE_EXHAUSTED') ||
            msg.includes('429')
          ) {
            window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          }
          setNearbyPlaces([]);
        }
      } finally {
        if (!cancelled) setLoadingPlaces(false);
      }
    };

    void fetchNearby();
    return () => {
      cancelled = true;
    };
  }, [placesLib, selectedTicket?.id]);

  const handleRunMapsGrounding = async () => {
    if (!selectedTicket || loadingBrief) return;
    setLoadingBrief(true);
    setBriefError(null);
    try {
      const boroughMeta = BOROUGH_DATA.find((b) => b.id === selectedTicket.borough);
      const catMeta = CATEGORY_META[selectedTicket.category];
      const res = await fetch('/api/gemini/maps-grounding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lat: selectedTicket.lat,
          lng: selectedTicket.lng,
          address: selectedTicket.address,
          categoryLabel: catMeta.label,
          boroughName: boroughMeta?.name ?? 'New York City',
          language,
          nearbyPlaces,
        }),
      });
      const data = (await res.json()) as {
        brief?: string;
        groundingLinks?: GroundingLink[];
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || `HTTP ${res.status}`);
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

  const mapReady =
    hasMapsKey &&
    apiStatus !== APILoadingStatus.FAILED &&
    apiStatus !== APILoadingStatus.AUTH_FAILURE;

  return (
    <div className="space-y-3">
      {/* Explicit height container (CF2) */}
      <div className="relative w-full h-[460px] rounded-md overflow-hidden border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-950">
        {mapReady ? (
          <GoogleMap
            mapId="DEMO_MAP_ID"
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

            {tickets.map((ticket) => (
              <HotspotMarker
                key={ticket.id}
                ticket={ticket}
                isSelected={selectedTicket?.id === ticket.id}
                onMarkerSelect={handleMarkerSelect}
              />
            ))}

            {infoOpen && selectedTicket && anchoredMarker && (
              <InfoWindow
                anchor={anchoredMarker}
                onCloseClick={() => setInfoOpen(false)}
              >
                <div className="max-w-[260px] text-slate-900 space-y-1.5 p-0.5">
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
                      className="block w-full mt-1 rounded overflow-hidden border border-slate-300 cursor-pointer"
                    >
                      <img
                        src={selectedTicket.evidencePreviewUrl}
                        alt={`Evidence for ${selectedTicket.id}`}
                        referrerPolicy="no-referrer"
                        className="w-full h-24 object-cover"
                      />
                    </button>
                  )}
                  <div className="text-[11px] text-slate-600 pt-1 border-t border-slate-200 flex items-center justify-between gap-2">
                    <span>{selectedTicket.severity}</span>
                    <span>{selectedTicket.confirmations} merged reports</span>
                  </div>
                </div>
              </InfoWindow>
            )}
          </GoogleMap>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center text-slate-600 dark:text-slate-300 space-y-2">
            <AlertCircle className="w-6 h-6 text-amber-500" />
            <div className="text-sm font-semibold text-[#0F172A] dark:text-white">
              Google Maps viewport awaiting API key configuration
            </div>
            <p className="text-xs max-w-md">
              Check your Google Maps Platform setup or quota status to view live interactive street tiles across all five NYC boroughs.
            </p>
          </div>
        )}
      </div>

      {/* 8-Category Color Legend */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 px-1 text-xs text-slate-600 dark:text-slate-300">
        {legendCategories.map((cat) => {
          const meta = CATEGORY_META[cat];
          return (
            <span key={cat} className="inline-flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-full inline-block shrink-0"
                style={{ backgroundColor: meta.color }}
              />
              <span>{language === 'ar' ? meta.labelAr : meta.label}</span>
            </span>
          );
        })}
      </div>

      {/* AI Neighborhood Hotspot & Emergency Brief + Nearby Civic Places */}
      {selectedTicket && (
        <div className="p-4 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0D1322] space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="text-xs font-semibold text-[#10B981]">
                {language === 'ar'
                  ? 'تحليل الذكاء الاصطناعي للمنطقة · AI Neighborhood Hotspot & Emergency Brief'
                  : 'AI Neighborhood Hotspot & Emergency Brief · تحليل الذكاء الاصطناعي للمنطقة'}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                {language === 'ar'
                  ? 'يعرض تحليلاً فورياً بالذكاء الاصطناعي ومعالم الطوارئ القريبة للشارع والحي المحدد.'
                  : 'Live AI + location intelligence for the selected street, borough corridor, and nearby emergency facilities.'}
              </div>
              <div className="pt-1 text-xs font-mono-tabular text-slate-500 dark:text-slate-400">
                {selectedTicket.id} · {CATEGORY_META[selectedTicket.category].label} ·{' '}
                {selectedTicket.agency} · {selectedTicket.confirmations} merged
              </div>
              <div className="text-sm font-bold text-[#0F172A] dark:text-white">
                {selectedTicket.title}
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 shrink-0 text-[#38BDF8]" />
                <span>{selectedTicket.address}</span>
              </div>

              {selectedTicket.evidencePreviewUrl && (
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => setPhotoModalOpen(true)}
                    className="group inline-flex items-center gap-2.5 p-1.5 pr-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F172A] hover:border-[#38BDF8]/60 transition-colors cursor-pointer"
                  >
                    <div className="relative w-16 h-11 rounded overflow-hidden border border-slate-300 dark:border-slate-700 shrink-0">
                      <img
                        src={selectedTicket.evidencePreviewUrl}
                        alt={`Citizen photo evidence for ${selectedTicket.id}`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                      />
                      <span className="absolute inset-0 bg-slate-950/0 group-hover:bg-slate-950/35 flex items-center justify-center transition-colors">
                        <ZoomIn className="w-3.5 h-3.5 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                      </span>
                    </div>
                    <div className="text-start">
                      <div className="text-[11px] font-semibold text-[#0F172A] dark:text-white">
                        {language === 'ar' ? 'صورة الدليل المرفقة' : 'Attached Photo Evidence'}
                      </div>
                      <div className="text-[10px] text-[#0284C7] dark:text-[#38BDF8]">
                        {language === 'ar' ? 'انقر للتكبير' : 'Click thumbnail to inspect'}
                      </div>
                    </div>
                  </button>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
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
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-semibold border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827] text-[#0F172A] dark:text-white hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-60 whitespace-nowrap cursor-pointer"
              >
                {exportingPdf ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <FileDown className="w-3.5 h-3.5" />
                )}
                <span>{language === 'ar' ? 'ملخص PDF' : 'Ticket PDF'}</span>
              </button>

              <button
                type="button"
                onClick={handleRunMapsGrounding}
                disabled={loadingBrief}
                style={{ backgroundColor: 'var(--cp-accent)' }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-semibold text-white hover:opacity-95 disabled:opacity-60 whitespace-nowrap cursor-pointer"
              >
                {loadingBrief ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                <span>
                  {language === 'ar'
                    ? 'تشغيل تحليل الذكاء الاصطناعي للمنطقة'
                    : 'Run AI Hotspot Brief'}
                </span>
              </button>
            </div>
          </div>

          {/* Real Nearby Civic Places fetched from Google Places API (New) */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-2">
              <Navigation className="w-3.5 h-3.5 text-[#38BDF8]" />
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
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {nearbyPlaces.map((place) => (
                  <div
                    key={place.id}
                    className="p-2.5 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1624] space-y-1"
                  >
                    <div className="text-xs font-semibold text-[#0F172A] dark:text-white truncate">
                      {place.name}
                    </div>
                    {place.primaryType && (
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {place.primaryType}
                      </div>
                    )}
                    <div className="text-[11px] text-slate-600 dark:text-slate-300 truncate">
                      {place.address}
                    </div>
                    {place.googleMapsURI && (
                      <a
                        href={place.googleMapsURI}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-[#0284C7] dark:text-[#38BDF8] hover:underline pt-0.5"
                      >
                        <span>Google Maps</span>
                        <ExternalLink className="w-3 h-3" />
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

          {/* AI Neighborhood Hotspot & Emergency Brief Response */}
          {briefError && (
            <div className="p-3 rounded border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30 text-xs text-red-700 dark:text-red-300">
              {briefError}
            </div>
          )}

          {groundingBrief && (
            <div className="p-3.5 rounded border border-sky-200 dark:border-sky-900/70 bg-white dark:bg-[#0F1624] space-y-2.5">
              <div className="text-[11px] font-semibold text-[#0284C7] dark:text-[#38BDF8]">
                {language === 'ar'
                  ? 'تحليل الذكاء الاصطناعي للمنطقة · رؤى حية للموقع والطوارئ'
                  : 'AI Neighborhood Hotspot & Emergency Brief · Live Location Insights'}
              </div>
              <div className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                <ChatMarkdown text={groundingBrief} />
              </div>
              {groundingLinks.length > 0 && (
                <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-1">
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
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#0284C7] dark:text-[#38BDF8] hover:underline"
                      >
                        <span>{link.title}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
      {/* Explorer Full-Size Photo Evidence Lightbox Modal */}
      {photoModalOpen && selectedTicket?.evidencePreviewUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Photo evidence for ${selectedTicket.id}`}
          onClick={() => setPhotoModalOpen(false)}
          className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-2xl w-full rounded-xl border border-[#1E293B] bg-[#0F172A] overflow-hidden shadow-2xl"
          >
            <div className="px-4 py-3 border-b border-[#1E293B] flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-xs font-mono-tabular font-semibold text-[#38BDF8]">
                  {selectedTicket.id} · {selectedTicket.status}
                </div>
                <div className="text-sm font-bold text-white truncate">
                  {selectedTicket.title}
                </div>
                <div className="text-[11px] text-slate-400 truncate">
                  {selectedTicket.address}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPhotoModalOpen(false)}
                aria-label="Close photo preview"
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-[#1E293B] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3 bg-[#090D16] flex items-center justify-center">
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
