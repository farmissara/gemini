import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { AttendanceRecord, Student } from '../../../types';
import type { AvatarWardrobeConfig } from '../../../lib/dreamTownEngine';
import type {
  CityTimeOfDay,
  CityWeatherId,
  LifeCityState,
  TownBuildingBlueprintId,
  TownLayoutState,
  TownPlacedItem,
} from '../../../lib/lifeCityEngine';
import { CAREER_DEF_MAP, TOWN_BUILDING_BLUEPRINTS } from '../../../lib/lifeCityEngine';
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
  buildLifeTownWorld,
  buildPlacedTownItemMesh,
  buildPlayerAvatarRig,
  buildTownRoadStrokeMesh,
  canalCenterZAtX,
  clampToIsland,
  groundHeightAt,
  ISLAND_LANDMARKS,
  IslandAssetTracker,
  type CheckedInStudentRigHandle,
  type IslandLandmarkId,
  LANDMARK_MAP,
} from './islandProceduralAssets';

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
  students?: Student[];
  attendance?: AttendanceRecord[];
  wardrobe?: AvatarWardrobeConfig;
  onSelectLandmark: (id: IslandLandmarkId) => void;
  onNearbyLandmarkChange: (id: IslandLandmarkId | null) => void;
  onPaintRoadStroke?: (points: Array<{ x: number; z: number }>) => void;
  onPlaceTownProp?: (x: number, z: number, rotationY: number) => void;
  onInvalidPlacement?: (reasonTh: string) => void;
  onSelectPlacedItem?: (placedId: string) => void;
}

// Pre-allocated scratch math vectors (zero allocations inside RAF loop)
const _projVec = new THREE.Vector3();
const _targetGoal = new THREE.Vector3();
const _camGoal = new THREE.Vector3();
const _moveDir = new THREE.Vector3();
const _skyTarget = new THREE.Color();
const _hemiSkyTarget = new THREE.Color();
const _hemiGroundTarget = new THREE.Color();
const _sunColorTarget = new THREE.Color();
const _zenithTarget = new THREE.Color();
const _rainTint = new THREE.Color('#334155');

const TIME_PALETTES: Record<
  CityTimeOfDay,
  {
    sky: string;
    zenith: string;
    hemiSky: string;
    hemiGround: string;
    sunColor: string;
    sunIntensity: number;
    hemiIntensity: number;
    sunPos: [number, number, number];
    emissive: number;
  }
