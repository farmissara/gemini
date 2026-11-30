import React, { Suspense, useMemo } from 'react';
import {
  ChevronRight,
  Coins,
  Compass,
  Gem,
  Radio,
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
  const canOpenSchoolFarm =
    isModuleEnabled('school_farm') &&
    isGameEnabledByFeatureFlags('school_farm', featureFlags, currentRole);
  const canOpenLifeTown = canOpenIsland || canOpenSchoolFarm;
  const isTeacherOrAdmin = ['teacher', 'admin', 'super_admin'].includes(currentRole);

  const handleEnterLifeTown = () => {
    if (canOpenSchoolFarm && onOpenLifeCityDistrict) {
      onOpenLifeCityDistrict();
      return;
    }
    if (canOpenIsland) {
      openArcadeSubTab('hub');
      return;
    }
    if (onOpenLifeCityDistrict) {
      onOpenLifeCityDistrict();
    } else {
      setActiveGameView('school_farm');
    }
  };

  return (
    <div className="animate-in fade-in duration-200 space-y-3 pb-4">
      {/* Compact Unboxed Live Game Status Summary */}
      <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-3.5 shadow-xs space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-xs font-black text-indigo-600 dark:text-indigo-400 font-mono tabular-nums shrink-0">
              Lv.{farmSummary.level}
            </span>
            <span className="text-[var(--color-text-muted)]" aria-hidden="true">·</span>
            <span className="text-xs font-bold text-[var(--color-text-title)] truncate">
              {currentUser?.fullNameTh || currentUser?.fullNameEn || 'โปรไฟล์เมือง'}
            </span>
          </div>
          <div className="flex items-center gap-3 text-xs font-mono font-bold tabular-nums shrink-0">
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
        <div className="grid grid-cols-3 divide-x divide-[var(--color-border)] pt-1 border-t border-[var(--color-border)] text-center">
          <div className="px-2">
            <p className="text-[10px] text-[var(--color-text-muted)]">สวนพร้อมเก็บ</p>
            <p className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400 font-mono tabular-nums mt-0.5">
              {farmSummary.readyCrops} แปลง
            </p>
          </div>
          <div className="px-2">
            <p className="text-[10px] text-[var(--color-text-muted)]">รอส่งน้ำ</p>
            <p className="text-xs font-extrabold text-sky-600 dark:text-sky-400 font-mono tabular-nums mt-0.5">
              {farmSummary.unwateredCrops} แปลง
            </p>
          </div>
          <div className="px-2">
            <p className="text-[10px] text-[var(--color-text-muted)]">คาเฟ่ในบ้าน</p>
            <p className="text-xs font-extrabold text-amber-600 dark:text-amber-400 font-mono tabular-nums mt-0.5">
              {farmSummary.cafeOrders} ออเดอร์
            </p>
          </div>
        </div>
      </div>

      {/* Role-Specific Guide */}
      {isTeacherOrAdmin ? (
        <button
          type="button"
          onClick={() =>
            onOpenLifeCityDistrict ? onOpenLifeCityDistrict('community') : openArcadeSubTab('hub')
          }
          className="w-full rounded-2xl border border-indigo-500/30 bg-indigo-500/8 dark:bg-indigo-950/35 p-3 flex items-center justify-between gap-2.5 text-left cursor-pointer hover:brightness-[0.98] transition"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
              <Users className="w-4.5 h-4.5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-black text-[var(--color-text-title)] truncate">
                {lang === 'th' ? 'โหมดคุณครู · ที่ปรึกษา LifeTown 3D' : 'Teacher Mentor · LifeTown 3D'}
              </p>
              <p className="text-[11px] text-[var(--color-text-muted)] truncate">
                {lang === 'th'
                  ? 'แตะเพื่อดูอันดับความขยันของนักเรียนและเยี่ยมชมบ้าน'
                  : 'Tap to inspect student rankings & visit homes'}
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-indigo-500 shrink-0" />
        </button>
      ) : (
        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] px-3 py-2 flex items-center justify-between gap-2 text-[11px] text-[var(--color-text-muted)]">
          <span>1. เช็คชื่อ/ส่งงานรับน้ำ</span>
          <span aria-hidden="true">·</span>
          <span>2. เข้าบ้านแต่งห้อง & ปลูกผัก</span>
          <span aria-hidden="true">·</span>
          <span>3. ลุยอาชีพในเมือง</span>
        </div>
      )}

      {/* Single Unified LifeTown 3D Portal (Enters Main City Directly) */}
      {canOpenLifeTown && (
        <button
          type="button"
          onClick={handleEnterLifeTown}
          className="relative w-full rounded-3xl overflow-hidden bg-[#09090B] border border-indigo-500/45 hover:border-amber-400 min-h-[240px] flex flex-col justify-between text-left transition active:scale-[0.985] cursor-pointer shadow-xl"
        >
          <img
            src={canOpenIsland ? arcadeBannerImg : farmBannerImg}
            alt="LifeTown 3D"
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-center opacity-55"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#09090B] via-[#09090B]/65 to-[#09090B]/25"
          />

          <div className="relative z-10 p-4 flex items-center justify-between gap-2 text-xs font-mono font-bold text-amber-300 tabular-nums">
            <span>
              Lv.{farmSummary.level}
              {(currentScore.dailyStreak || 0) > 0 ? ` · ต่อเนื่อง ${currentScore.dailyStreak} วัน` : ''}
            </span>
          </div>

          <div className="relative z-10 p-4 space-y-3 w-full">
            <div className="min-w-0">
              <h2 className="text-xl font-black text-white tracking-tight">
                LifeTown 3D
              </h2>
              <p className="text-xs text-slate-200 mt-1 leading-relaxed">
                {lang === 'th'
                  ? 'เข้าเมืองจำลองชีวิตที่มีบ้านของคุณอยู่ใจกลางย่าน แตะที่บ้านเพื่อเข้าแต่งห้อง 3D ทำฟาร์มหลังบ้าน และออกสำรวจเมือง'
                  : 'Enter the 3D city where your home and backyard farm live alongside 16 careers and town districts'}
              </p>
            </div>
            <div className="w-full h-11 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 text-sm font-black flex items-center justify-center gap-1.5 shadow-lg">
              <span>{lang === 'th' ? 'เข้าสู่เมือง LifeTown 3D' : 'Enter LifeTown 3D'}</span>
              <ChevronRight className="w-4 h-4" />
            </div>
          </div>
        </button>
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
