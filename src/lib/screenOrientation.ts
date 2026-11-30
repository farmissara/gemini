export function isTouchDevice(): boolean {
  if (typeof window === 'undefined') return false;
  const hasCoarse =
    typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
  return hasCoarse || 'ontouchstart' in window || (navigator?.maxTouchPoints ?? 0) > 0;
}

export function isMobileViewport(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window.innerWidth;
  const h = window.innerHeight;
  const minDim = Math.min(w, h);
  const maxDim = Math.max(w, h);
  // Keep smartphones/phablets in mobile viewport in BOTH portrait and wide landscape
  // (e.g., iPhone Pro Max / Pixel / Android landscape up to ~1180x640) so rotating never
  // unmounts MobileAppShell or ejects the player out of fullscreen games.
  if (w < 768) return true;
  if (minDim <= 640 && maxDim <= 1180) return true;
  return isTouchDevice() && minDim <= 760 && maxDim <= 1280;
}

export function isLandscapeViewport(): boolean {
  if (typeof window === 'undefined') return false;
  return window.innerWidth > window.innerHeight;
}

export function isCompactLandscapeViewport(): boolean {
  if (typeof window === 'undefined') return false;
  return window.innerWidth > window.innerHeight && window.innerHeight <= 560;
}

export function subscribeViewportOrientationChange(onUpdate: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  let settleTimer: number | null = null;
  const notify = () => {
    onUpdate();
    if (settleTimer !== null) window.clearTimeout(settleTimer);
    settleTimer = window.setTimeout(onUpdate, 140);
  };

  window.addEventListener('resize', notify, { passive: true });
  window.addEventListener('orientationchange', notify, { passive: true });
  window.visualViewport?.addEventListener('resize', notify, { passive: true });
  const orient = (
    screen as unknown as {
      orientation?: {
        addEventListener?: (type: string, cb: () => void) => void;
        removeEventListener?: (type: string, cb: () => void) => void;
      };
    }
  ).orientation;
  orient?.addEventListener?.('change', notify);

  return () => {
    if (settleTimer !== null) window.clearTimeout(settleTimer);
    window.removeEventListener('resize', notify);
    window.removeEventListener('orientationchange', notify);
    window.visualViewport?.removeEventListener('resize', notify);
    orient?.removeEventListener?.('change', notify);
  };
}

export async function enterLandscapeGameMode(
  targetElement?: HTMLElement | null
): Promise<{ ok: boolean; reason?: 'locked' | 'fullscreen_only' | 'unsupported' }> {
  if (typeof document === 'undefined') return { ok: false, reason: 'unsupported' };
  const target = targetElement || document.documentElement;
  let fullscreenOk = Boolean(document.fullscreenElement);

  if (!fullscreenOk && typeof target.requestFullscreen === 'function') {
    try {
      await target.requestFullscreen();
      fullscreenOk = true;
    } catch {
      fullscreenOk = false;
    }
  }

  try {
    const orientationApi = (
      screen as unknown as {
        orientation?: {
          lock?: (orientation: string) => Promise<void>;
        };
      }
    ).orientation;
    if (orientationApi && typeof orientationApi.lock === 'function') {
      await orientationApi.lock('landscape');
      return { ok: true, reason: 'locked' };
    }
  } catch {
    // iOS Safari & desktop browsers restrict programmatic orientation.lock; physical device rotation still works
  }

  return fullscreenOk
    ? { ok: true, reason: 'fullscreen_only' }
    : { ok: false, reason: 'unsupported' };
}

export async function exitLandscapeGameMode(): Promise<void> {
  if (typeof document === 'undefined') return;
  try {
    const orientationApi = (
      screen as unknown as {
        orientation?: {
          unlock?: () => void;
        };
      }
    ).orientation;
    if (orientationApi && typeof orientationApi.unlock === 'function') {
      orientationApi.unlock();
    }
  } catch {
    // ignore
  }

  if (document.fullscreenElement && typeof document.exitFullscreen === 'function') {
    try {
      await document.exitFullscreen();
    } catch {
      // ignore
    }
  }
}
