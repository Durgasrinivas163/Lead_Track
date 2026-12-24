import { useEffect, useState } from 'react';
import { Download, Share, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const DISMISSED_KEY = 'leadtrack-pwa-install-dismissed';

function isStandalone() {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

/**
 * Minimal install affordance: a small floating pill shown only when the
 * app is installable (Android/desktop `beforeinstallprompt`, or iOS
 * Safari where the user must use Share → Add to Home Screen).
 * Hidden when already installed as a PWA or after dismissing it.
 */
export default function InstallPrompt() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [showIosHint, setShowIosHint] = useState(false);
  const [dismissed, setDismissed] = useState(() => sessionStorage.getItem(DISMISSED_KEY) === '1');

  useEffect(() => {
    if (isStandalone()) return;
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => { setDeferred(null); setShowIosHint(false); };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);

    const isIos = /iphone|ipad|ipod/i.test(window.navigator.userAgent);
    if (isIos) setShowIosHint(true);

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  if (dismissed || (!deferred && !showIosHint)) return null;

  const dismiss = () => {
    sessionStorage.setItem(DISMISSED_KEY, '1');
    setDismissed(true);
  };

  const install = async () => {
    if (!deferred) return;
    await deferred.prompt();
    const choice = await deferred.userChoice;
    setDeferred(null);
    if (choice.outcome !== 'accepted') dismiss();
  };

  return (
    <div className="fixed bottom-20 right-3 z-50 flex max-w-[calc(100vw-1.5rem)] items-center gap-2 rounded-full border border-emerald-200 bg-white py-1.5 pl-3 pr-1.5 shadow-lg md:bottom-4 md:right-4" role="status">
      {deferred ? (
        <>
          <span className="text-xs font-medium text-slate-700">Install LeadTrack</span>
          <button type="button" onClick={install} className="inline-flex items-center gap-1 rounded-full bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800">
            <Download className="h-3.5 w-3.5" aria-hidden /> Install
          </button>
        </>
      ) : (
        <span className="flex items-center gap-1.5 text-xs text-slate-700">
          <Share className="h-3.5 w-3.5 text-emerald-700" aria-hidden />
          Share → “Add to Home Screen” to install
        </span>
      )}
      <button type="button" onClick={dismiss} aria-label="Dismiss install prompt" className="rounded-full p-1 text-slate-400 hover:text-slate-700">
        <X className="h-4 w-4" aria-hidden />
      </button>
    </div>
  );
}
