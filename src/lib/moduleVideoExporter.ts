import type { AppLanguage, OrganizationType } from '../types';
import { getLocalizedSceneText, type ModuleVideoClip } from '../data/moduleVideoCatalog';
import { drawCartoonPresenterCanvas } from './cartoonCanvasRenderer';
import { createExportWebmSoundtrack } from './cartoonAudioEngine';

export interface VideoExportOptions {
  clip: ModuleVideoClip;
  organizationType: OrganizationType;
  brandName: string;
  lang: AppLanguage;
  includeCartoonHost?: boolean;
  includeAudioTrack?: boolean;
  onProgress?: (percent: number) => void;
  signal?: AbortSignal;
}

export function isBrowserVideoExportSupported(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  if (typeof MediaRecorder === 'undefined') return false;
  const testCanvas = document.createElement('canvas');
  return typeof testCanvas.captureStream === 'function';
}

export function resolveSupportedWebmMimeType(withAudio = false): string | null {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return null;
  }
  const candidates = withAudio
    ? [
        'video/webm;codecs=vp9,opus',
        'video/webm;codecs=vp8,opus',
        'video/webm;codecs=vp9',
        'video/webm;codecs=vp8',
        'video/webm',
      ]
    : [
        'video/webm;codecs=vp9',
        'video/webm;codecs=vp8',
        'video/webm',
      ];
  for (const mime of candidates) {
    if (MediaRecorder.isTypeSupported(mime)) return mime;
  }
  return null;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const chars = Array.from(text);
  const lines: string[] = [];
  let current = '';

  for (const ch of chars) {
    const next = current + ch;
    if (ctx.measureText(next).width > maxWidth && current.length > 0) {
      lines.push(current.trimEnd());
      current = ch === ' ' ? '' : ch;
    } else {
      current = next;
    }
  }
  if (current.trim().length > 0) {
    lines.push(current.trimEnd());
  }
  return lines;
}

