import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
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
import {
  createIncidentPinIcon,
  createTileLayer,
  getNearbyNycCivicLandmarks,
} from '../utils/leafletMapUtils';

interface CityExplorerGoogleMapProps {
  language: Language;
  darkMode: boolean;
  hasMapsKey?: boolean;
  selectedBorough: BoroughId | 'all';
  tickets: CivicTicket[];
  selectedTicket: CivicTicket | null;
  onSelectTicket: (ticket: CivicTicket) => void;
  onSelectBorough: (borough: BoroughId) => void;
}

const NYC_DEFAULT_CENTER: [number, number] = [40.7282, -73.9442];

const BOROUGH_VIEWS: Record<
  BoroughId | 'all',
  { center: [number, number]; zoom: number }
> = {
  all: { center: [40.7128, -73.96], zoom: 11 },
  manhattan: { center: [40.775, -73.968], zoom: 12 },
  brooklyn: { center: [40.668, -73.95], zoom: 12 },
  queens: { center: [40.742, -73.84], zoom: 12 },
  bronx: { center: [40.8448, -73.875], zoom: 12 },
  staten_island: { center: [40.595, -74.12], zoom: 12 },
};

function escapePopupHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export const CityExplorerGoogleMap: React.FC<CityExplorerGoogleMapProps> = ({
  language,
  darkMode,
  selectedBorough,
  tickets,
  selectedTicket,
  onSelectTicket,
  onSelectBorough,
}) => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);

  const onSelectTicketRef = useRef(onSelectTicket);
  const onSelectBoroughRef = useRef(onSelectBorough);
  onSelectTicketRef.current = onSelectTicket;
  onSelectBoroughRef.current = onSelectBorough;

  // AI Neighborhood Hotspot & Emergency Brief
  const [groundingBrief, setGroundingBrief] = useState<string | null>(null);
  const [groundingLinks, setGroundingLinks] = useState<GroundingLink[]>([]);
  const [loadingBrief, setLoadingBrief] = useState(false);
  const [briefError, setBriefError] = useState<string | null>(null);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [photoModalOpen, setPhotoModalOpen] = useState(false);

  // Zero-API-key verified nearby NYC civic & emergency landmarks sorted by Haversine distance
  const nearbyPlaces = useMemo(() => {
    if (!selectedTicket) return [];
    return getNearbyNycCivicLandmarks(
      selectedTicket.lat,
      selectedTicket.lng,
      selectedTicket.borough
    );
  }, [selectedTicket?.id, selectedTicket?.lat, selectedTicket?.lng, selectedTicket?.borough]);

  // Reset AI brief whenever a different ticket is selected
  useEffect(() => {
    setGroundingBrief(null);
    setGroundingLinks([]);
    setBriefError(null);
  }, [selectedTicket?.id]);

  // Initialize Leaflet + OpenStreetMap (CartoDB DarkMatter / Voyager) once mounted
  useEffect(() => {
    const container = mapContainerRef.current;
    if (!(container instanceof HTMLElement)) return;

    const map = L.map(container, {
      center: NYC_DEFAULT_CENTER,
      zoom: 11,
      zoomControl: true,
      scrollWheelZoom: true,
    });

    const tiles = createTileLayer(darkMode);
    tiles.addTo(map);
    tileLayerRef.current = tiles;

    const markerGroup = L.layerGroup().addTo(map);
    markersLayerRef.current = markerGroup;
    mapInstanceRef.current = map;

    const resizeObserver = new ResizeObserver(() => {
      try {
        map.invalidateSize({ animate: false });
      } catch {
        // ignore during unmount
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
      markersLayerRef.current = null;
    };
  }, []);

  // Sync dark-mode CSS filter class cleanly on theme toggle without reloading OSM tiles
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;
    map.getContainer().classList.toggle('cp-osm-dark', darkMode);
  }, [darkMode]);

  // Fly camera to selected borough
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;
    const view = BOROUGH_VIEWS[selectedBorough];
    map.flyTo(view.center, view.zoom, { duration: 0.65 });
  }, [selectedBorough]);

  // Center smoothly when a specific ticket is focused
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (
      !map ||
      !selectedTicket ||
      !Number.isFinite(selectedTicket.lat) ||
      !Number.isFinite(selectedTicket.lng)
    ) {
      return;
    }
    map.panTo([selectedTicket.lat, selectedTicket.lng], {
      animate: true,
      duration: 0.45,
    });
  }, [selectedTicket?.id]);

  // Render clickable NYC 311 incident hotspot pins with interactive popups
  useEffect(() => {
    const group = markersLayerRef.current;
    if (!group) return;
    group.clearLayers();

    for (const ticket of tickets) {
      if (!Number.isFinite(ticket.lat) || !Number.isFinite(ticket.lng)) continue;
      const meta = CATEGORY_META[ticket.category];
      const isSelected = selectedTicket?.id === ticket.id;

      const marker = L.marker([ticket.lat, ticket.lng], {
        icon: createIncidentPinIcon({
          color: meta.color,
          borderColor: meta.borderColor,
          glyph: meta.glyph,
          isSelected,
        }),
        zIndexOffset: isSelected ? 1000 : ticket.severity === 'Critical' ? 500 : 100,
        title: `${meta.label}: ${ticket.title}`,
      });

      const popupHtml = `
        <div style="min-width:210px;max-width:260px;font-size:12px;line-height:1.45;">
          <div style="font-size:10px;font-weight:700;letter-spacing:0.03em;color:#10B981;text-transform:uppercase;">
            ${escapePopupHtml(meta.label)} · ${escapePopupHtml(ticket.agency)}
          </div>
          <div style="font-size:13px;font-weight:700;margin-top:3px;">
            ${escapePopupHtml(ticket.title)}
          </div>
          <div style="font-size:11px;opacity:0.8;margin-top:2px;">
            ${escapePopupHtml(ticket.address)}
          </div>
          <div style="display:flex;justify-content:space-between;gap:8px;margin-top:6px;padding-top:5px;border-top:1px solid rgba(148,163,184,0.28);font-size:11px;opacity:0.85;">
            <span>${escapePopupHtml(ticket.severity)}</span>
            <span>${ticket.confirmations} merged reports</span>
          </div>
        </div>
      `;

      marker.bindPopup(popupHtml);
      marker.on('click', () => {
        onSelectTicketRef.current(ticket);
        onSelectBoroughRef.current(ticket.borough);
      });

      marker.addTo(group);
      if (isSelected) {
        marker.openPopup();
      }
    }
  }, [tickets, selectedTicket?.id]);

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
          nearbyPlaces: nearbyPlaces.map((p) => ({
            id: p.id,
            name: p.name,
            address: p.address,
            primaryType: p.primaryType,
          })),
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
          : 'Unable to fetch AI hotspot brief.'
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

  return (
    <div className="space-y-3">
      {/* Live Interactive Leaflet + OpenStreetMap NYC Viewport */}
      <div className="relative h-[460px] w-full overflow-hidden rounded-md border border-slate-300 bg-[#071527] dark:border-slate-700">
        <div ref={mapContainerRef} className="h-full w-full" />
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
                <span className="font-mono-tabular text-[11px] text-slate-400">
                  ({selectedTicket.lat.toFixed(4)}, {selectedTicket.lng.toFixed(4)})
                </span>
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

          {/* Nearby NYC Civic & Emergency Landmarks (Local Haversine + OpenStreetMap links) */}
          <div className="border-t border-slate-200 pt-3 dark:border-slate-800">
            <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              <Navigation className="h-3.5 w-3.5 text-[#38BDF8]" />
              <span>
                {language === 'ar'
                  ? 'أقرب مراكز الطوارئ والخدمات المدنية في نيويورك'
                  : 'Nearest NYC Civic & Emergency Landmarks'}
              </span>
            </div>

            {nearbyPlaces.length > 0 && (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {nearbyPlaces.map((place) => (
                  <div
                    key={place.id}
                    className="space-y-1 rounded border border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-[#0F1624]"
                  >
                    <div className="truncate text-xs font-semibold text-[#0F172A] dark:text-white">
                      {place.name}
                    </div>

                    <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                      {place.primaryType} ·{' '}
                      <span className="font-mono-tabular">
                        {place.distanceMeters < 1000
                          ? `${place.distanceMeters}m`
                          : `${(place.distanceMeters / 1000).toFixed(1)} km`}
                      </span>
                    </div>

                    <div className="truncate text-[11px] text-slate-600 dark:text-slate-300">
                      {place.address}
                    </div>

                    <a
                      href={place.osmUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 pt-0.5 text-[11px] font-medium text-[#0284C7] hover:underline dark:text-[#38BDF8]"
                    >
                      <span>OpenStreetMap</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                ))}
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
                      ? 'مصادر الموقع الموثقة'
                      : 'Verified Location Sources'}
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
