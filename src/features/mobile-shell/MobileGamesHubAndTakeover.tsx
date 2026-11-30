import React, { Suspense, useMemo } from 'react';
import {
  Building2,
  ChevronRight,
  Coffee,
  Coins,
  Compass,
  Gem,
  Radio,
  Sparkles,
  Sprout,
  Users,
  Zap,
} from 'lucide-react';
import type {
  AppLanguage,
  Assignment,
  AttendanceRecord,
  AuthUser,
  BehaviorRecord,
  HomeworkSubmission,
  PeriodAttendanceRecord,
  PlayerScore,
  PortfolioItem,
  QuizQuestion,
  RewardItem,
  RewardRedemptionRequest,
  School,
  SchoolFeatureFlags,
  Student,
  UserRole,
} from '../../types';
import { isGameEnabledByFeatureFlags } from '../../lib/schoolFeatureFlags';
import { loadSchoolFarmState } from '../../lib/campusDataStore';
import {
  CROP_MAP,
  getTownLevelFromXp,
  normalizeFarmState,
  type SchoolFarmState,
} from '../../lib/schoolFarmEngine';
import { getMaxEnergyForState, loadLifeCityState } from '../../lib/lifeCityEngine';
import arcadeBannerImg from '../../assets/images/edu_arcade_hero_1795925992529.jpg';
import farmBannerImg from '../../assets/images/farm_cottage_barn_hero_1795935576764.jpg';
import type { NavTab } from '../../components/layout/Sidebar';
import { ViewErrorBoundary } from '../../components/common/ViewErrorBoundary';
import { PageSkeleton } from '../../components/common/PageSkeleton';
import { lazyNamedWithRetry } from '../../lib/lazyWithRetry';
import type { EduGameSubTab } from '../../views/EduBattleGameView';
import type { CityDistrictId } from '../../lib/lifeCityEngine';
import type { ActiveGameView, MobileTab } from './types';

const EduBattleGameView = lazyNamedWithRetry(() => import('../../views/EduBattleGameView'), 'EduBattleGameView');
const EduBattleRoyale3DView = lazyNamedWithRetry(() => import('../../views/EduBattleRoyale3DView'), 'EduBattleRoyale3DView');
const CoopBossRaidView = lazyNamedWithRetry(() => import('../../views/CoopBossRaidView'), 'CoopBossRaidView');
const SubjectLabSimulationView = lazyNamedWithRetry(() => import('../../views/SubjectLabSimulationView'), 'SubjectLabSimulationView');
const HallOfFame3DView = lazyNamedWithRetry(() => import('../../views/HallOfFame3DView'), 'HallOfFame3DView');
const SchoolFarmGameView = lazyNamedWithRetry(() => import('../../views/SchoolFarmGameView'), 'SchoolFarmGameView');

interface MobileGamesHubTabProps {
  schoolId: string;
  currentUser: AuthUser | null;
  students?: Student[];
  currentRole: UserRole;
  lang: AppLanguage;
  currentScore: PlayerScore;
  playerScoresCount: number;
  canOpenCareerQuest: boolean;
  featureFlags?: SchoolFeatureFlags;
  isModuleEnabled: (tab: NavTab) => boolean;
  openArcadeSubTab: (tab: EduGameSubTab) => void;
  onEarnRewards?: (userId: string, exp: number, gems: number, isWin: boolean) => void;
  onOpenLifeCityDistrict?: (district?: CityDistrictId) => void;
  setActiveGameView: (view: ActiveGameView) => void;
  setActiveTab: (tab: MobileTab) => void;
}

