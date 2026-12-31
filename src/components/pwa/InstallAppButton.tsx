'use client';

import { useEffect, useState } from 'react';
import { ArrowDownTrayIcon, CheckCircleIcon, XMarkIcon } from '@heroicons/react/24/outline';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

function isStandaloneMode(): boolean {
  if (typeof window === 'undefined') return false;
  const media = window.matchMedia('(display-mode: standalone)').matches;
  const iosStandalone = (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
  return media || iosStandalone;
}

function isIosDevice(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent || '';
  const isAppleMobile = /iPad|iPhone|iPod/.test(ua);
  const isIpadOs = /Macintosh/.test(ua) && 'ontouchend' in document;
  return isAppleMobile || isIpadOs;
}

/**
 * Header "Install App" button.
 * - Uses the browser's beforeinstallprompt event where supported.
 * - Shows device-specific instructions when the browser has no install prompt.
 * - Hides itself when the app is already running as an installed app.
 * - Never claims success unless the browser fires appinstalled.
 */
export default function InstallAppButton() {
  const [promptEvent, setPromptEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [prompting, setPrompting] = useState(false);
  const [justInstalled, setJustInstalled] = useState(false);
  const [ios, setIos] = useState(false);

  useEffect(() => {
    setInstalled(isStandaloneMode());
    setIos(isIosDevice());

    const onBeforeInstall = (event: Event) => {
      event.preventDefault();
      setPromptEvent(event as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setJustInstalled(true);
      setPromptEvent(null);
      setShowHelp(false);
    };
    const media = window.matchMedia('(display-mode: standalone)');
    const onModeChange = () => setInstalled(media.matches);

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    media.addEventListener?.('change', onModeChange);

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
      media.removeEventListener?.('change', onModeChange);
    };
  }, []);

  useEffect(() => {
    if (!showHelp) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setShowHelp(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [showHelp]);

  async function handleInstallClick() {
    if (installed || prompting) return;

    if (promptEvent) {
      setPrompting(true);
      try {
        await promptEvent.prompt();
        const choice = await promptEvent.userChoice;
        if (choice.outcome === 'accepted') {
          setPromptEvent(null);
        }
      } catch {
        // The prompt can be used only once. Clear it so the next click shows
        // manual instructions instead of failing silently.
        setPromptEvent(null);
      } finally {
        setPrompting(false);
      }
      return;
    }

    setShowHelp(true);
  }

  if (installed) {
    if (!justInstalled) return null;
    return (
      <span
        className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-1.5 text-[10px] font-semibold text-[#14833B] ring-1 ring-line sm:px-3 sm:text-xs"
        role="status"
      >
        <CheckCircleIcon className="h-4 w-4" aria-hidden="true" />
        <span className="hidden sm:inline">App installed</span>
        <span className="sm:hidden">Installed</span>
      </span>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={handleInstallClick}
        disabled={prompting}
        aria-haspopup={promptEvent ? undefined : 'dialog'}
        className="inline-flex shrink-0 items-center gap-1 rounded-full bg-ruby-600 px-2 py-2 text-[10px] font-semibold leading-none text-white shadow-sm transition hover:bg-ruby-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-ruby-500 focus-visible:ring-offset-2 disabled:opacity-70 sm:gap-1.5 sm:px-3.5 sm:text-xs"
      >
        <ArrowDownTrayIcon className="h-3.5 w-3.5 stroke-[1.8] sm:h-4 sm:w-4" aria-hidden="true" />
        <span>{prompting ? 'Opening…' : 'Install App'}</span>
      </button>

      {showHelp && (
        <div
          className="fixed inset-0 z-[95] flex items-end justify-center bg-black/50 p-4 sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby="install-app-title"
          onClick={() => setShowHelp(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-white p-6 shadow-lift"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <h2 id="install-app-title" className="font-editorial text-xl font-semibold text-ink">
                Install the Rubys.pk app
              </h2>
              <button
                type="button"
                onClick={() => setShowHelp(false)}
                aria-label="Close install instructions"
                className="rounded-full p-1.5 text-muted transition hover:bg-ivory hover:text-ink"
              >
                <XMarkIcon className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {ios ? (
              <ol className="mt-4 space-y-3 text-sm leading-6 text-ink">
                <li>
                  <span className="font-semibold">1.</span> Tap the <span className="font-semibold">Share</span> button in
                  Safari&apos;s toolbar.
                </li>
                <li>
                  <span className="font-semibold">2.</span> Scroll down and tap{' '}
                  <span className="font-semibold">Add to Home Screen</span>.
                </li>
                <li>
                  <span className="font-semibold">3.</span> Tap <span className="font-semibold">Add</span>. Rubys.pk will
                  appear on your home screen.
                </li>
              </ol>
            ) : (
              <>
                <p className="mt-4 text-sm leading-6 text-ink">
                  Your browser has not offered the automatic install prompt yet. Open the browser menu and choose{' '}
                  <span className="font-semibold">Install app</span> or{' '}
                  <span className="font-semibold">Add to Home screen</span>.
                </p>
                <p className="mt-2 text-xs leading-5 text-muted">
                  Installation works on supported Android and desktop browsers when the site is opened over HTTPS.
                </p>
              </>
            )}

            <button
              type="button"
              onClick={() => setShowHelp(false)}
              className="btn-primary mt-6 w-full py-2.5"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}
