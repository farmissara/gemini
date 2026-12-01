import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpCircle,
  Award,
  Backpack,
  Blocks,
  Briefcase,
  Building2,
  Car,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Coins,
  Compass,
  Crown,
  Eye,
  EyeOff,
  Flame,
  Footprints,
  Gamepad2,
  Gift,
  HandHeart,
  Heart,
  HeartPulse,
  HelpCircle,
  Home,
  LayoutGrid,
  Lock,
  LogOut,
  MapPin,
  Moon,
  MoreHorizontal,
  MoreVertical,
  Music,
  Palette,
  PartyPopper,
  Plus,
  Radio,
  RotateCw,
  Route,
  ShieldAlert,
  Shirt,
  ShoppingBag,
  SkipForward,
  Smartphone,
  Sparkles,
  Sprout,
  Store,
  Sun,
  Trash2,
  Trophy,
  Undo2,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import type {
  AppLanguage,
  AttendanceRecord,
  AuthUser,
  BehaviorRecord,
  PlayerScore,
  RewardItem,
  RewardRedemptionRequest,
  SchoolFeatureFlags,
  Student,
  QuizQuestion,
  TimetableSlot,
} from '../../../types';
import { sendEduVerseNotification } from '../../../lib/pushNotifications';
import {
  CityGovernanceAndSeasonsModal,
  type GovernanceModalTab,
} from '../CityGovernanceAndSeasonsModal';
import { isGameEnabledByFeatureFlags } from '../../../lib/schoolFeatureFlags';
import {
  applyCityAccountAction,
  readCityAccountBundle,
} from '../../../lib/cityAccountSync';
import {
  CAMPUS_DATA_UPDATED_EVENT,
  hydrateCampusDataFromSupabase,
  loadDreamTownFromStore,
  loadLifeCityStateFromStore,
  saveLifeCityStateToStore,
  saveSchoolFarmState,
  executeLifeCityEconomyAction,
} from '../../../lib/campusDataStore';
import {
  CAREER_QUEST_UPDATED_EVENT,
  getCareerGameAlignmentForUser,
} from '../../../lib/careerGameBridge';
import { farmAudio } from '../../../lib/farmAudioEngine';
import { emitAppToast } from '../../common/ToastProvider';
import { getProfileFrame, triggerHaptic } from '../../../lib/arcadeStore';
import {
  buySeedPack,
  CROP_MAP,
  getTownLevelFromXp,
  type CropId,
  type SchoolFarmState,
} from '../../../lib/schoolFarmEngine';
import {
  addTownRoadStroke,
  advanceCityDay,
  applyFemaleEnterMaleHousePenalty,
  applyMaleEnterFemaleHouseEngagement,
  buildCityLeaderboard,
  calmTownTrafficGhost,
  calculateCityNetWorth,
  CAREER_DEF_MAP,
  checkCrossGenderHouseEntry,
  completeCityGuardianMission,
  CITY_DAILY_QUESTS,
  CITY_MARKET_COMMODITIES,
  CITY_POPULATION_MILESTONES,
  CITY_TIME_OF_DAY_META,
  claimCityPopulationMilestone,
  claimCityQuestReward,
  collectVolunteerTrash,
  completeJobMiniGame,
  computeAcademicCityPerks,
  cycleCityTimeOfDay,
  getActiveCityFestival,
  getBurnoutStatus,
  getCareerRankTitle,
  getCityDailyQuestProgress,
  getCityPrestigeRank,
  getCurrentClockTimeOfDay,
  getDailyBillBreakdown,
  getEngagementFeeForHomeTier,
  getMaxEnergyForState,
  getTownMetrics,
  getVehicleSpeedMultiplier,
  HOME_TIERS,
  ILLNESS_META,
  isCityGuardianMissionAvailable,
  loadAutoTimeOfDaySync,
  maybeTriggerRandomCityThreat,
  normalizeLifeCityState,
  participateCityFestival,
  performTempleAction,
  placeTownBuilding,
  removeLastTownRoad,
  removeTownBuilding,
  resolveCityEventChoice,
  resolvePlayerGender,
  resolveTreasureChestQuiz,
  restructureBankLoans,
  rotateTownBuilding,
  saveAutoTimeOfDaySync,
  selectCityCareer,
  syncCityStateToTimeOfDay,
  TOWN_BUILDING_BLUEPRINTS,
  triggerMultiStepScam,
  triggerScammerEncounter,
  triggerSystemChoiceEvent,
  triggerThiefEncounter,
  upgradeTownBuilding,
  VEHICLE_TIERS,
  visitHospitalAction,
  type StudentAcademicInput,
  type CityActionResult,
  type CityDistrictId,
  type CityLifeEvent,
  type LifeCityState,
  type ThaiHouseTraditionCase,
  type TownBuildingBlueprintId,
} from '../../../lib/lifeCityEngine';
import {
  addDreamShopListing,
  buyOrSelectHouseColor,
  buyOrToggleExteriorDecor,
  buyRoomFurnitureToBag,
  calculateDreamRoomComfort,
  computeSchoolHonorBadge,
  createDefaultDreamTownState,
  fulfillSupplyContract,
  generateTownDeliveryMission,
  hireNeighborGardenHelper,
  isTownWorldStyle,
  listDreamNeighborCards,
  listTownResidentHouses,
  loadDreamTownState,
  markHelpedDreamNeighbor,
  purchaseAndPlaceRoomFurniture,
  removeDreamShopListing,
  removeRoomFurniture,
  ROOM_FURNITURE_CATALOG,
  rotateRoomFurniture,
  saveDreamTownState,
  toggleLikeDreamNeighbor,
  TOWN_SEASON_THEMES,
  unlockAndApplyRoomTheme,
  updateDreamWardrobe,
  updateRoomThemes,
  voteHouseContest,
  type AvatarWardrobeConfig,
  type DreamNeighborCard,
  type DreamShopListing,
  type DreamTownState,
  type ExteriorDecorId,
  type RoomFloorTheme,
  type RoomFurnitureType,
  type RoomWallTheme,
  type TownDeliveryMission,
  type TownResidentHouse,
  type TownSeasonTheme,
  type TownSupplyContract,
} from '../../../lib/dreamTownEngine';
import {
  DAILY_ARCADE_MISSIONS,
  type ArcadeMissionProgress,
  type DailyArcadeMission,
} from '../../../data/arcadeGamesData';
import { LifeCityDistrictPanel, DistrictIcon } from '../LifeCityDistrictPanel';
import {
  GeminIsland3DCanvas,
  type TownInteractionMode,
  type WarpTargetCommand,
} from './GeminIsland3DCanvas';
import {
  districtToLandmarkId,
  ISLAND_LANDMARKS,
  type IslandLandmarkId,
  LANDMARK_MAP,
} from './islandProceduralAssets';
import { buildLandmarkInspectorSpec } from './islandLandmarkSpecs';
import {
  ISLAND_LITTER_SPOTS,
  ISLAND_TREASURE_CHESTS,
  LITTER_SPOT_MAP,
  pickTreasureChestQuestion,
  STRAND_META_MAP,
  TREASURE_CHEST_MAP,
} from './islandActivitiesData';
import { LandmarkInspectorCard } from './LandmarkInspectorCard';
import { SystemPopupShell } from './SystemPopupShell';
import { SystemChoicePopup } from './SystemChoicePopup';
import { TreasureQuizPopup } from './TreasureQuizPopup';
import { ThaiHouseTraditionWarningModal } from './ThaiHouseTraditionWarningModal';
import {
  CityGuardianMissionModal,
  type CityGuardianRole,
} from './CityGuardianMissionModal';
import { DreamTownMenuModal, type DreamMenuTab } from './DreamTownMenuModal';
import { MyHomeHubDrawer } from './MyHomeHubDrawer';
import { CityGameWheelOverlay } from './CityGameWheelOverlay';
import { LearningPassportModal } from './LearningPassportModal';
import { TownMinimapRadar, type PlayerRadarTelemetry } from './TownMinimapRadar';
import { VirtualThumbstick } from './VirtualThumbstick';
import type { DreamRoomGuestProfile } from '../voxel/DreamRoom3DModal';
import { CityJobMiniGameModal } from '../CityJobMiniGameModal';
import { CityUnderworldLotteryModal, type UnderworldLotteryTab } from '../CityUnderworldLotteryModal';
import { CityCrimeEncounterModal } from '../CityCrimeEncounterModal';
import {
  CityPlaybookModal,
  computeNextBestAction,
  computeStarterStepsProgress,
  countReadyFarmCrops,
  LifePathStarterModal,
} from './StarterGuideAndHints';
import {
  enterLandscapeGameMode,
  exitLandscapeGameMode,
  isCompactLandscapeViewport,
  isLandscapeViewport,
  isMobileViewport,
  isTouchDevice,
  subscribeViewportOrientationChange,
} from '../../../lib/screenOrientation';

const EmbeddedGardenWorkspace = lazy(() =>
  import('../../../views/SchoolFarmGameView').then((m) => ({
    default: m.SchoolFarmGameView,
  }))
);

const LazyVoxelEngine = lazy(() =>
  import('../voxel/VoxelEngine').then((m) => ({
    default: m.VoxelEngine,
  }))
);

const LazyDreamRoom3DModal = lazy(() =>
  import('../voxel/DreamRoom3DModal').then((m) => ({
    default: m.DreamRoom3DModal,
  }))
);

export interface IslandArcadeCardDef {
  id:
    | 'meteor_blaster'
    | 'concept_match'
    | 'word_builder'
    | 'chrono_sort'
    | 'arena'
    | 'battle_royale_3d'
    | 'subject_labs';
  category: 'arcade' | 'battle' | 'lab';
  titleTh: string;
  tagEn: string;
  descriptionTh: string;
  strandsTh: string;
  imageUrl: string;
  accentText: string;
  icon: React.ComponentType<{ className?: string }>;
}

export interface GeminIslandHubViewProps {
  currentUser: AuthUser | null;
  schoolId: string;
  students: Student[];
  questions?: QuizQuestion[];
  timetableSlots?: TimetableSlot[];
  attendance?: AttendanceRecord[];
  behaviorRecords?: BehaviorRecord[];
  lang: AppLanguage;
  featureFlags?: SchoolFeatureFlags;
  playerScores?: PlayerScore[];
  rewardItems?: RewardItem[];
  rewardRedemptions?: RewardRedemptionRequest[];
  arcadeCards: IslandArcadeCardDef[];
  isLiveRoomEnabled?: boolean;
  missionProgress?: ArcadeMissionProgress;
  onClaimArcadeMission?: (mission: DailyArcadeMission) => void;
  onLaunchArcadeSubTab?: (
    subTab:
      | 'live_room'
      | 'meteor_blaster'
      | 'concept_match'
      | 'word_builder'
      | 'chrono_sort'
      | 'battle_royale_3d'
      | 'subject_labs'
      | 'arena'
      | 'bank'
      | 'leaderboard'
      | 'shop'
  ) => void;
  onEarnRewards: (userId: string, exp: number, gems: number, isWin: boolean) => void;
  onRedeemReward?: (itemId: string, costGems: number) => void;
  onEquipCosmetic?: (payload: { frameId?: string; title?: string }) => void;
  onReviewRedemption?: (
    requestId: string,
    status: 'approved' | 'rejected',
    teacherNote?: string
  ) => void;
  onCreateCustomReward?: (item: RewardItem) => void;
  onOpenCentralExamHub?: () => void;
  onOpenCareerQuest?: () => void;
  onOpenBossRaid?: () => void;
  onOpenHallOfFame?: () => void;
  onSwitchToFarmPlots?: () => void;
  onExit?: () => void;
  onOpenSchoolLogin?: () => void;
  paused?: boolean;
  hasExternalHud?: boolean;
  initialDistrict?: CityDistrictId;
  externalFarmState?: SchoolFarmState;
  externalCityState?: LifeCityState;
  externalPlayerGems?: number;
  externalApplyCityResult?: (result: CityActionResult) => void;
  externalLandscapeActive?: boolean;
  externalRotated90?: boolean;
  onToggleLandscape?: (enable?: boolean) => void | Promise<void>;
  externalAutoTimeOfDay?: boolean;
  onToggleAutoTimeOfDay?: (enable?: boolean) => void;
  externalSoundMuted?: boolean;
  externalMusicMuted?: boolean;
  onToggleSoundMuted?: () => void;
  onToggleMusicMuted?: () => void;
}

type DrawerMode =
  | 'none'
  | 'district'
  | 'my_home'
  | 'arcade'
  | 'profile'
  | 'school_land'
  | 'dream_plot'
  | 'dream_room'
  | 'dream_menu';
type ProfileSubTab = 'overview' | 'quests' | 'leaderboard' | 'shop';

