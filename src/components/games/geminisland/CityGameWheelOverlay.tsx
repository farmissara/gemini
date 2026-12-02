import React, { useState } from 'react';
import {
  ArrowRight,
  ArrowUpCircle,
  Box,
  Briefcase,
  Building2,
  Camera,
  CheckCircle2,
  Compass,
  Crown,
  GraduationCap,
  Gamepad2,
  Gift,
  Hammer,
  HeartPulse,
  HelpCircle,
  Home,
  LayoutGrid,
  MapPin,
  Package,
  Route,
  ShieldAlert,
  Shirt,
  Sparkles,
  Ticket,
  Users,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { TOWN_SEASON_THEMES, type TownSeasonTheme } from '../../../lib/dreamTownEngine';
import { farmAudio } from '../../../lib/farmAudioEngine';
import { ISLAND_LANDMARKS, type IslandLandmarkId } from './islandProceduralAssets';
import type { TownInteractionMode } from './GeminIsland3DCanvas';
import type {
  NextBestActionSpec,
  StarterProgressSpec,
  StarterProgressStep,
} from './StarterGuideAndHints';
import { SystemPopupShell } from './SystemPopupShell';

interface CityGameWheelOverlayProps {
  nextBestAction: NextBestActionSpec;
  starterProgress: StarterProgressSpec;
  cameraPreset: 'diorama' | 'follow';
  showTouchPad: boolean;
  qualityMode: 'high' | 'eco';
  viewRenderMode?: '3d' | '2d_lite';
  ambienceOn: boolean;
  totalReadyQuests: number;
  hasActiveThiefOrScam: boolean;
  showLearningPassport?: boolean;
  activeSeasonTheme?: TownSeasonTheme;
  deliveryMissionActive?: boolean;
  readyFunCount?: number;
  kidMode?: boolean;
  onToggleKidMode?: () => void;
  onOpenNeighbors?: () => void;
  onOpenWardrobe?: () => void;
  onOpenArcadeHub?: () => void;
  onOpenKidAdventure?: () => void;
  onClose: () => void;
  onOpenMyHome: () => void;
  onOpenWorkDistrict: () => void;
  onSelectBuilderMode: (mode: TownInteractionMode) => void;
  onSelectLandmark: (id: IslandLandmarkId) => void;
  onOpenLottery: () => void;
  onOpenRadar: () => void;
  onOpenGovernance: () => void;
  onOpenDreamMenu: () => void;
  onOpenSurvival: () => void;
  onOpenPlaybook: () => void;
  onOpenLearningPassport: () => void;
  onTriggerNextAction: () => void;
  onTriggerStarterStep: (step: StarterProgressStep) => void;
  onToggleCameraPreset: () => void;
  onToggleTouchPad: () => void;
  onToggleQualityMode: () => void;
  onToggleViewRenderMode?: () => void;
  onToggleAmbience: () => void;
  onChangeSeasonTheme?: (season: TownSeasonTheme) => void;
  onStartDeliveryMission?: () => void;
}

export const CityGameWheelOverlay: React.FC<CityGameWheelOverlayProps> = ({
  nextBestAction,
  starterProgress,
  cameraPreset,
  showTouchPad,
  qualityMode,
  viewRenderMode = '3d',
  ambienceOn,
  totalReadyQuests,
  hasActiveThiefOrScam,
  showLearningPassport = true,
  activeSeasonTheme = 'normal',
  deliveryMissionActive = false,
  readyFunCount = 0,
  kidMode = true,
  onToggleKidMode,
  onOpenNeighbors,
  onOpenWardrobe,
  onOpenArcadeHub,
  onOpenKidAdventure,
  onClose,
  onOpenMyHome,
  onOpenWorkDistrict,
  onSelectBuilderMode,
  onSelectLandmark,
  onOpenLottery,
  onOpenRadar,
  onOpenGovernance,
  onOpenDreamMenu,
  onOpenSurvival,
  onOpenPlaybook,
  onOpenLearningPassport,
  onTriggerNextAction,
  onTriggerStarterStep,
  onToggleCameraPreset,
  onToggleTouchPad,
  onToggleQualityMode,
  onToggleViewRenderMode,
  onToggleAmbience,
  onChangeSeasonTheme,
  onStartDeliveryMission,
}) => {
  const [subView, setSubView] = useState<'main' | 'build' | 'map'>('main');
  const [audioVols, setAudioVols] = useState(() => farmAudio.getAudioSettings());

  return (
    <SystemPopupShell
      zIndexClass="z-40"
      maxWidthClass="max-w-lg"
      eyebrow="หน้าต่างระบบ · ศูนย์คำสั่งเมือง LifeTown 3D"
      title={
        subView === 'build'
          ? 'สร้าง & ตกแต่งเมือง 3D'
          : subView === 'map'
            ? 'แผนที่สถานที่ในเมือง'
            : 'LifeTown 3D · ศูนย์คำสั่งเมือง'
      }
      icon={<Compass className="w-4 h-4 text-cyan-300" />}
      headerRight={
        subView !== 'main' ? (
          <button
            type="button"
            onClick={() => setSubView('main')}
            className="game-btn-cream h-8 px-2.5 rounded-xl text-xs font-black cursor-pointer"
          >
            ย้อนกลับ
          </button>
        ) : undefined
      }
      onClose={onClose}
      ariaLabel="ศูนย์ควบคุมเกม LifeTown 3D"
      bodyClassName="p-3.5 sm:p-4 space-y-3"
    >
          {subView === 'main' && (
            <>
              {/* Clean Objective & Starter Quest Strip (Tucked cleanly inside menu) */}
              <button
                type="button"
                onClick={() => {
                  onClose();
                  if (!starterProgress.allDone) {
                    onTriggerStarterStep(starterProgress.activeStep);
                  } else {
                    onTriggerNextAction();
                  }
                }}
                className="game-slot w-full rounded-2xl p-3 flex items-center justify-between gap-3 text-left hover:brightness-[0.99] transition cursor-pointer"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-[11px] font-bold text-[#6E5C46]">
                    {!starterProgress.allDone ? (
                      <span>
                        ภารกิจเริ่มต้น {starterProgress.activeStep.stepNumber}/3
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-emerald-700">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        แนะนำตอนนี้
                      </span>
                    )}
                  </div>
                  <p className="text-xs sm:text-sm font-black text-[#2C2218] truncate mt-0.5">
                    {!starterProgress.allDone
                      ? starterProgress.activeStep.titleTh
                      : nextBestAction.shortLabelTh}
                  </p>
                </div>
                <span className="w-8 h-8 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-xs">
                  <ArrowRight className="w-4 h-4" />
                </span>
              </button>

              {/* 4x2 Clean Icon Tiles (Game Launcher Pad — zero overlapping buttons) */}
              <div className="grid grid-cols-4 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenMyHome();
                  }}
                  className="game-card rounded-2xl p-2.5 flex flex-col items-center justify-center gap-1.5 text-center hover:-translate-y-0.5 transition cursor-pointer min-h-[78px]"
                >
                  <span className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center">
                    <Home className="w-5 h-5" />
                  </span>
                  <span className="text-[11px] font-black text-[#2C2218] leading-tight">
                    บ้านของเรา
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenWorkDistrict();
                  }}
                  className="game-card rounded-2xl p-2.5 flex flex-col items-center justify-center gap-1.5 text-center hover:-translate-y-0.5 transition cursor-pointer min-h-[78px]"
                >
                  <span className="w-10 h-10 rounded-2xl bg-sky-100 text-sky-700 flex items-center justify-center">
                    <Briefcase className="w-5 h-5" />
                  </span>
                  <span className="text-[11px] font-black text-[#2C2218] leading-tight">
                    อาชีพ & งาน
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setSubView('build')}
                  className="game-card rounded-2xl p-2.5 flex flex-col items-center justify-center gap-1.5 text-center hover:-translate-y-0.5 transition cursor-pointer min-h-[78px]"
                >
                  <span className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                    <Hammer className="w-5 h-5" />
                  </span>
                  <span className="text-[11px] font-black text-[#2C2218] leading-tight">
                    สร้างเมือง
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setSubView('map')}
                  className="game-card rounded-2xl p-2.5 flex flex-col items-center justify-center gap-1.5 text-center hover:-translate-y-0.5 transition cursor-pointer min-h-[78px]"
                >
                  <span className="w-10 h-10 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center">
                    <MapPin className="w-5 h-5" />
                  </span>
                  <span className="text-[11px] font-black text-[#2C2218] leading-tight">
                    แผนที่เมือง
                  </span>
                </button>

                {kidMode && onOpenNeighbors ? (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenNeighbors();
                    }}
                    className="game-card rounded-2xl p-2.5 flex flex-col items-center justify-center gap-1.5 text-center hover:-translate-y-0.5 transition cursor-pointer min-h-[78px]"
                  >
                    <span className="w-10 h-10 rounded-2xl bg-pink-100 text-pink-700 flex items-center justify-center">
                      <Users className="w-5 h-5" />
                    </span>
                    <span className="text-[11px] font-black text-[#2C2218] leading-tight">
                      บ้านเพื่อน/ไลก์
                    </span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenLottery();
                    }}
                    className="game-card rounded-2xl p-2.5 flex flex-col items-center justify-center gap-1.5 text-center hover:-translate-y-0.5 transition cursor-pointer min-h-[78px]"
                  >
                    <span className="w-10 h-10 rounded-2xl bg-orange-100 text-orange-700 flex items-center justify-center">
                      <Ticket className="w-5 h-5" />
                    </span>
                    <span className="text-[11px] font-black text-[#2C2218] leading-tight">
                      หวย & บ่อน
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenRadar();
                  }}
                  className="relative game-card rounded-2xl p-2.5 flex flex-col items-center justify-center gap-1.5 text-center hover:-translate-y-0.5 transition cursor-pointer min-h-[78px]"
                >
                  <span className="w-10 h-10 rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center">
                    <ShieldAlert className="w-5 h-5" />
                  </span>
                  <span className="text-[11px] font-black text-[#2C2218] leading-tight">
                    {kidMode ? 'ฮีโร่จับโจร' : 'จับโจร/กลโกง'}
                  </span>
                  {hasActiveThiefOrScam && (
                    <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full bg-rose-500 ring-2 ring-white" />
                  )}
                </button>

                {kidMode && onOpenWardrobe ? (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenWardrobe();
                    }}
                    className="game-card rounded-2xl p-2.5 flex flex-col items-center justify-center gap-1.5 text-center hover:-translate-y-0.5 transition cursor-pointer min-h-[78px]"
                  >
                    <span className="w-10 h-10 rounded-2xl bg-violet-100 text-violet-700 flex items-center justify-center">
                      <Shirt className="w-5 h-5" />
                    </span>
                    <span className="text-[11px] font-black text-[#2C2218] leading-tight">
                      แต่งตัวเท่ๆ
                    </span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenGovernance();
                    }}
                    className="game-card rounded-2xl p-2.5 flex flex-col items-center justify-center gap-1.5 text-center hover:-translate-y-0.5 transition cursor-pointer min-h-[78px]"
                  >
                    <span className="w-10 h-10 rounded-2xl bg-violet-100 text-violet-700 flex items-center justify-center">
                      <Crown className="w-5 h-5" />
                    </span>
                    <span className="text-[11px] font-black text-[#2C2218] leading-tight">
                      สภาเมือง/AI
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenDreamMenu();
                  }}
                  className="relative game-card rounded-2xl p-2.5 flex flex-col items-center justify-center gap-1.5 text-center hover:-translate-y-0.5 transition cursor-pointer min-h-[78px]"
                >
                  <span className="w-10 h-10 rounded-2xl bg-teal-100 text-teal-700 flex items-center justify-center">
                    <LayoutGrid className="w-5 h-5" />
                  </span>
                  <span className="text-[11px] font-black text-[#2C2218] leading-tight">
                    เมนูทั้งหมด
                  </span>
                  {totalReadyQuests > 0 && (
                    <span className="absolute top-1.5 right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-amber-400 text-[#2C2218] text-[10px] font-black font-mono flex items-center justify-center">
                      {totalReadyQuests}
                    </span>
                  )}
                </button>

                {showLearningPassport && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenLearningPassport();
                    }}
                    className="game-card rounded-2xl p-2.5 flex flex-col items-center justify-center gap-1.5 text-center hover:-translate-y-0.5 transition cursor-pointer min-h-[78px]"
                  >
                    <span className="w-10 h-10 rounded-2xl bg-cyan-100 text-cyan-800 flex items-center justify-center">
                      <GraduationCap className="w-5 h-5" />
                    </span>
                    <span className="text-[11px] font-black text-[#2C2218] leading-tight">
                      เรียนวันนี้
                    </span>
                  </button>
                )}

                {onOpenKidAdventure && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenKidAdventure();
                    }}
                    className="relative game-card rounded-2xl p-2.5 flex flex-col items-center justify-center gap-1.5 text-center hover:-translate-y-0.5 transition cursor-pointer min-h-[78px]"
                  >
                    <span className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center">
                      <Gift className="w-5 h-5" />
                    </span>
                    <span className="text-[11px] font-black text-[#2C2218] leading-tight">
                      วงล้อ/ของขวัญ
                    </span>
                    {readyFunCount > 0 && (
                      <span className="absolute top-1.5 right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-amber-400 text-[#2C2218] text-[10px] font-black font-mono flex items-center justify-center tabular-nums">
                        {readyFunCount}
                      </span>
                    )}
                  </button>
                )}
                {onOpenArcadeHub && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenArcadeHub();
                    }}
                    className="game-card rounded-2xl p-2.5 flex flex-col items-center justify-center gap-1.5 text-center hover:-translate-y-0.5 transition cursor-pointer min-h-[78px]"
                  >
                    <span className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                      <Gamepad2 className="w-5 h-5" />
                    </span>
                    <span className="text-[11px] font-black text-[#2C2218] leading-tight">
                      มินิเกมส์
                    </span>
                  </button>
                )}
              </div>

              {/* Timed 3D Street Delivery Mission + Thai Festival Theme Switcher */}
              {(onStartDeliveryMission || onChangeSeasonTheme) && (
                <div className="space-y-2">
                  {onStartDeliveryMission && (
                    <button
                      type="button"
                      disabled={deliveryMissionActive}
                      onClick={() => {
                        onClose();
                        onStartDeliveryMission();
                      }}
                      className="w-full game-btn-emerald px-3.5 py-2.5 rounded-2xl flex items-center justify-between gap-2 text-left cursor-pointer disabled:opacity-60"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <Package className="w-4 h-4 shrink-0" />
                        <span className="text-xs font-black truncate">
                          {deliveryMissionActive
                            ? 'กำลังส่งพัสดุ 3D บนถนนอยู่แล้ว'
                            : 'รับงานส่งด่วน 3D บนถนน (+45~90🪙)'}
                        </span>
                      </span>
                      <ArrowRight className="w-4 h-4 shrink-0" />
                    </button>
                  )}

                  {onChangeSeasonTheme && (
                    <div className="game-slot rounded-2xl p-2.5 space-y-1.5">
                      <p className="text-[11px] font-black text-[#5B4935]">
                        เลือกธีมเมือง 3D
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                        {TOWN_SEASON_THEMES.map((th) => {
                          const active = activeSeasonTheme === th.id;
                          return (
                            <button
                              key={th.id}
                              type="button"
                              onClick={() => onChangeSeasonTheme(th.id)}
                              title={th.descTh}
                              className={`px-2 py-1.5 rounded-xl text-[11px] font-black cursor-pointer truncate ${
                                active ? 'game-btn-amber' : 'bg-white/80 hover:bg-white text-[#2C2218]'
                              }`}
                            >
                              {th.nameTh}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Clean Utility Control Bar */}
              <div className="game-slot rounded-2xl p-2.5 space-y-2 text-[11px] font-bold">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={onToggleCameraPreset}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/80 hover:bg-white text-[#2C2218] cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5 text-sky-600" />
                    <span>{cameraPreset === 'diorama' ? 'กล้องมุมกว้าง' : 'กล้องตามตัว'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={onToggleTouchPad}
                    className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl cursor-pointer ${
                      showTouchPad
                        ? 'bg-emerald-600 text-white'
                        : 'bg-white/80 hover:bg-white text-[#2C2218]'
                    }`}
                  >
                    <Gamepad2 className="w-3.5 h-3.5" />
                    <span>จอย 360° {showTouchPad ? 'เปิด' : 'ปิด'}</span>
                  </button>

                  {onToggleViewRenderMode && (
                    <button
                      type="button"
                      onClick={() => {
                        onToggleViewRenderMode();
                        onClose();
                      }}
                      className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl cursor-pointer ${
                        viewRenderMode === '2d_lite'
                          ? 'bg-emerald-600 text-white'
                          : 'bg-white/80 hover:bg-white text-[#2C2218]'
                      }`}
                    >
                      <Box className="w-3.5 h-3.5" />
                      <span>{viewRenderMode === '2d_lite' ? 'สลับเป็น 3D' : 'โหมด 2D Lite'}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={onToggleQualityMode}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/80 hover:bg-white text-[#2C2218] cursor-pointer"
                  >
                    {qualityMode === 'high' ? (
                      <Sparkles className="w-3.5 h-3.5 text-sky-600" />
                    ) : (
                      <Zap className="w-3.5 h-3.5 text-amber-600" />
                    )}
                    <span>{qualityMode === 'high' ? 'กราฟิก HD' : 'โหมดประหยัด'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={onToggleAmbience}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/80 hover:bg-white text-[#2C2218] cursor-pointer"
                  >
                    {ambienceOn ? (
                      <Volume2 className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <VolumeX className="w-3.5 h-3.5 text-slate-500" />
                    )}
                    <span>เสียง</span>
                  </button>

                  {onToggleKidMode && (
                    <button
                      type="button"
                      onClick={onToggleKidMode}
                      className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl cursor-pointer ${
                        kidMode
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-white/80 hover:bg-white text-[#2C2218]'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{kidMode ? 'โหมดเด็ก: เปิด' : 'โหมดผู้ใหญ่ (เต็ม)'}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenSurvival();
                    }}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/80 hover:bg-white text-[#2C2218] cursor-pointer"
                  >
                    <HeartPulse className="w-3.5 h-3.5 text-rose-600" />
                    <span>{kidMode ? 'พลังชีวิต' : 'สุขภาพ/บิล'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenPlaybook();
                    }}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/80 hover:bg-white text-[#2C2218] cursor-pointer"
                  >
                    <HelpCircle className="w-3.5 h-3.5 text-amber-600" />
                    <span>วิธีเล่น</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-1 border-t border-[#E7DCC4]">
                  <label className="space-y-1">
                    <span className="flex items-center justify-between text-[10px] text-[#5B4935]">
                      <span>ดนตรี BGM</span>
                      <span className="font-mono font-black">{Math.round(audioVols.musicVolume * 100)}%</span>
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={Math.round(audioVols.musicVolume * 100)}
                      onChange={(e) => {
                        const m = Number(e.target.value) / 100;
                        farmAudio.setVolumeLevels(m, audioVols.sfxVolume);
                        setAudioVols(farmAudio.getAudioSettings());
                      }}
                      className="w-full accent-emerald-600 h-1.5 cursor-pointer"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="flex items-center justify-between text-[10px] text-[#5B4935]">
                      <span>เอฟเฟกต์ SFX</span>
                      <span className="font-mono font-black">{Math.round(audioVols.sfxVolume * 100)}%</span>
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={Math.round(audioVols.sfxVolume * 100)}
                      onChange={(e) => {
                        const s = Number(e.target.value) / 100;
                        farmAudio.setVolumeLevels(audioVols.musicVolume, s);
                        setAudioVols(farmAudio.getAudioSettings());
                      }}
                      className="w-full accent-amber-500 h-1.5 cursor-pointer"
                    />
                  </label>
                </div>
              </div>
            </>
          )}

          {subView === 'build' && (
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onSelectBuilderMode('place_prop');
                }}
                className="game-card w-full p-3.5 rounded-2xl flex items-center gap-3 text-left hover:-translate-y-0.5 transition cursor-pointer"
              >
                <span className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                  <Building2 className="w-5 h-5" />
                </span>
                <div>
                  <p className="text-sm font-black">วางอาคาร & ของตกแต่ง 3D</p>
                  <p className="text-xs text-[#6E5C46]">แตะบนพื้นหญ้าเพื่อสร้างบ้าน ร้านค้า และสวน</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onSelectBuilderMode('paint_road');
                }}
                className="game-card w-full p-3.5 rounded-2xl flex items-center gap-3 text-left hover:-translate-y-0.5 transition cursor-pointer"
              >
                <span className="w-10 h-10 rounded-2xl bg-sky-100 text-sky-700 flex items-center justify-center shrink-0">
                  <Route className="w-5 h-5" />
                </span>
                <div>
                  <p className="text-sm font-black">ลากถนนเชื่อมเมือง (-15🪙/เส้น)</p>
                  <p className="text-xs text-[#6E5C46]">ลากนิ้วหรือเมาส์สร้างถนนในเมืองของคุณ</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onSelectBuilderMode('upgrade_prop');
                }}
                className="game-card w-full p-3.5 rounded-2xl flex items-center gap-3 text-left hover:-translate-y-0.5 transition cursor-pointer"
              >
                <span className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                  <ArrowUpCircle className="w-5 h-5" />
                </span>
                <div>
                  <p className="text-sm font-black">อัปเกรด / หมุน / รื้ออาคาร</p>
                  <p className="text-xs text-[#6E5C46]">แตะสิ่งปลูกสร้างที่วางไว้เพื่อพัฒนา Lv.1 → Lv.3</p>
                </div>
              </button>
            </div>
          )}

          {subView === 'map' && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {ISLAND_LANDMARKS.map((lm) => (
                <button
                  key={lm.id}
                  type="button"
                  onClick={() => {
                    onClose();
                    onSelectLandmark(lm.id);
                  }}
                  className="game-card p-3 rounded-2xl text-left flex items-center gap-2 hover:-translate-y-0.5 transition cursor-pointer"
                >
                  <span
                    className="w-3 h-3 rounded-full shrink-0 border border-white shadow-xs"
                    style={{ backgroundColor: lm.accentHex }}
                  />
                  <span className="text-xs font-black text-[#2C2218] truncate">
                    {lm.shortNameTh}
                  </span>
                </button>
              ))}
            </div>
          )}
    </SystemPopupShell>
  );
};
