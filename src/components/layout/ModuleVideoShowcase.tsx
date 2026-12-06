import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Film,
  Info,
  Maximize2,
  Pause,
  Play,
  RotateCcw,
  Smile,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { AppLanguage, OrganizationType } from '../../types';
import {
  getClipTotalDurationSec,
  getLocalizedSceneText,
  getModuleVideoCatalog,
  type ModuleShowcaseCategory,
  type ModuleVideoClip,
} from '../../data/moduleVideoCatalog';
import {
  exportModuleClipToWebm,
  isBrowserVideoExportSupported,
} from '../../lib/moduleVideoExporter';
import {
  playSceneTransitionChime,
  speakCartoonLine,
  stopCartoonSpeech,
} from '../../lib/cartoonAudioEngine';
import { getCartoonSpeechText } from '../../lib/cartoonPresenterData';
import { ORGANIZATION_TYPE_META } from '../../lib/orgTerminology';
import { FutureIconBadge, FutureNavIcon } from '../common/FutureIcon';
import { BaseModal } from '../common/BaseModal';
import { CartoonPresenter } from './CartoonPresenter';

interface ModuleVideoShowcaseProps {
  organizationType: OrganizationType;
  brandName: string;
  lang: AppLanguage;
  selectedModuleId?: ModuleShowcaseCategory | null;
  onSelectModuleId?: (id: ModuleShowcaseCategory) => void;
  embedded?: boolean;
}