export const GeminIslandHubView: React.FC<GeminIslandHubViewProps> = ({
  currentUser,
  schoolId,
  students,
  questions = [],
  timetableSlots = [],
  attendance = [],
  behaviorRecords = [],
  lang,
  featureFlags,
  playerScores = [],
  rewardItems = [],
  rewardRedemptions = [],
  arcadeCards,
  isLiveRoomEnabled = true,
  missionProgress,
  onClaimArcadeMission,
  onLaunchArcadeSubTab,
  onEarnRewards,
  onRedeemReward,
  onEquipCosmetic,
  onReviewRedemption,
  onCreateCustomReward,
  onOpenCentralExamHub,
  onOpenCareerQuest,
  onOpenBossRaid,
  onOpenHallOfFame,
  onSwitchToFarmPlots,
  onExit,
  onOpenSchoolLogin,
  paused = false,
  hasExternalHud = false,
  initialDistrict,
  externalFarmState,
  externalCityState,
  externalPlayerGems,
  externalApplyCityResult,
  externalLandscapeActive,
  externalRotated90,
  onToggleLandscape,
  externalAutoTimeOfDay,
  onToggleAutoTimeOfDay,
  externalSoundMuted,
  externalMusicMuted,
  onToggleSoundMuted,
  onToggleMusicMuted,
}) => {
  const effectiveUserId = currentUser?.id || 'temp';
  const effectiveSchoolId = schoolId || currentUser?.schoolId || 'default-school';
  const canManageBank =
    currentUser?.role === 'teacher' ||
    currentUser?.role === 'admin' ||
    currentUser?.role === 'super_admin';

  // Live synced city + farm bundle when not controlled externally by SchoolFarmGameView
  const [internalBundle, setInternalBundle] = useState(() =>
    readCityAccountBundle(effectiveSchoolId, effectiveUserId, currentUser, students)
  );

  const [careerQuestTick, setCareerQuestTick] = useState(0);

  useEffect(() => {
    void hydrateCampusDataFromSupabase(effectiveSchoolId);
  }, [effectiveSchoolId]);

  useEffect(() => {
    const onQuestUpdated = () => setCareerQuestTick((t) => t + 1);
    window.addEventListener(CAREER_QUEST_UPDATED_EVENT, onQuestUpdated);
    return () => window.removeEventListener(CAREER_QUEST_UPDATED_EVENT, onQuestUpdated);
  }, []);

  useEffect(() => {
    if (externalFarmState && externalCityState) return;
    const syncNow = () => {
      setInternalBundle(
        readCityAccountBundle(effectiveSchoolId, effectiveUserId, currentUser, students)
      );
    };
    syncNow();
    window.addEventListener(CAMPUS_DATA_UPDATED_EVENT, syncNow);
    return () => window.removeEventListener(CAMPUS_DATA_UPDATED_EVENT, syncNow);
  }, [
    effectiveSchoolId,
    effectiveUserId,
    currentUser,
    students,
    externalFarmState,
    externalCityState,
  ]);

  const [internalAutoTimeOfDay, setInternalAutoTimeOfDay] = useState<boolean>(() => loadAutoTimeOfDaySync());
  const effectiveAutoTimeOfDay =
    typeof externalAutoTimeOfDay === 'boolean' ? externalAutoTimeOfDay : internalAutoTimeOfDay;

  const farmState = externalFarmState || internalBundle.farmState;
  const rawCityState = externalCityState || internalBundle.cityState;
  const cityState = useMemo(
    () =>
      !externalCityState && effectiveAutoTimeOfDay
        ? syncCityStateToTimeOfDay(rawCityState, getCurrentClockTimeOfDay())
        : rawCityState,
    [externalCityState, effectiveAutoTimeOfDay, rawCityState]
  );
  const lastAdvancedDayRef = useRef<number | null>(null);
  const cityStateRef = useRef(cityState);
  cityStateRef.current = cityState;

  useEffect(() => {
    if (externalCityState || !effectiveAutoTimeOfDay) return;
    const syncClock = () => {
      const clockPeriod = getCurrentClockTimeOfDay();
      const latest = cityStateRef.current;
      if (latest.timeOfDay === clockPeriod && rawCityState.timeOfDay === clockPeriod) return;
      const synced = syncCityStateToTimeOfDay(latest, clockPeriod);
      saveLifeCityStateToStore(effectiveSchoolId, effectiveUserId, synced, synced.studentId);
      setInternalBundle((prev) => ({
        ...prev,
        cityState: syncCityStateToTimeOfDay(prev.cityState, clockPeriod),
      }));
    };
    syncClock();
    const timer = window.setInterval(syncClock, 30_000);
    const onFocusOrVisibility = () => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') {
        syncClock();
      }
    };
    window.addEventListener('focus', onFocusOrVisibility);
    document.addEventListener('visibilitychange', onFocusOrVisibility);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', onFocusOrVisibility);
      document.removeEventListener('visibilitychange', onFocusOrVisibility);
    };
  }, [externalCityState, effectiveAutoTimeOfDay, effectiveSchoolId, effectiveUserId, rawCityState.timeOfDay]);

  const handleToggleAutoTime = useCallback(
    (enable?: boolean) => {
      triggerHaptic('light');
      if (onToggleAutoTimeOfDay) {
        onToggleAutoTimeOfDay(enable);
        return;
      }
      const next = typeof enable === 'boolean' ? enable : !internalAutoTimeOfDay;
      setInternalAutoTimeOfDay(next);
      saveAutoTimeOfDaySync(next);
      if (next) {
        const clockPeriod = getCurrentClockTimeOfDay();
        const synced = syncCityStateToTimeOfDay(cityStateRef.current, clockPeriod);
        saveLifeCityStateToStore(effectiveSchoolId, effectiveUserId, synced, synced.studentId);
        setInternalBundle((prev) => ({
          ...prev,
          cityState: syncCityStateToTimeOfDay(prev.cityState, clockPeriod),
        }));
        if (typeof enable !== 'boolean') {
          emitAppToast({
            tone: 'info',
            title: 'เปิดโหมดกลางวัน-กลางคืนตามเวลาจริง',
            message: `ซิงค์เป็นช่วง "${CITY_TIME_OF_DAY_META[clockPeriod].nameTh}" ตามนาฬิกาเครื่องแล้ว`,
          });
        }
      } else if (typeof enable !== 'boolean') {
        emitAppToast({
          tone: 'info',
          title: 'สลับเป็นกำหนดช่วงเวลาเอง',
          message: 'แตะไอคอนดวงอาทิตย์/พระจันทร์เพื่อสลับช่วงเวลาได้ตามใจ',
        });
      }
    },
    [onToggleAutoTimeOfDay, internalAutoTimeOfDay, effectiveSchoolId, effectiveUserId]
  );

  const handleApplyCityResult = useCallback(
    (res: CityActionResult) => {
      if (externalApplyCityResult) {
        externalApplyCityResult(res);
        return;
      }
      if (!res.ok) {
        triggerHaptic('light');
        farmAudio.playSfx('weed');
        emitAppToast({
          tone: 'warning',
          title: 'ไม่สามารถดำเนินการได้',
          message: res.errorTh || res.messageTh,
        });
        return;
      }
      if (res.economyAction) {
        const actionId =
          typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
            ? crypto.randomUUID()
            : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
        void executeLifeCityEconomyAction(effectiveSchoolId, effectiveUserId, {
          schoolId: effectiveSchoolId,
          actionId,
          actionType: res.economyAction.type,
          payload: res.economyAction.payload,
          expectedRevision: cityState.revision || 1,
        }).then((serverResult) => {
          const serverCity = normalizeLifeCityState(
            serverResult.cityState as Partial<LifeCityState>,
            effectiveSchoolId,
            effectiveUserId,
            students
          );
          const serverFarm = {
            ...farmState,
            ...(serverResult.farmState as Partial<SchoolFarmState>),
            coins: Math.max(0, Number((serverResult.farmState as { coins?: number }).coins || farmState.coins)),
            updatedAt: new Date().toISOString(),
          };
          saveLifeCityStateToStore(
            effectiveSchoolId,
            effectiveUserId,
            serverCity,
            serverCity.studentId
          );
          saveSchoolFarmState(
            effectiveSchoolId,
            effectiveUserId,
            serverFarm,
            serverFarm.studentId
          );
          setInternalBundle((prev) => ({
            ...prev,
            cityState: serverCity,
            farmState: serverFarm,
          }));
          triggerHaptic(res.caughtByPolice ? 'light' : 'success');
          farmAudio.playSfx(res.coinDelta !== 0 ? 'coin' : 'open');
          emitAppToast({
            tone: 'success',
            title: res.messageTh,
            message: 'ยืนยันรายการผ่านเซิร์ฟเวอร์แล้ว',
          });
        }).catch((error) => {
          farmAudio.playSfx('weed');
          emitAppToast({
            tone: 'warning',
            title: 'ส่งรายการไม่สำเร็จ',
            message: error instanceof Error ? error.message : 'บันทึกคำสั่งไว้ในคิวออฟไลน์',
          });
        });
        return;
      }
      const next = applyCityAccountAction({
        schoolId: effectiveSchoolId,
        userId: effectiveUserId,
        currentUser,
        students,
        runAction: () => res,
        onEarnRewards,
      });
      setInternalBundle((prev) => ({
        ...prev,
        cityState: next.cityState,
        farmState: next.farmState,
      }));
      triggerHaptic(res.caughtByPolice ? 'light' : 'success');
      farmAudio.playSfx(res.caughtByPolice ? 'weed' : res.coinDelta !== 0 ? 'coin' : 'open');
      emitAppToast({
        tone: res.caughtByPolice ? 'error' : 'success',
        title: res.messageTh,
        message: res.caughtByPolice
          ? 'ไซเรนตำรวจดังลั่น! ตรวจสอบสถานะในสถานีตำรวจหรือเรือนจำ'
          : 'อัปเดตข้อมูลเมืองและฟาร์มเรียบร้อย',
      });
    },
    [
      externalApplyCityResult,
      effectiveSchoolId,
      effectiveUserId,
      currentUser,
      students,
      cityState,
      farmState,
      onEarnRewards,
    ]
  );

  // Island Navigation, Floating Spatial Inspector & Optional Expanded Drawer State
  const [drawerMode, setDrawerMode] = useState<DrawerMode>(() =>
    initialDistrict === 'lifestyle' ? 'my_home' : 'none'
  );
  const [inspectedLandmarkId, setInspectedLandmarkId] = useState<IslandLandmarkId | null>(() =>
    initialDistrict && initialDistrict !== 'overview' && initialDistrict !== 'lifestyle'
      ? districtToLandmarkId(initialDistrict)
      : null
  );
  const [activeDistrict, setActiveDistrict] = useState<Exclude<CityDistrictId, 'overview'>>(
    () =>
      initialDistrict && initialDistrict !== 'overview'
        ? initialDistrict === 'city_hall'
          ? 'job_board'
          : initialDistrict
        : 'community'
  );
  const [selectedLandmarkId, setSelectedLandmarkId] = useState<IslandLandmarkId | null>(() =>
    initialDistrict && initialDistrict !== 'overview'
      ? districtToLandmarkId(initialDistrict)
      : null
  );
  const [nearbyLandmarkId, setNearbyLandmarkId] = useState<IslandLandmarkId | null>(null);
  const [warpTarget, setWarpTarget] = useState<WarpTargetCommand | null>(null);
  const [profileSubTab, setProfileSubTab] = useState<ProfileSubTab>('overview');
  const [dreamMenuInitialTab, setDreamMenuInitialTab] = useState<DreamMenuTab>('dream');
  const [visitingNeighbor, setVisitingNeighbor] = useState<DreamNeighborCard | null>(null);
  const [visitingRoomNeighbor, setVisitingRoomNeighbor] = useState<TownResidentHouse | null>(null);
  const [inspectedResidentId, setInspectedResidentId] = useState<string | null>(null);
  const [pendingTraditionEntry, setPendingTraditionEntry] = useState<{
    mode: 'dream_room' | 'dream_plot';
    resident: TownResidentHouse;
    neighborCard?: DreamNeighborCard;
    traditionCase: ThaiHouseTraditionCase;
    feeCoins: number;
  } | null>(null);
  const [communityTabOverride, setCommunityTabOverride] = useState<
    'leaderboard' | 'p2p' | 'achievements' | 'feed' | undefined
  >(undefined);
  const [gardenSubTab, setGardenSubTab] = useState<'plots' | 'neighbors'>('plots');
  const [arcadeFilter, setArcadeFilter] = useState<'all' | 'arcade' | 'battle' | 'lab'>('all');

  const handleBuySeedInCity = useCallback(
    (cropId: CropId) => {
      const res = buySeedPack(farmState, cropId, 1);
      if (!res.ok) {
        emitAppToast({
          tone: 'warning',
          title: 'ซื้อเมล็ดพันธุ์ไม่สำเร็จ',
          message: res.errorTh || 'เหรียญไม่พอ',
        });
        return;
      }
      saveSchoolFarmState(
        effectiveSchoolId,
        farmState.userId || effectiveUserId,
        res.state,
        res.state.studentId
      );
      setInternalBundle((prev) => ({
        ...prev,
        farmState: res.state,
      }));
      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent(CAMPUS_DATA_UPDATED_EVENT, {
            detail: { schoolId: effectiveSchoolId, source: 'city_shop' },
          })
        );
      }
      farmAudio.playSfx('coin');
      emitAppToast({
        tone: 'success',
        title: `ซื้อเมล็ด${CROP_MAP[cropId]?.nameTh || ''}แล้ว!`,
        message: 'พร้อมนำไปปลูกในแปลงผักของเมืองทันที',
      });
    },
    [farmState, effectiveSchoolId, effectiveUserId]
  );
  const [shopSection, setShopSection] = useState<'perks' | 'cosmetics' | 'history' | 'approvals'>(
    'perks'
  );
  const [showCreateRewardForm, setShowCreateRewardForm] = useState(false);
  const [newRewardTitle, setNewRewardTitle] = useState('');
  const [newRewardDesc, setNewRewardDesc] = useState('');
  const [newRewardCost, setNewRewardCost] = useState(80);
  const [newRewardStock, setNewRewardStock] = useState(20);
  const [shopNotice, setShopNotice] = useState<string | null>(null);
  const [zenHud, setZenHud] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [localSystemChoiceEvent, setLocalSystemChoiceEvent] = useState<CityLifeEvent | null>(null);
  const [hiddenCityEventId, setHiddenCityEventId] = useState<string | null>(null);
  const [activeChestId, setActiveChestId] = useState<string | null>(null);
  const [nearbyChestId, setNearbyChestId] = useState<string | null>(null);
  const [nearbyLitterId, setNearbyLitterId] = useState<string | null>(null);
  const [ambienceOn, setAmbienceOn] = useState(true);
  const [audioVolumes, setAudioVolumes] = useState(() => farmAudio.getAudioSettings());
  const [internalAudioMuted, setInternalAudioMuted] = useState<{
    soundMuted: boolean;
    musicMuted: boolean;
  }>(() => {
    if (typeof window === 'undefined') return { soundMuted: false, musicMuted: false };
    try {
      const raw = window.localStorage.getItem('lifetown_audio_muted_v1');
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<{
          soundMuted: boolean;
          musicMuted: boolean;
        }>;
        return {
          soundMuted: Boolean(parsed.soundMuted),
          musicMuted: Boolean(parsed.musicMuted),
        };
      }
    } catch {
      // Ignore localStorage errors
    }
    return { soundMuted: false, musicMuted: false };
  });

  const effectiveSoundMuted =
    typeof externalSoundMuted === 'boolean' ? externalSoundMuted : internalAudioMuted.soundMuted;
  const effectiveMusicMuted =
    typeof externalMusicMuted === 'boolean' ? externalMusicMuted : internalAudioMuted.musicMuted;
  const isAllAudioMuted = effectiveSoundMuted && effectiveMusicMuted;

  const updateInternalAudioMuted = useCallback(
    (updater: (prev: { soundMuted: boolean; musicMuted: boolean }) => { soundMuted: boolean; musicMuted: boolean }) => {
      setInternalAudioMuted((prev) => {
        const next = updater(prev);
        if (typeof window !== 'undefined') {
          try {
            window.localStorage.setItem('lifetown_audio_muted_v1', JSON.stringify(next));
          } catch {
            // Ignore localStorage errors
          }
        }
        return next;
      });
    },
    []
  );

  const handleToggleSoundMuted = useCallback(() => {
    const nextMuted = !effectiveSoundMuted;
    if (onToggleSoundMuted) {
      onToggleSoundMuted();
    } else {
      updateInternalAudioMuted((p) => ({ ...p, soundMuted: nextMuted }));
    }
    farmAudio.setMutedState(nextMuted, effectiveMusicMuted);
    if (!nextMuted) {
      farmAudio.unlockAndStartMusic(false, effectiveMusicMuted);
      farmAudio.playSfx('tap');
    }
  }, [effectiveSoundMuted, effectiveMusicMuted, onToggleSoundMuted, updateInternalAudioMuted]);

  const handleToggleMusicMuted = useCallback(() => {
    const nextMuted = !effectiveMusicMuted;
    if (onToggleMusicMuted) {
      onToggleMusicMuted();
    } else {
      updateInternalAudioMuted((p) => ({ ...p, musicMuted: nextMuted }));
    }
    farmAudio.setMutedState(effectiveSoundMuted, nextMuted);
    if (!nextMuted) {
      farmAudio.unlockAndStartMusic(effectiveSoundMuted, false);
    }
  }, [effectiveSoundMuted, effectiveMusicMuted, onToggleMusicMuted, updateInternalAudioMuted]);

  const handleToggleAllGameAudio = useCallback(() => {
    triggerHaptic('light');
    const targetMuted = !isAllAudioMuted;
    if (onToggleSoundMuted || onToggleMusicMuted) {
      if (effectiveSoundMuted !== targetMuted) onToggleSoundMuted?.();
      if (effectiveMusicMuted !== targetMuted) onToggleMusicMuted?.();
    } else {
      updateInternalAudioMuted(() => ({ soundMuted: targetMuted, musicMuted: targetMuted }));
    }
    farmAudio.setMutedState(targetMuted, targetMuted);
    if (!targetMuted) {
      setAmbienceOn(true);
      farmAudio.unlockAndStartMusic(false, false);
      farmAudio.playSfx('tap');
    }
  }, [
    isAllAudioMuted,
    effectiveSoundMuted,
    effectiveMusicMuted,
    onToggleSoundMuted,
    onToggleMusicMuted,
    updateInternalAudioMuted,
  ]);

  useEffect(() => {
    farmAudio.setMutedState(effectiveSoundMuted, effectiveMusicMuted);
  }, [effectiveSoundMuted, effectiveMusicMuted]);

  const [isRidingVehicle, setIsRidingVehicle] = useState(true);
  const playerRadarRef = useRef<PlayerRadarTelemetry>({
    x: 0,
    z: 8,
    yaw: 0,
    riding: false,
  });
  const [showTouchPad, setShowTouchPad] = useState(() => isMobileViewport() || isTouchDevice());
  const [isCompactLandscape, setIsCompactLandscape] = useState(() => isCompactLandscapeViewport());
  const [isPortraitViewport, setIsPortraitViewport] = useState(() => !isLandscapeViewport());
  const [isMobileOrTouch, setIsMobileOrTouch] = useState(() => isMobileViewport() || isTouchDevice());
  const [internalWantsLandscape, setInternalWantsLandscape] = useState(false);
  const [dismissedPortraitLandscapeHint, setDismissedPortraitLandscapeHint] = useState(false);
  const hubRootRef = useRef<HTMLDivElement | null>(null);
  const internalWantsLandscapeRef = useRef(false);
  internalWantsLandscapeRef.current = internalWantsLandscape;

  const hasExternalLandscapeCtrl = typeof onToggleLandscape === 'function';
  const isLandscapeActive = hasExternalLandscapeCtrl
    ? Boolean(externalLandscapeActive)
    : internalWantsLandscape;
  const useCssLandscape = hasExternalLandscapeCtrl
    ? Boolean(externalRotated90)
    : internalWantsLandscape && isPortraitViewport;
  const effectiveCompactLandscape = isCompactLandscape || useCssLandscape || isLandscapeActive;
  const showWideTopControls = !isPortraitViewport || useCssLandscape;

  useEffect(() => {
    return subscribeViewportOrientationChange(() => {
      const mobileOrTouch = isMobileViewport() || isTouchDevice();
      setIsCompactLandscape(isCompactLandscapeViewport());
      setIsPortraitViewport(!isLandscapeViewport());
      setIsMobileOrTouch(mobileOrTouch);
      if (mobileOrTouch) {
        setShowTouchPad(true);
      }
    });
  }, []);

  useEffect(() => {
    return () => {
      if (!hasExternalLandscapeCtrl && internalWantsLandscapeRef.current) {
        void exitLandscapeGameMode();
      }
    };
  }, [hasExternalLandscapeCtrl]);

  const handleToggleLandscape = useCallback(async () => {
    triggerHaptic('light');
    if (onToggleLandscape) {
      await onToggleLandscape(!isLandscapeActive);
      return;
    }
    const next = !internalWantsLandscape;
    setInternalWantsLandscape(next);
    if (next) {
      setDismissedPortraitLandscapeHint(true);
      await enterLandscapeGameMode(hubRootRef.current);
    } else {
      await exitLandscapeGameMode();
    }
  }, [onToggleLandscape, isLandscapeActive, internalWantsLandscape]);

  const canExitGame = Boolean(onExit || onOpenSchoolLogin);
  const handleExitGame = useCallback(() => {
    triggerHaptic('light');
    if (onToggleLandscape) {
      void onToggleLandscape(false);
    } else {
      setInternalWantsLandscape(false);
      void exitLandscapeGameMode();
    }
    if (onExit) {
      onExit();
    } else if (onOpenSchoolLogin) {
      onOpenSchoolLogin();
    }
  }, [onToggleLandscape, onExit, onOpenSchoolLogin]);

  // Town-to-City Builder HUD State (3D Walk World)
  const [builderMode, setBuilderMode] = useState<TownInteractionMode>('explore');
  const [blueprintCategory, setBlueprintCategory] = useState<'all' | 'building' | 'prop'>('all');
  const [selectedBlueprintId, setSelectedBlueprintId] = useState<TownBuildingBlueprintId>('cozy_cottage');
  const [placementRotationY, setPlacementRotationY] = useState<number>(0);
  const [selectedPlacedItemId, setSelectedPlacedItemId] = useState<string | null>(null);
  const [cameraPreset, setCameraPreset] = useState<'diorama' | 'follow'>('diorama');
  const [cameraRotateCommand, setCameraRotateCommand] = useState<{ dir: -1 | 1; nonce: number } | null>(null);
  const [survivalModalOpen, setSurvivalModalOpen] = useState<boolean>(false);
  const [showWorkplaceMiniGame, setShowWorkplaceMiniGame] = useState<boolean>(false);
  const [showGameWheel, setShowGameWheel] = useState<boolean>(false);
  const [learningPassportOpen, setLearningPassportOpen] = useState(false);
  const [learningPassportInitialTab, setLearningPassportInitialTab] = useState<
    'daily' | 'onet' | undefined
  >();
  const [qualityMode, setQualityMode] = useState<'high' | 'eco'>(() => {
    try {
      const saved = window.localStorage.getItem('lifetown_graphics_quality_v1');
      if (saved === 'high' || saved === 'eco') return saved;
    } catch {
      // Use device capability detection when storage is unavailable.
    }
    return typeof navigator !== 'undefined' && navigator.hardwareConcurrency > 0 &&
      navigator.hardwareConcurrency <= 4
      ? 'eco'
      : 'high';
  });
  const [underworldModalTab, setUnderworldModalTab] = useState<UnderworldLotteryTab | null>(null);
  const [governanceModalTab, setGovernanceModalTab] = useState<GovernanceModalTab | null>(null);

  const learningStudent = useMemo(
    () =>
      students.find((s) => s.id === currentUser?.studentRecordId) ||
      students.find(
        (s) => `${s.firstNameTh} ${s.lastNameTh}`.trim() === (currentUser?.fullNameTh || '').trim()
      ) ||
      students[0],
    [students, currentUser?.studentRecordId, currentUser?.fullNameTh]
  );

  const studentAcademicInput: StudentAcademicInput = useMemo(() => {
    const matchedStudent = learningStudent;
    if (!matchedStudent) {
      return { gpax: 0, attendanceRate: null, meritPoints: 0, demeritPoints: 0 };
    }
    const myAttendance = attendance.filter((a) => a.studentId === matchedStudent.id);
    const presentCount = myAttendance.filter((a) => a.status === 'present' || a.status === 'late').length;
    const attendanceRate =
      myAttendance.length > 0 ? Math.round((presentCount / myAttendance.length) * 100) : null;
    const myBehavior = behaviorRecords.filter((b) => b.studentId === matchedStudent.id);
    const meritPoints = myBehavior.filter((b) => b.type === 'merit').reduce((sum, b) => sum + (b.points || 0), 0);
    const demeritPoints = myBehavior.filter((b) => b.type === 'demerit').reduce((sum, b) => sum + (b.points || 0), 0);
    return {
      gpax: matchedStudent.gpa && matchedStudent.gpa > 0 ? matchedStudent.gpa : 0,
      attendanceRate,
      meritPoints,
      demeritPoints,
    };
  }, [learningStudent, attendance, behaviorRecords]);

  const academicPerks = useMemo(
    () => computeAcademicCityPerks(studentAcademicInput),
    [studentAcademicInput]
  );

  const honorBadgeInfo = useMemo(
    () => computeSchoolHonorBadge(studentAcademicInput),
    [studentAcademicInput]
  );

  // Onboarding & Smart Guidance State
  const [showLifePathModal, setShowLifePathModal] = useState<boolean>(() => {
    if (typeof window === 'undefined' || initialDistrict) return false;
    try {
      return window.localStorage.getItem('dreamtown_lifepath_chosen_v1') !== '1';
    } catch {
      return false;
    }
  });
  const [showPlaybookModal, setShowPlaybookModal] = useState<boolean>(false);
  const [nearbyResidentId, setNearbyResidentId] = useState<string | null>(null);
  const [deliveryMission, setDeliveryMission] = useState<TownDeliveryMission | null>(null);
  const [deliverySecondsLeft, setDeliverySecondsLeft] = useState<number>(0);
  const [guardianMissionRole, setGuardianMissionRole] = useState<CityGuardianRole | null>(null);
  const [guardianModalStage, setGuardianModalStage] = useState<'dispatch' | 'encounter' | null>(
    null
  );
  const [invitedRoomGuestId, setInvitedRoomGuestId] = useState<string | null>(null);
  const [auctionBidOverrides, setAuctionBidOverrides] = useState<
    Record<string, { price: number; bidderNameTh: string }>
  >({});

  const inputDirRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  useEffect(() => {
    if (showLifePathModal) return;
    try {
      if (window.localStorage.getItem('lifetown_controls_tutorial_seen_v1') === '1') return;
      window.localStorage.setItem('lifetown_controls_tutorial_seen_v1', '1');
    } catch {
      // Show the first-run guide even when browser storage is unavailable.
    }
    setShowPlaybookModal(true);
  }, [showLifePathModal]);

  useEffect(() => {
    if (initialDistrict && initialDistrict !== 'overview') {
      const lmId = districtToLandmarkId(initialDistrict);
      const lm = LANDMARK_MAP[lmId];
      setSelectedLandmarkId(lmId);
      setWarpTarget({
        x: lm.enterX,
        z: lm.enterZ,
        focusX: lm.x,
        focusZ: lm.z,
        nonce: Date.now(),
      });
      if (lmId === 'lifestyle') {
        setInspectedLandmarkId(null);
        setActiveDistrict('lifestyle');
        setDrawerMode('my_home');
        return;
      }
      setInspectedLandmarkId(lmId);
      setDrawerMode('none');
      if (lmId !== 'arcade') {
        setActiveDistrict(lmId);
      }
    }
  }, [initialDistrict]);

  useEffect(() => {
    if (!deliveryMission) {
      setDeliverySecondsLeft(0);
      return;
    }
    const timer = window.setInterval(() => {
      setDeliverySecondsLeft((prev) => {
        if (prev <= 1) {
          setDeliveryMission(null);
          const isGuardianDispatch = deliveryMission.missionKind === 'guardian_dispatch';
          if (isGuardianDispatch) setGuardianMissionRole(null);
          farmAudio.playSfx(isGuardianDispatch ? 'tap' : 'weed');
          emitAppToast({
            tone: isGuardianDispatch ? 'info' : 'warning',
            title: isGuardianDispatch ? 'ทีมพิทักษ์ยังไปไม่ถึงจุดรวมพล' : 'หมดเวลาภารกิจส่งด่วน 3D',
            message: isGuardianDispatch
              ? 'ไม่เสียรางวัลหรือพลังงาน รับภารกิจใหม่ได้อีกครั้ง'
              : 'สามารถรับภารกิจใหม่ได้จากเมนู Quick Wheel ตลอดเวลา',
          });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [deliveryMission]);

  useEffect(() => () => farmAudio.stopCityAmbience(), []);

  // Player Profile & Stats
  const currentPlayerStats: PlayerScore = useMemo(() => {
    const found = playerScores.find((p) => p.userId === currentUser?.id);
    if (found) return found;
    return {
      userId: effectiveUserId,
      name: currentUser?.fullNameTh || currentUser?.fullNameEn || 'ผู้เล่น',
      role: currentUser?.role === 'teacher' ? 'teacher' : 'student',
      avatarUrl: currentUser?.avatarUrl || '',
      exp: 0,
      gems: externalPlayerGems ?? 0,
      rankTitle: 'Rookie Explorer',
      battleWins: 0,
      streak: 0,
      dailyStreak: 0,
      equippedFrameId: 'frame-default',
      unlockedItemIds: [],
    };
  }, [playerScores, currentUser, effectiveUserId, externalPlayerGems]);

  const effectiveGems =
    externalPlayerGems !== undefined ? externalPlayerGems : currentPlayerStats.gems;
  const currentFrame = getProfileFrame(currentPlayerStats.equippedFrameId);
  const townLevelInfo = useMemo(() => getTownLevelFromXp(farmState.farmXp), [farmState.farmXp]);
  const playerLevel = townLevelInfo.level;
  const levelProgressPct = Math.round(
    (townLevelInfo.currentIntoLevel / Math.max(1, townLevelInfo.nextLevelNeed)) * 100
  );

  const activeCareer = CAREER_DEF_MAP[cityState.careerId];
  const guardianMissionAvailable = isCityGuardianMissionAvailable(cityState);
  const careerRankTitle = getCareerRankTitle(cityState.careerId, cityState.careerLevel);
  const currentTimeMeta = CITY_TIME_OF_DAY_META[cityState.timeOfDay || 'morning'];
  const activeFestival = getActiveCityFestival(cityState.day);
  const illnessInfo = ILLNESS_META[cityState.illness];
  const maxEnergy = getMaxEnergyForState(cityState);
  const netWorth = useMemo(
    () => calculateCityNetWorth(cityState, farmState.coins),
    [cityState, farmState.coins]
  );
  const prestigeRank = getCityPrestigeRank(netWorth);
  const currentHome = HOME_TIERS.find((h) => h.id === cityState.homeId) || HOME_TIERS[0];
  const currentVehicle =
    VEHICLE_TIERS.find((v) => v.id === cityState.vehicleId) || VEHICLE_TIERS[0];
  const prevVehicleIdRef = useRef(cityState.vehicleId);
  useEffect(() => {
    if (prevVehicleIdRef.current !== cityState.vehicleId) {
      prevVehicleIdRef.current = cityState.vehicleId;
      if (cityState.vehicleId !== 'walk') {
        setIsRidingVehicle(true);
      }
    }
  }, [cityState.vehicleId]);
  const effectiveRidingVehicle = isRidingVehicle && cityState.vehicleId !== 'walk';
  const activeSpeedMult = effectiveRidingVehicle
    ? getVehicleSpeedMultiplier(cityState.vehicleId)
    : 1.0;
  const handleToggleVehicleRide = useCallback(() => {
    triggerHaptic('light');
    if (cityState.vehicleId === 'walk') {
      setActiveDistrict('lifestyle');
      setDrawerMode('my_home');
      return;
    }
    setIsRidingVehicle((prev) => {
      const next = !prev;
      farmAudio.playSfx('tap');
      emitAppToast({
        tone: 'info',
        title: next ? `ขึ้นขี่ ${currentVehicle.nameTh}` : 'ลงเดินเท้าสำรวจเมือง',
        message: next
          ? `ความเร็วเดินทาง ×${getVehicleSpeedMultiplier(cityState.vehicleId)}`
          : 'กดปุ่มยานพาหนะหรือปุ่ม V เพื่อขึ้นรถอีกครั้ง',
      });
      return next;
    });
  }, [cityState.vehicleId, currentVehicle.nameTh]);
  const townMetrics = useMemo(() => getTownMetrics(cityState), [cityState]);
  const billBreakdown = useMemo(() => getDailyBillBreakdown(cityState), [cityState]);
  const burnoutStatus = useMemo(() => getBurnoutStatus(cityState), [cityState]);

  // Dream Town Persistent State (3D Room, Wardrobe, Neighbor Likes/Help, Player Shop)
  const [dreamTownState, setDreamTownState] = useState<DreamTownState>(() =>
    loadDreamTownState(effectiveSchoolId, effectiveUserId, currentPlayerStats.name)
  );

  useEffect(() => {
    if (!ambienceOn || effectiveMusicMuted) {
      farmAudio.stopCityAmbience();
      return;
    }
    farmAudio.setMusicMood(deliveryMission ? 'rush' : 'day');
    const audioDistrict = drawerMode === 'district' ? activeDistrict : 'overview';
    farmAudio.startCityAmbience(
      audioDistrict,
      cityState.weather,
      cityState.timeOfDay,
      dreamTownState.activeSeasonTheme || 'normal'
    );
  }, [
    ambienceOn,
    effectiveMusicMuted,
    drawerMode,
    activeDistrict,
    cityState.weather,
    cityState.timeOfDay,
    dreamTownState.activeSeasonTheme,
    deliveryMission,
  ]);

  useEffect(() => {
    const refreshDream = () => {
      setDreamTownState(
        loadDreamTownState(effectiveSchoolId, effectiveUserId, currentPlayerStats.name)
      );
    };
    refreshDream();
    window.addEventListener(CAMPUS_DATA_UPDATED_EVENT, refreshDream);
    return () => window.removeEventListener(CAMPUS_DATA_UPDATED_EVENT, refreshDream);
  }, [effectiveSchoolId, effectiveUserId, currentPlayerStats.name]);

  const persistDreamState = useCallback(
    (next: DreamTownState) => {
      setDreamTownState(next);
      saveDreamTownState(effectiveSchoolId, effectiveUserId, next, currentUser?.studentRecordId);
    },
    [effectiveSchoolId, effectiveUserId, currentUser?.studentRecordId]
  );

  // Auto-register every player who enters LifeTown with 1 personal house & named profile
  useEffect(() => {
    if (!effectiveSchoolId || !effectiveUserId) return;
    const existingDream = loadDreamTownFromStore<Partial<DreamTownState>>(
      effectiveSchoolId,
      effectiveUserId
    );
    if (!existingDream) {
      const starterDream = loadDreamTownState(
        effectiveSchoolId,
        effectiveUserId,
        currentPlayerStats.name
      );
      saveDreamTownState(
        effectiveSchoolId,
        effectiveUserId,
        starterDream,
        currentUser?.studentRecordId
      );
      setDreamTownState(starterDream);
    } else if (
      currentPlayerStats.name &&
      currentPlayerStats.name !== 'ผู้เล่น' &&
      (existingDream.ownerNameTh === 'นักเรียน' || existingDream.ownerNameTh === 'ผู้เล่น')
    ) {
      const updatedDream = loadDreamTownState(
        effectiveSchoolId,
        effectiveUserId,
        currentPlayerStats.name
      );
      const renamed: DreamTownState = {
        ...updatedDream,
        ownerNameTh: currentPlayerStats.name,
        townNameTh: `บ้านของ ${currentPlayerStats.name.split(' ')[0] || currentPlayerStats.name}`,
      };
      saveDreamTownState(
        effectiveSchoolId,
        effectiveUserId,
        renamed,
        currentUser?.studentRecordId
      );
      setDreamTownState(renamed);
    }

    const existingCity = loadLifeCityStateFromStore<LifeCityState>(
      effectiveSchoolId,
      effectiveUserId
    );
    if (!existingCity) {
      saveLifeCityStateToStore(
        effectiveSchoolId,
        effectiveUserId,
        cityState,
        currentUser?.studentRecordId
      );
    }
  }, [
    effectiveSchoolId,
    effectiveUserId,
    currentPlayerStats.name,
    currentUser?.studentRecordId,
    cityState,
  ]);

  const roomComfortScore = useMemo(
    () =>
      calculateDreamRoomComfort(
        dreamTownState.roomDecor,
        dreamTownState.equippedExteriorDecorIds || []
      ),
    [dreamTownState.roomDecor, dreamTownState.equippedExteriorDecorIds]
  );

  const dreamNeighbors = useMemo(() => {
    const cards = listDreamNeighborCards({
      schoolId: effectiveSchoolId,
      currentUserId: effectiveUserId,
      currentState: dreamTownState,
      cityState,
      students,
    });
    if (Object.keys(auctionBidOverrides).length === 0) return cards;
    return cards.map((card) => ({
      ...card,
      shopItems: card.shopItems.map((item) => {
        const override = auctionBidOverrides[item.id];
        return override
          ? { ...item, highestBidCoins: override.price, highestBidderNameTh: override.bidderNameTh }
          : item;
      }),
    }));
  }, [effectiveSchoolId, effectiveUserId, dreamTownState, cityState, students, auctionBidOverrides]);

  const residentHouses = useMemo(
    () =>
      listTownResidentHouses({
        schoolId: effectiveSchoolId,
        currentUserId: effectiveUserId,
        currentState: dreamTownState,
        cityState,
        students,
        neighborCards: dreamNeighbors,
      }),
    [effectiveSchoolId, effectiveUserId, dreamTownState, cityState, students, dreamNeighbors]
  );

  const inspectedResident = useMemo(
    () => residentHouses.find((h) => h.userId === inspectedResidentId) || null,
    [residentHouses, inspectedResidentId]
  );

  const nearbyResident = useMemo(
    () => residentHouses.find((h) => h.userId === nearbyResidentId) || null,
    [residentHouses, nearbyResidentId]
  );

  const inviteableRoomGuests: DreamRoomGuestProfile[] = useMemo(
    () =>
      residentHouses.slice(0, 8).map((h) => ({
        id: h.userId,
        nameTh: h.shortNameTh,
        wardrobe: h.wardrobe,
      })),
    [residentHouses]
  );

  const matchedPlayerStudent = useMemo(
    () =>
      students.find((s) => s.id === currentUser?.studentRecordId) ||
      students.find(
        (s) => `${s.firstNameTh} ${s.lastNameTh}`.trim() === (currentUser?.fullNameTh || '').trim()
      ),
    [students, currentUser?.studentRecordId, currentUser?.fullNameTh]
  );

  const playerGender = useMemo(
    () =>
      resolvePlayerGender({
        wardrobeGender: dreamTownState.wardrobe.gender,
        userGender: currentUser?.gender,
        studentGender: matchedPlayerStudent?.gender,
        nameTh: currentPlayerStats.name,
        prefixTh: matchedPlayerStudent?.prefixTh,
      }),
    [
      dreamTownState.wardrobe.gender,
      currentUser?.gender,
      matchedPlayerStudent?.gender,
      matchedPlayerStudent?.prefixTh,
      currentPlayerStats.name,
    ]
  );

  const buildResidentHouseFromCard = useCallback(
    (neighbor: DreamNeighborCard): TownResidentHouse => ({
      userId: neighbor.id,
      ownerNameTh: neighbor.nameTh,
      shortNameTh: neighbor.nameTh.split(' ')[0] || neighbor.nameTh,
      townNameTh: neighbor.townNameTh,
      homeId: neighbor.homeId,
      homeNameTh: neighbor.homeNameTh,
      careerNameTh: neighbor.careerNameTh,
      houseColorHex: neighbor.houseColorHex,
      equippedExteriorDecorIds: neighbor.equippedExteriorDecorIds,
      comfortScore: neighbor.comfortScore,
      heartsCount: neighbor.heartsCount,
      likedByMe: neighbor.likedByMe,
      helpedToday: neighbor.helpedToday,
      isRealPlayer: neighbor.isRealClassmate,
      plotX: neighbor.plotX ?? 0,
      plotZ: neighbor.plotZ ?? 0,
      plotRotY: neighbor.plotRotY ?? 0,
      lotNumber: neighbor.lotNumber ?? 1,
      zoneLabelTh: 'ย่านเพื่อนบ้านในเมือง',
      roomDecor: neighbor.roomDecor,
      wardrobe: neighbor.wardrobe,
      gender: neighbor.gender,
      shopItems: neighbor.shopItems,
    }),
    []
  );

  const requestEnterNeighborHouse = useCallback(
    (
      mode: 'dream_room' | 'dream_plot',
      resident: TownResidentHouse,
      neighborCard?: DreamNeighborCard
    ) => {
      if (resident.userId !== effectiveUserId) {
        const targetGender = resident.gender || neighborCard?.gender || resident.wardrobe?.gender;
        const traditionCase = checkCrossGenderHouseEntry({
          playerGender,
          targetGender,
        });
        if (traditionCase) {
          setPendingTraditionEntry({
            mode,
            resident,
            neighborCard,
            traditionCase,
            feeCoins: getEngagementFeeForHomeTier(resident.homeId),
          });
          return;
        }
      }
      if (mode === 'dream_room') {
        setVisitingRoomNeighbor(resident);
        setDrawerMode('dream_room');
      } else if (neighborCard) {
        setVisitingNeighbor(neighborCard);
        setDrawerMode('dream_plot');
      }
    },
    [effectiveUserId, playerGender]
  );

  const handleUpdateWardrobe = useCallback(
    (patch: Partial<AvatarWardrobeConfig>) => {
      const next = updateDreamWardrobe(dreamTownState, patch);
      persistDreamState(next);
      triggerHaptic('light');
    },
    [dreamTownState, persistDreamState]
  );

  const handleRenameDreamTown = useCallback(
    (townNameTh: string, townMottoTh: string) => {
      const next: DreamTownState = {
        ...dreamTownState,
        townNameTh: townNameTh.trim() || dreamTownState.townNameTh,
        townMottoTh: townMottoTh.trim() || dreamTownState.townMottoTh,
        updatedAt: new Date().toISOString(),
      };
      persistDreamState(next);
      emitAppToast({
        tone: 'success',
        title: 'บันทึกชื่อบ้าน & เมือง LifeTown 3D แล้ว',
        message: next.townNameTh,
      });
    },
    [dreamTownState, persistDreamState]
  );

  const handlePlaceRoomFurniture = useCallback(
    (type: RoomFurnitureType, gx: number, gz: number) => {
      const def = ROOM_FURNITURE_CATALOG.find((f) => f.type === type);
      const res = purchaseAndPlaceRoomFurniture(
        dreamTownState,
        type,
        gx,
        gz,
        farmState.coins,
        0
      );
      if (!res.ok) {
        emitAppToast({
          tone: 'warning',
          title: 'วางเฟอร์นิเจอร์ไม่ได้',
          message: res.errorTh || 'ไม่สามารถวางในช่องนี้ได้',
        });
        return;
      }
      if (res.coinCost > 0) {
        handleApplyCityResult({
          ok: true,
          state: cityState,
          coinDelta: -res.coinCost,
          xpGain: 6,
          messageTh: `ซื้อและวาง ${def?.nameTh || 'เฟอร์นิเจอร์'} ในห้อง 3D`,
        });
      } else if (res.usedFromStorage) {
        emitAppToast({
          tone: 'success',
          title: `นำ ${def?.nameTh || 'เฟอร์นิเจอร์'} จากคลังมาวางแล้ว`,
          message: 'ไม่เสียเหรียญเพิ่ม',
        });
      }
      persistDreamState(res.state);
      farmAudio.playSfx('open');
    },
    [dreamTownState, farmState.coins, cityState, handleApplyCityResult, persistDreamState]
  );

  const handleBuyFurnitureToBag = useCallback(
    (type: RoomFurnitureType) => {
      const def = ROOM_FURNITURE_CATALOG.find((f) => f.type === type);
      const res = buyRoomFurnitureToBag(dreamTownState, type, farmState.coins);
      if (!res.ok) {
        emitAppToast({
          tone: 'warning',
          title: 'เหรียญไม่พอซื้อเฟอร์นิเจอร์',
          message: res.errorTh || '',
        });
        return;
      }
      persistDreamState(res.state);
      handleApplyCityResult({
        ok: true,
        state: cityState,
        coinDelta: -res.coinCost,
        xpGain: 4,
        messageTh: `ซื้อ ${def?.nameTh || 'เฟอร์นิเจอร์'} เก็บเข้าคลังบ้านแล้ว`,
      });
    },
    [dreamTownState, farmState.coins, cityState, handleApplyCityResult, persistDreamState]
  );

  const handleRotateRoomFurniture = useCallback(
    (id: string) => {
      persistDreamState(rotateRoomFurniture(dreamTownState, id));
      triggerHaptic('light');
    },
    [dreamTownState, persistDreamState]
  );

  const handleRemoveRoomFurniture = useCallback(
    (id: string) => {
      persistDreamState(removeRoomFurniture(dreamTownState, id));
      emitAppToast({
        tone: 'info',
        title: 'เก็บเฟอร์นิเจอร์เข้าคลังบ้านแล้ว',
        message: 'สามารถนำมาวางใหม่ได้ฟรีทุกเมื่อ',
      });
    },
    [dreamTownState, persistDreamState]
  );

  const handleUpdateRoomThemes = useCallback(
    (patch: { wallTheme?: RoomWallTheme; floorTheme?: RoomFloorTheme }) => {
      persistDreamState(updateRoomThemes(dreamTownState, patch));
    },
    [dreamTownState, persistDreamState]
  );

  const handleUnlockOrSelectRoomTheme = useCallback(
    (kind: 'wall' | 'floor', themeId: RoomWallTheme | RoomFloorTheme) => {
      const res = unlockAndApplyRoomTheme(dreamTownState, kind, themeId, farmState.coins);
      if (!res.ok) {
        emitAppToast({
          tone: 'warning',
          title: 'เหรียญไม่พอปลดล็อกธีมห้อง',
          message: res.errorTh || '',
        });
        return;
      }
      persistDreamState(res.state);
      if (res.coinCost > 0) {
        handleApplyCityResult({
          ok: true,
          state: cityState,
          coinDelta: -res.coinCost,
          xpGain: 5,
          messageTh: 'ปลดล็อกและเปลี่ยนสไตล์ห้อง 3D แล้ว!',
        });
      } else {
        triggerHaptic('light');
      }
    },
    [dreamTownState, farmState.coins, cityState, handleApplyCityResult, persistDreamState]
  );

  const handleBuyOrToggleExteriorDecor = useCallback(
    (decorId: ExteriorDecorId) => {
      const res = buyOrToggleExteriorDecor(dreamTownState, decorId, farmState.coins);
      if (!res.ok) {
        emitAppToast({
          tone: 'warning',
          title: 'ซื้อของแต่งหน้าบ้านไม่สำเร็จ',
          message: res.errorTh || '',
        });
        return;
      }
      persistDreamState(res.state);
      if (res.purchased && res.coinCost > 0) {
        handleApplyCityResult({
          ok: true,
          state: cityState,
          coinDelta: -res.coinCost,
          xpGain: 8,
          messageTh: 'ซื้อและติดตั้งของแต่งหน้าบ้าน 3D เรียบร้อย!',
        });
      } else {
        triggerHaptic('light');
        emitAppToast({
          tone: 'info',
          title: res.installed ? 'ติดตั้งของแต่งหน้าบ้าน 3D แล้ว' : 'ซ่อนของแต่งหน้าบ้านชั่วคราว',
          message: 'สามารถเปิด-ปิดแสดงผลบนแผนที่เมืองได้ตลอดเวลา',
        });
      }
    },
    [dreamTownState, farmState.coins, cityState, handleApplyCityResult, persistDreamState]
  );

  const handleBuyOrSelectHouseColor = useCallback(
    (colorHex: string) => {
      const res = buyOrSelectHouseColor(dreamTownState, colorHex, farmState.coins);
      if (!res.ok) {
        emitAppToast({
          tone: 'warning',
          title: 'ทาสีบ้านไม่สำเร็จ',
          message: res.errorTh || '',
        });
        return;
      }
      persistDreamState(res.state);
      if (res.purchased && res.coinCost > 0) {
        handleApplyCityResult({
          ok: true,
          state: cityState,
          coinDelta: -res.coinCost,
          xpGain: 5,
          messageTh: 'ซื้อและทาสีบ้าน 3D ใหม่เรียบร้อย!',
        });
      } else {
        triggerHaptic('light');
      }
    },
    [dreamTownState, farmState.coins, cityState, handleApplyCityResult, persistDreamState]
  );

  const handleToggleHeartNeighbor = useCallback(
    (neighborId: string) => {
      const res = toggleLikeDreamNeighbor(dreamTownState, neighborId);
      persistDreamState(res.state);
      triggerHaptic('light');
      if (res.liked) {
        farmAudio.playSfx('coin');
      }
    },
    [dreamTownState, persistDreamState]
  );

  const handleHelpNeighbor = useCallback(
    (neighborId: string) => {
      const res = markHelpedDreamNeighbor(dreamTownState, neighborId);
      if (!res.ok) {
        emitAppToast({
          tone: 'info',
          title: 'ช่วยดูแลบ้านเพื่อนครบแล้ววันนี้',
          message: res.errorTh || '',
        });
        return;
      }
      persistDreamState(res.state);
      handleApplyCityResult({
        ok: true,
        state: cityState,
        coinDelta: 15,
        xpGain: 8,
        messageTh: 'ช่วยดูแลบ้านเพื่อนใน LifeTown 3D (+15 เหรียญ)',
      });
    },
    [dreamTownState, persistDreamState, handleApplyCityResult, cityState]
  );

  const handleAddShopListing = useCallback(
    (input: {
      titleTh: string;
      categoryTh: DreamShopListing['categoryTh'];
      priceCoins: number;
      listingMode?: 'fixed' | 'auction';
    }) => {
      const res = addDreamShopListing(dreamTownState, input);
      if (!res.ok) {
        emitAppToast({
          tone: 'warning',
          title: 'เพิ่มสินค้าไม่สำเร็จ',
          message: res.errorTh || '',
        });
        return;
      }
      persistDreamState(res.state);
      emitAppToast({
        tone: 'success',
        title: 'วางขายสินค้าในร้านของฉันแล้ว!',
        message: res.cappedTo
          ? `${input.titleTh} · ปรับเป็นเพดานหมวด ${res.cappedTo} เหรียญ`
          : `${input.titleTh} · ${input.priceCoins} เหรียญ`,
      });
    },
    [dreamTownState, persistDreamState]
  );

  const handleRemoveShopListing = useCallback(
    (listingId: string) => {
      persistDreamState(removeDreamShopListing(dreamTownState, listingId));
    },
    [dreamTownState, persistDreamState]
  );

  const handleBuyNeighborShopItem = useCallback(
    (neighbor: DreamNeighborCard, item: DreamShopListing) => {
      if (farmState.coins < item.priceCoins) {
        emitAppToast({
          tone: 'warning',
          title: 'เหรียญไม่พอซื้อสินค้า',
          message: `ต้องการ ${item.priceCoins} เหรียญ`,
        });
        return;
      }
      handleApplyCityResult({
        ok: true,
        state: cityState,
        coinDelta: -item.priceCoins,
        xpGain: 5,
        messageTh: `อุดหนุน "${item.titleTh}" จากร้านของ${neighbor.nameTh}`,
      });
    },
    [farmState.coins, cityState, handleApplyCityResult]
  );

  const handleVoteHouseContest = useCallback(
    (neighborId: string) => {
      const res = voteHouseContest(dreamTownState, neighborId);
      if (!res.ok) {
        emitAppToast({
          tone: 'warning',
          title: 'โหวตประกวดบ้านไม่สำเร็จ',
          message: res.errorTh || '',
        });
        return;
      }
      persistDreamState(res.state);
      handleApplyCityResult({
        ok: true,
        state: cityState,
        coinDelta: 5,
        xpGain: 4,
        messageTh: 'โหวตประกวดบ้านสวยประจำสัปดาห์แล้ว (+5🪙)',
      });
    },
    [dreamTownState, persistDreamState, handleApplyCityResult, cityState]
  );

  const handleHireNeighborHelper = useCallback(
    (neighborId: string) => {
      const target = residentHouses.find((h) => h.userId === neighborId);
      const res = hireNeighborGardenHelper(
        dreamTownState,
        neighborId,
        target?.shortNameTh || 'เพื่อนบ้าน',
        farmState.coins
      );
      if (!res.ok) {
        emitAppToast({
          tone: 'warning',
          title: 'จ้างผู้ช่วยดูแลบ้านไม่สำเร็จ',
          message: res.errorTh || '',
        });
        return;
      }
      persistDreamState(res.state);
      handleApplyCityResult({
        ok: true,
        state: cityState,
        coinDelta: -res.costCoins,
        xpGain: 8,
        messageTh: `จ้าง ${target?.shortNameTh || 'เพื่อนบ้าน'} ช่วยดูแลบ้านและสวนวันนี้แล้ว (-${res.costCoins}🪙)`,
      });
    },
    [dreamTownState, residentHouses, farmState.coins, persistDreamState, handleApplyCityResult, cityState]
  );

  const handleFulfillSupplyContract = useCallback(
    (contract: TownSupplyContract) => {
      const res = fulfillSupplyContract(dreamTownState, contract.id, farmState.coins, cityState.careerId);
      if (!res.ok) {
        emitAppToast({
          tone: 'warning',
          title: 'ส่งมอบสัญญาซัพพลายไม่สำเร็จ',
          message: res.errorTh || '',
        });
        return;
      }
      persistDreamState(res.state);
      handleApplyCityResult({
        ok: true,
        state: cityState,
        coinDelta: res.netCoinDelta,
        xpGain: res.xpGain,
        messageTh: res.messageTh,
      });
    },
    [dreamTownState, farmState.coins, cityState, persistDreamState, handleApplyCityResult]
  );

  const handleBidNeighborShopItem = useCallback(
    (neighbor: DreamNeighborCard, item: DreamShopListing) => {
      const bidAmount = (item.highestBidCoins ?? item.priceCoins) + 15;
      if (farmState.coins < bidAmount) {
        emitAppToast({
          tone: 'warning',
          title: 'เหรียญไม่พอเสนอราคาประมูล',
          message: `ต้องการ ${bidAmount} เหรียญ`,
        });
        return;
      }
      setAuctionBidOverrides((prev) => ({
        ...prev,
        [item.id]: {
          price: bidAmount,
          bidderNameTh: currentPlayerStats.name.split(' ')[0] || 'ฉัน',
        },
      }));
      handleApplyCityResult({
        ok: true,
        state: cityState,
        coinDelta: -15,
        xpGain: 4,
        messageTh: `วางประมูล "${item.titleTh}" ของ${neighbor.nameTh} ที่ ${bidAmount}🪙 แล้ว`,
      });
    },
    [farmState.coins, currentPlayerStats.name, cityState, handleApplyCityResult]
  );

  const handleStartDeliveryMission = useCallback(() => {
    const m = generateTownDeliveryMission({
      careerId: cityState.careerId,
      houses: residentHouses,
      landmarks: ISLAND_LANDMARKS,
    });
    if (deliveryMission?.missionKind === 'guardian_dispatch') {
      setGuardianMissionRole(null);
    }
    setDeliveryMission(m);
    setDeliverySecondsLeft(m.durationSec);
    setDrawerMode('none');
    setInspectedLandmarkId(null);
    setInspectedResidentId(null);
    farmAudio.playSfx('truck');
    emitAppToast({
      tone: 'info',
      title: 'เริ่มภารกิจส่งด่วน 3D!',
      message: `${m.titleTh} · มุ่งหน้าสู่เสาแสงสีทองภายใน ${m.durationSec} วินาที`,
    });
  }, [cityState.careerId, residentHouses, deliveryMission]);

  const handleChooseGuardianRole = useCallback(
    (role: CityGuardianRole) => {
      if (!isCityGuardianMissionAvailable(cityStateRef.current)) return;
      const rallyPoint = LANDMARK_MAP.police;
      const mission: TownDeliveryMission = {
        id: `guardian-${effectiveUserId}-${cityStateRef.current.day}-${Date.now()}`,
        titleTh: 'ภารกิจพิทักษ์เมือง',
        targetLabelTh: 'ศูนย์ดูแลความปลอดภัยชุมชน',
        targetX: rallyPoint.enterX,
        targetZ: rallyPoint.enterZ,
        durationSec: 120,
        rewardCoins: 0,
        rewardXp: 0,
        missionKind: 'guardian_dispatch',
      };
      setGuardianMissionRole(role);
      setGuardianModalStage(null);
      setDeliveryMission(mission);
      setDeliverySecondsLeft(mission.durationSec);
      setDrawerMode('none');
      setInspectedLandmarkId(null);
      setInspectedResidentId(null);
      setSelectedLandmarkId('police');
      farmAudio.playSfx('siren');
      emitAppToast({
        tone: 'info',
        title: 'สัญญาณเรียกทีมพิทักษ์เมือง',
        message: 'ไปยังเสาแสงที่ศูนย์ความปลอดภัยชุมชนเพื่อเริ่มภารกิจจำลอง',
      });
    },
    [effectiveUserId]
  );

  const handleReachDeliveryTarget = useCallback(
    (missionId: string) => {
      if (!deliveryMission || deliveryMission.id !== missionId) return;
      const done = deliveryMission;
      setDeliveryMission(null);
      setDeliverySecondsLeft(0);
      if (done.missionKind === 'guardian_dispatch') {
        if (guardianMissionRole) {
          setGuardianModalStage('encounter');
          farmAudio.playSfx('open');
        }
        return;
      }
      handleApplyCityResult({
        ok: true,
        state: cityState,
        coinDelta: done.rewardCoins,
        xpGain: done.rewardXp,
        messageTh: `ส่งมอบภารกิจ "${done.targetLabelTh}" สำเร็จ! (+${done.rewardCoins}🪙)`,
      });
    },
    [deliveryMission, guardianMissionRole, cityState, handleApplyCityResult]
  );

  const handleCompleteGuardianMission = useCallback(() => {
    const result = completeCityGuardianMission(cityStateRef.current);
    handleApplyCityResult(result);
    setGuardianModalStage(null);
    setGuardianMissionRole(null);
  }, [handleApplyCityResult]);

  const handleChangeSeasonTheme = useCallback(
    (season: TownSeasonTheme) => {
      const next: DreamTownState = {
        ...dreamTownState,
        activeSeasonTheme: season,
        updatedAt: new Date().toISOString(),
      };
      persistDreamState(next);
      farmAudio.playSfx('open');
      const seasonInfo = TOWN_SEASON_THEMES.find((s) => s.id === season);
      emitAppToast({
        tone: 'success',
        title: `เปลี่ยนบรรยากาศเมืองเป็น "${seasonInfo?.nameTh || season}"`,
        message:
          isTownWorldStyle(season)
            ? 'เปลี่ยนอาคาร ถนน บ้าน ชุดตัวละคร และพาหนะให้เข้ากับธีมแล้ว โดยระบบเกมเดิมยังทำงานเหมือนเดิม'
            : 'ปรับฉากและของตกแต่งเมือง 3D เรียบร้อย โดยระบบเกมเดิมยังทำงานเหมือนเดิม',
      });
    },
    [dreamTownState, persistDreamState]
  );

  const handleRoomHangoutSession = useCallback(
    (guestNameTh: string) => {
      handleApplyCityResult({
        ok: true,
        state: {
          ...cityState,
          stress: Math.max(0, cityState.stress - 8),
        },
        coinDelta: 0,
        xpGain: 12,
        messageTh: `ติวและพักผ่อนกับ ${guestNameTh} ในห้อง 3D (+12 XP, ความเครียด -8%)`,
      });
    },
    [cityState, handleApplyCityResult]
  );

  const selectedPlacedItem = useMemo(
    () => (cityState.townLayout?.placedItems || []).find((i) => i.id === selectedPlacedItemId) || null,
    [cityState.townLayout, selectedPlacedItemId]
  );
  const selectedPlacedBlueprint = useMemo(
    () =>
      selectedPlacedItem
        ? TOWN_BUILDING_BLUEPRINTS.find((b) => b.id === selectedPlacedItem.blueprintId) || null
        : null,
    [selectedPlacedItem]
  );
  const cityLeaderboard = useMemo(
    () =>
      buildCityLeaderboard({
        schoolId: effectiveSchoolId,
        currentState: cityState,
        currentUserCoins: farmState.coins,
        currentUserNameTh: currentPlayerStats.name,
        students,
      }),
    [effectiveSchoolId, cityState, farmState.coins, students, currentPlayerStats.name]
  );

  // Quests readiness badge
  const readyCityQuests = CITY_DAILY_QUESTS.filter((q) => {
    const current = getCityDailyQuestProgress(cityState, q.id);
    const claimed = cityState.claimedDailyQuests.includes(q.id);
    return !claimed && current >= q.target;
  }).length;
  const readyArcadeQuests = missionProgress
    ? DAILY_ARCADE_MISSIONS.filter((m) => {
        const cnt = missionProgress.counts[m.id] || 0;
        return cnt >= m.target && !missionProgress.claimed[m.id];
      }).length
    : 0;
  const totalReadyQuests = readyCityQuests + readyArcadeQuests;

  const readyCropsCount = useMemo(() => countReadyFarmCrops(farmState), [farmState]);
  const nextBestAction = useMemo(
    () => computeNextBestAction(cityState, farmState),
    [cityState, farmState]
  );
  const starterProgress = useMemo(
    () => computeStarterStepsProgress(cityState, farmState),
    [cityState, farmState]
  );

  // Expanded Island Exploration: 8-Strand Treasure Chests & Volunteer Litter Cleanup
  const openedChestIdSet = useMemo(
    () => new Set(cityState.openedChestIds || []),
    [cityState.openedChestIds]
  );
  const collectedLitterIdSet = useMemo(
    () => new Set(cityState.collectedLitterIds || []),
    [cityState.collectedLitterIds]
  );
  const unopenedChests = useMemo(
    () => ISLAND_TREASURE_CHESTS.filter((c) => !openedChestIdSet.has(c.id)),
    [openedChestIdSet]
  );
  const uncollectedLitter = useMemo(
    () => ISLAND_LITTER_SPOTS.filter((l) => !collectedLitterIdSet.has(l.id)),
    [collectedLitterIdSet]
  );
  const activeChest = activeChestId ? TREASURE_CHEST_MAP[activeChestId] || null : null;
  const activeChestQuestion = useMemo(() => {
    if (!activeChest) return null;
    const chestIdx = ISLAND_TREASURE_CHESTS.findIndex((c) => c.id === activeChest.id);
    return pickTreasureChestQuestion(activeChest.strand, cityState.day, Math.max(0, chestIdx));
  }, [activeChest, cityState.day]);
  const nearbyChest =
    nearbyChestId && !openedChestIdSet.has(nearbyChestId)
      ? TREASURE_CHEST_MAP[nearbyChestId] || null
      : null;
  const nearbyLitter =
    nearbyLitterId && !collectedLitterIdSet.has(nearbyLitterId)
      ? LITTER_SPOT_MAP[nearbyLitterId] || null
      : null;

  const handleSelectTreasureChest = useCallback((chestId: string) => {
    const latest = cityStateRef.current;
    if ((latest.openedChestIds || []).includes(chestId)) {
      triggerHaptic('light');
      emitAppToast({
        tone: 'info',
        title: 'เปิดกรุสมบัตินี้ไปแล้ววันนี้',
        message: 'รอขึ้นวันใหม่เพื่อรับคำถามและรางวัลใหม่อีกครั้ง',
      });
      return;
    }
    triggerHaptic('light');
    setInspectedLandmarkId(null);
    setSelectedPlacedItemId(null);
    setInspectedResidentId(null);
    setActiveChestId(chestId);
  }, []);

  const handleCollectVolunteerLitter = useCallback(
    (litterId: string) => {
      const spot = LITTER_SPOT_MAP[litterId];
      if (!spot) return;
      const latest = cityStateRef.current;
      const res = collectVolunteerTrash(latest, {
        litterId: spot.id,
        labelTh: spot.labelTh,
        volunteerPts: spot.volunteerPoints,
        rewardCoins: spot.rewardCoins,
        rewardXp: spot.rewardXp,
      });
      handleApplyCityResult(res);
    },
    [handleApplyCityResult]
  );

  // 1-Click Warp & Floating Spatial Landmark Inspector Handler
  const handleSelectLandmark = useCallback((
    id: IslandLandmarkId,
    openImmediately = true,
    warpToLandmark = true
  ) => {
    triggerHaptic('light');
    const lm = LANDMARK_MAP[id];
    setSelectedLandmarkId(id);
    setInspectedResidentId(null);
    if (warpToLandmark) {
      setWarpTarget({
        x: lm.enterX,
        z: lm.enterZ,
        focusX: lm.x,
        focusZ: lm.z,
        nonce: Date.now(),
      });
    }
    if (openImmediately) {
      if (id === 'lifestyle') {
        setInspectedLandmarkId(null);
        setActiveDistrict('lifestyle');
        setDrawerMode('my_home');
        return;
      }
      setDrawerMode('none');
      setInspectedLandmarkId(id);
      if (id !== 'arcade') {
        setCommunityTabOverride(undefined);
        if (id === 'gardens') setGardenSubTab('plots');
        setActiveDistrict(id);
      }
    }
  }, []);

  const handleOpenDeepLandmarkView = useCallback(
    (
      id: IslandLandmarkId,
      opts?: {
        gardenSubTab?: 'plots' | 'neighbors';
        communityTab?: 'leaderboard' | 'p2p' | 'achievements' | 'feed';
      }
    ) => {
      triggerHaptic('light');
      setInspectedLandmarkId(null);
      if (id === 'arcade') {
        setDrawerMode('arcade');
        return;
      }
      if (id === 'gardens' && opts?.gardenSubTab !== 'neighbors' && onSwitchToFarmPlots) {
        setDrawerMode('none');
        onSwitchToFarmPlots();
        return;
      }
      if (opts?.gardenSubTab) setGardenSubTab(opts.gardenSubTab);
      if (opts?.communityTab) setCommunityTabOverride(opts.communityTab);
      setActiveDistrict(id);
      setDrawerMode('district');
    },
    [onSwitchToFarmPlots]
  );

  const handleCycleTime = () => {
    triggerHaptic('light');
    if (effectiveAutoTimeOfDay) {
      handleToggleAutoTime(false);
    }
    const cycled = cycleCityTimeOfDay(cityState);
    if (!cycled.ok) {
      handleApplyCityResult(cycled);
      return;
    }
    const isDark = cycled.state.timeOfDay === 'evening' || cycled.state.timeOfDay === 'night';
    const withThreat = maybeTriggerRandomCityThreat(
      cycled.state,
      farmState.coins,
      isDark ? 'เดินเมืองยามค่ำคืน' : 'ข้อความแจ้งเตือนบนถนน',
      isDark ? 0.24 : 0.14
    );
    if (withThreat.activeThief && !cityState.activeThief) {
      farmAudio.playSfx('siren');
    }
    handleApplyCityResult({ ...cycled, state: withThreat });
  };

  const handleNewDay = () => {
    if (lastAdvancedDayRef.current === cityState.day) {
      return;
    }
    lastAdvancedDayRef.current = cityState.day;
    const res = advanceCityDay(cityState, farmState.coins);
    handleApplyCityResult(res);
    if (!res.ok) return;

    const next = res.state;
    const spikeCommodity = CITY_MARKET_COMMODITIES.find(
      (c) => (next.marketMultipliers[c.id] || 1) >= 1.32
    );
    if (spikeCommodity) {
      const mult = next.marketMultipliers[spikeCommodity.id];
      void sendEduVerseNotification({
        title: `ตลาดสินค้าเมือง: ${spikeCommodity.nameTh} พุ่ง ${mult.toFixed(2)}x!`,
        body: 'ราคาสินค้ากำลังพุ่งสูง รีบนำสินค้าในโกดังไปขายทำกำไรในตลาดเมือง',
        category: 'system',
        priority: 'normal',
        tag: `city-market-spike-${next.day}`,
        dedupeByTag: true,
        schoolId: effectiveSchoolId,
        targetUserIds: [effectiveUserId],
      });
    }
    if (next.lastLotteryDraw && next.lastLotteryDraw.day === next.day && next.lastLotteryDraw.totalPrize > 0) {
      void sendEduVerseNotification({
        title: `ยินดีด้วย! ถูกรางวัลลอตเตอรี่เมือง +${next.lastLotteryDraw.totalPrize.toLocaleString()}🪙`,
        body: `เลขที่ออกงวดวันที่ ${next.day}: "${next.lastLotteryDraw.winning2Digit}" โอนเงินรางวัลเข้าบัญชีแล้ว`,
        category: 'system',
        priority: 'urgent',
        tag: `city-lotto-win-${next.day}`,
        dedupeByTag: true,
        schoolId: effectiveSchoolId,
        targetUserIds: [effectiveUserId],
      });
    }
    const dueTomorrow = (next.pawnedItems || []).filter((p) => p.dueDay === next.day + 1);
    if (dueTomorrow.length > 0) {
      void sendEduVerseNotification({
        title: 'เตือนโรงรับจำนำ: ครบกำหนดไถ่ถอนพรุ่งนี้!',
        body: `มีทรัพย์สินจำนำ ${dueTomorrow.length} รายการครบกำหนดวันที่ ${next.day + 1}`,
        category: 'system',
        priority: 'urgent',
        tag: `city-pawn-due-${next.day}`,
        dedupeByTag: true,
        schoolId: effectiveSchoolId,
        targetUserIds: [effectiveUserId],
      });
    }
    if (next.activeThief && !cityState.activeThief) {
      farmAudio.playSfx('siren');
      void sendEduVerseNotification({
        title: 'ไซเรนเตือนภัย! พบโจรวิ่งราวในเมือง 3D',
        body: 'รถตำรวจกำลังไล่ล่า! รีบป้องกันทรัพย์สินและแจ้งสายตรวจทันที',
        category: 'system',
        priority: 'urgent',
        tag: `city-thief-alert-${next.day}`,
        dedupeByTag: true,
        schoolId: effectiveSchoolId,
        targetUserIds: [effectiveUserId],
      });
    } else if ((next.activeScam && !cityState.activeScam) || (next.activeMultiStepScam && !cityState.activeMultiStepScam)) {
      void sendEduVerseNotification({
        title: 'แจ้งเตือน Scammer ทักเข้ามา!',
        body: 'มีข้อความต้องสงสัยเข้าสู่เครื่อง ตรวจสอบจุดพิรุธให้ดีก่อนโอนเงิน',
        category: 'system',
        priority: 'urgent',
        tag: `city-scam-alert-${next.day}`,
        dedupeByTag: true,
        schoolId: effectiveSchoolId,
        targetUserIds: [effectiveUserId],
      });
    }
  };

  const filteredArcadeCards = useMemo(() => {
    if (arcadeFilter === 'all') return arcadeCards;
    return arcadeCards.filter((c) => c.category === arcadeFilter);
  }, [arcadeCards, arcadeFilter]);

  const missionTargetTabMap: Record<
    DailyArcadeMission['id'],
    'meteor_blaster' | 'concept_match' | 'word_builder' | 'chrono_sort' | 'arena'
  > = {
    meteor: 'meteor_blaster',
    match: 'concept_match',
    word: 'word_builder',
    sort: 'chrono_sort',
    duel: 'arena',
  };

  const nearbyMeta = nearbyLandmarkId ? LANDMARK_MAP[nearbyLandmarkId] : null;
  const activeDistrictName =
    activeDistrict === 'job_board'
      ? LANDMARK_MAP.job_board.nameTh
      : LANDMARK_MAP[activeDistrict as IslandLandmarkId]?.nameTh || activeDistrict;

  const isBossRaidEnabled = isGameEnabledByFeatureFlags(
    'boss_raid',
    featureFlags,
    currentUser?.role
  );

  return (
    <div
      ref={hubRootRef}
      onPointerDownCapture={() => {
        farmAudio.unlockAndStartMusic(effectiveSoundMuted, effectiveMusicMuted);
      }}
      className={
        !hasExternalLandscapeCtrl && useCssLandscape
          ? 'fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rotate-90 w-[100dvh] h-[100vw] z-[60] overflow-hidden bg-[#BAE6FD] text-[#2C2218] select-none font-sans'
          : 'relative w-full h-full min-h-0 overflow-hidden bg-[#BAE6FD] text-[#2C2218] select-none font-sans'
      }
    >
      {/* FULL-SCREEN 3D LIFE TOWN VIEWPORT */}
      <div className="absolute inset-0 z-0">
        <GeminIsland3DCanvas
          cityState={cityState}
          playerName={currentPlayerStats.name}
          wardrobe={dreamTownState.wardrobe}
          residentHouses={residentHouses}
          selectedResidentId={inspectedResidentId}
          playerHouseColorHex={dreamTownState.houseColorHex}
          playerExteriorDecorIds={dreamTownState.equippedExteriorDecorIds}
          playerHonorBadgeTier={honorBadgeInfo.tier}
          activeSeasonTheme={dreamTownState.activeSeasonTheme || 'normal'}
          deliveryMission={deliveryMission}
          selectedLandmarkId={selectedLandmarkId}
          nearbyLandmarkId={nearbyLandmarkId}
          warpTarget={warpTarget}
          inputDirRef={inputDirRef}
          paused={
            paused ||
            drawerMode === 'school_land' ||
            drawerMode === 'dream_plot' ||
            drawerMode === 'dream_room'
          }
          townLayout={cityState.townLayout}
          interactionMode={builderMode}
          activeBlueprintId={selectedBlueprintId}
          placementRotationY={placementRotationY}
          cameraPreset={cameraPreset}
          cameraRotateCommand={cameraRotateCommand}
          students={students}
          attendance={attendance}
          inspectorOpen={Boolean(inspectedLandmarkId || selectedPlacedItemId || inspectedResidentId)}
          hideHudControls={zenHud || showTouchPad || drawerMode !== 'none' || showGameWheel}
          qualityMode={qualityMode}
          rotated90={useCssLandscape}
          ridingVehicle={effectiveRidingVehicle}
          playerRadarRef={playerRadarRef}
          onToggleVehicleRide={handleToggleVehicleRide}
          onSelectLandmark={(id) => {
            setSelectedPlacedItemId(null);
            setInspectedResidentId(null);
            handleSelectLandmark(id, true);
          }}
          onSelectResidentHouse={(residentUserId) => {
            const target = residentHouses.find((h) => h.userId === residentUserId);
            if (!target) return;
            triggerHaptic('light');
            setInspectedLandmarkId(null);
            setSelectedPlacedItemId(null);
            setInspectedResidentId(residentUserId);
            setWarpTarget({
              x: target.plotX + Math.sin(target.plotRotY) * 4.2,
              z: target.plotZ + Math.cos(target.plotRotY) * 4.2,
              focusX: target.plotX,
              focusZ: target.plotZ,
              nonce: Date.now(),
            });
          }}
          onNearbyLandmarkChange={setNearbyLandmarkId}
          onNearbyResidentChange={setNearbyResidentId}
          onReachDeliveryTarget={handleReachDeliveryTarget}
          onPaintRoadStroke={(pts) => {
            handleApplyCityResult(addTownRoadStroke(cityState, pts, farmState.coins));
          }}
          onPlaceTownProp={(x, z, rotY) => {
            handleApplyCityResult(
              placeTownBuilding(cityState, selectedBlueprintId, x, z, rotY, farmState.coins)
            );
          }}
          onInvalidPlacement={(reasonTh) => {
            triggerHaptic('light');
            farmAudio.playSfx('weed');
            emitAppToast({
              tone: 'warning',
              title: 'ไม่สามารถวางบนตำแหน่งนี้ได้',
              message: reasonTh,
            });
          }}
          onSelectPlacedItem={(placedId) => {
            triggerHaptic('light');
            setInspectedLandmarkId(null);
            setInspectedResidentId(null);
            setSelectedPlacedItemId(placedId);
          }}
          onSelectTreasureChest={handleSelectTreasureChest}
          onCollectVolunteerLitter={handleCollectVolunteerLitter}
          onCalmTrafficGhost={(ghostId) => {
            const result = calmTownTrafficGhost(cityStateRef.current, ghostId);
            handleApplyCityResult(result);
            if (result.ok) {
              triggerHaptic('success');
              farmAudio.playSfx('gift');
            }
            return result.ok;
          }}
          onAutoQualityDowngrade={() => {
            if (qualityMode !== 'high') return;
            setQualityMode('eco');
            try {
              window.localStorage.setItem('lifetown_graphics_quality_v1', 'eco');
            } catch {
              // Keep the in-session quality change when storage is unavailable.
            }
            emitAppToast({
              tone: 'info',
              title: 'ปรับภาพเป็นโหมดประหยัด',
              message: 'ตรวจพบเฟรมเรตต่ำ จึงลดเอฟเฟกต์เพื่อให้เกมลื่นขึ้น',
            });
          }}
          onNearbyChestChange={setNearbyChestId}
          onNearbyLitterChange={setNearbyLitterId}
        />
      </div>

      {/* Top resources stay visible; secondary controls live in the three-dot menu. */}
      <div className="pointer-events-none absolute top-0 left-0 right-0 z-30 px-2 py-2 sm:px-4 sm:py-2.5 flex items-center justify-end gap-1.5 min-w-0">
        <div className="pointer-events-auto flex items-center gap-1.5 shrink-0">
          {!zenHud && (
            <button
              type="button"
              onClick={() => setSurvivalModalOpen(true)}
              title={`พลังชีวิต ${cityState.health}% · ความเครียด ${cityState.stress}% — แตะเพื่อดูงบประมาณและสุขภาพ`}
              className="relative h-9 px-2.5 sm:px-3 rounded-full bg-slate-950/25 hover:bg-slate-950/40 backdrop-blur-[2px] border border-white/10 text-white flex items-center gap-1.5 sm:gap-2.5 text-[11px] sm:text-xs font-mono font-bold tabular-nums cursor-pointer shadow-sm transition whitespace-nowrap"
            >
              {!hasExternalHud && (
                <>
                  <span className="inline-flex items-center gap-1 text-amber-300">
                    <Coins className="w-3.5 h-3.5 shrink-0" />
                    <span>{farmState.coins.toLocaleString()}</span>
                  </span>
                  {showWideTopControls && (
                    <span className="inline-flex items-center gap-1 text-cyan-300">
                      <Sparkles className="w-3.5 h-3.5 shrink-0" />
                      <span>{effectiveGems}</span>
                    </span>
                  )}
                </>
              )}
              <span className="inline-flex items-center gap-1 text-sky-300">
                <Zap className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {cityState.energy}/{maxEnergy}
                </span>
              </span>
              {(cityState.health < 60 || burnoutStatus.score >= 56) && (
                <span className="w-2 h-2 rounded-full bg-rose-500 ring-2 ring-white shrink-0" />
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              setAudioVolumes(farmAudio.getAudioSettings());
              setShowMoreMenu((v) => !v);
            }}
            title="เมนูเพิ่มเติม"
            aria-label="เปิดเมนูเพิ่มเติม"
            aria-expanded={showMoreMenu}
            className={`w-9 h-9 rounded-full backdrop-blur-sm border flex items-center justify-center cursor-pointer shrink-0 shadow-md transition ${
              showMoreMenu
                ? 'bg-amber-400 border-amber-100 text-slate-950'
                : 'bg-slate-950/55 hover:bg-slate-950/75 border-white/25 text-white'
            }`}
          >
            <MoreVertical className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* CONSOLIDATED THREE-DOT DROPDOWN MENU (⋮) */}
      {showMoreMenu && (
        <>
          <div
            aria-hidden="true"
            onClick={() => setShowMoreMenu(false)}
            className="fixed inset-0 z-30"
          />
          <div
            role="menu"
            aria-label="เมนูตัวเลือกเกม LifeTown 3D"
            className="pointer-events-auto absolute top-13 right-2 sm:right-4 z-40 w-72 max-w-[calc(100%-1rem)] max-h-[calc(100%-4.5rem)] overflow-y-auto rounded-2xl bg-slate-950/64 backdrop-blur-md border border-cyan-300/35 text-white shadow-2xl p-2.5 space-y-2"
          >
            <div className="flex items-center justify-between px-1.5 pt-0.5 pb-1 border-b border-white/15">
              <span className="text-xs font-black text-amber-200">เมนูตั้งค่า & เครื่องมือ</span>
              <button
                type="button"
                onClick={() => setShowMoreMenu(false)}
                aria-label="ปิดเมนูเพิ่มเติม"
                className="w-6 h-6 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {!zenHud && (
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  setShowMoreMenu(false);
                  setProfileSubTab('overview');
                  setDrawerMode('profile');
                }}
                aria-label={`ข้อมูลเมือง LifeTown 3D เลเวล ${playerLevel}`}
                className="w-full h-9 px-2 rounded-lg hover:bg-white/10 text-white flex items-center gap-2 cursor-pointer"
              >
                {currentPlayerStats.avatarUrl ? (
                  <img
                    src={currentPlayerStats.avatarUrl}
                    alt=""
                    className={`w-7 h-7 rounded-full object-cover shrink-0 ${currentFrame.ringClass}`}
                  />
                ) : (
                  <span
                    className={`w-7 h-7 rounded-full bg-amber-500 text-slate-950 font-black text-[11px] flex items-center justify-center shrink-0 ${currentFrame.ringClass}`}
                  >
                    {playerLevel}
                  </span>
                )}
                <span className="flex-1 text-left text-xs font-bold">LifeTown 3D</span>
                <span className="text-[11px] font-mono font-bold text-amber-300">Lv.{playerLevel}</span>
                <ArrowRight className="w-3.5 h-3.5 text-white/60" />
              </button>
            )}

            {/* Audio Controls inside ⋮ menu */}
            <div className="rounded-xl bg-white/10 border border-white/15 p-2 space-y-2">
              <button
                type="button"
                onClick={handleToggleAllGameAudio}
                aria-label={isAllAudioMuted ? 'เปิดเสียงเกมทั้งหมด' : 'ปิดเสียงเกมทั้งหมด'}
                className={`w-full h-8 px-2 rounded-lg text-[11px] font-black flex items-center justify-between gap-1 cursor-pointer transition hover:bg-white/10 ${
                  isAllAudioMuted ? 'text-rose-200' : 'text-emerald-100'
                }`}
              >
                <span className="inline-flex items-center gap-1">
                  {isAllAudioMuted ? (
                    <VolumeX className="w-3.5 h-3.5" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5" />
                  )}
                  เสียงทั้งหมด
                </span>
                <span>{isAllAudioMuted ? 'ปิด' : 'เปิด'}</span>
              </button>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={handleToggleMusicMuted}
                  className={`h-8 px-2 rounded-lg text-[11px] font-black flex items-center justify-between gap-1 cursor-pointer transition ${
                    effectiveMusicMuted
                      ? 'bg-white/10 text-slate-300'
                      : 'bg-emerald-400/25 border border-emerald-300/40 text-emerald-100'
                  }`}
                >
                  <span className="inline-flex items-center gap-1 truncate">
                    <Music className="w-3.5 h-3.5 shrink-0" />
                    <span>ดนตรี</span>
                  </span>
                  <span>{effectiveMusicMuted ? 'ปิด' : 'เปิด'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleToggleSoundMuted}
                  className={`h-8 px-2 rounded-lg text-[11px] font-black flex items-center justify-between gap-1 cursor-pointer transition ${
                    effectiveSoundMuted
                      ? 'bg-white/10 text-slate-300'
                      : 'bg-sky-400/25 border border-sky-300/40 text-sky-100'
                  }`}
                >
                  <span className="inline-flex items-center gap-1 truncate">
                    {effectiveSoundMuted ? (
                      <VolumeX className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span>เอฟเฟกต์</span>
                  </span>
                  <span>{effectiveSoundMuted ? 'ปิด' : 'เปิด'}</span>
                </button>
              </div>

              <div className="space-y-1.5 pt-0.5">
                <label className="block">
                  <span className="flex items-center justify-between text-[10px] text-slate-200 font-bold">
                    <span>ความดังเสียงบรรยากาศ</span>
                    <span className="font-mono">{Math.round(audioVolumes.musicVolume * 100)}%</span>
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(audioVolumes.musicVolume * 100)}
                    onChange={(e) => {
                      const m = Number(e.target.value) / 100;
                      farmAudio.setVolumeLevels(m, audioVolumes.sfxVolume);
                      setAudioVolumes(farmAudio.getAudioSettings());
                    }}
                    className="w-full accent-emerald-400 h-1.5 cursor-pointer"
                  />
                </label>
                <label className="block">
                  <span className="flex items-center justify-between text-[10px] text-slate-200 font-bold">
                    <span>ความดังเสียงเอฟเฟกต์</span>
                    <span className="font-mono">{Math.round(audioVolumes.sfxVolume * 100)}%</span>
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(audioVolumes.sfxVolume * 100)}
                    onChange={(e) => {
                      const s = Number(e.target.value) / 100;
                      farmAudio.setVolumeLevels(audioVolumes.musicVolume, s);
                      setAudioVolumes(farmAudio.getAudioSettings());
                    }}
                    className="w-full accent-amber-400 h-1.5 cursor-pointer"
                  />
                </label>
              </div>
            </div>

            {/* Exploration & Volunteer Progress Summary inside ⋮ menu */}
            <div className="rounded-xl bg-white/10 border border-white/15 px-2.5 py-2 flex items-center justify-between gap-2 text-[10.5px] font-mono font-bold tabular-nums">
              <span className="text-emerald-200 inline-flex items-center gap-1 font-sans">
                <HandHeart className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                จิตอาสา {cityState.volunteerPoints || 0} แต้ม
              </span>
              <span className="text-amber-200">
                กรุสมบัติ {(cityState.openedChestIds || []).length}/{ISLAND_TREASURE_CHESTS.length} · ขยะ{' '}
                {(cityState.collectedLitterIds || []).length}/{ISLAND_LITTER_SPOTS.length}
              </span>
            </div>

            {/* Consolidated HUD & View Actions */}
            <div className="space-y-1">
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  setShowMoreMenu(false);
                  const nextEvt = triggerSystemChoiceEvent(
                    { ...cityState, activeEvent: localSystemChoiceEvent || cityState.activeEvent },
                    nearbyLandmarkId || inspectedLandmarkId
                  ).activeEvent;
                  if (nextEvt) {
                    setHiddenCityEventId(null);
                    setLocalSystemChoiceEvent(nextEvt);
                  }
                }}
                className="w-full h-9 px-2.5 rounded-xl bg-cyan-400/20 hover:bg-cyan-400/30 border border-cyan-300/40 flex items-center justify-between text-xs font-black text-cyan-100 cursor-pointer transition"
              >
                <span className="inline-flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-300" />
                  <span>หน้าต่างระบบ · เลือกทาง (A/B/C)</span>
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-cyan-200" />
              </button>

              <button
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  setShowMoreMenu(false);
                  setDreamMenuInitialTab('wardrobe');
                  setDrawerMode('dream_menu');
                }}
                className="w-full h-9 px-2.5 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-between text-xs font-bold cursor-pointer transition"
              >
                <span className="inline-flex items-center gap-2">
                  <Shirt className="w-4 h-4 text-emerald-300" />
                  <span>แต่งตัวละคร & ชุดแฟชั่น</span>
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-white/60" />
              </button>

              {(isMobileOrTouch || useCssLandscape || isLandscapeActive) && (
                <button
                  type="button"
                  onClick={() => {
                    setShowMoreMenu(false);
                    void handleToggleLandscape();
                  }}
                  className="w-full h-9 px-2.5 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-between text-xs font-bold cursor-pointer transition"
                >
                  <span className="inline-flex items-center gap-2">
                    <Smartphone
                      className={`w-4 h-4 text-amber-300 ${
                        useCssLandscape || !isPortraitViewport ? '' : 'rotate-90'
                      }`}
                    />
                    <span>
                      {useCssLandscape || isLandscapeActive
                        ? 'ปรับหน้าจอเป็นแนวตั้ง'
                        : 'ปรับหน้าจอเป็นแนวนอน'}
                    </span>
                  </span>
                  <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-200">
                    {useCssLandscape || isLandscapeActive ? 'แนวนอน' : 'แนวตั้ง'}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  setCameraRotateCommand({ dir: 1, nonce: Date.now() });
                }}
                className="w-full h-9 px-2.5 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-between text-xs font-bold cursor-pointer transition"
              >
                <span className="inline-flex items-center gap-2">
                  <RotateCw className="w-4 h-4 text-sky-300" />
                  <span>หมุนมุมมองเมือง 45°</span>
                </span>
                <span className="text-[10px] text-white/60">หมุน</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  setShowMoreMenu(false);
                  setShowGameWheel(true);
                }}
                className="w-full h-9 px-2.5 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-between text-xs font-bold cursor-pointer transition"
              >
                <span className="inline-flex items-center gap-2">
                  <Compass className="w-4 h-4 text-sky-300" />
                  <span>เปิดศูนย์คำสั่งเมือง</span>
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-white/60" />
              </button>

              <button
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  setShowMoreMenu(false);
                  setZenHud((v) => !v);
                }}
                className="w-full h-9 px-2.5 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-between text-xs font-bold cursor-pointer transition"
              >
                <span className="inline-flex items-center gap-2">
                  {zenHud ? (
                    <Eye className="w-4 h-4 text-sky-300" />
                  ) : (
                    <EyeOff className="w-4 h-4 text-slate-300" />
                  )}
                  <span>{zenHud ? 'แสดงเมนูหน้าจอ (HUD)' : 'ซ่อน HUD ชมเมืองเต็มตา'}</span>
                </span>
                <span className="text-[10px] text-white/60">{zenHud ? 'ซ่อนอยู่' : 'แสดง'}</span>
              </button>
            </div>

            {canExitGame && (
              <button
                type="button"
                onClick={() => {
                  setShowMoreMenu(false);
                  handleExitGame();
                }}
                aria-label="ออกจากเกม"
                className="w-full h-9 px-2.5 rounded-lg text-xs font-bold text-rose-200 hover:bg-rose-400/10 flex items-center gap-2 cursor-pointer"
              >
                <LogOut className="w-4 h-4 text-rose-300" />
                <span>ออกจากเกม</span>
              </button>
            )}
          </div>
        </>
      )}

      {/* LIVE INTERACTIVE TOWN MINIMAP RADAR (Top-Left below header) */}
      {!zenHud &&
        drawerMode === 'none' &&
        builderMode === 'explore' &&
        !inspectedLandmarkId &&
        !selectedPlacedItemId &&
        !inspectedResidentId && (
          <div className="pointer-events-none absolute top-13 left-2.5 sm:left-4 z-20">
            <TownMinimapRadar
              playerRadarRef={playerRadarRef}
              selectedLandmarkId={selectedLandmarkId}
              nearbyLandmarkId={nearbyLandmarkId}
              treasureChests={unopenedChests}
              volunteerLitter={uncollectedLitter}
              deliveryTarget={
                deliveryMission
                  ? {
                      x: deliveryMission.targetX,
                      z: deliveryMission.targetZ,
                      labelTh: deliveryMission.targetLabelTh,
                    }
                  : null
              }
              hasThreatAlert={Boolean(
                cityState.activeThief ||
                  cityState.activeScam ||
                  cityState.activeMultiStepScam ||
                  cityState.jailDaysRemaining > 0
              )}
              compact={isPortraitViewport || effectiveCompactLandscape}
              onWarpLandmark={(id) => handleSelectLandmark(id, true)}
            />
          </div>
        )}

      {/* STACKED TOP SUB-BANNERS: Portrait Landscape Prompt + Alerts + Delivery Mission */}
      {!zenHud &&
        drawerMode === 'none' &&
        ((isMobileOrTouch && isPortraitViewport && !isLandscapeActive && !dismissedPortraitLandscapeHint) ||
          activeFestival ||
          cityState.illness !== 'none' ||
          cityState.jailDaysRemaining > 0 ||
          deliveryMission ||
          guardianMissionAvailable) && (
          <div className="pointer-events-none absolute top-13 right-2.5 sm:right-auto sm:left-1/2 sm:-translate-x-1/2 z-20 flex flex-col items-end sm:items-center gap-1.5 px-1 sm:px-2.5 max-w-[calc(100%-132px)] sm:max-w-[34rem] w-auto sm:w-full">
            {isMobileOrTouch &&
              isPortraitViewport &&
              !isLandscapeActive &&
              !dismissedPortraitLandscapeHint && (
                <div className="pointer-events-auto rounded-full bg-slate-950/80 border border-white/25 text-white pl-3 pr-1.5 py-1 flex items-center gap-2 shadow-lg max-w-full">
                  <Smartphone className="w-3.5 h-3.5 text-amber-300 rotate-90 shrink-0" />
                  <span className="text-[11px] font-bold truncate">มุมมองแนวนอน</span>
                  <button
                    type="button"
                    onClick={() => void handleToggleLandscape()}
                    title="ปรับมุมมองแนวนอน"
                    aria-label="ปรับมุมมองแนวนอน"
                    className="w-8 h-8 rounded-full bg-amber-400/90 hover:bg-amber-300 text-slate-950 flex items-center justify-center cursor-pointer shrink-0"
                  >
                    <RotateCw className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDismissedPortraitLandscapeHint(true)}
                    aria-label="ปิดคำแนะนำแนวนอน"
                    className="w-7 h-7 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

            {guardianMissionAvailable && !deliveryMission && (
              <button
                type="button"
                onClick={() => setGuardianModalStage('dispatch')}
                className="pointer-events-auto flex max-w-full items-center gap-2 rounded-2xl border border-rose-200/40 bg-rose-950/85 px-3 py-2 text-left text-white shadow-lg backdrop-blur-md"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-rose-400/20 text-rose-200">
                  <Radio className="h-4 w-4 animate-pulse" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-[11px] font-black">
                    สัญญาณพิทักษ์เมือง · มีภารกิจใหม่
                  </span>
                  <span className="block truncate text-[10px] text-rose-100/80">
                    แตะเพื่อเลือกบทบาทและออกไปช่วยทีม
                  </span>
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-rose-200" />
              </button>
            )}

            {(activeFestival || cityState.illness !== 'none' || cityState.jailDaysRemaining > 0) && (
              <div className="flex flex-wrap items-center justify-center gap-1.5 max-w-full">
                {cityState.jailDaysRemaining > 0 && (
                  <button
                    type="button"
                    onClick={() => setUnderworldModalTab('underground')}
                    className="pointer-events-auto game-btn-rose px-3 py-1 rounded-xl text-[11px] font-black flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>
                      ติดคุกเหลือ {cityState.jailDaysRemaining} วัน · ประกันตัว / ทำงานในคุก
                    </span>
                  </button>
                )}
                {cityState.illness !== 'none' && (
                  <button
                    type="button"
                    onClick={() => handleSelectLandmark('hospital', true)}
                    className="pointer-events-auto game-btn-rose px-3 py-1 rounded-xl text-[11px] font-black flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <HeartPulse className="w-3.5 h-3.5" />
                    <span>ป่วย: {illnessInfo.nameTh} · ไปโรงพยาบาล</span>
                  </button>
                )}
                {activeFestival && cityState.festivalParticipatedDay !== cityState.day && (
                  <button
                    type="button"
                    onClick={() => handleApplyCityResult(participateCityFestival(cityState, farmState.coins))}
                    className="pointer-events-auto game-btn-amber px-3 py-1 rounded-xl text-[11px] font-black flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <PartyPopper className="w-3.5 h-3.5" />
                    <span>{activeFestival.titleTh} · ร่วมงาน</span>
                  </button>
                )}
              </div>
            )}

            {deliveryMission && (
              <div className="pointer-events-auto rounded-2xl px-3.5 py-2 flex items-center gap-3 shadow-lg bg-slate-950/48 backdrop-blur-md border border-amber-300/45 text-white">
                <div className="w-8 h-8 rounded-xl bg-amber-400/90 text-slate-950 flex items-center justify-center shrink-0">
                  <Clock className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-black text-white truncate max-w-[200px] sm:max-w-xs">
                    {deliveryMission.missionKind === 'guardian_dispatch'
                      ? `รวมพลพิทักษ์เมือง: ${deliveryMission.targetLabelTh}`
                      : `ส่งด่วน 3D: ${deliveryMission.targetLabelTh}`}
                  </p>
                  <p className="text-[10px] font-mono font-bold text-amber-200 tabular-nums">
                    {deliveryMission.missionKind === 'guardian_dispatch'
                      ? `ไปถึงจุดรวมพลภายใน ${deliverySecondsLeft}s`
                      : `เหลือ ${deliverySecondsLeft}s · รางวัล +${deliveryMission.rewardCoins}🪙 (+${deliveryMission.rewardXp} XP)`}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDeliveryMission(null)}
                  aria-label="ยกเลิกภารกิจส่งด่วน"
                  className="w-7 h-7 rounded-lg bg-white/15 hover:bg-rose-500/40 text-white flex items-center justify-center cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        )}

      {/* TRANSLUCENT CHINESE-DRAMA STYLE SYSTEM CHOICE POP-UP (A/B/C Choices) */}
      {(localSystemChoiceEvent ||
        (cityState.activeEvent && hiddenCityEventId !== `${cityState.day}:${cityState.activeEvent.id}`)) && (() => {
        const activeSysEvt = localSystemChoiceEvent || cityState.activeEvent!;
        const isLocal = Boolean(localSystemChoiceEvent);
        return (
          <SystemChoicePopup
            event={activeSysEvt}
            day={cityState.day}
            currentCoins={farmState.coins}
            onSelectOption={(optId) => {
              const res = resolveCityEventChoice(
                isLocal ? { ...cityState, activeEvent: activeSysEvt } : cityState,
                optId,
                farmState.coins
              );
              handleApplyCityResult(res);
              if (res.ok) {
                setLocalSystemChoiceEvent(null);
                setHiddenCityEventId(null);
              }
            }}
            onDismiss={() => {
              if (isLocal) {
                setLocalSystemChoiceEvent(null);
              } else if (cityState.activeEvent) {
                setHiddenCityEventId(`${cityState.day}:${cityState.activeEvent.id}`);
              }
            }}
          />
        );
      })()}

      {/* INVISIBLE-AT-REST FLOATING TOUCH JOYSTICK ZONE (Flush Bottom-Left) */}
      {!zenHud && drawerMode === 'none' && showTouchPad && (
        <div className="pointer-events-none absolute bottom-0 left-0 z-20 w-[42%] max-w-[290px] min-w-[156px] h-[45%] max-h-[240px] min-h-[136px]">
          <VirtualThumbstick
            inputDirRef={inputDirRef}
            compact={effectiveCompactLandscape}
            rotated90={useCssLandscape}
          />
        </div>
      )}

      {/* RIGHT-THUMB CONTEXTUAL SYSTEM CHOICE CARD (Floats cleanly above bottom-right circular orbs) */}
      {!zenHud &&
        drawerMode === 'none' &&
        !inspectedLandmarkId &&
        !selectedPlacedItemId &&
        !inspectedResidentId &&
        (nearbyMeta || nearbyResident || nearbyChest || nearbyLitter) && (
          <div
            className={`pointer-events-none absolute right-3 z-20 flex flex-col items-end gap-2 ${
              effectiveCompactLandscape ? 'bottom-[88px]' : 'bottom-24'
            }`}
          >
            {nearbyChest && (
              <div className="pointer-events-auto w-[256px] sm:w-[276px] rounded-2xl bg-slate-950/42 backdrop-blur-md border border-amber-300/45 shadow-[0_8px_28px_rgba(245,158,11,0.22)] text-white p-2.5 space-y-2">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold text-amber-200 flex items-center gap-1 truncate">
                    <Sparkles className="w-3 h-3 text-amber-300 shrink-0" />
                    <span className="truncate">ระบบ · {nearbyChest.titleTh}</span>
                  </p>
                  <p className="text-[10.5px] text-white/85 truncate mt-0.5">
                    หมวด: {STRAND_META_MAP[nearbyChest.strand]?.nameTh || '8 สาระ'} · +{nearbyChest.rewardCoins}🪙 · +{nearbyChest.rewardXp} XP
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleSelectTreasureChest(nearbyChest.id)}
                  className="w-full h-8 px-2.5 rounded-xl bg-amber-300/85 hover:bg-amber-200 text-slate-950 text-[11px] font-black flex items-center justify-center gap-1.5 cursor-pointer transition whitespace-nowrap"
                >
                  <span className="font-mono text-[10px] opacity-80">A</span>
                  <span className="truncate">เปิดกรุสมบัติตอบคำถาม</span>
                </button>
              </div>
            )}

            {nearbyLitter && (
              <div className="pointer-events-auto w-[256px] sm:w-[276px] rounded-2xl bg-slate-950/42 backdrop-blur-md border border-emerald-300/45 shadow-[0_8px_28px_rgba(16,185,129,0.22)] text-white p-2.5 space-y-2">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold text-emerald-200 flex items-center gap-1 truncate">
                    <HandHeart className="w-3 h-3 text-emerald-300 shrink-0" />
                    <span className="truncate">จิตอาสา · {nearbyLitter.labelTh}</span>
                  </p>
                  <p className="text-[10.5px] text-white/85 truncate mt-0.5">
                    +{nearbyLitter.volunteerPoints} จิตอาสา · +{nearbyLitter.rewardCoins}🪙 · +{nearbyLitter.rewardXp} XP
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleCollectVolunteerLitter(nearbyLitter.id)}
                  className="w-full h-8 px-2.5 rounded-xl bg-emerald-400/85 hover:bg-emerald-300 text-slate-950 text-[11px] font-black flex items-center justify-center gap-1.5 cursor-pointer transition whitespace-nowrap"
                >
                  <span className="font-mono text-[10px] opacity-80">A</span>
                  <span className="truncate">เก็บขยะเลย (+{nearbyLitter.volunteerPoints} จิตอาสา)</span>
                </button>
              </div>
            )}

            {nearbyMeta ? (
              <div className="pointer-events-auto inline-flex max-w-[min(76vw,18rem)] items-center gap-1 rounded-full bg-slate-950/30 px-2 py-1 text-white shadow-sm backdrop-blur-sm">
                <span className="truncate px-1 text-xs font-bold [text-shadow:0_1px_3px_rgba(15,23,42,0.9)]">
                  {nearbyMeta.shortNameTh}
                </span>
                <button
                  type="button"
                  onClick={() => handleSelectLandmark(nearbyMeta.id, true, false)}
                  aria-label={`ดูรายละเอียด${nearbyMeta.shortNameTh}`}
                  title={`ดูรายละเอียด${nearbyMeta.shortNameTh}`}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white cursor-pointer"
                >
                  <MoreHorizontal className="h-4 w-4" />
                </button>
              </div>
            ) : nearbyResident ? (
              <div className="pointer-events-auto w-[256px] sm:w-[276px] rounded-2xl bg-slate-950/42 backdrop-blur-md border border-cyan-300/40 shadow-[0_8px_28px_rgba(8,145,178,0.22)] text-white p-2.5 space-y-2">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold text-cyan-200 flex items-center gap-1 truncate">
                    <Home className="w-3 h-3 text-amber-300 shrink-0" />
                    <span className="truncate">ระบบ · บ้านของ {nearbyResident.shortNameTh}</span>
                  </p>
                  <p className="text-[10.5px] text-white/85 truncate mt-0.5">
                    เข้าชมห้อง 3D · กดถูกใจ · ช่วยดูแลบ้าน
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('light');
                      setInspectedResidentId(nearbyResident.userId);
                    }}
                    className="h-8 px-2 rounded-xl bg-amber-300/85 hover:bg-amber-200 text-slate-950 text-[11px] font-black flex items-center justify-center gap-1 cursor-pointer transition whitespace-nowrap"
                  >
                    <span className="font-mono text-[10px] opacity-80">A</span>
                    <span className="truncate">เยี่ยมชมบ้าน</span>
                  </button>
                  <button
                    type="button"
                    disabled={nearbyResident.helpedToday}
                    onClick={() => handleHelpNeighbor(nearbyResident.userId)}
                    className="h-8 px-2 rounded-xl bg-emerald-400/20 hover:bg-emerald-400/35 disabled:opacity-45 border border-emerald-300/45 text-emerald-100 text-[11px] font-black flex items-center justify-center gap-1 cursor-pointer disabled:cursor-not-allowed transition whitespace-nowrap"
                  >
                    <span className="font-mono text-[10px] text-amber-300">B</span>
                    <span className="truncate">
                      {nearbyResident.helpedToday ? 'ช่วยแล้ว' : 'ช่วยบ้าน (+15)'}
                    </span>
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        )}

      {/* FLOATING PLACED BUILDING INSPECTOR CARD (Translucent Glass) */}
      {!zenHud && drawerMode === 'none' && selectedPlacedItem && selectedPlacedBlueprint && (
        <div
          className="pointer-events-auto fixed z-30 inset-x-2.5 bottom-2.5 sm:inset-x-auto sm:right-3 sm:top-14 sm:bottom-auto sm:w-80 max-h-[60%] sm:max-h-[calc(100%-5.25rem)] flex flex-col rounded-3xl overflow-hidden bg-slate-950/45 backdrop-blur-md border border-white/25 shadow-xl text-white"
        >
          <div className="px-4 py-3 border-b border-white/15 bg-white/5 flex items-start justify-between gap-2">
            <div>
              <p className="text-[10px] font-mono font-black text-emerald-300 uppercase">
                สิ่งปลูกสร้างในเมือง · Lv.{selectedPlacedItem.level}/3
              </p>
              <h4 className="text-sm font-black text-white">{selectedPlacedBlueprint.nameTh}</h4>
            </div>
            <button
              type="button"
              onClick={() => setSelectedPlacedItemId(null)}
              className="w-7 h-7 rounded-lg bg-white/15 hover:bg-white/25 border border-white/20 text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="p-4 space-y-3 overflow-y-auto">
            <p className="text-xs text-white/90 leading-relaxed">{selectedPlacedBlueprint.descTh}</p>
            <div className="grid grid-cols-2 gap-2 text-[11px] font-mono tabular-nums">
              <div className="p-2 rounded-xl bg-white/10 border border-white/15">
                <p className="text-slate-200/85 font-bold">ประชากรที่เพิ่ม</p>
                <p className="font-black text-sky-300">
                  +{Math.round(selectedPlacedBlueprint.populationGain * (1 + (selectedPlacedItem.level - 1) * 0.55))} คน
                </p>
              </div>
              <div className="p-2 rounded-xl bg-white/10 border border-white/15">
                <p className="text-slate-200/85 font-bold">ภาษีชุมชน/วัน</p>
                <p className="font-black text-amber-300">
                  +{Math.round(selectedPlacedBlueprint.dailyTaxIncome * (1 + (selectedPlacedItem.level - 1) * 0.55))} เหรียญ
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              {selectedPlacedItem.level < 3 ? (
                <button
                  type="button"
                  onClick={() => {
                    const res = upgradeTownBuilding(cityState, selectedPlacedItem.id, farmState.coins);
                    handleApplyCityResult(res);
                  }}
                  className="flex-1 h-9 px-3 rounded-xl bg-emerald-400/85 hover:bg-emerald-300/95 text-slate-950 text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <ArrowUpCircle className="w-4 h-4 shrink-0" />
                  <span>
                    อัปเกรด Lv.{selectedPlacedItem.level + 1} (-
                    {Math.round(
                      selectedPlacedBlueprint.costCoins * (selectedPlacedItem.level === 1 ? 0.85 : 1.25)
                    ).toLocaleString()}
                    )
                  </span>
                </button>
              ) : (
                <div className="flex-1 h-9 px-3 rounded-xl bg-white/10 border border-white/15 text-emerald-300 text-xs font-black flex items-center justify-center whitespace-nowrap">
                  อัปเกรดสูงสุด (Lv.3)
                </div>
              )}
              <button
                type="button"
                onClick={() => handleApplyCityResult(rotateTownBuilding(cityState, selectedPlacedItem.id))}
                title="หมุนทิศทาง 90 องศา"
                className="h-9 px-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-sky-200 text-xs font-black flex items-center gap-1 cursor-pointer shrink-0"
              >
                <RotateCw className="w-3.5 h-3.5" />
                <span>90°</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const res = removeTownBuilding(cityState, selectedPlacedItem.id);
                  handleApplyCityResult(res);
                  if (res.ok) setSelectedPlacedItemId(null);
                }}
                title="รื้อถอนและรับคืนทุน 50%"
                className="h-9 px-2.5 rounded-xl bg-rose-400/80 hover:bg-rose-300 text-slate-950 text-xs font-black flex items-center gap-1 cursor-pointer shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>รื้อ</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FLOATING RESIDENT HOUSE INSPECTOR CARD (Translucent Glass) */}
      {!zenHud && drawerMode === 'none' && inspectedResident && (
        <div
          className="pointer-events-auto fixed z-30 right-2.5 bottom-[74px] sm:right-3 sm:top-14 sm:bottom-auto w-[min(320px,calc(100vw-1.25rem))] text-white"
        >
          <div className="flex items-start justify-between gap-2 px-1 py-1">
            <div className="min-w-0">
              <p className="text-[10px] font-mono font-black text-emerald-200 uppercase [text-shadow:0_1px_3px_rgba(15,23,42,0.95)]">
                แปลงที่ {inspectedResident.lotNumber} · {inspectedResident.zoneLabelTh}
              </p>
              <h4 className="text-[13px] font-black text-white truncate [text-shadow:0_1px_4px_rgba(15,23,42,0.95)]">
                บ้านของ {inspectedResident.ownerNameTh}
              </h4>
              <p className="text-[10px] font-semibold text-amber-100/90 truncate [text-shadow:0_1px_3px_rgba(15,23,42,0.95)]">
                {inspectedResident.homeNameTh} · {inspectedResident.careerNameTh}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setInspectedResidentId(null)}
              aria-label="ปิดรายละเอียดบ้าน"
              className="w-8 h-8 rounded-full text-white/90 hover:text-white flex items-center justify-center cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="px-1 pb-1 space-y-1">
            <div className="flex items-center gap-3 text-[10px] font-bold tabular-nums [text-shadow:0_1px_3px_rgba(15,23,42,0.95)]">
              <span className="text-white/85">
                อบอุ่น <span className="text-emerald-200">{inspectedResident.comfortScore}/350</span>
              </span>
              <span className="text-white/85">
                ถูกใจ <span className="text-rose-200">{inspectedResident.heartsCount} ❤️</span>
              </span>
            </div>

            {(() => {
              const traditionNotice = checkCrossGenderHouseEntry({
                playerGender,
                targetGender: inspectedResident.gender || inspectedResident.wardrobe?.gender,
              });
              if (!traditionNotice) return null;
              return (
                <p
                  className={`text-[10px] font-semibold leading-snug [text-shadow:0_1px_3px_rgba(15,23,42,0.95)] ${
                    traditionNotice === 'male_entering_female'
                      ? 'text-amber-100'
                      : 'text-rose-100'
                  }`}
                >
                  {traditionNotice === 'male_entering_female'
                    ? `ธรรมเนียมไทย: เข้าบ้านฝ่ายหญิงจะถูกจับหมั้นหมาย (${getEngagementFeeForHomeTier(inspectedResident.homeId).toLocaleString()}🪙)`
                    : 'ธรรมเนียมไทย: เข้าบ้านฝ่ายชายจะเสียคะแนนความเป็นกุลสตรี (-15)'}
                </p>
              );
            })()}

            <div className="grid grid-cols-2 gap-x-1 gap-y-0">
              <button
                type="button"
                onClick={() => {
                  const matchedCard = dreamNeighbors.find((n) => n.id === inspectedResident.userId);
                  requestEnterNeighborHouse('dream_room', inspectedResident, matchedCard);
                }}
                className="min-h-8 px-1.5 text-amber-100 hover:text-amber-50 text-[10.5px] font-bold flex items-center gap-1 [text-shadow:0_1px_3px_rgba(15,23,42,0.95)] cursor-pointer"
              >
                <Home className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">เข้าชมห้อง 3D</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const matchedCard = dreamNeighbors.find((n) => n.id === inspectedResident.userId);
                  if (matchedCard) {
                    requestEnterNeighborHouse('dream_plot', inspectedResident, matchedCard);
                  }
                }}
                className="min-h-8 px-1.5 text-sky-100 hover:text-sky-50 text-[10.5px] font-bold flex items-center gap-1 [text-shadow:0_1px_3px_rgba(15,23,42,0.95)] cursor-pointer"
              >
                <Blocks className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">ลาน Voxel 3D</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleToggleHeartNeighbor(inspectedResident.userId)}
                className={`h-8 px-3 rounded-xl text-xs font-black flex items-center gap-1 cursor-pointer tabular-nums [text-shadow:0_1px_3px_rgba(15,23,42,0.95)] ${
                  inspectedResident.likedByMe
                    ? 'text-rose-100'
                    : 'text-rose-200 hover:text-rose-100'
                }`}
              >
                <Heart className={`w-3.5 h-3.5 ${inspectedResident.likedByMe ? 'fill-rose-300 text-rose-300' : 'text-rose-300'}`} />
                <span>{inspectedResident.likedByMe ? 'ถูกใจแล้ว' : 'ถูกใจ'}</span>
              </button>
              <button
                type="button"
                disabled={inspectedResident.helpedToday}
                onClick={() => handleHelpNeighbor(inspectedResident.userId)}
                className="min-h-8 px-1.5 text-emerald-100 hover:text-emerald-50 disabled:opacity-45 text-[10.5px] font-bold flex items-center gap-1 [text-shadow:0_1px_3px_rgba(15,23,42,0.95)] cursor-pointer whitespace-nowrap"
              >
                <HandHeart className="w-3.5 h-3.5 shrink-0" />
                <span>{inspectedResident.helpedToday ? 'ช่วยแล้ววันนี้' : 'ช่วยดูแลบ้าน (+15🪙)'}</span>
              </button>
            </div>

            {inspectedResident.shopItems.length > 0 && (
              <div className="pt-1 space-y-0.5">
                <p className="text-[10px] font-bold text-white/90 flex items-center gap-1 [text-shadow:0_1px_3px_rgba(15,23,42,0.95)]">
                  <Store className="w-3.5 h-3.5 text-amber-300" />
                  <span>แผงขายของหน้าบ้าน</span>
                </p>
                {inspectedResident.shopItems.slice(0, 2).map((item) => {
                  const matchedCard = dreamNeighbors.find((n) => n.id === inspectedResident.userId);
                  return (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 py-0.5"
                    >
                      <span className="text-[10px] font-semibold text-white/90 truncate [text-shadow:0_1px_3px_rgba(15,23,42,0.95)]">{item.titleTh}</span>
                      <button
                        type="button"
                        disabled={!matchedCard || farmState.coins < item.priceCoins}
                        onClick={() => matchedCard && handleBuyNeighborShopItem(matchedCard, item)}
                        className="min-h-7 px-1.5 text-amber-100 hover:text-amber-50 text-[10px] font-bold cursor-pointer disabled:opacity-45 shrink-0 tabular-nums"
                      >
                        ซื้อ {item.priceCoins}🪙
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* FLOATING SPATIAL LANDMARK INSPECTOR (Non-blocking card beside 3D building) */}
      {!zenHud && drawerMode === 'none' && inspectedLandmarkId && (
        <LandmarkInspectorCard
          spec={buildLandmarkInspectorSpec({
            landmarkId: inspectedLandmarkId,
            cityState,
            farmState,
            playerGems: effectiveGems,
            arcadeCount: arcadeCards.length,
            currentRole: currentUser?.role,
            onRunCityAction: handleApplyCityResult,
            onOpenDeepDistrict: (opts) => handleOpenDeepLandmarkView(inspectedLandmarkId, opts),
            onOpenArcadeFull: () => handleOpenDeepLandmarkView('arcade'),
            onLaunchArcadeSubTab,
            onOpenBossRaid,
            onOpenJobMiniGame: () => setShowWorkplaceMiniGame(true),
            onOpenUnderworldLottery: (tab) => {
              setInspectedLandmarkId(null);
              setUnderworldModalTab(tab);
            },
            onOpenCentralExamHub,
            onOpenCareerQuest,
            onOpenSchoolLandPlot: () => {
              setInspectedLandmarkId(null);
              setDrawerMode('school_land');
            },
            isLiveRoomEnabled,
            isBossRaidEnabled,
            careerAlignment: (() => {
              void careerQuestTick;
              const align = getCareerGameAlignmentForUser(effectiveSchoolId, effectiveUserId);
              return align
                ? {
                    alignedCityCareerIds: align.cityCareerIds,
                    careerTitleTh: align.career.titleTh,
                  }
                : undefined;
            })(),
          })}
          onClose={() => setInspectedLandmarkId(null)}
          onOpenDeepView={() => handleOpenDeepLandmarkView(inspectedLandmarkId)}
        />
      )}

      {/* REAL-LIFE SURVIVAL, BUDGET BREAKDOWN & BURNOUT MODAL */}
      {survivalModalOpen && (
        <SystemPopupShell
          zIndexClass="z-50"
          maxWidthClass="max-w-xl"
          eyebrow="หน้าต่างระบบ · เมืองจำลองชีวิตจริง"
          title="งบประมาณรายวัน, อุปสรรคชีวิต & ป้องกัน Burnout"
          icon={<HeartPulse className="w-4 h-4 text-emerald-300" />}
          accentTopGradient="from-emerald-300/85 via-cyan-300/90 to-amber-300/80"
          onClose={() => setSurvivalModalOpen(false)}
          ariaLabel="งบประมาณรายวันและสมดุลชีวิต"
          bodyClassName="p-3.5 sm:p-5 space-y-3.5"
        >
              {/* Section 1: Town Progress & Living Bills */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="game-slot p-3.5 rounded-2xl space-y-2">
                  <div className="flex items-center justify-between text-xs font-black text-emerald-300">
                    <span>ระดับเมือง Town-to-City</span>
                    <span className="font-mono tabular-nums">{townMetrics.population} / {townMetrics.nextPopulationTarget} คน</span>
                  </div>
                  <p className="text-sm font-black text-white">{townMetrics.tierTitleTh}</p>
                  <div className="h-2.5 w-full rounded-full bg-slate-900/65 overflow-hidden border border-white/15">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400 transition-all"
                      style={{
                        width: `${Math.min(100, Math.max(8, Math.round((townMetrics.population / Math.max(1, townMetrics.nextPopulationTarget)) * 100)))}%`,
                      }}
                    />
                  </div>
                  <div className="text-[11px] text-slate-300 flex items-center justify-between font-mono font-bold tabular-nums">
                    <span>ถนน {townMetrics.roadCount} · อาคาร {townMetrics.placedCount} · งาม {townMetrics.beautyScore}</span>
                    <span className="text-amber-300 font-black">ภาษี +{townMetrics.dailyCivicIncome}/วัน</span>
                  </div>
                </div>

                <div className="game-slot p-3.5 rounded-2xl space-y-1.5 text-xs">
                  <div className="flex items-center justify-between font-black text-amber-300">
                    <span>บิลค่าครองชีพเมื่อ +1 วัน</span>
                    <span className="font-mono tabular-nums">-{billBreakdown.totalBill} เหรียญ</span>
                  </div>
                  <div className="text-[11px] text-slate-200 space-y-0.5 font-mono font-semibold tabular-nums">
                    <div className="flex justify-between">
                      <span>ค่าเช่าบ้าน/สาธารณูปโภค:</span>
                      <span>-{billBreakdown.homeRentBill}</span>
                    </div>
                    {billBreakdown.commuteVehicleSave > 0 && (
                      <div className="flex justify-between text-emerald-300 font-bold">
                        <span>ประหยัดค่าน้ำมัน (EV):</span>
                        <span>+{billBreakdown.commuteVehicleSave}</span>
                      </div>
                    )}
                    {billBreakdown.roommateDiscount > 0 && (
                      <div className="flex justify-between text-sky-300 font-bold">
                        <span>แชร์ค่าบ้านกับรูมเมท:</span>
                        <span>+{billBreakdown.roommateDiscount}</span>
                      </div>
                    )}
                  </div>
                  {(cityState.unpaidBillDays || 0) > 0 && (
                    <p className="text-[11px] text-rose-300 font-black flex items-center gap-1 pt-1">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      ค้างบิลติดต่อกัน {cityState.unpaidBillDays} วัน (เครดิตถูกหักและเครียดเพิ่ม)
                    </p>
                  )}
                </div>
              </div>

              {/* Section 1B: Volunteer & 8-Strand Treasure Exploration Progress */}
              <div className="game-slot p-3.5 rounded-2xl flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <HandHeart className="w-4 h-4 text-emerald-300 shrink-0" />
                  <span className="font-black text-white">
                    จิตอาสา {cityState.volunteerPoints || 0} แต้ม (เก็บขยะ {cityState.volunteerCleanupCount || 0} ชิ้น)
                  </span>
                </div>
                <span className="font-mono font-bold text-amber-300 tabular-nums">
                  กรุสมบัติวันนี้ {(cityState.openedChestIds || []).length}/{ISLAND_TREASURE_CHESTS.length} · ตอบถูกสะสม{' '}
                  {cityState.treasureQuizzesWon || 0}
                </span>
              </div>

              {/* Section 2: Burnout Gauge & Recovery */}
              <div className="game-card p-4 rounded-2xl space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-black text-white flex items-center gap-1.5">
                      <ShieldAlert className={`w-4 h-4 ${burnoutStatus.score >= 56 ? 'text-rose-400' : 'text-sky-300'}`} />
                      สถานะสมดุลชีวิต: {burnoutStatus.labelTh}
                    </p>
                    <p className="text-[11px] text-slate-300 mt-0.5">{burnoutStatus.hintTh}</p>
                  </div>
                  <span className="game-slot px-2.5 py-1 rounded-xl text-sm font-mono font-black text-white tabular-nums shrink-0">
                    {burnoutStatus.score}/100
                  </span>
                </div>
                <div className="h-3 w-full rounded-full bg-slate-900/65 border border-white/15 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      burnoutStatus.level === 'burnout'
                        ? 'bg-gradient-to-r from-rose-400 to-rose-600'
                        : burnoutStatus.level === 'warning'
                          ? 'bg-gradient-to-r from-amber-400 to-orange-500'
                          : burnoutStatus.level === 'tired'
                            ? 'bg-gradient-to-r from-sky-400 to-sky-600'
                            : 'bg-gradient-to-r from-emerald-400 to-emerald-600'
                    }`}
                    style={{ width: `${Math.max(4, burnoutStatus.score)}%` }}
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleApplyCityResult(performTempleAction(cityState, 'meditate_free', farmState.coins))}
                    className="game-btn-amber h-8 px-3 rounded-xl text-xs font-black cursor-pointer"
                  >
                    นั่งสมาธิที่วัด (ฟรี · ลดเครียด)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleApplyCityResult(visitHospitalAction(cityState, 'check_in_wellness', farmState.coins))}
                    className="game-btn-emerald h-8 px-3 rounded-xl text-xs font-black cursor-pointer"
                  >
                    ตรวจสุขภาพฟรี (+8 HP)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleApplyCityResult(visitHospitalAction(cityState, 'rest_ward', farmState.coins))}
                    className="game-btn-rose h-8 px-3 rounded-xl text-xs font-black cursor-pointer tabular-nums"
                  >
                    พักฟื้นคลินิก (-
                    {Math.round(
                      80 *
                        (cityState.careerId === 'doctor_medic'
                          ? 0.4
                          : cityState.hasHealthInsurance
                            ? 0.5
                            : 1)
                    )}{' '}
                    เหรียญ)
                  </button>
                </div>
              </div>

              {/* Section 3: City Population Milestones */}
              <div className="game-card p-4 rounded-2xl space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-black text-white flex items-center gap-1.5">
                    <Trophy className="w-4 h-4 text-amber-300" />
                    <span>เป้าหมายพัฒนาเมือง 3D (City Milestones)</span>
                  </p>
                  <span className="text-[11px] font-mono font-black text-emerald-300 tabular-nums">
                    {(cityState.claimedCityMilestones || []).length}/{CITY_POPULATION_MILESTONES.length} ระดับ
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {CITY_POPULATION_MILESTONES.map((ms) => {
                    const claimed = (cityState.claimedCityMilestones || []).includes(ms.id);
                    const reached = townMetrics.population >= ms.targetPopulation;
                    return (
                      <div
                        key={ms.id}
                        className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 ${
                          claimed
                            ? 'bg-emerald-400/15 border-emerald-300/40'
                            : 'bg-white/8 border-white/15'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-[11px] font-black text-white truncate">{ms.titleTh}</p>
                          <p className="text-[10px] text-slate-300 font-mono tabular-nums">
                            +{ms.rewardCoins}🪙 · +{ms.rewardGems}💎 · Credit +{ms.rewardCredit}
                          </p>
                        </div>
                        {claimed ? (
                          <span className="text-[10px] font-black text-emerald-300 shrink-0">รับแล้ว</span>
                        ) : (
                          <button
                            type="button"
                            disabled={!reached}
                            onClick={() => handleApplyCityResult(claimCityPopulationMilestone(cityState, ms.id))}
                            className={`h-7 px-2.5 rounded-lg text-[10px] font-black shrink-0 cursor-pointer whitespace-nowrap ${
                              reached ? 'game-btn-amber' : 'game-slot text-slate-400 opacity-70 cursor-not-allowed'
                            }`}
                          >
                            {reached ? 'เคลมรางวัล' : `${townMetrics.population}/${ms.targetPopulation}`}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Section 4: Debt & Credit Health */}
              <div className="game-slot p-4 rounded-2xl flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-black text-white">
                    สินเชื่อคงค้าง {cityState.loans.length} สัญญา · Credit Score {cityState.creditScore}/850
                  </p>
                  <p className="text-[11px] text-slate-300">
                    {cityState.loans.length > 0
                      ? `ยอดรวมคงค้าง ${cityState.loans.reduce((s, l) => s + l.remainingDue, 0).toLocaleString()} เหรียญ`
                      : 'ปลอดหนี้สิน · พร้อมขอสินเชื่อขยายเมืองได้ที่ธนาคาร'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {cityState.loans.length > 0 && (
                    <button
                      type="button"
                      disabled={farmState.coins < 45}
                      onClick={() => handleApplyCityResult(restructureBankLoans(cityState, farmState.coins))}
                      className="game-btn-sky h-8 px-3 rounded-xl disabled:opacity-45 disabled:cursor-not-allowed text-xs font-black cursor-pointer"
                    >
                      ปรับโครงสร้างหนี้ (+3 วัน · -45)
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setSurvivalModalOpen(false);
                      handleSelectLandmark('bank', true);
                    }}
                    className="game-btn-cream h-8 px-3 rounded-xl text-xs font-black cursor-pointer"
                  >
                    ไปธนาคาร
                  </button>
                </div>
              </div>
        </SystemPopupShell>
      )}

      {/* UNCLUTTERED BOTTOM LAUNCHER */}
      {!zenHud && drawerMode === 'none' && !inspectedLandmarkId && (
        <div className="pointer-events-none absolute bottom-3 left-0 right-0 z-30 px-3 flex flex-col items-center gap-2">
          {/* Active Builder Contextual Bar */}
          {builderMode === 'paint_road' && (
            <div className="pointer-events-auto lifetown-system-surface bg-slate-950/60 backdrop-blur-md border border-cyan-300/35 max-w-2xl px-3 py-1.5 rounded-2xl flex flex-wrap items-center gap-2 text-xs text-white shadow-xl">
              <span className="font-black text-cyan-300 flex items-center gap-1.5">
                <Route className="w-3.5 h-3.5" />
                โหมดลากถนน Cozy:
              </span>
              <span className="text-slate-200 font-semibold">ลากนิ้วหรือเมาส์บนพื้นหญ้า (-15/เส้น)</span>
              <button
                type="button"
                onClick={() => handleApplyCityResult(removeLastTownRoad(cityState))}
                disabled={!(cityState.townLayout?.roadStrokes?.length)}
                className="game-btn-cream h-7 px-2.5 rounded-lg disabled:opacity-45 disabled:cursor-not-allowed text-amber-300 font-black flex items-center gap-1 cursor-pointer"
              >
                <Undo2 className="w-3 h-3" />
                <span>ย้อนกลับ</span>
              </button>
              <button
                type="button"
                onClick={() => setBuilderMode('explore')}
                className="game-btn-emerald h-7 px-2.5 rounded-lg font-black cursor-pointer"
              >
                เสร็จสิ้น
              </button>
            </div>
          )}

          {builderMode === 'place_prop' && (
            <div className="pointer-events-auto lifetown-system-surface bg-slate-950/60 backdrop-blur-md border border-cyan-300/35 max-w-4xl w-full sm:w-auto px-2.5 py-2 rounded-2xl space-y-1.5 text-white shadow-xl">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <div className="game-tab-tray p-0.5 rounded-xl flex items-center gap-1">
                  {(
                    [
                      { id: 'all', label: 'ทั้งหมด' },
                      { id: 'building', label: 'อาคาร' },
                      { id: 'prop', label: 'ตกแต่ง' },
                    ] as const
                  ).map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        setBlueprintCategory(cat.id);
                        if (cat.id !== 'all') {
                          const firstMatch = TOWN_BUILDING_BLUEPRINTS.find((b) => b.category === cat.id);
                          if (firstMatch) setSelectedBlueprintId(firstMatch.id);
                        }
                      }}
                      className={`h-6 px-2.5 rounded-lg font-black cursor-pointer whitespace-nowrap ${
                        blueprintCategory === cat.id ? 'game-btn-emerald' : 'text-slate-200 hover:text-white'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setBuilderMode('explore')}
                  className="game-btn-rose h-6 px-2.5 rounded-lg font-black cursor-pointer"
                >
                  เสร็จสิ้นวางอาคาร
                </button>
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                <button
                  type="button"
                  onClick={() => setPlacementRotationY((r) => (r + Math.PI / 2) % (Math.PI * 2))}
                  title="หมุนทิศทางอาคาร 90 องศา"
                  className="game-btn-cream h-8 px-2.5 rounded-lg text-cyan-200 text-xs font-black flex items-center gap-1 shrink-0 cursor-pointer tabular-nums"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  <span>{Math.round((placementRotationY * 180) / Math.PI) % 360}°</span>
                </button>
                <span className="w-px h-4 bg-white/20 shrink-0" />
                {TOWN_BUILDING_BLUEPRINTS.filter(
                  (bp) => blueprintCategory === 'all' || bp.category === blueprintCategory
                ).map((bp) => {
                  const active = selectedBlueprintId === bp.id;
                  const canAfford = farmState.coins >= bp.costCoins;
                  return (
                    <button
                      key={bp.id}
                      type="button"
                      onClick={() => setSelectedBlueprintId(bp.id)}
                      className={`px-2.5 py-1 rounded-xl text-left shrink-0 cursor-pointer ${
                        active ? 'game-btn-emerald' : 'game-card text-white'
                      }`}
                    >
                      <p className="text-[11px] font-black whitespace-nowrap">{bp.nameTh}</p>
                      <p
                        className={`text-[10px] font-mono font-bold tabular-nums ${
                          active
                            ? canAfford
                              ? 'text-amber-100'
                              : 'text-rose-100'
                            : canAfford
                              ? 'text-amber-300'
                              : 'text-rose-300'
                        }`}
                      >
                        {bp.costCoins} 🪙 · +{bp.populationGain} คน
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {builderMode === 'upgrade_prop' && !selectedPlacedItem && (
            <div className="pointer-events-auto lifetown-system-surface bg-slate-950/60 backdrop-blur-md border border-cyan-300/35 px-3 py-1.5 rounded-2xl text-xs text-white font-black flex items-center gap-2 shadow-xl">
              <span>แตะที่อาคารที่สร้างไว้เพื่ออัปเกรด Lv.1 → Lv.3 หรือรื้อถอน</span>
              <button
                type="button"
                onClick={() => setBuilderMode('explore')}
                className="game-btn-emerald h-7 px-2.5 rounded-lg font-black cursor-pointer"
              >
                เสร็จสิ้น
              </button>
            </div>
          )}

          {/* Clean Game-Native Bottom Bar: Time Watch Dial (Left) + Circular Orbs (Right) */}
          {builderMode === 'explore' && (
            <div className="pointer-events-none w-full flex items-end justify-between gap-3 px-0.5 sm:px-1">
              {/* Bottom-Left: Cohesive Time & Day Watch Dial */}
              <div className="pointer-events-auto h-11 pl-1.5 pr-1 rounded-full bg-slate-950/70 border border-white/25 text-white flex items-center gap-1.5 shadow-lg">
                <button
                  type="button"
                  onClick={handleCycleTime}
                  title={`ช่วงเวลา: ${currentTimeMeta.nameTh} · แตะเพื่อเปลี่ยนเวลาเอง`}
                  aria-label={`สลับช่วงเวลา (${currentTimeMeta.nameTh})`}
                  className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer transition shrink-0"
                >
                  {cityState.timeOfDay === 'night' || cityState.timeOfDay === 'evening' ? (
                    <Moon className="w-4 h-4 text-indigo-300" />
                  ) : (
                    <Sun className="w-4 h-4 text-amber-300" />
                  )}
                </button>
                <div className="text-[11px] font-mono font-bold tabular-nums leading-tight pr-0.5 min-w-0">
                  <span className="flex items-center gap-1 whitespace-nowrap">
                    <span>วันที่ {cityState.day}</span>
                    {effectiveAutoTimeOfDay && (
                      <span className="text-[9px] font-sans font-black text-sky-300">
                        · เวลาจริง
                      </span>
                    )}
                  </span>
                  <span className="block text-[9.5px] text-slate-300 font-sans truncate">
                    {currentTimeMeta.nameTh}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggleAutoTime()}
                  title={
                    effectiveAutoTimeOfDay
                      ? 'กำลังซิงค์กลางวัน-กลางคืนตามเวลาจริง — แตะเพื่อปิด'
                      : 'กำหนดเวลาเองอยู่ — แตะเพื่อเปิดซิงค์ตามเวลาจริง'
                  }
                  aria-label={
                    effectiveAutoTimeOfDay
                      ? 'ปิดโหมดกลางวันกลางคืนตามเวลาจริง'
                      : 'เปิดโหมดกลางวันกลางคืนตามเวลาจริง'
                  }
                  className={`w-8 h-8 rounded-full flex items-center justify-center cursor-pointer transition shrink-0 ${
                    effectiveAutoTimeOfDay
                      ? 'bg-sky-400 hover:bg-sky-300 text-slate-950 shadow'
                      : 'bg-white/15 hover:bg-white/25 text-slate-300'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleNewDay}
                  title="ขึ้นวันใหม่"
                  aria-label="ขึ้นวันใหม่ (+1 วัน)"
                  className="w-8 h-8 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 flex items-center justify-center cursor-pointer shadow transition shrink-0"
                >
                  <SkipForward className="w-4 h-4" />
                </button>
              </div>

              {/* Bottom-Right: Minimal Circular Game Orbs (No cluttered text-pill stacks) */}
              <div className="pointer-events-auto flex items-end gap-2.5">
                {(cityState.activeThief ||
                  cityState.activeScam ||
                  cityState.activeMultiStepScam ||
                  cityState.jailDaysRemaining > 0) && (
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('light');
                      setUnderworldModalTab(
                        cityState.jailDaysRemaining > 0 ? 'underground' : 'security'
                      );
                    }}
                    title="มีเหตุการณ์โจร/มิจฉาชีพ — แตะเพื่อจัดการ"
                    aria-label="จัดการเหตุการณ์โจรหรือมิจฉาชีพ"
                    className="w-11 h-11 rounded-full bg-rose-600 hover:bg-rose-500 border-2 border-white text-white flex items-center justify-center cursor-pointer shadow-xl animate-pulse"
                  >
                    <ShieldAlert className="w-5 h-5" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleToggleVehicleRide}
                  title={
                    cityState.vehicleId === 'walk'
                      ? 'เลือกซื้อยานพาหนะเพื่อขับขี่ในเมือง 3D'
                      : effectiveRidingVehicle
                        ? `กำลังขับ ${currentVehicle.nameTh} (×${activeSpeedMult}) · แตะเพื่อลงเดิน`
                        : `จอด ${currentVehicle.nameTh} · แตะเพื่อขึ้นขับ (×${getVehicleSpeedMultiplier(cityState.vehicleId)})`
                  }
                  aria-label={
                    cityState.vehicleId === 'walk'
                      ? 'ซื้อพาหนะ'
                      : effectiveRidingVehicle
                        ? 'ลงเดินเท้า'
                        : 'ขึ้นขับพาหนะ'
                  }
                  className="group relative flex flex-col items-center gap-0.5 cursor-pointer focus:outline-none"
                >
                  <span
                    className={`w-11 h-11 rounded-full border-2 border-white text-white flex items-center justify-center shadow-xl group-hover:scale-105 transition ${
                      cityState.vehicleId === 'walk'
                        ? 'bg-slate-700/35 hover:bg-slate-600/45 backdrop-blur-sm border-white/25'
                        : effectiveRidingVehicle
                          ? 'bg-cyan-400/20 hover:bg-cyan-300/30 backdrop-blur-sm border-cyan-200/35'
                          : 'bg-emerald-400/20 hover:bg-emerald-300/30 backdrop-blur-sm border-emerald-200/35'
                    }`}
                  >
                    {effectiveRidingVehicle ? (
                      <Footprints className="w-5 h-5" />
                    ) : (
                      <Car className="w-5 h-5" />
                    )}
                  </span>
                  <span className="text-[10px] font-black text-white [text-shadow:0_1px_3px_rgba(15,23,42,0.95)] whitespace-nowrap">
                    {cityState.vehicleId === 'walk'
                      ? 'พาหนะ'
                      : effectiveRidingVehicle
                        ? `ลงเดิน ×${activeSpeedMult}`
                        : 'ขึ้นรถ'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectLandmark('lifestyle', true)}
                  title={`บ้านของ ${currentPlayerStats.name}`}
                  aria-label={`ไปที่บ้านของ ${currentPlayerStats.name}`}
                  className="group flex flex-col items-center gap-0.5 cursor-pointer focus:outline-none"
                >
                  <span className="w-12 h-12 rounded-full bg-amber-300/20 hover:bg-amber-200/30 backdrop-blur-sm border-2 border-amber-100/35 text-amber-50 flex items-center justify-center shadow-lg group-hover:scale-105 transition">
                    <Home className="w-5 h-5" />
                  </span>
                  <span className="text-[10px] font-black text-white [text-shadow:0_1px_3px_rgba(15,23,42,0.95)] max-w-[68px] truncate">
                    บ้าน{currentPlayerStats.name.split(' ')[0]}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    setShowGameWheel(true);
                  }}
                  title="เปิดศูนย์คำสั่งเมือง LifeTown 3D"
                  aria-label="เปิดศูนย์คำสั่งเมือง"
                  className="group relative flex flex-col items-center gap-0.5 cursor-pointer focus:outline-none"
                >
                  <span className="w-12 h-12 rounded-full bg-sky-400/20 hover:bg-sky-300/30 backdrop-blur-sm border-2 border-sky-100/35 text-sky-50 flex items-center justify-center shadow-lg group-hover:scale-105 transition">
                    <Compass className="w-5 h-5" />
                  </span>
                  <span className="text-[10px] font-black text-white [text-shadow:0_1px_3px_rgba(15,23,42,0.95)]">
                    เมือง
                  </span>
                  {totalReadyQuests > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-amber-400 border border-white text-[10px] font-black font-mono text-slate-950 flex items-center justify-center tabular-nums">
                      {totalReadyQuests}
                    </span>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* OPTIONAL EXPANDED PANEL 1: FULL BUILDING / CITY DISTRICT MANAGEMENT */}
      {drawerMode === 'district' && (
        <div className="fixed inset-0 z-40 bg-slate-950/28 backdrop-blur-[2px] p-2 sm:p-4 lg:p-5 flex items-center justify-center sm:justify-end">
          <div
            className={`lifetown-system-surface relative w-full sm:w-[min(940px,calc(100%-2rem))] lg:w-[min(980px,calc(100%-3rem))] h-[calc(100%-1rem)] sm:h-[calc(100%-2rem)] max-h-[680px] rounded-2xl sm:rounded-3xl overflow-hidden bg-slate-950/64 backdrop-blur-md border border-cyan-300/35 flex flex-col text-white shadow-[0_16px_48px_rgba(2,6,23,0.45)]`}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-cyan-300/80 via-amber-300/90 to-emerald-300/75"
            />
            <header className="game-header-bar shrink-0 px-3 sm:px-4 py-2 sm:py-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-sky-400/20 border border-sky-300/40 text-sky-200 flex items-center justify-center shrink-0">
                  <DistrictIcon district={activeDistrict} className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm sm:text-base font-black text-white truncate">
                    {activeDistrictName}
                  </h3>
                  <p className="text-[11px] font-semibold text-slate-300 truncate">
                    {LANDMARK_MAP[activeDistrict as IslandLandmarkId]?.subtitleTh ||
                      'จัดการกิจกรรมและรายได้ในอาคารนี้'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {activeDistrict === 'gardens' && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <div className="game-tab-tray flex items-center gap-1 p-1 rounded-xl">
                      <button
                        type="button"
                        onClick={() => {
                          if (onSwitchToFarmPlots) {
                            setDrawerMode('none');
                            onSwitchToFarmPlots();
                          } else {
                            setGardenSubTab('plots');
                          }
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-black cursor-pointer whitespace-nowrap ${
                          gardenSubTab === 'plots' ? 'game-btn-emerald' : 'game-btn-cream'
                        }`}
                      >
                        แปลงปลูกผัก & กิจการสวน
                      </button>
                      <button
                        type="button"
                        onClick={() => setGardenSubTab('neighbors')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-black cursor-pointer whitespace-nowrap ${
                          gardenSubTab === 'neighbors' ? 'game-btn-emerald' : 'game-btn-cream'
                        }`}
                      >
                        สวนเพื่อนบ้านในเมือง
                      </button>
                    </div>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => setDrawerMode('none')}
                  className="game-btn-cream h-8 sm:h-9 px-2.5 sm:px-3 rounded-xl text-xs font-black flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <X className="w-4 h-4" />
                  <span>กลับเมือง 3D</span>
                </button>
              </div>
            </header>

            {activeDistrict === 'gardens' && gardenSubTab === 'plots' ? (
              onSwitchToFarmPlots ? (
                <div className="flex-1 min-h-0 p-4 flex items-center justify-center">
                  <div className="game-card max-w-md w-full rounded-3xl p-5 text-center space-y-3">
                    <p className="text-base font-black text-white">
                      เปิดสวนเกษตร 3D แบบเต็มจอ
                    </p>
                    <p className="text-xs text-slate-200 leading-relaxed">
                      ปลูกผัก รดน้ำ เสิร์ฟคาเฟ่ และผลิตสินค้าในสวน 3D โดยไม่ซ้อนหน้าจอสองชั้น
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setDrawerMode('none');
                        onSwitchToFarmPlots();
                      }}
                      className="game-btn-emerald w-full h-10 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <ArrowRight className="w-4 h-4" />
                      <span>ไปยังสวนเกษตร 3D</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex-1 min-h-0 p-2 sm:p-3 flex flex-col">
                  <Suspense
                    fallback={
                      <div className="flex-1 flex items-center justify-center rounded-2xl bg-slate-950/45 border border-cyan-300/25 text-xs font-bold text-cyan-100">
                        กำลังเปิดแปลงปลูกผัก...
                      </div>
                    }
                  >
                    <EmbeddedGardenWorkspace
                      embeddedInIsland={true}
                      initialWorldMode="farm"
                      externalTimeOfDay={cityState.timeOfDay}
                      lang={lang}
                      currentUser={currentUser}
                      currentRole={currentUser?.role || 'student'}
                      students={students}
                      playerScores={playerScores}
                      rewardItems={rewardItems}
                      onEarnRewards={onEarnRewards}
                      onRedeemReward={onRedeemReward}
                    />
                  </Suspense>
                </div>
              )
            ) : (
              <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-5">
                <LifeCityDistrictPanel
                  district={activeDistrict}
                  lang={lang}
                  farmState={farmState}
                  cityState={cityState}
                  playerGems={effectiveGems}
                  students={students}
                  playerGender={playerGender}
                  showHeader={false}
                  hideFarmSwitchBanner={activeDistrict === 'gardens'}
                  initialCommunitySubTab={communityTabOverride}
                  rewardItems={rewardItems}
                  onRedeemReward={onRedeemReward}
                  onBuySeed={handleBuySeedInCity}
                  onOpenGovernanceModal={(tab) => setGovernanceModalTab(tab)}
                  onOpenCentralExamHub={onOpenCentralExamHub}
                  onOpenLearningPassport={
                    currentUser?.role === 'student'
                      ? () => {
                          setLearningPassportInitialTab('onet');
                          setLearningPassportOpen(true);
                        }
                      : undefined
                  }
                  onOpenCareerQuest={onOpenCareerQuest}
                  onOpenSchoolLandPlot={() => setDrawerMode('school_land')}
                  academicLoanDiscountPct={academicPerks.loanInterestDiscountPct}
                  onRunAction={(res) => handleApplyCityResult(res)}
                  onSwitchToFarm={() => setGardenSubTab('plots')}
                  onSelectDistrict={(d) => {
                    if (d === 'overview') {
                      setDrawerMode('none');
                      return;
                    }
                    const lmId = districtToLandmarkId(d);
                    handleSelectLandmark(lmId, lmId !== 'arcade');
                  }}
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* OPTIONAL EXPANDED PANEL 1B: ISOMETRIC SCHOOL LAND & PERSONAL DREAM PLOT VOXEL BUILDER */}
      {(drawerMode === 'school_land' || drawerMode === 'dream_plot') && (
        <Suspense
          fallback={
            <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-md flex items-center justify-center text-xs font-bold text-cyan-100">
              กำลังเปิดพื้นที่ Voxel 3D...
            </div>
          }
        >
          <LazyVoxelEngine
            schoolId={effectiveSchoolId}
            currentUser={currentUser}
            students={students}
            attendance={attendance}
            plotMode={drawerMode === 'dream_plot' ? 'dream_plot' : 'school_land'}
            plotOwnerId={
              drawerMode === 'dream_plot'
                ? visitingNeighbor?.id || effectiveUserId
                : undefined
            }
            plotOwnerName={
              drawerMode === 'dream_plot'
                ? visitingNeighbor?.nameTh || currentPlayerStats.name
                : undefined
            }
            readOnly={
              drawerMode === 'dream_plot' &&
              Boolean(visitingNeighbor && visitingNeighbor.id !== effectiveUserId)
            }
            heartsCount={visitingNeighbor?.heartsCount ?? 0}
            likedByMe={
              visitingNeighbor
                ? dreamTownState.likedNeighborIds.includes(visitingNeighbor.id)
                : false
            }
            onToggleHeart={
              visitingNeighbor
                ? () => handleToggleHeartNeighbor(visitingNeighbor.id)
                : undefined
            }
            onEnterInteriorRoom={
              drawerMode === 'dream_plot' && !visitingNeighbor
                ? () => setDrawerMode('dream_room')
                : undefined
            }
            onClose={() => {
              setVisitingNeighbor(null);
              setDrawerMode('none');
            }}
          />
        </Suspense>
      )}

      {/* OPTIONAL EXPANDED PANEL 1C: 3D ISOMETRIC DREAM ROOM DECORATOR */}
      {drawerMode === 'dream_room' && (
        <Suspense
          fallback={
            <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-md flex items-center justify-center text-xs font-bold text-cyan-100">
              กำลังเปิดห้องในฝัน 3D...
            </div>
          }
        >
          <LazyDreamRoom3DModal
            dreamState={
              visitingRoomNeighbor
                ? {
                    ...createDefaultDreamTownState(
                      effectiveSchoolId,
                      visitingRoomNeighbor.userId,
                      visitingRoomNeighbor.ownerNameTh
                    ),
                    roomDecor: visitingRoomNeighbor.roomDecor,
                    wardrobe: visitingRoomNeighbor.wardrobe,
                    houseColorHex: visitingRoomNeighbor.houseColorHex,
                    equippedExteriorDecorIds: visitingRoomNeighbor.equippedExteriorDecorIds,
                  }
                : dreamTownState
            }
            coins={farmState.coins}
            readOnly={Boolean(visitingRoomNeighbor)}
            inviteableGuests={visitingRoomNeighbor ? [] : inviteableRoomGuests}
            invitedGuestId={invitedRoomGuestId}
            onInviteGuest={setInvitedRoomGuestId}
            onHangoutSession={handleRoomHangoutSession}
            onPlaceFurniture={handlePlaceRoomFurniture}
            onBuyFurnitureToBag={handleBuyFurnitureToBag}
            onRotateFurniture={handleRotateRoomFurniture}
            onRemoveFurniture={handleRemoveRoomFurniture}
            onUpdateThemes={handleUpdateRoomThemes}
            onUnlockOrSelectTheme={handleUnlockOrSelectRoomTheme}
            onClose={() => {
              setVisitingRoomNeighbor(null);
              setDrawerMode('none');
            }}
          />
        </Suspense>
      )}

      {/* POP-UP UNIFIED DREAM TOWN MENU HUB */}
      {drawerMode === 'dream_menu' && (
        <DreamTownMenuModal
          initialTab={dreamMenuInitialTab}
          dreamState={dreamTownState}
          comfortScore={roomComfortScore}
          neighbors={dreamNeighbors}
          townTierTitleTh={townMetrics.tierTitleTh}
          townPopulation={townMetrics.population}
          townNextPopulation={townMetrics.nextPopulationTarget}
          coins={farmState.coins}
          gems={effectiveGems}
          builderMode={builderMode}
          cameraPreset={cameraPreset}
          showTouchPad={showTouchPad}
          ambienceOn={ambienceOn && !effectiveMusicMuted}
          timeLabelTh={currentTimeMeta.nameTh}
          dayNumber={cityState.day}
          totalReadyQuests={totalReadyQuests}
          honorBadgeInfo={honorBadgeInfo}
          careerId={cityState.careerId}
          onClose={() => setDrawerMode('none')}
          onOpenMyRoom3D={() => {
            setVisitingRoomNeighbor(null);
            setDrawerMode('dream_room');
          }}
          onOpenMyDreamPlot={() => {
            setVisitingNeighbor(null);
            setDrawerMode('dream_plot');
          }}
          onOpenSchoolLandPlot={() => {
            setVisitingNeighbor(null);
            setDrawerMode('school_land');
          }}
          onOpenProfileDrawer={(subTab) => {
            setProfileSubTab(subTab);
            setDrawerMode('profile');
          }}
          onSelectBuilderMode={(mode) => {
            setInspectedLandmarkId(null);
            setSelectedPlacedItemId(null);
            setInspectedResidentId(null);
            setBuilderMode(mode);
          }}
          onWarpLandmark={(id) => handleSelectLandmark(id, true)}
          onUpdateWardrobe={handleUpdateWardrobe}
          onRenameTown={handleRenameDreamTown}
          onVisitNeighborPlot={(neighbor) => {
            const target =
              residentHouses.find((h) => h.userId === neighbor.id) ||
              buildResidentHouseFromCard(neighbor);
            requestEnterNeighborHouse('dream_plot', target, neighbor);
          }}
          onFocusNeighborHouse={(neighbor) => {
            const target = residentHouses.find((h) => h.userId === neighbor.id);
            if (!target) return;
            setInspectedLandmarkId(null);
            setSelectedPlacedItemId(null);
            setInspectedResidentId(target.userId);
            setWarpTarget({
              x: target.plotX + Math.sin(target.plotRotY) * 4.2,
              z: target.plotZ + Math.cos(target.plotRotY) * 4.2,
              focusX: target.plotX,
              focusZ: target.plotZ,
              nonce: Date.now(),
            });
          }}
          onVisitNeighborRoom={(neighbor) => {
            const target =
              residentHouses.find((h) => h.userId === neighbor.id) ||
              buildResidentHouseFromCard(neighbor);
            requestEnterNeighborHouse('dream_room', target, neighbor);
          }}
          onToggleHeartNeighbor={handleToggleHeartNeighbor}
          onHelpNeighbor={handleHelpNeighbor}
          onVoteHouseContest={handleVoteHouseContest}
          onHireNeighborHelper={handleHireNeighborHelper}
          onFulfillSupplyContract={handleFulfillSupplyContract}
          onBidNeighborShopItem={handleBidNeighborShopItem}
          onAddShopListing={handleAddShopListing}
          onRemoveShopListing={handleRemoveShopListing}
          onBuyNeighborShopItem={handleBuyNeighborShopItem}
          onToggleCameraPreset={() => {
            setCameraPreset((p) => (p === 'diorama' ? 'follow' : 'diorama'));
          }}
          onToggleTouchPad={() => {
            setShowTouchPad((v) => !v);
          }}
          onToggleAmbience={() => {
            if (effectiveMusicMuted) {
              handleToggleMusicMuted();
              setAmbienceOn(true);
            } else {
              setAmbienceOn((v) => !v);
            }
          }}
          onCycleTime={handleCycleTime}
          autoTimeOfDay={effectiveAutoTimeOfDay}
          onToggleAutoTime={() => handleToggleAutoTime()}
          onAdvanceDay={handleNewDay}
          onOpenSurvivalModal={() => setSurvivalModalOpen(true)}
          onOpenSchoolLogin={onOpenSchoolLogin}
        />
      )}

      {/* OPTIONAL EXPANDED PANEL 2: GEMINARCADE PIER & ARENA HUB */}
      {drawerMode === 'arcade' && (
        <div className="fixed inset-0 z-40 bg-slate-950/32 backdrop-blur-[2px] flex justify-end">
          <div className="lifetown-system-surface relative w-full max-w-4xl h-full bg-slate-950/64 backdrop-blur-md border-l border-cyan-300/35 flex flex-col text-white shadow-[0_24px_70px_rgba(2,6,23,0.55)]">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-rose-300/80 via-cyan-300/90 to-amber-300/80"
            />
            <header className="game-header-bar shrink-0 px-4 py-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-rose-400/20 border border-rose-300/40 text-rose-200 flex items-center justify-center shrink-0">
                  <Gamepad2 className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm sm:text-base font-black text-white truncate">
                    GeminArcade ท่าเรือเกมส์การเรียนรู้
                  </h3>
                  <p className="text-[11px] font-semibold text-slate-300 truncate">
                    รวมทุกเกมส์แข่งขัน ห้องแข่งสด PIN, บอสเรด, 3D Royale และแล็บทดลอง
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDrawerMode('none')}
                className="game-btn-cream h-9 px-3 rounded-xl text-xs font-black flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <X className="w-4 h-4" />
                <span>กลับเมือง 3D</span>
              </button>
            </header>

            <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-5">
              {/* Featured Multiplayer & Special Modes */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {isLiveRoomEnabled && onLaunchArcadeSubTab && (
                  <button
                    type="button"
                    onClick={() => onLaunchArcadeSubTab('live_room')}
                    className="p-4 rounded-2xl bg-sky-400/14 hover:bg-sky-400/22 border border-sky-300/40 text-left flex items-center gap-3 hover:-translate-y-0.5 transition cursor-pointer"
                  >
                    <div className="w-10 h-10 rounded-xl bg-sky-400/25 border border-sky-300/45 text-sky-200 flex items-center justify-center shrink-0">
                      <Radio className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] font-mono font-black text-sky-300 uppercase">
                        Live 6-Digit PIN
                      </p>
                      <p className="text-xs font-black text-white truncate">
                        ห้องแข่งสดทั้งห้องเรียน
                      </p>
                    </div>
                  </button>
                )}

                {onOpenBossRaid && isBossRaidEnabled && (
                  <button
                    type="button"
                    onClick={onOpenBossRaid}
                    className="p-4 rounded-2xl bg-orange-400/14 hover:bg-orange-400/22 border border-orange-300/40 text-left flex items-center gap-3 hover:-translate-y-0.5 transition cursor-pointer"
                  >
                    <div className="w-10 h-10 rounded-xl bg-orange-400/25 border border-orange-300/45 text-orange-200 flex items-center justify-center shrink-0">
                      <Flame className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] font-mono font-black text-orange-300 uppercase">
                        Co-op Boss Raid
                      </p>
                      <p className="text-xs font-black text-white truncate">
                        ศึกปราบบอสทั้งห้องเรียน
                      </p>
                    </div>
                  </button>
                )}

                {onOpenCareerQuest && (
                  <button
                    type="button"
                    onClick={onOpenCareerQuest}
                    className="p-4 rounded-2xl bg-violet-400/14 hover:bg-violet-400/22 border border-violet-300/40 text-left flex items-center gap-3 hover:-translate-y-0.5 transition cursor-pointer"
                  >
                    <div className="w-10 h-10 rounded-xl bg-violet-400/25 border border-violet-300/45 text-violet-200 flex items-center justify-center shrink-0">
                      <Compass className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] font-mono font-black text-violet-300 uppercase">
                        Career Quest AI
                      </p>
                      <p className="text-xs font-black text-white truncate">
                        เส้นทางอาชีพในฝัน
                      </p>
                    </div>
                  </button>
                )}
              </div>

              {/* Filter + Teacher Question Bank / Hall of Fame Shortcuts */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="game-tab-tray p-1 rounded-2xl flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                  {(
                    [
                      { id: 'all', label: `ทั้งหมด (${arcadeCards.length})` },
                      { id: 'arcade', label: 'Arcade ไวๆ' },
                      { id: 'battle', label: 'ดวล & 3D' },
                      { id: 'lab', label: 'แล็บจำลอง' },
                    ] as const
                  ).map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setArcadeFilter(cat.id)}
                      className={`h-8 px-3 rounded-xl text-xs font-black shrink-0 cursor-pointer ${
                        arcadeFilter === cat.id ? 'game-btn-sky' : 'game-btn-cream'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1.5">
                  {onOpenHallOfFame && (
                    <button
                      type="button"
                      onClick={onOpenHallOfFame}
                      className="game-btn-amber h-8 px-3 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer"
                    >
                      <Trophy className="w-3.5 h-3.5" />
                      <span>หอเกียรติยศ 3D</span>
                    </button>
                  )}
                  {canManageBank && onLaunchArcadeSubTab && (
                    <button
                      type="button"
                      onClick={() => onLaunchArcadeSubTab('bank')}
                      className="game-btn-cream h-8 px-3 rounded-xl text-sky-700 text-xs font-black cursor-pointer"
                    >
                      คลังข้อสอบ
                    </button>
                  )}
                  {canManageBank && onOpenCentralExamHub && (
                    <button
                      type="button"
                      onClick={onOpenCentralExamHub}
                      className="game-btn-cream h-8 px-3 rounded-xl text-cyan-700 text-xs font-black cursor-pointer"
                    >
                      ข้อสอบกลาง
                    </button>
                  )}
                </div>
              </div>

              {/* Clean Game Cards Grid */}
              {filteredArcadeCards.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {filteredArcadeCards.map((card) => {
                    const Icon = card.icon;
                    return (
                      <button
                        key={card.id}
                        type="button"
                        onClick={() => onLaunchArcadeSubTab?.(card.id)}
                        className="game-card group text-left rounded-2xl overflow-hidden hover:-translate-y-0.5 transition flex flex-col justify-between cursor-pointer"
                      >
                        <div className="relative aspect-video w-full overflow-hidden bg-[#EFE6D2]">
                          <img
                            src={card.imageUrl}
                            alt={card.titleTh}
                            loading="lazy"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-[#2B2014]/82 via-[#2B2014]/22 to-transparent" />
                          <div className="absolute top-2.5 left-2.5 w-8 h-8 rounded-xl bg-[#2B2014]/80 border border-white/30 flex items-center justify-center">
                            <Icon className={`w-4 h-4 ${card.accentText}`} />
                          </div>
                          <span className="absolute bottom-2 left-3 text-[10px] font-mono font-black text-[#FFFDF5] uppercase">
                            {card.tagEn}
                          </span>
                        </div>
                        <div className="p-3.5 space-y-1.5">
                          <h4 className="text-sm font-black text-[#2C2218] group-hover:text-sky-700 transition-colors">
                            {card.titleTh}
                          </h4>
                          <p className="text-[11px] text-[#6E5C46] line-clamp-2">
                            {card.descriptionTh}
                          </p>
                          <div className="pt-2 border-t border-[#EFE6D2] flex items-center justify-between text-[11px]">
                            <span className="text-[#6E5C46] font-semibold">{card.strandsTh}</span>
                            <span className="font-black text-sky-700">เข้าเล่น →</span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="game-slot p-6 rounded-2xl text-center space-y-3">
                  <p className="text-sm font-black text-[#2C2218]">
                    พร้อมเข้าสู่มินิเกมส์การเรียนรู้ทั้ง 7 โหมด
                  </p>
                  <p className="text-xs text-[#6E5C46]">
                    Meteor Blaster, Match & Memory, Word Builder, ChronoSort, 1v1 Duel, 3D Royale และ Subject Labs
                  </p>
                  {onLaunchArcadeSubTab && (
                    <button
                      type="button"
                      onClick={() => onLaunchArcadeSubTab('meteor_blaster')}
                      className="game-btn-sky h-10 px-5 rounded-xl text-xs font-black cursor-pointer"
                    >
                      เปิดศูนย์เกมส์อารีน่า
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* OPTIONAL EXPANDED PANEL 3: PLAYER PROFILE, QUESTS, LEADERBOARD & REWARD SHOP */}
      {drawerMode === 'profile' && (
        <div className="fixed inset-0 z-40 bg-slate-950/32 backdrop-blur-[2px] flex justify-end">
          <div className="lifetown-system-surface relative w-full max-w-4xl h-full bg-slate-950/64 backdrop-blur-md border-l border-cyan-300/35 flex flex-col text-white shadow-[0_24px_70px_rgba(2,6,23,0.55)]">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-cyan-300/85 via-amber-300/90 to-emerald-300/80"
            />
            <header className="game-header-bar shrink-0 px-4 py-3 flex items-center justify-between gap-2">
              <div className="game-tab-tray p-1 rounded-2xl flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                {(
                  [
                    { id: 'overview', label: 'โปรไฟล์ & สิทธิ์ชีวิต', icon: Backpack },
                    { id: 'quests', label: `ภารกิจ (${totalReadyQuests})`, icon: Award },
                    { id: 'leaderboard', label: 'อันดับเมือง & EXP', icon: Trophy },
                    { id: 'shop', label: 'ร้านแลกของ & กรอบ', icon: ShoppingBag },
                  ] as const
                ).map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setProfileSubTab(id)}
                    className={`h-9 px-3 rounded-xl text-xs font-black flex items-center gap-1.5 shrink-0 whitespace-nowrap cursor-pointer ${
                      profileSubTab === id ? 'game-btn-sky' : 'game-btn-cream'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{label}</span>
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setDrawerMode('none')}
                className="game-btn-cream h-9 px-3 rounded-xl text-xs font-black flex items-center gap-1 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
                <span>ปิด</span>
              </button>
            </header>

            <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-5">
              {/* TAB 1: UNIFIED PROFILE */}
              {profileSubTab === 'overview' && (
                <div className="space-y-4">
                  <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-r from-cyan-400/14 via-slate-900/45 to-emerald-400/14 border border-cyan-300/35 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5 min-w-0">
                      {currentPlayerStats.avatarUrl ? (
                        <img
                          src={currentPlayerStats.avatarUrl}
                          alt={currentPlayerStats.name}
                          className={`w-16 h-16 rounded-2xl object-cover shrink-0 ${currentFrame.ringClass}`}
                        />
                      ) : (
                        <div
                          className={`w-16 h-16 rounded-2xl bg-sky-400/25 border border-sky-300/45 text-white font-black text-lg flex items-center justify-center shrink-0 ${currentFrame.ringClass}`}
                        >
                          Lv.{playerLevel}
                        </div>
                      )}
                      <div className="min-w-0 space-y-1.5">
                        <div className="flex items-center flex-wrap gap-2">
                          <h4 className="text-base sm:text-lg font-black text-white truncate">
                            {currentPlayerStats.name}
                          </h4>
                          <span className="text-xs font-mono font-black text-cyan-300 tabular-nums">
                            Lv.{playerLevel} · {farmState.farmXp.toLocaleString()} XP
                          </span>
                          {(currentPlayerStats.dailyStreak || 0) > 0 && (
                            <span className="inline-flex items-center gap-1 text-xs font-mono font-black text-amber-300">
                              <Flame className="w-3.5 h-3.5" />
                              {currentPlayerStats.dailyStreak} วัน
                            </span>
                          )}
                        </div>
                        <p className="text-xs font-semibold text-slate-200">
                          {currentPlayerStats.equippedTitle || currentPlayerStats.rankTitle} ·{' '}
                          {activeCareer.nameTh} ({careerRankTitle})
                        </p>
                        <div className="w-56 max-w-full h-3 rounded-full bg-slate-900/65 border border-white/20 overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-sky-400 to-cyan-300 rounded-full"
                            style={{ width: `${Math.max(5, levelProgressPct)}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleSelectLandmark('job_board', true)}
                        className="game-btn-sky px-3 py-2 rounded-xl text-xs font-black cursor-pointer"
                      >
                        เปลี่ยนอาชีพ
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSelectLandmark('lifestyle', true)}
                        className="game-btn-cream px-3 py-2 rounded-xl text-xs font-black cursor-pointer"
                      >
                        อัปเกรดบ้าน/รถ EV
                      </button>
                    </div>
                  </div>

                  {/* Unified Life & Economy Stats Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 tabular-nums">
                    {[
                      { label: 'เงินสด (Coins)', val: `${farmState.coins.toLocaleString()}`, tone: 'text-amber-700' },
                      { label: 'เงินฝากธนาคาร', val: `${cityState.bankSavings.toLocaleString()}`, tone: 'text-emerald-700' },
                      { label: 'มูลค่าสุทธิเมือง', val: `${netWorth.toLocaleString()}`, tone: 'text-violet-700' },
                      { label: 'เครดิตสกอร์', val: `${cityState.creditScore}`, tone: 'text-cyan-700' },
                      { label: 'พลังงาน', val: `${cityState.energy}/${maxEnergy}`, tone: 'text-sky-700' },
                      { label: 'สุขภาพ', val: `${cityState.health}%`, tone: 'text-rose-600' },
                      { label: 'ที่พักปัจจุบัน', val: currentHome.nameTh, tone: 'text-[#2C2218]' },
                      { label: 'พาหนะเดินทาง', val: currentVehicle.nameTh, tone: 'text-[#2C2218]' },
                      {
                        label: 'คะแนนความเป็นกุลสตรี',
                        val: `${cityState.ladylikeScore ?? 0} คะแนน`,
                        tone: (cityState.ladylikeScore ?? 0) < 0 ? 'text-rose-600' : 'text-emerald-700',
                      },
                      {
                        label: 'ประวัติถูกจับหมั้นหมาย',
                        val: `${cityState.forcedEngagementCount || 0} ครั้ง · -${(cityState.forcedEngagementTotalCoins || 0).toLocaleString()}🪙`,
                        tone: (cityState.forcedEngagementCount || 0) > 0 ? 'text-amber-700' : 'text-[#6E5C46]',
                      },
                    ].map((card) => (
                      <div
                        key={card.label}
                        className="game-card p-3.5 rounded-2xl space-y-1"
                      >
                        <p className="text-[11px] font-bold text-[#6E5C46]">{card.label}</p>
                        <p className={`text-sm font-black truncate ${card.tone}`}>{card.val}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 2: UNIFIED DAILY QUESTS (CITY + ARCADE) */}
              {profileSubTab === 'quests' && (
                <div className="space-y-5">
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-black text-[#2C2218]">ภารกิจเมืองจำลองชีวิต (LifeTown 3D) รายวัน</h4>
                      <span className="text-[11px] font-semibold text-[#6E5C46]">
                        แตะ “วาร์ปไปทำ” เพื่อเดินทางไปสถานที่เป้าหมายทันที
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {CITY_DAILY_QUESTS.map((q) => {
                        const current = getCityDailyQuestProgress(cityState, q.id);
                        const claimed = cityState.claimedDailyQuests.includes(q.id);
                        const ready = !claimed && current >= q.target;
                        return (
                          <div
                            key={q.id}
                            className="game-card p-4 rounded-2xl flex flex-col justify-between gap-3"
                          >
                            <div className="space-y-1">
                              <div className="flex items-start justify-between gap-2">
                                <p className="text-xs font-black text-[#2C2218]">{q.titleTh}</p>
                                <span className="game-slot px-2 py-0.5 rounded-lg text-[11px] font-mono font-black text-sky-700 tabular-nums shrink-0">
                                  {current}/{q.target}
                                </span>
                              </div>
                              <p className="text-[11px] text-[#6E5C46]">{q.descTh}</p>
                            </div>
                            <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#EFE6D2]">
                              <span className="text-[11px] font-mono font-black text-amber-700 tabular-nums">
                                +{q.rewardCoins} เหรียญ · +{q.rewardXp} XP
                                {q.rewardGems > 0 ? ` · +${q.rewardGems} Gems` : ''}
                              </span>
                              {claimed ? (
                                <span className="text-[11px] font-black text-emerald-700 flex items-center gap-1">
                                  <Check className="w-3.5 h-3.5" /> รับแล้ว
                                </span>
                              ) : ready ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleApplyCityResult(claimCityQuestReward(cityState, q.id))
                                  }
                                  className="game-btn-emerald px-3 py-1.5 rounded-xl text-xs font-black cursor-pointer"
                                >
                                  รับรางวัล
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleSelectLandmark(districtToLandmarkId(q.targetDistrict), true)
                                  }
                                  className="game-btn-sky px-3 py-1.5 rounded-xl text-xs font-black cursor-pointer"
                                >
                                  วาร์ปไปทำ
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {missionProgress && (
                    <div className="space-y-2.5">
                      <h4 className="text-sm font-black text-[#2C2218]">ภารกิจมินิเกมส์อารีน่ารายวัน</h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {DAILY_ARCADE_MISSIONS.map((m) => {
                          const cnt = missionProgress.counts[m.id] || 0;
                          const clamped = Math.min(cnt, m.target);
                          const isReady = cnt >= m.target;
                          const isClaimed = missionProgress.claimed[m.id];
                          const targetTab = missionTargetTabMap[m.id];

                          return (
                            <div
                              key={m.id}
                              className="game-card p-4 rounded-2xl flex flex-col justify-between gap-3"
                            >
                              <div className="space-y-2">
                                <div className="flex items-start justify-between gap-2">
                                  <p className="text-xs font-black text-[#2C2218]">{m.titleTh}</p>
                                  <span className="game-slot px-2 py-0.5 rounded-lg text-[11px] font-mono font-black text-sky-700 tabular-nums">
                                    {clamped}/{m.target}
                                  </span>
                                </div>
                                <div className="h-2.5 w-full rounded-full bg-[#EFE6D2] border border-[#DEC99E] overflow-hidden">
                                  <div
                                    className="h-full bg-gradient-to-r from-sky-400 to-sky-600 rounded-full"
                                    style={{ width: `${Math.round((clamped / m.target) * 100)}%` }}
                                  />
                                </div>
                              </div>
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[11px] font-mono font-black text-[#5B4935] tabular-nums">
                                  +{m.rewardExp} XP · +{m.rewardGems} Gems
                                </span>
                                {isClaimed ? (
                                  <span className="text-[11px] font-black text-emerald-700 flex items-center gap-1">
                                    <Check className="w-3.5 h-3.5" /> รับแล้ว
                                  </span>
                                ) : isReady && onClaimArcadeMission ? (
                                  <button
                                    type="button"
                                    onClick={() => onClaimArcadeMission(m)}
                                    className="game-btn-emerald px-3 py-1.5 rounded-xl text-xs font-black cursor-pointer"
                                  >
                                    รับรางวัล
                                  </button>
                                ) : onLaunchArcadeSubTab ? (
                                  <button
                                    type="button"
                                    onClick={() => onLaunchArcadeSubTab(targetTab)}
                                    className="game-btn-cream px-3 py-1.5 rounded-xl text-sky-700 text-xs font-black cursor-pointer"
                                  >
                                    เล่นเลย
                                  </button>
                                ) : null}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: UNIFIED LEADERBOARD */}
              {profileSubTab === 'leaderboard' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="game-card rounded-2xl overflow-hidden">
                    <div className="game-header-bar px-4 py-3 flex items-center justify-between">
                      <span className="text-xs font-black text-[#2C2218]">อันดับ EXP อารีน่าโรงเรียน</span>
                      <span className="text-[11px] font-mono font-black text-sky-700">
                        {playerScores.length} คน
                      </span>
                    </div>
                    <div className="divide-y divide-[#EFE6D2]">
                      {playerScores.length === 0 ? (
                        <p className="p-6 text-center text-xs text-[#6E5C46]">
                          ยังไม่มีคะแนน EXP ในระบบ
                        </p>
                      ) : (
                        playerScores.slice(0, 12).map((p, idx) => (
                          <div key={p.userId} className="px-4 py-2.5 flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className="w-6 font-mono text-xs font-black text-[#6E5C46]">
                                #{idx + 1}
                              </span>
                              <div className="min-w-0">
                                <p className="text-xs font-black text-[#2C2218] truncate">
                                  {p.name} {p.userId === currentUser?.id ? '(คุณ)' : ''}
                                </p>
                                <p className="text-[10px] text-[#6E5C46] truncate">
                                  {p.equippedTitle || p.rankTitle}
                                </p>
                              </div>
                            </div>
                            <span className="text-xs font-mono font-black text-sky-700 tabular-nums shrink-0">
                              {p.exp.toLocaleString()} XP
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  <div className="game-card rounded-2xl overflow-hidden">
                    <div className="game-header-bar px-4 py-3 flex items-center justify-between">
                      <span className="text-xs font-black text-[#2C2218]">อันดับเศรษฐี & มูลค่าสุทธิเมือง</span>
                      <span className="text-[11px] font-mono font-black text-amber-700">
                        {cityLeaderboard.length} คน
                      </span>
                    </div>
                    <div className="divide-y divide-[#EFE6D2]">
                      {cityLeaderboard.slice(0, 12).map((entry, idx) => (
                        <div key={entry.id} className="px-4 py-2.5 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="w-6 font-mono text-xs font-black text-[#6E5C46]">
                              #{idx + 1}
                            </span>
                            <div className="min-w-0">
                              <p className="text-xs font-black text-[#2C2218] truncate">
                                {entry.nameTh} {entry.isCurrentUser ? '(คุณ)' : ''}
                              </p>
                              <p className="text-[10px] text-[#6E5C46] truncate">
                                {entry.careerNameTh}
                              </p>
                            </div>
                          </div>
                          <span className="text-xs font-mono font-black text-amber-700 tabular-nums shrink-0">
                            {entry.netWorth.toLocaleString()} เหรียญ
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 4: REWARD SHOP & COSMETICS */}
              {profileSubTab === 'shop' &&
                (() => {
                  const perkItems = rewardItems.filter(
                    (i) => i.category !== 'frame' && i.category !== 'title'
                  );
                  const cosmeticItems = rewardItems.filter(
                    (i) => i.category === 'frame' || i.category === 'title'
                  );
                  const unlockedSet = new Set(currentPlayerStats.unlockedItemIds || []);
                  const myRedemptions = rewardRedemptions.filter((r) => r.userId === effectiveUserId);
                  const pendingCount = rewardRedemptions.filter((r) => r.status === 'pending').length;

                  const handleCreatePerk = (e: React.FormEvent) => {
                    e.preventDefault();
                    if (!newRewardTitle.trim() || !onCreateCustomReward) return;
                    onCreateCustomReward({
                      id: `perk-school-${Date.now()}`,
                      titleTh: newRewardTitle.trim(),
                      titleEn: newRewardTitle.trim(),
                      costGems: Math.max(10, Number(newRewardCost) || 50),
                      category: 'perk',
                      stock: Math.max(1, Number(newRewardStock) || 10),
                      iconName: 'gift',
                      descriptionTh:
                        newRewardDesc.trim() ||
                        'สิทธิพิเศษของโรงเรียน (ครูอนุมัติเมื่อนักเรียนแลก)',
                      requiresApproval: true,
                    });
                    setNewRewardTitle('');
                    setNewRewardDesc('');
                    setShowCreateRewardForm(false);
                    setShopNotice('เพิ่มรางวัลสิทธิพิเศษของโรงเรียนเรียบร้อยแล้ว');
                    setTimeout(() => setShopNotice(null), 3500);
                  };

                  return (
                    <div className="space-y-4">
                      <div className="game-slot p-4 rounded-2xl flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <h4 className="text-sm font-black text-[#2C2218]">
                            ร้านค้าสิทธิพิเศษ & แต่งโปรไฟล์
                          </h4>
                          <p className="text-xs text-[#6E5C46]">
                            ใช้ Gems แลกสิทธิพิเศษจริงในโรงเรียน หรือกรอบโปรไฟล์ & ฉายา
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="game-card px-3 py-1.5 rounded-xl text-cyan-700 font-mono font-black text-sm tabular-nums">
                            {effectiveGems} Gems
                          </span>
                          {canManageBank && onCreateCustomReward && (
                            <button
                              type="button"
                              onClick={() => setShowCreateRewardForm((v) => !v)}
                              className="game-btn-sky h-9 px-3 rounded-xl text-xs font-black flex items-center gap-1 cursor-pointer"
                            >
                              <Plus className="w-4 h-4" />
                              <span>เพิ่มรางวัล</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {shopNotice && (
                        <div className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-emerald-50 to-teal-50 border-2 border-emerald-300 text-emerald-800 text-xs font-black flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                          <span>{shopNotice}</span>
                        </div>
                      )}

                      {showCreateRewardForm && canManageBank && (
                        <form
                          onSubmit={handleCreatePerk}
                          className="game-card p-4 rounded-2xl space-y-2.5"
                        >
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <input
                              type="text"
                              required
                              placeholder="ชื่อรางวัล เช่น คูปองน้ำฟรี"
                              value={newRewardTitle}
                              onChange={(e) => setNewRewardTitle(e.target.value)}
                              className="sm:col-span-2 h-9 px-3 rounded-xl bg-white border-2 border-[#DEC99E] text-xs text-[#2C2218]"
                            />
                            <div className="grid grid-cols-2 gap-2">
                              <input
                                type="number"
                                min={10}
                                value={newRewardCost}
                                onChange={(e) => setNewRewardCost(Number(e.target.value))}
                                className="h-9 px-3 rounded-xl bg-white border-2 border-[#DEC99E] text-xs text-[#2C2218] font-mono"
                              />
                              <input
                                type="number"
                                min={1}
                                value={newRewardStock}
                                onChange={(e) => setNewRewardStock(Number(e.target.value))}
                                className="h-9 px-3 rounded-xl bg-white border-2 border-[#DEC99E] text-xs text-[#2C2218] font-mono"
                              />
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <input
                              type="text"
                              placeholder="รายละเอียดสิทธิ์..."
                              value={newRewardDesc}
                              onChange={(e) => setNewRewardDesc(e.target.value)}
                              className="flex-1 h-9 px-3 rounded-xl bg-white border-2 border-[#DEC99E] text-xs text-[#2C2218]"
                            />
                            <button
                              type="submit"
                              className="game-btn-emerald h-9 px-4 rounded-xl text-xs font-black cursor-pointer"
                            >
                              บันทึก
                            </button>
                          </div>
                        </form>
                      )}

                      <div className="game-tab-tray p-1 rounded-2xl flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                        {[
                          { id: 'perks' as const, label: 'สิทธิพิเศษโรงเรียน', icon: Gift },
                          { id: 'cosmetics' as const, label: 'กรอบ & ฉายา', icon: Palette },
                          { id: 'history' as const, label: `ประวัติ (${myRedemptions.length})`, icon: Clock },
                          ...(canManageBank
                            ? [{ id: 'approvals' as const, label: `อนุมัติ (${pendingCount})`, icon: ClipboardCheck }]
                            : []),
                        ].map(({ id, label, icon: Icon }) => (
                          <button
                            key={id}
                            type="button"
                            onClick={() => setShopSection(id)}
                            className={`h-8 px-3 rounded-xl text-xs font-black flex items-center gap-1.5 shrink-0 cursor-pointer ${
                              shopSection === id ? 'game-btn-sky' : 'game-btn-cream'
                            }`}
                          >
                            <Icon className="w-3.5 h-3.5" />
                            <span>{label}</span>
                          </button>
                        ))}
                      </div>

                      {shopSection === 'perks' && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                          {perkItems.map((item) => {
                            const canAfford = effectiveGems >= item.costGems && item.stock > 0;
                            return (
                              <div
                                key={item.id}
                                className="game-card p-4 rounded-2xl flex flex-col justify-between gap-3"
                              >
                                <div className="space-y-1.5">
                                  <div className="flex items-center justify-between text-xs font-mono font-black text-cyan-700">
                                    <span>{item.costGems} Gems</span>
                                    <span className="text-[#6E5C46]">เหลือ {item.stock}</span>
                                  </div>
                                  <h5 className="text-sm font-black text-[#2C2218]">{item.titleTh}</h5>
                                  <p className="text-[11px] text-[#6E5C46] line-clamp-2">
                                    {item.descriptionTh}
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  disabled={!canAfford || !onRedeemReward}
                                  onClick={() => {
                                    onRedeemReward?.(item.id, item.costGems);
                                    setShopNotice(`ส่งคำขอแลก "${item.titleTh}" แล้ว`);
                                    setTimeout(() => setShopNotice(null), 3000);
                                  }}
                                  className={`h-9 rounded-xl text-xs font-black cursor-pointer ${
                                    canAfford
                                      ? 'game-btn-sky'
                                      : 'bg-[#EFE6D2] border-2 border-[#DECFA9] text-[#9A8972] cursor-not-allowed'
                                  }`}
                                >
                                  {item.stock <= 0 ? 'หมดชั่วคราว' : canAfford ? 'ขอแลกสิทธิ์' : 'Gems ไม่พอ'}
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {shopSection === 'cosmetics' && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                          {cosmeticItems.map((item) => {
                            const isOwned = unlockedSet.has(item.id);
                            const isEquipped =
                              (item.frameId && currentPlayerStats.equippedFrameId === item.frameId) ||
                              (item.titleLabel && currentPlayerStats.equippedTitle === item.titleLabel);
                            const canAfford = effectiveGems >= item.costGems;
                            return (
                              <div
                                key={item.id}
                                className="game-card p-4 rounded-2xl flex flex-col justify-between gap-3"
                              >
                                <div className="space-y-1.5">
                                  <div className="flex items-center justify-between text-xs font-mono font-black text-cyan-700">
                                    <span>{isOwned ? 'เป็นเจ้าของแล้ว' : `${item.costGems} Gems`}</span>
                                  </div>
                                  <h5 className="text-sm font-black text-[#2C2218]">{item.titleTh}</h5>
                                  <p className="text-[11px] text-[#6E5C46] line-clamp-2">
                                    {item.descriptionTh}
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  disabled={!isOwned && !canAfford}
                                  onClick={() => {
                                    if (isOwned) {
                                      onEquipCosmetic?.({
                                        frameId: item.frameId,
                                        title: item.titleLabel,
                                      });
                                      setShopNotice(`สวมใส่ "${item.titleTh}" แล้ว`);
                                    } else {
                                      onRedeemReward?.(item.id, item.costGems);
                                      setShopNotice(`ปลดล็อก "${item.titleTh}" แล้ว!`);
                                    }
                                    setTimeout(() => setShopNotice(null), 2500);
                                  }}
                                  className={`h-9 rounded-xl text-xs font-black cursor-pointer ${
                                    isEquipped
                                      ? 'game-btn-emerald'
                                      : isOwned
                                        ? 'game-btn-amber'
                                        : canAfford
                                          ? 'game-btn-sky'
                                          : 'bg-[#EFE6D2] border-2 border-[#DECFA9] text-[#9A8972] cursor-not-allowed'
                                  }`}
                                >
                                  {isEquipped
                                    ? 'กำลังใช้งาน'
                                    : isOwned
                                      ? 'สวมใส่เลย'
                                      : canAfford
                                        ? 'ปลดล็อก & ใส่เลย'
                                        : 'Gems ไม่พอ'}
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {shopSection === 'history' && (
                        <div className="game-card rounded-2xl divide-y divide-[#EFE6D2]">
                          {myRedemptions.length === 0 ? (
                            <p className="p-6 text-center text-xs text-[#6E5C46]">
                              ยังไม่มีประวัติการแลกสิทธิพิเศษ
                            </p>
                          ) : (
                            myRedemptions.map((req) => (
                              <div key={req.id} className="p-3.5 flex items-center justify-between gap-2">
                                <div>
                                  <p className="text-xs font-black text-[#2C2218]">{req.itemTitleTh}</p>
                                  <p className="text-[11px] text-[#6E5C46]">
                                    {req.costGems} Gems · {new Date(req.requestedAt).toLocaleDateString('th-TH')}
                                  </p>
                                </div>
                                <span
                                  className={`text-xs font-black ${
                                    req.status === 'approved'
                                      ? 'text-emerald-700'
                                      : req.status === 'rejected'
                                        ? 'text-rose-600'
                                        : 'text-amber-700'
                                  }`}
                                >
                                  {req.status === 'approved'
                                    ? 'อนุมัติแล้ว'
                                    : req.status === 'rejected'
                                      ? 'ไม่อนุมัติ'
                                      : 'รออนุมัติ'}
                                </span>
                              </div>
                            ))
                          )}
                        </div>
                      )}

                      {shopSection === 'approvals' && canManageBank && (
                        <div className="game-card rounded-2xl divide-y divide-[#EFE6D2]">
                          {rewardRedemptions.length === 0 ? (
                            <p className="p-6 text-center text-xs text-[#6E5C46]">
                              ไม่มีคำขอรออนุมัติ
                            </p>
                          ) : (
                            rewardRedemptions.map((req) => (
                              <div key={req.id} className="p-3.5 flex flex-wrap items-center justify-between gap-2">
                                <div>
                                  <p className="text-xs font-black text-[#2C2218]">{req.studentName}</p>
                                  <p className="text-[11px] text-sky-700 font-semibold">
                                    ขอแลก {req.itemTitleTh} ({req.costGems} Gems)
                                  </p>
                                </div>
                                {req.status === 'pending' && onReviewRedemption ? (
                                  <div className="flex items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() => onReviewRedemption(req.id, 'approved')}
                                      className="game-btn-emerald px-3 py-1.5 rounded-xl text-xs font-black cursor-pointer"
                                    >
                                      อนุมัติ
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => onReviewRedemption(req.id, 'rejected')}
                                      className="game-btn-rose px-3 py-1.5 rounded-xl text-xs font-black cursor-pointer"
                                    >
                                      ปฏิเสธ
                                    </button>
                                  </div>
                                ) : (
                                  <span className="text-xs font-black text-[#5B4935]">
                                    {req.status}
                                  </span>
                                )}
                              </div>
                            ))
                          )}
                        </div>
                      )}
                    </div>
                  );
                })()}
            </div>
          </div>
        </div>
      )}
      <LifePathStarterModal
        open={showLifePathModal}
        currentCareerId={cityState.careerId}
        startingCoins={farmState.coins}
        onSelectCareer={(career) => {
          handleApplyCityResult(selectCityCareer(cityState, career.id));
          setShowLifePathModal(false);
          try {
            window.localStorage.setItem('dreamtown_lifepath_chosen_v1', '1');
          } catch {
            // Ignore storage quota errors
          }
          const targetLm =
            career.specialtyDistrict && career.specialtyDistrict !== 'overview'
              ? districtToLandmarkId(career.specialtyDistrict)
              : 'job_board';
          handleSelectLandmark(targetLm, true);
        }}
        onSkip={() => {
          setShowLifePathModal(false);
          try {
            window.localStorage.setItem('dreamtown_lifepath_chosen_v1', '1');
          } catch {
            // Ignore storage quota errors
          }
        }}
      />

      <CityPlaybookModal
        open={showPlaybookModal}
        onClose={() => setShowPlaybookModal(false)}
        onOpenLifePath={() => setShowLifePathModal(true)}
        onResetStarterGuide={() => {
          setShowGameWheel(true);
        }}
      />

      {pendingTraditionEntry && (
        <ThaiHouseTraditionWarningModal
          traditionCase={pendingTraditionEntry.traditionCase}
          targetNameTh={pendingTraditionEntry.resident.ownerNameTh}
          targetHomeNameTh={pendingTraditionEntry.resident.homeNameTh}
          feeCoins={pendingTraditionEntry.feeCoins}
          currentCoins={farmState.coins}
          currentBankSavings={cityState.bankSavings}
          currentLadylikeScore={cityState.ladylikeScore ?? 0}
          onCancel={() => setPendingTraditionEntry(null)}
          onConfirmEnter={() => {
            const { mode, resident, neighborCard, traditionCase, feeCoins } = pendingTraditionEntry;
            if (traditionCase === 'male_entering_female') {
              handleApplyCityResult(
                applyMaleEnterFemaleHouseEngagement(cityState, {
                  targetUserId: resident.userId,
                  targetNameTh: resident.ownerNameTh,
                  feeCoins,
                  currentCoins: farmState.coins,
                })
              );
            } else {
              handleApplyCityResult(
                applyFemaleEnterMaleHousePenalty(cityState, {
                  targetUserId: resident.userId,
                  targetNameTh: resident.ownerNameTh,
                  penaltyPoints: 15,
                })
              );
            }
            setPendingTraditionEntry(null);
            if (mode === 'dream_room') {
              setVisitingRoomNeighbor(resident);
              setDrawerMode('dream_room');
            } else if (neighborCard) {
              setVisitingNeighbor(neighborCard);
              setDrawerMode('dream_plot');
            }
          }}
        />
      )}

      {drawerMode === 'my_home' && (
        <MyHomeHubDrawer
          ownerName={currentPlayerStats.name}
          cityState={cityState}
          farmState={farmState}
          dreamTownState={dreamTownState}
          coins={farmState.coins}
          roomComfortScore={roomComfortScore}
          readyCropsCount={readyCropsCount}
          onClose={() => setDrawerMode('none')}
          onOpenInteriorRoom={() => {
            setVisitingRoomNeighbor(null);
            setDrawerMode('dream_room');
          }}
          onOpenBackyardFarm={() => {
            setDrawerMode('none');
            if (onSwitchToFarmPlots) {
              onSwitchToFarmPlots();
            } else {
              setActiveDistrict('gardens');
              setGardenSubTab('plots');
              setDrawerMode('district');
            }
          }}
          onOpenVoxelYard={() => {
            setVisitingNeighbor(null);
            setDrawerMode('dream_plot');
          }}
          onOpenWardrobe={() => {
            setDreamMenuInitialTab('wardrobe');
            setDrawerMode('dream_menu');
          }}
          onOpenHomeUpgrades={() => {
            setActiveDistrict('lifestyle');
            setDrawerMode('district');
          }}
          onBuyOrToggleExteriorDecor={handleBuyOrToggleExteriorDecor}
          onBuyOrSelectHouseColor={handleBuyOrSelectHouseColor}
          onRunCityAction={handleApplyCityResult}
        />
      )}

      {showGameWheel && (
        <CityGameWheelOverlay
          nextBestAction={nextBestAction}
          starterProgress={starterProgress}
          cameraPreset={cameraPreset}
          showTouchPad={showTouchPad}
          qualityMode={qualityMode}
          ambienceOn={ambienceOn && !effectiveMusicMuted}
          totalReadyQuests={totalReadyQuests}
          hasActiveThiefOrScam={Boolean(
            cityState.activeThief || cityState.activeScam || cityState.activeMultiStepScam
          )}
          showLearningPassport={Boolean(currentUser && currentUser.role !== 'parent')}
          activeSeasonTheme={dreamTownState.activeSeasonTheme || 'normal'}
          deliveryMissionActive={Boolean(deliveryMission)}
          onClose={() => setShowGameWheel(false)}
          onOpenMyHome={() => handleSelectLandmark('lifestyle', true)}
          onOpenWorkDistrict={() => {
            const targetLm =
              activeCareer.specialtyDistrict && activeCareer.specialtyDistrict !== 'overview'
                ? districtToLandmarkId(activeCareer.specialtyDistrict)
                : 'job_board';
            handleSelectLandmark(targetLm, true);
          }}
          onSelectBuilderMode={(mode) => setBuilderMode(mode)}
          onSelectLandmark={(id) => handleSelectLandmark(id, true)}
          onOpenLottery={() => setUnderworldModalTab('lottery')}
          onOpenRadar={() => setUnderworldModalTab('security')}
          onOpenGovernance={() => setGovernanceModalTab('politics')}
          onOpenDreamMenu={() => {
            setDreamMenuInitialTab('dream');
            setDrawerMode('dream_menu');
          }}
          onOpenSurvival={() => setSurvivalModalOpen(true)}
          onOpenPlaybook={() => setShowPlaybookModal(true)}
          onOpenLearningPassport={() => {
            setLearningPassportInitialTab(undefined);
            setLearningPassportOpen(true);
          }}
          onTriggerNextAction={() => {
            if (nextBestAction.switchToFarm && onSwitchToFarmPlots) {
              onSwitchToFarmPlots();
            } else if (nextBestAction.startBuilder) {
              setBuilderMode('place_prop');
            } else if (nextBestAction.targetLandmarkId) {
              handleSelectLandmark(nextBestAction.targetLandmarkId, true);
            }
          }}
          onTriggerStarterStep={(step) => {
            if (step.startBuilder) {
              setBuilderMode('place_prop');
            } else if (step.targetLandmarkId) {
              handleSelectLandmark(step.targetLandmarkId, true);
            }
          }}
          onToggleCameraPreset={() =>
            setCameraPreset((p) => (p === 'diorama' ? 'follow' : 'diorama'))
          }
          onToggleTouchPad={() => setShowTouchPad((v) => !v)}
          onToggleQualityMode={() =>
            setQualityMode((quality) => {
              const next = quality === 'high' ? 'eco' : 'high';
              try {
                window.localStorage.setItem('lifetown_graphics_quality_v1', next);
              } catch {
                // Keep the in-session preference when storage is unavailable.
              }
              return next;
            })
          }
          onToggleAmbience={() => {
            if (effectiveMusicMuted) {
              handleToggleMusicMuted();
              setAmbienceOn(true);
            } else {
              setAmbienceOn((v) => !v);
            }
          }}
          onChangeSeasonTheme={handleChangeSeasonTheme}
          onStartDeliveryMission={handleStartDeliveryMission}
        />
      )}

      <CityJobMiniGameModal
        isOpen={showWorkplaceMiniGame}
        careerId={cityState.careerId}
        onClose={() => setShowWorkplaceMiniGame(false)}
        onComplete={(correctCount, totalRounds) => {
          const align = getCareerGameAlignmentForUser(effectiveSchoolId, effectiveUserId);
          const alignOpts = align
            ? {
                alignedCityCareerIds: align.cityCareerIds,
                careerTitleTh: align.career.titleTh,
              }
            : undefined;
          handleApplyCityResult(completeJobMiniGame(cityState, correctCount, totalRounds, alignOpts));
        }}
      />

      <CityUnderworldLotteryModal
        open={underworldModalTab !== null}
        initialTab={underworldModalTab || 'lottery'}
        cityState={cityState}
        coins={farmState.coins}
        onClose={() => setUnderworldModalTab(null)}
        onRunAction={(res) => handleApplyCityResult(res)}
        onTriggerScam={() => {
          const next = triggerScammerEncounter(cityState, Math.random, 'เรดาร์มิจฉาชีพเมือง');
          handleApplyCityResult({
            ok: true,
            state: next,
            coinDelta: 0,
            messageTh: 'ตรวจพบสาย/ข้อความมิจฉาชีพเข้าสู่เครื่อง!',
          });
        }}
        onTriggerMultiStepScam={() => {
          const next = triggerMultiStepScam(cityState);
          handleApplyCityResult({
            ok: true,
            state: next,
            coinDelta: 0,
            messageTh: 'มีแชทชวนลงทุนหลายขั้นตอนทักเข้ามา! (ระวังกับดัก 3 ขั้น)',
          });
        }}
        onTriggerThief={() => {
          const next = triggerThiefEncounter(cityState, farmState.coins);
          handleApplyCityResult({
            ok: true,
            state: next,
            coinDelta: 0,
            messageTh: 'พบความเคลื่อนไหวของคนร้ายในจุดเสี่ยง!',
          });
        }}
        onAdvanceDay={handleNewDay}
      />

      <CityCrimeEncounterModal
        cityState={cityState}
        coins={farmState.coins}
        onResolve={(res) => handleApplyCityResult(res)}
      />

      <CityGovernanceAndSeasonsModal
        isOpen={governanceModalTab !== null}
        initialTab={governanceModalTab || 'politics'}
        schoolId={effectiveSchoolId}
        cityState={cityState}
        playerCoins={farmState.coins}
        playerName={currentPlayerStats.name}
        academicInput={studentAcademicInput}
        onApplyResult={(res, sfx) => {
          if (sfx) farmAudio.playSfx(sfx);
          handleApplyCityResult(res);
        }}
        onClose={() => setGovernanceModalTab(null)}
      />

      {currentUser && (
        <LearningPassportModal
          open={learningPassportOpen}
          onClose={() => setLearningPassportOpen(false)}
          initialTab={learningPassportInitialTab}
          schoolId={effectiveSchoolId}
          userId={currentUser.id}
          studentId={learningStudent?.id}
          studentName={
            learningStudent
              ? `${learningStudent.firstNameTh} ${learningStudent.lastNameTh}`.trim()
              : currentUser.fullNameTh || currentUser.fullNameEn || 'นักเรียน'
          }
          studentGradeLevel={learningStudent?.gradeLevel || ''}
          questions={questions}
          timetableSlots={timetableSlots}
          students={students}
          isStaff={['super_admin', 'admin', 'teacher'].includes(currentUser.role)}
          onEarnRewards={onEarnRewards}
        />
      )}

      {activeChest && activeChestQuestion && (
        <TreasureQuizPopup
          chest={activeChest}
          question={activeChestQuestion}
          day={cityState.day}
          alreadyOpened={openedChestIdSet.has(activeChest.id)}
          landscapeLayout={effectiveCompactLandscape}
          onSubmitAnswer={(isCorrect) => {
            const latest = cityStateRef.current;
            const res = resolveTreasureChestQuiz(latest, {
              chestId: activeChest.id,
              chestTitleTh: activeChest.titleTh,
              strandNameTh: STRAND_META_MAP[activeChest.strand]?.nameTh || activeChestQuestion.subject,
              isCorrect,
              rewardCoins: activeChest.rewardCoins,
              rewardXp: activeChest.rewardXp,
            });
            handleApplyCityResult(res);
          }}
          onClose={() => setActiveChestId(null)}
        />
      )}

      {guardianModalStage && (
        <CityGuardianMissionModal
          stage={guardianModalStage}
          role={guardianMissionRole}
          cityDay={cityState.day}
          onChooseRole={handleChooseGuardianRole}
          onComplete={handleCompleteGuardianMission}
          onClose={() => {
            setGuardianModalStage(null);
            if (guardianModalStage === 'encounter') setGuardianMissionRole(null);
          }}
        />
      )}
    </div>
  );
};
