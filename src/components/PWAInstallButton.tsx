import React, { useEffect, useState } from 'react';
import { CheckCircle2, Download, Smartphone, WifiOff } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface PWAInstallButtonProps {
  compact?: boolean;
  onNotice?: (msg: string) => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false, onNotice }) => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(display-mode: standalone)').matches || (window.navigator as { standalone?: boolean }).standalone === true;
  });
  const [isOffline, setIsOffline] = useState<boolean>(() => (typeof navigator !== 'undefined' ? !navigator.onLine : false));
  const [showIosTip, setShowIosTip] = useState(false);

  const isIos = typeof navigator !== 'undefined' && /iphone|ipad|ipod/i.test(navigator.userAgent);

  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      onNotice?.('App installed on your device!');
    };
    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [onNotice]);

  const handleInstall = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const res = await deferredPrompt.userChoice;
      if (res.outcome === 'accepted') {
        setIsInstalled(true);
      }
      setDeferredPrompt(null);
      return;
    }
    if (isIos && !isInstalled) {
      setShowIosTip((prev) => !prev);
      return;
    }
    onNotice?.('Use your browser menu to install or pin Little Red’s Big Races to your home screen.');
  };

  if (isOffline) {
    return (
      <span
        className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-amber-300/60 bg-amber-950/85 px-3 text-xs font-bold text-amber-100 whitespace-nowrap"
        title="Running from offline cache"
      >
        <WifiOff className="h-3.5 w-3.5 text-amber-300" />
        <span>Offline Mode</span>
      </span>
    );
  }

  if (isInstalled) {
    return (
      <span
        className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-emerald-400/50 bg-emerald-950/70 px-3 text-xs font-bold text-emerald-200 whitespace-nowrap"
        title="Installed as app"
      >
        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" />
        <span>{compact ? 'Installed' : 'App Installed'}</span>
      </span>
    );
  }

  return (
    <div className="relative flex flex-col">
      <button
        type="button"
        onClick={handleInstall}
        className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#f5d27a]/45 bg-[#0d121c]/94 px-3.5 text-xs sm:text-sm font-bold text-[#ffe7a4] hover:border-[#ffe08a] hover:bg-[#192133] transition-colors whitespace-nowrap"
        title="Install Little Red's Big Races as a standalone app"
      >
        {isIos ? <Smartphone className="h-4 w-4 text-[#ffd97a]" /> : <Download className="h-4 w-4 text-[#ffd97a]" />}
        <span>{compact ? 'Install' : 'Install App'}</span>
      </button>
      {showIosTip && (
        <div className="absolute right-0 top-12 z-50 w-64 rounded-xl border border-[#ffe08a]/50 bg-[#0d121c] p-3 text-left text-xs text-slate-200 shadow-2xl">
          <div className="font-bold text-[#ffe08a]">Add to Home Screen</div>
          <p className="mt-1 leading-relaxed text-slate-300">
            Tap Safari&apos;s Share button and select &ldquo;Add to Home Screen&rdquo; for full-screen offline play.
          </p>
          <button
            type="button"
            onClick={() => setShowIosTip(false)}
            className="mt-2 font-bold text-[#ffe08a]"
          >
            Got it
          </button>
        </div>
      )}
    </div>
  );
};
