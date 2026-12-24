const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';
const APP_RELEASE = import.meta.env.VITE_APP_RELEASE || 'local-dev';
const OBSERVABILITY_ENVIRONMENT = import.meta.env.VITE_OBSERVABILITY_ENVIRONMENT || import.meta.env.MODE || 'local';
const WEB_VITALS_ENABLED = import.meta.env.VITE_WEB_VITALS_ENABLED !== 'false';
const WEB_VITALS_SAMPLE_RATE = Number(import.meta.env.VITE_WEB_VITALS_SAMPLE_RATE ?? '0.2');
const CLIENT_EVENT_MAX_PER_MINUTE = Number(import.meta.env.VITE_CLIENT_EVENT_MAX_PER_MINUTE ?? '30');

type ClientEventType = 'frontend_error' | 'unhandled_rejection' | 'api_error' | 'web_vital';
type ClientEventSeverity = 'info' | 'warning' | 'error' | 'critical';

type ClientTelemetryEvent = {
  event_id?: string;
  type: ClientEventType;
  severity?: ClientEventSeverity;
  message: string;
  stack?: string;
  component_stack?: string;
  metadata?: Record<string, string | number | boolean | null | undefined>;
};

declare global {
  interface Window {
    __freewingsTelemetryRegistered?: boolean;
  }
}

const clientEventWindow: number[] = [];

export function createClientEventId(): string {
  if (globalThis.crypto?.randomUUID) {
    return `fw-web-${globalThis.crypto.randomUUID()}`;
  }

  return `fw-web-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function reportClientEvent(event: ClientTelemetryEvent): string {
  const eventId = event.event_id ?? createClientEventId();
  const now = Date.now();
  const maxPerMinute = Number.isFinite(CLIENT_EVENT_MAX_PER_MINUTE)
    ? Math.max(1, CLIENT_EVENT_MAX_PER_MINUTE)
    : 30;

  while (clientEventWindow.length > 0 && now - clientEventWindow[0] > 60_000) {
    clientEventWindow.shift();
  }

  if (clientEventWindow.length >= maxPerMinute) {
    return eventId;
  }

  clientEventWindow.push(now);

  const safeUrl = `${window.location.origin}${window.location.pathname}`;
  const payload = JSON.stringify({
    ...event,
    event_id: eventId,
    url: safeUrl,
    user_agent: navigator.userAgent,
    metadata: {
      route: window.location.pathname,
      release: APP_RELEASE,
      environment: OBSERVABILITY_ENVIRONMENT,
      viewport: `${window.innerWidth}x${window.innerHeight}`,
      color_scheme: window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light',
      reduced_motion: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false,
      ...event.metadata,
    },
  });

  const endpoint = `${API_BASE_URL}/client-events`;

  if (navigator.sendBeacon) {
    const accepted = navigator.sendBeacon(endpoint, new Blob([payload], { type: 'application/json' }));
    if (accepted) return eventId;
  }

  fetch(endpoint, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      'X-Request-Id': eventId,
    },
    body: payload,
    keepalive: true,
  }).catch(() => {
    // Telemetry must never break the traveler experience.
  });

  return eventId;
}

function shouldSample(rate: number): boolean {
  const normalized = Number.isFinite(rate) ? Math.max(0, Math.min(1, rate)) : 0;

  return normalized > 0 && Math.random() <= normalized;
}

function reportWebVital(name: string, value: number, metadata: Record<string, string | number | boolean | null | undefined> = {}): void {
  reportClientEvent({
    type: 'web_vital',
    severity: name === 'CLS' && value > 0.25 ? 'warning' : name === 'LCP' && value > 4000 ? 'warning' : 'info',
    message: `Web vital ${name}`,
    metadata: {
      metric: name,
      value: Math.round(value * 100) / 100,
      ...metadata,
    },
  });
}

export function registerWebVitalsTelemetry(): void {
  if (!WEB_VITALS_ENABLED || !shouldSample(WEB_VITALS_SAMPLE_RATE) || !('PerformanceObserver' in window)) {
    return;
  }

  window.addEventListener('load', () => {
    const [navigation] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
    if (navigation) {
      reportWebVital('TTFB', navigation.responseStart, { source: 'navigation' });
      reportWebVital('DOM_COMPLETE', navigation.domComplete, { source: 'navigation' });
    }
  }, { once: true });

  try {
    new PerformanceObserver((entryList) => {
      const entries = entryList.getEntries();
      const last = entries[entries.length - 1];
      if (last) reportWebVital('LCP', last.startTime, { source: 'largest-contentful-paint' });
    }).observe({ type: 'largest-contentful-paint', buffered: true });
  } catch {
    // Browser does not support this metric.
  }

  try {
    let cls = 0;
    new PerformanceObserver((entryList) => {
      for (const entry of entryList.getEntries()) {
        const layoutShift = entry as PerformanceEntry & { value?: number; hadRecentInput?: boolean };
        if (!layoutShift.hadRecentInput) {
          cls += layoutShift.value ?? 0;
        }
      }
      reportWebVital('CLS', cls, { source: 'layout-shift' });
    }).observe({ type: 'layout-shift', buffered: true });
  } catch {
    // Browser does not support this metric.
  }

  try {
    new PerformanceObserver((entryList) => {
      for (const entry of entryList.getEntries()) {
        const eventTiming = entry as PerformanceEntry & { duration?: number; interactionId?: number };
        if ((eventTiming.duration ?? 0) > 200) {
          reportWebVital('INP_CANDIDATE', eventTiming.duration ?? 0, {
            source: 'event',
            interaction_id: eventTiming.interactionId ?? null,
          });
        }
      }
    }).observe({ type: 'event', buffered: true, durationThreshold: 200 } as PerformanceObserverInit);
  } catch {
    // Browser does not support this metric.
  }
}

export function registerGlobalClientTelemetry(): void {
  if (window.__freewingsTelemetryRegistered) return;
  window.__freewingsTelemetryRegistered = true;

  window.addEventListener('error', (event) => {
    reportClientEvent({
      type: 'frontend_error',
      severity: 'error',
      message: event.message || 'Unhandled browser error',
      stack: event.error instanceof Error ? event.error.stack : undefined,
      metadata: {
        source: event.filename,
        line: event.lineno,
        column: event.colno,
      },
    });
  });

  window.addEventListener('unhandledrejection', (event) => {
    const reason = event.reason;
    reportClientEvent({
      type: 'unhandled_rejection',
      severity: 'error',
      message: reason instanceof Error ? reason.message : 'Unhandled promise rejection',
      stack: reason instanceof Error ? reason.stack : undefined,
    });
  });

  registerWebVitalsTelemetry();
}
