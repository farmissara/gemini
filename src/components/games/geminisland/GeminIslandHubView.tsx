import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ArrowUpCircle,
  Award,
  Backpack,
  Building2,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Coins,
  Compass,
  Eye,
  EyeOff,
  Flame,
  Gamepad2,
  Gift,
  HeartPulse,
  HelpCircle,
  LayoutGrid,
  MapPin,
  Palette,
  PartyPopper,
  Plus,
  Radio,
  RotateCw,
  Route,
  ShieldAlert,
  ShoppingBag,
  Sparkles,
  Sprout,
  Trash2,
  Trophy,
  Undo2,
  X,
  Zap,
} from 'lucide-react';
import type {
  AppLanguage,
  AttendanceRecord,
  AuthUser,
  PlayerScore,
  RewardItem,
  RewardRedemptionRequest,
  SchoolFeatureFlags,
  Student,
} from '../../../types';
import { isGameEnabledByFeatureFlags } from '../../../lib/schoolFeatureFlags';
import {
  applyCityAccountAction,
  readCityAccountBundle,
} from '../../../lib/cityAccountSync';
import {
  CAMPUS_DATA_UPDATED_EVENT,
  hydrateCampusDataFromSupabase,
  saveSchoolFarmState,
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
  buildCityLeaderboard,
  calculateCityNetWorth,
  CAREER_DEF_MAP,
  CITY_DAILY_QUESTS,
  CITY_TIME_OF_DAY_META,
  claimCityQuestReward,
  cycleCityTimeOfDay,
  getActiveCityFestival,
  getBurnoutStatus,
  getCareerRankTitle,
  getCityDailyQuestProgress,
  getCityPrestigeRank,
  getDailyBillBreakdown,
  getMaxEnergyForState,
  getTownMetrics,
  HOME_TIERS,
  ILLNESS_META,
  participateCityFestival,
  performTempleAction,
  placeTownBuilding,
  removeLastTownRoad,
  removeTownBuilding,
  resolveCityEventChoice,
  restructureBankLoans,
  rotateTownBuilding,
  selectCityCareer,
  TOWN_BUILDING_BLUEPRINTS,
  upgradeTownBuilding,
  VEHICLE_TIERS,
  visitHospitalAction,
  type CityActionResult,
  type CityDistrictId,
  type LifeCityState,
  type TownBuildingBlueprintId,
} from '../../../lib/lifeCityEngine';
import {
  addDreamShopListing,
  calculateDreamRoomComfort,
  listDreamNeighborCards,
  loadDreamTownState,
  markHelpedDreamNeighbor,
  placeRoomFurniture,
  removeDreamShopListing,
  removeRoomFurniture,
  ROOM_FURNITURE_CATALOG,
  rotateRoomFurniture,
  saveDreamTownState,
  toggleLikeDreamNeighbor,
  updateDreamWardrobe,
  updateRoomThemes,
  type AvatarWardrobeConfig,
  type DreamNeighborCard,
  type DreamShopListing,
  type DreamTownState,
  type RoomFloorTheme,
  type RoomFurnitureType,
  type RoomWallTheme,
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
  type IslandLandmarkId,
  LANDMARK_MAP,
} from './islandProceduralAssets';
import { buildLandmarkInspectorSpec } from './islandLandmarkSpecs';
import { LandmarkInspectorCard } from './LandmarkInspectorCard';
import { DreamTownMenuModal, type DreamMenuTab } from './DreamTownMenuModal';
import {
  CityPlaybookModal,
  computeNextBestAction,
  computeStarterStepsProgress,
  countReadyFarmCrops,
  LifePathStarterModal,
  StarterQuestStrip,
} from './StarterGuideAndHints';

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
  attendance?: AttendanceRecord[];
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
}

