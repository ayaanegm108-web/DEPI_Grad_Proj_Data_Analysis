import React, { useEffect, useRef } from 'react';
import {
  APILoadingStatus,
  useApiLoadingStatus,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';

declare global {
  interface Window {
    __citypulseMapsOffline?: boolean;
  }
}

export function isMapsGloballyOffline(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean(window.__citypulseMapsOffline);
}

/**
 * Verifies that both the Google Map instance AND its underlying container DOM Element
 * are fully mounted, connected to the document, and ready before any marker.js calls.
 */
export function isMapContainerReady(
  map: google.maps.Map | null | undefined
): map is google.maps.Map {
  if (!map || typeof map.getDiv !== 'function') return false;
  try {
    const div = map.getDiv();
    return div instanceof HTMLElement && div.isConnected;
  } catch {
    return false;
  }
}

export interface SafeAdvancedMarkerProps {
  position: { lat: number; lng: number };
  mapId?: string;
  title?: string;
  zIndex?: number;
  draggable?: boolean;
  pinBackground?: string;
  pinBorderColor?: string;
  pinGlyphColor?: string;
  pinGlyphText?: string;
  pinScale?: number;
  isOffline?: boolean;
  onClick?: (marker: google.maps.marker.AdvancedMarkerElement) => void;
  onDragEnd?: (lat: number, lng: number) => void;
  onMarkerError?: (error: unknown) => void;
}

/**
 * Strictly-guarded imperative AdvancedMarkerElement wrapper.
 * - Initializes ONLY when map, map.getDiv() instanceof HTMLElement (connected),
 *   apiStatus === LOADED, marker library, mapId, and finite coordinates are valid,
 *   and Google Maps is NOT in Offline Fallback mode.
 * - Wraps AdvancedMarkerElement + PinElement creation and cleanup in try/catch
 *   so marker.js or IntersectionObserver errors never crash React ErrorBoundaries.
 */
export const SafeAdvancedMarker: React.FC<SafeAdvancedMarkerProps> = ({
  position,
  mapId = 'DEMO_MAP_ID',
  title = '',
  zIndex = 100,
  draggable = false,
  pinBackground = '#10B981',
  pinBorderColor = '#FFFFFF',
  pinGlyphColor = '#FFFFFF',
  pinGlyphText,
  pinScale = 1,
  isOffline = false,
  onClick,
  onDragEnd,
  onMarkerError,
}) => {
  const map = useMap();
  const apiStatus = useApiLoadingStatus();
  const markerLib = useMapsLibrary('marker');

  const markerRef = useRef<google.maps.marker.AdvancedMarkerElement | null>(null);
  const onClickRef = useRef(onClick);
  const onDragEndRef = useRef(onDragEnd);
  const onMarkerErrorRef = useRef(onMarkerError);

  onClickRef.current = onClick;
  onDragEndRef.current = onDragEnd;
  onMarkerErrorRef.current = onMarkerError;

  const lat = position.lat;
  const lng = position.lng;

  useEffect(() => {
    if (
      isOffline ||
      isMapsGloballyOffline() ||
      apiStatus !== APILoadingStatus.LOADED ||
      !map ||
      !mapId ||
      !markerLib ||
      typeof markerLib.AdvancedMarkerElement !== 'function' ||
      !Number.isFinite(lat) ||
      !Number.isFinite(lng)
    ) {
      return;
    }

    let cancelled = false;
    let rafId: number | null = null;
    const listeners: google.maps.MapsEventListener[] = [];

    const detachMarker = () => {
      for (const listener of listeners) {
        try {
          listener.remove();
        } catch {
          // ignore teardown errors
        }
      }
      listeners.length = 0;

      if (markerRef.current) {
        try {
          markerRef.current.map = null;
        } catch {
          // ignore teardown errors
        }
        markerRef.current = null;
      }
    };

    const mountMarker = (attempt: number) => {
      if (cancelled || isOffline || isMapsGloballyOffline()) return;

      // Require a real, connected HTMLElement map container before touching marker.js
      if (!isMapContainerReady(map)) {
        if (attempt < 8) {
          rafId = window.requestAnimationFrame(() => mountMarker(attempt + 1));
        }
        return;
      }

      const mapDiv = map.getDiv();
      if (!(mapDiv instanceof HTMLElement) || !mapDiv.isConnected) {
        return;
      }

      try {
        const markerOptions: google.maps.marker.AdvancedMarkerElementOptions = {
          map,
          position: { lat, lng },
          title,
          zIndex,
          gmpDraggable: draggable,
        };

        const newMarker = new markerLib.AdvancedMarkerElement(markerOptions);

        // Attach modern PinElement directly via append() (CF7 compliant)
        if (typeof markerLib.PinElement === 'function') {
          try {
            const pinOptions: google.maps.marker.PinElementOptions = {
              background: pinBackground,
              borderColor: pinBorderColor,
              glyphColor: pinGlyphColor,
              scale: pinScale,
            };
            if (pinGlyphText) {
              pinOptions.glyphText = pinGlyphText;
            }
            const pinEl = new markerLib.PinElement(pinOptions);
            if (pinEl instanceof HTMLElement) {
              newMarker.append(pinEl);
            }
          } catch {
            // Keep default marker appearance if PinElement styling fails
          }
        }

        if (onClickRef.current) {
          const clickListener = newMarker.addListener('click', () => {
            if (markerRef.current) {
              onClickRef.current?.(markerRef.current);
            }
          });
          listeners.push(clickListener);
        }

        if (draggable && onDragEndRef.current) {
          const dragListener = newMarker.addListener(
            'dragend',
            (e: google.maps.MapMouseEvent) => {
              const nextLatLng = e?.latLng;
              if (nextLatLng) {
                const nextLat =
                  typeof nextLatLng.lat === 'function'
                    ? nextLatLng.lat()
                    : Number(nextLatLng.lat);
                const nextLng =
                  typeof nextLatLng.lng === 'function'
                    ? nextLatLng.lng()
                    : Number(nextLatLng.lng);
                if (Number.isFinite(nextLat) && Number.isFinite(nextLng)) {
                  onDragEndRef.current?.(nextLat, nextLng);
                }
              }
            }
          );
          listeners.push(dragListener);
        }

        markerRef.current = newMarker;
      } catch (err) {
        detachMarker();
        console.warn(
          '[CityPulse SafeAdvancedMarker] Marker initialization failed; switching to fallback map:',
          err
        );
        onMarkerErrorRef.current?.(err);
      }
    };

    rafId = window.requestAnimationFrame(() => mountMarker(0));

    return () => {
      cancelled = true;
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      detachMarker();
    };
  }, [
    isOffline,
    apiStatus,
    map,
    mapId,
    markerLib,
    lat,
    lng,
    title,
    zIndex,
    draggable,
    pinBackground,
    pinBorderColor,
    pinGlyphColor,
    pinGlyphText,
    pinScale,
  ]);

  return null;
};

export interface SafeMapCircleProps {
  center: { lat: number; lng: number };
  radius: number;
  strokeColor: string;
  strokeOpacity?: number;
  strokeWeight?: number;
  fillColor: string;
  fillOpacity?: number;
  isOffline?: boolean;
}

/**
 * Strictly-guarded imperative google.maps.Circle wrapper with safe cleanup.
 */
export const SafeMapCircle: React.FC<SafeMapCircleProps> = ({
  center,
  radius,
  strokeColor,
  strokeOpacity = 0.9,
  strokeWeight = 2,
  fillColor,
  fillOpacity = 0.16,
  isOffline = false,
}) => {
  const map = useMap();
  const apiStatus = useApiLoadingStatus();
  const mapsLib = useMapsLibrary('maps');
  const circleRef = useRef<google.maps.Circle | null>(null);

  const lat = center.lat;
  const lng = center.lng;

  useEffect(() => {
    if (
      isOffline ||
      isMapsGloballyOffline() ||
      apiStatus !== APILoadingStatus.LOADED ||
      !isMapContainerReady(map) ||
      !mapsLib ||
      typeof mapsLib.Circle !== 'function' ||
      !Number.isFinite(lat) ||
      !Number.isFinite(lng)
    ) {
      return;
    }

    try {
      const circle = new mapsLib.Circle({
        map,
        center: { lat, lng },
        radius,
        strokeColor,
        strokeOpacity,
        strokeWeight,
        fillColor,
        fillOpacity,
        clickable: false,
      });
      circleRef.current = circle;
    } catch (err) {
      console.warn('[CityPulse SafeMapCircle] Circle initialization skipped:', err);
    }

    return () => {
      if (circleRef.current) {
        try {
          circleRef.current.setMap(null);
        } catch {
          // ignore cleanup errors
        }
        circleRef.current = null;
      }
    };
  }, [
    isOffline,
    apiStatus,
    map,
    mapsLib,
    lat,
    lng,
    radius,
    strokeColor,
    strokeOpacity,
    strokeWeight,
    fillColor,
    fillOpacity,
  ]);

  return null;
};

interface MapRuntimeErrorBoundaryProps {
  children: React.ReactNode;
  fallback: React.ReactNode;
  onError?: (error: unknown) => void;
  resetKey?: string | number;
}

interface MapRuntimeErrorBoundaryState {
  hasError: boolean;
}

/**
 * Local ErrorBoundary specifically for Google Maps viewports so any unexpected
 * SDK / marker.js exception cleanly falls back to the 5-borough vector map
 * instead of crashing Citizen Portal & Academy or City Explorer.
 */
export class MapRuntimeErrorBoundary extends React.Component<
  MapRuntimeErrorBoundaryProps,
  MapRuntimeErrorBoundaryState
> {
  constructor(props: MapRuntimeErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): MapRuntimeErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: unknown): void {
    console.warn('[CityPulse MapRuntimeErrorBoundary] Caught Maps runtime error:', error);
    this.props.onError?.(error);
  }

  componentDidUpdate(prevProps: MapRuntimeErrorBoundaryProps): void {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false });
    }
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}