export async function exportModuleClipToWebm({
  clip,
  organizationType,
  brandName,
  lang,
  includeCartoonHost = true,
  includeAudioTrack = true,
  onProgress,
  signal,
}: VideoExportOptions): Promise<{ blob: Blob; filename: string }> {
  if (!isBrowserVideoExportSupported()) {
    throw new Error(
      lang === 'th'
        ? 'เบราว์เซอร์นี้ไม่รองรับการสร้างไฟล์วิดีโอ .webm กรุณาใช้ Chrome หรือ Edge เวอร์ชันล่าสุด'
        : 'This browser does not support .webm canvas recording. Try Chrome or Edge.'
    );
  }

  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 720;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize 2D rendering context');
  }

  const sceneDurationMs = 3000;
  const totalMs = clip.scenes.length * sceneDurationMs;
  const videoStream = canvas.captureStream(30);
  const soundtrack = includeAudioTrack
    ? createExportWebmSoundtrack({ sceneCount: clip.scenes.length, sceneDurationMs })
    : { audioStream: null, cleanup: () => {} };

  const audioTracks = soundtrack.audioStream?.getAudioTracks() ?? [];
  const combinedStream =
    audioTracks.length > 0 && typeof MediaStream !== 'undefined'
      ? new MediaStream([...videoStream.getVideoTracks(), ...audioTracks])
      : videoStream;

  const mimeType = resolveSupportedWebmMimeType(audioTracks.length > 0);
  let recorder: MediaRecorder;
  try {
    recorder = mimeType
      ? new MediaRecorder(combinedStream, { mimeType, videoBitsPerSecond: 3_200_000 })
      : new MediaRecorder(combinedStream);
  } catch {
    soundtrack.cleanup();
    const fallbackMime = resolveSupportedWebmMimeType(false);
    recorder = fallbackMime
      ? new MediaRecorder(videoStream, { mimeType: fallbackMime, videoBitsPerSecond: 3_200_000 })
      : new MediaRecorder(videoStream);
  }

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (event) => {
    if (event.data && event.data.size > 0) {
      chunks.push(event.data);
    }
  };

  const stoppedPromise = new Promise<Blob>((resolve, reject) => {
    recorder.onerror = () => reject(new Error('Failed during video encoding'));
    recorder.onstop = () => {
      const outputMime = mimeType || 'video/webm';
      resolve(new Blob(chunks, { type: outputMime }));
    };
  });

  const fontFamily = "'Plus Jakarta Sans', 'Sarabun', 'Noto Sans Thai', sans-serif";
  const clipTitle = lang === 'th' ? clip.titleTh : clip.titleEn;
  const outcomeText = lang === 'th' ? clip.outcomeStatTh : clip.outcomeStatEn;

  recorder.start(200);

  const renderStart = performance.now();

  try {
    await new Promise<void>((resolve, reject) => {
    let rafId = 0;

    const cleanup = () => {
      if (rafId) cancelAnimationFrame(rafId);
      signal?.removeEventListener('abort', handleAbort);
    };

    const handleAbort = () => {
      cleanup();
      if (recorder.state !== 'inactive') {
        try {
          recorder.stop();
        } catch {
          // ignore
        }
      }
      reject(new DOMException('Export aborted', 'AbortError'));
    };

    if (signal?.aborted) {
      handleAbort();
      return;
    }
    signal?.addEventListener('abort', handleAbort);

    const drawFrame = (now: number) => {
      const elapsed = now - renderStart;
      const clampedElapsed = Math.min(elapsed, totalMs);
      const sceneIndex = Math.min(
        clip.scenes.length - 1,
        Math.floor(clampedElapsed / sceneDurationMs)
      );
      const sceneProgress = (clampedElapsed % sceneDurationMs) / sceneDurationMs;
      const easeOut = 1 - Math.pow(1 - Math.min(1, sceneProgress * 2.4), 3);

      const scene = clip.scenes[sceneIndex];
      const localized = getLocalizedSceneText(scene, lang);

      // Background dark slate cinema stage
      const grad = ctx.createLinearGradient(0, 0, 1280, 720);
      grad.addColorStop(0, '#0b1222');
      grad.addColorStop(0.6, '#111c33');
      grad.addColorStop(1, '#0f172a');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1280, 720);

      // Subtle top accent bar
      ctx.fillStyle = clip.accentHex;
      ctx.fillRect(0, 0, 1280, 6);

      // Header row
      ctx.fillStyle = '#94a3b8';
      ctx.font = `600 18px ${fontFamily}`;
      ctx.fillText(
        `${brandName} · ${lang === 'th' ? 'วิดีโอแนะนำโมดูล' : 'Module Overview'} · ${String(sceneIndex + 1).padStart(2, '0')} / ${String(clip.scenes.length).padStart(2, '0')}`,
        64,
        58
      );

      ctx.fillStyle = '#f8fafc';
      ctx.font = `800 34px ${fontFamily}`;
      ctx.fillText(clipTitle, 64, 106);

      // Outcome highlight right side
      ctx.fillStyle = clip.accentHex;
      ctx.font = `700 18px ${fontFamily}`;
      const outcomeW = ctx.measureText(outcomeText).width;
      ctx.fillText(outcomeText, Math.max(64, 1216 - outcomeW), 58);

      // Left Card: Scene Narrative & Metric (compacted cleanly when cartoon host sits below)
      const leftCardHeight = includeCartoonHost ? 228 : 390;
      drawRoundedRect(ctx, 64, 146, 440, leftCardHeight, 24);
      ctx.fillStyle = '#16223b';
      ctx.fill();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#93c5fd';
      ctx.font = `700 16px ${fontFamily}`;
      ctx.fillText(
        lang === 'th' ? `ฉากที่ ${sceneIndex + 1}: ${localized.metricLabel}` : `Scene ${sceneIndex + 1}: ${localized.metricLabel}`,
        94,
        includeCartoonHost ? 186 : 196
      );

      ctx.fillStyle = '#ffffff';
      ctx.font = includeCartoonHost ? `800 46px ${fontFamily}` : `800 54px ${fontFamily}`;
      ctx.fillText(scene.metricValue, 94, includeCartoonHost ? 246 : 266);

      ctx.fillStyle = '#e2e8f0';
      ctx.font = `700 22px ${fontFamily}`;
      const titleLines = wrapCanvasText(ctx, localized.title, 380).slice(0, 2);
      titleLines.forEach((line, idx) => {
        ctx.fillText(line, 94, (includeCartoonHost ? 294 : 324) + idx * 30);
      });

      if (includeCartoonHost) {
        drawCartoonPresenterCanvas({
          ctx,
          x: 64,
          y: 386,
          scale: 0.96,
          organizationType,
          moduleId: clip.id,
          sceneIndex,
          sceneCount: clip.scenes.length,
          elapsedSec: clampedElapsed / 1000,
          lang,
          accentHex: clip.accentHex,
        });
      } else {
        ctx.fillStyle = '#94a3b8';
        ctx.font = `400 17px ${fontFamily}`;
        const captionLines = wrapCanvasText(ctx, localized.caption, 380).slice(0, 4);
        captionLines.forEach((line, idx) => {
          ctx.fillText(line, 94, 404 + idx * 26);
        });
      }

      // Right Card: Animated Live UI Mockup Rows
      const slideOffset = (1 - easeOut) * 24;
      drawRoundedRect(ctx, 534, 146 + slideOffset * 0.4, 682, 390, 24);
      ctx.fillStyle = '#0f172a';
      ctx.fill();
      ctx.strokeStyle = clip.accentHex;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Mockup top bar
      ctx.fillStyle = '#1e293b';
      drawRoundedRect(ctx, 535, 147 + slideOffset * 0.4, 680, 56, 22);
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.font = `700 18px ${fontFamily}`;
      ctx.fillText(localized.title, 564, 182 + slideOffset * 0.4);

      localized.rows.forEach((row, rIdx) => {
        const rowDelay = Math.max(0, Math.min(1, (sceneProgress - rIdx * 0.14) * 3.2));
        const rowY = 226 + rIdx * 96 + (1 - rowDelay) * 14;
        ctx.save();
        ctx.globalAlpha = 0.2 + 0.8 * rowDelay;

        drawRoundedRect(ctx, 564, rowY, 622, 76, 16);
        ctx.fillStyle = '#16223b';
        ctx.fill();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.18)';
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.fillStyle = '#f1f5f9';
        ctx.font = `700 19px ${fontFamily}`;
        ctx.fillText(row.label, 588, rowY + 34);

        ctx.fillStyle = row.status === 'success' ? '#34d399' : row.status === 'warning' ? '#fbbf24' : '#38bdf8';
        ctx.font = `700 17px ${fontFamily}`;
        ctx.fillText(row.value, 588, rowY + 60);
        ctx.restore();
      });

      // Bottom Caption + Timeline Scrubber
      drawRoundedRect(ctx, 64, 564, 1152, 88, 18);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = '#f8fafc';
      ctx.font = `600 18px ${fontFamily}`;
      ctx.fillText(localized.caption, 88, 608);

      // Timeline track
      const overallRatio = clampedElapsed / totalMs;
      drawRoundedRect(ctx, 64, 672, 1152, 10, 5);
      ctx.fillStyle = 'rgba(148, 163, 184, 0.25)';
      ctx.fill();
      drawRoundedRect(ctx, 64, 672, Math.max(16, 1152 * overallRatio), 10, 5);
      ctx.fillStyle = clip.accentHex;
      ctx.fill();

      onProgress?.(Math.min(99, Math.round(overallRatio * 100)));

      if (elapsed >= totalMs) {
        cleanup();
        resolve();
        return;
      }
      rafId = requestAnimationFrame(drawFrame);
    };

    rafId = requestAnimationFrame(drawFrame);
  });

    if (recorder.state !== 'inactive') {
      recorder.stop();
    }
    const blob = await stoppedPromise;
    onProgress?.(100);

    return {
      blob,
      filename: `${brandName.toLowerCase()}-${organizationType}-${clip.id}-overview.webm`,
    };
  } finally {
    videoStream.getTracks().forEach((track) => track.stop());
    soundtrack.cleanup();
  }
}
