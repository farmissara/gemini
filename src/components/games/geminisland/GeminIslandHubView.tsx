import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ArrowUpCircle,
  Award,
  Backpack,
  Blocks,
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Clock,
  CloudRain,
  Coins,
  Compass,
  Eye,
  EyeOff,
  Flame,
  Gamepad2,
  Gift,
  Hammer,
  HeartPulse,
  Home,
  MapPin,
  Moon,
  Navigation,
  Palette,
  PartyPopper,
  Plus,
  Radio,
  Receipt,
  RotateCw,
  Route,
  ShieldAlert,
  ShoppingBag,
  Sparkles,
  Sun,
  Sunset,
  Trash2,
  Trophy,
  Undo2,
  Users,
  Video,
  Volume2,
  VolumeX,
  Wind,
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
import { deriveCheckedInStudentProfiles } from '../../../lib/voxelLifeSim';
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
  CITY_WEATHER_META,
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
  ISLAND_ZONES,
  type IslandLandmarkId,
  type IslandZoneId,
  LANDMARK_MAP,
} from './islandProceduralAssets';
import { buildLandmarkInspectorSpec } from './islandLandmarkSpecs';
import { LandmarkInspectorCard } from './LandmarkInspectorCard';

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
  paused?: boolean;
  hasExternalHud?: boolean;
  initialDistrict?: CityDistrictId;
  externalFarmState?: SchoolFarmState;
  externalCityState?: LifeCityState;
  externalPlayerGems?: number;
  externalApplyCityResult?: (result: CityActionResult) => void;
}