> = {
  morning: {
    sky: '#93c5fd',
    zenith: '#1d4ed8',
    hemiSky: '#e0f2fe',
    hemiGround: '#166534',
    sunColor: '#fff7ed',
    sunIntensity: 2.35,
    hemiIntensity: 1.05,
    sunPos: [26, 36, 22],
    emissive: 0.25,
  },
  afternoon: {
    sky: '#7dd3fc',
    zenith: '#0284c7',
    hemiSky: '#bae6fd',
    hemiGround: '#15803d',
    sunColor: '#ffffff',
    sunIntensity: 2.6,
    hemiIntensity: 1.15,
    sunPos: [14, 42, -16],
    emissive: 0.2,
  },
  evening: {
    sky: '#fb923c',
    zenith: '#312e81',
    hemiSky: '#fed7aa',
    hemiGround: '#312e81',
    sunColor: '#fdba74',
    sunIntensity: 1.8,
    hemiIntensity: 0.85,
    sunPos: [-32, 16, 18],
    emissive: 0.95,
  },
  night: {
    sky: '#0f172a',
    zenith: '#020617',
    hemiSky: '#312e81',
    hemiGround: '#090d16',
    sunColor: '#93c5fd',
    sunIntensity: 0.78,
    hemiIntensity: 0.58,
    sunPos: [-20, 32, -24],
    emissive: 1.45,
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
  students = [],
  attendance = [],
  wardrobe,
  onSelectLandmark,
  onNearbyLandmarkChange,
  onPaintRoadStroke,
  onPlaceTownProp,
  onInvalidPlacement,
  onSelectPlacedItem,
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const labelRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const playerTagRef = useRef<HTMLDivElement | null>(null);
  const studentTagRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const studentActivityRefs = useRef<Record<string, HTMLSpanElement | null>>({});
  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const pausedRef = useRef<boolean>(paused);
  pausedRef.current = paused;
  const resumeTickRef = useRef<(() => void) | null>(null);

  // Latest callbacks & mutable states read directly inside RAF without re-creating scene
  const callbacksRef = useRef({
    onSelectLandmark,
    onNearbyLandmarkChange,
    onPaintRoadStroke,
    onPlaceTownProp,
    onInvalidPlacement,
    onSelectPlacedItem,
  });
  callbacksRef.current = {
    onSelectLandmark,
    onNearbyLandmarkChange,
    onPaintRoadStroke,
    onPlaceTownProp,
    onInvalidPlacement,
    onSelectPlacedItem,
  };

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

  const simEnvRef = useRef<{
    timeOfDay: CityTimeOfDay;
    weather: CityWeatherId;
    speedMult: number;
  }>({
    timeOfDay: cityState.timeOfDay || 'morning',
    weather: cityState.weather || 'clear',
    speedMult:
      cityState.vehicleId === 'ev_sports'
        ? 1.55
        : cityState.vehicleId === 'ev_scooter'
          ? 1.32
          : cityState.vehicleId === 'ebike'
            ? 1.18
            : 1.0,
  });
  simEnvRef.current = {
    timeOfDay: cityState.timeOfDay || 'morning',
    weather: cityState.weather || 'clear',
    speedMult:
      cityState.vehicleId === 'ev_sports'
        ? 1.55
        : cityState.vehicleId === 'ev_scooter'
          ? 1.32
          : cityState.vehicleId === 'ebike'
            ? 1.18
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
      nextWardrobe?: AvatarWardrobeConfig
    ) => void;
    rebuildTownCustomLayer: (layout: TownLayoutState | undefined) => void;
    rebuildCheckedInStudents: (profiles: CheckedInStudentProfile[], wps: BuildingWaypoint[]) => void;
    clearPreview: () => void;
  } | null>(null);

  const careerHex = CAREER_DEF_MAP[cityState.careerId]?.accentColor || '#4f46e5';

  useEffect(() => {
    dynamicRigRef.current?.rebuildPlayer(
      careerHex,
      cityState.vehicleId,
      cityState.petId,
      wardrobe
    );
  }, [careerHex, cityState.vehicleId, cityState.petId, wardrobe]);

  useEffect(() => {
    dynamicRigRef.current?.rebuildTownCustomLayer(effectiveTownLayout);
  }, [effectiveTownLayout]);

  useEffect(() => {
    dynamicRigRef.current?.rebuildCheckedInStudents(checkedInStudents, cityWaypoints);
  }, [checkedInStudents, cityWaypoints]);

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
    const container = hostRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: isSoftwareGl ? 'low-power' : 'high-performance',
        alpha: false,
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth || 800, container.clientHeight || 600);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFShadowMap;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const initialPalette = TIME_PALETTES[simEnvRef.current.timeOfDay];
    scene.background = new THREE.Color(initialPalette.sky);
    scene.fog = new THREE.FogExp2(initialPalette.sky, 0.0052);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(
      46,
      (container.clientWidth || 800) / Math.max(1, container.clientHeight || 600),
      0.5,
      360
    );
    camera.position.set(18, 22, 34);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 1.2, 4);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI * 0.44;
    controls.minPolarAngle = 0.25;
    controls.minDistance = 12;
    controls.maxDistance = 88;
    controls.update();

    // Cancel camera auto-glide if user takes manual orbit/zoom control
    let isGlidingCamera = false;
    const onControlStart = () => {
      isGlidingCamera = false;
      warpCommandRef.current = null;
    };
    controls.addEventListener('start', onControlStart);

    // Three-point outdoor lighting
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
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.set(1024, 1024);
    sunLight.shadow.camera.near = 5;
    sunLight.shadow.camera.far = 125;
    sunLight.shadow.camera.left = -46;
    sunLight.shadow.camera.right = 46;
    sunLight.shadow.camera.top = 46;
    sunLight.shadow.camera.bottom = -46;
    sunLight.shadow.bias = -0.0005;
    scene.add(sunLight);

    // Build LifeTown 3D Cozy Voxel World
    const built = buildLifeTownWorld(cityState, { isSoftwareGl });
    scene.add(built.worldGroup);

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

    // Build Citizen NPCs
    const npcTracker = new IslandAssetTracker();
    const npcHandles = buildCitizenNpcMeshes(npcTracker, cityState.citizens || []);
    npcHandles.forEach((h) => scene.add(h.root));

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
        const rig = buildCheckedInStudentRig(checkedInTracker, ag.profile, 0.92);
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
      wardrobe
    );
    playerRig.root.position.set(
      playerPosRef.current.x,
      groundHeightAt(playerPosRef.current.x, playerPosRef.current.z),
      playerPosRef.current.z
    );
    scene.add(playerRig.root);

    dynamicRigRef.current = {
      rebuildPlayer: (nextShirtHex, nextVehicleId, nextPetId, nextWardrobe) => {
        scene.remove(playerRig.root);
        rigTracker.dispose();
        rigTracker = new IslandAssetTracker();
        playerRig = buildPlayerAvatarRig(
          rigTracker,
          nextShirtHex,
          nextVehicleId,
          nextPetId,
          nextWardrobe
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
      rebuildCheckedInStudents,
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

    // Keyboard WASD / Arrow state
    const pressedKeys = new Set<string>();
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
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
      pointerNdc.x = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
    };

    const raycastTerrainPoint = (clientX: number, clientY: number): { x: number; y: number; z: number } | null => {
      getNdc(clientX, clientY);
      raycaster.setFromCamera(pointerNdc, camera);
      const groundHits = raycaster.intersectObject(built.worldGroup, true);
      for (let i = 0; i < groundHits.length; i++) {
        const pt = groundHits[i].point;
        if (pt.y > -0.25 && Math.abs(pt.x) <= 44 && Math.abs(pt.z) <= 44) {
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

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
      if (builderConfigRef.current.interactionMode === 'paint_road' && e.button === 0) {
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
      const hits = raycaster.intersectObjects(built.landmarkHitboxes, false);
      const hitId = (hits[0]?.object?.userData?.landmarkId as IslandLandmarkId | undefined) || null;
      const propHits = !hitId ? raycaster.intersectObjects(customHitboxes, false) : [];
      if (hitId !== hoveredLandmark) {
        hoveredLandmark = hitId;
      }
      renderer.domElement.style.cursor = hitId || propHits.length > 0 ? 'pointer' : 'grab';
    };

    const finishRoadStroke = () => {
      if (!isPaintingRoad) return;
      isPaintingRoad = false;
      controls.enabled = true;
      clearBuilderPreview();
      if (roadStrokePoints.length >= 2) {
        callbacksRef.current.onPaintRoadStroke?.([...roadStrokePoints]);
      }
      roadStrokePoints = [];
    };

    const onPointerUp = (e: PointerEvent) => {
      const mode = builderConfigRef.current.interactionMode;
      if (mode === 'paint_road') {
        finishRoadStroke();
        return;
      }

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

    // ResizeObserver for crisp responsive viewport fit
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 800;
      const h = container.clientHeight || 600;
      camera.aspect = w / Math.max(1, h);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    // WebGL Context Loss handling
    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglUnavailable(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    // Animation loop state
    let rafId = 0;
    let disposed = false;
    let prevTime = performance.now();
    let lastStudentTagTextMs = 0;
    let lastNearbySent: IslandLandmarkId | null = null;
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
    const tick = () => {
      if (disposed) return;
      if (pausedRef.current) {
        loopRunning = false;
        return;
      }
      loopRunning = true;
      const now = performance.now();
      const dt = Math.min(0.05, (now - prevTime) / 1000);
      prevTime = now;
      const tSec = now * 0.001;

      // 1. Dynamic Time of Day & Weather Lighting
      const palette = TIME_PALETTES[simEnvRef.current.timeOfDay] || TIME_PALETTES.morning;
      _skyTarget.set(palette.sky);
      _zenithTarget.set(palette.zenith);
      if (simEnvRef.current.weather === 'rain') {
        _skyTarget.lerp(_hemiGroundTarget.set('#475569'), 0.42);
        _zenithTarget.lerp(_rainTint, 0.52);
      }
      (scene.background as THREE.Color).lerp(_skyTarget, Math.min(1, dt * 3));
      const skyUniforms = built.skyDomeMat.uniforms;
      if (skyUniforms?.uHorizonColor?.value && skyUniforms?.uTopColor?.value) {
        (skyUniforms.uHorizonColor.value as THREE.Color).copy(scene.background as THREE.Color);
        (skyUniforms.uTopColor.value as THREE.Color).lerp(_zenithTarget, Math.min(1, dt * 3));
      }
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.copy(scene.background as THREE.Color);
        const targetDensity = simEnvRef.current.weather === 'rain' ? 0.0075 : 0.0046;
        scene.fog.density = THREE.MathUtils.lerp(scene.fog.density, targetDensity, dt * 3);
      }
      hemiLight.color.lerp(_hemiSkyTarget.set(palette.hemiSky), dt * 3);
      hemiLight.groundColor.lerp(_hemiGroundTarget.set(palette.hemiGround), dt * 3);
      hemiLight.intensity = THREE.MathUtils.lerp(hemiLight.intensity, palette.hemiIntensity, dt * 3);
      sunLight.color.lerp(_sunColorTarget.set(palette.sunColor), dt * 3);
      sunLight.intensity = THREE.MathUtils.lerp(
        sunLight.intensity,
        simEnvRef.current.weather === 'rain' ? palette.sunIntensity * 0.6 : palette.sunIntensity,
        dt * 3
      );
      sunLight.position.x = THREE.MathUtils.lerp(sunLight.position.x, palette.sunPos[0], dt * 2);
      sunLight.position.y = THREE.MathUtils.lerp(sunLight.position.y, palette.sunPos[1], dt * 2);
      sunLight.position.z = THREE.MathUtils.lerp(sunLight.position.z, palette.sunPos[2], dt * 2);

      for (let i = 0; i < built.lampMaterials.length; i++) {
        built.lampMaterials[i].emissiveIntensity = THREE.MathUtils.lerp(
          built.lampMaterials[i].emissiveIntensity,
          palette.emissive,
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

      // Rain particles
      built.rainPoints.visible = simEnvRef.current.weather === 'rain';
      if (built.rainPoints.visible) {
        const attr = built.rainPoints.geometry.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < attr.count; i++) {
          let y = attr.getY(i) - dt * 24;
          if (y < 0.2) y = 24;
          attr.setY(i, y);
        }
        attr.needsUpdate = true;
      }

      // 2. Living World Animations (Canal Water, Foam, Fountain, Riverboats, Cafe Steam, Tram, Beacon, Clouds)
      built.oceanMesh.position.y = -0.34 + Math.sin(tSec * 1.4) * 0.04;
      built.waterNormalTex.offset.set(tSec * 0.045, tSec * 0.032);
      built.shoreFoamMesh.scale.set(1, 1 + Math.sin(tSec * 1.6) * 0.05, 1);
      (built.shoreFoamMesh.material as THREE.MeshStandardMaterial).opacity =
        0.26 + Math.sin(tSec * 1.6 + 0.8) * 0.08;
      built.arcadeHoloRing.rotation.z = tSec * 0.85;
      built.arcadeHoloRing.position.y = 5.4 + Math.sin(tSec * 2.1) * 0.25;
      built.arcadeBeaconCone.rotation.y = tSec * 0.6;
      built.cloudsGroup.rotation.y = tSec * 0.015;
      built.fountainHandles.globe.rotation.y = tSec * 0.45;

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

      // 3. Player Avatar Locomotion (WASD/Arrows + Touch Input + Tap-Ground Target)
      let ix = inputDirRef.current.x;
      let iz = inputDirRef.current.y;
      if (pressedKeys.has('a') || pressedKeys.has('arrowleft')) ix -= 1;
      if (pressedKeys.has('d') || pressedKeys.has('arrowright')) ix += 1;
      if (pressedKeys.has('w') || pressedKeys.has('arrowup')) iz -= 1;
      if (pressedKeys.has('s') || pressedKeys.has('arrowdown')) iz += 1;

      const hasManualInput = Math.hypot(ix, iz) > 0.08;
      let isMoving = false;
      const speed = 10.5 * simEnvRef.current.speedMult;

      if (hasManualInput) {
        walkToRef.current = null;
        isGlidingCamera = false;
        _moveDir.set(ix, 0, iz).normalize();
        const nextPos = clampToIsland(
          playerPosRef.current.x + _moveDir.x * speed * dt,
          playerPosRef.current.z + _moveDir.z * speed * dt
        );
        playerPosRef.current.x = nextPos.x;
        playerPosRef.current.z = nextPos.z;
        playerPosRef.current.yaw = Math.atan2(_moveDir.x, _moveDir.z);
        isMoving = true;

        // Smoothly follow avatar while manually walking
        controls.target.x = THREE.MathUtils.damp(controls.target.x, nextPos.x, 4.5, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, nextPos.z, 4.5, dt);
        camera.position.x += _moveDir.x * speed * dt * 0.45;
        camera.position.z += _moveDir.z * speed * dt * 0.45;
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
        } else {
          walkToRef.current = null;
          walkTargetRing.visible = false;
        }
      } else {
        walkTargetRing.visible = false;
      }

      const py = groundHeightAt(playerPosRef.current.x, playerPosRef.current.z);
      playerRig.root.position.set(playerPosRef.current.x, py, playerPosRef.current.z);
      playerRig.root.rotation.y = playerPosRef.current.yaw;

      if (isMoving) {
        const swing = Math.sin(tSec * 12) * 0.55;
        playerRig.leftLeg.rotation.x = swing;
        playerRig.rightLeg.rotation.x = -swing;
        playerRig.leftArm.rotation.x = -swing * 0.8;
        playerRig.rightArm.rotation.x = swing * 0.8;
      } else {
        playerRig.leftLeg.rotation.x = THREE.MathUtils.lerp(playerRig.leftLeg.rotation.x, 0, dt * 8);
        playerRig.rightLeg.rotation.x = THREE.MathUtils.lerp(playerRig.rightLeg.rotation.x, 0, dt * 8);
        playerRig.leftArm.rotation.x = THREE.MathUtils.lerp(playerRig.leftArm.rotation.x, 0, dt * 8);
        playerRig.rightArm.rotation.x = THREE.MathUtils.lerp(playerRig.rightArm.rotation.x, 0, dt * 8);
      }
      playerRig.petGroup.position.y = Math.abs(Math.sin(tSec * 4.5)) * 0.14;

      // 4. Quick Warp Camera Glide (Smooth MathUtils.damp; frames building cleanly beside floating inspector card)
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

      // 5. Nearby Landmark Detection (throttled change callback)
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

      // Render WebGL Scene
      renderer.render(scene, camera);

      // 6. Project 3D Landmark & Avatar Badges into Ref-Driven DOM Transforms (zero setState per frame)
      const w = container.clientWidth || 800;
      const h = container.clientHeight || 600;
      for (let i = 0; i < ISLAND_LANDMARKS.length; i++) {
        const lm = ISLAND_LANDMARKS[i];
        const el = labelRefs.current[lm.id];
        if (!el) continue;
        _projVec.set(lm.x, groundHeightAt(lm.x, lm.z) + 6.4, lm.z);
        _projVec.project(camera);
        const visible = _projVec.z >= -1 && _projVec.z <= 1;
        if (!visible) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
        } else {
          const sx = (_projVec.x * 0.5 + 0.5) * w;
          const sy = (-_projVec.y * 0.5 + 0.5) * h;
          const outOfFrame = sx < -40 || sx > w + 40 || sy < 56 || sy > h - 66;
          el.style.opacity = outOfFrame ? '0' : '1';
          el.style.pointerEvents = outOfFrame ? 'none' : 'auto';
          el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
        }
      }

      if (playerTagRef.current) {
        _projVec.set(playerPosRef.current.x, py + 2.65, playerPosRef.current.z);
        _projVec.project(camera);
        if (_projVec.z >= -1 && _projVec.z <= 1) {
          const sx = (_projVec.x * 0.5 + 0.5) * w;
          const sy = (-_projVec.y * 0.5 + 0.5) * h;
          playerTagRef.current.style.opacity = '1';
          playerTagRef.current.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
        } else {
          playerTagRef.current.style.opacity = '0';
        }
      }

      // Project Checked-In Student Name & Activity Badges
      const refreshStudentText = now - lastStudentTagTextMs > 340;
      if (refreshStudentText) lastStudentTagTextMs = now;
      for (let i = 0; i < checkedInAgents.length; i++) {
        const ag = checkedInAgents[i];
        const tagEl = studentTagRefs.current[ag.profile.studentId];
        if (!tagEl) continue;
        const gy = groundHeightAt(ag.x, ag.z);
        _projVec.set(ag.x, gy + 2.25, ag.z);
        _projVec.project(camera);
        if (_projVec.z < -1 || _projVec.z > 1) {
          tagEl.style.opacity = '0';
          continue;
        }
        const sx = (_projVec.x * 0.5 + 0.5) * w;
        const sy = (-_projVec.y * 0.5 + 0.5) * h;
        const clipped = sx < -30 || sx > w + 30 || sy < 52 || sy > h - 64;
        tagEl.style.opacity = clipped ? '0' : '1';
        tagEl.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
        if (refreshStudentText) {
          const actEl = studentActivityRefs.current[ag.profile.studentId];
          if (actEl) {
            actEl.textContent = STUDENT_ACTIVITY_LABELS_TH[ag.animation];
          }
        }
      }

      afterDraw(tick);
    };

    resumeTickRef.current = () => {
      if (disposed || loopRunning || pausedRef.current) return;
      prevTime = performance.now();
      loopRunning = true;
      rafId = requestAnimationFrame(tick);
    };

    if (!pausedRef.current) {
      rafId = requestAnimationFrame(tick);
    } else {
      loopRunning = false;
    }

    return () => {
      disposed = true;
      resumeTickRef.current = null;
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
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
      built.dispose();
      customTownTracker.dispose();
      builderPreviewTracker.dispose();
      checkedInTracker.dispose();
      npcTracker.dispose();
      rigTracker.dispose();
      renderer.dispose();
    };
    // Build scene cleanly once on mount; dynamic changes update via refs & dynamicRigRef
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (webglUnavailable) {
    return (
      <div className="w-full h-full bg-[#091528] p-4 sm:p-6 overflow-y-auto flex flex-col items-center justify-center">
        <div className="max-w-3xl w-full space-y-4">
          <div className="text-center space-y-1">
            <p className="text-xs font-mono text-cyan-300 uppercase">LifeTown 3D — เมืองจำลองชีวิต</p>
            <h3 className="text-lg font-bold text-white">แผนผังสถานที่ทั้ง 13 แห่งในเมืองจำลองชีวิต</h3>
            <p className="text-xs text-slate-300">
              แตะสถานที่ที่ต้องการวาร์ปเพื่อเปิดใช้งานทันที
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
            {ISLAND_LANDMARKS.map((lm) => (
              <button
                key={lm.id}
                type="button"
                onClick={() => onSelectLandmark(lm.id)}
                className="p-3 rounded-xl bg-slate-900 border border-white/15 hover:border-cyan-400 text-left transition cursor-pointer"
              >
                <span
                  className="inline-block w-2.5 h-2.5 rounded-full mb-1.5"
                  style={{ backgroundColor: lm.accentHex }}
                />
                <p className="text-xs font-bold text-white truncate">{lm.shortNameTh}</p>
                <p className="text-[11px] text-slate-400 line-clamp-1">{lm.subtitleTh}</p>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0b1b33] select-none">
      {/* WebGL Canvas Host */}
      <div ref={hostRef} className="w-full h-full touch-none" />

      {/* Projected 3D Landmark Labels (Clean unboxed spatial markers, zero pill clutter, NO backdrop-blur) */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden z-10">
        {ISLAND_LANDMARKS.map((lm) => {
          const isSelected = selectedLandmarkId === lm.id;
          const isNearby = nearbyLandmarkId === lm.id;
          const emphasized = isSelected || isNearby;
          return (
            <button
              key={lm.id}
              ref={(el) => {
                labelRefs.current[lm.id] = el;
              }}
              type="button"
              onClick={() => onSelectLandmark(lm.id)}
              style={{
                opacity: 0,
                willChange: 'transform, opacity',
                ...(emphasized ? { borderBottomColor: lm.accentHex } : {}),
              }}
              className={`group absolute top-0 left-0 px-2 py-0.5 rounded-md text-[11px] font-bold flex items-center gap-1.5 whitespace-nowrap transition-all cursor-pointer ${
                emphasized
                  ? 'bg-[#09111f]/92 text-white border border-white/15 border-b-2 shadow-xl scale-105'
                  : 'bg-transparent text-slate-100/85 hover:text-white hover:bg-[#09111f]/80 [text-shadow:0_1px_4px_rgba(2,6,23,0.95),0_0_8px_rgba(2,6,23,0.9)]'
              }`}
            >
              <span
                className="w-1.5 h-1.5 rotate-45 shrink-0 transition-transform group-hover:scale-125"
                style={{ backgroundColor: lm.accentHex }}
              />
              <span>{lm.shortNameTh}</span>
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
            className="absolute top-0 left-0 px-1.5 py-0.5 rounded bg-[#09111f]/85 border border-white/15 flex items-center gap-1 whitespace-nowrap"
          >
            <span
              className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                st.status === 'late' ? 'bg-amber-400' : 'bg-emerald-400'
              }`}
            />
            <span className="text-[10px] font-bold text-white">{st.shortNameTh}</span>
            <span
              ref={(el) => {
                studentActivityRefs.current[st.studentId] = el;
              }}
              className="text-[9px] text-emerald-300 font-medium"
            >
              เช็คอิน
            </span>
          </div>
        ))}

        {/* Projected Player Name Tag */}
        <div
          ref={playerTagRef}
          style={{ opacity: 0, willChange: 'transform, opacity' }}
          className="absolute top-0 left-0 px-1.5 py-0.5 text-cyan-200 text-[10px] font-bold whitespace-nowrap [text-shadow:0_1px_4px_rgba(2,6,23,0.95),0_0_8px_rgba(2,6,23,0.9)] flex items-center gap-1"
        >
          <span className="w-1.5 h-1.5 rotate-45 bg-cyan-400 shrink-0" />
          <span>{playerName}</span>
        </div>
      </div>
    </div>
  );
};
