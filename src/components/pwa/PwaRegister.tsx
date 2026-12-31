'use client';

import { useEffect } from 'react';

/**
 * Registers the Rubys.pk service worker once, in production only.
 * The manifest is served by src/app/manifest.ts at /manifest.webmanifest.
 */
export default function PwaRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production') return;
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;

    const register = () => {
      navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {
        // Registration can fail on unsupported or insecure contexts. The site
        // still works normally without a service worker.
      });
    };

    if (document.readyState === 'complete') {
      register();
      return;
    }

    window.addEventListener('load', register, { once: true });
    return () => window.removeEventListener('load', register);
  }, []);

  return null;
}
