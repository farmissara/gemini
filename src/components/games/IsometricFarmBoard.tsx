import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  BUILDING_MAP,
  CROP_MAP,
  DEFAULT_FARM_OWNER_CHARACTER,
  PRODUCT_MAP,
  getFarmGridSize,
  getPlotUnlockStarCost,
  type BuildingId,
  type CropId,
  type FarmOwnerCharacter,
  type FarmTile,
  type FarmTool,
  type ProductId,
  type ProductionQueueJob,
  type VisitorRequest,
} from '../../lib/schoolFarmEngine';
import { mapPointerDelta, mapPointerToNdc } from '../../lib/screenOrientation';
import type { CityTimeOfDay } from '../../lib/lifeCityEngine';
import { createFarm3DTextureBundle, type Farm3DTextureBundle } from './farm3d/farm3dTextures';
import {
  Farm3DAssetFactory,
  type AnimatedWorldHandles,
  type LandmarkAction,
} from './farm3d/farm3dModels';

export interface FloatingFeedback {
  id: number;
  tileIndex: number;
  text: string;
  tone: 'emerald' | 'amber' | 'sky' | 'rose';
}

interface IsometricFarmBoardProps {
  tiles: FarmTile[];
  selectedTileIndex: number | null;
  activeTool: FarmTool;
  todayDate: string;
  farmName?: string;
  ownerName?: string;
  ownerCharacter?: FarmOwnerCharacter;
  farmerTileIndex?: number | null;
  readOnly?: boolean;
  allowNeighborCropWater?: boolean;
  fullscreenLandscape?: boolean;
  rotated90?: boolean;
  timeOfDay?: CityTimeOfDay;
  hasGoldenStreakBuff?: boolean;
  feedbacks: FloatingFeedback[];
  lang: 'th' | 'en';
  ordersCount?: number;
  roadsideCount?: number;
  visitors?: VisitorRequest[];
  productionQueue?: ProductionQueueJob[];
  nowMs?: number;
  truckAnimating?: boolean;
  spinAvailable?: boolean;
  onTileActivate: (tileIndex: number) => void;
  onOpenMarket?: () => void;
  onOpenShop?: () => void;
  onOpenVisitors?: () => void;
  onOpenProduction?: (buildingId?: BuildingId) => void;
  onOpenCharacter?: () => void;
  onOpenWheel?: () => void;
  onOpenBarn?: () => void;
  onOpenMail?: () => void;
  onAnimalTap?: (kind: 'chicken' | 'cow' | 'sheep' | 'duck') => void;
  onTileAnimalInfo?: (buildingId: BuildingId) => void;
}

const VIEWBOX_W = 800;
const VIEWBOX_H = 500;

export const getBoardGeometry = (gridSize: 6 | 8) => {
  const tileW = gridSize === 8 ? 72 : 94;
  const tileH = tileW / 2;
  const halfW = tileW / 2;
  const halfH = tileH / 2;
  const blockDepth = gridSize === 8 ? 10 : 12;
  const originX = VIEWBOX_W / 2;
  const originY = gridSize === 8 ? 72 : 84;
  return { gridSize, tileW, tileH, halfW, halfH, blockDepth, originX, originY };
};

export const tileToIso = (row: number, col: number, gridSize: 6 | 8 = 6) => {
  const { originX, originY, halfW, halfH } = getBoardGeometry(gridSize);
  return {
    x: originX + (col - row) * halfW,
    y: originY + (col + row) * halfH,
  };
};

const TILE_STEP = 1.15;

const gridToWorldPos = (row: number, col: number, gridSize: 6 | 8): [number, number] => {
  const half = (gridSize - 1) * 0.5;
  return [(col - half) * TILE_STEP, (row - half) * TILE_STEP];
};

const computeDefaultCameraPose = (gridSize: 6 | 8, aspect: number, readOnly: boolean) => {
  const isPortrait = aspect < 0.95;
  const baseDist = gridSize === 8 ? 14.8 : 12.0;
  const portraitScale = isPortrait ? Math.min(1.42, 1.04 + (0.95 - aspect) * 0.65) : 1;
  const modalScale = readOnly ? 0.92 : 1;
  const d = baseDist * portraitScale * modalScale;
  return {
    position: new THREE.Vector3(d * 0.72, d * 0.78, d * 0.76),
    target: new THREE.Vector3(0, 0.15, isPortrait ? 0.35 : 0.2),
  };
};

interface TileVisualState {
  signature: string;
  baseMesh: THREE.Mesh;
  furrowGroup: THREE.Group;
  rimMesh: THREE.Mesh;
  selectRing: THREE.Mesh;
  contentRoot: THREE.Group;
  worldX: number;
  worldZ: number;
}

interface OverlayAnchor {
  id: string;
  worldPos: THREE.Vector3;
}

const _projVec = new THREE.Vector3();
const _farmSkyTarget = new THREE.Color();
const _farmSkyTintTarget = new THREE.Color();
const _farmFogTarget = new THREE.Color();
const _farmHemiSkyTarget = new THREE.Color();
const _farmHemiGroundTarget = new THREE.Color();
const _farmSunColorTarget = new THREE.Color();
const _farmRimColorTarget = new THREE.Color();
const _farmCloudColorTarget = new THREE.Color();

const FARM_TIME_PALETTES: Record<
  CityTimeOfDay,
  {
    skyBg: string;
    skyDomeTint: string;
    fogColor: string;
    fogDensity: number;
    hemiSky: string;
    hemiGround: string;
    hemiIntensity: number;
    sunColor: string;
    sunIntensity: number;
    sunPos: [number, number, number];
    rimColor: string;
    rimIntensity: number;
    exposure: number;
    lanternEmissive: number;
    starOpacity: number;
    cloudColor: string;
  }
> = {
  morning: {
    skyBg: '#bce8f7',
    skyDomeTint: '#ffffff',
    fogColor: '#c4ebd8',
    fogDensity: 0.0115,
    hemiSky: '#c7ebff',
    hemiGround: '#4d7c0f',
    hemiIntensity: 0.92,
    sunColor: '#fff1cf',
    sunIntensity: 2.05,
    sunPos: [12, 18, 10],
    rimColor: '#dbeafe',
    rimIntensity: 0.45,
    exposure: 1.06,
    lanternEmissive: 0.35,
    starOpacity: 0,
    cloudColor: '#ffffff',
  },
  afternoon: {
    skyBg: '#8dd8fa',
    skyDomeTint: '#f8fafc',
    fogColor: '#bae6fd',
    fogDensity: 0.0095,
    hemiSky: '#e0f2fe',
    hemiGround: '#3f6212',
    hemiIntensity: 1.02,
    sunColor: '#fffdf2',
    sunIntensity: 2.25,
    sunPos: [8, 22, 6],
    rimColor: '#93c5fd',
    rimIntensity: 0.42,
    exposure: 1.08,
    lanternEmissive: 0.2,
    starOpacity: 0,
    cloudColor: '#ffffff',
  },
  evening: {
    skyBg: '#fb923c',
    skyDomeTint: '#fdba74',
    fogColor: '#f59e0b',
    fogDensity: 0.013,
    hemiSky: '#fed7aa',
    hemiGround: '#432818',
    hemiIntensity: 0.78,
    sunColor: '#fb923c',
    sunIntensity: 1.72,
    sunPos: [-16, 7.5, 11],
    rimColor: '#a78bfa',
    rimIntensity: 0.58,
    exposure: 0.98,
    lanternEmissive: 1.4,
    starOpacity: 0.36,
    cloudColor: '#fed7aa',
  },
  night: {
    skyBg: '#0b1426',
    skyDomeTint: '#162042',
    fogColor: '#0b1426',
    fogDensity: 0.0145,
    hemiSky: '#3b4a7a',
    hemiGround: '#090d16',
    hemiIntensity: 0.56,
    sunColor: '#93c5fd',
    sunIntensity: 0.86,
    sunPos: [-11, 16, -12],
    rimColor: '#6366f1',
    rimIntensity: 0.48,
    exposure: 0.94,
    lanternEmissive: 1.95,
    starOpacity: 0.9,
    cloudColor: '#475569',
  },
};