type DrawerMode = 'none' | 'district' | 'arcade' | 'profile' | 'school_land';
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
  const [expandedZone, setExpandedZone] = useState<IslandZoneId | null>(null);
  const [warpTarget, setWarpTarget] = useState<WarpTargetCommand | null>(null);
  const [profileSubTab, setProfileSubTab] = useState<ProfileSubTab>('overview');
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

  // Town-to-City 3D Builder & Real-Life Survival HUD State
  const [builderMode, setBuilderMode] = useState<TownInteractionMode>('explore');
  const [blueprintCategory, setBlueprintCategory] = useState<'all' | 'building' | 'prop'>('all');
  const [selectedBlueprintId, setSelectedBlueprintId] = useState<TownBuildingBlueprintId>('cozy_cottage');
  const [placementRotationY, setPlacementRotationY] = useState<number>(0);
  const [selectedPlacedItemId, setSelectedPlacedItemId] = useState<string | null>(null);
  const [cameraPreset, setCameraPreset] = useState<'diorama' | 'follow'>('diorama');
  const [survivalModalOpen, setSurvivalModalOpen] = useState<boolean>(false);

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
  const playerLevel = Math.floor(currentPlayerStats.exp / 500) + 1;
  const levelProgressPct = Math.round(((currentPlayerStats.exp % 500) / 500) * 100);

  const activeCareer = CAREER_DEF_MAP[cityState.careerId];
  const careerRankTitle = getCareerRankTitle(cityState.careerId, cityState.careerLevel);
  const currentTimeMeta = CITY_TIME_OF_DAY_META[cityState.timeOfDay || 'morning'];
  const currentWeatherMeta = CITY_WEATHER_META[cityState.weather || 'clear'];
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
  const checkedInCount = useMemo(
    () => deriveCheckedInStudentProfiles(students, attendance, { maxAgents: 14 }).length,
    [students, attendance]
  );
  const billBreakdown = useMemo(() => getDailyBillBreakdown(cityState), [cityState]);
  const burnoutStatus = useMemo(() => getBurnoutStatus(cityState), [cityState]);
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

  // 1-Click Warp & Floating Spatial Landmark Inspector Handler
  const handleSelectLandmark = useCallback((id: IslandLandmarkId, openImmediately = true) => {
    triggerHaptic('light');
    const lm = LANDMARK_MAP[id];
    setSelectedLandmarkId(id);
    setExpandedZone(null);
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
      if (opts?.gardenSubTab) setGardenSubTab(opts.gardenSubTab);
      if (opts?.communityTab) setCommunityTabOverride(opts.communityTab);
      setActiveDistrict(id);
      setDrawerMode('district');
    },
    []
  );

  const handleWarpZoneOnly = (zoneId: IslandZoneId) => {
    triggerHaptic('light');
    if (zoneId === 'arcade') {
      const lm = LANDMARK_MAP.arcade;
      setSelectedLandmarkId('arcade');
      setExpandedZone(null);
      setDrawerMode('none');
      setInspectedLandmarkId('arcade');
      setWarpTarget({
        x: lm.enterX,
        z: lm.enterZ,
        focusX: lm.x,
        focusZ: lm.z,
        nonce: Date.now(),
      });
      return;
    }
    setInspectedLandmarkId(null);
    const zone = ISLAND_ZONES.find((z) => z.id === zoneId);
    if (zone) {
      setWarpTarget({
        x: zone.overviewX,
        z: zone.overviewZ,
        cameraOffsetX: 16,
        cameraOffsetY: 22,
        cameraOffsetZ: 24,
        nonce: Date.now(),
      });
    }
    setExpandedZone((prev) => (prev === zoneId ? null : zoneId));
  };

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
    <div className="relative w-full h-full min-h-0 overflow-hidden bg-[#081326] text-slate-100 select-none font-sans">
      {/* FULL-SCREEN INTERACTIVE 3D LIFETOWN COZY VOXEL WORLD */}
      <div className="absolute inset-0 z-0">
        <GeminIsland3DCanvas
          cityState={cityState}
          playerName={currentPlayerStats.name}
          selectedLandmarkId={selectedLandmarkId}
          nearbyLandmarkId={nearbyLandmarkId}
          warpTarget={warpTarget}
          inputDirRef={inputDirRef}
          paused={paused || drawerMode === 'school_land'}
          townLayout={cityState.townLayout}
          interactionMode={builderMode}
          activeBlueprintId={selectedBlueprintId}
          placementRotationY={placementRotationY}
          cameraPreset={cameraPreset}
          students={students}
          attendance={attendance}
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

      {/* CLEAN SINGLE-ROW TOP HUD (Zero backdrop-blur over WebGL, unobstructed 3D viewport) */}
      <div className="pointer-events-none absolute top-0 left-0 right-0 z-20 p-2.5 sm:p-3 flex items-center justify-between gap-2">
        {/* Top-Left: Exit + Profile Crest + LifeTown 3D & Survival Status Strip */}
        <div className="pointer-events-auto flex items-center gap-1.5 min-w-0">
          {!hasExternalHud && onExit && (
            <button
              type="button"
              onClick={onExit}
              className="h-9 px-2.5 rounded-xl bg-[#0B1222]/92 hover:bg-slate-800 border border-white/12 text-slate-200 hover:text-white text-xs font-semibold flex items-center gap-1 shadow-lg cursor-pointer shrink-0 whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">ออก</span>
            </button>
          )}

          {!hasExternalHud && !zenHud && (
            <button
              type="button"
              onClick={() => {
                setProfileSubTab('overview');
                setDrawerMode((m) => (m === 'profile' ? 'none' : 'profile'));
              }}
              className="h-9 sm:h-10 pl-1 pr-3 rounded-xl bg-[#0B1222]/92 hover:bg-slate-900 border border-white/12 hover:border-indigo-400/60 flex items-center gap-2 shadow-lg cursor-pointer transition min-w-0 max-w-[190px] sm:max-w-[235px]"
            >
              {currentPlayerStats.avatarUrl ? (
                <img
                  src={currentPlayerStats.avatarUrl}
                  alt={currentPlayerStats.name}
                  className={`w-7 h-7 sm:w-8 sm:h-8 rounded-lg object-cover shrink-0 ${currentFrame.ringClass}`}
                />
              ) : (
                <div
                  className={`w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-cyan-500 text-white font-bold text-[11px] flex items-center justify-center shrink-0 ${currentFrame.ringClass}`}
                >
                  Lv.{playerLevel}
                </div>
              )}
              <div className="min-w-0 text-left">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold text-white truncate">
                    {currentPlayerStats.name}
                  </span>
                  <span className="text-[10px] font-mono font-bold text-cyan-300 shrink-0 tabular-nums">
                    Lv.{playerLevel}
                  </span>
                </div>
                <p className="hidden sm:block text-[10px] text-slate-400 truncate leading-tight">
                  {activeCareer.nameTh} · {prestigeRank.titleTh}
                </p>
              </div>
              {totalReadyQuests > 0 && (
                <span className="px-1.5 py-0.5 rounded bg-amber-500 text-slate-950 font-mono font-bold text-[10px] tabular-nums shrink-0">
                  {totalReadyQuests}
                </span>
              )}
            </button>
          )}

          {!zenHud && (
            <button
              type="button"
              onClick={() => setSurvivalModalOpen(true)}
              title="เมืองจำลองชีวิต LifeTown 3D — แตะดูงบประมาณรายวัน, บิลค่าครองชีพ และความเสี่ยง Burnout"
              className={`h-9 sm:h-10 px-2.5 rounded-xl border flex items-center gap-2 shadow-lg cursor-pointer transition whitespace-nowrap ${
                burnoutStatus.level === 'burnout' || (cityState.unpaidBillDays || 0) > 0
                  ? 'bg-rose-950/95 border-rose-400/55 text-rose-100'
                  : burnoutStatus.level === 'warning' || farmState.coins < billBreakdown.totalBill
                    ? 'bg-amber-950/95 border-amber-400/45 text-amber-100'
                    : 'bg-[#0B1222]/92 hover:bg-slate-900 border-white/12 text-slate-100'
              }`}
            >
              <div className="text-left leading-tight">
                <div className="flex items-center gap-1.5 text-[11px] font-bold">
                  <Building2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span className="hidden md:inline">LifeTown:</span>
                  <span className="text-emerald-300 truncate max-w-[115px]">{townMetrics.tierTitleTh}</span>
                  <span className="hidden sm:inline font-mono text-[10px] text-slate-300 tabular-nums">
                    ({townMetrics.population} คน)
                  </span>
                  {checkedInCount > 0 && (
                    <span className="hidden xl:inline font-mono text-[10px] text-cyan-300 tabular-nums">
                      · เช็คอิน {checkedInCount} คน
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2 text-[10px] font-mono tabular-nums text-slate-300">
                  <span className={farmState.coins < billBreakdown.totalBill ? 'text-rose-300 font-bold' : 'text-amber-300'}>
                    บิล -{billBreakdown.totalBill}/วัน
                  </span>
                  <span className={burnoutStatus.score >= 56 ? 'text-rose-300 font-bold' : 'text-cyan-300'}>
                    Burnout {burnoutStatus.score}%
                  </span>
                  <span className="hidden lg:inline text-emerald-300">
                    Credit {cityState.creditScore}
                  </span>
                </div>
              </div>
              <Receipt className="w-3.5 h-3.5 text-slate-300 shrink-0" />
            </button>
          )}
        </div>

        {/* Top-Right: LifeTown World Time, Energy & Ambience Bar */}
        <div className="pointer-events-auto flex items-center gap-1 rounded-xl bg-[#0B1222]/92 border border-white/12 px-1.5 py-1 shadow-lg">
          {!zenHud && (
            <>
              {/* Currencies (only when no outer Centralized HUD) & Town Energy/Health */}
              <div className="flex items-center gap-2 px-1.5 text-[11px] sm:text-xs font-mono font-bold tabular-nums">
                {!hasExternalHud && (
                  <>
                    <span className="flex items-center gap-1 text-amber-300" title="เหรียญเมือง & สวน">
                      <Coins className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      {farmState.coins.toLocaleString()}
                    </span>
                    <span className="flex items-center gap-1 text-cyan-300" title="Gems">
                      <Sparkles className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                      {effectiveGems}
                    </span>
                  </>
                )}
                <span className="flex items-center gap-1 text-sky-300" title="พลังงาน">
                  <Zap className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                  {cityState.energy}/{maxEnergy}
                </span>
                {(cityState.health < 65 || cityState.illness !== 'none') && (
                  <span
                    className="hidden sm:flex items-center gap-1 text-rose-300"
                    title="สุขภาพต่ำ — แวะโรงพยาบาล"
                  >
                    <HeartPulse className="w-3.5 h-3.5 shrink-0" />
                    {cityState.health}%
                  </span>
                )}
              </div>

              <span className="w-px h-4 bg-white/12 shrink-0" />

              {/* Day / Time & Next Day */}
              <button
                type="button"
                onClick={handleCycleTime}
                title={`${currentTimeMeta.nameTh} · ${currentWeatherMeta.nameTh} (แตะสลับเวลา)`}
                className="h-7 px-2 rounded-lg hover:bg-white/10 text-slate-200 text-[11px] font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                {cityState.timeOfDay === 'night' ? (
                  <Moon className="w-3.5 h-3.5 text-indigo-300" />
                ) : cityState.timeOfDay === 'evening' ? (
                  <Sunset className="w-3.5 h-3.5 text-orange-300" />
                ) : cityState.weather === 'rain' ? (
                  <CloudRain className="w-3.5 h-3.5 text-sky-300" />
                ) : (
                  <Sun className="w-3.5 h-3.5 text-amber-300" />
                )}
                <span className="hidden lg:inline">วัน {cityState.day}</span>
                <span className="text-slate-300">{currentTimeMeta.nameTh}</span>
              </button>

              <button
                type="button"
                onClick={handleNewDay}
                title="พักผ่อนและขึ้นวันใหม่ (ชำระบิลรายวัน + สุ่มเหตุการณ์ชีวิต)"
                className="h-7 px-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[11px] flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <Wind className="w-3 h-3" />
                <span>+1 วัน</span>
              </button>

              <span className="w-px h-4 bg-white/12 shrink-0" />

              <button
                type="button"
                onClick={() => setAmbienceOn((v) => !v)}
                title={ambienceOn ? 'ปิดเสียงเมือง' : 'เปิดเสียงเมือง'}
                className="h-7 w-7 rounded-lg hover:bg-white/10 text-slate-300 flex items-center justify-center cursor-pointer shrink-0"
              >
                {ambienceOn ? (
                  <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <VolumeX className="w-3.5 h-3.5 text-slate-400" />
                )}
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => setZenHud((v) => !v)}
            title={zenHud ? 'แสดง HUD' : 'ซ่อน HUD ชมเมือง'}
            className="h-7 w-7 rounded-lg hover:bg-white/10 text-slate-300 flex items-center justify-center cursor-pointer shrink-0"
          >
            {zenHud ? <Eye className="w-3.5 h-3.5 text-cyan-300" /> : <EyeOff className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* COMPACT EVENT / ILLNESS ALERT (Only when sick or active festival) */}
      {!zenHud && drawerMode === 'none' && (activeFestival || cityState.illness !== 'none') && (
        <div className="pointer-events-none absolute top-14 left-1/2 -translate-x-1/2 z-20 flex flex-wrap items-center justify-center gap-1.5 px-3 max-w-full">
          {cityState.illness !== 'none' && (
            <button
              type="button"
              onClick={() => handleSelectLandmark('hospital', true)}
              className="pointer-events-auto px-2.5 py-1 rounded-lg bg-rose-950/95 border border-rose-400/50 text-rose-200 text-[11px] font-bold flex items-center gap-1.5 shadow-lg cursor-pointer whitespace-nowrap"
            >
              <HeartPulse className="w-3.5 h-3.5 text-rose-400" />
              <span>ป่วย: {illnessInfo.nameTh} · ไปโรงพยาบาล</span>
            </button>
          )}
          {activeFestival && cityState.festivalParticipatedDay !== cityState.day && (
            <button
              type="button"
              onClick={() => handleApplyCityResult(participateCityFestival(cityState, farmState.coins))}
              className="pointer-events-auto px-2.5 py-1 rounded-lg bg-indigo-950/95 border border-amber-400/50 text-amber-200 text-[11px] font-bold flex items-center gap-1.5 shadow-lg cursor-pointer whitespace-nowrap"
            >
              <PartyPopper className="w-3.5 h-3.5 text-amber-300" />
              <span>{activeFestival.titleTh} · ร่วมงาน</span>
            </button>
          )}
        </div>
      )}

      {/* ACTIVE CITY RANDOM EVENT DIALOG */}
      {cityState.activeEvent && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 flex items-center justify-center p-4">
          <div className="max-w-lg w-full rounded-2xl bg-[#0F172A] border border-amber-400/40 p-5 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[11px] font-mono font-bold text-amber-300 uppercase">
                  {cityState.activeEvent.categoryTh} · วันที่ {cityState.day}
                </p>
                <h3 className="text-base sm:text-lg font-bold text-white mt-0.5">
                  {cityState.activeEvent.titleTh}
                </h3>
              </div>
            </div>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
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
                  className="w-full p-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/15 hover:border-amber-400/60 text-left transition cursor-pointer"
                >
                  <p className="text-xs sm:text-sm font-bold text-white">{opt.labelTh}</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">{opt.hintTh}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* OPTIONAL TOUCH D-PAD (Only visible when toggled on) + NEARBY LANDMARK PROMPT */}
      {!zenHud && drawerMode === 'none' && (showTouchPad || nearbyMeta) && (
        <div className="pointer-events-none absolute bottom-16 left-3 right-3 z-20 flex items-end justify-between gap-3">
          <div>
            {showTouchPad && (
              <div className="pointer-events-auto p-2 rounded-2xl bg-[#0B1222]/95 border border-white/15 grid grid-cols-3 gap-1 w-28 shadow-xl">
                <div />
                <button
                  type="button"
                  {...bindTouchDir(0, -1)}
                  className="h-8 rounded-lg bg-slate-800 active:bg-indigo-600 text-white text-xs font-bold flex items-center justify-center"
                >
                  ▲
                </button>
                <div />
                <button
                  type="button"
                  {...bindTouchDir(-1, 0)}
                  className="h-8 rounded-lg bg-slate-800 active:bg-indigo-600 text-white text-xs font-bold flex items-center justify-center"
                >
                  ◀
                </button>
                <div className="h-8 rounded-lg bg-slate-900 border border-white/10 flex items-center justify-center text-[9px] text-slate-400">
                  เดิน
                </div>
                <button
                  type="button"
                  {...bindTouchDir(1, 0)}
                  className="h-8 rounded-lg bg-slate-800 active:bg-indigo-600 text-white text-xs font-bold flex items-center justify-center"
                >
                  ▶
                </button>
                <div />
                <button
                  type="button"
                  {...bindTouchDir(0, 1)}
                  className="h-8 rounded-lg bg-slate-800 active:bg-indigo-600 text-white text-xs font-bold flex items-center justify-center"
                >
                  ▼
                </button>
                <div />
              </div>
            )}
          </div>

          {nearbyMeta && inspectedLandmarkId !== nearbyMeta.id && (
            <button
              type="button"
              onClick={() => handleSelectLandmark(nearbyMeta.id, true)}
              className="pointer-events-auto px-3.5 py-2 rounded-xl bg-[#0B1222]/94 hover:bg-slate-800 border border-white/20 text-white shadow-2xl flex items-center gap-2 cursor-pointer transition-transform active:scale-95"
            >
              <MapPin className="w-4 h-4 text-amber-300 shrink-0" />
              <span className="text-xs font-bold whitespace-nowrap">ดูข้อมูล {nearbyMeta.shortNameTh}</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
            </button>
          )}
        </div>
      )}

      {/* FLOATING PLACED BUILDING INSPECTOR CARD (Town-to-City Custom Building Upgrade & Removal) */}
      {!zenHud && drawerMode === 'none' && selectedPlacedItem && selectedPlacedBlueprint && (
        <div className="pointer-events-auto absolute bottom-20 right-3 z-30 w-80 max-w-[calc(100vw-1.5rem)] rounded-2xl bg-[#0B1222]/96 border border-emerald-400/40 p-4 shadow-2xl space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[10px] font-mono font-bold text-emerald-300 uppercase">
                สิ่งปลูกสร้างในเมือง · Lv.{selectedPlacedItem.level}/3
              </p>
              <h4 className="text-sm font-bold text-white">{selectedPlacedBlueprint.nameTh}</h4>
            </div>
            <button
              type="button"
              onClick={() => setSelectedPlacedItemId(null)}
              className="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">{selectedPlacedBlueprint.descTh}</p>
          <div className="grid grid-cols-2 gap-2 text-[11px] font-mono tabular-nums">
            <div className="p-2 rounded-lg bg-slate-900 border border-white/10">
              <p className="text-slate-400">ประชากรที่เพิ่ม</p>
              <p className="font-bold text-cyan-300">
                +{Math.round(selectedPlacedBlueprint.populationGain * (1 + (selectedPlacedItem.level - 1) * 0.55))} คน
              </p>
            </div>
            <div className="p-2 rounded-lg bg-slate-900 border border-white/10">
              <p className="text-slate-400">ภาษีชุมชน/วัน</p>
              <p className="font-bold text-amber-300">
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
                className="flex-1 h-9 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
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
              <div className="flex-1 h-9 px-3 rounded-xl bg-slate-800 border border-emerald-500/30 text-emerald-300 text-xs font-bold flex items-center justify-center whitespace-nowrap">
                อัปเกรดสูงสุด (Lv.3)
              </div>
            )}
            <button
              type="button"
              onClick={() => handleApplyCityResult(rotateTownBuilding(cityState, selectedPlacedItem.id))}
              title="หมุนทิศทาง 90 องศา"
              className="h-9 px-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/15 text-cyan-300 text-xs font-bold flex items-center gap-1 cursor-pointer shrink-0"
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
              className="h-9 px-2.5 rounded-xl bg-rose-950/90 hover:bg-rose-900 border border-rose-500/40 text-rose-200 text-xs font-bold flex items-center gap-1 cursor-pointer shrink-0"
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
        <div className="fixed inset-0 z-50 bg-slate-950/80 flex items-center justify-center p-4">
          <div className="max-w-xl w-full max-h-[90vh] overflow-y-auto rounded-2xl bg-[#0F172A] border border-white/15 p-5 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-2 border-b border-white/10 pb-3">
              <div>
                <p className="text-[11px] font-mono font-bold text-emerald-300 uppercase">
                  LifeTown 3D · เมืองจำลองชีวิตจริง
                </p>
                <h3 className="text-base sm:text-lg font-bold text-white">
                  งบประมาณรายวัน, อุปสรรคชีวิต & ป้องกัน Burnout
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSurvivalModalOpen(false)}
                className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Section 1: Town Progress & Living Bills */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3.5 rounded-xl bg-slate-900 border border-white/10 space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-emerald-300">
                  <span>ระดับเมือง Town-to-City</span>
                  <span className="font-mono tabular-nums">{townMetrics.population} / {townMetrics.nextPopulationTarget} คน</span>
                </div>
                <p className="text-sm font-bold text-white">{townMetrics.tierTitleTh}</p>
                <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-cyan-400 transition-all"
                    style={{
                      width: `${Math.min(100, Math.max(8, Math.round((townMetrics.population / Math.max(1, townMetrics.nextPopulationTarget)) * 100)))}%`,
                    }}
                  />
                </div>
                <div className="text-[11px] text-slate-300 flex items-center justify-between font-mono tabular-nums">
                  <span>ถนน {townMetrics.roadCount} · อาคาร {townMetrics.placedCount} · งาม {townMetrics.beautyScore}</span>
                  <span className="text-amber-300">ภาษี +{townMetrics.dailyCivicIncome}/วัน</span>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-900 border border-white/10 space-y-1.5 text-xs">
                <div className="flex items-center justify-between font-bold text-amber-300">
                  <span>บิลค่าครองชีพเมื่อ +1 วัน</span>
                  <span className="font-mono tabular-nums">-{billBreakdown.totalBill} เหรียญ</span>
                </div>
                <div className="text-[11px] text-slate-300 space-y-0.5 font-mono tabular-nums">
                  <div className="flex justify-between">
                    <span>ค่าเช่าบ้าน/สาธารณูปโภค:</span>
                    <span>-{billBreakdown.homeRentBill}</span>
                  </div>
                  {billBreakdown.commuteVehicleSave > 0 && (
                    <div className="flex justify-between text-emerald-300">
                      <span>ประหยัดค่าน้ำมัน (EV):</span>
                      <span>+{billBreakdown.commuteVehicleSave}</span>
                    </div>
                  )}
                  {billBreakdown.roommateDiscount > 0 && (
                    <div className="flex justify-between text-cyan-300">
                      <span>แชร์ค่าบ้านกับรูมเมท:</span>
                      <span>+{billBreakdown.roommateDiscount}</span>
                    </div>
                  )}
                </div>
                {(cityState.unpaidBillDays || 0) > 0 && (
                  <p className="text-[11px] text-rose-300 font-bold flex items-center gap-1 pt-1">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    ค้างบิลติดต่อกัน {cityState.unpaidBillDays} วัน (เครดิตถูกหักและเครียดเพิ่ม)
                  </p>
                )}
              </div>
            </div>

            {/* Section 2: Burnout Gauge & Recovery */}
            <div className="p-4 rounded-xl bg-slate-900 border border-white/10 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-white flex items-center gap-1.5">
                    <ShieldAlert className={`w-4 h-4 ${burnoutStatus.score >= 56 ? 'text-rose-400' : 'text-cyan-400'}`} />
                    สถานะสมดุลชีวิต: {burnoutStatus.labelTh}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">{burnoutStatus.hintTh}</p>
                </div>
                <span className="text-sm font-mono font-bold text-white tabular-nums shrink-0">
                  {burnoutStatus.score}/100
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    burnoutStatus.level === 'burnout'
                      ? 'bg-rose-500'
                      : burnoutStatus.level === 'warning'
                        ? 'bg-amber-500'
                        : burnoutStatus.level === 'tired'
                          ? 'bg-sky-400'
                          : 'bg-emerald-500'
                  }`}
                  style={{ width: `${Math.max(4, burnoutStatus.score)}%` }}
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleApplyCityResult(performTempleAction(cityState, 'meditate_free', farmState.coins))}
                  className="h-8 px-3 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-200 text-xs font-bold cursor-pointer"
                >
                  นั่งสมาธิที่วัด (ฟรี · ลดเครียด)
                </button>
                <button
                  type="button"
                  onClick={() => handleApplyCityResult(visitHospitalAction(cityState, 'check_in_wellness', farmState.coins))}
                  className="h-8 px-3 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-200 text-xs font-bold cursor-pointer"
                >
                  ตรวจสุขภาพฟรี (+8 HP)
                </button>
                <button
                  type="button"
                  onClick={() => handleApplyCityResult(visitHospitalAction(cityState, 'rest_ward', farmState.coins))}
                  className="h-8 px-3 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/40 text-rose-200 text-xs font-bold cursor-pointer tabular-nums"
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
            <div className="p-4 rounded-xl bg-slate-900 border border-white/10 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-white">
                  สินเชื่อคงค้าง {cityState.loans.length} สัญญา · Credit Score {cityState.creditScore}/850
                </p>
                <p className="text-[11px] text-slate-400">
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
                    className="h-8 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-45 text-white text-xs font-bold cursor-pointer"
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
                  className="h-8 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 border border-white/15 text-slate-200 text-xs font-bold cursor-pointer"
                >
                  ไปธนาคาร
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* BOTTOM TOWN-TO-CITY BUILDER & 1-CLICK QUICK WARP DOCK */}
      {!zenHud && (
        <div className="pointer-events-none absolute bottom-2.5 left-0 right-0 z-30 px-2.5 flex flex-col items-center gap-1.5">
          {/* Town Builder Contextual Bar (Road Brush / Place Blueprints / Upgrade Hint) */}
          {builderMode === 'paint_road' && (
            <div className="pointer-events-auto max-w-2xl px-3 py-1.5 rounded-xl bg-[#0B1222]/96 border border-cyan-400/40 shadow-2xl flex flex-wrap items-center gap-2 text-xs">
              <span className="font-bold text-cyan-300 flex items-center gap-1.5">
                <Route className="w-3.5 h-3.5" />
                โหมดลากถนน Cozy:
              </span>
              <span className="text-slate-300">ลากนิ้วหรือเมาส์บนพื้นหญ้าเพื่อปูถนน (-15 เหรียญ/เส้น)</span>
              <button
                type="button"
                onClick={() => handleApplyCityResult(removeLastTownRoad(cityState))}
                disabled={!(cityState.townLayout?.roadStrokes?.length)}
                className="h-7 px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-45 text-amber-300 font-bold flex items-center gap-1 cursor-pointer"
              >
                <Undo2 className="w-3 h-3" />
                <span>เลิกทำถนนล่าสุด (+10)</span>
              </button>
            </div>
          )}

          {builderMode === 'place_prop' && (
            <div className="pointer-events-auto max-w-4xl w-full sm:w-auto px-2.5 py-2 rounded-xl bg-[#0B1222]/96 border border-emerald-400/40 shadow-2xl space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <div className="flex items-center gap-1">
                  {(
                    [
                      { id: 'all', label: 'ทั้งหมด' },
                      { id: 'building', label: 'อาคาร (+ประชากร/ภาษี)' },
                      { id: 'prop', label: 'ตกแต่งเมือง (+ความงาม)' },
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
                      className={`h-6 px-2 rounded-md font-bold cursor-pointer transition whitespace-nowrap ${
                        blueprintCategory === cat.id
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
                <span className="font-mono text-emerald-300 tabular-nums">
                  {townMetrics.tierTitleTh} · {townMetrics.population}/{townMetrics.nextPopulationTarget} คน
                </span>
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                <button
                  type="button"
                  onClick={() => setPlacementRotationY((r) => (r + Math.PI / 2) % (Math.PI * 2))}
                  title="หมุนทิศทางอาคาร 90 องศา"
                  className="h-8 px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 text-xs font-bold flex items-center gap-1 shrink-0 cursor-pointer tabular-nums"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  <span>หมุน {Math.round((placementRotationY * 180) / Math.PI) % 360}°</span>
                </button>
                <span className="w-px h-4 bg-white/15 shrink-0" />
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
                      className={`px-2.5 py-1 rounded-lg text-left shrink-0 transition cursor-pointer border ${
                        active
                          ? 'bg-emerald-600 border-emerald-300 text-white'
                          : 'bg-slate-900 border-white/10 hover:bg-slate-800 text-slate-200'
                      }`}
                    >
                      <p className="text-[11px] font-bold whitespace-nowrap">{bp.nameTh}</p>
                      <p className={`text-[10px] font-mono tabular-nums ${canAfford ? 'text-amber-300' : 'text-rose-300'}`}>
                        {bp.costCoins} เหรียญ · +{bp.populationGain} คน
                        {bp.dailyTaxIncome > 0 ? ` · +${bp.dailyTaxIncome}/วัน` : ''}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {builderMode === 'upgrade_prop' && !selectedPlacedItem && (
            <div className="pointer-events-auto px-3 py-1.5 rounded-xl bg-[#0B1222]/96 border border-amber-400/40 shadow-2xl text-xs text-amber-200 font-semibold">
              แตะที่บ้านหรืออาคารที่คุณสร้างไว้บนเมือง 3D เพื่ออัปเกรด Lv.1 → Lv.3 หรือรื้อถอนคืนทุน 50%
            </div>
          )}

          {/* Expandable Zone Sub-Landmarks Strip (1-Click Warp + Open) */}
          {expandedZone && expandedZone !== 'arcade' && (
            <div className="pointer-events-auto max-w-3xl w-full sm:w-auto px-2 py-1.5 rounded-xl bg-[#0B1222]/95 border border-white/12 shadow-2xl flex items-center gap-1 overflow-x-auto no-scrollbar">
              {ISLAND_LANDMARKS.filter((lm) => lm.zone === expandedZone).map((lm) => {
                const active = selectedLandmarkId === lm.id && (inspectedLandmarkId === lm.id || drawerMode === 'district');
                return (
                  <button
                    key={lm.id}
                    type="button"
                    onClick={() => handleSelectLandmark(lm.id, true)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 shrink-0 whitespace-nowrap transition cursor-pointer ${
                      active
                        ? 'bg-indigo-600 text-white'
                        : 'hover:bg-white/10 text-slate-200'
                    }`}
                  >
                    <span
                      className="w-1.5 h-1.5 rotate-45 shrink-0"
                      style={{ backgroundColor: lm.accentHex }}
                    />
                    <span>{lm.shortNameTh}</span>
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setExpandedZone(null)}
                aria-label="ปิดแถบสถานที่"
                className="w-6 h-6 rounded-md hover:bg-white/10 text-slate-400 hover:text-white flex items-center justify-center shrink-0 cursor-pointer ml-1"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Main Compact Quick Warp & Town Builder Dock */}
          <div className="pointer-events-auto max-w-full overflow-x-auto no-scrollbar px-1.5 py-1 rounded-2xl bg-[#0B1222]/92 border border-white/12 shadow-2xl flex items-center gap-1">
            <button
              type="button"
              onClick={() => setShowTouchPad((v) => !v)}
              title="เปิด/ปิดปุ่มกดเดินบนจอ (หรือใช้ WASD / แตะพื้น)"
              className={`h-8 sm:h-9 w-8 sm:w-9 rounded-xl flex items-center justify-center shrink-0 transition cursor-pointer ${
                showTouchPad
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/40'
                  : 'text-slate-400 hover:text-white hover:bg-white/10'
              }`}
            >
              <Navigation className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => setCameraPreset((p) => (p === 'diorama' ? 'follow' : 'diorama'))}
              title="สลับมุมกล้อง (ไดโอรามา Town-to-City / ตามตัวละคร)"
              className="h-8 sm:h-9 px-2 rounded-xl text-[11px] font-bold text-slate-200 hover:text-white hover:bg-white/10 flex items-center gap-1 shrink-0 whitespace-nowrap cursor-pointer"
            >
              <Video className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
              <span className="hidden md:inline">{cameraPreset === 'diorama' ? 'ไดโอรามา' : 'ตามตัว'}</span>
            </button>

            <span className="w-px h-4 bg-white/10 shrink-0" />

            {/* Town-to-City Mode Toggle Buttons */}
            {(
              [
                { id: 'explore', label: 'ใช้ชีวิต', icon: Compass, activeBg: 'bg-indigo-600 text-white' },
                { id: 'paint_road', label: 'ลากถนน', icon: Route, activeBg: 'bg-cyan-600 text-white' },
                { id: 'place_prop', label: 'วางอาคาร', icon: Hammer, activeBg: 'bg-emerald-600 text-white' },
                { id: 'upgrade_prop', label: 'อัปเกรด', icon: ArrowUpCircle, activeBg: 'bg-amber-500 text-slate-950' },
              ] as const
            ).map(({ id, label, icon: Icon, activeBg }) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setExpandedZone(null);
                  setInspectedLandmarkId(null);
                  setSelectedPlacedItemId(null);
                  setBuilderMode(id);
                }}
                className={`h-8 sm:h-9 px-2.5 rounded-xl text-xs font-bold flex items-center gap-1 shrink-0 whitespace-nowrap transition cursor-pointer ${
                  builderMode === id ? `${activeBg} shadow` : 'text-slate-200 hover:text-white hover:bg-white/10'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{label}</span>
              </button>
            ))}

            <button
              type="button"
              onClick={() => {
                setExpandedZone(null);
                setInspectedLandmarkId(null);
                setSelectedPlacedItemId(null);
                setBuilderMode('explore');
                setDrawerMode('school_land');
              }}
              title="เปิดที่ดินโรงเรียน 3D Isometric Voxel สำหรับวางบล็อกสร้างโครงสร้าง"
              className={`h-8 sm:h-9 px-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0 whitespace-nowrap transition cursor-pointer ${
                drawerMode === 'school_land'
                  ? 'bg-emerald-500 text-slate-950 shadow'
                  : 'text-emerald-300 hover:bg-white/10'
              }`}
            >
              <Blocks className="w-3.5 h-3.5 shrink-0" />
              <span>ที่ดินโรงเรียน</span>
            </button>

            <span className="w-px h-4 bg-white/10 shrink-0" />

            {ISLAND_ZONES.map((z) => {
              const isOpen = expandedZone === z.id || (z.id === 'arcade' && (inspectedLandmarkId === 'arcade' || drawerMode === 'arcade'));
              const Icon =
                z.id === 'home'
                  ? Home
                  : z.id === 'business'
                    ? Building2
                    : z.id === 'civic'
                      ? Users
                      : Gamepad2;
              return (
                <button
                  key={z.id}
                  type="button"
                  onClick={() => {
                    setBuilderMode('explore');
                    handleWarpZoneOnly(z.id);
                  }}
                  className={`h-8 sm:h-9 px-2.5 sm:px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0 whitespace-nowrap transition cursor-pointer ${
                    isOpen
                      ? 'bg-indigo-600 text-white shadow'
                      : 'text-slate-200 hover:text-white hover:bg-white/10'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" style={{ color: isOpen ? '#fff' : z.accentHex }} />
                  <span>{z.labelTh}</span>
                  {z.id !== 'arcade' &&
                    (expandedZone === z.id ? (
                      <ChevronDown className="w-3 h-3 opacity-80" />
                    ) : (
                      <ChevronUp className="w-3 h-3 opacity-50" />
                    ))}
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => {
                setExpandedZone(null);
                setInspectedLandmarkId(null);
                setProfileSubTab('quests');
                setDrawerMode((m) => (m === 'profile' ? 'none' : 'profile'));
              }}
              className={`h-8 sm:h-9 px-2.5 sm:px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0 whitespace-nowrap transition cursor-pointer ${
                drawerMode === 'profile'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-amber-300 hover:bg-white/10'
              }`}
            >
              <Award className="w-3.5 h-3.5 shrink-0" />
              <span>โปรไฟล์ & ภารกิจ</span>
              {totalReadyQuests > 0 && (
                <span className="px-1.5 py-0.2 rounded bg-amber-400 text-slate-950 font-mono text-[10px] tabular-nums">
                  {totalReadyQuests}
                </span>
              )}
            </button>
          </div>
        </div>
      )}

      {/* OPTIONAL EXPANDED PANEL 1: FULL BUILDING / CITY DISTRICT MANAGEMENT (only when user clicks expand) */}
      {drawerMode === 'district' && (
        <div className="fixed inset-0 z-40 bg-slate-950/35 flex justify-end">
          <div
            className={`w-full ${
              activeDistrict === 'gardens' && gardenSubTab === 'plots' ? 'max-w-5xl' : 'max-w-4xl'
            } h-full bg-[#0B1222] border-l border-white/15 flex flex-col shadow-2xl`}
          >
            <header className="shrink-0 px-4 py-3 border-b border-white/10 flex flex-wrap items-center justify-between gap-2 bg-[#0F172A]">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-indigo-600/20 border border-indigo-400/40 text-indigo-300 flex items-center justify-center shrink-0">
                  <DistrictIcon district={activeDistrict} className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm sm:text-base font-bold text-white truncate">
                    {activeDistrictName}
                  </h3>
                  <p className="text-[11px] text-slate-400 truncate">
                    {LANDMARK_MAP[activeDistrict as IslandLandmarkId]?.subtitleTh ||
                      'จัดการกิจกรรมและรายได้ในอาคารนี้'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {activeDistrict === 'gardens' && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-900 border border-white/10">
                      <button
                        type="button"
                        onClick={() => setGardenSubTab('plots')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap transition ${
                          gardenSubTab === 'plots'
                            ? 'bg-emerald-600 text-white'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        แปลงปลูกผัก & กิจการสวน
                      </button>
                      <button
                        type="button"
                        onClick={() => setGardenSubTab('neighbors')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap transition ${
                          gardenSubTab === 'neighbors'
                            ? 'bg-emerald-600 text-white'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        สวนเพื่อนบ้านในเมือง
                      </button>
                    </div>
                    {onSwitchToFarmPlots && (
                      <button
                        type="button"
                        onClick={onSwitchToFarmPlots}
                        className="h-9 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                      >
                        <ArrowRight className="w-3.5 h-3.5" />
                        <span>เปิดโหมดฟาร์มเต็มจอ</span>
                      </button>
                    )}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => setDrawerMode('none')}
                  className="h-9 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <X className="w-4 h-4" />
                  <span>กลับเมือง 3D</span>
                </button>
              </div>
            </header>

            {activeDistrict === 'gardens' && gardenSubTab === 'plots' ? (
              <div className="flex-1 min-h-0 p-2 sm:p-3 flex flex-col">
                <Suspense
                  fallback={
                    <div className="flex-1 flex items-center justify-center rounded-2xl bg-slate-900 border border-white/10 text-xs font-semibold text-slate-300">
                      กำลังเปิดแปลงปลูกผักในเมืองจำลองชีวิต LifeTown 3D...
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

      {/* OPTIONAL EXPANDED PANEL 1B: ISOMETRIC SCHOOL LAND VOXEL BUILDER */}
      {drawerMode === 'school_land' && (
        <Suspense
          fallback={
            <div className="fixed inset-0 z-50 bg-[#0b1526] flex items-center justify-center text-xs font-bold text-slate-300">
              กำลังเปิดที่ดินโรงเรียน Isometric Voxel 3D...
            </div>
          }
        >
          <LazyVoxelEngine
            schoolId={effectiveSchoolId}
            currentUser={currentUser}
            students={students}
            attendance={attendance}
            onClose={() => setDrawerMode('none')}
          />
        </Suspense>
      )}

      {/* OPTIONAL EXPANDED PANEL 2: GEMINARCADE PIER & ARENA HUB */}
      {drawerMode === 'arcade' && (
        <div className="fixed inset-0 z-40 bg-slate-950/35 flex justify-end">
          <div className="w-full max-w-4xl h-full bg-[#0B1222] border-l border-white/15 flex flex-col shadow-2xl">
            <header className="shrink-0 px-4 py-3 border-b border-white/10 flex items-center justify-between gap-2 bg-[#0F172A]">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-pink-500/20 border border-pink-400/40 text-pink-300 flex items-center justify-center shrink-0">
                  <Gamepad2 className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm sm:text-base font-bold text-white truncate">
                    GeminArcade ท่าเรือเกมส์การเรียนรู้
                  </h3>
                  <p className="text-[11px] text-slate-400 truncate">
                    รวมทุกเกมส์แข่งขัน ห้องแข่งสด PIN, บอสเรด, 3D Royale และแล็บทดลอง
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDrawerMode('none')}
                className="h-9 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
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
                    className="p-4 rounded-2xl bg-slate-900 hover:bg-slate-800 border border-cyan-500/35 hover:border-cyan-400 text-left flex items-center gap-3 transition cursor-pointer"
                  >
                    <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-400/30 text-cyan-300 flex items-center justify-center shrink-0">
                      <Radio className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] font-mono font-bold text-cyan-300 uppercase">
                        Live 6-Digit PIN
                      </p>
                      <p className="text-xs font-bold text-white truncate">
                        ห้องแข่งสดทั้งห้องเรียน
                      </p>
                    </div>
                  </button>
                )}

                {onOpenBossRaid && isBossRaidEnabled && (
                  <button
                    type="button"
                    onClick={onOpenBossRaid}
                    className="p-4 rounded-2xl bg-slate-900 hover:bg-slate-800 border border-orange-500/35 hover:border-orange-400 text-left flex items-center gap-3 transition cursor-pointer"
                  >
                    <div className="w-10 h-10 rounded-xl bg-orange-500/15 border border-orange-400/30 text-orange-300 flex items-center justify-center shrink-0">
                      <Flame className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] font-mono font-bold text-orange-300 uppercase">
                        Co-op Boss Raid
                      </p>
                      <p className="text-xs font-bold text-white truncate">
                        ศึกปราบบอสทั้งห้องเรียน
                      </p>
                    </div>
                  </button>
                )}

                {onOpenCareerQuest && (
                  <button
                    type="button"
                    onClick={onOpenCareerQuest}
                    className="p-4 rounded-2xl bg-slate-900 hover:bg-slate-800 border border-indigo-500/35 hover:border-indigo-400 text-left flex items-center gap-3 transition cursor-pointer"
                  >
                    <div className="w-10 h-10 rounded-xl bg-indigo-500/15 border border-indigo-400/30 text-indigo-300 flex items-center justify-center shrink-0">
                      <Compass className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] font-mono font-bold text-indigo-300 uppercase">
                        Career Quest AI
                      </p>
                      <p className="text-xs font-bold text-white truncate">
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
                      className={`h-8 px-3 rounded-lg text-xs font-semibold shrink-0 cursor-pointer transition ${
                        arcadeFilter === cat.id
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-900 border border-white/10 text-slate-300 hover:text-white'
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
                      className="h-8 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 border border-amber-400/30 text-amber-300 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Trophy className="w-3.5 h-3.5" />
                      <span>หอเกียรติยศ 3D</span>
                    </button>
                  )}
                  {canManageBank && onLaunchArcadeSubTab && (
                    <button
                      type="button"
                      onClick={() => onLaunchArcadeSubTab('bank')}
                      className="h-8 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 border border-white/15 text-indigo-300 text-xs font-semibold cursor-pointer"
                    >
                      คลังข้อสอบ
                    </button>
                  )}
                  {canManageBank && onOpenCentralExamHub && (
                    <button
                      type="button"
                      onClick={onOpenCentralExamHub}
                      className="h-8 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 border border-cyan-400/30 text-cyan-300 text-xs font-semibold cursor-pointer"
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
                        className="group text-left rounded-2xl overflow-hidden bg-slate-900 border border-white/10 hover:border-cyan-400/60 transition flex flex-col justify-between cursor-pointer shadow-lg"
                      >
                        <div className="relative aspect-video w-full overflow-hidden bg-slate-950">
                          <img
                            src={card.imageUrl}
                            alt={card.titleTh}
                            loading="lazy"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/35 to-transparent" />
                          <div className="absolute top-2.5 left-2.5 w-8 h-8 rounded-lg bg-slate-950/90 border border-white/15 flex items-center justify-center">
                            <Icon className={`w-4 h-4 ${card.accentText}`} />
                          </div>
                          <span className="absolute bottom-2 left-3 text-[10px] font-mono font-bold text-slate-200 uppercase">
                            {card.tagEn}
                          </span>
                        </div>
                        <div className="p-3.5 space-y-1.5">
                          <h4 className="text-sm font-bold text-white group-hover:text-cyan-300 transition-colors">
                            {card.titleTh}
                          </h4>
                          <p className="text-[11px] text-slate-400 line-clamp-2">
                            {card.descriptionTh}
                          </p>
                          <div className="pt-2 border-t border-white/10 flex items-center justify-between text-[11px]">
                            <span className="text-slate-400">{card.strandsTh}</span>
                            <span className="font-bold text-cyan-300">เข้าเล่น →</span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="p-6 rounded-2xl bg-slate-900 border border-white/10 text-center space-y-3">
                  <p className="text-sm font-bold text-white">
                    พร้อมเข้าสู่มินิเกมส์การเรียนรู้ทั้ง 7 โหมด
                  </p>
                  <p className="text-xs text-slate-400">
                    Meteor Blaster, Match & Memory, Word Builder, ChronoSort, 1v1 Duel, 3D Royale และ Subject Labs
                  </p>
                  {onLaunchArcadeSubTab && (
                    <button
                      type="button"
                      onClick={() => onLaunchArcadeSubTab('meteor_blaster')}
                      className="h-10 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold cursor-pointer"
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
        <div className="fixed inset-0 z-40 bg-slate-950/35 flex justify-end">
          <div className="w-full max-w-4xl h-full bg-[#0B1222] border-l border-white/15 flex flex-col shadow-2xl">
            <header className="shrink-0 px-4 py-3 border-b border-white/10 flex items-center justify-between gap-2 bg-[#0F172A]">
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
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-900 border border-white/10 text-slate-300 hover:text-white'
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
                className="h-9 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
                <span>ปิด</span>
              </button>
            </header>

            <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-5">
              {/* TAB 1: UNIFIED PROFILE */}
              {profileSubTab === 'overview' && (
                <div className="space-y-4">
                  <div className="p-4 sm:p-5 rounded-2xl bg-slate-900 border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5 min-w-0">
                      {currentPlayerStats.avatarUrl ? (
                        <img
                          src={currentPlayerStats.avatarUrl}
                          alt={currentPlayerStats.name}
                          className={`w-16 h-16 rounded-2xl object-cover shrink-0 ${currentFrame.ringClass}`}
                        />
                      ) : (
                        <div
                          className={`w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-cyan-500 text-white font-bold text-lg flex items-center justify-center shrink-0 ${currentFrame.ringClass}`}
                        >
                          Lv.{playerLevel}
                        </div>
                      )}
                      <div className="min-w-0 space-y-1.5">
                        <div className="flex items-center flex-wrap gap-2">
                          <h4 className="text-base sm:text-lg font-bold text-white truncate">
                            {currentPlayerStats.name}
                          </h4>
                          <span className="text-xs font-mono font-bold text-cyan-300 tabular-nums">
                            Lv.{playerLevel} · {currentPlayerStats.exp.toLocaleString()} XP
                          </span>
                          {(currentPlayerStats.dailyStreak || 0) > 0 && (
                            <span className="inline-flex items-center gap-1 text-xs font-mono font-bold text-orange-400">
                              <Flame className="w-3.5 h-3.5" />
                              {currentPlayerStats.dailyStreak} วัน
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-300">
                          {currentPlayerStats.equippedTitle || currentPlayerStats.rankTitle} ·{' '}
                          {activeCareer.nameTh} ({careerRankTitle})
                        </p>
                        <div className="w-56 max-w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-indigo-400 to-cyan-400 rounded-full"
                            style={{ width: `${Math.max(5, levelProgressPct)}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleSelectLandmark('job_board', true)}
                        className="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold cursor-pointer"
                      >
                        เปลี่ยนอาชีพ
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSelectLandmark('lifestyle', true)}
                        className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/15 text-slate-200 text-xs font-bold cursor-pointer"
                      >
                        อัปเกรดบ้าน/รถ EV
                      </button>
                    </div>
                  </div>

                  {/* Unified Life & Economy Stats Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 tabular-nums">
                    {[
                      { label: 'เงินสด (Coins)', val: `${farmState.coins.toLocaleString()}`, tone: 'text-amber-300' },
                      { label: 'เงินฝากธนาคาร', val: `${cityState.bankSavings.toLocaleString()}`, tone: 'text-emerald-300' },
                      { label: 'มูลค่าสุทธิเมือง', val: `${netWorth.toLocaleString()}`, tone: 'text-indigo-300' },
                      { label: 'เครดิตสกอร์', val: `${cityState.creditScore}`, tone: 'text-cyan-300' },
                      { label: 'พลังงาน', val: `${cityState.energy}/${maxEnergy}`, tone: 'text-sky-300' },
                      { label: 'สุขภาพ', val: `${cityState.health}%`, tone: 'text-rose-300' },
                      { label: 'ที่พักปัจจุบัน', val: currentHome.nameTh, tone: 'text-slate-100' },
                      { label: 'พาหนะเดินทาง', val: currentVehicle.nameTh, tone: 'text-slate-100' },
                    ].map((card) => (
                      <div
                        key={card.label}
                        className="p-3.5 rounded-xl bg-slate-900 border border-white/10 space-y-1"
                      >
                        <p className="text-[11px] text-slate-400">{card.label}</p>
                        <p className={`text-sm font-bold truncate ${card.tone}`}>{card.val}</p>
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
                      <h4 className="text-sm font-bold text-white">ภารกิจเมืองจำลองชีวิต (LifeTown 3D) รายวัน</h4>
                      <span className="text-[11px] text-slate-400">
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
                            className="p-4 rounded-xl bg-slate-900 border border-white/10 flex flex-col justify-between gap-3"
                          >
                            <div className="space-y-1">
                              <div className="flex items-start justify-between gap-2">
                                <p className="text-xs font-bold text-white">{q.titleTh}</p>
                                <span className="text-[11px] font-mono text-cyan-300 tabular-nums shrink-0">
                                  {current}/{q.target}
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-400">{q.descTh}</p>
                            </div>
                            <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10">
                              <span className="text-[11px] font-mono text-amber-300 tabular-nums">
                                +{q.rewardCoins} เหรียญ · +{q.rewardXp} XP
                                {q.rewardGems > 0 ? ` · +${q.rewardGems} Gems` : ''}
                              </span>
                              {claimed ? (
                                <span className="text-[11px] font-bold text-emerald-400 flex items-center gap-1">
                                  <Check className="w-3.5 h-3.5" /> รับแล้ว
                                </span>
                              ) : ready ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleApplyCityResult(claimCityQuestReward(cityState, q.id))
                                  }
                                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                                >
                                  รับรางวัล
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleSelectLandmark(districtToLandmarkId(q.targetDistrict), true)
                                  }
                                  className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold cursor-pointer"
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
                      <h4 className="text-sm font-bold text-white">ภารกิจมินิเกมส์อารีน่ารายวัน</h4>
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
                              className="p-4 rounded-xl bg-slate-900 border border-white/10 flex flex-col justify-between gap-3"
                            >
                              <div className="space-y-2">
                                <div className="flex items-start justify-between gap-2">
                                  <p className="text-xs font-bold text-white">{m.titleTh}</p>
                                  <span className="text-[11px] font-mono text-indigo-300 tabular-nums">
                                    {clamped}/{m.target}
                                  </span>
                                </div>
                                <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                                  <div
                                    className="h-full bg-cyan-400 rounded-full"
                                    style={{ width: `${Math.round((clamped / m.target) * 100)}%` }}
                                  />
                                </div>
                              </div>
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[11px] font-mono text-slate-300 tabular-nums">
                                  +{m.rewardExp} XP · +{m.rewardGems} Gems
                                </span>
                                {isClaimed ? (
                                  <span className="text-[11px] font-bold text-emerald-400 flex items-center gap-1">
                                    <Check className="w-3.5 h-3.5" /> รับแล้ว
                                  </span>
                                ) : isReady && onClaimArcadeMission ? (
                                  <button
                                    type="button"
                                    onClick={() => onClaimArcadeMission(m)}
                                    className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold cursor-pointer"
                                  >
                                    รับรางวัล
                                  </button>
                                ) : onLaunchArcadeSubTab ? (
                                  <button
                                    type="button"
                                    onClick={() => onLaunchArcadeSubTab(targetTab)}
                                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 text-xs font-bold cursor-pointer"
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
                  <div className="rounded-2xl bg-slate-900 border border-white/10 overflow-hidden">
                    <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between">
                      <span className="text-xs font-bold text-white">อันดับ EXP อารีน่าโรงเรียน</span>
                      <span className="text-[11px] font-mono text-indigo-300">
                        {playerScores.length} คน
                      </span>
                    </div>
                    <div className="divide-y divide-white/10">
                      {playerScores.length === 0 ? (
                        <p className="p-6 text-center text-xs text-slate-400">
                          ยังไม่มีคะแนน EXP ในระบบ
                        </p>
                      ) : (
                        playerScores.slice(0, 12).map((p, idx) => (
                          <div key={p.userId} className="px-4 py-2.5 flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className="w-6 font-mono text-xs font-bold text-slate-400">
                                #{idx + 1}
                              </span>
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-white truncate">
                                  {p.name} {p.userId === currentUser?.id ? '(คุณ)' : ''}
                                </p>
                                <p className="text-[10px] text-slate-400 truncate">
                                  {p.equippedTitle || p.rankTitle}
                                </p>
                              </div>
                            </div>
                            <span className="text-xs font-mono font-bold text-indigo-300 tabular-nums shrink-0">
                              {p.exp.toLocaleString()} XP
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  <div className="rounded-2xl bg-slate-900 border border-white/10 overflow-hidden">
                    <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between">
                      <span className="text-xs font-bold text-white">อันดับเศรษฐี & มูลค่าสุทธิเมือง</span>
                      <span className="text-[11px] font-mono text-amber-300">
                        {cityLeaderboard.length} คน
                      </span>
                    </div>
                    <div className="divide-y divide-white/10">
                      {cityLeaderboard.slice(0, 12).map((entry, idx) => (
                        <div key={entry.id} className="px-4 py-2.5 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="w-6 font-mono text-xs font-bold text-slate-400">
                              #{idx + 1}
                            </span>
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-white truncate">
                                {entry.nameTh} {entry.isCurrentUser ? '(คุณ)' : ''}
                              </p>
                              <p className="text-[10px] text-slate-400 truncate">
                                {entry.careerNameTh}
                              </p>
                            </div>
                          </div>
                          <span className="text-xs font-mono font-bold text-amber-300 tabular-nums shrink-0">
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
                      <div className="p-4 rounded-2xl bg-slate-900 border border-white/10 flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <h4 className="text-sm font-bold text-white">
                            ร้านค้าสิทธิพิเศษ & แต่งโปรไฟล์
                          </h4>
                          <p className="text-xs text-slate-400">
                            ใช้ Gems แลกสิทธิพิเศษจริงในโรงเรียน หรือกรอบโปรไฟล์ & ฉายา
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="px-3 py-1.5 rounded-xl bg-slate-950 border border-white/10 text-cyan-300 font-mono font-bold text-sm tabular-nums">
                            {effectiveGems} Gems
                          </span>
                          {canManageBank && onCreateCustomReward && (
                            <button
                              type="button"
                              onClick={() => setShowCreateRewardForm((v) => !v)}
                              className="h-9 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                            >
                              <Plus className="w-4 h-4" />
                              <span>เพิ่มรางวัล</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {shopNotice && (
                        <div className="px-3.5 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-xs font-semibold flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                          <span>{shopNotice}</span>
                        </div>
                      )}

                      {showCreateRewardForm && canManageBank && (
                        <form
                          onSubmit={handleCreatePerk}
                          className="p-4 rounded-2xl bg-slate-900 border border-indigo-400/35 space-y-2.5"
                        >
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <input
                              type="text"
                              required
                              placeholder="ชื่อรางวัล เช่น คูปองน้ำฟรี"
                              value={newRewardTitle}
                              onChange={(e) => setNewRewardTitle(e.target.value)}
                              className="sm:col-span-2 h-9 px-3 rounded-xl bg-slate-950 border border-white/10 text-xs text-white"
                            />
                            <div className="grid grid-cols-2 gap-2">
                              <input
                                type="number"
                                min={10}
                                value={newRewardCost}
                                onChange={(e) => setNewRewardCost(Number(e.target.value))}
                                className="h-9 px-3 rounded-xl bg-slate-950 border border-white/10 text-xs text-white font-mono"
                              />
                              <input
                                type="number"
                                min={1}
                                value={newRewardStock}
                                onChange={(e) => setNewRewardStock(Number(e.target.value))}
                                className="h-9 px-3 rounded-xl bg-slate-950 border border-white/10 text-xs text-white font-mono"
                              />
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <input
                              type="text"
                              placeholder="รายละเอียดสิทธิ์..."
                              value={newRewardDesc}
                              onChange={(e) => setNewRewardDesc(e.target.value)}
                              className="flex-1 h-9 px-3 rounded-xl bg-slate-950 border border-white/10 text-xs text-white"
                            />
                            <button
                              type="submit"
                              className="h-9 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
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
                            className={`h-8 px-3 rounded-lg text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer ${
                              shopSection === id
                                ? 'bg-indigo-600 text-white'
                                : 'bg-slate-900 border border-white/10 text-slate-300'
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
                                className="p-4 rounded-2xl bg-slate-900 border border-white/10 flex flex-col justify-between gap-3"
                              >
                                <div className="space-y-1.5">
                                  <div className="flex items-center justify-between text-xs font-mono font-bold text-cyan-300">
                                    <span>{item.costGems} Gems</span>
                                    <span className="text-slate-400">เหลือ {item.stock}</span>
                                  </div>
                                  <h5 className="text-sm font-bold text-white">{item.titleTh}</h5>
                                  <p className="text-[11px] text-slate-400 line-clamp-2">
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
                                      ? 'bg-indigo-600 hover:bg-indigo-500 text-white'
                                      : 'bg-slate-800 text-slate-500 cursor-not-allowed'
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
                                className="p-4 rounded-2xl bg-slate-900 border border-white/10 flex flex-col justify-between gap-3"
                              >
                                <div className="space-y-1.5">
                                  <div className="flex items-center justify-between text-xs font-mono font-bold text-cyan-300">
                                    <span>{isOwned ? 'เป็นเจ้าของแล้ว' : `${item.costGems} Gems`}</span>
                                  </div>
                                  <h5 className="text-sm font-bold text-white">{item.titleTh}</h5>
                                  <p className="text-[11px] text-slate-400 line-clamp-2">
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
                                      ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/40'
                                      : isOwned
                                        ? 'bg-slate-100 text-slate-950'
                                        : canAfford
                                          ? 'bg-indigo-600 text-white'
                                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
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
                        <div className="rounded-2xl bg-slate-900 border border-white/10 divide-y divide-white/10">
                          {myRedemptions.length === 0 ? (
                            <p className="p-6 text-center text-xs text-slate-400">
                              ยังไม่มีประวัติการแลกสิทธิพิเศษ
                            </p>
                          ) : (
                            myRedemptions.map((req) => (
                              <div key={req.id} className="p-3.5 flex items-center justify-between gap-2">
                                <div>
                                  <p className="text-xs font-bold text-white">{req.itemTitleTh}</p>
                                  <p className="text-[11px] text-slate-400">
                                    {req.costGems} Gems · {new Date(req.requestedAt).toLocaleDateString('th-TH')}
                                  </p>
                                </div>
                                <span
                                  className={`text-xs font-bold ${
                                    req.status === 'approved'
                                      ? 'text-emerald-400'
                                      : req.status === 'rejected'
                                        ? 'text-rose-400'
                                        : 'text-amber-300'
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
                        <div className="rounded-2xl bg-slate-900 border border-white/10 divide-y divide-white/10">
                          {rewardRedemptions.length === 0 ? (
                            <p className="p-6 text-center text-xs text-slate-400">
                              ไม่มีคำขอรออนุมัติ
                            </p>
                          ) : (
                            rewardRedemptions.map((req) => (
                              <div key={req.id} className="p-3.5 flex flex-wrap items-center justify-between gap-2">
                                <div>
                                  <p className="text-xs font-bold text-white">{req.studentName}</p>
                                  <p className="text-[11px] text-indigo-300">
                                    ขอแลก {req.itemTitleTh} ({req.costGems} Gems)
                                  </p>
                                </div>
                                {req.status === 'pending' && onReviewRedemption ? (
                                  <div className="flex items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() => onReviewRedemption(req.id, 'approved')}
                                      className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                                    >
                                      อนุมัติ
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => onReviewRedemption(req.id, 'rejected')}
                                      className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold cursor-pointer"
                                    >
                                      ปฏิเสธ
                                    </button>
                                  </div>
                                ) : (
                                  <span className="text-xs font-bold text-slate-300">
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
    </div>
  );
};