function formatClockSeconds(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const ModuleVideoShowcase: React.FC<ModuleVideoShowcaseProps> = ({
  organizationType,
  brandName,
  lang,
  selectedModuleId,
  onSelectModuleId,
  embedded = false,
}) => {
  const catalog = useMemo(
    () => getModuleVideoCatalog(organizationType),
    [organizationType]
  );

  const [internalModuleId, setInternalModuleId] = useState<ModuleShowcaseCategory>(
    () => catalog[0]?.id ?? 'attendance'
  );
  const activeModuleId = selectedModuleId ?? internalModuleId;

  const activeIndex = useMemo(() => {
    const idx = catalog.findIndex((item) => item.id === activeModuleId);
    return idx >= 0 ? idx : 0;
  }, [catalog, activeModuleId]);

  const activeClip: ModuleVideoClip = catalog[activeIndex] ?? catalog[0];

  const prefersReducedMotion = useMemo(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return false;
    }
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);

  const [sceneIndex, setSceneIndex] = useState(0);
  const [sceneElapsedMs, setSceneElapsedMs] = useState(0);
  const [isPlaying, setIsPlaying] = useState(() => Boolean(embedded && !prefersReducedMotion));
  const [playbackRate, setPlaybackRate] = useState<1 | 1.5>(1);
  const [includeCartoonHost, setIncludeCartoonHost] = useState(true);
  const [isSoundEnabled, setIsSoundEnabled] = useState(false);
  const [isFullscreenModalOpen, setIsFullscreenModalOpen] = useState(false);

  // WebM video export state
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [exportMessage, setExportMessage] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const exportAbortRef = useRef<AbortController | null>(null);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const hasAutoStartedRef = useRef(false);

  const canExportWebm = useMemo(() => isBrowserVideoExportSupported(), []);

  // Reset scene progress cleanly when switching organization context or clip
  useEffect(() => {
    setSceneIndex(0);
    setSceneElapsedMs(0);
    setExportError(null);
    setExportMessage(null);
    if (embedded && !prefersReducedMotion) {
      setIsPlaying(true);
    }
  }, [organizationType, activeModuleId, embedded, prefersReducedMotion]);

  // Auto-start playback once scrolled into view unless reduced motion is set
  useEffect(() => {
    if (embedded || prefersReducedMotion) return;
    if (typeof IntersectionObserver === 'undefined') return;
    const node = containerRef.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        if (entry.isIntersecting && !hasAutoStartedRef.current) {
          hasAutoStartedRef.current = true;
          setIsPlaying(true);
        } else if (!entry.isIntersecting && isPlaying && !isFullscreenModalOpen) {
          setIsPlaying(false);
        }
      },
      { threshold: 0.35 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [embedded, prefersReducedMotion, isPlaying, isFullscreenModalOpen]);

  const currentScene = activeClip.scenes[sceneIndex] ?? activeClip.scenes[0];
  const currentSceneDurationMs = currentScene.durationSec * 1000;

  // Smooth RAF timeline loop when playing
  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const deltaMs = (now - lastTs) * playbackRate;
      lastTs = now;

      setSceneElapsedMs((prevElapsed) => {
        const nextElapsed = prevElapsed + deltaMs;
        if (nextElapsed < currentSceneDurationMs) {
          return nextElapsed;
        }
        // Advance to next scene or next module clip
        if (sceneIndex < activeClip.scenes.length - 1) {
          setSceneIndex((s) => Math.min(activeClip.scenes.length - 1, s + 1));
        } else {
          const nextModule = catalog[(activeIndex + 1) % catalog.length];
          if (nextModule) {
            setInternalModuleId(nextModule.id);
            onSelectModuleId?.(nextModule.id);
          }
          setSceneIndex(0);
        }
        return 0;
      });

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [
    isPlaying,
    playbackRate,
    currentSceneDurationMs,
    sceneIndex,
    activeClip.scenes.length,
    catalog,
    activeIndex,
    onSelectModuleId,
  ]);

  // Speak cartoon line & play chime when sound is enabled during playback
  useEffect(() => {
    if (!isSoundEnabled || !isPlaying) {
      stopCartoonSpeech();
      return;
    }
    const isFinalScene = sceneIndex >= activeClip.scenes.length - 1;
    playSceneTransitionChime(sceneIndex, isFinalScene);
    const line = getCartoonSpeechText(organizationType, activeClip.id, sceneIndex, lang);
    speakCartoonLine(line, lang);
  }, [isSoundEnabled, isPlaying, sceneIndex, organizationType, activeClip.id, activeClip.scenes.length, lang]);

  // Cleanup any in-flight video export or speech on unmount
  useEffect(() => {
    return () => {
      exportAbortRef.current?.abort();
      stopCartoonSpeech();
    };
  }, []);

  const handleSelectModule = (id: ModuleShowcaseCategory) => {
    setInternalModuleId(id);
    onSelectModuleId?.(id);
    setSceneIndex(0);
    setSceneElapsedMs(0);
    if (!prefersReducedMotion) {
      setIsPlaying(true);
    }
  };

  const handleSelectScene = (idx: number) => {
    const safeIdx = Math.max(0, Math.min(activeClip.scenes.length - 1, idx));
    setSceneIndex(safeIdx);
    setSceneElapsedMs(0);
  };

  const handleStepScene = (delta: -1 | 1) => {
    const next = sceneIndex + delta;
    if (next >= 0 && next < activeClip.scenes.length) {
      handleSelectScene(next);
      return;
    }
    if (next < 0) {
      const prevModule = catalog[(activeIndex - 1 + catalog.length) % catalog.length];
      if (prevModule) {
        setInternalModuleId(prevModule.id);
        onSelectModuleId?.(prevModule.id);
        setSceneIndex(prevModule.scenes.length - 1);
        setSceneElapsedMs(0);
      }
    } else {
      const nextModule = catalog[(activeIndex + 1) % catalog.length];
      if (nextModule) {
        setInternalModuleId(nextModule.id);
        onSelectModuleId?.(nextModule.id);
        setSceneIndex(0);
        setSceneElapsedMs(0);
      }
    }
  };

  const handleExportVideo = async () => {
    if (isExporting) return;
    setExportError(null);
    setExportMessage(null);
    setExportProgress(0);
    setIsExporting(true);

    const controller = new AbortController();
    exportAbortRef.current = controller;

    try {
      const { blob, filename } = await exportModuleClipToWebm({
        clip: activeClip,
        organizationType,
        brandName,
        lang,
        includeCartoonHost,
        includeAudioTrack: !prefersReducedMotion,
        onProgress: setExportProgress,
        signal: controller.signal,
      });

      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = objectUrl;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);

      setExportMessage(
        lang === 'th'
          ? `ดาวน์โหลดคลิปตัวอย่าง "${filename}" เรียบร้อยแล้ว`
          : `Downloaded video clip "${filename}"`
      );
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setExportMessage(lang === 'th' ? 'ยกเลิกการสร้างไฟล์วิดีโอแล้ว' : 'Video export cancelled.');
      } else {
        setExportError(err instanceof Error ? err.message : String(err));
      }
    } finally {
      exportAbortRef.current = null;
      setIsExporting(false);
    }
  };

  const totalClipSec = getClipTotalDurationSec(activeClip);
  const completedPriorSec = activeClip.scenes
    .slice(0, sceneIndex)
    .reduce((sum, s) => sum + s.durationSec, 0);
  const currentElapsedSec = completedPriorSec + sceneElapsedMs / 1000;
  const overallProgressPct = Math.min(100, (currentElapsedSec / Math.max(1, totalClipSec)) * 100);
  const sceneRatio = Math.min(1, sceneElapsedMs / Math.max(1, currentSceneDurationMs));
  const localizedScene = getLocalizedSceneText(currentScene, lang);
  const orgMeta = ORGANIZATION_TYPE_META[organizationType];

  const renderCinemaScreen = (expanded: boolean) => {
    const compactInline = embedded && !expanded;
    return (
      <div
        className={`relative w-full overflow-hidden bg-[#0b1222] text-slate-100 select-none ${
          expanded ? 'rounded-2xl border border-slate-700/80' : ''
        }`}
      >
        {/* Top hairline progress track aligned to active module accent */}
        <div className="h-1 w-full bg-slate-800">
          <div
            className="h-full transition-[width] duration-75 ease-linear"
            style={{
              width: `${overallProgressPct}%`,
              backgroundColor: activeClip.accentHex,
            }}
          />
        </div>

        <div className={compactInline ? 'p-3 sm:p-3.5 space-y-2' : 'p-4 sm:p-6 lg:p-7 space-y-5'}>
          {/* Top Metadata Bar inside Video Frame (Zero-Pill Typography) */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-300">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="font-bold text-white truncate">
                {brandName}
              </span>
              <span aria-hidden="true" className="text-slate-500">·</span>
              <span className="truncate text-slate-300">
                {lang === 'th' ? activeClip.titleTh : activeClip.titleEn}
              </span>
            </div>
            <div className="flex items-center gap-1.5 font-mono text-[10.5px] tabular-nums text-slate-300 shrink-0">
              <span>
                {lang === 'th' ? `ฉาก ${sceneIndex + 1}/${activeClip.scenes.length}` : `Scene ${sceneIndex + 1}/${activeClip.scenes.length}`}
              </span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span>{formatClockSeconds(currentElapsedSec)} / {formatClockSeconds(totalClipSec)}</span>
            </div>
          </div>

          {compactInline ? (
            <div className="space-y-2">
              {/* Compact Inline Header + Live KPI */}
              <div className="rounded-xl border border-slate-700/70 bg-[#121e36] px-3 py-2 flex items-center justify-between gap-2.5">
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-1.5 text-[10.5px] font-semibold">
                    <span className="text-sky-300 truncate">{localizedScene.metricLabel}</span>
                    <span aria-hidden="true" className="text-slate-600">·</span>
                    <span className="text-emerald-300 truncate">
                      {lang === 'th' ? activeClip.outcomeStatTh : activeClip.outcomeStatEn}
                    </span>
                  </div>
                  <h3 className="text-xs sm:text-[13px] font-bold text-white leading-snug truncate">
                    {localizedScene.title}
                  </h3>
                </div>
                <div className="shrink-0 text-right border-l border-slate-700/60 pl-3">
                  <div className="text-lg sm:text-xl font-extrabold leading-none tracking-tight text-white tabular-nums">
                    {currentScene.metricValue}
                  </div>
                  <div className="text-[10px] font-mono text-emerald-300 mt-0.5 tabular-nums">
                    {currentScene.progressPct}% {lang === 'th' ? 'ขั้นตอน' : 'Step'}
                  </div>
                </div>
              </div>

              {includeCartoonHost && (
                <CartoonPresenter
                  compact
                  organizationType={organizationType}
                  moduleId={activeClip.id}
                  sceneIndex={sceneIndex}
                  sceneCount={activeClip.scenes.length}
                  elapsedSec={currentElapsedSec}
                  isPlaying={isPlaying}
                  prefersReducedMotion={prefersReducedMotion}
                  accentHex={activeClip.accentHex}
                  lang={lang}
                />
              )}

              {/* Animated Simulated Workflow Rows */}
              <div className="rounded-xl border border-slate-700/80 bg-[#0d172a] p-2 space-y-1.5">
                {localizedScene.rows.slice(0, 3).map((row, rIdx) => {
                  const revealThreshold = rIdx * 0.12;
                  const isVisible = prefersReducedMotion || !isPlaying || sceneRatio >= revealThreshold;
                  const statusColor =
                    row.status === 'success'
                      ? 'text-emerald-300'
                      : row.status === 'warning'
                        ? 'text-amber-300'
                        : 'text-sky-300';

                  return (
                    <div
                      key={`${currentScene.id}-${row.label}`}
                      style={{
                        opacity: isVisible ? 1 : 0.32,
                        transform: isVisible ? 'translateY(0px)' : 'translateY(4px)',
                        transition: 'opacity 220ms cubic-bezier(0.16, 1, 0.3, 1), transform 220ms cubic-bezier(0.16, 1, 0.3, 1)',
                      }}
                      className="rounded-lg border border-slate-700/70 bg-[#152440] px-2.5 py-1 flex items-center justify-between gap-2 min-w-0"
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        {row.status === 'success' ? (
                          <CheckCircle2 className="h-3 w-3 text-emerald-400 shrink-0" />
                        ) : row.status === 'warning' ? (
                          <AlertCircle className="h-3 w-3 text-amber-400 shrink-0" />
                        ) : (
                          <Info className="h-3 w-3 text-sky-400 shrink-0" />
                        )}
                        <span className="text-[11px] font-semibold text-slate-100 truncate">
                          {row.label}
                        </span>
                      </div>
                      <span className={`text-[11px] font-bold tabular-nums whitespace-nowrap shrink-0 ${statusColor}`}>
                        {row.value}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Scene Progress Chapters */}
              <div className="grid grid-cols-4 gap-1.5 pt-0.5">
                {activeClip.scenes.map((scene, sIdx) => {
                  const isPast = sIdx < sceneIndex;
                  const isCurrent = sIdx === sceneIndex;
                  const fillWidth = isPast ? '100%' : isCurrent ? `${Math.round(sceneRatio * 100)}%` : '0%';
                  return (
                    <button
                      key={scene.id}
                      type="button"
                      onClick={() => handleSelectScene(sIdx)}
                      aria-label={`${lang === 'th' ? 'ไปยังฉากที่' : 'Go to scene'} ${sIdx + 1}`}
                      className="group text-left space-y-1 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded"
                    >
                      <div className="h-1 w-full rounded-full bg-slate-700/80 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-[width] duration-75"
                          style={{
                            width: fillWidth,
                            backgroundColor: isCurrent || isPast ? activeClip.accentHex : 'transparent',
                          }}
                        />
                      </div>
                      <span
                        className={`block truncate text-[9.5px] font-medium ${
                          isCurrent ? 'text-white font-semibold' : 'text-slate-400 group-hover:text-slate-200'
                        }`}
                      >
                        {String(sIdx + 1).padStart(2, '0')}. {lang === 'th' ? scene.titleTh : scene.titleEn}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            /* Main Full 16:9 Stage Content Grid */
            <div className="grid grid-cols-1 lg:grid-cols-[0.92fr_1.08fr] gap-5 items-stretch">
              {/* Left Narrative & Live KPI Highlight */}
              <div className="rounded-2xl border border-slate-700/70 bg-[#121e36] p-4 sm:p-5 flex flex-col justify-between gap-4">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-sky-300">
                      {localizedScene.metricLabel}
                    </span>
                    <span className="text-[11px] font-semibold text-emerald-300">
                      {lang === 'th' ? activeClip.outcomeStatTh : activeClip.outcomeStatEn}
                    </span>
                  </div>

                  <div className="text-[clamp(1.75rem,3vw,2.6rem)] font-extrabold leading-none tracking-tight text-white tabular-nums">
                    {currentScene.metricValue}
                  </div>

                  <h3 className="text-base sm:text-lg font-bold text-white leading-snug">
                    {localizedScene.title}
                  </h3>

                  <p className="text-[13px] leading-relaxed text-slate-300">
                    {localizedScene.caption}
                  </p>
                </div>

                {includeCartoonHost && (
                  <CartoonPresenter
                    organizationType={organizationType}
                    moduleId={activeClip.id}
                    sceneIndex={sceneIndex}
                    sceneCount={activeClip.scenes.length}
                    elapsedSec={currentElapsedSec}
                    isPlaying={isPlaying}
                    prefersReducedMotion={prefersReducedMotion}
                    accentHex={activeClip.accentHex}
                    lang={lang}
                  />
                )}

            {/* Scene Progress Chapters inside Screen */}
            <div className="space-y-1.5 pt-2 border-t border-slate-700/60">
              <div className="grid grid-cols-4 gap-1.5">
                {activeClip.scenes.map((scene, sIdx) => {
                  const isPast = sIdx < sceneIndex;
                  const isCurrent = sIdx === sceneIndex;
                  const fillWidth = isPast ? '100%' : isCurrent ? `${Math.round(sceneRatio * 100)}%` : '0%';
                  return (
                    <button
                      key={scene.id}
                      type="button"
                      onClick={() => handleSelectScene(sIdx)}
                      aria-label={`${lang === 'th' ? 'ไปยังฉากที่' : 'Go to scene'} ${sIdx + 1}`}
                      className="group text-left space-y-1 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded"
                    >
                      <div className="h-1.5 w-full rounded-full bg-slate-700/80 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-[width] duration-75"
                          style={{
                            width: fillWidth,
                            backgroundColor: isCurrent || isPast ? activeClip.accentHex : 'transparent',
                          }}
                        />
                      </div>
                      <span
                        className={`block truncate text-[10px] font-medium ${
                          isCurrent ? 'text-white font-semibold' : 'text-slate-400 group-hover:text-slate-200'
                        }`}
                      >
                        {String(sIdx + 1).padStart(2, '0')}. {lang === 'th' ? scene.titleTh : scene.titleEn}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Live Simulated SaaS Screen Frame */}
          <div className="rounded-2xl border border-slate-700/80 bg-[#0d172a] overflow-hidden flex flex-col justify-between shadow-lg">
            {/* Simulated Module App Header */}
            <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-slate-800 bg-[#14223d]">
              <div className="flex items-center gap-2.5 min-w-0">
                <FutureIconBadge tone={activeClip.tone} size="sm" variant="solid">
                  <FutureNavIcon tab={activeClip.tab} size={15} active />
                </FutureIconBadge>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white truncate">
                    {localizedScene.title}
                  </p>
                  <p className="text-[11px] text-slate-300 truncate">
                    {lang === 'th' ? orgMeta.labelTh : orgMeta.labelEn}
                  </p>
                </div>
              </div>
              <span className="font-mono text-[11px] font-bold tabular-nums text-emerald-300 whitespace-nowrap shrink-0">
                {currentScene.progressPct}% {lang === 'th' ? 'ขั้นตอน' : 'Step'}
              </span>
            </div>

            {/* Animated Simulated Workflow Rows */}
            <div className="p-3.5 sm:p-4 space-y-2.5 flex-1 flex flex-col justify-center">
              {localizedScene.rows.map((row, rIdx) => {
                const revealThreshold = rIdx * 0.12;
                const isVisible = prefersReducedMotion || !isPlaying || sceneRatio >= revealThreshold;
                const statusColor =
                  row.status === 'success'
                    ? 'text-emerald-300'
                    : row.status === 'warning'
                      ? 'text-amber-300'
                      : 'text-sky-300';

                return (
                  <div
                    key={`${currentScene.id}-${row.label}`}
                    style={{
                      opacity: isVisible ? 1 : 0.32,
                      transform: isVisible ? 'translateY(0px)' : 'translateY(6px)',
                      transition: 'opacity 220ms cubic-bezier(0.16, 1, 0.3, 1), transform 220ms cubic-bezier(0.16, 1, 0.3, 1)',
                    }}
                    className="rounded-xl border border-slate-700/70 bg-[#152440] px-3.5 py-2.5 flex items-center justify-between gap-3 min-w-0"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {row.status === 'success' ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                      ) : row.status === 'warning' ? (
                        <AlertCircle className="h-4 w-4 text-amber-400 shrink-0" />
                      ) : (
                        <Info className="h-4 w-4 text-sky-400 shrink-0" />
                      )}
                      <span className="text-xs sm:text-[13px] font-semibold text-slate-100 truncate">
                        {row.label}
                      </span>
                    </div>
                    <span className={`text-xs font-bold tabular-nums whitespace-nowrap shrink-0 ${statusColor}`}>
                      {row.value}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Bottom Measured Lower-Third Caption Bar */}
            <div className="px-4 py-2.5 border-t border-slate-800 bg-[#0b1324] flex items-center justify-between gap-3">
              <p className="text-[11.5px] font-medium text-slate-200 truncate">
                {localizedScene.caption}
              </p>
              <button
                type="button"
                onClick={() => setIsPlaying((prev) => !prev)}
                className="inline-flex items-center gap-1.5 text-[11px] font-bold text-white hover:text-sky-300 transition whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                <span>{isPlaying ? (lang === 'th' ? 'หยุด' : 'Pause') : (lang === 'th' ? 'เล่น' : 'Play')}</span>
              </button>
              </div>
            </div>
          </div>
          )}
        </div>
      </div>
    );
  };

  const renderTransportBar = (expanded: boolean) => {
    const compactBar = embedded && !expanded;
    return (
      <div
        className={`flex flex-wrap items-center justify-between gap-2 border-t border-[var(--color-border)] bg-[var(--color-card-subtle)]/75 ${
          compactBar ? 'px-3 py-2' : 'px-4 py-3 gap-3'
        }`}
      >
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => setIsPlaying((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] font-bold text-white shadow-2xs transition cursor-pointer whitespace-nowrap shrink-0 ${
              compactBar ? 'px-2.5 py-1.5 text-[11px] min-h-8' : 'px-3.5 py-2 text-xs min-h-9'
            }`}
          >
            {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            <span>
              {isPlaying
                ? lang === 'th'
                  ? compactBar ? 'หยุด' : 'หยุดชั่วคราว'
                  : compactBar ? 'Pause' : 'Pause Reel'
                : lang === 'th'
                  ? compactBar ? 'เล่น' : 'เล่นคลิปตัวอย่าง'
                  : compactBar ? 'Play' : 'Play Overview'}
            </span>
          </button>

          <div className="inline-flex items-center rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] overflow-hidden divide-x divide-[var(--color-border)]">
            <button
              type="button"
              onClick={() => handleStepScene(-1)}
              className={`inline-flex items-center justify-center text-[var(--color-text-body)] hover:bg-[var(--color-card-subtle)] hover:text-[var(--color-text-title)] transition cursor-pointer ${
                compactBar ? 'px-2 min-h-8' : 'px-2.5 min-h-9'
              }`}
              title={lang === 'th' ? 'ฉากก่อนหน้า' : 'Previous scene'}
              aria-label={lang === 'th' ? 'ฉากก่อนหน้า' : 'Previous scene'}
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setSceneIndex(0);
                setSceneElapsedMs(0);
                setIsPlaying(true);
              }}
              className={`inline-flex items-center justify-center text-[var(--color-text-body)] hover:bg-[var(--color-card-subtle)] hover:text-[var(--color-text-title)] transition cursor-pointer ${
                compactBar ? 'px-2 min-h-8' : 'px-2.5 min-h-9'
              }`}
              title={lang === 'th' ? 'เริ่มคลิปใหม่' : 'Restart clip'}
              aria-label={lang === 'th' ? 'เริ่มคลิปใหม่' : 'Restart clip'}
            >
              <RotateCcw className="h-3 w-3" />
            </button>
            <button
              type="button"
              onClick={() => handleStepScene(1)}
              className={`inline-flex items-center justify-center text-[var(--color-text-body)] hover:bg-[var(--color-card-subtle)] hover:text-[var(--color-text-title)] transition cursor-pointer ${
                compactBar ? 'px-2 min-h-8' : 'px-2.5 min-h-9'
              }`}
              title={lang === 'th' ? 'ฉากถัดไป' : 'Next scene'}
              aria-label={lang === 'th' ? 'ฉากถัดไป' : 'Next scene'}
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setPlaybackRate((prev) => (prev === 1 ? 1.5 : 1))}
            className={`inline-flex items-center justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] font-mono font-bold tabular-nums text-[var(--color-text-title)] hover:bg-[var(--color-card-subtle)] transition cursor-pointer whitespace-nowrap shrink-0 ${
              compactBar ? 'px-2 min-h-8 text-[11px]' : 'px-2.5 min-h-9 text-xs'
            }`}
            title={lang === 'th' ? 'สลับความเร็วในการเล่น' : 'Toggle playback speed'}
          >
            {playbackRate}x
          </button>

          <button
            type="button"
            onClick={() => setIncludeCartoonHost((prev) => !prev)}
            aria-pressed={includeCartoonHost}
            className={`inline-flex items-center gap-1 rounded-xl border font-bold transition cursor-pointer whitespace-nowrap shrink-0 ${
              compactBar ? 'px-2 min-h-8 text-[11px]' : 'px-3 min-h-9 text-xs gap-1.5'
            } ${
              includeCartoonHost
                ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/12 text-[var(--color-primary-text)]'
                : 'border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-text-muted)] hover:text-[var(--color-text-title)]'
            }`}
            title={lang === 'th' ? 'เปิดหรือปิดตัวการ์ตูนผู้นำเสนอในวิดีโอและไฟล์ .webm' : 'Toggle animated cartoon presenter in player and .webm export'}
          >
            <Smile className="h-3.5 w-3.5 shrink-0" />
            <span>
              {lang === 'th'
                ? includeCartoonHost
                  ? compactBar ? 'การ์ตูนนำเสนอ' : 'การ์ตูนนำเสนอ: เปิด'
                  : compactBar ? 'ปิดการ์ตูน' : 'การ์ตูนนำเสนอ: ปิด'
                : includeCartoonHost
                  ? compactBar ? 'Cartoon Host' : 'Cartoon Host: On'
                  : compactBar ? 'Host Off' : 'Cartoon Host: Off'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setIsSoundEnabled((prev) => {
                const next = !prev;
                if (!next) {
                  stopCartoonSpeech();
                } else if (!isPlaying) {
                  setIsPlaying(true);
                }
                return next;
              });
            }}
            aria-pressed={isSoundEnabled}
            className={`inline-flex items-center gap-1 rounded-xl border font-bold transition cursor-pointer whitespace-nowrap shrink-0 ${
              compactBar ? 'px-2 min-h-8 text-[11px]' : 'px-3 min-h-9 text-xs gap-1.5'
            } ${
              isSoundEnabled
                ? 'border-emerald-500/60 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                : 'border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-text-muted)] hover:text-[var(--color-text-title)]'
            }`}
            title={lang === 'th' ? 'เปิดหรือปิดเสียงพากย์ตัวการ์ตูนและเสียงประกอบฉาก' : 'Toggle cartoon voiceover and scene chimes'}
          >
            {isSoundEnabled ? <Volume2 className="h-3.5 w-3.5 shrink-0" /> : <VolumeX className="h-3.5 w-3.5 shrink-0" />}
            <span>
              {lang === 'th'
                ? isSoundEnabled
                  ? 'เสียงพากย์: เปิด'
                  : compactBar ? 'เสียงพากย์' : 'เสียงพากย์: ปิด'
                : isSoundEnabled
                  ? 'Voice: On'
                  : compactBar ? 'Voice' : 'Voice: Off'}
            </span>
          </button>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {canExportWebm && (
            isExporting ? (
              <button
                type="button"
                onClick={() => exportAbortRef.current?.abort()}
                className={`inline-flex items-center gap-1 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/60 font-bold text-amber-900 dark:text-amber-200 transition cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                  compactBar ? 'px-2 min-h-8 text-[11px]' : 'px-3 min-h-9 text-xs gap-1.5'
                }`}
              >
                <X className="h-3.5 w-3.5" />
                <span>
                  {lang === 'th'
                    ? compactBar ? `${exportProgress}% · ยกเลิก` : `กำลังสร้างไฟล์ .webm (${exportProgress}%) · ยกเลิก`
                    : compactBar ? `${exportProgress}% · Cancel` : `Rendering .webm (${exportProgress}%) · Cancel`}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void handleExportVideo()}
                className={`inline-flex items-center gap-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] hover:bg-[var(--color-card-subtle)] font-bold text-[var(--color-text-title)] transition cursor-pointer whitespace-nowrap shrink-0 ${
                  compactBar ? 'px-2.5 min-h-8 text-[11px]' : 'px-3 min-h-9 text-xs gap-1.5'
                }`}
                title={
                  lang === 'th'
                    ? 'บันทึกวิดีโอภาพรวมโมดูลนี้เป็นไฟล์ .webm สำหรับนำเสนอผู้บริหาร'
                    : 'Download this module overview as a .webm video clip'
                }
              >
                <Download className="h-3.5 w-3.5 text-[var(--color-primary-text)]" />
                <span>{lang === 'th' ? (compactBar ? 'โหลด .webm' : 'ดาวน์โหลดคลิป (.webm)') : (compactBar ? '.webm' : 'Download Clip (.webm)')}</span>
              </button>
            )
          )}

          {!expanded && (
            <button
              type="button"
              onClick={() => setIsFullscreenModalOpen(true)}
              className={`inline-flex items-center gap-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] hover:bg-[var(--color-card-subtle)] font-semibold text-[var(--color-text-body)] hover:text-[var(--color-text-title)] transition cursor-pointer whitespace-nowrap shrink-0 ${
                compactBar ? 'px-2.5 min-h-8 text-[11px]' : 'px-3 min-h-9 text-xs gap-1.5'
              }`}
              title={lang === 'th' ? 'ขยายเต็มจอ' : 'Expand'}
            >
              <Maximize2 className="h-3.5 w-3.5" />
              <span>{lang === 'th' ? (compactBar ? 'เต็มจอ' : 'ขยายเต็มจอ') : 'Expand'}</span>
            </button>
          )}
        </div>
      </div>
    );
  };

  const modalElement = (
    <BaseModal
      isOpen={isFullscreenModalOpen}
      onClose={() => setIsFullscreenModalOpen(false)}
      title={lang === 'th' ? activeClip.titleTh : activeClip.titleEn}
      subtitle={lang === 'th' ? activeClip.taglineTh : activeClip.taglineEn}
      icon={<Film className="h-4 w-4 text-[var(--color-primary-text)]" />}
      maxWidthClass="max-w-5xl"
      heightClass="max-h-[92vh]"
      zIndexClass="z-[75]"
      surfaceClassName="rounded-3xl overflow-hidden"
      bodyClassName="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 space-y-4"
    >
      <div className="flex flex-wrap gap-2">
        {catalog.map((clip, idx) => (
          <button
            key={`modal-tab-${clip.id}`}
            type="button"
            onClick={() => handleSelectModule(clip.id)}
            className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition cursor-pointer whitespace-nowrap shrink-0 ${
              clip.id === activeClip.id
                ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-white'
                : 'border-[var(--color-border)] bg-[var(--color-card-subtle)] text-[var(--color-text-body)] hover:text-[var(--color-text-title)]'
            }`}
          >
            {String(idx + 1).padStart(2, '0')}. {lang === 'th' ? clip.titleTh : clip.titleEn}
          </button>
        ))}
      </div>

      {renderCinemaScreen(true)}
      <div className="rounded-2xl overflow-hidden border border-[var(--color-border)]">
        {renderTransportBar(true)}
      </div>
    </BaseModal>
  );

  const feedbackBanners = (
    <>
      {exportMessage && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 px-4 py-2.5 text-xs font-semibold text-emerald-900 dark:text-emerald-200 flex items-center gap-2"
        >
          <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span>{exportMessage}</span>
        </div>
      )}

      {exportError && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/50 px-4 py-2.5 text-xs font-semibold text-rose-900 dark:text-rose-200 flex items-center gap-2"
        >
          <AlertCircle className="h-4 w-4 text-rose-600 dark:text-rose-400 shrink-0" />
          <span>{exportError}</span>
        </div>
      )}
    </>
  );

  if (embedded) {
    return (
      <div ref={containerRef} className="space-y-3">
        <div className="overflow-hidden rounded-[1.35rem] border border-[var(--color-border)] bg-[var(--color-card)] shadow-[0_20px_54px_-32px_rgba(15,23,42,0.28)]">
          {renderCinemaScreen(false)}
          {renderTransportBar(false)}
        </div>
        {feedbackBanners}
        {modalElement}
      </div>
    );
  }

  return (
    <section
      id="module-video-showcase"
      aria-labelledby="module-video-heading"
      className="mt-10 lg:mt-14 pt-8 border-t border-[var(--color-border)]/80 space-y-5"
    >
      <div ref={containerRef} className="space-y-5">
        {/* Editorial Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
          <div className="space-y-1.5">
            <p className="text-xs font-bold tracking-wide text-[var(--color-primary-text)] flex items-center gap-2">
              <Film className="h-3.5 w-3.5 shrink-0" />
              <span>
                {lang === 'th'
                  ? `คลิปตัวอย่างความสามารถรายโมดูล · ${orgMeta.labelTh}`
                  : `Module Walkthrough Video Reels · ${orgMeta.labelEn}`}
              </span>
            </p>
            <h2
              id="module-video-heading"
              className="text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--color-text-title)] text-balance"
            >
              {lang === 'th'
                ? 'เห็นภาพการทำงานจริงของทุกโมดูล ก่อนเริ่มใช้งานจริง'
                : 'See every core module in motion before you sign in'}
            </h2>
          </div>

          <p className="text-xs sm:text-[13px] text-[var(--color-text-muted)] tabular-nums">
            {lang === 'th'
              ? `${catalog.length} คลิปภาพรวม · ฉากสั้นกระชับ 16 วินาทีต่อโมดูล · ดาวน์โหลดไปนำเสนอได้ทันที`
              : `${catalog.length} overview clips · 16s concise tour per module · Exportable as .webm`}
          </p>
        </div>

        {/* 4 Module Reel Selector Tabs */}
        <div
          role="tablist"
          aria-label={lang === 'th' ? 'เลือกคลิปตัวอย่างแต่ละโมดูล' : 'Select module demo reel'}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5"
        >
          {catalog.map((clip, idx) => {
            const isSelected = clip.id === activeClip.id;
            return (
              <button
                key={`${organizationType}-${clip.id}`}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => handleSelectModule(clip.id)}
                className={`text-left rounded-2xl border p-3.5 transition cursor-pointer flex items-start gap-3 min-w-0 ${
                  isSelected
                    ? 'border-[var(--color-primary)] bg-[var(--color-card)] shadow-sm ring-2 ring-[var(--color-primary)]/15'
                    : 'border-[var(--color-border)] bg-[var(--color-card)]/75 hover:bg-[var(--color-card)]'
                }`}
              >
                <FutureIconBadge tone={clip.tone} size="sm" variant={isSelected ? 'solid' : 'glass'}>
                  <FutureNavIcon tab={clip.tab} size={15} active />
                </FutureIconBadge>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums text-[var(--color-text-muted)]">
                    <span>{String(idx + 1).padStart(2, '0')}</span>
                    <span>{getClipTotalDurationSec(clip)}s</span>
                  </div>
                  <p className="text-xs sm:text-[13px] font-bold text-[var(--color-text-title)] leading-snug line-clamp-1">
                    {lang === 'th' ? clip.titleTh : clip.titleEn}
                  </p>
                  <p className="text-[11px] text-[var(--color-text-muted)] line-clamp-1">
                    {lang === 'th' ? clip.taglineTh : clip.taglineEn}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Main Theater Player Frame */}
        <div className="overflow-hidden rounded-[1.5rem] border border-[var(--color-border)] bg-[var(--color-card)] shadow-[0_24px_64px_-34px_rgba(15,23,42,0.28)]">
          {renderCinemaScreen(false)}
          {renderTransportBar(false)}
        </div>
      </div>

      {feedbackBanners}
      {modalElement}
    </section>
  );
};
