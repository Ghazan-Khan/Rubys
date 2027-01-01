export type ConsentValue = 'granted' | 'denied';

export const ANALYTICS_CONSENT_KEY = 'rubys_analytics_consent_v1';
export const ANALYTICS_CONSENT_EVENT = 'rubys:analytics-consent';
export const ANALYTICS_CURRENCY = 'PKR';

/** Microsoft Clarity project ID. The script loads only after analytics consent. */
export const CLARITY_PROJECT_ID = '1021yfnb72q';

interface AnalyticsWindow extends Window {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
  __rubysAnalytics?: { ga?: boolean; gtm?: boolean };
}

interface QueuedEvent {
  name: string;
  params: Record<string, unknown>;
}

/** Events that fired before the analytics bridge started. Flushed once ready. */
const pendingEvents: QueuedEvent[] = [];

/** True when GA4, GTM or Microsoft Clarity is configured. */
export function isAnalyticsConfigured(): boolean {
  const gaId = process.env.NEXT_PUBLIC_GA_ID?.trim();
  const gtmId = process.env.NEXT_PUBLIC_GTM_ID?.trim();
  return Boolean(
    CLARITY_PROJECT_ID ||
      (gaId && /^G-[A-Z0-9]+$/i.test(gaId)) ||
      (gtmId && /^GTM-[A-Z0-9]+$/i.test(gtmId))
  );
}

export function getAnalyticsConsent(): ConsentValue | null {
  if (typeof window === 'undefined') return null;
  try {
    const value = window.localStorage.getItem(ANALYTICS_CONSENT_KEY);
    return value === 'granted' || value === 'denied' ? value : null;
  } catch {
    return null;
  }
}

export function setAnalyticsConsent(value: ConsentValue): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ANALYTICS_CONSENT_KEY, value);
  } catch {
    // Storage may be blocked. The in-page state still updates.
  }
  window.dispatchEvent(new Event(ANALYTICS_CONSENT_EVENT));
}

function dispatchEvent(name: string, params: Record<string, unknown>): boolean {
  const w = window as AnalyticsWindow;
  const flags = w.__rubysAnalytics;
  let sent = false;

  if (flags?.ga && typeof w.gtag === 'function') {
    w.gtag('event', name, params);
    sent = true;
  }

  if (flags?.gtm && Array.isArray(w.dataLayer)) {
    // Clear the previous ecommerce object so GTM tags do not reuse old values.
    w.dataLayer.push({ ecommerce: null });
    w.dataLayer.push({ event: name, ecommerce: params });
    sent = true;
  }

  return sent;
}

/**
 * Called by the Analytics component when consent is granted and the GA/GTM
 * stubs exist. Starts tracking and flushes any events queued during page load.
 */
export function initAnalyticsBridge(flags: { ga?: boolean; gtm?: boolean }): void {
  if (typeof window === 'undefined') return;
  const w = window as AnalyticsWindow;
  w.dataLayer = w.dataLayer || [];
  w.__rubysAnalytics = { ...w.__rubysAnalytics, ...flags };
  const queued = pendingEvents.splice(0);
  for (const event of queued) dispatchEvent(event.name, event.params);
}

/**
 * Send an event to GA4 and/or GTM only when:
 * 1. the visitor has accepted analytics, and
 * 2. a valid analytics ID is configured.
 *
 * If the page just loaded and the bridge is not ready yet, the event is held in
 * a small queue and sent once tracking starts. Returns true when the event was
 * sent or accepted into the queue.
 */
export function trackEvent(name: string, params: Record<string, unknown> = {}): boolean {
  if (typeof window === 'undefined') return false;
  if (getAnalyticsConsent() !== 'granted') return false;
  if (!isAnalyticsConfigured()) return false;

  const w = window as AnalyticsWindow;
  const flags = w.__rubysAnalytics;
  const gaReady = Boolean(flags?.ga && typeof w.gtag === 'function');
  const gtmReady = Boolean(flags?.gtm && Array.isArray(w.dataLayer));

  if (!gaReady && !gtmReady) {
    pendingEvents.push({ name, params });
    return true;
  }

  return dispatchEvent(name, params);
}