export const IsometricFarmBoard: React.FC<IsometricFarmBoardProps> = ({
  tiles,
  selectedTileIndex,
  activeTool,
  todayDate,
  farmName,
  ownerName,
  ownerCharacter,
  farmerTileIndex,
  readOnly = false,
  allowNeighborCropWater = false,
  fullscreenLandscape = false,
  rotated90 = false,
  timeOfDay = 'morning',
  hasGoldenStreakBuff = false,
  feedbacks,
  lang,
  ordersCount = 0,
  roadsideCount = 0,
  visitors = [],
  productionQueue = [],
  nowMs = Date.now(),
  truckAnimating = false,
  spinAvailable = false,
  onTileActivate,
  onOpenMarket,
  onOpenShop,
  onOpenVisitors,
  onOpenProduction,
  onOpenCharacter,
  onOpenWheel,
  onOpenBarn,
  onOpenMail,
  onAnimalTap,
}) => {
  const gridSize = getFarmGridSize(tiles);
  const unlockedCount = tiles.filter((t) => t.unlocked).length;
  const nextUnlockCost = getPlotUnlockStarCost(unlockedCount);

  const containerRef = useRef<HTMLDivElement>(null);
  const mountRef = useRef<HTMLDivElement>(null);
  const [webglFailed, setWebglFailed] = useState(false);
  const rotated90Ref = useRef<boolean>(rotated90);
  rotated90Ref.current = rotated90;
  const timeOfDayRef = useRef<CityTimeOfDay>(timeOfDay);
  timeOfDayRef.current = timeOfDay;
  const triggerResizeRef = useRef<(() => void) | null>(null);

  // Refs for latest React props & callbacks so WebGL scene stays mounted cleanly
  const propsRef = useRef({
    tiles,
    selectedTileIndex,
    activeTool,
    todayDate,
    ownerName,
    ownerCharacter,
    farmerTileIndex,
    readOnly,
    allowNeighborCropWater,
    hasGoldenStreakBuff,
    lang,
    ordersCount,
    roadsideCount,
    visitors,
    productionQueue,
    nowMs,
    truckAnimating,
    spinAvailable,
    onTileActivate,
    onOpenMarket,
    onOpenShop,
    onOpenVisitors,
    onOpenProduction,
    onOpenCharacter,
    onOpenWheel,
    onOpenBarn,
    onOpenMail,
    onAnimalTap,
  });
  propsRef.current = {
    tiles,
    selectedTileIndex,
    activeTool,
    todayDate,
    ownerName,
    ownerCharacter,
    farmerTileIndex,
    readOnly,
    allowNeighborCropWater,
    hasGoldenStreakBuff,
    lang,
    ordersCount,
    roadsideCount,
    visitors,
    productionQueue,
    nowMs,
    truckAnimating,
    spinAvailable,
    onTileActivate,
    onOpenMarket,
    onOpenShop,
    onOpenVisitors,
    onOpenProduction,
    onOpenCharacter,
    onOpenWheel,
    onOpenBarn,
    onOpenMail,
    onAnimalTap,
  };

  // Three.js persistent scene handles
  const sceneCtxRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    renderer: THREE.WebGLRenderer;
    textures: Farm3DTextureBundle;
    factory: Farm3DAssetFactory;
    handles: AnimatedWorldHandles;
    landmarkTargets: Map<LandmarkAction, THREE.Object3D>;
    tileStates: Map<number, TileVisualState>;
    tileMaterials: {
      grassSunlit: THREE.MeshStandardMaterial;
      grassLocked: THREE.MeshStandardMaterial;
      soilDry: THREE.MeshStandardMaterial;
      soilMoist: THREE.MeshStandardMaterial;
      cobble: THREE.MeshStandardMaterial;
      weedSoil: THREE.MeshStandardMaterial;
      woodRim: THREE.MeshStandardMaterial;
    };
    ownerRoot: THREE.Group;
    ownerSignature: string;
    ownerCurrentPos: THREE.Vector3;
    ownerTargetPos: THREE.Vector3;
    visitorsSignature: string;
    pondRippleUntil: number;
    truckAnimUntil: number;
    anchors: Map<string, OverlayAnchor>;
  } | null>(null);

  const labelDomRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const setLabelRef = (id: string) => (el: HTMLDivElement | null) => {
    if (el) labelDomRefs.current.set(id, el);
    else labelDomRefs.current.delete(id);
  };

  // Trigger 3D truck drive animation when prop flips true
  useEffect(() => {
    if (truckAnimating && sceneCtxRef.current) {
      sceneCtxRef.current.truckAnimUntil = performance.now() + 1400;
    }
  }, [truckAnimating]);

  // Mount Three.js WebGL World (once per gridSize / readOnly context)
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    let renderer: THREE.WebGLRenderer;
    try {
      // Probe WebGL context first to check software GL renderer before creating full renderer
      const probeCanvas = document.createElement('canvas');
      const probeGl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
      if (!probeGl) {
        setWebglFailed(true);
        return;
      }
      const debugInfo = probeGl.getExtension('WEBGL_debug_renderer_info');
      const rendererName = debugInfo
        ? String(probeGl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) || '')
        : '';
      const isSoftwareGl = /swiftshader|llvmpipe|software|warp|subzero/i.test(rendererName);

      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      const initPalette = FARM_TIME_PALETTES[timeOfDayRef.current] || FARM_TIME_PALETTES.morning;
      renderer.toneMappingExposure = initPalette.exposure;
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;

      const initW = Math.max(mount.clientWidth, 320);
      const initH = Math.max(mount.clientHeight, 260);
      renderer.setSize(initW, initH);
      renderer.domElement.style.display = 'block';
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      mount.innerHTML = '';
      mount.appendChild(renderer.domElement);

      const handleContextLost = (ev: Event) => {
        ev.preventDefault();
        setWebglFailed(true);
      };
      renderer.domElement.addEventListener('webglcontextlost', handleContextLost);

      const scene = new THREE.Scene();
      const skyHorizonColor = new THREE.Color(initPalette.skyBg);
      scene.background = skyHorizonColor;
      scene.fog = new THREE.FogExp2(initPalette.fogColor, initPalette.fogDensity);

      const pmrem = new THREE.PMREMGenerator(renderer);
      const envScene = new RoomEnvironment();
      const envRT = pmrem.fromScene(envScene, 0.04);
      scene.environment = envRT.texture;
      envScene.dispose();
      pmrem.dispose();

      // Dynamic Outdoor Lighting (Morning, Afternoon, Sunset Evening, Starry Night)
      const hemi = new THREE.HemisphereLight(
        initPalette.hemiSky,
        initPalette.hemiGround,
        initPalette.hemiIntensity
      );
      hemi.position.set(0, 30, 0);
      scene.add(hemi);

      const sun = new THREE.DirectionalLight(initPalette.sunColor, initPalette.sunIntensity);
      sun.position.set(...initPalette.sunPos);
      sun.castShadow = !isSoftwareGl;
      sun.shadow.mapSize.set(isSoftwareGl ? 512 : 2048, isSoftwareGl ? 512 : 2048);
      const frustum = gridSize === 8 ? 9.5 : 7.8;
      sun.shadow.camera.left = -frustum;
      sun.shadow.camera.right = frustum;
      sun.shadow.camera.top = frustum;
      sun.shadow.camera.bottom = -frustum;
      sun.shadow.camera.near = 1;
      sun.shadow.camera.far = 42;
      sun.shadow.bias = -0.0005;
      sun.shadow.normalBias = 0.025;
      scene.add(sun);

      const rimLight = new THREE.DirectionalLight(initPalette.rimColor, initPalette.rimIntensity);
      rimLight.position.set(-10, 8, -12);
      scene.add(rimLight);

      const camera = new THREE.PerspectiveCamera(36, initW / initH, 0.2, 160);
      const pose = computeDefaultCameraPose(gridSize, initW / initH, readOnly);
      camera.position.copy(pose.position);

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.target.copy(pose.target);
      controls.enableDamping = true;
      controls.dampingFactor = 0.085;
      controls.minPolarAngle = 0.42;
      controls.maxPolarAngle = 1.06;
      controls.minDistance = readOnly ? 6.5 : 6.2;
      controls.maxDistance = gridSize === 8 ? 26 : 22;
      controls.panSpeed = 0.85;
      controls.rotateSpeed = 0.72;
      controls.zoomSpeed = 0.9;
      controls.enabled = !rotated90Ref.current;
      controls.update();

      const maxAniso = isSoftwareGl ? 1 : Math.min(4, renderer.capabilities.getMaxAnisotropy());
      const textures = createFarm3DTextureBundle(maxAniso);
      const factory = new Farm3DAssetFactory();

      const { handles, landmarkTargets, clickableMeshes } = factory.buildWorldSceneryAndLandmarks(
        scene,
        textures,
        gridSize,
        readOnly
      );

      // Night Starfield Dome for Evening & Night Farm Atmospheres
      const starCount = 240;
      const starPositions = new Float32Array(starCount * 3);
      for (let i = 0; i < starCount; i += 1) {
        const theta = ((i * 137.508) % 360) * (Math.PI / 180);
        const yUnit = 0.14 + (((i * 29) % 100) / 100) * 0.82;
        const rHoriz = Math.sqrt(Math.max(0, 1 - yUnit * yUnit));
        const rad = 84;
        starPositions[i * 3] = Math.cos(theta) * rHoriz * rad;
        starPositions[i * 3 + 1] = yUnit * rad;
        starPositions[i * 3 + 2] = Math.sin(theta) * rHoriz * rad;
      }
      const starGeo = factory.trackGeo(new THREE.BufferGeometry());
      starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
      const starMat = new THREE.PointsMaterial({
        color: 0xfef9c3,
        size: 0.72,
        transparent: true,
        opacity: initPalette.starOpacity,
        depthWrite: false,
        fog: false,
      });
      const starPoints = new THREE.Points(starGeo, starMat);
      starPoints.visible = initPalette.starOpacity > 0.02;
      scene.add(starPoints);

      const skyDomeMat = factory.getMat('valley-sky-dome', {}) as unknown as THREE.MeshBasicMaterial;
      if (skyDomeMat?.color) {
        skyDomeMat.color.set(initPalette.skyDomeTint);
      }
      const lanternGlowMat = factory.getMat('lantern-glow', {
        color: 0xfef08a,
        emissive: 0xf59e0b,
        emissiveIntensity: initPalette.lanternEmissive,
        roughness: 0.25,
      });
      const cloudMat = factory.getMat('sky-cloud', {
        color: initPalette.cloudColor,
        roughness: 0.95,
      });

      // Shared Tile Materials with Paired PBR Bump Maps
      const tileMaterials = {
        grassSunlit: new THREE.MeshStandardMaterial({ map: textures.grassSunlit, roughness: 0.85 }),
        grassLocked: new THREE.MeshStandardMaterial({ map: textures.grassLocked, roughness: 0.9 }),
        soilDry: new THREE.MeshStandardMaterial({
          map: textures.soilDry,
          bumpMap: textures.soilBump,
          bumpScale: 0.035,
          roughness: 0.94,
        }),
        soilMoist: new THREE.MeshStandardMaterial({
          map: textures.soilMoist,
          bumpMap: textures.soilBump,
          bumpScale: 0.032,
          roughness: 0.56,
        }),
        cobble: new THREE.MeshStandardMaterial({
          map: textures.cobble,
          bumpMap: textures.cobbleBump,
          bumpScale: 0.035,
          roughness: 0.8,
        }),
        weedSoil: new THREE.MeshStandardMaterial({
          color: 0x6b4214,
          bumpMap: textures.soilBump,
          bumpScale: 0.03,
          roughness: 0.94,
        }),
        woodRim: new THREE.MeshStandardMaterial({
          map: textures.woodPlank,
          bumpMap: textures.woodBump,
          bumpScale: 0.025,
          roughness: 0.78,
        }),
      };

      // Build Grid Tile Meshes (one per cell, contents swapped dynamically on prop diff)
      const tileStates = new Map<number, TileVisualState>();
      const tileBoxGeo = factory.trackGeo(new THREE.BoxGeometry(1.04, 0.14, 1.04));
      const rimGeo = factory.trackGeo(new THREE.BoxGeometry(1.08, 0.06, 1.08));
      const selectGeo = factory.trackGeo(new THREE.RingGeometry(0.45, 0.56, 4));
      selectGeo.rotateX(-Math.PI / 2);
      selectGeo.rotateY(Math.PI / 4);
      const selectMat = factory.getMat('tile-select-ring', {
        color: 0xfde047,
        emissive: 0xfacc15,
        emissiveIntensity: 0.65,
        side: THREE.DoubleSide,
      });

      const totalTiles = gridSize * gridSize;
      for (let idx = 0; idx < totalTiles; idx += 1) {
        const row = Math.floor(idx / gridSize);
        const col = idx % gridSize;
        const [wx, wz] = gridToWorldPos(row, col, gridSize);

        const tileGroup = new THREE.Group();
        tileGroup.position.set(wx, 0.04, wz);

        const baseMesh = new THREE.Mesh(tileBoxGeo, tileMaterials.grassSunlit);
        baseMesh.position.y = 0.06;
        baseMesh.castShadow = true;
        baseMesh.receiveShadow = true;
        baseMesh.userData.tileIndex = idx;
        tileGroup.add(baseMesh);
        clickableMeshes.push(baseMesh);

        // Raised timber garden bed rim (shown when tilled)
        const rimMesh = new THREE.Mesh(rimGeo, tileMaterials.woodRim);
        rimMesh.position.y = 0.11;
        rimMesh.receiveShadow = true;
        rimMesh.visible = false;
        tileGroup.add(rimMesh);

        // 3D Soil Furrow ridges (shown when tilled)
        const furrowGroup = new THREE.Group();
        for (const fz of [-0.26, 0, 0.26]) {
          const ridge = factory.cyl(0.055, 0.075, 0.88, 6, 'furrow-ridge', {
            color: 0x7c451a,
            roughness: 0.94,
          });
          ridge.rotation.z = Math.PI / 2;
          ridge.position.set(0, 0.13, fz);
          furrowGroup.add(ridge);
        }
        furrowGroup.visible = false;
        tileGroup.add(furrowGroup);

        const selectRing = new THREE.Mesh(selectGeo, selectMat);
        selectRing.position.y = 0.145;
        selectRing.visible = false;
        tileGroup.add(selectRing);

        const contentRoot = new THREE.Group();
        contentRoot.position.y = 0.13;
        tileGroup.add(contentRoot);

        scene.add(tileGroup);
        tileStates.set(idx, {
          signature: '',
          baseMesh,
          furrowGroup,
          rimMesh,
          selectRing,
          contentRoot,
          worldX: wx,
          worldZ: wz,
        });
      }

      // Farm Owner Character Root
      const ownerRoot = new THREE.Group();
      ownerRoot.userData.landmarkAction = 'character';
      const ownerHit = new THREE.Mesh(
        factory.trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.85, 8)),
        factory.getMat('invisible-hit', { visible: false })
      );
      ownerHit.position.y = 0.42;
      ownerHit.userData.landmarkAction = 'character';
      ownerRoot.add(ownerHit);
      clickableMeshes.push(ownerHit);
      scene.add(ownerRoot);

      // Anchor Map for 3D->2D Projected HUD Labels
      const anchors = new Map<string, OverlayAnchor>();
      landmarkTargets.forEach((obj, action) => {
        const yOff = action === 'wheel' ? 1.75 : action === 'pond' ? 0.9 : 1.55;
        anchors.set(`lm:${action}`, {
          id: `lm:${action}`,
          worldPos: obj.position.clone().add(new THREE.Vector3(0, yOff, 0)),
        });
      });

      sceneCtxRef.current = {
        scene,
        camera,
        controls,
        renderer,
        textures,
        factory,
        handles,
        landmarkTargets,
        tileStates,
        tileMaterials,
        ownerRoot,
        ownerSignature: '',
        ownerCurrentPos: new THREE.Vector3(0, 0.15, 0.8),
        ownerTargetPos: new THREE.Vector3(0, 0.15, 0.8),
        visitorsSignature: '',
        pondRippleUntil: 0,
        truckAnimUntil: 0,
        anchors,
      };

      // Raycasting + Smart Swipe-vs-Orbit Pointer Handling
      const raycaster = new THREE.Raycaster();
      const ndc = new THREE.Vector2();
      const orbitOffset = new THREE.Vector3();
      const orbitSpherical = new THREE.Spherical();
      let pointerDown = false;
      let swipingTiles = false;
      let startX = 0;
      let startY = 0;
      let moved = false;
      const swipedSet = new Set<number>();
      const pointerCoords = new Map<number, { x: number; y: number }>();
      let wasMultiTouch = false;

      const resolveRayHit = (clientX: number, clientY: number) => {
        const rect = renderer.domElement.getBoundingClientRect();
        const mapped = mapPointerToNdc(clientX, clientY, rect, rotated90Ref.current);
        ndc.x = mapped.x;
        ndc.y = mapped.y;
        raycaster.setFromCamera(ndc, camera);
        const hits = raycaster.intersectObjects(clickableMeshes, false);
        if (hits.length === 0) return null;
        return hits[0].object;
      };

      const isFieldSwipeToolActive = () => {
        const p = propsRef.current;
        return (
          !p.readOnly &&
          (p.activeTool === 'harvest' ||
            p.activeTool === 'water' ||
            p.activeTool === 'plant' ||
            p.activeTool === 'till' ||
            p.activeTool === 'daily_fertilize' ||
            p.activeTool === 'fertilize' ||
            p.activeTool === 'clear_weed')
        );
      };

      const onPointerDown = (e: PointerEvent) => {
        if (e.button !== 0 && e.pointerType === 'mouse') return;
        pointerCoords.set(e.pointerId, { x: e.clientX, y: e.clientY });
        wasMultiTouch = pointerCoords.size > 1;
        pointerDown = true;
        startX = e.clientX;
        startY = e.clientY;
        moved = false;
        swipedSet.clear();
        swipingTiles = false;

        if (isFieldSwipeToolActive() && pointerCoords.size === 1) {
          const hitObj = resolveRayHit(e.clientX, e.clientY);
          const tIdx = hitObj?.userData?.tileIndex;
          if (typeof tIdx === 'number') {
            swipingTiles = true;
            controls.enabled = false;
            swipedSet.add(tIdx);
            propsRef.current.onTileActivate(tIdx);
          }
        }
      };

      const onPointerMove = (e: PointerEvent) => {
        const prevPt = pointerCoords.get(e.pointerId);
        if (prevPt) {
          if (rotated90Ref.current && !swipingTiles) {
            if (pointerCoords.size === 1) {
              const { dx, dy } = mapPointerDelta(e.clientX - prevPt.x, e.clientY - prevPt.y, true);
              const viewH = Math.max(200, mount.clientHeight || 400);
              const rotScale = (2 * Math.PI * controls.rotateSpeed) / viewH;
              orbitOffset.copy(camera.position).sub(controls.target);
              orbitSpherical.setFromVector3(orbitOffset);
              orbitSpherical.theta -= dx * rotScale;
              orbitSpherical.phi = THREE.MathUtils.clamp(
                orbitSpherical.phi - dy * rotScale,
                controls.minPolarAngle,
                controls.maxPolarAngle
              );
              orbitOffset.setFromSpherical(orbitSpherical);
              camera.position.copy(controls.target).add(orbitOffset);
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
                  const zoomFactor = prevDist / currDist;
                  orbitOffset.copy(camera.position).sub(controls.target);
                  const nextLen = THREE.MathUtils.clamp(
                    orbitOffset.length() * Math.pow(zoomFactor, controls.zoomSpeed),
                    controls.minDistance,
                    controls.maxDistance
                  );
                  orbitOffset.setLength(nextLen);
                  camera.position.copy(controls.target).add(orbitOffset);
                  camera.lookAt(controls.target);
                }
              }
            }
          }
          pointerCoords.set(e.pointerId, { x: e.clientX, y: e.clientY });
        }

        if (!pointerDown) {
          const hitObj = resolveRayHit(e.clientX, e.clientY);
          renderer.domElement.style.cursor = hitObj ? 'pointer' : 'grab';
          return;
        }
        if (Math.hypot(e.clientX - startX, e.clientY - startY) > 7) {
          moved = true;
        }
        if (swipingTiles) {
          const hitObj = resolveRayHit(e.clientX, e.clientY);
          const tIdx = hitObj?.userData?.tileIndex;
          if (typeof tIdx === 'number' && !swipedSet.has(tIdx)) {
            swipedSet.add(tIdx);
            propsRef.current.onTileActivate(tIdx);
          }
        }
      };

      const triggerLandmark = (action: LandmarkAction) => {
        const p = propsRef.current;
        if (action === 'barn' && !p.readOnly) p.onOpenBarn?.();
        else if (action === 'wheel' && !p.readOnly) p.onOpenWheel?.();
        else if (action === 'market' && !p.readOnly) p.onOpenMarket?.();
        else if (action === 'shop' && !p.readOnly) p.onOpenShop?.();
        else if (action === 'mail' && !p.readOnly) p.onOpenMail?.();
        else if (action === 'visitors' && !p.readOnly) p.onOpenVisitors?.();
        else if (action === 'character' && !p.readOnly) p.onOpenCharacter?.();
        else if (action === 'pond') {
          if (sceneCtxRef.current) {
            sceneCtxRef.current.pondRippleUntil = performance.now() + 850;
          }
          p.onAnimalTap?.('duck');
        }
      };

      const onPointerUp = (e: PointerEvent) => {
        const multiTouchGesture = wasMultiTouch || pointerCoords.size > 1;
        pointerCoords.delete(e.pointerId);
        if (pointerCoords.size === 0) {
          wasMultiTouch = false;
        }
        const wasSwiping = swipingTiles;
        const wasMoved = moved;
        pointerDown = false;
        swipingTiles = false;
        controls.enabled = !rotated90Ref.current;

        if (!multiTouchGesture && !wasSwiping && !wasMoved) {
          const hitObj = resolveRayHit(e.clientX, e.clientY);
          if (!hitObj) return;
          const lm = hitObj.userData?.landmarkAction as LandmarkAction | undefined;
          if (lm) {
            triggerLandmark(lm);
            return;
          }
          const tIdx = hitObj.userData?.tileIndex;
          if (typeof tIdx === 'number') {
            const p = propsRef.current;
            const tile = p.tiles[tIdx];
            if (!tile) return;
            const cropDef = tile.cropId ? CROP_MAP[tile.cropId] : null;
            const isNeighborWaterable = Boolean(
              p.allowNeighborCropWater &&
                tile.kind === 'crop' &&
                cropDef &&
                (tile.growthProgress || 0) < cropDef.watersNeeded
            );
            if (!p.readOnly || isNeighborWaterable) {
              p.onTileActivate(tIdx);
            }
          }
        }
      };

      renderer.domElement.addEventListener('pointerdown', onPointerDown);
      renderer.domElement.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);
      window.addEventListener('pointercancel', onPointerUp);

      // ResizeObserver for crisp layout transitions (rotation, modals, split screen)
      const handleResize = () => {
        if (!mount) return;
        const w = Math.max(mount.clientWidth, 100);
        const h = Math.max(mount.clientHeight, 100);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };
      triggerResizeRef.current = handleResize;
      const resizeObserver = new ResizeObserver(handleResize);
      resizeObserver.observe(mount);

      // Animation Loop (paced for software GL or full RAF on GPU)
      let rafId = 0;
      let paceTimer: number | null = null;
      let disposed = false;
      const clock = new THREE.Clock();

      const animate = () => {
        if (disposed) return;
        const dt = Math.min(clock.getDelta(), 0.1);
        const elapsed = clock.elapsedTime;
        const nowPerf = performance.now();
        const ctx = sceneCtxRef.current;

        // Smoothly sync Farm 3D Day/Night lighting palette
        const dayPalette = FARM_TIME_PALETTES[timeOfDayRef.current] || FARM_TIME_PALETTES.morning;
        const lerpAlpha = Math.min(1, dt * 3);
        (scene.background as THREE.Color).lerp(_farmSkyTarget.set(dayPalette.skyBg), lerpAlpha);
        if (skyDomeMat?.color) {
          skyDomeMat.color.lerp(_farmSkyTintTarget.set(dayPalette.skyDomeTint), lerpAlpha);
        }
        if (scene.fog instanceof THREE.FogExp2) {
          scene.fog.color.lerp(_farmFogTarget.set(dayPalette.fogColor), lerpAlpha);
          scene.fog.density = THREE.MathUtils.lerp(scene.fog.density, dayPalette.fogDensity, lerpAlpha);
        }
        hemi.color.lerp(_farmHemiSkyTarget.set(dayPalette.hemiSky), lerpAlpha);
        hemi.groundColor.lerp(_farmHemiGroundTarget.set(dayPalette.hemiGround), lerpAlpha);
        hemi.intensity = THREE.MathUtils.lerp(hemi.intensity, dayPalette.hemiIntensity, lerpAlpha);

        sun.color.lerp(_farmSunColorTarget.set(dayPalette.sunColor), lerpAlpha);
        sun.intensity = THREE.MathUtils.lerp(sun.intensity, dayPalette.sunIntensity, lerpAlpha);
        sun.position.x = THREE.MathUtils.lerp(sun.position.x, dayPalette.sunPos[0], dt * 2.4);
        sun.position.y = THREE.MathUtils.lerp(sun.position.y, dayPalette.sunPos[1], dt * 2.4);
        sun.position.z = THREE.MathUtils.lerp(sun.position.z, dayPalette.sunPos[2], dt * 2.4);

        rimLight.color.lerp(_farmRimColorTarget.set(dayPalette.rimColor), lerpAlpha);
        rimLight.intensity = THREE.MathUtils.lerp(rimLight.intensity, dayPalette.rimIntensity, lerpAlpha);
        renderer.toneMappingExposure = THREE.MathUtils.lerp(
          renderer.toneMappingExposure,
          dayPalette.exposure,
          dt * 2.5
        );
        lanternGlowMat.emissiveIntensity = THREE.MathUtils.lerp(
          lanternGlowMat.emissiveIntensity,
          dayPalette.lanternEmissive,
          lerpAlpha
        );
        cloudMat.color.lerp(_farmCloudColorTarget.set(dayPalette.cloudColor), lerpAlpha);
        starMat.opacity = THREE.MathUtils.lerp(starMat.opacity, dayPalette.starOpacity, dt * 2.5);
        starPoints.visible = starMat.opacity > 0.02;
        starPoints.rotation.y = elapsed * 0.008;

        // Clamp camera pan target smoothly inside valley bounds
        controls.target.x = THREE.MathUtils.clamp(controls.target.x, -6.5, 6.5);
        controls.target.z = THREE.MathUtils.clamp(controls.target.z, -6.5, 6.5);
        controls.target.y = THREE.MathUtils.clamp(controls.target.y, -0.2, 1.2);
        controls.update();

        if (ctx) {
          // Animate floating clouds
          for (const c of ctx.handles.clouds) {
            c.mesh.position.x = c.baseX + Math.sin(elapsed * 0.08 * c.speed) * 4.5;
          }

          // Animate swimming ducks in pond
          for (const d of ctx.handles.ducks) {
            const ang = d.baseAngle + elapsed * 0.55;
            const nx = Math.cos(ang) * d.radiusX;
            const nz = Math.sin(ang) * d.radiusZ;
            const dx = -Math.sin(ang) * d.radiusX;
            const dz = Math.cos(ang) * d.radiusZ;
            d.mesh.position.set(nx, Math.sin(elapsed * 2.4 + d.baseAngle) * 0.02, nz);
            d.mesh.rotation.y = Math.atan2(dx, -dz);
          }

          // Animate shimmering water normal ripple & pond tap ring
          ctx.textures.waterNormal.offset.set(elapsed * 0.06, elapsed * 0.045);
          if (ctx.handles.pondRippleRing) {
            if (nowPerf < ctx.pondRippleUntil) {
              const prog = 1 - (ctx.pondRippleUntil - nowPerf) / 850;
              ctx.handles.pondRippleRing.scale.setScalar(1 + prog * 2.8);
              (ctx.handles.pondRippleRing.material as THREE.MeshStandardMaterial).opacity =
                (1 - prog) * 0.85;
            } else {
              (ctx.handles.pondRippleRing.material as THREE.MeshStandardMaterial).opacity = 0;
            }
          }

          // Spin wheel gentle rotation when free spin available
          if (ctx.handles.wheelDisc) {
            ctx.handles.wheelDisc.rotation.z += dt * (propsRef.current.spinAvailable ? 1.4 : 0.2);
          }

          // Delivery truck drive-off animation
          if (ctx.handles.truckGroup && ctx.handles.truckBasePos) {
            if (nowPerf < ctx.truckAnimUntil) {
              const p = 1 - (ctx.truckAnimUntil - nowPerf) / 1400;
              const offset = Math.sin(p * Math.PI) * 3.2;
              ctx.handles.truckGroup.position.x = ctx.handles.truckBasePos.x + offset;
            } else {
              ctx.handles.truckGroup.position.copy(ctx.handles.truckBasePos);
            }
          }

          // Smooth Farm Owner walking & idle bob
          const distToTarget = ctx.ownerCurrentPos.distanceTo(ctx.ownerTargetPos);
          if (distToTarget > 0.03) {
            const step = Math.min(1, dt * 5.2);
            const dx = ctx.ownerTargetPos.x - ctx.ownerCurrentPos.x;
            const dz = ctx.ownerTargetPos.z - ctx.ownerCurrentPos.z;
            ctx.ownerCurrentPos.lerp(ctx.ownerTargetPos, step);
            ctx.ownerRoot.position.set(
              ctx.ownerCurrentPos.x,
              ctx.ownerCurrentPos.y + Math.abs(Math.sin(elapsed * 12)) * 0.06,
              ctx.ownerCurrentPos.z
            );
            ctx.ownerRoot.rotation.y = Math.atan2(dx, dz);
          } else {
            ctx.ownerRoot.position.set(
              ctx.ownerCurrentPos.x,
              ctx.ownerCurrentPos.y + Math.sin(elapsed * 2.6) * 0.02,
              ctx.ownerCurrentPos.z
            );
          }

          // Gentle harvest-ready crop bounce & animal bob
          ctx.tileStates.forEach((ts) => {
            ts.contentRoot.traverse((child) => {
              if (child.userData.animateKind === 'harvestReady') {
                child.position.y = Math.abs(Math.sin(elapsed * 2.8 + ts.worldX)) * 0.06;
              } else if (child.userData.animateKind === 'animalBob') {
                child.position.y = Math.abs(Math.sin(elapsed * 3.1 + ts.worldZ)) * 0.035;
              }
            });
          });

          // Project 3D anchors to crisp 2D DOM label coordinates (zero React re-renders!)
          const rectW = renderer.domElement.clientWidth;
          const rectH = renderer.domElement.clientHeight;
          ctx.anchors.forEach((anchor, id) => {
            const el = labelDomRefs.current.get(id);
            if (!el) return;
            _projVec.copy(anchor.worldPos).project(camera);
            if (_projVec.z > 1 || _projVec.z < -1) {
              el.style.opacity = '0';
              return;
            }
            const sx = (_projVec.x * 0.5 + 0.5) * rectW;
            const sy = (-_projVec.y * 0.5 + 0.5) * rectH;
            const edgePadX = Math.min(54, rectW * 0.16);
            const clampedX = Math.max(edgePadX, Math.min(rectW - edgePadX, sx));
            const clampedY = Math.max(58, Math.min(Math.max(64, rectH - 72), sy));
            el.style.opacity = '1';
            el.style.transform = `translate3d(${clampedX.toFixed(1)}px, ${clampedY.toFixed(1)}px, 0) translate(-50%, -100%)`;
          });
        }

        renderer.render(scene, camera);

        if (isSoftwareGl) {
          paceTimer = window.setTimeout(() => {
            if (!disposed) rafId = requestAnimationFrame(animate);
          }, 16);
        } else {
          rafId = requestAnimationFrame(animate);
        }
      };

      animate();

      return () => {
        disposed = true;
        triggerResizeRef.current = null;
        if (rafId) cancelAnimationFrame(rafId);
        if (paceTimer !== null) clearTimeout(paceTimer);
        resizeObserver.disconnect();
        renderer.domElement.removeEventListener('pointerdown', onPointerDown);
        renderer.domElement.removeEventListener('pointermove', onPointerMove);
        renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
        window.removeEventListener('pointerup', onPointerUp);
        window.removeEventListener('pointercancel', onPointerUp);
        controls.dispose();
        starMat.dispose();
        Object.values(tileMaterials).forEach((m) => m.dispose());
        factory.dispose();
        textures.dispose();
        envRT.dispose();
        renderer.dispose();
        sceneCtxRef.current = null;
      };
    } catch {
      setWebglFailed(true);
      return undefined;
    }
  }, [gridSize, readOnly]);

  useEffect(() => {
    const ctx = sceneCtxRef.current;
    if (ctx) {
      ctx.controls.enabled = !rotated90;
    }
    triggerResizeRef.current?.();
    const timer = window.setTimeout(() => triggerResizeRef.current?.(), 60);
    return () => window.clearTimeout(timer);
  }, [rotated90]);

  // Diff & Sync React State -> 3D Scene Objects (Crops, Soil, Buildings, Owner, Visitors, Anchors)
  useEffect(() => {
    const ctx = sceneCtxRef.current;
    if (!ctx) return;

    // 1. Update Tiles
    tiles.forEach((tile) => {
      const ts = ctx.tileStates.get(tile.index);
      if (!ts) return;

      const isSelected = selectedTileIndex === tile.index;
      ts.selectRing.visible = isSelected;

      const isBuilding = tile.kind === 'building' && tile.buildingId;
      const isCrop = tile.kind === 'crop' && tile.cropId;
      const isWeed = tile.kind === 'weed';
      const isTilled = Boolean(tile.tilled);

      // Update base soil/grass material
      if (!tile.unlocked) {
        ts.baseMesh.material = ctx.tileMaterials.grassLocked;
      } else if (isBuilding && tile.buildingId === 'cobble_path') {
        ts.baseMesh.material = ctx.tileMaterials.cobble;
      } else if (isBuilding) {
        ts.baseMesh.material = ctx.tileMaterials.grassSunlit;
      } else if (isWeed) {
        ts.baseMesh.material = ctx.tileMaterials.weedSoil;
      } else if (!isTilled && tile.kind === 'empty') {
        ts.baseMesh.material = ctx.tileMaterials.grassSunlit;
      } else if (tile.wateredToday) {
        ts.baseMesh.material = ctx.tileMaterials.soilMoist;
      } else {
        ts.baseMesh.material = ctx.tileMaterials.soilDry;
      }

      const showSoilFurrows = tile.unlocked && isTilled && !isBuilding && !isWeed;
      ts.rimMesh.visible = Boolean(showSoilFurrows);
      ts.furrowGroup.visible = Boolean(showSoilFurrows);

      // Rebuild tile 3D model only if crop/stage/building/weed changed
      const cropDef = isCrop && tile.cropId ? CROP_MAP[tile.cropId] : null;
      const stageBucket = cropDef
        ? tile.growthProgress && tile.growthProgress >= cropDef.watersNeeded
          ? 'ready'
          : (tile.growthProgress || 0) <= 0
            ? 'seed'
            : (tile.growthProgress || 0) / cropDef.watersNeeded < 0.5
              ? 'sprout'
              : 'bush'
        : '';

      const nextSig = !tile.unlocked
        ? 'locked'
        : isWeed
          ? `weed:${tile.weedVariant || 'weed'}`
          : isCrop && tile.cropId
            ? `crop:${tile.cropId}:${stageBucket}`
            : isBuilding && tile.buildingId
              ? `bldg:${tile.buildingId}:${tile.buildingLevel || 1}`
              : 'empty';

      if (ts.signature !== nextSig) {
        ts.signature = nextSig;
        ts.contentRoot.clear();

        if (!tile.unlocked) {
          // Small wooden boundary stake on locked edge plot
          const stake = ctx.factory.cyl(0.04, 0.05, 0.28, 6, 'locked-stake', {
            color: 0x78350f,
            roughness: 0.85,
          });
          stake.position.y = 0.14;
          ts.contentRoot.add(stake);
        } else if (isWeed) {
          ts.contentRoot.add(ctx.factory.buildWeedGroup(tile.weedVariant));
        } else if (isCrop && tile.cropId && cropDef) {
          const ratio = (tile.growthProgress || 0) / Math.max(1, cropDef.watersNeeded);
          const isReady = (tile.growthProgress || 0) >= cropDef.watersNeeded;
          ts.contentRoot.add(ctx.factory.buildCropGroup(tile.cropId, ratio, isReady));
        } else if (isBuilding && tile.buildingId) {
          ts.contentRoot.add(ctx.factory.buildBuildingGroup(tile.buildingId, tile.buildingLevel || 1));
        }
      }

      // Sync Tile HUD Anchor
      const anchorKey = `tile:${tile.index}`;
      const yOffset = isBuilding ? 1.25 : isCrop ? 0.85 : 0.45;
      ctx.anchors.set(anchorKey, {
        id: anchorKey,
        worldPos: new THREE.Vector3(ts.worldX, yOffset, ts.worldZ),
      });
    });

    // 2. Sync Farm Owner Character Model & Target Position
    const charSig = `${JSON.stringify(ownerCharacter || DEFAULT_FARM_OWNER_CHARACTER)}:${activeTool}:${readOnly}`;
    if (ctx.ownerSignature !== charSig) {
      ctx.ownerSignature = charSig;
      // Keep hit cylinder (index 0), rebuild character model
      while (ctx.ownerRoot.children.length > 1) {
        ctx.ownerRoot.remove(ctx.ownerRoot.children[ctx.ownerRoot.children.length - 1]);
      }
      ctx.ownerRoot.add(ctx.factory.buildOwnerCharacterGroup(ownerCharacter, activeTool, readOnly));
    }

    const targetTile =
      !readOnly && farmerTileIndex !== null && farmerTileIndex !== undefined
        ? tiles[farmerTileIndex]
        : undefined;
    const homeCottageTile = tiles.find((t) => t.buildingId === 'farm_cottage');
    const [fx, fz] = targetTile
      ? gridToWorldPos(targetTile.row, targetTile.col, gridSize)
      : homeCottageTile
        ? gridToWorldPos(homeCottageTile.row + 0.42, homeCottageTile.col - 0.15, gridSize)
        : gridToWorldPos(1.8, 2.2, gridSize);
    ctx.ownerTargetPos.set(fx + (targetTile ? -0.32 : 0), 0.15, fz + 0.18);
    ctx.anchors.set('owner', {
      id: 'owner',
      worldPos: new THREE.Vector3(fx + (targetTile ? -0.32 : 0), 1.05, fz + 0.18),
    });

    // 3. Sync Garden Cafe Visitors
    const visSig = visitors.slice(0, 2).map((v) => `${v.id}:${v.npcId}`).join('|');
    if (ctx.visitorsSignature !== visSig) {
      ctx.visitorsSignature = visSig;
      ctx.handles.visitorsRoot.clear();
      if (!readOnly) {
        visitors.slice(0, 2).forEach((v, idx) => {
          ctx.handles.visitorsRoot.add(ctx.factory.buildVisitorNpc(v, idx));
        });
      }
    }

    // 4. Sync Floating Feedback Anchors
    feedbacks.forEach((fb) => {
      const row = Math.floor(fb.tileIndex / gridSize);
      const col = fb.tileIndex % gridSize;
      const [bx, bz] = gridToWorldPos(row, col, gridSize);
      ctx.anchors.set(`fb:${fb.id}`, {
        id: `fb:${fb.id}`,
        worldPos: new THREE.Vector3(bx, 1.35, bz),
      });
    });
  }, [tiles, selectedTileIndex, ownerCharacter, activeTool, readOnly, farmerTileIndex, visitors, feedbacks, gridSize]);

  // Camera Helper Actions
  const handleZoomStep = (factor: number) => {
    const ctx = sceneCtxRef.current;
    if (!ctx) return;
    const offset = ctx.camera.position.clone().sub(ctx.controls.target);
    const nextLen = THREE.MathUtils.clamp(
      offset.length() * factor,
      ctx.controls.minDistance,
      ctx.controls.maxDistance
    );
    offset.setLength(nextLen);
    ctx.camera.position.copy(ctx.controls.target).add(offset);
    ctx.controls.update();
  };

  const handleResetCamera = () => {
    const ctx = sceneCtxRef.current;
    const mount = mountRef.current;
    if (!ctx || !mount) return;
    const pose = computeDefaultCameraPose(
      gridSize,
      mount.clientWidth / Math.max(1, mount.clientHeight),
      readOnly
    );
    ctx.camera.position.copy(pose.position);
    ctx.controls.target.copy(pose.target);
    ctx.controls.update();
  };

  const handleRotateStep = () => {
    const ctx = sceneCtxRef.current;
    if (!ctx) return;
    const offset = ctx.camera.position.clone().sub(ctx.controls.target);
    offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 4);
    ctx.camera.position.copy(ctx.controls.target).add(offset);
    ctx.controls.update();
  };

  // Precompute active tile overlay badges for DOM layer
  const tileBadges = useMemo(() => {
    return tiles.flatMap((tile) => {
      const badges: Array<{
        key: string;
        tileIndex: number;
        text: string;
        styleClass: string;
        onClick?: () => void;
      }> = [];

      const isSelected = selectedTileIndex === tile.index;
      if (!tile.unlocked) {
        if (activeTool === 'unlock' || isSelected) {
          badges.push({
            key: `tile:${tile.index}`,
            tileIndex: tile.index,
            text: `${nextUnlockCost}★`,
            styleClass: 'bg-slate-900/90 text-amber-300 border-amber-300/70',
          });
        }
        return badges;
      }

      if (tile.kind === 'weed') {
        badges.push({
          key: `tile:${tile.index}`,
          tileIndex: tile.index,
          text: '!',
          styleClass: 'bg-rose-600 text-white border-white w-5 h-5 px-0 justify-center',
        });
        return badges;
      }

      if (tile.kind === 'crop' && tile.cropId) {
        const cropDef = CROP_MAP[tile.cropId];
        const growth = tile.growthProgress || 0;
        const isReady = Boolean(cropDef && growth >= cropDef.watersNeeded);
        const isNeighborWaterable = Boolean(
          allowNeighborCropWater && cropDef && growth < cropDef.watersNeeded
        );

        if (isReady && !readOnly) {
          badges.push({
            key: `tile:${tile.index}`,
            tileIndex: tile.index,
            text: lang === 'th' ? 'เก็บ!' : 'Pick',
            styleClass: 'bg-emerald-600 text-white border-white animate-bounce',
          });
        } else if (cropDef && !isReady && (!tile.wateredToday || isNeighborWaterable)) {
          badges.push({
            key: `tile:${tile.index}`,
            tileIndex: tile.index,
            text:
              tile.fertilized || (tile.growthSpeedMultiplier || 1) >= 2 || hasGoldenStreakBuff
                ? '×2 💧'
                : '💧',
            styleClass: 'bg-sky-600/95 text-white border-white/90',
          });
        }
        return badges;
      }

      if (tile.kind === 'building' && tile.buildingId) {
        const bDef = BUILDING_MAP[tile.buildingId];
        const bJobs = productionQueue.filter((j) => j.buildingId === tile.buildingId);
        const readyJobs = bJobs.filter((j) => nowMs >= j.readyAtMs);
        const activeJob = bJobs.find((j) => nowMs < j.readyAtMs);
        const buildingYieldReady = Boolean(
          bDef && (bDef.dailyCoins > 0 || bDef.dailyFertilizer) && tile.lastCollectedDate !== todayDate
        );

        if (readyJobs.length > 0 && !readOnly) {
          badges.push({
            key: `tile:${tile.index}`,
            tileIndex: tile.index,
            text: `รับ ×${readyJobs.length}!`,
            styleClass: 'bg-emerald-600 text-white border-white cursor-pointer pointer-events-auto',
            onClick: () => tile.buildingId && onOpenProduction?.(tile.buildingId),
          });
        } else if (activeJob && !readOnly) {
          const remainSec = Math.max(1, Math.ceil((activeJob.readyAtMs - nowMs) / 1000));
          badges.push({
            key: `tile:${tile.index}`,
            tileIndex: tile.index,
            text: `⏱ ${remainSec}s`,
            styleClass: 'bg-slate-900/90 text-amber-200 border-amber-300/70 tabular-nums',
          });
        } else if (buildingYieldReady && !readOnly) {
          badges.push({
            key: `tile:${tile.index}`,
            tileIndex: tile.index,
            text: '+🪙',
            styleClass: 'bg-amber-500 text-white border-white',
          });
        } else if ((tile.buildingLevel || 1) > 1) {
          badges.push({
            key: `tile:${tile.index}`,
            tileIndex: tile.index,
            text: `Lv.${tile.buildingLevel}`,
            styleClass: 'bg-slate-900/85 text-amber-300 border-amber-400/70 tabular-nums',
          });
        }
      }

      return badges;
    });
  }, [
    tiles,
    selectedTileIndex,
    activeTool,
    nextUnlockCost,
    allowNeighborCropWater,
    readOnly,
    lang,
    hasGoldenStreakBuff,
    productionQueue,
    nowMs,
    todayDate,
    onOpenProduction,
  ]);

  const rawOwnerFirst = (ownerName || (lang === 'th' ? 'เจ้าของฟาร์ม' : 'Farmer')).trim().split(/\s+/)[0];
  const shortOwnerLabel =
    rawOwnerFirst.length > 18 ? `${rawOwnerFirst.slice(0, 17)}…` : rawOwnerFirst;
  const firstVisitor = visitors[0];
  const rawVisitorItem = firstVisitor
    ? firstVisitor.itemKind === 'crop'
      ? CROP_MAP[firstVisitor.itemId as CropId]?.nameTh
      : PRODUCT_MAP[firstVisitor.itemId as ProductId]?.nameTh
    : null;
  const cleanedVisitorItem = rawVisitorItem
    ? rawVisitorItem.replace(/คาเฟ่ในสวน$/, '').trim()
    : null;
  const firstVisitorItem = cleanedVisitorItem
    ? cleanedVisitorItem.length > 16
      ? `${cleanedVisitorItem.slice(0, 15)}…`
      : cleanedVisitorItem
    : null;

  return (
    <div
      ref={containerRef}
      className={
        fullscreenLandscape
          ? 'relative w-full h-full select-none overflow-hidden bg-[#9ad8f0] touch-none'
          : 'relative w-full h-[360px] sm:h-[430px] select-none overflow-hidden rounded-2xl border-2 border-[#7ca63d]/70 bg-[#9ad8f0] shadow-xl touch-none'
      }
    >
      {/* Unified WebGL 3D Canvas Mount */}
      <div
        ref={mountRef}
        className="w-full h-full"
        aria-label={lang === 'th' ? 'แผนที่ฟาร์มและสวนธรรมชาติ 3 มิติ' : '3D WebGL Isometric Farm World'}
      />

      {webglFailed && (
        <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-b from-sky-200 to-emerald-200 p-4 text-center">
          <div className="rounded-2xl bg-white/95 border border-amber-300 px-4 py-3 shadow-lg max-w-xs">
            <p className="text-sm font-black text-amber-950">
              {lang === 'th' ? 'ไม่สามารถเปิดโหมด 3 มิติบนอุปกรณ์นี้ได้' : '3D WebGL view unavailable on this device'}
            </p>
            <p className="mt-1 text-xs text-slate-600">
              {lang === 'th' ? 'กรุณารีเฟรชหน้าเว็บหรือเปิดใช้ WebGL ในเบราว์เซอร์' : 'Please enable WebGL or reload the browser.'}
            </p>
          </div>
        </div>
      )}

      {/* ReadOnly Neighbor Farm Signpost */}
      {readOnly && farmName && (
        <div className="game-hud-bar absolute top-2.5 left-1/2 -translate-x-1/2 z-20 pointer-events-none px-4 py-1 rounded-full text-[#2c2218] text-xs font-black">
          {farmName} · {gridSize}×{gridSize}
        </div>
      )}

      {/* 3D Camera Controls (Zoom / Rotate / Reset — solid translucent, zero backdrop-blur) */}
      {fullscreenLandscape && !readOnly && !webglFailed && (
        <div className="game-hud-bar absolute right-3 top-14 sm:top-16 z-20 flex flex-col gap-1 rounded-2xl p-1">
          <button
            type="button"
            onClick={() => handleZoomStep(0.84)}
            aria-label="Zoom In"
            className="game-btn-cream w-7 h-7 rounded-xl font-black text-sm flex items-center justify-center cursor-pointer"
          >
            +
          </button>
          <button
            type="button"
            onClick={handleRotateStep}
            aria-label="Rotate Camera"
            title={lang === 'th' ? 'หมุนมุมกล้อง 45°' : 'Rotate 45°'}
            className="game-btn-cream w-7 h-7 rounded-xl font-black text-xs flex items-center justify-center cursor-pointer"
          >
            ↻
          </button>
          <button
            type="button"
            onClick={handleResetCamera}
            aria-label="Reset Camera"
            className="game-btn-cream w-7 h-7 rounded-xl font-black text-[10px] flex items-center justify-center cursor-pointer"
          >
            1×
          </button>
          <button
            type="button"
            onClick={() => handleZoomStep(1.18)}
            aria-label="Zoom Out"
            className="game-btn-cream w-7 h-7 rounded-xl font-black text-sm flex items-center justify-center cursor-pointer"
          >
            −
          </button>
        </div>
      )}

      {/* Synced 3D-Projected Screen Label Overlay Layer (Zero Blur, GPU-only Transforms) */}
      {!webglFailed && (
        <div className="absolute inset-0 pointer-events-none overflow-hidden z-10">
          {/* Owner Nameplate */}
          <div
            ref={setLabelRef('owner')}
            className="absolute left-0 top-0 will-change-transform"
            style={{ opacity: 0 }}
          >
            <button
              type="button"
              onClick={() => !readOnly && onOpenCharacter?.()}
              className={`px-2 py-0.5 rounded-full bg-slate-900/88 border border-amber-300/90 text-white text-[10px] font-black shadow whitespace-nowrap ${
                !readOnly && onOpenCharacter ? 'pointer-events-auto cursor-pointer hover:bg-slate-800' : ''
              }`}
            >
              {shortOwnerLabel}
            </button>
          </div>

          {/* Interactive World Landmark Labels */}
          {!readOnly && (
            <>
              <div ref={setLabelRef('lm:barn')} className="absolute left-0 top-0 will-change-transform" style={{ opacity: 0 }}>
                <button
                  type="button"
                  onClick={() => onOpenBarn?.()}
                  className="pointer-events-auto cursor-pointer px-2.5 py-0.5 rounded-full bg-[#1e150c]/90 border border-amber-300/85 text-amber-100 text-[10px] font-black shadow hover:scale-105 transition-transform whitespace-nowrap"
                >
                  โรงนา/คลัง
                </button>
              </div>

              {onOpenWheel && (
                <div ref={setLabelRef('lm:wheel')} className="absolute left-0 top-0 will-change-transform" style={{ opacity: 0 }}>
                  <button
                    type="button"
                    onClick={() => onOpenWheel()}
                    className={`pointer-events-auto cursor-pointer px-2.5 py-0.5 rounded-full border border-amber-200 text-white text-[10px] font-black shadow hover:scale-105 transition-transform whitespace-nowrap ${
                      spinAvailable ? 'bg-rose-700/95' : 'bg-[#1e150c]/90'
                    }`}
                  >
                    {spinAvailable ? 'หมุนฟรี!' : 'วงล้อ'}
                  </button>
                </div>
              )}

              <div ref={setLabelRef('lm:market')} className="absolute left-0 top-0 will-change-transform" style={{ opacity: 0 }}>
                <button
                  type="button"
                  onClick={() => onOpenMarket?.()}
                  className="pointer-events-auto cursor-pointer px-2.5 py-0.5 rounded-full bg-orange-700/95 border border-amber-100 text-white text-[10px] font-black shadow hover:scale-105 transition-transform whitespace-nowrap tabular-nums"
                >
                  รถส่งของ ({ordersCount})
                </button>
              </div>

              <div ref={setLabelRef('lm:shop')} className="absolute left-0 top-0 will-change-transform" style={{ opacity: 0 }}>
                <button
                  type="button"
                  onClick={() => onOpenShop?.()}
                  className="pointer-events-auto cursor-pointer px-2.5 py-0.5 rounded-full bg-emerald-900/92 border border-amber-200 text-white text-[10px] font-black shadow hover:scale-105 transition-transform whitespace-nowrap tabular-nums"
                >
                  ซุ้มหน้าสวน ({roadsideCount})
                </button>
              </div>

              {visitors.length > 0 && (
                <div ref={setLabelRef('lm:visitors')} className="absolute left-0 top-0 will-change-transform" style={{ opacity: 0 }}>
                  <button
                    type="button"
                    onClick={() => onOpenVisitors?.()}
                    className="pointer-events-auto cursor-pointer flex flex-col items-center gap-0.5 group"
                  >
                    {firstVisitorItem && (
                      <span className="px-2 py-0.5 rounded-full bg-[#1e150c]/92 border border-amber-200 text-amber-100 text-[9.5px] font-bold shadow whitespace-nowrap">
                        ☕ สั่ง {firstVisitorItem}
                      </span>
                    )}
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-800/95 border border-amber-100 text-white text-[10px] font-black shadow group-hover:scale-105 transition-transform whitespace-nowrap tabular-nums">
                      คาเฟ่ในสวน ({visitors.length})
                    </span>
                  </button>
                </div>
              )}
            </>
          )}

          {/* Tile Crop / Building Status Badges */}
          {tileBadges.map((b) => (
            <div
              key={b.key}
              ref={setLabelRef(b.key)}
              className="absolute left-0 top-0 will-change-transform"
              style={{ opacity: 0 }}
            >
              {b.onClick ? (
                <button
                  type="button"
                  onClick={b.onClick}
                  className={`px-2 py-0.5 rounded-full border text-[10px] font-black shadow flex items-center whitespace-nowrap ${b.styleClass}`}
                >
                  {b.text}
                </button>
              ) : (
                <span
                  className={`px-2 py-0.5 rounded-full border text-[10px] font-black shadow flex items-center whitespace-nowrap ${b.styleClass}`}
                >
                  {b.text}
                </span>
              )}
            </div>
          ))}

          {/* Floating Action Feedbacks */}
          {feedbacks.map((fb) => {
            const toneClass =
              fb.tone === 'emerald'
                ? 'bg-emerald-600'
                : fb.tone === 'amber'
                  ? 'bg-amber-600'
                  : fb.tone === 'rose'
                    ? 'bg-rose-600'
                    : 'bg-sky-600';
            return (
              <div
                key={fb.id}
                ref={setLabelRef(`fb:${fb.id}`)}
                className="absolute left-0 top-0 will-change-transform"
                style={{ opacity: 0 }}
              >
                <span
                  className={`inline-block px-3 py-1 rounded-full border border-white text-white text-[11px] font-black shadow-lg whitespace-nowrap animate-bounce ${toneClass}`}
                >
                  {fb.text}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
