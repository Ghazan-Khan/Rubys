'use client';

import { useEffect, useState } from 'react';
import Script from 'next/script';
import {
  ANALYTICS_CONSENT_EVENT,
  type ConsentValue,
  getAnalyticsConsent,
  initAnalyticsBridge,
} from '@/lib/analytics';

interface AnalyticsWindow extends Window {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
  __rubysAnalytics?: { ga?: boolean; gtm?: boolean };
}

/**
 * Google Analytics 4 and Google Tag Manager load only when:
 * - their IDs are set in the environment, and
 * - the visitor has accepted analytics in the consent banner.
 * No placeholder ID is ever hardcoded.
 *
 * When consent is granted, a gtag stub is installed first so events that fire
 * during page load wait in the dataLayer until gtag.js arrives.
 */
export default function Analytics() {
  const gaId = process.env.NEXT_PUBLIC_GA_ID?.trim();
  const gtmId = process.env.NEXT_PUBLIC_GTM_ID?.trim();
  const validGa = Boolean(gaId && /^G-[A-Z0-9]+$/i.test(gaId));
  const validGtm = Boolean(gtmId && /^GTM-[A-Z0-9]+$/i.test(gtmId));
  const [consent, setConsent] = useState<ConsentValue | null>(null);

  useEffect(() => {
    const sync = () => setConsent(getAnalyticsConsent());
    sync();
    window.addEventListener(ANALYTICS_CONSENT_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(ANALYTICS_CONSENT_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  useEffect(() => {
    if (consent !== 'granted' || (!validGa && !validGtm)) return;

    const w = window as AnalyticsWindow;
    w.dataLayer = w.dataLayer || [];
    const flags: { ga?: boolean; gtm?: boolean } = {};

    if (validGa && gaId) {
      flags.ga = true;
      if (typeof w.gtag !== 'function') {
        const gtagStub = function (this: unknown) {
          w.dataLayer!.push(arguments);
        };
        w.gtag = gtagStub as unknown as (...args: unknown[]) => void;
        w.gtag('js', new Date());
      }
      w.gtag('config', gaId);
    }

    if (validGtm) flags.gtm = true;

    initAnalyticsBridge(flags);
  }, [consent, gaId, validGa, validGtm]);

  if ((!validGa && !validGtm) || consent !== 'granted') return null;

  return (
    <>
      {validGa && (
        <Script
          src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`}
          strategy="afterInteractive"
        />
      )}
      {validGtm && (
        <Script id="gtm-init" strategy="afterInteractive">
          {`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});
var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';
j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})
(window,document,'script','dataLayer','${gtmId}');`}
        </Script>
      )}
    </>
  );
}