export const MobileGamesHubTab: React.FC<MobileGamesHubTabProps> = ({
  schoolId,
  currentUser,
  currentRole,
  lang,
  currentScore,
  canOpenCareerQuest,
  featureFlags,
  isModuleEnabled,
  openArcadeSubTab,
  onOpenLifeCityDistrict,
  setActiveGameView,
  setActiveTab,
}) => {
  const userId = currentUser?.id || 'guest';
  const farmSummary = useMemo(() => {
    const rawFarm = loadSchoolFarmState<Partial<SchoolFarmState>>(schoolId, userId);
    const farm = normalizeFarmState(rawFarm, {
      schoolId,
      userId,
      ownerName: currentUser?.fullNameTh || currentUser?.fullNameEn || 'เจ้าของฟาร์ม',
    });
    const city = loadLifeCityState(schoolId, userId);
    const townLvl = getTownLevelFromXp(farm.farmXp);
    const readyCrops = farm.tiles.filter((tile) => {
      if (tile.kind !== 'crop' || !tile.cropId) return false;
      const def = CROP_MAP[tile.cropId];
      return Boolean(def && (tile.growthProgress || 0) >= def.watersNeeded);
    }).length;
    const unwateredCrops = farm.tiles.filter((tile) => {
      if (tile.kind !== 'crop' || !tile.cropId) return false;
      const def = CROP_MAP[tile.cropId];
      return Boolean(def && (tile.growthProgress || 0) < def.watersNeeded && !tile.wateredToday);
    }).length;
    return {
      level: townLvl.level,
      xpPct: Math.min(100, Math.round((townLvl.currentIntoLevel / Math.max(1, townLvl.nextLevelNeed)) * 100)),
      coins: farm.coins,
      readyCrops,
      unwateredCrops,
      cafeOrders: farm.visitorQueue.length,
      energy: city.energy,
      maxEnergy: getMaxEnergyForState(city),
    };
  }, [schoolId, userId, currentUser?.fullNameTh, currentUser?.fullNameEn]);

  const canOpenIsland = isModuleEnabled('games');
  const canOpenLivePin = canOpenIsland && isGameEnabledByFeatureFlags('live_room', featureFlags, currentRole);
  const canOpenFarmFallback =
    !canOpenIsland &&
    isModuleEnabled('school_farm') &&
    isGameEnabledByFeatureFlags('school_farm', featureFlags, currentRole);
  const isTeacherOrAdmin = ['teacher', 'admin', 'super_admin'].includes(currentRole);

  return (
    <div className="animate-in fade-in duration-200 space-y-2.5 pb-4">
      {/* Compact Live Game Status Summary */}
      <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-3 shadow-xs space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="px-2 py-0.5 rounded-lg bg-indigo-600 text-white text-xs font-black font-mono tabular-nums shrink-0">
              Lv.{farmSummary.level}
            </span>
            <span className="text-xs font-bold text-[var(--color-text-title)] truncate">
              {currentUser?.fullNameTh || currentUser?.fullNameEn || 'โปรไฟล์เกมส์'}
            </span>
          </div>
          <div className="flex items-center gap-2.5 text-xs font-mono font-bold tabular-nums shrink-0">
            <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-300">
              <Coins className="w-3.5 h-3.5" />
              {farmSummary.coins.toLocaleString()}
            </span>
            <span className="inline-flex items-center gap-1 text-sky-600 dark:text-cyan-300">
              <Gem className="w-3.5 h-3.5" />
              {currentScore.gems.toLocaleString()}
            </span>
            <span className="inline-flex items-center gap-0.5 text-indigo-600 dark:text-sky-300">
              <Zap className="w-3.5 h-3.5" />
              {farmSummary.energy}/{farmSummary.maxEnergy}
            </span>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-1.5 text-center">
          <div className="rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] px-2 py-1.5">
            <p className="text-[10px] text-[var(--color-text-muted)]">พร้อมเก็บ</p>
            <p className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400 font-mono tabular-nums">
              {farmSummary.readyCrops} แปลง
            </p>
          </div>
          <div className="rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] px-2 py-1.5">
            <p className="text-[10px] text-[var(--color-text-muted)]">รอส่งน้ำ</p>
            <p className="text-xs font-extrabold text-sky-600 dark:text-sky-400 font-mono tabular-nums">
              {farmSummary.unwateredCrops} แปลง
            </p>
          </div>
          <div className="rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] px-2 py-1.5">
            <p className="text-[10px] text-[var(--color-text-muted)]">คาเฟ่รอเสิร์ฟ</p>
            <p className="text-xs font-extrabold text-amber-600 dark:text-amber-400 font-mono tabular-nums">
              {farmSummary.cafeOrders} ออเดอร์
            </p>
          </div>
        </div>
      </div>

      {/* Role-Specific 3-Step Loop or Teacher/Mentor Mode Guide */}
      {isTeacherOrAdmin ? (
        <div className="rounded-2xl border border-indigo-500/30 bg-indigo-500/8 dark:bg-indigo-950/35 p-3 flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
              <Users className="w-4.5 h-4.5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-black text-[var(--color-text-title)] truncate">
                {lang === 'th' ? 'โหมดคุณครู · ที่ปรึกษาเมือง' : 'Teacher Mentor Mode'}
              </p>
              <p className="text-[11px] text-[var(--color-text-muted)] truncate">
                {lang === 'th'
                  ? 'ดูอันดับความขยันของนักเรียน เยี่ยมชมสวน และร่วมสนุกได้ปลอดค่าปรับ'
                  : 'Track student diligence rankings & visit gardens'}
              </p>
            </div>
          </div>
          {(onOpenLifeCityDistrict || canOpenIsland) && (
            <button
              type="button"
              onClick={() =>
                onOpenLifeCityDistrict ? onOpenLifeCityDistrict('community') : openArcadeSubTab('hub')
              }
              className="px-2.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-bold shrink-0 cursor-pointer"
            >
              ดูอันดับห้อง
            </button>
          )}
        </div>
      ) : (
        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] px-2.5 py-2">
          <div className="grid grid-cols-3 gap-1.5 text-center">
            <div className="rounded-xl bg-sky-500/10 px-1.5 py-1.5">
              <p className="text-[10px] font-black text-sky-700 dark:text-sky-300 truncate">1. เช็คชื่อ/ส่งงาน</p>
              <p className="text-[10px] text-[var(--color-text-muted)] truncate">รับน้ำ & ปุ๋ยฟรี💧</p>
            </div>
            <div className="rounded-xl bg-emerald-500/10 px-1.5 py-1.5">
              <p className="text-[10px] font-black text-emerald-700 dark:text-emerald-300 truncate">2. ปลูก/เสิร์ฟคาเฟ่</p>
              <p className="text-[10px] text-[var(--color-text-muted)] truncate">สะสมเหรียญ🪙</p>
            </div>
            <div className="rounded-xl bg-indigo-500/10 px-1.5 py-1.5">
              <p className="text-[10px] font-black text-indigo-700 dark:text-indigo-300 truncate">3. เมือง & อาชีพ</p>
              <p className="text-[10px] text-[var(--color-text-muted)] truncate">แลกรางวัล✨</p>
            </div>
          </div>
        </div>
      )}

      {/* Unified 1-Tap GeminIsland 3D World Portal */}
      {canOpenIsland && (
        <button
          type="button"
          onClick={() => openArcadeSubTab('hub')}
          className="relative w-full rounded-3xl overflow-hidden bg-[#09090B] border border-indigo-500/50 hover:border-cyan-400 min-h-[220px] flex flex-col justify-between text-left transition active:scale-[0.985] cursor-pointer shadow-xl"
        >
          <img
            src={arcadeBannerImg}
            alt={lang === 'th' ? 'เมืองจำลอง Dream Town 3D' : 'Dream Town 3D'}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-center opacity-60"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#09090B] via-[#09090B]/70 to-[#09090B]/35"
          />

          <div className="relative z-10 p-3.5 flex items-center justify-between gap-2 text-xs font-mono font-black tabular-nums">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-950/80 border border-cyan-400/35 text-cyan-300">
              <Sparkles className="w-3.5 h-3.5" />
              Lv.{farmSummary.level}
              {(currentScore.dailyStreak || 0) > 0 ? ` · ${currentScore.dailyStreak} วัน` : ''}
            </span>
          </div>

          <div className="relative z-10 p-3.5 space-y-2.5 w-full">
            <div className="min-w-0">
              <h2 className="text-lg font-black text-white tracking-tight">
                {lang === 'th' ? 'เมืองจำลอง Dream Town 3D' : 'Dream Town 3D'}
              </h2>
              <p className="text-xs text-slate-200 mt-0.5 leading-relaxed">
                {lang === 'th'
                  ? 'สร้างเมือง ทดลองใช้ชีวิตจริง จัดการบิล-ความเครียด ฟาร์ม 3D และเกมส์การเรียนรู้ครบในที่เดียว'
                  : 'Cozy Voxel Town-to-City with real-life survival, 3D farm, careers & mini-games'}
              </p>
            </div>
            <div className="w-full h-10 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-black flex items-center justify-center gap-1.5 shadow-lg shadow-indigo-600/30">
              <span>{lang === 'th' ? 'เข้าสู่เมือง 3D ทันที' : 'Enter Dream Town 3D'}</span>
              <ChevronRight className="w-4 h-4" />
            </div>
          </div>
        </button>
      )}

      {/* Rich Farm & Dream Town Portals when only school_farm is active */}
      {canOpenFarmFallback && (
        <div className="space-y-2.5">
          <button
            type="button"
            onClick={() => setActiveGameView('school_farm')}
            className="relative w-full rounded-3xl overflow-hidden bg-emerald-950 border border-emerald-500/45 min-h-[170px] flex flex-col justify-between text-left transition active:scale-[0.985] cursor-pointer shadow-lg"
          >
            <img
              src={farmBannerImg}
              alt={lang === 'th' ? 'ฟาร์ม 3D & คาเฟ่ในสวน' : '3D Farm & Garden Cafe'}
              loading="lazy"
              decoding="async"
              className="absolute inset-0 w-full h-full object-cover object-center opacity-45"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-emerald-950 via-emerald-950/75 to-emerald-950/30"
            />
            <div className="relative z-10 p-3.5 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-emerald-950/85 border border-emerald-400/40 text-emerald-200 text-[11px] font-bold">
                <Sprout className="w-3.5 h-3.5" />
                {farmSummary.readyCrops > 0
                  ? `พร้อมเก็บ ${farmSummary.readyCrops} แปลง`
                  : 'ฟาร์ม & สวนเกษตร 3D'}
              </span>
              {farmSummary.cafeOrders > 0 && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-950/85 border border-amber-400/40 text-amber-200 text-[11px] font-bold">
                  <Coffee className="w-3 h-3" />
                  คาเฟ่ ({farmSummary.cafeOrders})
                </span>
              )}
            </div>
            <div className="relative z-10 p-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-base font-black text-white truncate">
                  {lang === 'th' ? 'เข้าสู่ฟาร์ม 3D & คาเฟ่ในสวน' : 'Enter 3D Farm & Cafe'}
                </h2>
                <p className="text-xs text-emerald-100/85 truncate mt-0.5">
                  {lang === 'th' ? 'ปลูกพืช ผลิตสินค้า ส่งออเดอร์คาเฟ่' : 'Grow crops, craft & serve cafe orders'}
                </p>
              </div>
              <span className="w-9 h-9 rounded-2xl bg-emerald-500 text-emerald-950 flex items-center justify-center shrink-0 shadow">
                <ChevronRight className="w-5 h-5" />
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => (onOpenLifeCityDistrict ? onOpenLifeCityDistrict() : setActiveGameView('school_farm'))}
            className="w-full p-3.5 rounded-2xl bg-slate-900 border border-indigo-400/35 hover:border-cyan-400/60 text-left flex items-center justify-between gap-3 transition active:scale-[0.985] cursor-pointer shadow-md"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-indigo-500/20 text-cyan-300 flex items-center justify-center shrink-0">
                <Building2 className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-white truncate">
                  {lang === 'th' ? 'เมืองจำลอง Dream Town 3D' : 'Dream Town 3D'}
                </p>
                <p className="text-[11px] text-slate-300 truncate">
                  {lang === 'th' ? 'เดินเล่น จัตุรัสกลางเมือง สถานีตำรวจ ตลาดกลาง & พัฒนาเมือง' : 'Explore town plaza, careers & city builder'}
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-cyan-300 shrink-0" />
          </button>
        </div>
      )}

      {/* Career Quest Quick Shortcut */}
      {canOpenCareerQuest && currentRole !== 'parent' && (
        <button
          type="button"
          onClick={() => setActiveTab('career_quest')}
          className="w-full p-3.5 rounded-2xl bg-[var(--color-card)] border border-[var(--color-border)] hover:border-indigo-400/50 text-left flex items-center justify-between gap-3 transition active:scale-[0.985] cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
              <Compass className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-[var(--color-text-title)] truncate">
                {lang === 'th' ? 'สำรวจเส้นทางอาชีพ (Career Quest)' : 'Career Quest'}
              </p>
              <p className="text-[11px] text-[var(--color-text-muted)] truncate">
                {lang === 'th' ? 'รับโบนัสตรงสายเชื่อมโยงกับฟาร์มและเมือง 3D' : 'Earn synergy bonuses synced with 3D Farm & Town'}
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[var(--color-text-muted)] shrink-0" />
        </button>
      )}

      {/* Single Optional Classroom Quick-Join (only for Live 6-Digit PIN room in class) */}
      {canOpenLivePin && (
        <button
          type="button"
          onClick={() => openArcadeSubTab('live_room')}
          className="w-full p-3.5 rounded-2xl bg-[var(--color-card)] border border-[var(--color-border)] hover:border-rose-400/50 text-left flex items-center justify-between gap-3 transition active:scale-[0.985] cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-rose-500/15 text-rose-500 flex items-center justify-center shrink-0">
              <Radio className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-[var(--color-text-title)] truncate">
                {lang === 'th' ? 'เข้าร่วมห้องแข่งสด (PIN 6 หลัก)' : 'Join Live Classroom (6-Digit PIN)'}
              </p>
              <p className="text-[11px] text-[var(--color-text-muted)] truncate">
                {lang === 'th' ? 'กรอกรหัสจากครูเพื่อแข่งขันตอบคำถามพร้อมเพื่อนทันที' : 'Enter teacher PIN to join live quiz race'}
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[var(--color-text-muted)] shrink-0" />
        </button>
      )}
    </div>
  );
};

