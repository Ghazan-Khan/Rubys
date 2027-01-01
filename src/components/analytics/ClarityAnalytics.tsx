'use client';

import { useEffect } from 'react';
import {
  ANALYTICS_CONSENT_EVENT,
  CLARITY_PROJECT_ID,
  getAnalyticsConsent,
} from '@/lib/analytics';

/**
 * Microsoft Clarity tracking code (project 1021yfnb72q), loaded into <head>
 * only after the visitor accepts optional analytics in the consent banner.
 * It is skipped on /admin and never loaded more than once per page.
 */
const CLARITY_SNIPPET = `(function(c,l,a,r,i,t,y){
    c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
    t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
    y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
})(window, document, "clarity", "script", "1021yfnb72q");`;

const SCRIPT_ID = 'microsoft-clarity-script';

export default function ClarityAnalytics() {
  useEffect(() => {
    const inject = () => {
      if (getAnalyticsConsent() !== 'granted') return;
      if (window.location.pathname.startsWith('/admin')) return;
      if (document.getElementById(SCRIPT_ID)) return;
      if (document.querySelector('script[src*="clarity.ms/tag/"]')) return;

      const script = document.createElement('script');
      script.id = SCRIPT_ID;
      script.type = 'text/javascript';
      script.text = CLARITY_SNIPPET;
      document.head.appendChild(script);
    };

    inject();
    window.addEventListener(ANALYTICS_CONSENT_EVENT, inject);
    window.addEventListener('storage', inject);
    return () => {
      window.removeEventListener(ANALYTICS_CONSENT_EVENT, inject);
      window.removeEventListener('storage', inject);
    };
  }, []);

  return null;
}

export { CLARITY_PROJECT_ID };
