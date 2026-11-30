import React, { Suspense } from 'react';
import {
  ChevronRight,
  Coins,
  Flame,
  Radio,
  Sparkles,
  Sprout,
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
import arcadeBannerImg from '../../assets/images/edu_arcade_hero_1795925992529.jpg';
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
  currentRole,
  lang,
  currentScore,
  featureFlags,
  isModuleEnabled,
  openArcadeSubTab,
  setActiveGameView,
}) => {
  const playerLv = Math.floor(currentScore.exp / 500) + 1;
  const canOpenIsland = isModuleEnabled('games');
  const canOpenLivePin = canOpenIsland && isGameEnabledByFeatureFlags('live_room', featureFlags, currentRole);
  const canOpenFarmFallback =
    !canOpenIsland &&
    isModuleEnabled('school_farm') &&
    isGameEnabledByFeatureFlags('school_farm', featureFlags, currentRole);

  return (
    <div className="animate-in fade-in duration-200 space-y-3 pb-6">
      {/* Unified 1-Tap GeminIsland 3D World Portal */}
      {canOpenIsland && (
        <button
          type="button"
          onClick={() => openArcadeSubTab('hub')}
          className="relative w-full rounded-3xl overflow-hidden bg-[#09090B] border border-indigo-500/50 hover:border-cyan-400 min-h-[240px] flex flex-col justify-between text-left transition active:scale-[0.985] cursor-pointer shadow-xl"
        >
          <img
            src={arcadeBannerImg}
            alt={lang === 'th' ? 'เมืองจำลองชีวิต LifeTown 3D' : 'LifeTown 3D'}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-center opacity-60"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#09090B] via-[#09090B]/70 to-[#09090B]/35"
          />

          <div className="relative z-10 p-4 flex items-center justify-between gap-2 text-xs font-mono font-black tabular-nums">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-950/80 border border-cyan-400/35 text-cyan-300">
              <Sparkles className="w-3.5 h-3.5" />
              LV.{playerLv}
              {(currentScore.dailyStreak || 0) > 0 ? ` · ${currentScore.dailyStreak} วัน` : ''}
            </span>
            <div className="flex items-center gap-2 px-2.5 py-1 rounded-xl bg-slate-950/80 border border-white/10">
              <span className="text-amber-300 flex items-center gap-1">
                <Flame className="w-3.5 h-3.5 fill-current" />
                {currentScore.exp.toLocaleString()}
              </span>
              <span className="text-slate-600">·</span>
              <span className="text-cyan-300 flex items-center gap-1">
                <Coins className="w-3.5 h-3.5" />
                {currentScore.gems}
              </span>
            </div>
          </div>

          <div className="relative z-10 p-4 space-y-3 w-full">
            <div className="min-w-0">
              <h2 className="text-xl font-black text-white tracking-tight">
                {lang === 'th' ? 'เมืองจำลองชีวิต LifeTown 3D' : 'LifeTown 3D'}
              </h2>
              <p className="text-xs text-slate-200 mt-1 leading-relaxed">
                {lang === 'th'
                  ? 'สร้างเมือง Town-to-City ลากถนน ทดลองใช้ชีวิตจริง จัดการบิล-ความเครียด ฟาร์ม 3D และเกมส์การเรียนรู้ครบในที่เดียว'
                  : 'Cozy Voxel Town-to-City with real-life survival, 3D farm, careers & mini-games'}
              </p>
            </div>
            <div className="w-full h-11 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-black flex items-center justify-center gap-1.5 shadow-lg shadow-indigo-600/30">
              <span>{lang === 'th' ? 'เข้าสู่เมืองชีวิต 3D ทันที' : 'Enter LifeTown 3D'}</span>
              <ChevronRight className="w-4 h-4" />
            </div>
          </div>
        </button>
      )}

      {/* Fallback when only school_farm is enabled */}
      {canOpenFarmFallback && (
        <button
          type="button"
          onClick={() => setActiveGameView('school_farm')}
          className="w-full p-4 rounded-3xl bg-emerald-950 border border-emerald-500/45 text-left flex items-center justify-between gap-3 transition active:scale-[0.985] cursor-pointer shadow-lg"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-emerald-500/20 text-emerald-300 flex items-center justify-center shrink-0">
              <Sprout className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-black text-white truncate">
                {lang === 'th' ? 'เข้าสู่ฟาร์ม 3D & เมืองอาชีพ' : 'Enter 3D Farm & City'}
              </h2>
              <p className="text-xs text-emerald-200/80 truncate">
                {lang === 'th' ? 'ปลูกพืช ผลิตสินค้า และพัฒนาเมืองอาชีพ' : 'Grow crops & build career town'}
              </p>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-emerald-300 shrink-0" />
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