interface MobileFullscreenGameOverlayProps {
  activeGameView: Exclude<ActiveGameView, 'hub'>;
  arcadeInitialSubTab: EduGameSubTab;
  farmLaunchTarget?: { mode: 'farm' | 'city'; district?: CityDistrictId; nonce: number } | null;
  lang: AppLanguage;
  currentRole: UserRole;
  currentUser: AuthUser | null;
  activeSchool: School;
  featureFlags?: SchoolFeatureFlags;
  linkedStudents: Student[];
  students?: Student[];
  attendance?: AttendanceRecord[];
  periodAttendance?: PeriodAttendanceRecord[];
  homeworkSubmissions?: HomeworkSubmission[];
  assignments?: Assignment[];
  behaviorRecords?: BehaviorRecord[];
  portfolioItems: PortfolioItem[];
  questions: QuizQuestion[];
  playerScores: PlayerScore[];
  rewardItems: RewardItem[];
  rewardRedemptions: RewardRedemptionRequest[];
  onAddQuestion: (q: QuizQuestion) => void;
  onImportQuestions: (imported: QuizQuestion[]) => void;
  onEarnRewards: (userId: string, exp: number, gems: number, isWin: boolean) => void;
  onRedeemReward: (itemId: string, costGems: number) => void;
  onEquipCosmetic?: (payload: { frameId?: string; title?: string }) => void;
  onReviewRedemption?: (requestId: string, status: 'approved' | 'rejected', teacherNote?: string) => void;
  onCreateCustomReward?: (item: RewardItem) => void;
  onOpenLifeCityDistrict?: (district?: CityDistrictId) => void;
  onOpenArcadeOverlay?: (view: Exclude<ActiveGameView, 'hub'>) => void;
  onExitGame: () => void;
  onOpenPortfolio: () => void;
  isSubGamePlaying?: boolean;
  onSubGamePlayingChange?: (isPlaying: boolean) => void;
  islandHudHeader?: React.ReactNode;
}

