import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

declare global {
  interface Window {
    gm_authFailure?: () => void;
    __citypulseMapsOffline?: boolean;
  }
}

function triggerMapsOfflineFallback(isQuota = false) {
  window.__citypulseMapsOffline = true;
  window.dispatchEvent(new CustomEvent('gmp-maps-offline'));
  if (isQuota) {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  }
}

// Tier 1 Google Maps Platform quota, auth & API restriction listener
window.gm_authFailure = () => {
  triggerMapsOfflineFallback(true);
};

const MAPS_OFFLINE_ERROR_PATTERNS = [
  'OverQuotaMapError',
  'QuotaExceededError',
  'RefererNotAllowedMapError',
  'ApiNotActivatedMapError',
  'InvalidKeyMapError',
  'ApiProjectMapError',
  'BillingNotEnabledMapError',
  'MissingKeyMapError',
];

const origConsoleError = console.error;
console.error = (...args: unknown[]) => {
  origConsoleError.apply(console, args);
  const msg = args.map((a) => String(a)).join(' ');
  const isQuotaError =
    msg.includes('OverQuotaMapError') || msg.includes('QuotaExceededError');
  if (MAPS_OFFLINE_ERROR_PATTERNS.some((pattern) => msg.includes(pattern))) {
    triggerMapsOfflineFallback(isQuotaError);
  }
};

// Catch asynchronous internal marker.js / IntersectionObserver errors from Google Maps JS
window.addEventListener('error', (event) => {
  const filename = event.filename || '';
  const message = event.message || '';
  const isGoogleMapsMarkerError =
    filename.includes('maps.googleapis.com') ||
    filename.includes('marker.js') ||
    (message.includes('IntersectionObserver') && message.includes('Element')) ||
    (message.includes("reading 'keys'") && filename.includes('marker'));
  if (isGoogleMapsMarkerError) {
    event.preventDefault();
    triggerMapsOfflineFallback(false);
  }
});

createRoot(document.getElementById('root')!).render(<App />);
