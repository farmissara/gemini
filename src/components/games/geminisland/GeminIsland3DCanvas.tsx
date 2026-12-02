import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Sky } from 'three/examples/jsm/objects/Sky.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { Home, Sprout } from 'lucide-react';
import { mapPointerDelta, mapPointerToNdc } from '../../../lib/screenOrientation';
import { isTownWorldStyle } from '../../../lib/dreamTownEngine';
import { computeMobileRendererSettings } from '../../../lib/lifeTownTemplates';
import type { AttendanceRecord, Student } from '../../../types';
import type {
  AvatarWardrobeConfig,
  ExteriorDecorId,
  SchoolHonorBadgeTier,
  TownDeliveryMission,
  TownResidentHouse,
  TownSeasonTheme,
} from '../../../lib/dreamTownEngine';
import type {
  CityTimeOfDay,
  CityWeatherId,
  LifeCityState,
  TownBuildingBlueprintId,
  TownLayoutState,
  TownPlacedItem,
} from '../../../lib/lifeCityEngine';
import {
  CAREER_DEF_MAP,
  getVehicleSpeedMultiplier,
  TOWN_BUILDING_BLUEPRINTS,
} from '../../../lib/lifeCityEngine';
import {
  createStudentLifeSimAgents,
  deriveCheckedInStudentProfiles,
  stepStudentLifeSimAgents,
  STUDENT_ACTIVITY_LABELS_TH,
  type BuildingWaypoint,
  type CheckedInStudentProfile,
  type StudentLifeSimAgent,
} from '../../../lib/voxelLifeSim';
import {
  applyStudentLifeAnimation,
  buildCheckedInStudentRig,
  buildCitizenNpcMeshes,
  buildCoinRushLayer,
  buildJumpPadLayer,
  buildLifeTownWorld,
  buildPlacedTownItemMesh,
  buildPlayerAvatarRig,
  buildPlayerLifestyleExteriorLayer,
  buildResidentialHouseMesh,
  buildTownRoadStrokeMesh,
  buildTownSeasonDecorLayer,
  buildTownThemeTrafficGhost,
  buildTreasureChestLayer,
  buildVolunteerLitterLayer,
  canalCenterZAtX,
  clampToIsland,
  createBurstParticlePool,
  groundHeightAt,
  ISLAND_LANDMARKS,
  IslandAssetTracker,
  type CheckedInStudentRigHandle,
  type CoinRushMeshHandle,
  type IslandLandmarkId,
  type JumpPadMeshHandle,
  type LitterMeshHandle,
  type TreasureChestHandle,
  LANDMARK_MAP,
} from './islandProceduralAssets';
import { ISLAND_LITTER_SPOTS, ISLAND_TREASURE_CHESTS } from './islandActivitiesData';
import { ISLAND_COIN_RUSH_SPAWNS } from '../../../lib/kidFunLoopEngine';
import type { PlayerRadarTelemetry } from './TownMinimapRadar';
import { recordGameTelemetry } from '../../../lib/gameTelemetry';

export type TownInteractionMode = 'explore' | 'paint_road' | 'place_prop' | 'upgrade_prop';

export interface WarpTargetCommand {
  x: number;
  z: number;
  focusX?: number;
  focusZ?: number;
  cameraOffsetX?: number;
  cameraOffsetY?: number;
  cameraOffsetZ?: number;
  nonce: number;
}

interface GeminIsland3DCanvasProps {
  cityState: LifeCityState;
  playerName: string;
  selectedLandmarkId: IslandLandmarkId | null;
  nearbyLandmarkId: IslandLandmarkId | null;
  warpTarget: WarpTargetCommand | null;
  inputDirRef: React.MutableRefObject<{ x: number; y: number }>;
  paused?: boolean;
  townLayout?: TownLayoutState;
  interactionMode?: TownInteractionMode;
  activeBlueprintId?: TownBuildingBlueprintId;
  placementRotationY?: number;
  cameraPreset?: 'diorama' | 'follow';
  cameraRotateCommand?: { dir: -1 | 1; nonce: number } | null;
  students?: Student[];
  attendance?: AttendanceRecord[];
  wardrobe?: AvatarWardrobeConfig;
  residentHouses?: TownResidentHouse[];
  selectedResidentId?: string | null;
  playerHouseColorHex?: string;
  playerExteriorDecorIds?: ExteriorDecorId[];
  playerHonorBadgeTier?: SchoolHonorBadgeTier;
  playerContestWinnerRank?: 1 | 2 | 3 | null;
  activeSeasonTheme?: TownSeasonTheme;
  deliveryMission?: TownDeliveryMission | null;
  inspectorOpen?: boolean;
  hideHudControls?: boolean;
  qualityMode?: 'high' | 'eco';
  rotated90?: boolean;
  ridingVehicle?: boolean;
  playerRadarRef?: React.MutableRefObject<PlayerRadarTelemetry>;
  onToggleVehicleRide?: () => void;
  onSelectLandmark: (id: IslandLandmarkId) => void;
  onSelectResidentHouse?: (residentUserId: string) => void;
  onNearbyLandmarkChange: (id: IslandLandmarkId | null) => void;
  onNearbyResidentChange?: (residentUserId: string | null) => void;
  onReachDeliveryTarget?: (missionId: string) => void;
  onPaintRoadStroke?: (points: Array<{ x: number; z: number }>) => void;
  onPlaceTownProp?: (x: number, z: number, rotationY: number) => void;
  onInvalidPlacement?: (reasonTh: string) => void;
  onSelectPlacedItem?: (placedId: string) => void;
  onSelectTreasureChest?: (chestId: string) => void;
  onCollectVolunteerLitter?: (litterId: string) => void;
  onCalmTrafficGhost?: (ghostId: 'shuttle_ghost' | 'patrol_ghost') => boolean;
  onAutoQualityDowngrade?: () => void;
  onNearbyChestChange?: (chestId: string | null) => void;
  onNearbyLitterChange?: (litterId: string | null) => void;
  collectedRushIds?: string[];
  onCollectRushCoin?: (spawnId: string) => void;
  jumpNonce?: number;
  boostNonce?: number;
  fireworkNonce?: number;
  onJumpPadBounce?: () => void;
}

// Pre-allocated scratch math vectors (zero allocations inside RAF loop)
const _projVec = new THREE.Vector3();
const _targetGoal = new THREE.Vector3();
const _camGoal = new THREE.Vector3();
const _moveDir = new THREE.Vector3();
const _camForward = new THREE.Vector3();
const _camRight = new THREE.Vector3();
const _orbitOffset = new THREE.Vector3();
const _orbitSpherical = new THREE.Spherical();
const _skyTarget = new THREE.Color();
const _hemiSkyTarget = new THREE.Color();
const _hemiGroundTarget = new THREE.Color();
const _sunColorTarget = new THREE.Color();
const _zenithTarget = new THREE.Color();
const _rimColorTarget = new THREE.Color();
const _sunDirVec = new THREE.Vector3();
const _rainTint = new THREE.Color('#334155');

const TIME_PALETTES: Record<
  CityTimeOfDay,
  {
    sky: string;
    zenith: string;
    hemiSky: string;
    hemiGround: string;
    sunColor: string;
    rimColor: string;
    sunIntensity: number;
    hemiIntensity: number;
    rimIntensity: number;
    sunPos: [number, number, number];
    emissive: number;
    windowEmissive: number;
    bloomStrength: number;
    starOpacity: number;
    usePhysicalSky: boolean;
    skyTurbidity: number;
    skyRayleigh: number;
    skyMieCoeff: number;
    skyMieG: number;
    exposure: number;
  }
> = {
  morning: {
    sky: '#93c5fd',
    zenith: '#1d4ed8',
    hemiSky: '#e0f2fe',
    hemiGround: '#1e4620',
    sunColor: '#fff5e4',
    rimColor: '#bae6fd',
    sunIntensity: 2.45,
    hemiIntensity: 1.05,
    rimIntensity: 0.45,
    sunPos: [28, 34, 24],
    emissive: 0.22,
    windowEmissive: 0.14,
    bloomStrength: 0.15,
    starOpacity: 0,
    usePhysicalSky: true,
    skyTurbidity: 3.4,
    skyRayleigh: 1.35,
    skyMieCoeff: 0.004,
    skyMieG: 0.78,
    exposure: 1.02,
  },
  afternoon: {
    sky: '#7dd3fc',
    zenith: '#0284c7',
    hemiSky: '#cfe9ff',
    hemiGround: '#1b4d24',
    sunColor: '#fffdf7',
    rimColor: '#93c5fd',
    sunIntensity: 2.65,
    hemiIntensity: 1.1,
    rimIntensity: 0.42,
    sunPos: [16, 44, -18],
    emissive: 0.18,
    windowEmissive: 0.1,
    bloomStrength: 0.14,
    starOpacity: 0,
    usePhysicalSky: true,
    skyTurbidity: 2.6,
    skyRayleigh: 1.1,
    skyMieCoeff: 0.003,
    skyMieG: 0.76,
    exposure: 1.04,
  },
  evening: {
    sky: '#fb923c',
    zenith: '#312e81',
    hemiSky: '#fed7aa',
    hemiGround: '#2e1f47',
    sunColor: '#fdba74',
    rimColor: '#a78bfa',
    sunIntensity: 1.95,
    hemiIntensity: 0.85,
    rimIntensity: 0.55,
    sunPos: [-36, 11, 20],
    emissive: 1.05,
    windowEmissive: 0.88,
    bloomStrength: 0.28,
    starOpacity: 0.35,
    usePhysicalSky: true,
    skyTurbidity: 8.2,
    skyRayleigh: 2.8,
    skyMieCoeff: 0.009,
    skyMieG: 0.86,
    exposure: 1.0,
  },
  night: {
    sky: '#0b1426',
    zenith: '#020617',
    hemiSky: '#3b4a7a',
    hemiGround: '#090d16',
    sunColor: '#93c5fd',
    rimColor: '#6366f1',
    sunIntensity: 0.88,
    hemiIntensity: 0.62,
    rimIntensity: 0.48,
    sunPos: [-22, 32, -24],
    emissive: 1.55,
    windowEmissive: 1.32,
    bloomStrength: 0.36,
    starOpacity: 0.92,
    usePhysicalSky: false,
    skyTurbidity: 2.0,
    skyRayleigh: 0.6,
    skyMieCoeff: 0.002,
    skyMieG: 0.7,
    exposure: 0.96,
  },
};

function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl =
      (probe.getContext('webgl2') as WebGL2RenderingContext | null) ||
      (probe.getContext('webgl') as WebGLRenderingContext | null);
    if (!gl) return true;
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '') : '';
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /swiftshader|llvmpipe|softpipe|software|warp|basic render/i.test(renderer);
  } catch {
    return true;
  }
}

