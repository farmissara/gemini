import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import { ToastProvider } from './components/common/ToastProvider';
import { triggerSingleChunkRecoveryReload } from './lib/lazyWithRetry';
import { installGlobalErrorTelemetry } from './lib/clientTelemetry';
import './index.css';

// Automatically register PWA Service Worker for offline support & installability
if ('serviceWorker' in navigator && import.meta.env.DEV) {
  // A previously installed production PWA worker can serve stale app code on
  // localhost and hide source edits. Keep the development app network-only.
  void navigator.serviceWorker.getRegistrations().then(async (registrations) => {
    if (!registrations.length) return;
    const wasControlled = Boolean(navigator.serviceWorker.controller);
    await Promise.all(registrations.map((registration) => registration.unregister()));
    if (wasControlled) window.location.reload();
  }).catch(() => undefined);
} else if ('serviceWorker' in navigator) {
  const hadController = Boolean(navigator.serviceWorker.controller);
  let swRefreshing = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || swRefreshing) return;
    try {
      const lastReload = Number(window.sessionStorage.getItem('pwa_sw_reloaded_at') || '0');
      if (Date.now() - lastReload < 15_000) return;
      window.sessionStorage.setItem('pwa_sw_reloaded_at', String(Date.now()));
    } catch {
      // ignore sessionStorage errors
    }
    swRefreshing = true;
    window.location.reload();
  });

  const updateSW = registerSW({
    immediate: true,
    onNeedRefresh() {
      void updateSW(true);
    },
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return;
      // Check immediately on boot, on resume from background (iOS/Android PWA), and every 15 minutes
      const check = () => { void registration.update().catch(() => undefined); };
      check();
      window.setInterval(check, 15 * 60 * 1000);
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') check();
      });
      window.addEventListener('pageshow', check);
    },
    onOfflineReady() {
      console.log('[PWA] BaanPakKru (บ้านพักครู) is ready for offline operation.');
    },
  });
}

// Recover gracefully if an outdated cached PWA chunk fails to preload after deploy
if (typeof window !== 'undefined') {
  installGlobalErrorTelemetry();
  window.addEventListener('vite:preloadError', (event) => {
    event.preventDefault();
    triggerSingleChunkRecoveryReload();
  });
}

const root = createRoot(document.getElementById('root')!);

if (import.meta.env.DEV && window.location.pathname === '/__ui-preview') {
  void import('./dev/UiPreview').then(({ UiPreview }) => {
    root.render(
      <StrictMode>
        <ToastProvider>
          <UiPreview />
        </ToastProvider>
      </StrictMode>,
    );
  });
} else {
  root.render(
    <StrictMode>
      <ToastProvider>
        <App />
      </ToastProvider>
    </StrictMode>,
  );
}