export const MobileFullscreenGameOverlay: React.FC<MobileFullscreenGameOverlayProps> = ({
  activeGameView,
  arcadeInitialSubTab,
  farmLaunchTarget,
  lang,
  currentRole,
  currentUser,
  activeSchool,
  featureFlags,
  linkedStudents,
  students = [],
  attendance = [],
  periodAttendance = [],
  homeworkSubmissions = [],
  assignments = [],
  behaviorRecords = [],
  portfolioItems,
  questions,
  playerScores,
  rewardItems,
  rewardRedemptions,
  onAddQuestion,
  onImportQuestions,
  onEarnRewards,
  onRedeemReward,
  onEquipCosmetic,
  onReviewRedemption,
  onCreateCustomReward,
  onOpenLifeCityDistrict,
  onOpenArcadeOverlay,
  onExitGame,
  onOpenPortfolio,
  isSubGamePlaying = false,
  onSubGamePlayingChange,
  islandHudHeader,
}) => {
  return (
    <div className="game-immersive-root fixed inset-0 z-50 bg-[#09090B] w-full h-dvh flex flex-col overflow-hidden animate-in fade-in duration-200">
      {activeGameView === 'arcade_studio' && !isSubGamePlaying && islandHudHeader}
      <div className="flex-1 min-h-0 w-full flex flex-col overflow-hidden">
      <ViewErrorBoundary
        resetKey={`game:${activeGameView}:${arcadeInitialSubTab}`}
        lang={lang}
        viewName={`mobile-game:${activeGameView}`}
        onBackHome={onExitGame}
      >
        <Suspense fallback={<div className="p-4"><PageSkeleton /></div>}>
        {activeGameView === 'school_farm' && (
          <div className="h-full w-full overflow-hidden flex flex-col bg-[var(--color-bg)]">
            <SchoolFarmGameView
              lang={lang}
              currentUser={currentUser}
              currentRole={currentRole}
              activeSchool={activeSchool}
              students={students.length > 0 ? students : linkedStudents}
              attendance={attendance}
              periodAttendance={periodAttendance}
              homeworkSubmissions={homeworkSubmissions}
              assignments={assignments}
              behaviorRecords={behaviorRecords}
              questions={questions}
              playerScores={playerScores}
              rewardItems={rewardItems}
              onEarnRewards={onEarnRewards}
              onRedeemReward={onRedeemReward}
              onOpenGamesHub={() => onOpenArcadeOverlay?.('arcade_studio')}
              initialWorldMode={farmLaunchTarget?.mode}
              initialCityDistrict={farmLaunchTarget?.district}
              launchNonce={farmLaunchTarget?.nonce}
              onExit={onExitGame}
            />
          </div>
        )}
        {activeGameView === 'battle_royale_3d' && (
          <div className="h-full w-full overflow-hidden">
            <EduBattleRoyale3DView
              questions={questions}
              currentUser={currentUser}
              lang={lang}
              rewardItems={rewardItems}
              onEarnRewards={onEarnRewards}
              onExit={onExitGame}
            />
          </div>
        )}

        {activeGameView === 'arcade_studio' && (
          <div className="h-full w-full overflow-hidden flex flex-col bg-[#09090B]">
            <EduBattleGameView
              questions={questions}
              playerScores={playerScores}
              rewardItems={rewardItems}
              rewardRedemptions={rewardRedemptions}
              currentUser={currentUser}
              schoolId={activeSchool.id}
              school={activeSchool}
              students={students.length > 0 ? students : linkedStudents}
              portfolioItems={portfolioItems}
              attendance={attendance}
              lang={lang}
              initialSubTab={arcadeInitialSubTab}
              isMobileMode={true}
              hasExternalHud={Boolean(islandHudHeader)}
              featureFlags={featureFlags}
              onGamePlayingChange={onSubGamePlayingChange}
              onAddQuestion={onAddQuestion}
              onImportQuestions={onImportQuestions}
              onEarnRewards={onEarnRewards}
              onRedeemReward={onRedeemReward}
              onEquipCosmetic={onEquipCosmetic}
              onReviewRedemption={onReviewRedemption}
              onCreateCustomReward={onCreateCustomReward}
              onExit={onExitGame}
            />
          </div>
        )}

        {activeGameView === '1v1_arena' && (
          <div className="h-full w-full overflow-hidden flex flex-col bg-[#09090B]">
            <EduBattleGameView
              questions={questions}
              playerScores={playerScores}
              rewardItems={rewardItems}
              rewardRedemptions={rewardRedemptions}
              currentUser={currentUser}
              lang={lang}
              initialSubTab="arena"
              isMobileMode={true}
              featureFlags={featureFlags}
              onAddQuestion={onAddQuestion}
              onImportQuestions={onImportQuestions}
              onEarnRewards={onEarnRewards}
              onRedeemReward={onRedeemReward}
              onEquipCosmetic={onEquipCosmetic}
              onReviewRedemption={onReviewRedemption}
              onCreateCustomReward={onCreateCustomReward}
              onExit={onExitGame}
            />
          </div>
        )}

        {activeGameView === 'boss_raid' && (
          <div className="h-full w-full overflow-hidden flex flex-col bg-[#09090B]">
            <CoopBossRaidView
              questions={questions}
              lang={lang}
              currentRole={currentRole}
              currentUserName={currentUser?.fullNameTh || currentUser?.fullNameEn || 'นักเรียน'}
              schoolId={activeSchool.id}
              currentUser={currentUser}
              onEarnRewards={onEarnRewards}
              onExit={onExitGame}
            />
          </div>
        )}

        {activeGameView === 'subject_labs' && (
          <div className="h-full w-full overflow-hidden flex flex-col">
            <SubjectLabSimulationView
              currentUserRole={currentRole}
              currentUserName={currentUser?.fullNameTh || currentUser?.fullNameEn || 'นักเรียน'}
              schoolId={activeSchool.id}
              userId={currentUser?.id}
              studentId={currentUser?.studentRecordId}
              lang={lang}
              onEarnRewards={onEarnRewards}
              onBackToGames={onExitGame}
            />
          </div>
        )}

        {activeGameView === 'hall_of_fame' && (
          <div className="h-full w-full overflow-y-auto flex flex-col bg-slate-950 p-2 sm:p-4">
            <HallOfFame3DView
              lang={lang}
              school={activeSchool}
              students={linkedStudents}
              portfolioItems={portfolioItems}
              playerScores={playerScores}
              currentUser={currentUser}
              onOpenPortfolio={onOpenPortfolio}
              onExit={onExitGame}
            />
          </div>
        )}
        </Suspense>
      </ViewErrorBoundary>
      </div>
    </div>
  );
};