export const GeminIsland3DCanvas: React.FC<GeminIsland3DCanvasProps> = ({
  cityState,
  playerName,
  selectedLandmarkId,
  nearbyLandmarkId,
  warpTarget,
  inputDirRef,
  paused = false,
  townLayout,
  interactionMode = 'explore',
  activeBlueprintId = 'cozy_cottage',
  placementRotationY = 0,
  cameraPreset = 'diorama',
  cameraRotateCommand = null,
  students = [],
  attendance = [],
  wardrobe,
  residentHouses = [],
  selectedResidentId = null,
  playerHouseColorHex = '#7c3aed',
  playerExteriorDecorIds = [],
  playerHonorBadgeTier = 'none',
  playerContestWinnerRank = null,
  activeSeasonTheme = 'normal',
  deliveryMission = null,
  inspectorOpen = false,
  hideHudControls = false,
  qualityMode: externalQualityMode,
  rotated90 = false,
  ridingVehicle = true,
  playerRadarRef,
  onToggleVehicleRide,
  onSelectLandmark,
  onSelectResidentHouse,
  onNearbyLandmarkChange,
  onNearbyResidentChange,
  onReachDeliveryTarget,
  onPaintRoadStroke,
  onPlaceTownProp,
  onInvalidPlacement,
  onSelectPlacedItem,
  onSelectTreasureChest,
  onCollectVolunteerLitter,
  onCalmTrafficGhost,
  onAutoQualityDowngrade,
  onNearbyChestChange,
  onNearbyLitterChange,
  collectedRushIds = [],
  onCollectRushCoin,
  jumpNonce = 0,
  boostNonce = 0,
  fireworkNonce = 0,
  onJumpPadBounce,
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const labelRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const residentTagRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const playerTagRef = useRef<HTMLDivElement | null>(null);
  const studentTagRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const studentActivityRefs = useRef<Record<string, HTMLSpanElement | null>>({});
  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const [internalQualityMode] = useState<'high' | 'eco'>(() =>
    detectSoftwareWebGL() ? 'eco' : 'high'
  );
  const qualityMode = externalQualityMode || internalQualityMode;
  const qualityModeRef = useRef<'high' | 'eco'>(qualityMode);
  qualityModeRef.current = qualityMode;
  const pausedRef = useRef<boolean>(paused);
  pausedRef.current = paused;
  const inspectorOpenRef = useRef<boolean>(inspectorOpen);
  inspectorOpenRef.current = inspectorOpen;
  const hideHudControlsRef = useRef<boolean>(hideHudControls);
  hideHudControlsRef.current = hideHudControls;
  const selectedLandmarkIdRef = useRef<IslandLandmarkId | null>(selectedLandmarkId);
  selectedLandmarkIdRef.current = selectedLandmarkId;
  const selectedResidentIdRef = useRef<string | null>(selectedResidentId);
  selectedResidentIdRef.current = selectedResidentId;
  const residentHousesRef = useRef<TownResidentHouse[]>(residentHouses);
  residentHousesRef.current = residentHouses;
  const deliveryMissionRef = useRef<TownDeliveryMission | null>(deliveryMission);
  deliveryMissionRef.current = deliveryMission;
  const reachedDeliveryIdRef = useRef<string | null>(null);
  if (!deliveryMission) {
    reachedDeliveryIdRef.current = null;
  } else if (reachedDeliveryIdRef.current && reachedDeliveryIdRef.current !== deliveryMission.id) {
    reachedDeliveryIdRef.current = null;
  }
  const activeSeasonThemeRef = useRef<TownSeasonTheme>(activeSeasonTheme);
  activeSeasonThemeRef.current = activeSeasonTheme;
  const resumeTickRef = useRef<(() => void) | null>(null);
  const rotated90Ref = useRef<boolean>(rotated90);
  rotated90Ref.current = rotated90;
  const controlsRef = useRef<OrbitControls | null>(null);
  const triggerResizeRef = useRef<(() => void) | null>(null);

  const shortOwnerName = playerName.split(' ')[0] || playerName || 'ฉัน';

  const playerRadarPropRef = useRef<React.MutableRefObject<PlayerRadarTelemetry> | undefined>(
    playerRadarRef
  );
  playerRadarPropRef.current = playerRadarRef;

  // Latest callbacks & mutable states read directly inside RAF without re-creating scene
  const callbacksRef = useRef({
    onSelectLandmark,
    onSelectResidentHouse,
    onNearbyLandmarkChange,
    onNearbyResidentChange,
    onReachDeliveryTarget,
    onPaintRoadStroke,
    onPlaceTownProp,
    onInvalidPlacement,
    onSelectPlacedItem,
    onToggleVehicleRide,
    onSelectTreasureChest,
    onCollectVolunteerLitter,
    onCalmTrafficGhost,
    onAutoQualityDowngrade,
    onNearbyChestChange,
    onNearbyLitterChange,
    onCollectRushCoin,
    onJumpPadBounce,
  });
  callbacksRef.current = {
    onSelectLandmark,
    onSelectResidentHouse,
    onNearbyLandmarkChange,
    onNearbyResidentChange,
    onReachDeliveryTarget,
    onPaintRoadStroke,
    onPlaceTownProp,
    onInvalidPlacement,
    onSelectPlacedItem,
    onToggleVehicleRide,
    onSelectTreasureChest,
    onCollectVolunteerLitter,
    onCalmTrafficGhost,
    onAutoQualityDowngrade,
    onNearbyChestChange,
    onNearbyLitterChange,
    onCollectRushCoin,
    onJumpPadBounce,
  };
  const calmedGhostIdsRef = useRef<Set<string>>(new Set(cityState.calmedGhostIdsToday || []));
  calmedGhostIdsRef.current = new Set(cityState.calmedGhostIdsToday || []);
  const pendingGhostIdsRef = useRef<Set<string>>(new Set());
  for (const ghostId of calmedGhostIdsRef.current) {
    pendingGhostIdsRef.current.delete(ghostId);
  }
  const collectedRushIdsKey = collectedRushIds.join(',');
  const collectedRushIdsRef = useRef<string[]>(collectedRushIds);
  collectedRushIdsRef.current = collectedRushIds;
  const pendingRushIdsRef = useRef<Set<string>>(new Set());
  for (const rushId of collectedRushIds) {
    pendingRushIdsRef.current.delete(rushId);
  }

  const effectiveTownLayout = townLayout || cityState.townLayout;
  const builderConfigRef = useRef<{
    interactionMode: TownInteractionMode;
    activeBlueprintId: TownBuildingBlueprintId;
    placementRotationY: number;
    placedItems: TownPlacedItem[];
  }>({
    interactionMode,
    activeBlueprintId,
    placementRotationY,
    placedItems: effectiveTownLayout?.placedItems || [],
  });
  builderConfigRef.current = {
    interactionMode,
    activeBlueprintId,
    placementRotationY,
    placedItems: effectiveTownLayout?.placedItems || [],
  };

  const threatSimRef = useRef<{
    hasScam: boolean;
    hasThief: boolean;
    highAlert: boolean;
  }>({
    hasScam: Boolean(cityState.activeScam || cityState.activeMultiStepScam),
    hasThief: Boolean(cityState.activeThief),
    highAlert: Boolean(cityState.activeThief || (cityState.denHeat || 0) >= 65 || cityState.jailDaysRemaining > 0),
  });
  threatSimRef.current = {
    hasScam: Boolean(cityState.activeScam || cityState.activeMultiStepScam),
    hasThief: Boolean(cityState.activeThief),
    highAlert: Boolean(cityState.activeThief || (cityState.denHeat || 0) >= 65 || cityState.jailDaysRemaining > 0),
  };

  const simEnvRef = useRef<{
    timeOfDay: CityTimeOfDay;
    weather: CityWeatherId;
    speedMult: number;
  }>({
    timeOfDay: cityState.timeOfDay || 'morning',
    weather: cityState.weather || 'clear',
    speedMult:
      ridingVehicle && cityState.vehicleId !== 'walk'
        ? getVehicleSpeedMultiplier(cityState.vehicleId)
        : 1.0,
  });
  simEnvRef.current = {
    timeOfDay: cityState.timeOfDay || 'morning',
    weather: cityState.weather || 'clear',
    speedMult:
      ridingVehicle && cityState.vehicleId !== 'walk'
        ? getVehicleSpeedMultiplier(cityState.vehicleId)
        : 1.0,
  };

  // Camera glide + walk-to-point state shared cleanly with Scene effect
  const warpCommandRef = useRef<WarpTargetCommand | null>(null);
  const walkToRef = useRef<{ x: number; z: number } | null>(null);
  const playerPosRef = useRef<{ x: number; z: number; yaw: number }>({
    x: 0,
    z: 8,
    yaw: 0,
  });

  // Trigger camera + avatar glide when quick warp is requested
  const lastWarpNonceRef = useRef<number>(0);
  useEffect(() => {
    if (warpTarget && warpTarget.nonce !== lastWarpNonceRef.current) {
      lastWarpNonceRef.current = warpTarget.nonce;
      warpCommandRef.current = warpTarget;
      walkToRef.current = { x: warpTarget.x, z: warpTarget.z };
    }
  }, [warpTarget]);

  const lastCameraPresetRef = useRef<'diorama' | 'follow'>(cameraPreset);
  useEffect(() => {
    if (cameraPreset !== lastCameraPresetRef.current) {
      lastCameraPresetRef.current = cameraPreset;
      if (cameraPreset === 'diorama') {
        warpCommandRef.current = {
          x: playerPosRef.current.x,
          z: playerPosRef.current.z,
          focusX: 0,
          focusZ: 3,
          cameraOffsetX: 28,
          cameraOffsetY: 30,
          cameraOffsetZ: 36,
          nonce: Date.now(),
        };
      } else {
        warpCommandRef.current = {
          x: playerPosRef.current.x,
          z: playerPosRef.current.z,
          focusX: playerPosRef.current.x,
          focusZ: playerPosRef.current.z,
          cameraOffsetX: 7,
          cameraOffsetY: 11,
          cameraOffsetZ: 12,
          nonce: Date.now(),
        };
      }
    }
  }, [cameraPreset]);

  const cameraPresetRef = useRef<'diorama' | 'follow'>(cameraPreset);
  cameraPresetRef.current = cameraPreset;

  const rotateStepCommandRef = useRef<{ dir: -1 | 1; nonce: number } | null>(null);
  const lastRotateNonceRef = useRef<number>(0);
  useEffect(() => {
    if (cameraRotateCommand && cameraRotateCommand.nonce !== lastRotateNonceRef.current) {
      lastRotateNonceRef.current = cameraRotateCommand.nonce;
      rotateStepCommandRef.current = cameraRotateCommand;
    }
  }, [cameraRotateCommand]);

  const arcadeInputRef = useRef<{
    pendingJump: boolean;
    pendingBoost: boolean;
    pendingFirework: boolean;
  }>({
    pendingJump: false,
    pendingBoost: false,
    pendingFirework: false,
  });
  const lastJumpNonceRef = useRef<number>(jumpNonce);
  useEffect(() => {
    if (jumpNonce > 0 && jumpNonce !== lastJumpNonceRef.current) {
      lastJumpNonceRef.current = jumpNonce;
      arcadeInputRef.current.pendingJump = true;
    }
  }, [jumpNonce]);

  const lastBoostNonceRef = useRef<number>(boostNonce);
  useEffect(() => {
    if (boostNonce > 0 && boostNonce !== lastBoostNonceRef.current) {
      lastBoostNonceRef.current = boostNonce;
      arcadeInputRef.current.pendingBoost = true;
    }
  }, [boostNonce]);

  const lastFireworkNonceRef = useRef<number>(fireworkNonce);
  useEffect(() => {
    if (fireworkNonce > 0 && fireworkNonce !== lastFireworkNonceRef.current) {
      lastFireworkNonceRef.current = fireworkNonce;
      arcadeInputRef.current.pendingFirework = true;
    }
  }, [fireworkNonce]);

  const checkedInStudents = useMemo(
    () => deriveCheckedInStudentProfiles(students, attendance, { maxAgents: 14 }),
    [students, attendance]
  );

  const cityWaypoints = useMemo<BuildingWaypoint[]>(() => {
    const base: BuildingWaypoint[] = ISLAND_LANDMARKS.map((lm) => ({
      id: `lm-${lm.id}`,
      nameTh: lm.shortNameTh,
      x: lm.enterX,
      z: lm.enterZ,
      preferredAnimation:
        lm.id === 'gardens'
          ? 'garden'
          : lm.id === 'library'
            ? 'read'
            : lm.id === 'arcade' || lm.id === 'community'
              ? 'cheer'
              : lm.id === 'hospital' || lm.id === 'temple'
                ? 'exercise'
                : 'study',
    }));
    const customItems = effectiveTownLayout?.placedItems || [];
    for (let i = 0; i < customItems.length && i < 8; i++) {
      const item = customItems[i];
      base.push({
        id: `custom-${item.id}`,
        nameTh: 'อาคารในเมือง',
        x: item.x,
        z: item.z + 2.1,
        preferredAnimation:
          item.blueprintId === 'flower_plaza' || item.blueprintId === 'voxel_tree'
            ? 'garden'
            : item.blueprintId === 'bakery_cafe' || item.blueprintId === 'park_bench'
              ? 'read'
              : 'study',
      });
    }
    return base;
  }, [effectiveTownLayout?.placedItems]);

  const checkedInStudentsRef = useRef<CheckedInStudentProfile[]>(checkedInStudents);
  checkedInStudentsRef.current = checkedInStudents;
  const cityWaypointsRef = useRef<BuildingWaypoint[]>(cityWaypoints);
  cityWaypointsRef.current = cityWaypoints;

  // Dynamic rig & custom Town-to-City builder layer rebuild handles
  const dynamicRigRef = useRef<{
    rebuildPlayer: (
      shirtHex: string,
      vehicleId: LifeCityState['vehicleId'],
      petId: LifeCityState['petId'],
      nextWardrobe?: AvatarWardrobeConfig,
      isRiding?: boolean,
      townTheme?: TownSeasonTheme
    ) => void;
    rebuildTownCustomLayer: (layout: TownLayoutState | undefined) => void;
    rebuildPlayerHouseDecor: (
      ownerName: string,
      houseColor: string,
      homeId: LifeCityState['homeId'],
      exteriorIds: ExteriorDecorId[],
      honorTier: SchoolHonorBadgeTier,
      contestRank: 1 | 2 | 3 | null
    ) => void;
    rebuildResidentHouses: (houses: TownResidentHouse[], selectedId: string | null) => void;
    rebuildSeasonDecor: (season: TownSeasonTheme) => void;
    rebuildTownTraffic: (season: TownSeasonTheme) => void;
    rebuildCitizenNpcs: (season: TownSeasonTheme) => void;
    rebuildCheckedInStudents: (profiles: CheckedInStudentProfile[], wps: BuildingWaypoint[]) => void;
    rebuildExploreActivities: (
      openedChestIds: string[],
      collectedLitterIds: string[],
      rushCollectedIds?: string[]
    ) => void;
    clearPreview: () => void;
  } | null>(null);
  const rebuildTownTrafficRef = useRef<((season: TownSeasonTheme) => void) | null>(null);

  const careerHex = CAREER_DEF_MAP[cityState.careerId]?.accentColor || '#4f46e5';
  const openedChestIdsKey = (cityState.openedChestIds || []).join(',');
  const collectedLitterIdsKey = (cityState.collectedLitterIds || []).join(',');
  const openedChestIdsRef = useRef<string[]>(cityState.openedChestIds || []);
  openedChestIdsRef.current = cityState.openedChestIds || [];
  const collectedLitterIdsRef = useRef<string[]>(cityState.collectedLitterIds || []);
  collectedLitterIdsRef.current = cityState.collectedLitterIds || [];

  useEffect(() => {
    dynamicRigRef.current?.rebuildPlayer(
      careerHex,
      cityState.vehicleId,
      cityState.petId,
      wardrobe,
      ridingVehicle,
      activeSeasonTheme
    );
  }, [careerHex, cityState.vehicleId, cityState.petId, wardrobe, ridingVehicle, activeSeasonTheme]);

  useEffect(() => {
    dynamicRigRef.current?.rebuildTownCustomLayer(effectiveTownLayout);
  }, [effectiveTownLayout]);

  useEffect(() => {
    dynamicRigRef.current?.rebuildPlayerHouseDecor(
      playerName,
      playerHouseColorHex,
      cityState.homeId,
      playerExteriorDecorIds,
      playerHonorBadgeTier,
      playerContestWinnerRank
    );
  }, [
    playerName,
    playerHouseColorHex,
    cityState.homeId,
    playerExteriorDecorIds,
    playerHonorBadgeTier,
    playerContestWinnerRank,
  ]);

  useEffect(() => {
    dynamicRigRef.current?.rebuildResidentHouses(residentHouses, selectedResidentId);
  }, [residentHouses, selectedResidentId, activeSeasonTheme]);

  useEffect(() => {
    dynamicRigRef.current?.rebuildSeasonDecor(activeSeasonTheme);
    dynamicRigRef.current?.rebuildTownTraffic(activeSeasonTheme);
    dynamicRigRef.current?.rebuildCitizenNpcs(activeSeasonTheme);
  }, [activeSeasonTheme]);

  useEffect(() => {
    dynamicRigRef.current?.rebuildCheckedInStudents(checkedInStudents, cityWaypoints);
  }, [checkedInStudents, cityWaypoints, activeSeasonTheme]);

  useEffect(() => {
    dynamicRigRef.current?.rebuildExploreActivities(
      openedChestIdsRef.current,
      collectedLitterIdsRef.current,
      collectedRushIdsRef.current
    );
  }, [openedChestIdsKey, collectedLitterIdsKey, collectedRushIdsKey]);

  useEffect(() => {
    if (interactionMode === 'explore' || interactionMode === 'upgrade_prop') {
      dynamicRigRef.current?.clearPreview();
    }
  }, [interactionMode, activeBlueprintId, placementRotationY]);

  useEffect(() => {
    if (!paused) {
      resumeTickRef.current?.();
    }
  }, [paused]);

  useEffect(() => {
    if (controlsRef.current) {
      controlsRef.current.enabled = !rotated90;
    }
    triggerResizeRef.current?.();
    const timer = window.setTimeout(() => triggerResizeRef.current?.(), 60);
    return () => window.clearTimeout(timer);
  }, [rotated90]);

  useEffect(() => {
    const container = hostRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const isTouchMobile =
      (typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(pointer: coarse)').matches) ||
      (typeof window !== 'undefined' && Math.min(window.innerWidth, window.innerHeight) <= 820);
    const initialQuality = isSoftwareGl ? 'eco' : qualityModeRef.current;
    const initialRenderSettings = computeMobileRendererSettings({
      qualityMode: initialQuality,
      isTouchDevice: isTouchMobile,
      isSoftwareGl,
      devicePixelRatio: typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1,
    });

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl && initialQuality === 'high',
        powerPreference: isSoftwareGl || initialQuality === 'eco' ? 'low-power' : 'high-performance',
        alpha: false,
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    const initW = container.clientWidth || 800;
    const initH = container.clientHeight || 600;
    renderer.setPixelRatio(initialRenderSettings.pixelRatio);
    renderer.setSize(initW, initH);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;
    renderer.shadowMap.enabled = initialRenderSettings.enableShadows;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const initialPalette = TIME_PALETTES[simEnvRef.current.timeOfDay];
    scene.background = new THREE.Color(initialPalette.sky);
    scene.fog = new THREE.FogExp2(initialPalette.sky, 0.0044);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.65;
    roomEnv.dispose();
    pmrem.dispose();

    // Physical atmospheric Sky shader for daylight & golden-hour realism
    const sky = new Sky();
    sky.scale.setScalar(4500);
    sky.material.uniforms['turbidity'].value = initialPalette.skyTurbidity;
    sky.material.uniforms['rayleigh'].value = initialPalette.skyRayleigh;
    sky.material.uniforms['mieCoefficient'].value = initialPalette.skyMieCoeff;
    sky.material.uniforms['mieDirectionalG'].value = initialPalette.skyMieG;
    _sunDirVec.set(...initialPalette.sunPos).normalize();
    sky.material.uniforms['sunPosition'].value.copy(_sunDirVec);
    sky.visible = initialPalette.usePhysicalSky && simEnvRef.current.weather !== 'rain';
    scene.add(sky);

    const camera = new THREE.PerspectiveCamera(
      46,
      initW / Math.max(1, initH),
      0.5,
      400
    );
    camera.position.set(18, 22, 34);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 1.2, 4);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.085;
    controls.rotateSpeed = 0.85;
    controls.zoomSpeed = 0.92;
    controls.panSpeed = 0.85;
    controls.screenSpacePanning = false;
    controls.maxPolarAngle = Math.PI * 0.45;
    controls.minPolarAngle = 0.22;
    controls.minDistance = 10;
    controls.maxDistance = 115;
    controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_PAN,
    };
    controls.enabled = !rotated90Ref.current;
    controlsRef.current = controls;
    controls.update();

    // Cancel camera auto-glide if user takes manual orbit/zoom control
    let isGlidingCamera = false;
    const onControlStart = () => {
      isGlidingCamera = false;
      warpCommandRef.current = null;
    };
    controls.addEventListener('start', onControlStart);

    // Three-point outdoor lighting (Sky/Ground Hemisphere + Crisp Shadow Sun + Cool/Warm Rim Fill)
    const hemiLight = new THREE.HemisphereLight(
      initialPalette.hemiSky,
      initialPalette.hemiGround,
      initialPalette.hemiIntensity
    );
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(
      initialPalette.sunColor,
      initialPalette.sunIntensity
    );
    sunLight.position.set(...initialPalette.sunPos);
    sunLight.castShadow = !isSoftwareGl && initialQuality === 'high';
    sunLight.shadow.mapSize.set(isSoftwareGl ? 1024 : 2048, isSoftwareGl ? 1024 : 2048);
    sunLight.shadow.camera.near = 4;
    sunLight.shadow.camera.far = 120;
    sunLight.shadow.camera.left = -38;
    sunLight.shadow.camera.right = 38;
    sunLight.shadow.camera.top = 38;
    sunLight.shadow.camera.bottom = -38;
    sunLight.shadow.bias = -0.00035;
    sunLight.shadow.normalBias = 0.028;
    scene.add(sunLight);
    scene.add(sunLight.target);

    const rimLight = new THREE.DirectionalLight(
      initialPalette.rimColor,
      initialPalette.rimIntensity
    );
    rimLight.position.set(-28, 18, -26);
    rimLight.castShadow = false;
    scene.add(rimLight);

    // Build LifeTown 3D Scenic Valley World (PBR textures + Water.js reflections + hero landmarks)
    const maxAniso = Math.min(
      initialRenderSettings.maxAnisotropy,
      renderer.capabilities.getMaxAnisotropy() || 1
    );
    const built = buildLifeTownWorld(cityState, { isSoftwareGl, maxAniso });
    scene.add(built.worldGroup);

    // Post-Processing Composer (GTAO + Bloom + OutputPass) is created ONLY in 'high' quality mode
    // so mobile / eco mode avoids heavy HalfFloat render-targets and 12-sample AO overhead.
    let composer: EffectComposer | null = null;
    let renderPass: RenderPass | null = null;
    let gtaoPass: GTAOPass | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    let outputPass: OutputPass | null = null;
    let composerTarget: THREE.WebGLRenderTarget | null = null;
    let appliedQuality = initialQuality;

    const disposeComposer = () => {
      gtaoPass?.dispose();
      bloomPass?.dispose();
      outputPass?.dispose();
      renderPass?.dispose();
      composerTarget?.dispose();
      composer?.dispose();
      composer = null;
      renderPass = null;
      gtaoPass = null;
      bloomPass = null;
      outputPass = null;
      composerTarget = null;
    };

    const ensureComposer = (w: number, h: number, pixelRatio: number) => {
      if (isSoftwareGl || composer) return;
      try {
        composerTarget = new THREE.WebGLRenderTarget(w, h, {
          type: THREE.HalfFloatType,
        });
        composer = new EffectComposer(renderer, composerTarget);
        composer.setPixelRatio(pixelRatio);
        composer.setSize(w, h);

        renderPass = new RenderPass(scene, camera);
        composer.addPass(renderPass);

        gtaoPass = new GTAOPass(scene, camera, w, h);
        gtaoPass.output = GTAOPass.OUTPUT.Default;
        gtaoPass.blendIntensity = 0.56;
        gtaoPass.updateGtaoMaterial({
          radius: 0.72,
          distanceExponent: 1.5,
          thickness: 1.15,
          samples: isTouchMobile ? 8 : 12,
        });
        composer.addPass(gtaoPass);

        bloomPass = new UnrealBloomPass(
          new THREE.Vector2(w, h),
          initialPalette.bloomStrength,
          0.38,
          0.92
        );
        composer.addPass(bloomPass);

        outputPass = new OutputPass();
        composer.addPass(outputPass);
      } catch {
        disposeComposer();
      }
    };

    if (initialRenderSettings.enablePostProcessing) {
      ensureComposer(initW, initH, initialRenderSettings.pixelRatio);
    }

    // Custom Town-to-City Player Roads & Buildings Layer
    const townCustomGroup = new THREE.Group();
    scene.add(townCustomGroup);
    let customTownTracker = new IslandAssetTracker();
    let customHitboxes: THREE.Object3D[] = [];
    let customLampMaterials: THREE.MeshStandardMaterial[] = [];

    // Live Builder Ghost Preview Group (Road stroke or Building placement preview)
    const builderPreviewGroup = new THREE.Group();
    scene.add(builderPreviewGroup);
    let builderPreviewTracker = new IslandAssetTracker();

    const clearBuilderPreview = () => {
      builderPreviewGroup.clear();
      builderPreviewTracker.dispose();
      builderPreviewTracker = new IslandAssetTracker();
    };

    const rebuildTownCustomLayer = (layout: TownLayoutState | undefined) => {
      townCustomGroup.clear();
      customTownTracker.dispose();
      customTownTracker = new IslandAssetTracker();
      customHitboxes = [];
      customLampMaterials = [];
      if (!layout) return;

      (layout.roadStrokes || []).forEach((stroke) => {
        const roadMesh = buildTownRoadStrokeMesh(customTownTracker, stroke.points, false);
        townCustomGroup.add(roadMesh);
      });

      (layout.placedItems || []).forEach((item) => {
        const itemMesh = buildPlacedTownItemMesh(customTownTracker, item, {
          lampCollector: customLampMaterials,
        });
        townCustomGroup.add(itemMesh);
        itemMesh.traverse((child) => {
          if (child.userData?.placedItemId) {
            customHitboxes.push(child);
          }
        });
      });
    };
    rebuildTownCustomLayer(effectiveTownLayout);

    // Player Main House Exterior Decor & "บ้านของ [ชื่อ]" Signpost Layer
    const playerHouseDecorGroup = new THREE.Group();
    scene.add(playerHouseDecorGroup);
    let playerHouseDecorTracker = new IslandAssetTracker();
    let playerHouseLampMaterials: THREE.MeshStandardMaterial[] = [];

    const rebuildPlayerHouseDecor = (
      ownerName: string,
      houseColor: string,
      homeId: LifeCityState['homeId'],
      exteriorIds: ExteriorDecorId[],
      honorTier: SchoolHonorBadgeTier = 'none',
      contestRank: 1 | 2 | 3 | null = null
    ) => {
      playerHouseDecorGroup.clear();
      playerHouseDecorTracker.dispose();
      playerHouseDecorTracker = new IslandAssetTracker();
      playerHouseLampMaterials = [];
      const layer = buildPlayerLifestyleExteriorLayer(playerHouseDecorTracker, {
        ownerNameTh: ownerName,
        houseColorHex: houseColor,
        homeId,
        exteriorDecorIds: exteriorIds,
        honorBadgeTier: honorTier,
        contestWinnerRank: contestRank,
        lampCollector: playerHouseLampMaterials,
      });
      playerHouseDecorGroup.add(layer);
    };
    rebuildPlayerHouseDecor(
      playerName,
      playerHouseColorHex,
      cityState.homeId,
      playerExteriorDecorIds,
      playerHonorBadgeTier,
      playerContestWinnerRank
    );

    // Town Residential Neighborhood Layer (1 Named House per Resident/Player)
    const residentHousesGroup = new THREE.Group();
    scene.add(residentHousesGroup);
    let residentHousesTracker = new IslandAssetTracker();
    let residentHitboxes: THREE.Object3D[] = [];
    let residentLampMaterials: THREE.MeshStandardMaterial[] = [];

    const rebuildResidentHouses = (houses: TownResidentHouse[], selId: string | null) => {
      residentHousesGroup.clear();
      residentHousesTracker.dispose();
      residentHousesTracker = new IslandAssetTracker();
      residentHitboxes = [];
      residentLampMaterials = [];

      houses.forEach((h) => {
        const mesh = buildResidentialHouseMesh(residentHousesTracker, h, {
          lampCollector: residentLampMaterials,
          selected: selId === h.userId,
          townTheme: activeSeasonThemeRef.current,
        });
        residentHousesGroup.add(mesh);
        mesh.traverse((child) => {
          if (child.userData?.residentHouseId) {
            residentHitboxes.push(child);
          }
        });
      });
    };
    rebuildResidentHouses(residentHousesRef.current, selectedResidentIdRef.current);

    // Thai Seasonal & School Festival 3D Town Decorations Layer
    const seasonDecorGroup = new THREE.Group();
    scene.add(seasonDecorGroup);
    let seasonDecorTracker = new IslandAssetTracker();
    let seasonLampMaterials: THREE.MeshStandardMaterial[] = [];

    const rebuildSeasonDecor = (season: TownSeasonTheme) => {
      seasonDecorGroup.clear();
      seasonDecorTracker.dispose();
      seasonDecorTracker = new IslandAssetTracker();
      seasonLampMaterials = [];
      const fullTownStyle = isTownWorldStyle(season);
      built.roadNetworkGroup.visible = !fullTownStyle;
      built.streetLampGroup.visible = !fullTownStyle;
      built.evBus.visible = false;
      built.arcadeHoloRing.visible = !fullTownStyle;
      built.arcadeBeaconCone.visible = !fullTownStyle;
      built.schoolFlagGroup.visible = !fullTownStyle;
      Object.entries(built.landmarkGroups).forEach(([landmarkId, group]) => {
        group.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            child.visible = !fullTownStyle || child.userData.landmarkId === landmarkId;
          }
        });
      });
      const layer = buildTownSeasonDecorLayer(seasonDecorTracker, season, seasonLampMaterials);
      seasonDecorGroup.add(layer);
    };
    rebuildSeasonDecor(activeSeasonThemeRef.current);

    // Build Citizen NPCs
    let npcTracker = new IslandAssetTracker();
    let npcHandles = buildCitizenNpcMeshes(
      npcTracker,
      cityState.citizens || [],
      activeSeasonThemeRef.current
    );
    npcHandles.forEach((h) => scene.add(h.root));
    const rebuildCitizenNpcs = (season: TownSeasonTheme) => {
      npcHandles.forEach((h) => scene.remove(h.root));
      npcTracker.dispose();
      npcTracker = new IslandAssetTracker();
      npcHandles = buildCitizenNpcMeshes(
        npcTracker,
        cityState.citizens || [],
        season
      );
      npcHandles.forEach((h) => scene.add(h.root));
    };

    // Checked-In Student Life Simulation Avatars
    const checkedInGroup = new THREE.Group();
    scene.add(checkedInGroup);
    let checkedInTracker = new IslandAssetTracker();
    let checkedInRigs: CheckedInStudentRigHandle[] = [];
    let checkedInAgents: StudentLifeSimAgent[] = [];

    const rebuildCheckedInStudents = (
      profiles: CheckedInStudentProfile[],
      wps: BuildingWaypoint[]
    ) => {
      checkedInGroup.clear();
      checkedInTracker.dispose();
      checkedInTracker = new IslandAssetTracker();
      checkedInRigs = [];

      const prevAgents = new Map<string, StudentLifeSimAgent>();
      checkedInAgents.forEach((a) => prevAgents.set(a.profile.studentId, a));

      const freshAgents = createStudentLifeSimAgents(profiles, wps);
      checkedInAgents = freshAgents.map((ag) => {
        const prev = prevAgents.get(ag.profile.studentId);
        return prev ? { ...prev, profile: ag.profile } : ag;
      });

      checkedInAgents.forEach((ag) => {
        const rig = buildCheckedInStudentRig(
          checkedInTracker,
          ag.profile,
          0.92,
          activeSeasonThemeRef.current
        );
        rig.root.position.set(ag.x, groundHeightAt(ag.x, ag.z), ag.z);
        rig.root.rotation.y = ag.yaw;
        checkedInGroup.add(rig.root);
        checkedInRigs.push(rig);
      });
    };
    rebuildCheckedInStudents(checkedInStudentsRef.current, cityWaypointsRef.current);

    // Build Dynamic Player Avatar + Vehicle + Pet
    let rigTracker = new IslandAssetTracker();
    let playerRig = buildPlayerAvatarRig(
      rigTracker,
      careerHex,
      cityState.vehicleId,
      cityState.petId,
      wardrobe,
      ridingVehicle,
      activeSeasonThemeRef.current
    );
    playerRig.root.position.set(
      playerPosRef.current.x,
      groundHeightAt(playerPosRef.current.x, playerPosRef.current.z),
      playerPosRef.current.z
    );
    scene.add(playerRig.root);

    // 8-Strand Treasure Chests, Volunteer Litter & Tactile Coin Rush Layers
    const exploreActivityGroup = new THREE.Group();
    scene.add(exploreActivityGroup);
    let exploreActivityTracker = new IslandAssetTracker();
    let chestHitboxes: THREE.Mesh[] = [];
    let litterHitboxes: THREE.Mesh[] = [];
    let coinRushHitboxes: THREE.Mesh[] = [];
    let chestHandles: TreasureChestHandle[] = [];
    let litterHandles: LitterMeshHandle[] = [];
    let coinRushHandles: CoinRushMeshHandle[] = [];

    const rebuildExploreActivities = (
      openedIds: string[],
      collectedIds: string[],
      rushCollectedIds: string[] = collectedRushIdsRef.current
    ) => {
      exploreActivityGroup.clear();
      exploreActivityTracker.dispose();
      exploreActivityTracker = new IslandAssetTracker();
      const chestRes = buildTreasureChestLayer(exploreActivityTracker, ISLAND_TREASURE_CHESTS, openedIds);
      const litterRes = buildVolunteerLitterLayer(exploreActivityTracker, ISLAND_LITTER_SPOTS, collectedIds);
      const coinRes = buildCoinRushLayer(exploreActivityTracker, ISLAND_COIN_RUSH_SPAWNS, rushCollectedIds);
      exploreActivityGroup.add(chestRes.group);
      exploreActivityGroup.add(litterRes.group);
      exploreActivityGroup.add(coinRes.group);
      chestHitboxes = chestRes.hitboxes;
      litterHitboxes = litterRes.hitboxes;
      coinRushHitboxes = coinRes.hitboxes;
      chestHandles = chestRes.handles;
      litterHandles = litterRes.handles;
      coinRushHandles = coinRes.handles;
    };
    rebuildExploreActivities(
      openedChestIdsRef.current,
      collectedLitterIdsRef.current,
      collectedRushIdsRef.current
    );

    dynamicRigRef.current = {
      rebuildPlayer: (
        nextShirtHex,
        nextVehicleId,
        nextPetId,
        nextWardrobe,
        nextIsRiding = true,
        nextTownTheme = activeSeasonThemeRef.current
      ) => {
        scene.remove(playerRig.root);
        rigTracker.dispose();
        rigTracker = new IslandAssetTracker();
        playerRig = buildPlayerAvatarRig(
          rigTracker,
          nextShirtHex,
          nextVehicleId,
          nextPetId,
          nextWardrobe,
          nextIsRiding,
          nextTownTheme
        );
        playerRig.root.position.set(
          playerPosRef.current.x,
          groundHeightAt(playerPosRef.current.x, playerPosRef.current.z),
          playerPosRef.current.z
        );
        playerRig.root.rotation.y = playerPosRef.current.yaw;
        scene.add(playerRig.root);
      },
      rebuildTownCustomLayer,
      rebuildPlayerHouseDecor,
      rebuildResidentHouses,
      rebuildSeasonDecor,
      rebuildTownTraffic: (season) => rebuildTownTrafficRef.current?.(season),
      rebuildCitizenNpcs,
      rebuildCheckedInStudents,
      rebuildExploreActivities,
      clearPreview: clearBuilderPreview,
    };

    // Walk destination ring indicator on ground
    const ringGeo = new THREE.RingGeometry(0.45, 0.72, 24);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: '#22d3ee',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
    });
    const walkTargetRing = new THREE.Mesh(ringGeo, ringMat);
    walkTargetRing.visible = false;
    scene.add(walkTargetRing);

    // Selection halo ring beneath selected landmark
    const selGeo = new THREE.RingGeometry(5.6, 6.2, 36);
    selGeo.rotateX(-Math.PI / 2);
    const selMat = new THREE.MeshBasicMaterial({
      color: '#facc15',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.88,
    });
    const selectRing = new THREE.Mesh(selGeo, selMat);
    selectRing.visible = false;
    scene.add(selectRing);

    // Living 3D City Crime/Patrol Actors (Police Cruiser, Fleeing Thief, Scammer NPC, Raid Beacon)
    const livingEventsTracker = new IslandAssetTracker();
    const policeCruiserGroup = new THREE.Group();
    const cruiserBodyMat = livingEventsTracker.trackMat(
      new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.35, metalness: 0.25 })
    );
    const cruiserNavyMat = livingEventsTracker.trackMat(
      new THREE.MeshStandardMaterial({ color: '#1e3a8a', roughness: 0.4, metalness: 0.3 })
    );
    const cruiserGlassMat = livingEventsTracker.trackMat(
      new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.18, metalness: 0.55 })
    );
    const wheelDarkMat = livingEventsTracker.trackMat(
      new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.85 })
    );
    const sirenRedMat = livingEventsTracker.trackMat(
      new THREE.MeshStandardMaterial({ color: '#ef4444', emissive: '#ef4444', emissiveIntensity: 0.8 })
    );
    const sirenBlueMat = livingEventsTracker.trackMat(
      new THREE.MeshStandardMaterial({ color: '#3b82f6', emissive: '#3b82f6', emissiveIntensity: 0.8 })
    );

    const chassisGeo = livingEventsTracker.trackGeo(new THREE.BoxGeometry(1.18, 0.46, 2.25));
    const chassisMesh = new THREE.Mesh(chassisGeo, cruiserBodyMat);
    chassisMesh.position.y = 0.36;
    chassisMesh.castShadow = true;
    policeCruiserGroup.add(chassisMesh);

    const hoodStripeGeo = livingEventsTracker.trackGeo(new THREE.BoxGeometry(1.2, 0.22, 0.95));
    const hoodStripe = new THREE.Mesh(hoodStripeGeo, cruiserNavyMat);
    hoodStripe.position.set(0, 0.36, 0.68);
    policeCruiserGroup.add(hoodStripe);

    const cabinGeo = livingEventsTracker.trackGeo(new THREE.BoxGeometry(1.02, 0.4, 1.12));
    const cabinMesh = new THREE.Mesh(cabinGeo, cruiserNavyMat);
    cabinMesh.position.set(0, 0.72, -0.1);
    cabinMesh.castShadow = true;
    policeCruiserGroup.add(cabinMesh);

    const glassGeo = livingEventsTracker.trackGeo(new THREE.BoxGeometry(1.05, 0.24, 0.86));
    const glassMesh = new THREE.Mesh(glassGeo, cruiserGlassMat);
    glassMesh.position.set(0, 0.74, -0.04);
    policeCruiserGroup.add(glassMesh);

    const barRedGeo = livingEventsTracker.trackGeo(new THREE.BoxGeometry(0.36, 0.14, 0.24));
    const barRed = new THREE.Mesh(barRedGeo, sirenRedMat);
    barRed.position.set(-0.22, 0.99, -0.1);
    policeCruiserGroup.add(barRed);

    const barBlue = new THREE.Mesh(barRedGeo, sirenBlueMat);
    barBlue.position.set(0.22, 0.99, -0.1);
    policeCruiserGroup.add(barBlue);

    const cruiserWheelGeo = livingEventsTracker.trackGeo(new THREE.CylinderGeometry(0.22, 0.22, 0.16, 14));
    cruiserWheelGeo.rotateZ(Math.PI / 2);
    const wheelOffsets: Array<[number, number, number]> = [
      [-0.58, 0.22, 0.7],
      [0.58, 0.22, 0.7],
      [-0.58, 0.22, -0.7],
      [0.58, 0.22, -0.7],
    ];
    for (let i = 0; i < wheelOffsets.length; i++) {
      const wMesh = new THREE.Mesh(cruiserWheelGeo, wheelDarkMat);
      wMesh.position.set(wheelOffsets[i][0], wheelOffsets[i][1], wheelOffsets[i][2]);
      policeCruiserGroup.add(wMesh);
    }
    scene.add(policeCruiserGroup);

    const themedTrafficGroup = new THREE.Group();
    scene.add(themedTrafficGroup);
    let themedTrafficTracker = new IslandAssetTracker();
    let themedTrafficGhosts: Array<ReturnType<typeof buildTownThemeTrafficGhost>> = [];
    const rebuildTownTraffic = (season: TownSeasonTheme) => {
      themedTrafficGroup.clear();
      themedTrafficTracker.dispose();
      themedTrafficTracker = new IslandAssetTracker();
      themedTrafficGhosts = [];
      themedTrafficGroup.visible = true;
      built.evBus.visible = false;
      policeCruiserGroup.visible = false;

      for (const kind of ['shuttle', 'patrol'] as const) {
        const ghost = buildTownThemeTrafficGhost(themedTrafficTracker, season, kind);
        themedTrafficGroup.add(ghost.group);
        themedTrafficGhosts.push(ghost);
      }
      themedTrafficGhosts.forEach(({ id, group }) => {
        group.visible = !calmedGhostIdsRef.current.has(id);
      });
    };
    rebuildTownTrafficRef.current = rebuildTownTraffic;
    rebuildTownTraffic(activeSeasonThemeRef.current);

    // Fleeing Thief 3D Avatar
    const thiefGroup = new THREE.Group();
    const thiefSuitMat = livingEventsTracker.trackMat(new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.75 }));
    const thiefMaskMat = livingEventsTracker.trackMat(new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.7 }));
    const thiefSackMat = livingEventsTracker.trackMat(new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.85 }));
    const thiefBody = new THREE.Mesh(livingEventsTracker.trackGeo(new THREE.BoxGeometry(0.56, 0.72, 0.34)), thiefSuitMat);
    thiefBody.position.y = 0.86;
    thiefBody.castShadow = true;
    thiefGroup.add(thiefBody);
    const thiefHead = new THREE.Mesh(livingEventsTracker.trackGeo(new THREE.SphereGeometry(0.24, 12, 12)), thiefMaskMat);
    thiefHead.position.y = 1.44;
    thiefGroup.add(thiefHead);
    const thiefSack = new THREE.Mesh(livingEventsTracker.trackGeo(new THREE.DodecahedronGeometry(0.26, 0)), thiefSackMat);
    thiefSack.position.set(0, 0.96, -0.26);
    thiefGroup.add(thiefSack);
    const thiefLegGeo = livingEventsTracker.trackGeo(new THREE.BoxGeometry(0.18, 0.5, 0.2));
    const thiefLeftLeg = new THREE.Mesh(thiefLegGeo, thiefMaskMat);
    thiefLeftLeg.position.set(-0.14, 0.26, 0);
    const thiefRightLeg = new THREE.Mesh(thiefLegGeo, thiefMaskMat);
    thiefRightLeg.position.set(0.14, 0.26, 0);
    thiefGroup.add(thiefLeftLeg, thiefRightLeg);
    thiefGroup.visible = false;
    scene.add(thiefGroup);

    // Shady Scammer NPC near Market
    const scammerGroup = new THREE.Group();
    const scamCoatMat = livingEventsTracker.trackMat(new THREE.MeshStandardMaterial({ color: '#6b21a8', roughness: 0.5 }));
    const scamSkinMat = livingEventsTracker.trackMat(new THREE.MeshStandardMaterial({ color: '#f1c27d', roughness: 0.6 }));
    const scamHaloMat = livingEventsTracker.trackMat(
      new THREE.MeshBasicMaterial({ color: '#f59e0b', transparent: true, opacity: 0.75, side: THREE.DoubleSide })
    );
    const scamBody = new THREE.Mesh(livingEventsTracker.trackGeo(new THREE.CylinderGeometry(0.24, 0.34, 0.95, 10)), scamCoatMat);
    scamBody.position.y = 0.68;
    scamBody.castShadow = true;
    scammerGroup.add(scamBody);
    const scamHead = new THREE.Mesh(livingEventsTracker.trackGeo(new THREE.SphereGeometry(0.23, 12, 12)), scamSkinMat);
    scamHead.position.y = 1.38;
    scammerGroup.add(scamHead);
    const scamShades = new THREE.Mesh(livingEventsTracker.trackGeo(new THREE.BoxGeometry(0.32, 0.1, 0.14)), wheelDarkMat);
    scamShades.position.set(0, 1.41, 0.18);
    scammerGroup.add(scamShades);
    const scamHaloGeo = livingEventsTracker.trackGeo(new THREE.RingGeometry(0.55, 0.85, 24));
    scamHaloGeo.rotateX(-Math.PI / 2);
    const scamHalo = new THREE.Mesh(scamHaloGeo, scamHaloMat);
    scamHalo.position.y = 0.12;
    scammerGroup.add(scamHalo);
    scammerGroup.visible = false;
    scene.add(scammerGroup);

    // Police Raid Alert Beacon around Police Precinct
    const raidBeaconMat = livingEventsTracker.trackMat(
      new THREE.MeshBasicMaterial({ color: '#ef4444', transparent: true, opacity: 0.65, side: THREE.DoubleSide })
    );
    const raidBeaconGeo = livingEventsTracker.trackGeo(new THREE.RingGeometry(4.2, 4.9, 32));
    raidBeaconGeo.rotateX(-Math.PI / 2);
    const raidBeacon = new THREE.Mesh(raidBeaconGeo, raidBeaconMat);
    raidBeacon.visible = false;
    scene.add(raidBeacon);

    // Real-time 3D Delivery / Patrol Mission Target Beacon
    const deliveryBeaconGroup = new THREE.Group();
    const deliveryRingGeo = livingEventsTracker.trackGeo(new THREE.RingGeometry(1.5, 2.0, 28));
    deliveryRingGeo.rotateX(-Math.PI / 2);
    const deliveryRingMat = livingEventsTracker.trackMat(
      new THREE.MeshBasicMaterial({ color: '#10b981', transparent: true, opacity: 0.85, side: THREE.DoubleSide })
    );
    const deliveryRing = new THREE.Mesh(deliveryRingGeo, deliveryRingMat);
    deliveryRing.position.y = 0.14;
    deliveryBeaconGroup.add(deliveryRing);

    const deliveryBeamMat = livingEventsTracker.trackMat(
      new THREE.MeshBasicMaterial({ color: '#34d399', transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false })
    );
    const deliveryBeam = new THREE.Mesh(
      livingEventsTracker.trackGeo(new THREE.CylinderGeometry(0.95, 1.35, 7.2, 16, 1, true)),
      deliveryBeamMat
    );
    deliveryBeam.position.y = 3.7;
    deliveryBeaconGroup.add(deliveryBeam);

    const deliveryParcelMat = livingEventsTracker.trackMat(
      new THREE.MeshStandardMaterial({ color: '#f59e0b', emissive: '#d97706', emissiveIntensity: 0.5, roughness: 0.3 })
    );
    const deliveryParcel = new THREE.Mesh(
      livingEventsTracker.trackGeo(new THREE.BoxGeometry(0.9, 0.9, 0.9)),
      deliveryParcelMat
    );
    deliveryParcel.position.y = 2.0;
    deliveryParcel.castShadow = true;
    deliveryBeaconGroup.add(deliveryParcel);

    const deliveryRibbonMat = livingEventsTracker.trackMat(
      new THREE.MeshStandardMaterial({ color: '#ec4899', emissive: '#db2777', emissiveIntensity: 0.4, roughness: 0.35 })
    );
    const ribbonA = new THREE.Mesh(livingEventsTracker.trackGeo(new THREE.BoxGeometry(0.96, 0.18, 0.22)), deliveryRibbonMat);
    ribbonA.position.y = 2.0;
    deliveryBeaconGroup.add(ribbonA);
    deliveryBeaconGroup.visible = false;
    scene.add(deliveryBeaconGroup);

    // Bouncy Jump Pads & Zero-GC Pre-allocated 3D Burst Particle Pool
    const jumpPadRes = buildJumpPadLayer(livingEventsTracker);
    scene.add(jumpPadRes.group);
    const jumpPadHandles: JumpPadMeshHandle[] = jumpPadRes.handles;
    const burstPool = createBurstParticlePool(livingEventsTracker);
    scene.add(burstPool.group);

    // Keyboard WASD / Arrow / Arcade Jump & Boost state
    const pressedKeys = new Set<string>();
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'v' || e.key === 'V') {
        callbacksRef.current.onToggleVehicleRide?.();
        return;
      }
      if (e.code === 'Space' || e.key === ' ') {
        e.preventDefault();
        arcadeInputRef.current.pendingJump = true;
        return;
      }
      if (e.key === 'Shift') {
        arcadeInputRef.current.pendingBoost = true;
        return;
      }
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'w', 'W', 'a', 'A', 's', 'S', 'd', 'D'].includes(e.key)) {
        pressedKeys.add(e.key.toLowerCase());
        walkToRef.current = null;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      pressedKeys.delete(e.key.toLowerCase());
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    // Pointer Raycast: Mode-aware Explore / Road Paint / Prop Place / Building Upgrade
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };
    let hoveredLandmark: IslandLandmarkId | null = null;
    let isPaintingRoad = false;
    let roadStrokePoints: Array<{ x: number; z: number }> = [];

    const getNdc = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      const mapped = mapPointerToNdc(clientX, clientY, rect, rotated90Ref.current);
      pointerNdc.x = mapped.x;
      pointerNdc.y = mapped.y;
    };

    const raycastTerrainPoint = (clientX: number, clientY: number): { x: number; y: number; z: number } | null => {
      getNdc(clientX, clientY);
      raycaster.setFromCamera(pointerNdc, camera);
      const groundHits = raycaster.intersectObject(built.worldGroup, true);
      for (let i = 0; i < groundHits.length; i++) {
        const pt = groundHits[i].point;
        if (pt.y > -0.25 && Math.abs(pt.x) <= 62 && Math.abs(pt.z) <= 62) {
          return { x: pt.x, y: pt.y, z: pt.z };
        }
      }
      return null;
    };

    const getPropPlacementIssue = (x: number, z: number): string | null => {
      const h = groundHeightAt(x, z);
      if (h < 0.08) return 'ไม่สามารถวางบนพื้นน้ำได้ กรุณาเลือกบนพื้นหญ้าหรือลานดิน';
      if (Math.abs(z - canalCenterZAtX(x)) < 4.1) {
        return 'พื้นที่ชิดคลองกลางเมืองเกินไป กรุณาขยับออกห่างจากคลองอีกนิด';
      }
      for (let i = 0; i < ISLAND_LANDMARKS.length; i++) {
        const lm = ISLAND_LANDMARKS[i];
        if (Math.hypot(x - lm.x, z - lm.z) < 5.0) {
          return `ชิดอาคารหลัก "${lm.shortNameTh}" เกินไป ขยับออกอีกนิดนะ`;
        }
      }
      for (let i = 0; i < residentHousesRef.current.length; i++) {
        const rh = residentHousesRef.current[i];
        if (Math.hypot(x - rh.plotX, z - rh.plotZ) < 4.5) {
          return `ชิดบ้านของ ${rh.shortNameTh} เกินไป ขยับออกอีกนิดนะ`;
        }
      }
      const activeBp = TOWN_BUILDING_BLUEPRINTS.find(
        (b) => b.id === builderConfigRef.current.activeBlueprintId
      );
      const minClearance = Math.max(1.2, (activeBp?.footprintRadius ?? 2.0) * 0.72);
      const existing = builderConfigRef.current.placedItems;
      for (let i = 0; i < existing.length; i++) {
        if (Math.hypot(existing[i].x - x, existing[i].z - z) < minClearance) {
          return 'พื้นที่ตรงนี้ชิดกับสิ่งปลูกสร้างอื่นเกินไป ขยับออกอีกนิดนะ';
        }
      }
      return null;
    };

    const isValidPropSpot = (x: number, z: number): boolean => getPropPlacementIssue(x, z) === null;

    const activePointers = new Set<number>();
    const pointerCoords = new Map<number, { x: number; y: number }>();
    let wasMultiTouch = false;

    const onPointerDown = (e: PointerEvent) => {
      activePointers.add(e.pointerId);
      pointerCoords.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (activePointers.size > 1) {
        wasMultiTouch = true;
      } else {
        wasMultiTouch = false;
      }
      pointerDownPos = { x: e.clientX, y: e.clientY };
      if (builderConfigRef.current.interactionMode === 'paint_road' && e.button === 0 && activePointers.size === 1) {
        const pt = raycastTerrainPoint(e.clientX, e.clientY);
        if (pt) {
          const clamped = clampToIsland(pt.x, pt.z);
          isPaintingRoad = true;
          controls.enabled = false;
          roadStrokePoints = [clamped];
          clearBuilderPreview();
          builderPreviewGroup.add(buildTownRoadStrokeMesh(builderPreviewTracker, roadStrokePoints, true));
        }
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const mode = builderConfigRef.current.interactionMode;
      const prevPt = pointerCoords.get(e.pointerId);
      if (prevPt) {
        if (rotated90Ref.current && !isPaintingRoad) {
          if (pointerCoords.size === 1) {
            const { dx, dy } = mapPointerDelta(e.clientX - prevPt.x, e.clientY - prevPt.y, true);
            if (Math.hypot(dx, dy) > 2) {
              isGlidingCamera = false;
              warpCommandRef.current = null;
            }
            const viewH = Math.max(200, container.clientHeight || 400);
            const rotScale = (2 * Math.PI * controls.rotateSpeed) / viewH;
            _orbitOffset.copy(camera.position).sub(controls.target);
            _orbitSpherical.setFromVector3(_orbitOffset);
            _orbitSpherical.theta -= dx * rotScale;
            _orbitSpherical.phi = THREE.MathUtils.clamp(
              _orbitSpherical.phi - dy * rotScale,
              controls.minPolarAngle,
              controls.maxPolarAngle
            );
            _orbitOffset.setFromSpherical(_orbitSpherical);
            camera.position.copy(controls.target).add(_orbitOffset);
            camera.lookAt(controls.target);
          } else if (pointerCoords.size === 2) {
            let otherPt: { x: number; y: number } | null = null;
            pointerCoords.forEach((val, id) => {
              if (id !== e.pointerId) otherPt = val;
            });
            if (otherPt) {
              const prevDist = Math.hypot(prevPt.x - (otherPt as { x: number; y: number }).x, prevPt.y - (otherPt as { x: number; y: number }).y);
              const currDist = Math.hypot(e.clientX - (otherPt as { x: number; y: number }).x, e.clientY - (otherPt as { x: number; y: number }).y);
              if (prevDist > 8 && currDist > 8) {
                isGlidingCamera = false;
                warpCommandRef.current = null;
                const zoomFactor = prevDist / currDist;
                _orbitOffset.copy(camera.position).sub(controls.target);
                const nextLen = THREE.MathUtils.clamp(
                  _orbitOffset.length() * Math.pow(zoomFactor, controls.zoomSpeed),
                  controls.minDistance,
                  controls.maxDistance
                );
                _orbitOffset.setLength(nextLen);
                camera.position.copy(controls.target).add(_orbitOffset);
                camera.lookAt(controls.target);
              }
            }
          }
        }
        pointerCoords.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }

      if (mode === 'paint_road') {
        renderer.domElement.style.cursor = 'crosshair';
        if (isPaintingRoad) {
          const pt = raycastTerrainPoint(e.clientX, e.clientY);
          if (pt) {
            const clamped = clampToIsland(pt.x, pt.z);
            const last = roadStrokePoints[roadStrokePoints.length - 1];
            if (last && Math.hypot(clamped.x - last.x, clamped.z - last.z) >= 0.9 && roadStrokePoints.length < 28) {
              roadStrokePoints.push(clamped);
              clearBuilderPreview();
              builderPreviewGroup.add(buildTownRoadStrokeMesh(builderPreviewTracker, roadStrokePoints, true));
            }
          }
        }
        return;
      }

      if (mode === 'place_prop') {
        const pt = raycastTerrainPoint(e.clientX, e.clientY);
        clearBuilderPreview();
        if (pt) {
          const clamped = clampToIsland(pt.x, pt.z);
          const valid = isValidPropSpot(clamped.x, clamped.z);
          renderer.domElement.style.cursor = valid ? 'copy' : 'not-allowed';
          builderPreviewGroup.add(
            buildPlacedTownItemMesh(
              builderPreviewTracker,
              {
                id: 'preview',
                blueprintId: builderConfigRef.current.activeBlueprintId,
                x: clamped.x,
                z: clamped.z,
                rotY: builderConfigRef.current.placementRotationY,
                level: 1,
              },
              { preview: true, valid }
            )
          );
        } else {
          renderer.domElement.style.cursor = 'grab';
        }
        return;
      }

      if (mode === 'upgrade_prop') {
        getNdc(e.clientX, e.clientY);
        raycaster.setFromCamera(pointerNdc, camera);
        const hits = raycaster.intersectObjects(customHitboxes, false);
        renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
        return;
      }

      // Explore mode
      getNdc(e.clientX, e.clientY);
      raycaster.setFromCamera(pointerNdc, camera);
      const chestHoverHits = raycaster.intersectObjects(chestHitboxes, false);
      const litterHoverHits = chestHoverHits.length === 0 ? raycaster.intersectObjects(litterHitboxes, false) : [];
      const hits =
        chestHoverHits.length === 0 && litterHoverHits.length === 0
          ? raycaster.intersectObjects(built.landmarkHitboxes, false)
          : [];
      const hitId = (hits[0]?.object?.userData?.landmarkId as IslandLandmarkId | undefined) || null;
      const residentHits =
        !hitId && chestHoverHits.length === 0 && litterHoverHits.length === 0
          ? raycaster.intersectObjects(residentHitboxes, false)
          : [];
      const propHits =
        !hitId && residentHits.length === 0 && chestHoverHits.length === 0 && litterHoverHits.length === 0
          ? raycaster.intersectObjects(customHitboxes, false)
          : [];
      if (hitId !== hoveredLandmark) {
        hoveredLandmark = hitId;
      }
      renderer.domElement.style.cursor =
        chestHoverHits.length > 0 ||
        litterHoverHits.length > 0 ||
        hitId ||
        residentHits.length > 0 ||
        propHits.length > 0
          ? 'pointer'
          : 'grab';
    };

    const finishRoadStroke = (e?: PointerEvent) => {
      if (e) {
        activePointers.delete(e.pointerId);
        pointerCoords.delete(e.pointerId);
      } else {
        activePointers.clear();
        pointerCoords.clear();
      }
      if (!isPaintingRoad) return;
      isPaintingRoad = false;
      controls.enabled = !rotated90Ref.current;
      clearBuilderPreview();
      if (roadStrokePoints.length >= 2) {
        callbacksRef.current.onPaintRoadStroke?.([...roadStrokePoints]);
      }
      roadStrokePoints = [];
    };

    const onPointerUp = (e: PointerEvent) => {
      const multiTouchGesture = wasMultiTouch || activePointers.size > 1;
      activePointers.delete(e.pointerId);
      pointerCoords.delete(e.pointerId);
      if (activePointers.size === 0) {
        wasMultiTouch = false;
      }
      const mode = builderConfigRef.current.interactionMode;
      if (mode === 'paint_road') {
        finishRoadStroke(e);
        return;
      }

      if (multiTouchGesture) return; // Ignore pinch-zoom / two-finger touch gestures

      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dist > 7) return; // User dragged to orbit camera

      if (mode === 'place_prop') {
        const pt = raycastTerrainPoint(e.clientX, e.clientY);
        if (pt) {
          const clamped = clampToIsland(pt.x, pt.z);
          const issue = getPropPlacementIssue(clamped.x, clamped.z);
          if (!issue) {
            callbacksRef.current.onPlaceTownProp?.(
              Number(clamped.x.toFixed(2)),
              Number(clamped.z.toFixed(2)),
              builderConfigRef.current.placementRotationY
            );
          } else {
            callbacksRef.current.onInvalidPlacement?.(issue);
          }
        }
        return;
      }

      getNdc(e.clientX, e.clientY);
      raycaster.setFromCamera(pointerNdc, camera);

      if (mode === 'upgrade_prop') {
        const propHits = raycaster.intersectObjects(customHitboxes, false);
        const placedId = propHits[0]?.object?.userData?.placedItemId as string | undefined;
        if (placedId) {
          callbacksRef.current.onSelectPlacedItem?.(placedId);
        }
        return;
      }

      const chestHits = raycaster.intersectObjects(chestHitboxes, false);
      if (chestHits.length > 0) {
        const chestId = chestHits[0].object.userData.treasureChestId as string | undefined;
        if (chestId) {
          const chestDef = ISLAND_TREASURE_CHESTS.find((c) => c.id === chestId);
          if (chestDef) {
            walkToRef.current = { x: chestDef.x, z: chestDef.z + 2.1 };
          }
          callbacksRef.current.onSelectTreasureChest?.(chestId);
          return;
        }
      }

      const rushHits = raycaster.intersectObjects(coinRushHitboxes, false);
      if (rushHits.length > 0) {
        const rushId = rushHits[0].object.userData.rushCoinId as string | undefined;
        if (rushId) {
          const spawnDef = ISLAND_COIN_RUSH_SPAWNS.find((s) => s.id === rushId);
          if (spawnDef) {
            walkToRef.current = { x: spawnDef.x, z: spawnDef.z };
            const d = Math.hypot(playerPosRef.current.x - spawnDef.x, playerPosRef.current.z - spawnDef.z);
            if (d <= 3.2 && !pendingRushIdsRef.current.has(rushId)) {
              pendingRushIdsRef.current.add(rushId);
              callbacksRef.current.onCollectRushCoin?.(rushId);
            }
          }
          return;
        }
      }

      const litterHits = raycaster.intersectObjects(litterHitboxes, false);
      if (litterHits.length > 0) {
        const litterId = litterHits[0].object.userData.litterId as string | undefined;
        if (litterId) {
          const litterDef = ISLAND_LITTER_SPOTS.find((l) => l.id === litterId);
          if (litterDef) {
            walkToRef.current = { x: litterDef.x, z: litterDef.z };
          }
          callbacksRef.current.onCollectVolunteerLitter?.(litterId);
          return;
        }
      }

      const buildingHits = raycaster.intersectObjects(built.landmarkHitboxes, false);
      if (buildingHits.length > 0) {
        const hitId = buildingHits[0].object.userData.landmarkId as IslandLandmarkId | undefined;
        if (hitId) {
          const lm = LANDMARK_MAP[hitId];
          walkToRef.current = { x: lm.enterX, z: lm.enterZ };
          warpCommandRef.current = {
            x: lm.enterX,
            z: lm.enterZ,
            focusX: lm.x,
            focusZ: lm.z,
            nonce: Date.now(),
          };
          callbacksRef.current.onSelectLandmark(hitId);
          return;
        }
      }

      const residentHits = raycaster.intersectObjects(residentHitboxes, false);
      if (residentHits.length > 0) {
        const residentId = residentHits[0].object.userData.residentHouseId as string | undefined;
        const house = residentId
          ? residentHousesRef.current.find((h) => h.userId === residentId)
          : undefined;
        if (house && callbacksRef.current.onSelectResidentHouse) {
          walkToRef.current = { x: house.plotX, z: house.plotZ + 3.6 };
          warpCommandRef.current = {
            x: house.plotX,
            z: house.plotZ + 3.6,
            focusX: house.plotX,
            focusZ: house.plotZ,
            nonce: Date.now(),
          };
          callbacksRef.current.onSelectResidentHouse(house.userId);
          return;
        }
      }

      const propHits = raycaster.intersectObjects(customHitboxes, false);
      const placedId = propHits[0]?.object?.userData?.placedItemId as string | undefined;
      if (placedId && callbacksRef.current.onSelectPlacedItem) {
        callbacksRef.current.onSelectPlacedItem(placedId);
        return;
      }

      // Intersect valley terrain to walk directly to tapped spot
      const groundHits = raycaster.intersectObject(built.worldGroup, true);
      for (let i = 0; i < groundHits.length; i++) {
        const pt = groundHits[i].point;
        if (pt.y > -0.25) {
          const clamped = clampToIsland(pt.x, pt.z);
          walkToRef.current = clamped;
          break;
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointercancel', finishRoadStroke);

    // ResizeObserver + Orientation listeners for crisp responsive mobile landscape adaptation
    let resizeSettleTimer: number | null = null;
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 800;
      const h = container.clientHeight || 600;
      const aspect = w / Math.max(1, h);
      const isCompactLand = w > h && h <= 560;
      const targetFov = isCompactLand && aspect > 1.7 ? 51 : 46;
      if (camera.fov !== targetFov) {
        camera.fov = targetFov;
      }
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      composer?.setSize(w, h);
      gtaoPass?.setSize(w, h);
      bloomPass?.setSize(w, h);
    };
    const handleOrientationResize = () => {
      handleResize();
      if (resizeSettleTimer !== null) window.clearTimeout(resizeSettleTimer);
      resizeSettleTimer = window.setTimeout(handleResize, 140);
    };
    triggerResizeRef.current = handleResize;
    handleResize();
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);
    window.addEventListener('orientationchange', handleOrientationResize, { passive: true });
    window.visualViewport?.addEventListener('resize', handleOrientationResize, { passive: true });

    // WebGL Context Loss handling
    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglUnavailable(true);
      recordGameTelemetry('webgl_context_lost', { phase: 'life_town_3d' });
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    // Animation loop state
    let rafId = 0;
    let disposed = false;
    let prevTime = performance.now();
    let lastStudentTagTextMs = 0;
    let lastNearbySent: IslandLandmarkId | null = null;
    let lastNearbyResidentSent: string | null = null;
    let lastNearbyChestSent: string | null = null;
    let lastNearbyLitterSent: string | null = null;
    const rawGl = renderer.getContext();
    const isWebGL2 = typeof WebGL2RenderingContext !== 'undefined' && rawGl instanceof WebGL2RenderingContext;

    const afterDraw = (nextTick: () => void) => {
      if (disposed) return;
      if (!isSoftwareGl || !isWebGL2) {
        rafId = requestAnimationFrame(nextTick);
        return;
      }
      const gl2 = rawGl as WebGL2RenderingContext;
      const sync = gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (!sync) {
        rafId = requestAnimationFrame(nextTick);
        return;
      }
      gl2.flush();
      const poll = () => {
        if (disposed) {
          gl2.deleteSync(sync);
          return;
        }
        const status = gl2.clientWaitSync(sync, 0, 0);
        if (status === gl2.ALREADY_SIGNALED || status === gl2.CONDITION_SATISFIED || status === gl2.WAIT_FAILED) {
          gl2.deleteSync(sync);
          rafId = requestAnimationFrame(nextTick);
        } else {
          setTimeout(poll, 4);
        }
      };
      setTimeout(poll, 0);
    };

    let loopRunning = true;
    let fpsSampleStartedAt = performance.now();
    let fpsSampleFrames = 0;
    let lowFpsSamples = 0;
    let requestedEcoMode = false;
    let playerAirY = 0;
    let playerVelY = 0;
    let boostUntilMs = 0;
    let lastBoostTrailMs = 0;
    const tick = () => {
      if (disposed) return;
      if (pausedRef.current || (typeof document !== 'undefined' && document.hidden)) {
        loopRunning = false;
        return;
      }
      loopRunning = true;
      const now = performance.now();
      const dt = Math.min(0.05, (now - prevTime) / 1000);
      prevTime = now;
      const tSec = now * 0.001;
      fpsSampleFrames += 1;
      if (now - fpsSampleStartedAt >= 3000) {
        const fps = Math.round((fpsSampleFrames * 1000) / Math.max(1, now - fpsSampleStartedAt));
        if (fps < 24) {
          recordGameTelemetry('low_fps', { fps, qualityMode: qualityModeRef.current });
          lowFpsSamples += 1;
          if (
            !isSoftwareGl &&
            qualityModeRef.current === 'high' &&
            lowFpsSamples >= 2 &&
            !requestedEcoMode
          ) {
            requestedEcoMode = true;
            callbacksRef.current.onAutoQualityDowngrade?.();
          }
        } else {
          lowFpsSamples = 0;
        }
        if (qualityModeRef.current === 'eco') requestedEcoMode = false;
        fpsSampleFrames = 0;
        fpsSampleStartedAt = now;
      }

      // 1. Dynamic Time of Day, Physical Sky, Rim Light & Weather Lighting
      const palette = TIME_PALETTES[simEnvRef.current.timeOfDay] || TIME_PALETTES.morning;
      const isRaining = simEnvRef.current.weather === 'rain';
      const currentQuality = isSoftwareGl ? 'eco' : qualityModeRef.current;
      const useHighQuality = currentQuality === 'high';
      if (currentQuality !== appliedQuality) {
        const nextSettings = computeMobileRendererSettings({
          qualityMode: currentQuality,
          isTouchDevice: isTouchMobile,
          isSoftwareGl,
          devicePixelRatio: typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1,
        });
        const width = container.clientWidth || 800;
        const height = container.clientHeight || 600;
        renderer.setPixelRatio(nextSettings.pixelRatio);
        renderer.setSize(width, height, false);
        renderer.shadowMap.enabled = nextSettings.enableShadows;
        sunLight.castShadow = nextSettings.enableShadows;
        if (nextSettings.enablePostProcessing) {
          ensureComposer(width, height, nextSettings.pixelRatio);
          if (composer) {
            composer.setPixelRatio(nextSettings.pixelRatio);
            composer.setSize(width, height);
          }
        } else {
          disposeComposer();
        }
        appliedQuality = currentQuality;
      }
      _skyTarget.set(palette.sky);
      _zenithTarget.set(palette.zenith);
      if (isRaining) {
        _skyTarget.lerp(_hemiGroundTarget.set('#475569'), 0.45);
        _zenithTarget.lerp(_rainTint, 0.52);
      }
      (scene.background as THREE.Color).lerp(_skyTarget, Math.min(1, dt * 3));
      const skyUniforms = built.skyDomeMat.uniforms;
      if (skyUniforms?.uHorizonColor?.value && skyUniforms?.uTopColor?.value) {
        (skyUniforms.uHorizonColor.value as THREE.Color).copy(scene.background as THREE.Color);
        (skyUniforms.uTopColor.value as THREE.Color).lerp(_zenithTarget, Math.min(1, dt * 3));
      }

      // Sync Physical Sky & Night Starfield
      sky.visible = palette.usePhysicalSky && !isRaining;
      if (sky.visible) {
        sky.material.uniforms['turbidity'].value = THREE.MathUtils.lerp(
          sky.material.uniforms['turbidity'].value,
          palette.skyTurbidity,
          dt * 2.5
        );
        sky.material.uniforms['rayleigh'].value = THREE.MathUtils.lerp(
          sky.material.uniforms['rayleigh'].value,
          palette.skyRayleigh,
          dt * 2.5
        );
        sky.material.uniforms['mieCoefficient'].value = THREE.MathUtils.lerp(
          sky.material.uniforms['mieCoefficient'].value,
          palette.skyMieCoeff,
          dt * 2.5
        );
        sky.material.uniforms['mieDirectionalG'].value = THREE.MathUtils.lerp(
          sky.material.uniforms['mieDirectionalG'].value,
          palette.skyMieG,
          dt * 2.5
        );
      }

      const starMat = built.starPoints.material as THREE.PointsMaterial;
      starMat.opacity = THREE.MathUtils.lerp(
        starMat.opacity,
        isRaining ? 0 : palette.starOpacity,
        dt * 2.5
      );
      built.starPoints.visible = starMat.opacity > 0.02;
      built.starPoints.rotation.y = tSec * 0.008;

      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.copy(scene.background as THREE.Color);
        const targetDensity = isRaining ? 0.006 : 0.0033;
        scene.fog.density = THREE.MathUtils.lerp(scene.fog.density, targetDensity, dt * 3);
      }

      hemiLight.color.lerp(_hemiSkyTarget.set(palette.hemiSky), dt * 3);
      hemiLight.groundColor.lerp(_hemiGroundTarget.set(palette.hemiGround), dt * 3);
      hemiLight.intensity = THREE.MathUtils.lerp(hemiLight.intensity, palette.hemiIntensity, dt * 3);

      // Keep crisp 2048x2048 sun shadow frustum centered near visible town camera target
      const focusX = THREE.MathUtils.clamp(controls.target.x, -42, 42);
      const focusZ = THREE.MathUtils.clamp(controls.target.z, -42, 42);
      sunLight.target.position.set(focusX, 0, focusZ);
      sunLight.color.lerp(_sunColorTarget.set(palette.sunColor), dt * 3);
      sunLight.intensity = THREE.MathUtils.lerp(
        sunLight.intensity,
        isRaining ? palette.sunIntensity * 0.58 : palette.sunIntensity,
        dt * 3
      );
      sunLight.position.x = THREE.MathUtils.lerp(sunLight.position.x, focusX + palette.sunPos[0], dt * 2.5);
      sunLight.position.y = THREE.MathUtils.lerp(sunLight.position.y, palette.sunPos[1], dt * 2.5);
      sunLight.position.z = THREE.MathUtils.lerp(sunLight.position.z, focusZ + palette.sunPos[2], dt * 2.5);

      _sunDirVec.copy(sunLight.position).sub(sunLight.target.position).normalize();
      if (sky.visible) {
        sky.material.uniforms['sunPosition'].value.copy(_sunDirVec);
      }

      rimLight.color.lerp(_rimColorTarget.set(palette.rimColor), dt * 3);
      rimLight.intensity = THREE.MathUtils.lerp(rimLight.intensity, palette.rimIntensity, dt * 3);
      renderer.toneMappingExposure = THREE.MathUtils.lerp(
        renderer.toneMappingExposure,
        isRaining ? palette.exposure * 0.92 : palette.exposure,
        dt * 2.5
      );
      if (bloomPass) {
        bloomPass.strength = THREE.MathUtils.lerp(bloomPass.strength, palette.bloomStrength, dt * 3);
      }

      for (let i = 0; i < built.lampMaterials.length; i++) {
        built.lampMaterials[i].emissiveIntensity = THREE.MathUtils.lerp(
          built.lampMaterials[i].emissiveIntensity,
          palette.emissive,
          dt * 3
        );
      }
      for (let i = 0; i < built.windowMaterials.length; i++) {
        built.windowMaterials[i].emissiveIntensity = THREE.MathUtils.lerp(
          built.windowMaterials[i].emissiveIntensity,
          palette.windowEmissive,
          dt * 3
        );
      }
      for (let i = 0; i < customLampMaterials.length; i++) {
        customLampMaterials[i].emissiveIntensity = THREE.MathUtils.lerp(
          customLampMaterials[i].emissiveIntensity,
          palette.emissive,
          dt * 3
        );
      }
      for (let i = 0; i < playerHouseLampMaterials.length; i++) {
        playerHouseLampMaterials[i].emissiveIntensity = THREE.MathUtils.lerp(
          playerHouseLampMaterials[i].emissiveIntensity,
          palette.emissive,
          dt * 3
        );
      }
      for (let i = 0; i < residentLampMaterials.length; i++) {
        residentLampMaterials[i].emissiveIntensity = THREE.MathUtils.lerp(
          residentLampMaterials[i].emissiveIntensity,
          palette.emissive,
          dt * 3
        );
      }
      for (let i = 0; i < seasonLampMaterials.length; i++) {
        seasonLampMaterials[i].emissiveIntensity = THREE.MathUtils.lerp(
          seasonLampMaterials[i].emissiveIntensity,
          Math.max(0.55, palette.emissive * 1.1),
          dt * 3
        );
      }

      // Rain particles
      built.rainPoints.visible = isRaining;
      if (built.rainPoints.visible) {
        const attr = built.rainPoints.geometry.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < attr.count; i++) {
          let y = attr.getY(i) - dt * 24;
          if (y < 0.2) y = 24;
          attr.setY(i, y);
        }
        attr.needsUpdate = true;
      }

      // 2. Living World Animations (Planar Reflective Water.js / Fallback Canal, Foam, Fountain, Riverboats, Steam, Tram, Beacon, Clouds)
      if (built.waterObj) {
        built.waterObj.visible = useHighQuality;
        built.oceanMesh.visible = !useHighQuality;
        if (useHighQuality) {
          const wUniforms = built.waterObj.material.uniforms;
          if (wUniforms.time) wUniforms.time.value += dt * 0.65;
          if (wUniforms.sunDirection) wUniforms.sunDirection.value.copy(_sunDirVec);
          if (wUniforms.sunColor) wUniforms.sunColor.value.copy(sunLight.color);
        }
      }
      if (built.oceanMesh.visible) {
        built.oceanMesh.position.y = -0.34 + Math.sin(tSec * 1.4) * 0.04;
        built.waterNormalTex.offset.set(tSec * 0.045, tSec * 0.032);
      }
      built.shoreFoamMesh.scale.set(1, 1 + Math.sin(tSec * 1.6) * 0.05, 1);
      (built.shoreFoamMesh.material as THREE.MeshStandardMaterial).opacity =
        0.24 + Math.sin(tSec * 1.6 + 0.8) * 0.07;
      built.arcadeHoloRing.rotation.z = tSec * 0.85;
      built.arcadeHoloRing.position.y = 5.4 + Math.sin(tSec * 2.1) * 0.25;
      built.arcadeBeaconCone.rotation.y = tSec * 0.6;
      built.cloudsGroup.rotation.y = tSec * 0.015;
      built.fountainHandles.globe.rotation.y = tSec * 0.45;
      built.schoolFlagGroup.rotation.y = Math.sin(tSec * 2.4) * 0.14;
      built.schoolFlagGroup.rotation.z = Math.cos(tSec * 1.9) * 0.04;

      for (let i = 0; i < built.fountainHandles.droplets.length; i++) {
        const d = built.fountainHandles.droplets[i];
        d.position.y = 2.0 + Math.abs(Math.sin(tSec * 2.8 + i * 1.1)) * 1.05;
      }

      for (let i = 0; i < built.sailboats.length; i++) {
        const sb = built.sailboats[i];
        sb.group.position.y = -0.28 + Math.sin(tSec * 1.5 + sb.phase) * 0.07;
        sb.group.rotation.z = Math.sin(tSec * 1.2 + sb.phase) * 0.04;
      }

      for (let i = 0; i < built.steamPuffs.length; i++) {
        const sp = built.steamPuffs[i];
        const cycle = ((tSec * 0.45 + i * 0.33) % 1);
        sp.position.y = 4.85 + cycle * 1.35;
        sp.scale.setScalar(0.8 + cycle * 0.65);
      }

      const busAngle = tSec * 0.22;
      const busR = 17.4;
      const bx = Math.cos(busAngle) * busR;
      const bz = Math.sin(busAngle) * busR;
      built.evBus.position.set(bx, groundHeightAt(bx, bz) + 0.12, bz);
      built.evBus.rotation.y = -busAngle;

      // Living Crime & Police Patrol Simulation on 3D Road Loop
      const threats = threatSimRef.current;
      const patrolSpeed = threats.hasThief ? 0.56 : 0.26;
      const policeAngle = tSec * patrolSpeed + Math.PI;
      const pxCar = Math.cos(policeAngle) * busR;
      const pzCar = Math.sin(policeAngle) * busR;
      policeCruiserGroup.position.set(pxCar, groundHeightAt(pxCar, pzCar) + 0.08, pzCar);
      policeCruiserGroup.rotation.y = -policeAngle;
      themedTrafficGhosts.forEach((ghost, index) => {
        const angle = index === 0 ? busAngle : policeAngle;
        const x = Math.cos(angle) * busR;
        const z = Math.sin(angle) * busR;
        const ghostCalmed = calmedGhostIdsRef.current.has(ghost.id);
        ghost.group.visible = !ghostCalmed;
        ghost.group.position.set(
          x,
          groundHeightAt(x, z) + 0.08 + Math.sin(tSec * 2.8 + index * 1.7) * 0.2,
          z
        );
        ghost.group.rotation.set(
          Math.sin(tSec * 1.3 + index) * 0.035,
          -angle,
          Math.sin(tSec * 1.8 + index * 1.5) * 0.045
        );
        if (
          !ghostCalmed &&
          !pendingGhostIdsRef.current.has(ghost.id) &&
          Math.hypot(playerPosRef.current.x - x, playerPosRef.current.z - z) < 2.8
        ) {
          pendingGhostIdsRef.current.add(ghost.id);
          if (callbacksRef.current.onCalmTrafficGhost?.(ghost.id) !== true) {
            pendingGhostIdsRef.current.delete(ghost.id);
          }
        }
      });

      if (threats.highAlert) {
        const flashA = Math.sin(tSec * 14) > 0;
        sirenRedMat.emissiveIntensity = flashA ? 3.2 : 0.25;
        sirenBlueMat.emissiveIntensity = flashA ? 0.25 : 3.2;
      } else {
        sirenRedMat.emissiveIntensity = 0.55;
        sirenBlueMat.emissiveIntensity = 0.55;
      }

      thiefGroup.visible = threats.hasThief;
      if (threats.hasThief) {
        const thiefAngle = policeAngle + 0.24;
        const tx = Math.cos(thiefAngle) * (busR + Math.sin(tSec * 2.4) * 0.9);
        const tz = Math.sin(thiefAngle) * (busR + Math.sin(tSec * 2.4) * 0.9);
        thiefGroup.position.set(tx, groundHeightAt(tx, tz) + 0.05, tz);
        thiefGroup.rotation.y = -thiefAngle;
        const runSwing = Math.sin(tSec * 14) * 0.65;
        thiefLeftLeg.rotation.x = runSwing;
        thiefRightLeg.rotation.x = -runSwing;
      }

      scammerGroup.visible = threats.hasScam;
      if (threats.hasScam) {
        const sxNpc = -11.4 + Math.sin(tSec * 0.9) * 1.1;
        const szNpc = -3.4 + Math.cos(tSec * 0.8) * 0.8;
        scammerGroup.position.set(sxNpc, groundHeightAt(sxNpc, szNpc) + 0.04, szNpc);
        scammerGroup.rotation.y = Math.sin(tSec * 1.2) * 0.85;
        scamHalo.scale.setScalar(1 + Math.sin(tSec * 4.5) * 0.18);
      }

      raidBeacon.visible = threats.highAlert;
      if (threats.highAlert) {
        const policeLm = LANDMARK_MAP.police;
        raidBeacon.position.set(policeLm.x, groundHeightAt(policeLm.x, policeLm.z) + 0.28, policeLm.z);
        raidBeaconMat.color.setHex(Math.sin(tSec * 12) > 0 ? 0xef4444 : 0x3b82f6);
        raidBeacon.scale.setScalar(1 + Math.sin(tSec * 5) * 0.12);
      }

      // Gentle floating Krathong animation during Loy Krathong festival
      if (seasonDecorGroup.children.length > 0 && seasonDecorGroup.children[0]) {
        const layerChildren = seasonDecorGroup.children[0].children;
        for (let i = 0; i < layerChildren.length; i++) {
          const ch = layerChildren[i];
          const kPhase = ch.userData?.krathongPhase;
          if (typeof kPhase === 'number') {
            ch.position.y = -0.26 + Math.sin(tSec * 2.1 + kPhase) * 0.055;
            ch.rotation.y = tSec * 0.35 + kPhase;
          }
        }
      }

      // Citizens wandering gently near their home landmark with realistic limb swing
      for (let i = 0; i < npcHandles.length; i++) {
        const npc = npcHandles[i];
        const nx = npc.anchorX + Math.sin(tSec * 0.55 + npc.phase) * 1.15;
        const nz = npc.anchorZ + Math.cos(tSec * 0.45 + npc.phase) * 1.15;
        npc.root.position.set(nx, groundHeightAt(nx, nz), nz);
        npc.root.rotation.y = Math.atan2(
          Math.cos(tSec * 0.55 + npc.phase),
          -Math.sin(tSec * 0.45 + npc.phase)
        );
        const npcSwing = Math.sin(tSec * 5.2 + npc.phase) * 0.36;
        if (npc.leftLeg) npc.leftLeg.rotation.x = npcSwing;
        if (npc.rightLeg) npc.rightLeg.rotation.x = -npcSwing;
        if (npc.leftArm) npc.leftArm.rotation.x = -npcSwing * 0.72;
        if (npc.rightArm) npc.rightArm.rotation.x = npcSwing * 0.72;
      }

      // 2B. Checked-In Student Life Simulation Loop (walk between buildings & perform activities)
      const simWaypoints = cityWaypointsRef.current;
      if (checkedInAgents.length > 0 && simWaypoints.length > 0) {
        stepStudentLifeSimAgents(checkedInAgents, simWaypoints, dt);
        for (let i = 0; i < checkedInAgents.length; i++) {
          const ag = checkedInAgents[i];
          const rig = checkedInRigs[i];
          if (!rig) continue;
          const gy = groundHeightAt(ag.x, ag.z);
          rig.root.position.set(ag.x, gy, ag.z);
          rig.root.rotation.y = ag.yaw;
          applyStudentLifeAnimation(rig, ag.animation, ag.animPhase, dt);
        }
      }

      // 3. Player Avatar Locomotion + Arcade Jump / Boost / Jump Pad Physics
      const isBoosting = now < boostUntilMs;
      const boostMult = isBoosting ? 1.75 : 1.0;

      if (arcadeInputRef.current.pendingBoost) {
        arcadeInputRef.current.pendingBoost = false;
        boostUntilMs = now + 2600;
        const boostGroundY = groundHeightAt(playerPosRef.current.x, playerPosRef.current.z);
        burstPool.trigger(
          playerPosRef.current.x,
          boostGroundY + playerAirY + 0.65,
          playerPosRef.current.z,
          '#38bdf8',
          12,
          2.8
        );
      }

      if (arcadeInputRef.current.pendingFirework) {
        arcadeInputRef.current.pendingFirework = false;
        const fwGroundY = groundHeightAt(playerPosRef.current.x, playerPosRef.current.z);
        burstPool.trigger(
          playerPosRef.current.x - 1.1,
          fwGroundY + playerAirY + 3.4,
          playerPosRef.current.z + 0.5,
          '#facc15',
          10,
          3.6
        );
        burstPool.trigger(
          playerPosRef.current.x + 1.2,
          fwGroundY + playerAirY + 4.3,
          playerPosRef.current.z - 0.6,
          '#f472b6',
          10,
          3.8
        );
        burstPool.trigger(
          playerPosRef.current.x,
          fwGroundY + playerAirY + 5.0,
          playerPosRef.current.z,
          '#38bdf8',
          10,
          4.0
        );
      }

      let ix = inputDirRef.current.x;
      let iz = inputDirRef.current.y;
      if (pressedKeys.has('a') || pressedKeys.has('arrowleft')) ix -= 1;
      if (pressedKeys.has('d') || pressedKeys.has('arrowright')) ix += 1;
      if (pressedKeys.has('w') || pressedKeys.has('arrowup')) iz -= 1;
      if (pressedKeys.has('s') || pressedKeys.has('arrowdown')) iz += 1;

      const inputMag = Math.hypot(ix, iz);
      const hasManualInput = inputMag > 0.08;
      let isMoving = false;
      const speed = 10.5 * simEnvRef.current.speedMult * boostMult;

      if (hasManualInput) {
        walkToRef.current = null;
        isGlidingCamera = false;
        // Project input stick onto current camera XZ orientation so "up" always walks forward into the view
        _camForward.set(
          controls.target.x - camera.position.x,
          0,
          controls.target.z - camera.position.z
        );
        if (_camForward.lengthSq() < 0.0001) {
          _camForward.set(0, 0, -1);
        } else {
          _camForward.normalize();
        }
        _camRight.set(-_camForward.z, 0, _camForward.x);
        _moveDir
          .set(
            _camRight.x * ix - _camForward.x * iz,
            0,
            _camRight.z * ix - _camForward.z * iz
          )
          .normalize();
        const analogScale = Math.min(1, inputMag);
        const stepSpeed = speed * analogScale;

        const nextPos = clampToIsland(
          playerPosRef.current.x + _moveDir.x * stepSpeed * dt,
          playerPosRef.current.z + _moveDir.z * stepSpeed * dt
        );
        playerPosRef.current.x = nextPos.x;
        playerPosRef.current.z = nextPos.z;
        playerPosRef.current.yaw = Math.atan2(_moveDir.x, _moveDir.z);
        isMoving = true;

        // Preserve exact spherical camera orbit angle/distance while gently tracking the avatar
        const prevTx = controls.target.x;
        const prevTy = controls.target.y;
        const prevTz = controls.target.z;
        const targetGroundY = groundHeightAt(nextPos.x, nextPos.z) + 1.25;
        controls.target.x = THREE.MathUtils.damp(prevTx, nextPos.x, 5.5, dt);
        controls.target.y = THREE.MathUtils.damp(prevTy, targetGroundY, 4.5, dt);
        controls.target.z = THREE.MathUtils.damp(prevTz, nextPos.z, 5.5, dt);
        camera.position.x += controls.target.x - prevTx;
        camera.position.y += controls.target.y - prevTy;
        camera.position.z += controls.target.z - prevTz;
      } else if (walkToRef.current) {
        const dx = walkToRef.current.x - playerPosRef.current.x;
        const dz = walkToRef.current.z - playerPosRef.current.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.35) {
          const step = Math.min(dist, speed * 1.15 * dt);
          const nx = playerPosRef.current.x + (dx / dist) * step;
          const nz = playerPosRef.current.z + (dz / dist) * step;
          const clamped = clampToIsland(nx, nz);
          playerPosRef.current.x = clamped.x;
          playerPosRef.current.z = clamped.z;
          playerPosRef.current.yaw = Math.atan2(dx, dz);
          isMoving = true;
          walkTargetRing.visible = true;
          walkTargetRing.position.set(
            walkToRef.current.x,
            groundHeightAt(walkToRef.current.x, walkToRef.current.z) + 0.12,
            walkToRef.current.z
          );
          walkTargetRing.scale.setScalar(0.9 + 0.15 * Math.sin(tSec * 6));

          if (cameraPresetRef.current === 'follow' && !isGlidingCamera) {
            const prevTx = controls.target.x;
            const prevTz = controls.target.z;
            controls.target.x = THREE.MathUtils.damp(prevTx, clamped.x, 5.0, dt);
            controls.target.z = THREE.MathUtils.damp(prevTz, clamped.z, 5.0, dt);
            camera.position.x += controls.target.x - prevTx;
            camera.position.z += controls.target.z - prevTz;
          }
        } else {
          walkToRef.current = null;
          walkTargetRing.visible = false;
        }
      } else {
        walkTargetRing.visible = false;
      }

      const py = groundHeightAt(playerPosRef.current.x, playerPosRef.current.z);

      if (arcadeInputRef.current.pendingJump) {
        arcadeInputRef.current.pendingJump = false;
        if (playerAirY <= 0.1) {
          playerVelY = 11.6;
          playerAirY = 0.08;
          burstPool.trigger(playerPosRef.current.x, py + 0.16, playerPosRef.current.z, '#e0f2fe', 6, 1.8);
        }
      }

      for (let i = 0; i < jumpPadHandles.length; i++) {
        const pad = jumpPadHandles[i];
        pad.halo.scale.setScalar(1 + Math.sin(tSec * 4.2 + pad.phaseOffset) * 0.1);
        if (pad.bouncePhase > 0) {
          pad.bouncePhase = Math.max(0, pad.bouncePhase - dt * 3.5);
          const springOffset = Math.sin(pad.bouncePhase * Math.PI) * 0.24;
          pad.disc.position.y = 0.32 + springOffset;
          pad.springCore.scale.y = 1 + springOffset * 2.2;
        } else {
          pad.disc.position.y = 0.32;
          pad.springCore.scale.y = 1;
        }
        const distToPad = Math.hypot(playerPosRef.current.x - pad.x, playerPosRef.current.z - pad.z);
        if (distToPad <= 1.75 && playerAirY < 0.75 && playerVelY <= 0.5) {
          playerVelY = 16.4;
          playerAirY = Math.max(playerAirY, 0.2);
          pad.bouncePhase = 1.0;
          burstPool.trigger(pad.x, pad.baseY + 0.45, pad.z, '#22d3ee', 14, 3.8);
          callbacksRef.current.onJumpPadBounce?.();
        }
      }

      if (playerAirY > 0 || playerVelY > 0) {
        playerVelY -= 31 * dt;
        playerAirY += playerVelY * dt;
        if (playerAirY <= 0) {
          if (playerVelY < -6) {
            burstPool.trigger(playerPosRef.current.x, py + 0.12, playerPosRef.current.z, '#fde68a', 5, 1.6);
          }
          playerAirY = 0;
          playerVelY = 0;
        }
      }

      if (isBoosting && isMoving && now - lastBoostTrailMs > 155) {
        lastBoostTrailMs = now;
        burstPool.trigger(
          playerPosRef.current.x,
          py + playerAirY + 0.45,
          playerPosRef.current.z,
          '#38bdf8',
          4,
          1.2
        );
      }

      const wNow = container.clientWidth || 800;
      const hNow = container.clientHeight || 600;
      const baseFov = wNow > hNow && hNow <= 560 && wNow / Math.max(1, hNow) > 1.7 ? 51 : 46;
      const desiredFov = isBoosting ? baseFov + 5.5 : baseFov;
      if (Math.abs(camera.fov - desiredFov) > 0.05) {
        camera.fov = THREE.MathUtils.damp(camera.fov, desiredFov, 7.5, dt);
        camera.updateProjectionMatrix();
      }

      const rideBounce =
        playerRig.isRiding && isMoving && playerAirY === 0 ? Math.abs(Math.sin(tSec * 18)) * 0.025 : 0;
      playerRig.root.position.set(playerPosRef.current.x, py + playerAirY + rideBounce, playerPosRef.current.z);
      playerRig.root.rotation.y = playerPosRef.current.yaw;

      const radarTarget = playerRadarPropRef.current;
      if (radarTarget?.current) {
        radarTarget.current.x = playerPosRef.current.x;
        radarTarget.current.z = playerPosRef.current.z;
        radarTarget.current.yaw = playerPosRef.current.yaw;
        radarTarget.current.riding = playerRig.isRiding;
      }

      if (playerRig.isRiding) {
        if (isMoving) {
          const wheelSpin = dt * 11 * simEnvRef.current.speedMult * boostMult;
          for (let w = 0; w < playerRig.vehicleWheels.length; w++) {
            playerRig.vehicleWheels[w].rotation.x += wheelSpin;
          }
        }
      } else if (isMoving || playerAirY > 0.05) {
        const swing = playerAirY > 0.05 ? Math.sin(tSec * 16) * 0.35 : Math.sin(tSec * 12) * 0.55;
        playerRig.leftLeg.rotation.x = swing;
        playerRig.rightLeg.rotation.x = -swing;
        playerRig.leftArm.rotation.x = playerAirY > 0.05 ? -0.9 : -swing * 0.8;
        playerRig.rightArm.rotation.x = playerAirY > 0.05 ? -0.9 : swing * 0.8;
      } else {
        playerRig.leftLeg.rotation.x = THREE.MathUtils.lerp(playerRig.leftLeg.rotation.x, 0, dt * 8);
        playerRig.rightLeg.rotation.x = THREE.MathUtils.lerp(playerRig.rightLeg.rotation.x, 0, dt * 8);
        playerRig.leftArm.rotation.x = THREE.MathUtils.lerp(playerRig.leftArm.rotation.x, 0, dt * 8);
        playerRig.rightArm.rotation.x = THREE.MathUtils.lerp(playerRig.rightArm.rotation.x, 0, dt * 8);
      }
      const petAirEcho = playerAirY > 0.05 ? Math.min(0.42, playerAirY * 0.1) + Math.sin(tSec * 15) * 0.12 : 0;
      if (isMoving) {
        playerRig.petGroup.position.y = Math.abs(Math.sin(tSec * 10.5)) * 0.26 + petAirEcho;
        playerRig.petGroup.position.z = -0.82 - Math.sin(tSec * 6) * 0.12;
        playerRig.petGroup.rotation.z = Math.sin(tSec * 9.5) * 0.08;
        playerRig.petGroup.rotation.y = Math.sin(tSec * 4) * 0.1;
      } else {
        playerRig.petGroup.position.y = Math.abs(Math.sin(tSec * 3.8)) * 0.1 + petAirEcho;
        playerRig.petGroup.position.z = THREE.MathUtils.lerp(playerRig.petGroup.position.z, -0.78, dt * 6);
        playerRig.petGroup.rotation.z = THREE.MathUtils.lerp(playerRig.petGroup.rotation.z, 0, dt * 6);
        playerRig.petGroup.rotation.y = Math.sin(tSec * 1.6) * 0.28;
      }

      // 4. Quick Warp & 45-degree Step Orbit Camera Glide
      if (rotateStepCommandRef.current) {
        const angle = rotateStepCommandRef.current.dir * (Math.PI / 4);
        rotateStepCommandRef.current = null;
        warpCommandRef.current = null;
        const ox = camera.position.x - controls.target.x;
        const oz = camera.position.z - controls.target.z;
        const cosA = Math.cos(angle);
        const sinA = Math.sin(angle);
        _targetGoal.copy(controls.target);
        _camGoal.set(
          controls.target.x + (ox * cosA - oz * sinA),
          camera.position.y,
          controls.target.z + (ox * sinA + oz * cosA)
        );
        isGlidingCamera = true;
      }

      if (warpCommandRef.current) {
        isGlidingCamera = true;
        const fx = warpCommandRef.current.focusX ?? warpCommandRef.current.x;
        const fz = warpCommandRef.current.focusZ ?? warpCommandRef.current.z;
        const focusGroundY = groundHeightAt(fx, fz);
        // On wider viewports, nudge camera target slightly right (+2.8 X) so the 3D building frames nicely left of the right-docked card
        const desktopPanOffset = (container.clientWidth || 800) >= 640 && warpCommandRef.current.focusX !== undefined ? 2.6 : 0;
        _targetGoal.set(fx + desktopPanOffset, focusGroundY + 2.0, fz);
        _camGoal.set(
          fx + (warpCommandRef.current.cameraOffsetX ?? 10.5) + desktopPanOffset,
          warpCommandRef.current.cameraOffsetY ?? 13.5,
          fz + (warpCommandRef.current.cameraOffsetZ ?? 15.5)
        );
      }

      if (isGlidingCamera) {
        controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetGoal.x, 6.5, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetGoal.y, 6.5, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetGoal.z, 6.5, dt);
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _camGoal.x, 5.5, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _camGoal.y, 5.5, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _camGoal.z, 5.5, dt);
        if (camera.position.distanceTo(_camGoal) < 0.25 && controls.target.distanceTo(_targetGoal) < 0.2) {
          isGlidingCamera = false;
          warpCommandRef.current = null;
        }
      }

      controls.update();

      // Animate floating Treasure Chest crystals, Volunteer Litter & Coin Rush pickups
      for (let i = 0; i < chestHandles.length; i++) {
        const ch = chestHandles[i];
        if (ch.crystal && !ch.opened) {
          ch.crystal.position.y = 2.05 + Math.sin(tSec * 2.8 + i * 0.9) * 0.22;
          ch.crystal.rotation.y = tSec * 1.4 + i;
        }
        if (ch.halo && !ch.opened) {
          ch.halo.scale.setScalar(1 + Math.sin(tSec * 3.6 + i) * 0.08);
        }
      }
      for (let i = 0; i < litterHandles.length; i++) {
        const lh = litterHandles[i];
        lh.sparkleRing.scale.setScalar(1 + Math.sin(tSec * 4.2 + lh.phase) * 0.12);
      }
      const magnetRadius = isBoosting ? 5.8 : 4.1;
      for (let i = 0; i < coinRushHandles.length; i++) {
        const cr = coinRushHandles[i];
        cr.spinner.rotation.y = tSec * 2.9 + cr.phase;
        cr.spinner.position.y = cr.baseSpinY + Math.sin(tSec * 3.6 + cr.phase) * 0.22;
        cr.ring.scale.setScalar(1 + Math.sin(tSec * 4.5 + cr.phase) * 0.12);
        if (!pendingRushIdsRef.current.has(cr.spawnId)) {
          const distToCoin = Math.hypot(
            playerPosRef.current.x - cr.group.position.x,
            playerPosRef.current.z - cr.group.position.z
          );
          if (distToCoin <= magnetRadius && distToCoin > 1.85) {
            const pull = Math.min(1, dt * (isBoosting ? 10 : 7));
            cr.group.position.x = THREE.MathUtils.lerp(cr.group.position.x, playerPosRef.current.x, pull);
            cr.group.position.z = THREE.MathUtils.lerp(cr.group.position.z, playerPosRef.current.z, pull);
            cr.group.position.y = THREE.MathUtils.lerp(cr.group.position.y, py + playerAirY + 0.65, pull);
          }
          const finalDist = Math.hypot(
            playerPosRef.current.x - cr.group.position.x,
            playerPosRef.current.z - cr.group.position.z
          );
          if (finalDist <= 2.15) {
            pendingRushIdsRef.current.add(cr.spawnId);
            burstPool.trigger(
              cr.group.position.x,
              cr.group.position.y + 0.9,
              cr.group.position.z,
              cr.baseSpinY > 1.15 ? '#38bdf8' : '#facc15',
              12,
              2.8
            );
            callbacksRef.current.onCollectRushCoin?.(cr.spawnId);
          }
        }
      }
      burstPool.update(dt);

      // 5. Nearby Landmark, Resident House, Chest, Litter & Delivery Target Detection
      let closestId: IslandLandmarkId | null = null;
      let closestDist = Infinity;
      for (let i = 0; i < ISLAND_LANDMARKS.length; i++) {
        const lm = ISLAND_LANDMARKS[i];
        const d = Math.hypot(playerPosRef.current.x - lm.x, playerPosRef.current.z - lm.z);
        if (d <= lm.triggerRadius && d < closestDist) {
          closestDist = d;
          closestId = lm.id;
        }
      }
      if (closestId !== lastNearbySent) {
        lastNearbySent = closestId;
        callbacksRef.current.onNearbyLandmarkChange(closestId);
      }

      let closestResidentId: string | null = null;
      let closestResidentDist = Infinity;
      const rhList = residentHousesRef.current;
      for (let i = 0; i < rhList.length; i++) {
        const rh = rhList[i];
        const d = Math.hypot(playerPosRef.current.x - rh.plotX, playerPosRef.current.z - rh.plotZ);
        if (d <= 4.8 && d < closestResidentDist) {
          closestResidentDist = d;
          closestResidentId = rh.userId;
        }
      }
      if (closestResidentId !== lastNearbyResidentSent) {
        lastNearbyResidentSent = closestResidentId;
        callbacksRef.current.onNearbyResidentChange?.(closestResidentId);
      }

      let closestChestId: string | null = null;
      let closestChestDist = Infinity;
      const openedSet = new Set(openedChestIdsRef.current);
      for (let i = 0; i < ISLAND_TREASURE_CHESTS.length; i++) {
        const ch = ISLAND_TREASURE_CHESTS[i];
        if (openedSet.has(ch.id)) continue;
        const d = Math.hypot(playerPosRef.current.x - ch.x, playerPosRef.current.z - ch.z);
        if (d <= 4.2 && d < closestChestDist) {
          closestChestDist = d;
          closestChestId = ch.id;
        }
      }
      if (closestChestId !== lastNearbyChestSent) {
        lastNearbyChestSent = closestChestId;
        callbacksRef.current.onNearbyChestChange?.(closestChestId);
      }

      let closestLitterId: string | null = null;
      let closestLitterDist = Infinity;
      const collectedSet = new Set(collectedLitterIdsRef.current);
      for (let i = 0; i < ISLAND_LITTER_SPOTS.length; i++) {
        const lt = ISLAND_LITTER_SPOTS[i];
        if (collectedSet.has(lt.id)) continue;
        const d = Math.hypot(playerPosRef.current.x - lt.x, playerPosRef.current.z - lt.z);
        if (d <= 3.6 && d < closestLitterDist) {
          closestLitterDist = d;
          closestLitterId = lt.id;
        }
      }
      if (closestLitterId !== lastNearbyLitterSent) {
        lastNearbyLitterSent = closestLitterId;
        callbacksRef.current.onNearbyLitterChange?.(closestLitterId);
      }

      // Real-time Delivery Mission 3D beacon & arrival trigger
      const dm = deliveryMissionRef.current;
      if (dm) {
        deliveryBeaconGroup.visible = true;
        deliveryBeaconGroup.position.set(dm.targetX, groundHeightAt(dm.targetX, dm.targetZ), dm.targetZ);
        deliveryRing.scale.setScalar(1 + Math.sin(tSec * 5) * 0.14);
        deliveryParcel.position.y = 2.0 + Math.sin(tSec * 3.2) * 0.28;
        deliveryParcel.rotation.y = tSec * 1.6;
        ribbonA.position.y = deliveryParcel.position.y;
        ribbonA.rotation.y = deliveryParcel.rotation.y;

        const dToTarget = Math.hypot(
          playerPosRef.current.x - dm.targetX,
          playerPosRef.current.z - dm.targetZ
        );
        if (dToTarget <= 3.6 && reachedDeliveryIdRef.current !== dm.id) {
          reachedDeliveryIdRef.current = dm.id;
          callbacksRef.current.onReachDeliveryTarget?.(dm.id);
        }
      } else {
        deliveryBeaconGroup.visible = false;
      }

      // Highlight ring on active/nearby building
      const ringTargetId = hoveredLandmark || closestId;
      if (ringTargetId) {
        const lm = LANDMARK_MAP[ringTargetId];
        selectRing.visible = true;
        selectRing.position.set(lm.x, groundHeightAt(lm.x, lm.z) + 0.25, lm.z);
        selectRing.rotation.z = tSec * 0.4;
      } else {
        selectRing.visible = false;
      }

      // Render WebGL Scene (GTAO + Selective Bloom + ACES OutputPass in HD mode; direct forward in Eco/Software mode)
      if (useHighQuality && composer) {
        try {
          composer.render();
        } catch {
          renderer.render(scene, camera);
        }
      } else {
        renderer.render(scene, camera);
      }

      // 6. Project 3D Landmark & Avatar Badges into Ref-Driven DOM Transforms (zero setState per frame)
      const w = container.clientWidth || 800;
      const h = container.clientHeight || 600;
      const labelsHidden = hideHudControlsRef.current;
      const rightReserveX = inspectorOpenRef.current && w >= 640 ? w - Math.min(388, Math.round(w * 0.44)) : w - 28;
      const topSafeY = h <= 520 ? 48 : 62;
      const bottomSafeY = h <= 520 ? h - 54 : h - 76;
      for (let i = 0; i < ISLAND_LANDMARKS.length; i++) {
        const lm = ISLAND_LANDMARKS[i];
        const el = labelRefs.current[lm.id];
        if (!el) continue;
        if (labelsHidden) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          continue;
        }
        const distToFocus = Math.hypot(lm.x - controls.target.x, lm.z - controls.target.z);
        const isHome = lm.id === 'lifestyle';
        const isPriority =
          isHome ||
          selectedLandmarkIdRef.current === lm.id ||
          closestId === lm.id ||
          hoveredLandmark === lm.id;
        _projVec.set(lm.x, groundHeightAt(lm.x, lm.z) + 6.9, lm.z);
        _projVec.project(camera);
        const visible = _projVec.z >= -1 && _projVec.z <= 1;
        if (!visible || (!isPriority && distToFocus > 30)) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
        } else {
          const sx = (_projVec.x * 0.5 + 0.5) * w;
          const sy = (-_projVec.y * 0.5 + 0.5) * h;
          const outOfFrame = sx < 44 || sx > rightReserveX - 24 || sy < topSafeY + 24 || sy > bottomSafeY;
          el.style.opacity = outOfFrame ? '0' : isPriority ? '0.96' : '0.82';
          el.style.pointerEvents = outOfFrame ? 'none' : 'auto';
          el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
        }
      }

      if (playerTagRef.current) {
        if (labelsHidden) {
          playerTagRef.current.style.opacity = '0';
        } else {
          _projVec.set(playerPosRef.current.x, py + playerAirY + 2.65, playerPosRef.current.z);
          _projVec.project(camera);
          if (_projVec.z >= -1 && _projVec.z <= 1) {
            const sx = (_projVec.x * 0.5 + 0.5) * w;
            const sy = (-_projVec.y * 0.5 + 0.5) * h;
            const clipped = sx < 32 || sx > rightReserveX || sy < 68 || sy > h - 72;
            playerTagRef.current.style.opacity = clipped ? '0' : '1';
            playerTagRef.current.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
          } else {
            playerTagRef.current.style.opacity = '0';
          }
        }
      }

      // Project Checked-In Student Name & Activity Badges (nearby only, clean unboxed text)
      const refreshStudentText = now - lastStudentTagTextMs > 340;
      if (refreshStudentText) lastStudentTagTextMs = now;
      for (let i = 0; i < checkedInAgents.length; i++) {
        const ag = checkedInAgents[i];
        const tagEl = studentTagRefs.current[ag.profile.studentId];
        if (!tagEl) continue;
        if (labelsHidden || Math.hypot(ag.x - controls.target.x, ag.z - controls.target.z) > 26) {
          tagEl.style.opacity = '0';
          continue;
        }
        const gy = groundHeightAt(ag.x, ag.z);
        _projVec.set(ag.x, gy + 2.25, ag.z);
        _projVec.project(camera);
        if (_projVec.z < -1 || _projVec.z > 1) {
          tagEl.style.opacity = '0';
          continue;
        }
        const sx = (_projVec.x * 0.5 + 0.5) * w;
        const sy = (-_projVec.y * 0.5 + 0.5) * h;
        const clipped = sx < 32 || sx > rightReserveX || sy < 72 || sy > h - 72;
        tagEl.style.opacity = clipped ? '0' : '0.88';
        tagEl.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
        if (refreshStudentText) {
          const actEl = studentActivityRefs.current[ag.profile.studentId];
          if (actEl) {
            actEl.textContent = STUDENT_ACTIVITY_LABELS_TH[ag.animation];
          }
        }
      }

      // Project 3D Resident House "บ้านของ [ชื่อ]" Labels
      const rHouses = residentHousesRef.current;
      for (let i = 0; i < rHouses.length; i++) {
        const house = rHouses[i];
        const el = residentTagRefs.current[house.userId];
        if (!el) continue;
        if (labelsHidden) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          continue;
        }
        const isSelected = selectedResidentIdRef.current === house.userId;
        const distToFocus = Math.hypot(house.plotX - controls.target.x, house.plotZ - controls.target.z);
        if (!isSelected && distToFocus > 38) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          continue;
        }
        const hy = groundHeightAt(house.plotX, house.plotZ);
        _projVec.set(house.plotX, hy + 4.3, house.plotZ);
        _projVec.project(camera);
        if (_projVec.z < -1 || _projVec.z > 1) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          continue;
        }
        const sx = (_projVec.x * 0.5 + 0.5) * w;
        const sy = (-_projVec.y * 0.5 + 0.5) * h;
        const outOfFrame = sx < 32 || sx > rightReserveX || sy < 62 || sy > h - 76;
        el.style.opacity = outOfFrame ? '0' : isSelected ? '1' : '0.92';
        el.style.pointerEvents = outOfFrame ? 'none' : 'auto';
        el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
      }

      afterDraw(tick);
    };

    resumeTickRef.current = () => {
      if (disposed || loopRunning || pausedRef.current || (typeof document !== 'undefined' && document.hidden)) {
        return;
      }
      prevTime = performance.now();
      loopRunning = true;
      rafId = requestAnimationFrame(tick);
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        loopRunning = false;
        cancelAnimationFrame(rafId);
      } else {
        resumeTickRef.current?.();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    if (!pausedRef.current && !document.hidden) {
      rafId = requestAnimationFrame(tick);
    } else {
      loopRunning = false;
    }

    return () => {
      disposed = true;
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      rebuildTownTrafficRef.current = null;
      resumeTickRef.current = null;
      controlsRef.current = null;
      triggerResizeRef.current = null;
      cancelAnimationFrame(rafId);
      if (resizeSettleTimer !== null) window.clearTimeout(resizeSettleTimer);
      resizeObserver.disconnect();
      window.removeEventListener('orientationchange', handleOrientationResize);
      window.visualViewport?.removeEventListener('resize', handleOrientationResize);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      controls.removeEventListener('start', onControlStart);
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointercancel', finishRoadStroke);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      ringGeo.dispose();
      ringMat.dispose();
      selGeo.dispose();
      selMat.dispose();
      envTarget.dispose();
      sky.geometry.dispose();
      sky.material.dispose();
      disposeComposer();
      built.dispose();
      customTownTracker.dispose();
      playerHouseDecorTracker.dispose();
      residentHousesTracker.dispose();
      seasonDecorTracker.dispose();
      themedTrafficTracker.dispose();
      exploreActivityTracker.dispose();
      builderPreviewTracker.dispose();
      checkedInTracker.dispose();
      livingEventsTracker.dispose();
      npcTracker.dispose();
      rigTracker.dispose();
      renderer.dispose();
    };
    // Build scene cleanly once on mount; dynamic changes update via refs & dynamicRigRef
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (webglUnavailable) {
    return (
      <div className="w-full h-full bg-gradient-to-b from-[#7DD3FC] via-[#BAE6FD] to-[#DCFCE7] p-4 sm:p-6 overflow-y-auto flex flex-col items-center justify-center">
        <div className="max-w-3xl w-full space-y-4">
          <div className="game-hud-bar rounded-3xl px-5 py-3 text-center space-y-1">
            <p className="text-xs font-black text-sky-700">LifeTown 3D — เมืองจำลองชีวิต</p>
            <h3 className="text-lg font-black text-[#2C2218]">แผนผังสถานที่ทั้ง 13 แห่งในเมืองจำลองชีวิต</h3>
            <p className="text-xs text-[#5B4935]">
              แตะสถานที่ที่ต้องการวาร์ปเพื่อเปิดใช้งานทันที
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
            {ISLAND_LANDMARKS.map((lm) => (
              <button
                key={lm.id}
                type="button"
                onClick={() => onSelectLandmark(lm.id)}
                className="game-card p-3 rounded-2xl hover:-translate-y-0.5 text-left transition cursor-pointer"
              >
                <span
                  className="inline-block w-3 h-3 rounded-full mb-1.5 border border-white shadow-xs"
                  style={{ backgroundColor: lm.accentHex }}
                />
                <p className="text-xs font-black text-[#2C2218] truncate">
                  {lm.id === 'lifestyle' ? `บ้านของ ${shortOwnerName}` : lm.shortNameTh}
                </p>
                <p className="text-[11px] text-[#6E5C46] line-clamp-1">{lm.subtitleTh}</p>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full overflow-hidden bg-gradient-to-b from-[#7DD3FC] via-[#BAE6FD] to-[#DCFCE7] select-none">
      {/* WebGL Canvas Host */}
      <div ref={hostRef} className="w-full h-full touch-none" />

      {/* Projected 3D Overhead Place Popups (Faint translucent glass above buildings with name & capabilities) */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden z-10">
        {ISLAND_LANDMARKS.map((lm) => {
          const isHome = lm.id === 'lifestyle';
          const isGarden = lm.id === 'gardens';
          const isSelected = selectedLandmarkId === lm.id;
          const isNearby = nearbyLandmarkId === lm.id;
          const isHighlighted = isHome || isSelected || isNearby;
          const captionText = isHome ? `บ้านของ ${shortOwnerName}` : lm.shortNameTh;
          return (
            <button
              key={lm.id}
              ref={(el) => {
                labelRefs.current[lm.id] = el;
              }}
              type="button"
              onClick={() => onSelectLandmark(lm.id)}
              title={`${captionText} — ${lm.subtitleTh}`}
              aria-label={`${captionText}: ${lm.subtitleTh}`}
              style={{
                opacity: 0,
                willChange: 'transform, opacity',
              }}
              className="group absolute top-0 left-0 flex flex-col items-center gap-1 cursor-pointer focus:outline-none"
            >
              <div
                className={`px-2.5 py-1.5 rounded-2xl backdrop-blur-[4px] border text-left transition-all max-w-[168px] ${
                  isHighlighted
                    ? 'bg-slate-900/36 hover:bg-slate-900/48 border-amber-200/55 shadow-md'
                    : 'bg-slate-900/24 hover:bg-slate-900/38 border-white/30 shadow-sm'
                }`}
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full border border-white/80 shrink-0"
                    style={{
                      backgroundColor: isHome ? playerHouseColorHex : lm.accentHex,
                      opacity: 0.9,
                    }}
                  />
                  <span className="text-[11px] font-black text-white leading-tight truncate [text-shadow:0_1px_2px_rgba(15,23,42,0.85)]">
                    {captionText}
                  </span>
                </div>
                <p className="text-[9.5px] font-semibold text-white/90 leading-snug mt-0.5 line-clamp-2 [text-shadow:0_1px_2px_rgba(15,23,42,0.8)]">
                  {lm.subtitleTh}
                </p>
              </div>
              <span
                className={`flex items-center justify-center rounded-full border border-white/75 backdrop-blur-[2px] transition-transform group-hover:scale-110 ${
                  isHome
                    ? 'w-6 h-6 ring-2 ring-amber-200/55'
                    : isSelected || isNearby
                      ? 'w-5 h-5 scale-105'
                      : 'w-4 h-4'
                }`}
                style={{
                  backgroundColor: isHome ? `${playerHouseColorHex}aa` : `${lm.accentHex}aa`,
                }}
              >
                {isHome ? (
                  <Home className="w-3 h-3 text-white" />
                ) : isGarden ? (
                  <Sprout className="w-2.5 h-2.5 text-white" />
                ) : (
                  <span className="w-1.5 h-1.5 rounded-full bg-white/90" />
                )}
              </span>
            </button>
          );
        })}

        {/* Projected Resident / Player House Name Labels ("บ้านของ [ชื่อ]") */}
        {residentHouses.map((house) => {
          const isSelected = selectedResidentId === house.userId;
          return (
            <button
              key={`res-house-${house.userId}`}
              ref={(el) => {
                residentTagRefs.current[house.userId] = el;
              }}
              type="button"
              onClick={() => onSelectResidentHouse?.(house.userId)}
              title={`บ้านของ ${house.ownerNameTh} (${house.homeNameTh})`}
              aria-label={`บ้านของ ${house.ownerNameTh}`}
              style={{ opacity: 0, willChange: 'transform, opacity' }}
              className="group absolute top-0 left-0 flex flex-col items-center gap-0.5 cursor-pointer focus:outline-none"
            >
              <div
                className={`px-2 py-0.5 rounded-xl backdrop-blur-[3px] border text-white transition ${
                  isSelected
                    ? 'bg-slate-900/38 border-amber-200/60'
                    : 'bg-slate-900/24 hover:bg-slate-900/36 border-white/25'
                }`}
              >
                <span className="text-[10px] font-black whitespace-nowrap [text-shadow:0_1px_2px_rgba(15,23,42,0.85)]">
                  บ้านของ {house.shortNameTh}
                </span>
                <p className="text-[8.5px] font-semibold text-white/85 whitespace-nowrap">
                  เข้าชมห้อง · ช่วยดูแลบ้าน
                </p>
              </div>
              <span
                className={`flex items-center justify-center rounded-full border border-white/75 transition-transform group-hover:scale-110 ${
                  isSelected ? 'w-5 h-5 ring-2 ring-amber-200/60 scale-105' : 'w-4 h-4'
                }`}
                style={{ backgroundColor: `${house.houseColorHex || '#0ea5e9'}aa` }}
              >
                <Home className="w-2.5 h-2.5 text-white" />
              </span>
            </button>
          );
        })}

        {/* Projected Checked-In Student Badges */}
        {checkedInStudents.map((st) => (
          <div
            key={st.studentId}
            ref={(el) => {
              studentTagRefs.current[st.studentId] = el;
            }}
            style={{ opacity: 0, willChange: 'transform, opacity' }}
            className="absolute top-0 left-0 px-1.5 py-0.5 flex items-center gap-1 whitespace-nowrap [text-shadow:0_1px_3px_rgba(15,23,42,0.85)]"
          >
            <span className="text-[10px] font-bold text-white">{st.shortNameTh}</span>
            <span
              ref={(el) => {
                studentActivityRefs.current[st.studentId] = el;
              }}
              className="text-[9px] text-emerald-200 font-semibold"
            >
              เช็คอิน
            </span>
          </div>
        ))}

        {/* Projected Player Name Tag (Clean unboxed floating label) */}
        <div
          ref={playerTagRef}
          style={{ opacity: 0, willChange: 'transform, opacity' }}
          className="absolute top-0 left-0 px-1.5 py-0.5 text-white text-[11px] font-black whitespace-nowrap flex items-center gap-1 [text-shadow:0_1.5px_4px_rgba(15,23,42,0.95)]"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-amber-300 shrink-0 shadow" />
          <span>{playerName}</span>
        </div>
      </div>
    </div>
  );
};
