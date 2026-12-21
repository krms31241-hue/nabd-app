import type { TrackedClientError } from '../types/platform';
import { sanitizeErrorMessage } from '../utils/platformEngine';

const ERROR_LOG_KEY = 'nabd_client_errors_v1';
const MAX_STORED_ERRORS = 30;
let initialized = false;

export function getTrackedErrors(): TrackedClientError[] {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(ERROR_LOG_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, MAX_STORED_ERRORS) : [];
  } catch {
    return [];
  }
}

export function recordClientError(
  source: TrackedClientError['source'],
  rawError: unknown
): TrackedClientError | null {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  const message = sanitizeErrorMessage(rawError);
  if (!message) return null;

  const entry: TrackedClientError = {
    id: `err_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    source,
    message,
    route: `${window.location.pathname}${window.location.search}`.slice(0, 120),
    timestampIso: new Date().toISOString(),
  };

  try {
    const existing = getTrackedErrors();
    // Deduplicate identical consecutive error spam inside the same minute
    if (
      existing[0] &&
      existing[0].message === entry.message &&
      existing[0].source === entry.source &&
      Date.now() - Date.parse(existing[0].timestampIso) < 15_000
    ) {
      return existing[0];
    }
    const next = [entry, ...existing].slice(0, MAX_STORED_ERRORS);
    window.localStorage.setItem(ERROR_LOG_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota issues
  }
  return entry;
}

export function clearTrackedErrors(): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.removeItem(ERROR_LOG_KEY);
  } catch {
    // Ignore
  }
}

export function initGlobalErrorTracking(): void {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  window.addEventListener('error', (event) => {
    // Ignore benign WebSocket HMR errors in preview iframes
    const msg = String(event.message || '');
    if (msg.toLowerCase().includes('websocket') || msg.includes('ResizeObserver')) {
      return;
    }
    recordClientError('window', event.error ?? event.message);
  });

  window.addEventListener('unhandledrejection', (event) => {
    const msg = sanitizeErrorMessage(event.reason);
    if (msg.toLowerCase().includes('websocket')) return;
    recordClientError('promise', event.reason);
  });
}