type DrawerMode =
  | 'none'
  | 'district'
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
  attendance = [],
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

  const farmState = externalFarmState || internalBundle.farmState;
  const cityState = externalCityState || internalBundle.cityState;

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
      triggerHaptic('success');
      farmAudio.playSfx(res.coinDelta !== 0 ? 'coin' : 'open');
      emitAppToast({
        tone: 'success',
        title: res.messageTh,
        message: 'อัปเดตข้อมูลเมืองและฟาร์มเรียบร้อย',
      });
    },
    [
      externalApplyCityResult,
      effectiveSchoolId,
      effectiveUserId,
      currentUser,
      students,
      onEarnRewards,
    ]
  );

  // Island Navigation, Floating Spatial Inspector & Optional Expanded Drawer State
  const [drawerMode, setDrawerMode] = useState<DrawerMode>('none');
  const [inspectedLandmarkId, setInspectedLandmarkId] = useState<IslandLandmarkId | null>(() =>
    initialDistrict && initialDistrict !== 'overview'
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
  const [ambienceOn, setAmbienceOn] = useState(false);
  const [showTouchPad, setShowTouchPad] = useState(false);

  // Town-to-City Builder HUD State (3D Walk World)
  const [builderMode, setBuilderMode] = useState<TownInteractionMode>('explore');
  const [blueprintCategory, setBlueprintCategory] = useState<'all' | 'building' | 'prop'>('all');
  const [selectedBlueprintId, setSelectedBlueprintId] = useState<TownBuildingBlueprintId>('cozy_cottage');
  const [placementRotationY, setPlacementRotationY] = useState<number>(0);
  const [selectedPlacedItemId, setSelectedPlacedItemId] = useState<string | null>(null);
  const [cameraPreset, setCameraPreset] = useState<'diorama' | 'follow'>('diorama');
  const [survivalModalOpen, setSurvivalModalOpen] = useState<boolean>(false);

  // Onboarding & Smart Guidance State (First-visit Life Path, 1-page Playbook, 3-Step Strip)
  const [showLifePathModal, setShowLifePathModal] = useState<boolean>(() => {
    if (typeof window === 'undefined' || initialDistrict) return false;
    try {
      return window.localStorage.getItem('dreamtown_lifepath_chosen_v1') !== '1';
    } catch {
      return false;
    }
  });
  const [showPlaybookModal, setShowPlaybookModal] = useState<boolean>(false);
  const [starterGuideHidden, setStarterGuideHidden] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.localStorage.getItem('dreamtown_starter_guide_hidden_v1') === '1';
    } catch {
      return false;
    }
  });

  const inputDirRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  useEffect(() => {
    if (initialDistrict && initialDistrict !== 'overview') {
      const lmId = districtToLandmarkId(initialDistrict);
      const lm = LANDMARK_MAP[lmId];
      setSelectedLandmarkId(lmId);
      setInspectedLandmarkId(lmId);
      setDrawerMode('none');
      setWarpTarget({
        x: lm.enterX,
        z: lm.enterZ,
        focusX: lm.x,
        focusZ: lm.z,
        nonce: Date.now(),
      });
      if (lmId !== 'arcade') {
        setActiveDistrict(lmId);
      }
    }
  }, [initialDistrict]);

  useEffect(() => {
    if (!ambienceOn) {
      farmAudio.stopCityAmbience();
      return;
    }
    const audioDistrict = drawerMode === 'district' ? activeDistrict : 'overview';
    farmAudio.startCityAmbience(audioDistrict, cityState.weather, cityState.timeOfDay);
  }, [ambienceOn, drawerMode, activeDistrict, cityState.weather, cityState.timeOfDay]);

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
  const townMetrics = useMemo(() => getTownMetrics(cityState), [cityState]);
  const billBreakdown = useMemo(() => getDailyBillBreakdown(cityState), [cityState]);
  const burnoutStatus = useMemo(() => getBurnoutStatus(cityState), [cityState]);

  // Dream Town Persistent State (3D Room, Wardrobe, Neighbor Likes/Help, Player Shop)
  const [dreamTownState, setDreamTownState] = useState<DreamTownState>(() =>
    loadDreamTownState(effectiveSchoolId, effectiveUserId, currentPlayerStats.name)
  );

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

  const roomComfortScore = useMemo(
    () => calculateDreamRoomComfort(dreamTownState.roomDecor),
    [dreamTownState.roomDecor]
  );

  const dreamNeighbors = useMemo(
    () =>
      listDreamNeighborCards({
        schoolId: effectiveSchoolId,
        currentUserId: effectiveUserId,
        currentState: dreamTownState,
        cityState,
        students,
      }),
    [effectiveSchoolId, effectiveUserId, dreamTownState, cityState, students]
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
        title: 'บันทึกชื่อ Dream Town แล้ว',
        message: next.townNameTh,
      });
    },
    [dreamTownState, persistDreamState]
  );

  const handlePlaceRoomFurniture = useCallback(
    (type: RoomFurnitureType, gx: number, gz: number) => {
      const def = ROOM_FURNITURE_CATALOG.find((f) => f.type === type);
      const cost = def?.costCoins || 0;
      if (farmState.coins < cost) {
        emitAppToast({
          tone: 'warning',
          title: 'เหรียญไม่พอซื้อเฟอร์นิเจอร์',
          message: `ต้องการ ${cost} เหรียญสำหรับ ${def?.nameTh || 'ชิ้นนี้'}`,
        });
        return;
      }
      const res = placeRoomFurniture(dreamTownState, type, gx, gz, 0);
      if (!res.ok) {
        emitAppToast({
          tone: 'warning',
          title: 'วางเฟอร์นิเจอร์ไม่ได้',
          message: res.errorTh || 'ช่องนี้ไม่ว่าง',
        });
        return;
      }
      if (cost > 0) {
        handleApplyCityResult({
          ok: true,
          state: cityState,
          coinDelta: -cost,
          xpGain: 6,
          messageTh: `วาง ${def?.nameTh || 'เฟอร์นิเจอร์'} ในห้อง 3D`,
        });
      }
      persistDreamState(res.state);
      farmAudio.playSfx('open');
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
        title: 'เก็บเฟอร์นิเจอร์ออกจากห้องแล้ว',
        message: 'พื้นที่พร้อมจัดวางมุมใหม่',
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
        messageTh: 'ช่วยดูแล Dream Town เพื่อนบ้าน (+15 เหรียญ)',
      });
    },
    [dreamTownState, persistDreamState, handleApplyCityResult, cityState]
  );

  const handleAddShopListing = useCallback(
    (input: {
      titleTh: string;
      categoryTh: DreamShopListing['categoryTh'];
      priceCoins: number;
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
        message: `${input.titleTh} · ${input.priceCoins} เหรียญ`,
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

  // 1-Click Warp & Floating Spatial Landmark Inspector Handler
  const handleSelectLandmark = useCallback((id: IslandLandmarkId, openImmediately = true) => {
    triggerHaptic('light');
    const lm = LANDMARK_MAP[id];
    setSelectedLandmarkId(id);
    setWarpTarget({
      x: lm.enterX,
      z: lm.enterZ,
      focusX: lm.x,
      focusZ: lm.z,
      nonce: Date.now(),
    });
    if (openImmediately) {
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
    handleApplyCityResult(cycleCityTimeOfDay(cityState));
  };

  const handleNewDay = () => {
    handleApplyCityResult(advanceCityDay(cityState, farmState.coins));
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

  // Touch D-Pad helper
  const bindTouchDir = (dx: number, dy: number) => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      inputDirRef.current = { x: dx, y: dy };
    },
    onPointerUp: () => {
      inputDirRef.current = { x: 0, y: 0 };
    },
    onPointerLeave: () => {
      inputDirRef.current = { x: 0, y: 0 };
    },
    onPointerCancel: () => {
      inputDirRef.current = { x: 0, y: 0 };
    },
  });

  return (
    <div className="relative w-full h-full min-h-0 overflow-hidden bg-[#BAE6FD] text-[#2C2218] select-none font-sans">
      {/* FULL-SCREEN 3D LIFE TOWN VIEWPORT */}
      <div className="absolute inset-0 z-0">
        <GeminIsland3DCanvas
          cityState={cityState}
          playerName={currentPlayerStats.name}
          wardrobe={dreamTownState.wardrobe}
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
          students={students}
          attendance={attendance}
          inspectorOpen={Boolean(inspectedLandmarkId || selectedPlacedItemId)}
          hideHudControls={zenHud || showTouchPad || drawerMode !== 'none'}
          onSelectLandmark={(id) => {
            setSelectedPlacedItemId(null);
            handleSelectLandmark(id, true);
          }}
          onNearbyLandmarkChange={setNearbyLandmarkId}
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
            setSelectedPlacedItemId(placedId);
          }}
        />
      </div>

      {/* ULTRA-CLEAN MINIMAL TOP HUD (Unobstructed 3D Viewport — all tools inside Pop-up Menu) */}
      <div className="pointer-events-none absolute top-0 left-0 right-0 z-20 p-2 sm:p-3 flex items-center justify-between gap-1.5 min-w-0">
        {/* Top-Left: Exit + Dream Town Crest */}
        <div className="pointer-events-auto flex items-center gap-1.5 min-w-0 flex-1">
          {!hasExternalHud && onExit && (
            <button
              type="button"
              onClick={onExit}
              aria-label="ออก"
              className="h-9 px-2 sm:px-2.5 rounded-xl bg-[#FFFDF5]/95 hover:bg-white border-2 border-[#E2D4B7] border-b-[3px] border-b-[#CBB894] text-[#2C2218] text-xs font-bold flex items-center gap-1 shadow-md cursor-pointer shrink-0 whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">ออก</span>
            </button>
          )}

          {!zenHud && (
            <button
              type="button"
              onClick={() => {
                setDreamMenuInitialTab('dream');
                setDrawerMode('dream_menu');
              }}
              className="h-9 px-2 sm:px-2.5 rounded-xl bg-[#FFFDF5]/95 hover:bg-white border-2 border-[#E2D4B7] border-b-[3px] border-b-[#CBB894] hover:border-sky-400 flex items-center gap-2 shadow-md cursor-pointer transition min-w-0 max-w-full sm:max-w-[260px]"
            >
              {currentPlayerStats.avatarUrl ? (
                <img
                  src={currentPlayerStats.avatarUrl}
                  alt={currentPlayerStats.name}
                  className={`w-6 h-6 rounded-lg object-cover shrink-0 ${currentFrame.ringClass}`}
                />
              ) : (
                <div
                  className={`w-6 h-6 rounded-lg bg-gradient-to-br from-sky-500 to-cyan-500 text-white font-black text-[10px] flex items-center justify-center shrink-0 ${currentFrame.ringClass}`}
                >
                  {playerLevel}
                </div>
              )}
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="text-[11px] sm:text-xs font-black text-[#2C2218] truncate">
                  {dreamTownState.townNameTh}
                </span>
                <span className="text-[10.5px] font-mono font-bold text-sky-700 shrink-0 tabular-nums whitespace-nowrap">
                  Lv.{playerLevel}
                </span>
              </div>
              {totalReadyQuests > 0 && (
                <span className="px-1.5 py-0.5 rounded bg-amber-400 border border-amber-500 text-[#3B2608] font-mono font-black text-[10px] tabular-nums shrink-0">
                  {totalReadyQuests}
                </span>
              )}
            </button>
          )}

          {!zenHud && onSwitchToFarmPlots && (
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                farmAudio.playSfx('open');
                onSwitchToFarmPlots();
              }}
              className="h-9 px-2.5 sm:px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 border-2 border-emerald-200 border-b-[3px] border-b-emerald-700 text-white text-[11px] sm:text-xs font-bold flex items-center gap-1.5 shadow-md cursor-pointer whitespace-nowrap shrink-0 transition"
            >
              <Sprout className="w-3.5 h-3.5 shrink-0" />
              <span className="sm:hidden">ฟาร์ม</span>
              <span className="hidden sm:inline">ไปฟาร์มเกษตร</span>
              {readyCropsCount > 0 && (
                <span className="px-1.5 py-0.5 rounded bg-amber-300 text-[#3B2608] font-mono text-[10px] font-black tabular-nums leading-none">
                  สุก {readyCropsCount}
                </span>
              )}
            </button>
          )}
        </div>

        {/* Top-Right: Compact Currencies, Playbook (?) & Zen Eye */}
        <div className="pointer-events-auto flex items-center gap-1 rounded-xl bg-[#FFFDF5]/95 border-2 border-[#E2D4B7] border-b-[3px] border-b-[#CBB894] px-1.5 sm:px-2 py-1 shadow-md shrink-0 whitespace-nowrap">
          {!zenHud && (
            <>
              <div className="flex items-center gap-1.5 sm:gap-2.5 px-1 text-[10.5px] sm:text-xs font-mono font-bold tabular-nums whitespace-nowrap shrink-0">
                {!hasExternalHud && (
                  <>
                    <span className="inline-flex items-center gap-0.5 sm:gap-1 text-amber-700 shrink-0 whitespace-nowrap" title="เหรียญ">
                      <Coins className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-amber-500 shrink-0" />
                      <span>{farmState.coins.toLocaleString()}</span>
                    </span>
                    <span className="inline-flex items-center gap-0.5 sm:gap-1 text-cyan-700 shrink-0 whitespace-nowrap" title="Gems">
                      <Sparkles className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-cyan-500 shrink-0" />
                      <span>{effectiveGems}</span>
                    </span>
                  </>
                )}
                <span className="inline-flex items-center gap-0.5 sm:gap-1 text-sky-700 shrink-0 whitespace-nowrap" title="พลังงาน">
                  <Zap className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-sky-500 shrink-0" />
                  <span>{cityState.energy}/{maxEnergy}</span>
                </span>
              </div>
              <span className="w-px h-4 bg-[#E2D4B7] shrink-0" />
              <button
                type="button"
                onClick={() => setShowPlaybookModal(true)}
                title="วิธีเล่น & ความเชื่อมโยงเมือง-ฟาร์ม"
                aria-label="วิธีเล่นเมืองจำลองและฟาร์ม"
                className="h-7 w-7 rounded-lg hover:bg-[#FAF3E1] text-amber-600 flex items-center justify-center cursor-pointer shrink-0"
              >
                <HelpCircle className="w-4 h-4" />
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => setZenHud((v) => !v)}
            title={zenHud ? 'แสดง HUD' : 'ซ่อน HUD ชมเมือง'}
            className="h-7 w-7 rounded-lg hover:bg-[#FAF3E1] text-[#6E5C46] flex items-center justify-center cursor-pointer shrink-0"
          >
            {zenHud ? <Eye className="w-3.5 h-3.5 text-sky-600" /> : <EyeOff className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* COMPACT 3-STEP STARTER GUIDE (1 active step at a time, top-left below HUD) */}
      {!zenHud &&
        drawerMode === 'none' &&
        !inspectedLandmarkId &&
        !starterGuideHidden &&
        !showLifePathModal &&
        !showPlaybookModal &&
        !cityState.activeEvent && (
          <div className="pointer-events-none absolute top-14 left-2.5 sm:left-3 z-20">
            <StarterQuestStrip
              progress={starterProgress}
              onAction={(step) => {
                if (step.startBuilder) {
                  setBuilderMode('place_prop');
                } else if (step.targetLandmarkId) {
                  handleSelectLandmark(step.targetLandmarkId, true);
                }
              }}
              onDismiss={() => {
                setStarterGuideHidden(true);
                try {
                  window.localStorage.setItem('dreamtown_starter_guide_hidden_v1', '1');
                } catch {
                  // Ignore storage quota errors
                }
              }}
            />
          </div>
        )}

      {/* COMPACT EVENT / ILLNESS ALERT (Only when sick or active festival) */}
      {!zenHud && drawerMode === 'none' && (activeFestival || cityState.illness !== 'none') && (
        <div className="pointer-events-none absolute top-14 left-1/2 -translate-x-1/2 z-20 flex flex-wrap items-center justify-center gap-1.5 px-3 max-w-full">
          {cityState.illness !== 'none' && (
            <button
              type="button"
              onClick={() => handleSelectLandmark('hospital', true)}
              className="pointer-events-auto px-2.5 py-1 rounded-xl bg-rose-50 border-2 border-rose-300 border-b-[3px] border-b-rose-400 text-rose-800 text-[11px] font-bold flex items-center gap-1.5 shadow-md cursor-pointer whitespace-nowrap"
            >
              <HeartPulse className="w-3.5 h-3.5 text-rose-600" />
              <span>ป่วย: {illnessInfo.nameTh} · ไปโรงพยาบาล</span>
            </button>
          )}
          {activeFestival && cityState.festivalParticipatedDay !== cityState.day && (
            <button
              type="button"
              onClick={() => handleApplyCityResult(participateCityFestival(cityState, farmState.coins))}
              className="pointer-events-auto px-2.5 py-1 rounded-xl bg-amber-100 border-2 border-amber-400 border-b-[3px] border-b-amber-500 text-[#3B2608] text-[11px] font-bold flex items-center gap-1.5 shadow-md cursor-pointer whitespace-nowrap"
            >
              <PartyPopper className="w-3.5 h-3.5 text-amber-600" />
              <span>{activeFestival.titleTh} · ร่วมงาน</span>
            </button>
          )}
        </div>
      )}

      {/* ACTIVE CITY RANDOM EVENT DIALOG */}
      {cityState.activeEvent && (
        <div className="fixed inset-0 z-50 bg-[#1E293B]/45 flex items-center justify-center p-4">
          <div className="max-w-lg w-full rounded-3xl bg-[#FFFDF5] border-2 border-amber-400 p-5 space-y-4 shadow-2xl text-[#2C2218]">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[11px] font-mono font-bold text-amber-700 uppercase">
                  {cityState.activeEvent.categoryTh} · วันที่ {cityState.day}
                </p>
                <h3 className="text-base sm:text-lg font-black text-[#2C2218] mt-0.5">
                  {cityState.activeEvent.titleTh}
                </h3>
              </div>
            </div>
            <p className="text-xs sm:text-sm text-[#5B4935] leading-relaxed">
              {cityState.activeEvent.descTh}
            </p>
            <div className="space-y-2">
              {cityState.activeEvent.options.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() =>
                    handleApplyCityResult(
                      resolveCityEventChoice(cityState, opt.id, farmState.coins)
                    )
                  }
                  className="w-full p-3 rounded-xl bg-[#FAF3E1] hover:bg-[#FFF7DF] border-2 border-[#E2D4B7] hover:border-amber-400 text-left transition cursor-pointer"
                >
                  <p className="text-xs sm:text-sm font-bold text-[#2C2218]">{opt.labelTh}</p>
                  <p className="text-[11px] text-[#6E5C46] mt-0.5">{opt.hintTh}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* OPTIONAL TOUCH D-PAD & NEARBY PROMPT (3D Walk Mode) */}
      {!zenHud && drawerMode === 'none' && (showTouchPad || (nearbyMeta && !inspectedLandmarkId && !selectedPlacedItemId)) && (
        <div className="pointer-events-none absolute bottom-16 left-3 right-3 z-20 flex items-end justify-between gap-3">
          <div>
            {showTouchPad && (
              <div className="pointer-events-auto p-2 rounded-2xl bg-[#FFFDF5]/95 border-2 border-[#E2D4B7] grid grid-cols-3 gap-1 w-28 shadow-xl">
                <div />
                <button
                  type="button"
                  {...bindTouchDir(0, -1)}
                  className="h-8 rounded-lg bg-[#FAF3E1] active:bg-sky-500 active:text-white border border-[#D9C8A6] text-[#2C2218] text-xs font-bold flex items-center justify-center"
                >
                  ▲
                </button>
                <div />
                <button
                  type="button"
                  {...bindTouchDir(-1, 0)}
                  className="h-8 rounded-lg bg-[#FAF3E1] active:bg-sky-500 active:text-white border border-[#D9C8A6] text-[#2C2218] text-xs font-bold flex items-center justify-center"
                >
                  ◀
                </button>
                <div className="h-8 rounded-lg bg-[#EFE6D2] border border-[#DECFA9] flex items-center justify-center text-[9px] font-bold text-[#6E5C46]">
                  เดิน
                </div>
                <button
                  type="button"
                  {...bindTouchDir(1, 0)}
                  className="h-8 rounded-lg bg-[#FAF3E1] active:bg-sky-500 active:text-white border border-[#D9C8A6] text-[#2C2218] text-xs font-bold flex items-center justify-center"
                >
                  ▶
                </button>
                <div />
                <button
                  type="button"
                  {...bindTouchDir(0, 1)}
                  className="h-8 rounded-lg bg-[#FAF3E1] active:bg-sky-500 active:text-white border border-[#D9C8A6] text-[#2C2218] text-xs font-bold flex items-center justify-center"
                >
                  ▼
                </button>
                <div />
              </div>
            )}
          </div>

          {nearbyMeta && !inspectedLandmarkId && !selectedPlacedItemId && (
            <button
              type="button"
              onClick={() => handleSelectLandmark(nearbyMeta.id, true)}
              className="pointer-events-auto px-3.5 py-2 rounded-xl bg-[#FFFDF5]/96 hover:bg-white border-2 border-[#E2D4B7] border-b-[3px] border-b-[#CBB894] text-[#2C2218] shadow-xl flex items-center gap-2 cursor-pointer transition-transform active:scale-95"
            >
              <MapPin className="w-4 h-4 text-amber-500 shrink-0" />
              <span className="text-xs font-bold whitespace-nowrap">ดูข้อมูล {nearbyMeta.shortNameTh}</span>
              <ArrowRight className="w-3.5 h-3.5 text-sky-600 shrink-0" />
            </button>
          )}
        </div>
      )}

      {/* FLOATING PLACED BUILDING INSPECTOR CARD (Town-to-City Custom Building Upgrade & Removal) */}
      {!zenHud && drawerMode === 'none' && selectedPlacedItem && selectedPlacedBlueprint && (
        <div className="pointer-events-auto absolute bottom-20 right-3 z-30 w-80 max-w-[calc(100vw-1.5rem)] rounded-2xl bg-[#FFFDF5]/98 border-2 border-emerald-400 p-4 shadow-2xl space-y-3 text-[#2C2218]">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[10px] font-mono font-bold text-emerald-700 uppercase">
                สิ่งปลูกสร้างในเมือง · Lv.{selectedPlacedItem.level}/3
              </p>
              <h4 className="text-sm font-black text-[#2C2218]">{selectedPlacedBlueprint.nameTh}</h4>
            </div>
            <button
              type="button"
              onClick={() => setSelectedPlacedItemId(null)}
              className="w-7 h-7 rounded-lg bg-[#FAF3E1] hover:bg-[#EFE6D2] border border-[#D9C8A6] text-[#5B4935] flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs text-[#5B4935] leading-relaxed">{selectedPlacedBlueprint.descTh}</p>
          <div className="grid grid-cols-2 gap-2 text-[11px] font-mono tabular-nums">
            <div className="p-2 rounded-lg bg-[#FAF3E1] border border-[#E7DCC4]">
              <p className="text-[#6E5C46]">ประชากรที่เพิ่ม</p>
              <p className="font-bold text-sky-700">
                +{Math.round(selectedPlacedBlueprint.populationGain * (1 + (selectedPlacedItem.level - 1) * 0.55))} คน
              </p>
            </div>
            <div className="p-2 rounded-lg bg-[#FAF3E1] border border-[#E7DCC4]">
              <p className="text-[#6E5C46]">ภาษีชุมชน/วัน</p>
              <p className="font-bold text-amber-700">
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
                className="flex-1 h-9 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 border border-emerald-600 border-b-2 border-b-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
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
              <div className="flex-1 h-9 px-3 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-700 text-xs font-bold flex items-center justify-center whitespace-nowrap">
                อัปเกรดสูงสุด (Lv.3)
              </div>
            )}
            <button
              type="button"
              onClick={() => handleApplyCityResult(rotateTownBuilding(cityState, selectedPlacedItem.id))}
              title="หมุนทิศทาง 90 องศา"
              className="h-9 px-2.5 rounded-xl bg-white hover:bg-[#FAF3E1] border border-[#D9C8A6] border-b-2 border-b-[#C5B189] text-sky-700 text-xs font-bold flex items-center gap-1 cursor-pointer shrink-0"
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
              className="h-9 px-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-300 border-b-2 border-b-rose-400 text-rose-700 text-xs font-bold flex items-center gap-1 cursor-pointer shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>รื้อ</span>
            </button>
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
        <div className="fixed inset-0 z-50 bg-[#1E293B]/45 flex items-center justify-center p-4">
          <div className="max-w-xl w-full max-h-[90vh] overflow-y-auto rounded-3xl bg-[#FFFDF5] border-2 border-[#E2D4B7] p-5 space-y-4 shadow-2xl text-[#2C2218]">
            <div className="flex items-start justify-between gap-2 border-b-2 border-[#E2D4B7] pb-3">
              <div>
                <p className="text-[11px] font-mono font-bold text-emerald-700 uppercase">
                  LifeTown 3D · เมืองจำลองชีวิตจริง
                </p>
                <h3 className="text-base sm:text-lg font-black text-[#2C2218]">
                  งบประมาณรายวัน, อุปสรรคชีวิต & ป้องกัน Burnout
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSurvivalModalOpen(false)}
                className="w-8 h-8 rounded-xl bg-white hover:bg-[#FAF3E1] border border-[#D9C8A6] border-b-2 border-b-[#C5B189] text-[#5B4935] flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Section 1: Town Progress & Living Bills */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3.5 rounded-2xl bg-[#FAF3E1] border border-[#E7DCC4] space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-emerald-700">
                  <span>ระดับเมือง Town-to-City</span>
                  <span className="font-mono tabular-nums">{townMetrics.population} / {townMetrics.nextPopulationTarget} คน</span>
                </div>
                <p className="text-sm font-black text-[#2C2218]">{townMetrics.tierTitleTh}</p>
                <div className="h-2 w-full rounded-full bg-[#EFE6D2] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-sky-500 transition-all"
                    style={{
                      width: `${Math.min(100, Math.max(8, Math.round((townMetrics.population / Math.max(1, townMetrics.nextPopulationTarget)) * 100)))}%`,
                    }}
                  />
                </div>
                <div className="text-[11px] text-[#5B4935] flex items-center justify-between font-mono tabular-nums">
                  <span>ถนน {townMetrics.roadCount} · อาคาร {townMetrics.placedCount} · งาม {townMetrics.beautyScore}</span>
                  <span className="text-amber-700 font-bold">ภาษี +{townMetrics.dailyCivicIncome}/วัน</span>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-[#FAF3E1] border border-[#E7DCC4] space-y-1.5 text-xs">
                <div className="flex items-center justify-between font-bold text-amber-700">
                  <span>บิลค่าครองชีพเมื่อ +1 วัน</span>
                  <span className="font-mono tabular-nums">-{billBreakdown.totalBill} เหรียญ</span>
                </div>
                <div className="text-[11px] text-[#5B4935] space-y-0.5 font-mono tabular-nums">
                  <div className="flex justify-between">
                    <span>ค่าเช่าบ้าน/สาธารณูปโภค:</span>
                    <span>-{billBreakdown.homeRentBill}</span>
                  </div>
                  {billBreakdown.commuteVehicleSave > 0 && (
                    <div className="flex justify-between text-emerald-700 font-semibold">
                      <span>ประหยัดค่าน้ำมัน (EV):</span>
                      <span>+{billBreakdown.commuteVehicleSave}</span>
                    </div>
                  )}
                  {billBreakdown.roommateDiscount > 0 && (
                    <div className="flex justify-between text-sky-700 font-semibold">
                      <span>แชร์ค่าบ้านกับรูมเมท:</span>
                      <span>+{billBreakdown.roommateDiscount}</span>
                    </div>
                  )}
                </div>
                {(cityState.unpaidBillDays || 0) > 0 && (
                  <p className="text-[11px] text-rose-700 font-bold flex items-center gap-1 pt-1">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    ค้างบิลติดต่อกัน {cityState.unpaidBillDays} วัน (เครดิตถูกหักและเครียดเพิ่ม)
                  </p>
                )}
              </div>
            </div>

            {/* Section 2: Burnout Gauge & Recovery */}
            <div className="p-4 rounded-2xl bg-white border-2 border-[#E7DCC4] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-black text-[#2C2218] flex items-center gap-1.5">
                    <ShieldAlert className={`w-4 h-4 ${burnoutStatus.score >= 56 ? 'text-rose-600' : 'text-sky-600'}`} />
                    สถานะสมดุลชีวิต: {burnoutStatus.labelTh}
                  </p>
                  <p className="text-[11px] text-[#6E5C46] mt-0.5">{burnoutStatus.hintTh}</p>
                </div>
                <span className="text-sm font-mono font-black text-[#2C2218] tabular-nums shrink-0">
                  {burnoutStatus.score}/100
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-[#EFE6D2] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    burnoutStatus.level === 'burnout'
                      ? 'bg-rose-500'
                      : burnoutStatus.level === 'warning'
                        ? 'bg-amber-500'
                        : burnoutStatus.level === 'tired'
                          ? 'bg-sky-500'
                          : 'bg-emerald-500'
                  }`}
                  style={{ width: `${Math.max(4, burnoutStatus.score)}%` }}
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleApplyCityResult(performTempleAction(cityState, 'meditate_free', farmState.coins))}
                  className="h-8 px-3 rounded-lg bg-amber-100 hover:bg-amber-200 border border-amber-300 border-b-2 border-b-amber-400 text-[#3B2608] text-xs font-bold cursor-pointer"
                >
                  นั่งสมาธิที่วัด (ฟรี · ลดเครียด)
                </button>
                <button
                  type="button"
                  onClick={() => handleApplyCityResult(visitHospitalAction(cityState, 'check_in_wellness', farmState.coins))}
                  className="h-8 px-3 rounded-lg bg-emerald-100 hover:bg-emerald-200 border border-emerald-300 border-b-2 border-b-emerald-400 text-emerald-800 text-xs font-bold cursor-pointer"
                >
                  ตรวจสุขภาพฟรี (+8 HP)
                </button>
                <button
                  type="button"
                  onClick={() => handleApplyCityResult(visitHospitalAction(cityState, 'rest_ward', farmState.coins))}
                  className="h-8 px-3 rounded-lg bg-rose-100 hover:bg-rose-200 border border-rose-300 border-b-2 border-b-rose-400 text-rose-800 text-xs font-bold cursor-pointer tabular-nums"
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

            {/* Section 3: Debt & Credit Health */}
            <div className="p-4 rounded-2xl bg-[#FAF3E1] border border-[#E7DCC4] flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-black text-[#2C2218]">
                  สินเชื่อคงค้าง {cityState.loans.length} สัญญา · Credit Score {cityState.creditScore}/850
                </p>
                <p className="text-[11px] text-[#6E5C46]">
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
                    className="h-8 px-3 rounded-lg bg-sky-500 hover:bg-sky-400 border border-sky-600 border-b-2 border-b-sky-700 disabled:opacity-45 text-white text-xs font-bold cursor-pointer"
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
                  className="h-8 px-3 rounded-lg bg-white hover:bg-[#FFFDF5] border border-[#D9C8A6] border-b-2 border-b-[#C5B189] text-[#2C2218] text-xs font-bold cursor-pointer"
                >
                  ไปธนาคาร
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* UNCLUTTERED BOTTOM LAUNCHER (Pop-up Menu Replaces Bulky Icon Dock) */}
      {!zenHud && drawerMode === 'none' && !inspectedLandmarkId && (
        <div className="pointer-events-none absolute bottom-3 left-0 right-0 z-30 px-3 flex flex-col items-center gap-2">
          {/* Active Builder Contextual Bar (Only visible when actively building) */}
          {builderMode === 'paint_road' && (
            <div className="pointer-events-auto max-w-2xl px-3 py-1.5 rounded-2xl bg-[#FFFDF5]/98 border-2 border-sky-400 shadow-2xl flex flex-wrap items-center gap-2 text-xs text-[#2C2218]">
              <span className="font-bold text-sky-700 flex items-center gap-1.5">
                <Route className="w-3.5 h-3.5" />
                โหมดลากถนน Cozy:
              </span>
              <span className="text-[#5B4935]">ลากนิ้วหรือเมาส์บนพื้นหญ้า (-15/เส้น)</span>
              <button
                type="button"
                onClick={() => handleApplyCityResult(removeLastTownRoad(cityState))}
                disabled={!(cityState.townLayout?.roadStrokes?.length)}
                className="h-7 px-2.5 rounded-lg bg-[#FAF3E1] hover:bg-[#EFE6D2] border border-[#D9C8A6] disabled:opacity-45 text-amber-700 font-bold flex items-center gap-1 cursor-pointer"
              >
                <Undo2 className="w-3 h-3" />
                <span>ย้อนกลับ</span>
              </button>
              <button
                type="button"
                onClick={() => setBuilderMode('explore')}
                className="h-7 px-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 border border-emerald-600 border-b-2 border-b-emerald-700 text-white font-bold cursor-pointer"
              >
                เสร็จสิ้น
              </button>
            </div>
          )}

          {builderMode === 'place_prop' && (
            <div className="pointer-events-auto max-w-4xl w-full sm:w-auto px-2.5 py-2 rounded-2xl bg-[#FFFDF5]/98 border-2 border-emerald-400 shadow-2xl space-y-1.5 text-[#2C2218]">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <div className="flex items-center gap-1">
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
                      className={`h-6 px-2.5 rounded-lg font-bold cursor-pointer transition whitespace-nowrap ${
                        blueprintCategory === cat.id
                          ? 'bg-emerald-500 text-white border border-emerald-600'
                          : 'bg-[#EFE6D2] text-[#5B4935] hover:text-[#2C2218]'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setBuilderMode('explore')}
                  className="h-6 px-2.5 rounded-lg bg-rose-500 hover:bg-rose-400 border border-rose-600 text-white font-bold cursor-pointer"
                >
                  เสร็จสิ้นวางอาคาร
                </button>
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                <button
                  type="button"
                  onClick={() => setPlacementRotationY((r) => (r + Math.PI / 2) % (Math.PI * 2))}
                  title="หมุนทิศทางอาคาร 90 องศา"
                  className="h-8 px-2.5 rounded-lg bg-[#FAF3E1] hover:bg-[#EFE6D2] border border-[#D9C8A6] text-sky-700 text-xs font-bold flex items-center gap-1 shrink-0 cursor-pointer tabular-nums"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  <span>{Math.round((placementRotationY * 180) / Math.PI) % 360}°</span>
                </button>
                <span className="w-px h-4 bg-[#E2D4B7] shrink-0" />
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
                      className={`px-2.5 py-1 rounded-xl text-left shrink-0 transition cursor-pointer border-2 ${
                        active
                          ? 'bg-emerald-500 border-emerald-600 text-white shadow-xs'
                          : 'bg-white border-[#E7DCC4] hover:bg-[#FAF3E1] text-[#2C2218]'
                      }`}
                    >
                      <p className="text-[11px] font-bold whitespace-nowrap">{bp.nameTh}</p>
                      <p
                        className={`text-[10px] font-mono tabular-nums ${
                          active
                            ? canAfford
                              ? 'text-amber-100'
                              : 'text-rose-100'
                            : canAfford
                              ? 'text-amber-700'
                              : 'text-rose-600'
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
            <div className="pointer-events-auto px-3 py-1.5 rounded-2xl bg-[#FFFDF5]/98 border-2 border-amber-400 shadow-2xl text-xs text-[#2C2218] font-bold flex items-center gap-2">
              <span>แตะที่อาคารที่สร้างไว้เพื่ออัปเกรด Lv.1 → Lv.3 หรือรื้อถอน</span>
              <button
                type="button"
                onClick={() => setBuilderMode('explore')}
                className="h-7 px-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 border border-emerald-600 border-b-2 border-b-emerald-700 text-white font-bold cursor-pointer"
              >
                เสร็จสิ้น
              </button>
            </div>
          )}

          {/* Single Clean Dream Town Menu + Smart Next Best Action */}
          {builderMode === 'explore' && (
            <div className="pointer-events-auto flex items-center gap-1.5 max-w-full">
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  if (nextBestAction.switchToFarm && onSwitchToFarmPlots) {
                    onSwitchToFarmPlots();
                  } else if (nextBestAction.startBuilder) {
                    setBuilderMode('place_prop');
                  } else if (nextBestAction.targetLandmarkId) {
                    handleSelectLandmark(nextBestAction.targetLandmarkId, true);
                  }
                }}
                title={nextBestAction.detailTh}
                className={`h-10 px-3 sm:px-3.5 rounded-2xl border-2 border-b-[3px] text-xs sm:text-sm font-black flex items-center gap-1.5 shadow-xl cursor-pointer transition active:scale-95 whitespace-nowrap min-w-0 ${
                  nextBestAction.tone === 'urgent'
                    ? 'bg-rose-500 hover:bg-rose-400 border-rose-600 border-b-rose-700 text-white'
                    : nextBestAction.tone === 'farm'
                      ? 'bg-emerald-500 hover:bg-emerald-400 border-emerald-600 border-b-emerald-700 text-white'
                      : 'bg-amber-400 hover:bg-amber-300 border-amber-500 border-b-amber-600 text-[#3B2608]'
                }`}
              >
                <Compass
                  className={`w-4 h-4 shrink-0 ${
                    nextBestAction.tone === 'urgent' || nextBestAction.tone === 'farm'
                      ? 'text-white'
                      : 'text-[#6D470C]'
                  }`}
                />
                <span className="truncate max-w-[165px] sm:max-w-none">
                  แนะนำ: {nextBestAction.shortLabelTh}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setDreamMenuInitialTab('dream');
                  setDrawerMode('dream_menu');
                }}
                className="h-10 px-4 rounded-2xl bg-[#FFFDF5]/98 hover:bg-white border-2 border-[#D9C8A6] border-b-[3px] border-b-[#B8A276] hover:border-sky-400 text-[#2C2218] text-xs sm:text-sm font-black flex items-center gap-1.5 shadow-xl cursor-pointer transition active:scale-95 whitespace-nowrap shrink-0"
              >
                <LayoutGrid className="w-4 h-4 text-sky-600 shrink-0" />
                <span>เมนูเมือง</span>
                {totalReadyQuests > 0 && (
                  <span className="px-1.5 py-0.5 rounded bg-amber-400 border border-amber-500 text-[#3B2608] font-mono text-[10px] font-black tabular-nums">
                    {totalReadyQuests}
                  </span>
                )}
              </button>
            </div>
          )}
        </div>
      )}

      {/* OPTIONAL EXPANDED PANEL 1: FULL BUILDING / CITY DISTRICT MANAGEMENT (only when user clicks expand) */}
      {drawerMode === 'district' && (
        <div className="fixed inset-0 z-40 bg-[#1E293B]/40 flex justify-end">
          <div
            className={`w-full ${
              activeDistrict === 'gardens' && gardenSubTab === 'plots' ? 'max-w-5xl' : 'max-w-4xl'
            } h-full bg-[#FFFDF5] border-l-2 border-[#E2D4B7] flex flex-col shadow-2xl text-[#2C2218]`}
          >
            <header className="shrink-0 px-4 py-3 border-b-2 border-[#E2D4B7] flex flex-wrap items-center justify-between gap-2 bg-gradient-to-r from-[#FFF7DF] to-[#EEF7FF]">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-sky-100 border border-sky-300 text-sky-700 flex items-center justify-center shrink-0">
                  <DistrictIcon district={activeDistrict} className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm sm:text-base font-black text-[#2C2218] truncate">
                    {activeDistrictName}
                  </h3>
                  <p className="text-[11px] text-[#6E5C46] truncate">
                    {LANDMARK_MAP[activeDistrict as IslandLandmarkId]?.subtitleTh ||
                      'จัดการกิจกรรมและรายได้ในอาคารนี้'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {activeDistrict === 'gardens' && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <div className="flex items-center gap-1 p-1 rounded-xl bg-[#EFE6D2] border border-[#DECFA9]">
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
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap transition ${
                          gardenSubTab === 'plots'
                            ? 'bg-emerald-500 text-white border-b-2 border-b-emerald-700'
                            : 'text-[#5B4935] hover:text-[#2C2218]'
                        }`}
                      >
                        แปลงปลูกผัก & กิจการสวน
                      </button>
                      <button
                        type="button"
                        onClick={() => setGardenSubTab('neighbors')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap transition ${
                          gardenSubTab === 'neighbors'
                            ? 'bg-emerald-500 text-white border-b-2 border-b-emerald-700'
                            : 'text-[#5B4935] hover:text-[#2C2218]'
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
                  className="h-9 px-3 rounded-xl bg-white hover:bg-[#FAF3E1] border border-[#D9C8A6] border-b-2 border-b-[#C5B189] text-[#2C2218] text-xs font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <X className="w-4 h-4" />
                  <span>กลับเมือง 3D</span>
                </button>
              </div>
            </header>

            {activeDistrict === 'gardens' && gardenSubTab === 'plots' ? (
              onSwitchToFarmPlots ? (
                <div className="flex-1 min-h-0 p-4 flex items-center justify-center">
                  <div className="max-w-md w-full rounded-2xl bg-[#FAF3E1] border-2 border-emerald-300 p-5 text-center space-y-3">
                    <p className="text-base font-black text-[#2C2218]">
                      เปิดสวนเกษตร 3D แบบเต็มจอ
                    </p>
                    <p className="text-xs text-[#5B4935] leading-relaxed">
                      ปลูกผัก รดน้ำ เสิร์ฟคาเฟ่ และผลิตสินค้าในสวน 3D โดยไม่ซ้อนหน้าจอสองชั้น
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setDrawerMode('none');
                        onSwitchToFarmPlots();
                      }}
                      className="w-full h-10 rounded-xl bg-emerald-500 hover:bg-emerald-400 border border-emerald-600 border-b-2 border-b-emerald-700 text-white text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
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
                      <div className="flex-1 flex items-center justify-center rounded-2xl bg-[#FAF3E1] border border-[#E2D4B7] text-xs font-bold text-[#5B4935]">
                        กำลังเปิดแปลงปลูกผัก...
                      </div>
                    }
                  >
                    <EmbeddedGardenWorkspace
                      embeddedInIsland={true}
                      initialWorldMode="farm"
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
                  showHeader={false}
                  hideFarmSwitchBanner={activeDistrict === 'gardens'}
                  initialCommunitySubTab={communityTabOverride}
                  rewardItems={rewardItems}
                  onRedeemReward={onRedeemReward}
                  onBuySeed={handleBuySeedInCity}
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
            <div className="fixed inset-0 z-50 bg-[#FFFDF5] flex items-center justify-center text-xs font-bold text-[#5B4935]">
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
            <div className="fixed inset-0 z-50 bg-[#FFFDF5] flex items-center justify-center text-xs font-bold text-[#5B4935]">
              กำลังเปิดห้องในฝัน 3D...
            </div>
          }
        >
          <LazyDreamRoom3DModal
            dreamState={dreamTownState}
            coins={farmState.coins}
            onPlaceFurniture={handlePlaceRoomFurniture}
            onRotateFurniture={handleRotateRoomFurniture}
            onRemoveFurniture={handleRemoveRoomFurniture}
            onUpdateThemes={handleUpdateRoomThemes}
            onClose={() => setDrawerMode('none')}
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
          ambienceOn={ambienceOn}
          timeLabelTh={currentTimeMeta.nameTh}
          dayNumber={cityState.day}
          totalReadyQuests={totalReadyQuests}
          onClose={() => setDrawerMode('none')}
          onOpenMyRoom3D={() => setDrawerMode('dream_room')}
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
            setBuilderMode(mode);
          }}
          onWarpLandmark={(id) => handleSelectLandmark(id, true)}
          onUpdateWardrobe={handleUpdateWardrobe}
          onRenameTown={handleRenameDreamTown}
          onVisitNeighborPlot={(neighbor) => {
            setVisitingNeighbor(neighbor);
            setDrawerMode('dream_plot');
          }}
          onToggleHeartNeighbor={handleToggleHeartNeighbor}
          onHelpNeighbor={handleHelpNeighbor}
          onAddShopListing={handleAddShopListing}
          onRemoveShopListing={handleRemoveShopListing}
          onBuyNeighborShopItem={handleBuyNeighborShopItem}
          onToggleCameraPreset={() => {
            setCameraPreset((p) => (p === 'diorama' ? 'follow' : 'diorama'));
          }}
          onToggleTouchPad={() => {
            setShowTouchPad((v) => !v);
          }}
          onToggleAmbience={() => setAmbienceOn((v) => !v)}
          onCycleTime={handleCycleTime}
          onAdvanceDay={handleNewDay}
          onOpenSurvivalModal={() => setSurvivalModalOpen(true)}
          onOpenSchoolLogin={onOpenSchoolLogin}
        />
      )}

      {/* OPTIONAL EXPANDED PANEL 2: GEMINARCADE PIER & ARENA HUB */}
      {drawerMode === 'arcade' && (
        <div className="fixed inset-0 z-40 bg-[#1E293B]/40 flex justify-end">
          <div className="w-full max-w-4xl h-full bg-[#FFFDF5] border-l-2 border-[#E2D4B7] flex flex-col shadow-2xl text-[#2C2218]">
            <header className="shrink-0 px-4 py-3 border-b-2 border-[#E2D4B7] flex items-center justify-between gap-2 bg-gradient-to-r from-[#FFF7DF] to-[#EEF7FF]">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-rose-100 border border-rose-300 text-rose-600 flex items-center justify-center shrink-0">
                  <Gamepad2 className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm sm:text-base font-black text-[#2C2218] truncate">
                    GeminArcade ท่าเรือเกมส์การเรียนรู้
                  </h3>
                  <p className="text-[11px] text-[#6E5C46] truncate">
                    รวมทุกเกมส์แข่งขัน ห้องแข่งสด PIN, บอสเรด, 3D Royale และแล็บทดลอง
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDrawerMode('none')}
                className="h-9 px-3 rounded-xl bg-white hover:bg-[#FAF3E1] border border-[#D9C8A6] border-b-2 border-b-[#C5B189] text-[#2C2218] text-xs font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <X className="w-4 h-4" />
                <span>กลับเมือง 3D</span>
              </button>
            </header>

            <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-5">
              {/* Featured Multiplayer & Special Modes (Clean Unified Row) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {isLiveRoomEnabled && onLaunchArcadeSubTab && (
                  <button
                    type="button"
                    onClick={() => onLaunchArcadeSubTab('live_room')}
                    className="p-4 rounded-2xl bg-white hover:bg-[#EEF7FF] border-2 border-sky-300 border-b-[3px] border-b-sky-400 text-left flex items-center gap-3 transition cursor-pointer shadow-xs"
                  >
                    <div className="w-10 h-10 rounded-xl bg-sky-100 border border-sky-300 text-sky-700 flex items-center justify-center shrink-0">
                      <Radio className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] font-mono font-bold text-sky-700 uppercase">
                        Live 6-Digit PIN
                      </p>
                      <p className="text-xs font-black text-[#2C2218] truncate">
                        ห้องแข่งสดทั้งห้องเรียน
                      </p>
                    </div>
                  </button>
                )}

                {onOpenBossRaid && isBossRaidEnabled && (
                  <button
                    type="button"
                    onClick={onOpenBossRaid}
                    className="p-4 rounded-2xl bg-white hover:bg-orange-50 border-2 border-orange-300 border-b-[3px] border-b-orange-400 text-left flex items-center gap-3 transition cursor-pointer shadow-xs"
                  >
                    <div className="w-10 h-10 rounded-xl bg-orange-100 border border-orange-300 text-orange-700 flex items-center justify-center shrink-0">
                      <Flame className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] font-mono font-bold text-orange-700 uppercase">
                        Co-op Boss Raid
                      </p>
                      <p className="text-xs font-black text-[#2C2218] truncate">
                        ศึกปราบบอสทั้งห้องเรียน
                      </p>
                    </div>
                  </button>
                )}

                {onOpenCareerQuest && (
                  <button
                    type="button"
                    onClick={onOpenCareerQuest}
                    className="p-4 rounded-2xl bg-white hover:bg-violet-50 border-2 border-violet-300 border-b-[3px] border-b-violet-400 text-left flex items-center gap-3 transition cursor-pointer shadow-xs"
                  >
                    <div className="w-10 h-10 rounded-xl bg-violet-100 border border-violet-300 text-violet-700 flex items-center justify-center shrink-0">
                      <Compass className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] font-mono font-bold text-violet-700 uppercase">
                        Career Quest AI
                      </p>
                      <p className="text-xs font-black text-[#2C2218] truncate">
                        เส้นทางอาชีพในฝัน
                      </p>
                    </div>
                  </button>
                )}
              </div>

              {/* Filter + Teacher Question Bank / Hall of Fame Shortcuts */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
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
                      className={`h-8 px-3 rounded-xl text-xs font-bold shrink-0 cursor-pointer transition ${
                        arcadeFilter === cat.id
                          ? 'bg-sky-500 text-white border border-sky-600 border-b-2 border-b-sky-700'
                          : 'bg-[#FAF3E1] border border-[#E2D4B7] text-[#5B4935] hover:text-[#2C2218]'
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
                      className="h-8 px-3 rounded-xl bg-amber-100 hover:bg-amber-200 border border-amber-300 border-b-2 border-b-amber-400 text-[#3B2608] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Trophy className="w-3.5 h-3.5 text-amber-600" />
                      <span>หอเกียรติยศ 3D</span>
                    </button>
                  )}
                  {canManageBank && onLaunchArcadeSubTab && (
                    <button
                      type="button"
                      onClick={() => onLaunchArcadeSubTab('bank')}
                      className="h-8 px-3 rounded-xl bg-white hover:bg-[#FAF3E1] border border-[#D9C8A6] border-b-2 border-b-[#C5B189] text-sky-700 text-xs font-bold cursor-pointer"
                    >
                      คลังข้อสอบ
                    </button>
                  )}
                  {canManageBank && onOpenCentralExamHub && (
                    <button
                      type="button"
                      onClick={onOpenCentralExamHub}
                      className="h-8 px-3 rounded-xl bg-white hover:bg-[#FAF3E1] border border-[#D9C8A6] border-b-2 border-b-[#C5B189] text-cyan-700 text-xs font-bold cursor-pointer"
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
                        className="group text-left rounded-2xl overflow-hidden bg-white border-2 border-[#E2D4B7] hover:border-sky-400 transition flex flex-col justify-between cursor-pointer shadow-sm"
                      >
                        <div className="relative aspect-video w-full overflow-hidden bg-[#EFE6D2]">
                          <img
                            src={card.imageUrl}
                            alt={card.titleTh}
                            loading="lazy"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-[#2B2014]/85 via-[#2B2014]/25 to-transparent" />
                          <div className="absolute top-2.5 left-2.5 w-8 h-8 rounded-lg bg-[#2B2014]/80 border border-white/25 flex items-center justify-center">
                            <Icon className={`w-4 h-4 ${card.accentText}`} />
                          </div>
                          <span className="absolute bottom-2 left-3 text-[10px] font-mono font-bold text-[#FFFDF5] uppercase">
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
                            <span className="text-[#6E5C46]">{card.strandsTh}</span>
                            <span className="font-bold text-sky-700">เข้าเล่น →</span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="p-6 rounded-2xl bg-[#FAF3E1] border-2 border-[#E2D4B7] text-center space-y-3">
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
                      className="h-10 px-5 rounded-xl bg-sky-500 hover:bg-sky-400 border border-sky-600 border-b-2 border-b-sky-700 text-white text-xs font-bold cursor-pointer"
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
        <div className="fixed inset-0 z-40 bg-[#1E293B]/40 flex justify-end">
          <div className="w-full max-w-4xl h-full bg-[#FFFDF5] border-l-2 border-[#E2D4B7] flex flex-col shadow-2xl text-[#2C2218]">
            <header className="shrink-0 px-4 py-3 border-b-2 border-[#E2D4B7] flex items-center justify-between gap-2 bg-gradient-to-r from-[#FFF7DF] to-[#EEF7FF]">
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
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
                    className={`h-9 px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0 whitespace-nowrap cursor-pointer transition ${
                      profileSubTab === id
                        ? 'bg-sky-500 text-white border border-sky-600 border-b-2 border-b-sky-700 shadow-xs'
                        : 'bg-white border border-[#E2D4B7] text-[#5B4935] hover:text-[#2C2218]'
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
                className="h-9 px-3 rounded-xl bg-white hover:bg-[#FAF3E1] border border-[#D9C8A6] border-b-2 border-b-[#C5B189] text-[#2C2218] text-xs font-bold flex items-center gap-1 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
                <span>ปิด</span>
              </button>
            </header>

            <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-5">
              {/* TAB 1: UNIFIED PROFILE */}
              {profileSubTab === 'overview' && (
                <div className="space-y-4">
                  <div className="p-4 sm:p-5 rounded-2xl bg-[#FAF3E1] border-2 border-[#E2D4B7] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5 min-w-0">
                      {currentPlayerStats.avatarUrl ? (
                        <img
                          src={currentPlayerStats.avatarUrl}
                          alt={currentPlayerStats.name}
                          className={`w-16 h-16 rounded-2xl object-cover shrink-0 ${currentFrame.ringClass}`}
                        />
                      ) : (
                        <div
                          className={`w-16 h-16 rounded-2xl bg-gradient-to-br from-sky-500 to-cyan-500 text-white font-black text-lg flex items-center justify-center shrink-0 ${currentFrame.ringClass}`}
                        >
                          Lv.{playerLevel}
                        </div>
                      )}
                      <div className="min-w-0 space-y-1.5">
                        <div className="flex items-center flex-wrap gap-2">
                          <h4 className="text-base sm:text-lg font-black text-[#2C2218] truncate">
                            {currentPlayerStats.name}
                          </h4>
                          <span className="text-xs font-mono font-bold text-sky-700 tabular-nums">
                            Lv.{playerLevel} · {farmState.farmXp.toLocaleString()} XP
                          </span>
                          {(currentPlayerStats.dailyStreak || 0) > 0 && (
                            <span className="inline-flex items-center gap-1 text-xs font-mono font-bold text-orange-600">
                              <Flame className="w-3.5 h-3.5" />
                              {currentPlayerStats.dailyStreak} วัน
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#5B4935]">
                          {currentPlayerStats.equippedTitle || currentPlayerStats.rankTitle} ·{' '}
                          {activeCareer.nameTh} ({careerRankTitle})
                        </p>
                        <div className="w-56 max-w-full h-2.5 rounded-full bg-[#EFE6D2] overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-sky-500 to-cyan-500 rounded-full"
                            style={{ width: `${Math.max(5, levelProgressPct)}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleSelectLandmark('job_board', true)}
                        className="px-3 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 border border-sky-600 border-b-2 border-b-sky-700 text-white text-xs font-bold cursor-pointer"
                      >
                        เปลี่ยนอาชีพ
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSelectLandmark('lifestyle', true)}
                        className="px-3 py-2 rounded-xl bg-white hover:bg-[#FFFDF5] border border-[#D9C8A6] border-b-2 border-b-[#C5B189] text-[#2C2218] text-xs font-bold cursor-pointer"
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
                    ].map((card) => (
                      <div
                        key={card.label}
                        className="p-3.5 rounded-xl bg-white border border-[#E7DCC4] space-y-1 shadow-xs"
                      >
                        <p className="text-[11px] text-[#6E5C46]">{card.label}</p>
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
                      <span className="text-[11px] text-[#6E5C46]">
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
                            className="p-4 rounded-xl bg-white border-2 border-[#E7DCC4] flex flex-col justify-between gap-3"
                          >
                            <div className="space-y-1">
                              <div className="flex items-start justify-between gap-2">
                                <p className="text-xs font-bold text-[#2C2218]">{q.titleTh}</p>
                                <span className="text-[11px] font-mono font-bold text-sky-700 tabular-nums shrink-0">
                                  {current}/{q.target}
                                </span>
                              </div>
                              <p className="text-[11px] text-[#6E5C46]">{q.descTh}</p>
                            </div>
                            <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#EFE6D2]">
                              <span className="text-[11px] font-mono font-bold text-amber-700 tabular-nums">
                                +{q.rewardCoins} เหรียญ · +{q.rewardXp} XP
                                {q.rewardGems > 0 ? ` · +${q.rewardGems} Gems` : ''}
                              </span>
                              {claimed ? (
                                <span className="text-[11px] font-bold text-emerald-700 flex items-center gap-1">
                                  <Check className="w-3.5 h-3.5" /> รับแล้ว
                                </span>
                              ) : ready ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleApplyCityResult(claimCityQuestReward(cityState, q.id))
                                  }
                                  className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 border border-emerald-600 border-b-2 border-b-emerald-700 text-white text-xs font-bold cursor-pointer"
                                >
                                  รับรางวัล
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleSelectLandmark(districtToLandmarkId(q.targetDistrict), true)
                                  }
                                  className="px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 border border-sky-600 border-b-2 border-b-sky-700 text-white text-xs font-bold cursor-pointer"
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
                              className="p-4 rounded-xl bg-white border-2 border-[#E7DCC4] flex flex-col justify-between gap-3"
                            >
                              <div className="space-y-2">
                                <div className="flex items-start justify-between gap-2">
                                  <p className="text-xs font-bold text-[#2C2218]">{m.titleTh}</p>
                                  <span className="text-[11px] font-mono font-bold text-sky-700 tabular-nums">
                                    {clamped}/{m.target}
                                  </span>
                                </div>
                                <div className="h-2 w-full rounded-full bg-[#EFE6D2] overflow-hidden">
                                  <div
                                    className="h-full bg-sky-500 rounded-full"
                                    style={{ width: `${Math.round((clamped / m.target) * 100)}%` }}
                                  />
                                </div>
                              </div>
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[11px] font-mono font-bold text-[#5B4935] tabular-nums">
                                  +{m.rewardExp} XP · +{m.rewardGems} Gems
                                </span>
                                {isClaimed ? (
                                  <span className="text-[11px] font-bold text-emerald-700 flex items-center gap-1">
                                    <Check className="w-3.5 h-3.5" /> รับแล้ว
                                  </span>
                                ) : isReady && onClaimArcadeMission ? (
                                  <button
                                    type="button"
                                    onClick={() => onClaimArcadeMission(m)}
                                    className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 border border-emerald-600 border-b-2 border-b-emerald-700 text-white text-xs font-bold cursor-pointer"
                                  >
                                    รับรางวัล
                                  </button>
                                ) : onLaunchArcadeSubTab ? (
                                  <button
                                    type="button"
                                    onClick={() => onLaunchArcadeSubTab(targetTab)}
                                    className="px-3 py-1.5 rounded-lg bg-[#FAF3E1] hover:bg-[#EFE6D2] border border-[#D9C8A6] text-sky-700 text-xs font-bold cursor-pointer"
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
                  <div className="rounded-2xl bg-white border-2 border-[#E2D4B7] overflow-hidden">
                    <div className="px-4 py-3 border-b border-[#E2D4B7] bg-[#FAF3E1] flex items-center justify-between">
                      <span className="text-xs font-black text-[#2C2218]">อันดับ EXP อารีน่าโรงเรียน</span>
                      <span className="text-[11px] font-mono font-bold text-sky-700">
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
                              <span className="w-6 font-mono text-xs font-bold text-[#6E5C46]">
                                #{idx + 1}
                              </span>
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-[#2C2218] truncate">
                                  {p.name} {p.userId === currentUser?.id ? '(คุณ)' : ''}
                                </p>
                                <p className="text-[10px] text-[#6E5C46] truncate">
                                  {p.equippedTitle || p.rankTitle}
                                </p>
                              </div>
                            </div>
                            <span className="text-xs font-mono font-bold text-sky-700 tabular-nums shrink-0">
                              {p.exp.toLocaleString()} XP
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  <div className="rounded-2xl bg-white border-2 border-[#E2D4B7] overflow-hidden">
                    <div className="px-4 py-3 border-b border-[#E2D4B7] bg-[#FAF3E1] flex items-center justify-between">
                      <span className="text-xs font-black text-[#2C2218]">อันดับเศรษฐี & มูลค่าสุทธิเมือง</span>
                      <span className="text-[11px] font-mono font-bold text-amber-700">
                        {cityLeaderboard.length} คน
                      </span>
                    </div>
                    <div className="divide-y divide-[#EFE6D2]">
                      {cityLeaderboard.slice(0, 12).map((entry, idx) => (
                        <div key={entry.id} className="px-4 py-2.5 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="w-6 font-mono text-xs font-bold text-[#6E5C46]">
                              #{idx + 1}
                            </span>
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-[#2C2218] truncate">
                                {entry.nameTh} {entry.isCurrentUser ? '(คุณ)' : ''}
                              </p>
                              <p className="text-[10px] text-[#6E5C46] truncate">
                                {entry.careerNameTh}
                              </p>
                            </div>
                          </div>
                          <span className="text-xs font-mono font-bold text-amber-700 tabular-nums shrink-0">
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
                      <div className="p-4 rounded-2xl bg-[#FAF3E1] border-2 border-[#E2D4B7] flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <h4 className="text-sm font-black text-[#2C2218]">
                            ร้านค้าสิทธิพิเศษ & แต่งโปรไฟล์
                          </h4>
                          <p className="text-xs text-[#6E5C46]">
                            ใช้ Gems แลกสิทธิพิเศษจริงในโรงเรียน หรือกรอบโปรไฟล์ & ฉายา
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="px-3 py-1.5 rounded-xl bg-white border border-[#D9C8A6] text-cyan-700 font-mono font-bold text-sm tabular-nums">
                            {effectiveGems} Gems
                          </span>
                          {canManageBank && onCreateCustomReward && (
                            <button
                              type="button"
                              onClick={() => setShowCreateRewardForm((v) => !v)}
                              className="h-9 px-3 rounded-xl bg-sky-500 hover:bg-sky-400 border border-sky-600 border-b-2 border-b-sky-700 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                            >
                              <Plus className="w-4 h-4" />
                              <span>เพิ่มรางวัล</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {shopNotice && (
                        <div className="px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-bold flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                          <span>{shopNotice}</span>
                        </div>
                      )}

                      {showCreateRewardForm && canManageBank && (
                        <form
                          onSubmit={handleCreatePerk}
                          className="p-4 rounded-2xl bg-white border-2 border-sky-300 space-y-2.5"
                        >
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <input
                              type="text"
                              required
                              placeholder="ชื่อรางวัล เช่น คูปองน้ำฟรี"
                              value={newRewardTitle}
                              onChange={(e) => setNewRewardTitle(e.target.value)}
                              className="sm:col-span-2 h-9 px-3 rounded-xl bg-white border-2 border-[#DFD2B7] text-xs text-[#2C2218]"
                            />
                            <div className="grid grid-cols-2 gap-2">
                              <input
                                type="number"
                                min={10}
                                value={newRewardCost}
                                onChange={(e) => setNewRewardCost(Number(e.target.value))}
                                className="h-9 px-3 rounded-xl bg-white border-2 border-[#DFD2B7] text-xs text-[#2C2218] font-mono"
                              />
                              <input
                                type="number"
                                min={1}
                                value={newRewardStock}
                                onChange={(e) => setNewRewardStock(Number(e.target.value))}
                                className="h-9 px-3 rounded-xl bg-white border-2 border-[#DFD2B7] text-xs text-[#2C2218] font-mono"
                              />
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <input
                              type="text"
                              placeholder="รายละเอียดสิทธิ์..."
                              value={newRewardDesc}
                              onChange={(e) => setNewRewardDesc(e.target.value)}
                              className="flex-1 h-9 px-3 rounded-xl bg-white border-2 border-[#DFD2B7] text-xs text-[#2C2218]"
                            />
                            <button
                              type="submit"
                              className="h-9 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 border border-emerald-600 border-b-2 border-b-emerald-700 text-white text-xs font-bold cursor-pointer"
                            >
                              บันทึก
                            </button>
                          </div>
                        </form>
                      )}

                      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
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
                            className={`h-8 px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer ${
                              shopSection === id
                                ? 'bg-sky-500 text-white border border-sky-600 border-b-2 border-b-sky-700'
                                : 'bg-[#FAF3E1] border border-[#E2D4B7] text-[#5B4935]'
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
                                className="p-4 rounded-2xl bg-white border-2 border-[#E7DCC4] flex flex-col justify-between gap-3"
                              >
                                <div className="space-y-1.5">
                                  <div className="flex items-center justify-between text-xs font-mono font-bold text-cyan-700">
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
                                  className={`h-9 rounded-xl text-xs font-bold cursor-pointer ${
                                    canAfford
                                      ? 'bg-sky-500 hover:bg-sky-400 border border-sky-600 border-b-2 border-b-sky-700 text-white'
                                      : 'bg-[#EFE6D2] border border-[#DECFA9] text-[#9A8972] cursor-not-allowed'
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
                                className="p-4 rounded-2xl bg-white border-2 border-[#E7DCC4] flex flex-col justify-between gap-3"
                              >
                                <div className="space-y-1.5">
                                  <div className="flex items-center justify-between text-xs font-mono font-bold text-cyan-700">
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
                                  className={`h-9 rounded-xl text-xs font-bold cursor-pointer ${
                                    isEquipped
                                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-300'
                                      : isOwned
                                        ? 'bg-amber-400 hover:bg-amber-300 border border-amber-500 border-b-2 border-b-amber-600 text-[#3B2608]'
                                        : canAfford
                                          ? 'bg-sky-500 hover:bg-sky-400 border border-sky-600 border-b-2 border-b-sky-700 text-white'
                                          : 'bg-[#EFE6D2] border border-[#DECFA9] text-[#9A8972] cursor-not-allowed'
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
                        <div className="rounded-2xl bg-white border-2 border-[#E2D4B7] divide-y divide-[#EFE6D2]">
                          {myRedemptions.length === 0 ? (
                            <p className="p-6 text-center text-xs text-[#6E5C46]">
                              ยังไม่มีประวัติการแลกสิทธิพิเศษ
                            </p>
                          ) : (
                            myRedemptions.map((req) => (
                              <div key={req.id} className="p-3.5 flex items-center justify-between gap-2">
                                <div>
                                  <p className="text-xs font-bold text-[#2C2218]">{req.itemTitleTh}</p>
                                  <p className="text-[11px] text-[#6E5C46]">
                                    {req.costGems} Gems · {new Date(req.requestedAt).toLocaleDateString('th-TH')}
                                  </p>
                                </div>
                                <span
                                  className={`text-xs font-bold ${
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
                        <div className="rounded-2xl bg-white border-2 border-[#E2D4B7] divide-y divide-[#EFE6D2]">
                          {rewardRedemptions.length === 0 ? (
                            <p className="p-6 text-center text-xs text-[#6E5C46]">
                              ไม่มีคำขอรออนุมัติ
                            </p>
                          ) : (
                            rewardRedemptions.map((req) => (
                              <div key={req.id} className="p-3.5 flex flex-wrap items-center justify-between gap-2">
                                <div>
                                  <p className="text-xs font-bold text-[#2C2218]">{req.studentName}</p>
                                  <p className="text-[11px] text-sky-700">
                                    ขอแลก {req.itemTitleTh} ({req.costGems} Gems)
                                  </p>
                                </div>
                                {req.status === 'pending' && onReviewRedemption ? (
                                  <div className="flex items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() => onReviewRedemption(req.id, 'approved')}
                                      className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 border border-emerald-600 border-b-2 border-b-emerald-700 text-white text-xs font-bold cursor-pointer"
                                    >
                                      อนุมัติ
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => onReviewRedemption(req.id, 'rejected')}
                                      className="px-3 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-400 border border-rose-600 border-b-2 border-b-rose-700 text-white text-xs font-bold cursor-pointer"
                                    >
                                      ปฏิเสธ
                                    </button>
                                  </div>
                                ) : (
                                  <span className="text-xs font-bold text-[#5B4935]">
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
          handleSelectLandmark(targetLm, false);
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
          setStarterGuideHidden(false);
          try {
            window.localStorage.removeItem('dreamtown_starter_guide_hidden_v1');
          } catch {
            // Ignore storage quota errors
          }
        }}
      />
    </div>
  );
};
