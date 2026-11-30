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

type WebkitDocument = Document & {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
};

type WebkitElement = HTMLElement & {
  webkitRequestFullscreen?: () => Promise<void> | void;
};

export function isFullscreenActive(): boolean {
  if (typeof document === 'undefined') return false;
  const doc = document as WebkitDocument;
  return Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);
}

export async function enterLandscapeGameMode(
  targetElement?: HTMLElement | null
): Promise<{ ok: boolean; reason?: 'locked' | 'fullscreen_only' | 'unsupported' }> {
  if (typeof document === 'undefined') return { ok: false, reason: 'unsupported' };
  const target = (targetElement || document.documentElement) as WebkitElement;
  let fullscreenOk = isFullscreenActive();

  if (!fullscreenOk) {
    if (typeof target.requestFullscreen === 'function') {
      try {
        await target.requestFullscreen();
        fullscreenOk = true;
      } catch {
        fullscreenOk = false;
      }
    } else if (typeof target.webkitRequestFullscreen === 'function') {
      try {
        await target.webkitRequestFullscreen();
        fullscreenOk = true;
      } catch {
        fullscreenOk = false;
      }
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
    // iOS Safari & desktop browsers restrict programmatic orientation.lock; CSS landscape fallback handles portrait viewports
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

  const doc = document as WebkitDocument;
  if (doc.fullscreenElement && typeof doc.exitFullscreen === 'function') {
    try {
      await doc.exitFullscreen();
    } catch {
      // ignore
    }
  } else if (doc.webkitFullscreenElement && typeof doc.webkitExitFullscreen === 'function') {
    try {
      await doc.webkitExitFullscreen();
    } catch {
      // ignore
    }
  }
}

export interface RectBoundsLike {
  left: number;
  top: number;
  right: number;
  width: number;
  height: number;
}

/**
 * Maps screen client coordinates into an element's local unrotated (width, height) box.
 * When `rotated90` is true (CSS `rotate(90deg)` landscape simulation), the bounding rect
 * is rotated in viewport space so local X tracks `clientY - rect.top` across `rect.height`
 * and local Y tracks `rect.right - clientX` across `rect.width`.
 */
export function mapPointerToElementLocal(
  clientX: number,
  clientY: number,
  rect: RectBoundsLike,
  rotated90: boolean
): { localX: number; localY: number; width: number; height: number } {
  if (!rotated90) {
    return {
      localX: clientX - rect.left,
      localY: clientY - rect.top,
      width: Math.max(1, rect.width),
      height: Math.max(1, rect.height),
    };
  }
  return {
    localX: clientY - rect.top,
    localY: rect.right - clientX,
    width: Math.max(1, rect.height),
    height: Math.max(1, rect.width),
  };
}

export function mapPointerToNdc(
  clientX: number,
  clientY: number,
  rect: RectBoundsLike,
  rotated90: boolean
): { x: number; y: number } {
  const { localX, localY, width, height } = mapPointerToElementLocal(
    clientX,
    clientY,
    rect,
    rotated90
  );
  return {
    x: (localX / width) * 2 - 1,
    y: -(localY / height) * 2 + 1,
  };
}

export function mapPointerDelta(
  dClientX: number,
  dClientY: number,
  rotated90: boolean
): { dx: number; dy: number } {
  return rotated90 ? { dx: dClientY, dy: -dClientX } : { dx: dClientX, dy: dClientY };
}

