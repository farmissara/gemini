import { useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export interface StandaloneDetectionOptions {
  search?: string;
  displayModeMatches?: boolean;
  navigatorStandalone?: boolean;
}

export function detectStandaloneAppLaunch(options: StandaloneDetectionOptions = {}): boolean {
  const searchStr =
    options.search !== undefined
      ? options.search
      : typeof window !== 'undefined'
        ? window.location.search
        : '';

  if (searchStr) {
    const params = new URLSearchParams(searchStr);
    const sourceParam = params.get('source')?.toLowerCase();
    const appParam = params.get('app')?.toLowerCase();
    const standaloneParam = params.get('standalone')?.toLowerCase();
    if (
      sourceParam === 'pwa' ||
      appParam === '1' ||
      appParam === 'true' ||
      standaloneParam === '1' ||
      standaloneParam === 'true'
    ) {
      return true;
    }
  }

  if (options.displayModeMatches !== undefined) {
    if (options.displayModeMatches) return true;
  } else if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    if (
      window.matchMedia('(display-mode: standalone)').matches ||
      window.matchMedia('(display-mode: fullscreen)').matches ||
      window.matchMedia('(display-mode: minimal-ui)').matches
    ) {
      return true;
    }
  }

  if (options.navigatorStandalone !== undefined) {
    return Boolean(options.navigatorStandalone);
  }

  if (typeof window !== 'undefined') {
    return Boolean((window.navigator as unknown as { standalone?: boolean }).standalone);
  }

  return false;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState<boolean>(() => detectStandaloneAppLaunch());
  const [isIOS, setIsIOS] = useState(false);
  const [isAndroid, setIsAndroid] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const syncStandaloneState = () => {
      setIsInstalled(detectStandaloneAppLaunch());
    };
    syncStandaloneState();

    // Detect user platform
    const userAgent = window.navigator.userAgent.toLowerCase();
    const isIOSDevice = /iphone|ipad|ipod/.test(userAgent);
    const isAndroidDevice = /android/.test(userAgent);
    setIsIOS(isIOSDevice);
    setIsAndroid(isAndroidDevice);
    setIsMobile(isIOSDevice || isAndroidDevice || window.innerWidth < 768);

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    const standaloneQuery =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(display-mode: standalone)')
        : null;

    if (standaloneQuery?.addEventListener) {
      standaloneQuery.addEventListener('change', syncStandaloneState);
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      if (standaloneQuery?.removeEventListener) {
        standaloneQuery.removeEventListener('change', syncStandaloneState);
      }
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const install = async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  };

  return {
    isInstallable: !!deferredPrompt,
    isInstalled,
    isIOS,
    isAndroid,
    isMobile,
    install,
  };
}
