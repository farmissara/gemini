import React, { useState } from 'react';
import {
  Award,
  ChevronRight,
  Coins,
  Compass,
  Flame,
  FlaskConical,
  Gamepad2,
  GitBranch,
  Grid2x2,
  Radio,
  Rocket,
  ShoppingBag,
  SpellCheck2,
  Sprout,
  Swords,
  Trophy,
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
import townMapImg from '../../assets/images/life_city_town_map_1795925991544.jpg';
import spaceDioramaImg from '../../assets/images/world_meteor_space_diorama_1795935055382.jpg';
import academyBoardImg from '../../assets/images/world_memory_academy_table_1795935056208.jpg';
import skyLibraryImg from '../../assets/images/world_word_library_sanctuary_1795935056175.jpg';
import clockworkTowerImg from '../../assets/images/world_chronosort_clockwork_1795935056383.jpg';
import bossCitadelImg from '../../assets/images/world_boss_citadel_arena_1795935056410.jpg';
import duelColosseumImg from '../../assets/images/world_duel_colosseum_stage_1795935057569.jpg';
import featureEduArenaImg from '../../assets/images/feature_eduarena_game_learning_1793951856246.jpg';
import featureSmartLmsImg from '../../assets/images/feature_smart_lms_classroom_1793951856137.jpg';
import type { NavTab } from '../../components/layout/Sidebar';
import { ViewErrorBoundary } from '../../components/common/ViewErrorBoundary';
import { EduBattleGameView, type EduGameSubTab } from '../../views/EduBattleGameView';
import { EduBattleRoyale3DView } from '../../views/EduBattleRoyale3DView';
import { CoopBossRaidView } from '../../views/CoopBossRaidView';
import { SubjectLabSimulationView } from '../../views/SubjectLabSimulationView';
import { HallOfFame3DView } from '../../views/HallOfFame3DView';
import { SchoolFarmGameView } from '../../views/SchoolFarmGameView';
import { CityJobBoardAndQuestsWidget } from '../../components/games/CityJobBoardAndQuestsWidget';
import type { CityDistrictId } from '../../lib/lifeCityEngine';
import type { ActiveGameView, MobileTab } from './types';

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
  students = [],
  currentRole,
  lang,
  currentScore,
  playerScoresCount,
  canOpenCareerQuest,
  featureFlags,
  isModuleEnabled,
  openArcadeSubTab,
  onEarnRewards,
  onOpenLifeCityDistrict,
  setActiveGameView,
  setActiveTab,
}) => {
  const [mobileGameCategory, setMobileGameCategory] = useState<'all' | 'arcade' | 'battle' | 'lab'>('all');

  const mobileGamesList: {
    id: string;
    category: 'arcade' | 'battle' | 'lab';
    title: string;
    subtitle: string;
    tag: string;
    imageUrl: string;
    iconBg: string;
    iconText: string;
    icon: React.ComponentType<{ className?: string }>;
    enabled: boolean;
    onLaunch: () => void;
  }[] = (
    [
      {
        id: 'meteor_blaster',
        category: 'arcade' as const,
        title: 'Meteor Blaster',
        subtitle: 'ยิงอุกกาบาตสมการ',
        tag: 'คณิต · ฟิสิกส์',
        imageUrl: spaceDioramaImg,
        iconBg: 'bg-cyan-500/20 border border-cyan-400/35',
        iconText: 'text-cyan-300',
        icon: Rocket,
        enabled: isModuleEnabled('games') && isGameEnabledByFeatureFlags('meteor_blaster', featureFlags, currentRole),
        onLaunch: () => openArcadeSubTab('meteor_blaster'),
      },
      {
        id: 'concept_match',
        category: 'arcade' as const,
        title: 'Match & Memory',
        subtitle: 'จับคู่ & พลิกการ์ด 3 มิติ',
        tag: '8 กลุ่มสาระ',
        imageUrl: academyBoardImg,
        iconBg: 'bg-violet-500/20 border border-violet-400/35',
        iconText: 'text-violet-300',
        icon: Grid2x2,
        enabled: isModuleEnabled('games') && isGameEnabledByFeatureFlags('concept_match', featureFlags, currentRole),
        onLaunch: () => openArcadeSubTab('concept_match'),
      },
      {
        id: 'word_builder',
        category: 'arcade' as const,
        title: 'Word Builder',
        subtitle: 'แท่นสลักคำวิหารลอยฟ้า',
        tag: 'อังกฤษ · วิทย์',
        imageUrl: skyLibraryImg,
        iconBg: 'bg-amber-500/20 border border-amber-400/35',
        iconText: 'text-amber-300',
        icon: SpellCheck2,
        enabled: isModuleEnabled('games') && isGameEnabledByFeatureFlags('word_builder', featureFlags, currentRole),
        onLaunch: () => openArcadeSubTab('word_builder'),
      },
      {
        id: 'chrono_sort',
        category: 'arcade' as const,
        title: 'ChronoSort',
        subtitle: 'สายพาน 3 มิติ & หอคอย',
        tag: 'ตรรกะ · สังคม',
        imageUrl: clockworkTowerImg,
        iconBg: 'bg-emerald-500/20 border border-emerald-400/35',
        iconText: 'text-emerald-300',
        icon: GitBranch,
        enabled: isModuleEnabled('games') && isGameEnabledByFeatureFlags('chrono_sort', featureFlags, currentRole),
        onLaunch: () => openArcadeSubTab('chrono_sort'),
      },
      {
        id: '1v1_arena',
        category: 'battle' as const,
        title: '1v1 Speed Duel',
        subtitle: 'ดวลโคลอสเซียมลอยฟ้า',
        tag: '50/50 · โล่',
        imageUrl: duelColosseumImg,
        iconBg: 'bg-rose-500/20 border border-rose-400/35',
        iconText: 'text-rose-300',
        icon: Swords,
        enabled: isModuleEnabled('games') && isGameEnabledByFeatureFlags('arena_1v1', featureFlags, currentRole),
        onLaunch: () => openArcadeSubTab('arena'),
      },
      {
        id: 'battle_royale_3d',
        category: 'battle' as const,
        title: '3D Battle Royale',
        subtitle: 'ล่าหีบสมบัติเกาะ 3 มิติ',
        tag: '3D EXPLORE',
        imageUrl: featureEduArenaImg,
        iconBg: 'bg-indigo-500/20 border border-indigo-400/35',
        iconText: 'text-indigo-300',
        icon: Gamepad2,
        enabled: isModuleEnabled('games') && isGameEnabledByFeatureFlags('battle_royale_3d', featureFlags, currentRole),
        onLaunch: () => setActiveGameView('battle_royale_3d'),
      },
      {
        id: 'boss_raid',
        category: 'battle' as const,
        title: 'Co-op Boss Raid',
        subtitle: 'ศึกป้อมปราการบอส',
        tag: 'COMBO DMG',
        imageUrl: bossCitadelImg,
        iconBg: 'bg-orange-500/20 border border-orange-400/35',
        iconText: 'text-orange-300',
        icon: Flame,
        enabled: isModuleEnabled('boss_raid') && isGameEnabledByFeatureFlags('boss_raid', featureFlags, currentRole),
        onLaunch: () => setActiveGameView('boss_raid'),
      },
      {
        id: 'subject_labs',
        category: 'lab' as const,
        title: 'Subject Labs',
        subtitle: 'ทดลองเคมี ฟิสิกส์ โค้ด',
        tag: '6D LAB',
        imageUrl: featureSmartLmsImg,
        iconBg: 'bg-sky-500/20 border border-sky-400/35',
        iconText: 'text-sky-300',
        icon: FlaskConical,
        enabled: isModuleEnabled('subject_labs') && isGameEnabledByFeatureFlags('subject_labs', featureFlags, currentRole),
        onLaunch: () => setActiveGameView('subject_labs'),
      },
    ]
  ).filter((g) => g.enabled);

  const filteredMobileGames =
    mobileGameCategory === 'all'
      ? mobileGamesList
      : mobileGamesList.filter((g) => g.category === mobileGameCategory);

  const playerLv = Math.floor(currentScore.exp / 500) + 1;

  return (
    <div className="animate-in fade-in duration-200 space-y-4 pb-6">
      {/* Sleek Gen Z Arcade Hero Banner */}
      <section className="relative rounded-3xl overflow-hidden bg-[#09090B] border border-zinc-800 min-h-[148px] flex flex-col justify-end">
        <img
          src={arcadeBannerImg}
          alt={lang === 'th' ? 'ศูนย์เกมความรู้' : 'Learning Arcade'}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-55"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#09090B] via-[#09090B]/70 to-transparent"
        />
        <div className="relative z-10 p-4 space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs font-mono font-black tabular-nums">
            <span className="text-amber-400">
              LV.{playerLv}
              {(currentScore.dailyStreak || 0) > 0 ? ` · 🔥 ${currentScore.dailyStreak} วัน` : ' ARCADE'}
            </span>
            <div className="flex items-center gap-2.5">
              <span className="text-amber-300 flex items-center gap-1">
                <Flame className="w-3.5 h-3.5 fill-current" />
                {currentScore.exp.toLocaleString()}
              </span>
              <span className="text-cyan-300 flex items-center gap-1">
                <Coins className="w-3.5 h-3.5" />
                {currentScore.gems}
              </span>
            </div>
          </div>
          <h2 className="text-lg font-black text-white tracking-tight">
            {lang === 'th' ? 'กดแล้วเล่นได้ทันที' : 'Tap & Play Instantly'}
          </h2>
        </div>
      </section>

      {/* Featured Life City & School Farm Card */}
      {isModuleEnabled('school_farm') && isGameEnabledByFeatureFlags('school_farm', featureFlags, currentRole) && (
        <>
          <button
            type="button"
            onClick={() =>
              onOpenLifeCityDistrict ? onOpenLifeCityDistrict() : setActiveGameView('school_farm')
            }
            className="relative w-full p-3.5 rounded-2xl overflow-hidden bg-[#09090B] border border-emerald-500/45 hover:border-emerald-400 text-left flex items-center justify-between gap-3 transition active:scale-[0.98] cursor-pointer"
          >
            <img
              src={townMapImg}
              alt="เมืองจำลองชุมชน"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover opacity-20"
            />
            <div className="relative z-10 flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
                <Sprout className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-mono font-bold text-emerald-300 uppercase tracking-wider">
                  Life City Sim & Career Farm
                </p>
                <h3 className="text-sm font-black text-white truncate">
                  {lang === 'th' ? 'เมืองจำลองชุมชน & ฟาร์มอาชีพ' : 'Life City & Career Farm'}
                </h3>
                <p className="text-[11px] text-zinc-300 truncate">
                  {lang === 'th'
                    ? 'เลือกอาชีพ ร้านค้า บริษัท ตลาด ธนาคาร โรงพยาบาล ตำรวจ วัด & บ้าน EV'
                    : 'Choose careers, shops, companies, market, bank, hospital, police & temple'}
                </p>
              </div>
            </div>
            <ChevronRight className="relative z-10 w-5 h-5 text-emerald-400 shrink-0" />
          </button>

          <CityJobBoardAndQuestsWidget
            compact
            schoolId={schoolId}
            currentUser={currentUser}
            students={students}
            lang={lang}
            onEarnRewards={onEarnRewards}
            onOpenCityDistrict={(district) => {
              if (onOpenLifeCityDistrict) {
                onOpenLifeCityDistrict(district);
              } else {
                setActiveGameView('school_farm');
              }
            }}
          />
        </>
      )}

      {/* Featured 1-Tap Live Classroom 6-Digit PIN Card */}
      {isModuleEnabled('games') && isGameEnabledByFeatureFlags('live_room', featureFlags, currentRole) && (
        <button
          type="button"
          onClick={() => openArcadeSubTab('live_room')}
          className="w-full p-3.5 rounded-2xl bg-[#09090B] border border-rose-500/45 hover:border-rose-400 text-left flex items-center justify-between gap-3 transition active:scale-[0.98] cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-rose-500/20 text-rose-400 flex items-center justify-center shrink-0">
              <Radio className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-mono font-bold text-rose-300 uppercase tracking-wider">
                Live PIN · 6 หลัก
              </p>
              <h3 className="text-sm font-black text-white truncate">ห้องแข่งสดทั้งห้อง (Quiz & Boss)</h3>
              <p className="text-[11px] text-zinc-400 truncate">
                {currentRole === 'student'
                  ? 'กรอกรหัส PIN 6 หลักแข่งสดกับเพื่อน'
                  : 'เปิดห้องสร้างรหัส PIN 6 หลักขึ้นจอ'}
              </p>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-rose-400 shrink-0" />
        </button>
      )}

      {canOpenCareerQuest && (
        <button
          type="button"
          onClick={() => setActiveTab('career_quest')}
          className="w-full p-3.5 rounded-2xl bg-[#09090B] border border-violet-500/45 hover:border-violet-400 text-left flex items-center justify-between gap-3 transition active:scale-[0.98] cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-violet-500/20 text-violet-300 flex items-center justify-center shrink-0">
              <Compass className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-mono font-bold text-violet-300 uppercase tracking-wider">
                Career Quest AI
              </p>
              <h3 className="text-sm font-black text-white truncate">
                {lang === 'th' ? 'เส้นทางสู่อาชีพในฝัน & Role-Play' : 'Career Quest AI'}
              </h3>
              <p className="text-[11px] text-zinc-400 truncate">
                {lang === 'th'
                  ? 'Vibe Quiz 5 ข้อ · เช็กพลังความพร้อมจากเกรดจริง'
                  : '5-question quiz & real-grade readiness'}
              </p>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-violet-400 shrink-0" />
        </button>
      )}

      {/* Category Filter Strip */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        {(
          [
            { id: 'all', label: `ทั้งหมด (${mobileGamesList.length})` },
            { id: 'arcade', label: 'Arcade ไวๆ' },
            { id: 'battle', label: 'ดวล & 3D' },
            { id: 'lab', label: 'แล็บจำลอง' },
          ] as const
        ).map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setMobileGameCategory(cat.id)}
            className={`min-h-[38px] px-3.5 rounded-xl text-xs font-bold shrink-0 transition cursor-pointer ${
              mobileGameCategory === cat.id
                ? 'bg-zinc-900 dark:bg-amber-400 text-white dark:text-zinc-950'
                : 'bg-[var(--color-card)] border border-[var(--color-border)] text-[var(--color-text-muted)]'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Direct 1-Tap 3D World Portal 2-Column Game Grid */}
      <div className="grid grid-cols-2 gap-3">
        {filteredMobileGames.map((game) => {
          const Icon = game.icon;
          return (
            <button
              key={game.id}
              type="button"
              onClick={game.onLaunch}
              className="group rounded-2xl overflow-hidden bg-slate-950 border border-white/10 border-b-4 border-b-black hover:border-cyan-400/50 text-left flex flex-col justify-between transition active:translate-y-[2px] cursor-pointer shadow-lg"
            >
              <div className="relative aspect-video w-full overflow-hidden bg-gradient-to-br from-slate-800 via-slate-900 to-indigo-950">
                <img
                  src={game.imageUrl}
                  alt={game.title}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-105"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/35 to-transparent"
                />
                <div
                  className={`absolute top-2 left-2 w-8 h-8 rounded-xl backdrop-blur-md ${game.iconBg} ${game.iconText} flex items-center justify-center shrink-0`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <span className="absolute bottom-1.5 right-2.5 text-[9px] font-mono font-bold text-slate-200 leading-tight">
                  {game.tag}
                </span>
              </div>
              <div className="p-3">
                <h3 className="font-black text-xs sm:text-sm text-white leading-snug tracking-tight truncate">
                  {game.title}
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-1">{game.subtitle}</p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Clean Compact Utility Row: Leaderboard, Shop & Hall of Fame */}
      <div className="grid grid-cols-3 gap-2 pt-1">
        {isModuleEnabled('games') && (
          <>
            <button
              type="button"
              onClick={() => openArcadeSubTab('leaderboard')}
              className="min-h-[54px] px-2.5 py-2.5 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] text-left flex items-center gap-2 transition active:scale-[0.98] cursor-pointer"
            >
              <div className="w-8 h-8 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                <Trophy className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-black text-[var(--color-text-title)] truncate">อันดับ</p>
                <p className="text-[10px] text-[var(--color-text-muted)] font-mono truncate">
                  {playerScoresCount} คน
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => openArcadeSubTab('shop')}
              className="min-h-[54px] px-2.5 py-2.5 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] text-left flex items-center gap-2 transition active:scale-[0.98] cursor-pointer"
            >
              <div className="w-8 h-8 rounded-xl bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 flex items-center justify-center shrink-0">
                <ShoppingBag className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-black text-[var(--color-text-title)] truncate">แลกของ</p>
                <p className="text-[10px] text-[var(--color-text-muted)] font-mono truncate">
                  {currentScore.gems} G
                </p>
              </div>
            </button>
          </>
        )}

        {isModuleEnabled('hall_of_fame') && (
          <button
            type="button"
            onClick={() => setActiveGameView('hall_of_fame')}
            className="min-h-[54px] px-2.5 py-2.5 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] text-left flex items-center gap-2 transition active:scale-[0.98] cursor-pointer"
          >
            <div className="w-8 h-8 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <Award className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-black text-[var(--color-text-title)] truncate">เกียรติยศ</p>
              <p className="text-[10px] text-[var(--color-text-muted)] truncate">ถ้วย 3D</p>
            </div>
          </button>
        )}
      </div>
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
  onExitGame: () => void;
  onOpenPortfolio: () => void;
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
  onExitGame,
  onOpenPortfolio,
}) => {
  return (
    <div className="game-immersive-root fixed inset-0 z-50 bg-[#09090B] w-full h-dvh flex flex-col overflow-hidden animate-in fade-in duration-200">
      <ViewErrorBoundary
        resetKey={`game:${activeGameView}:${arcadeInitialSubTab}`}
        lang={lang}
        viewName={`mobile-game:${activeGameView}`}
        onBackHome={onExitGame}
      >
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
              students={students.length > 0 ? students : linkedStudents}
              lang={lang}
              initialSubTab={arcadeInitialSubTab}
              isMobileMode={true}
              featureFlags={featureFlags}
              onAddQuestion={onAddQuestion}
              onImportQuestions={onImportQuestions}
              onEarnRewards={onEarnRewards}
              onRedeemReward={onRedeemReward}
              onEquipCosmetic={onEquipCosmetic}
              onReviewRedemption={onReviewRedemption}
              onCreateCustomReward={onCreateCustomReward}
              onOpenLifeCity={onOpenLifeCityDistrict}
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
      </ViewErrorBoundary>
    </div>
  );
};
