import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  Blocks,
  Building2,
  Compass,
  Eraser,
  Hammer,
  Heart,
  Home,
  RotateCcw,
  RotateCw,
  SlidersHorizontal,
  Trash2,
  Undo2,
  Users,
  X,
} from 'lucide-react';
import type { AttendanceRecord, AuthUser, Student } from '../../../types';
import { emitAppToast } from '../../common/ToastProvider';
import {
  createStarterDreamPlotBlocks,
  createStarterSchoolLandBlocks,
  createStudentLifeSimAgents,
  deriveCheckedInStudentProfiles,
  extractVoxelStructureWaypoints,
  gridCellToWorld,
  loadDreamPlotBlocks,
  loadSchoolLandBlocks,
  placeSchoolLandBlock,
  removeSchoolLandBlock,
  saveDreamPlotBlocks,
  saveSchoolLandBlocks,
  SCHOOL_LAND_GRID_SIZE,
  SCHOOL_LAND_MAX_HEIGHT,
  SCHOOL_LAND_STRUCTURES,
  stampSchoolLandStructure,
  stepStudentLifeSimAgents,
  STUDENT_ACTIVITY_LABELS_TH,
  VOXEL_BLOCK_CATALOG,
  type BuildingWaypoint,
  type SchoolLandBlock,
  type SchoolLandStructureId,
  type StudentLifeSimAgent,
  type VoxelBlockType,
} from '../../../lib/voxelLifeSim';
import {
  applyStudentLifeAnimation,
  buildCheckedInStudentRig,
  type CheckedInStudentRigHandle,
  IslandAssetTracker,
} from '../geminisland/islandProceduralAssets';

export type VoxelBuildTool = 'place_block' | 'place_structure' | 'erase';

export interface VoxelEngineProps {
  schoolId: string;
  currentUser: AuthUser | null;
  students?: Student[];
  attendance?: AttendanceRecord[];
  plotMode?: 'school_land' | 'dream_plot';
  plotOwnerId?: string;
  plotOwnerName?: string;
  readOnly?: boolean;
  heartsCount?: number;
  likedByMe?: boolean;
  onToggleHeart?: () => void;
  onEnterInteriorRoom?: () => void;
  onClose?: () => void;
}

const _projVec = new THREE.Vector3();
const _hitNormal = new THREE.Vector3();
const _camGoalPos = new THREE.Vector3();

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

function createSchoolPlotGrassTexture(isDreamPlot: boolean): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const step = size / SCHOOL_LAND_GRID_SIZE;
    for (let z = 0; z < SCHOOL_LAND_GRID_SIZE; z++) {
      for (let x = 0; x < SCHOOL_LAND_GRID_SIZE; x++) {
        const isBorder =
          x === 0 ||
          z === 0 ||
          x === SCHOOL_LAND_GRID_SIZE - 1 ||
          z === SCHOOL_LAND_GRID_SIZE - 1;
        const even = (x + z) % 2 === 0;
        if (isBorder) {
          ctx.fillStyle = isDreamPlot
            ? even
              ? '#5b9e56'
              : '#528f4d'
            : even
              ? '#5c913b'
              : '#528334';
        } else {
          ctx.fillStyle = isDreamPlot
            ? even
              ? '#7ec868'
              : '#72ba5d'
            : even
              ? '#74b843'
              : '#68aa3b';
        }
        ctx.fillRect(x * step, z * step, step, step);
        ctx.strokeStyle = 'rgba(255,255,255,0.14)';
        ctx.lineWidth = 1;
        ctx.strokeRect(x * step + 0.5, z * step + 0.5, step - 1, step - 1);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  return tex;
}

const ISO_CAMERA_QUADRANTS: Array<{ x: number; y: number; z: number; label: string }> = [
  { x: 24, y: 19.6, z: 24, label: 'ตะวันออกเฉียงใต้' },
  { x: -24, y: 19.6, z: 24, label: 'ตะวันตกเฉียงใต้' },
  { x: -24, y: 19.6, z: -24, label: 'ตะวันตกเฉียงเหนือ' },
  { x: 24, y: 19.6, z: -24, label: 'ตะวันออกเฉียงเหนือ' },
];

export const VoxelEngine: React.FC<VoxelEngineProps> = ({
  schoolId,
  currentUser,
  students = [],
  attendance = [],
  plotMode = 'school_land',
  plotOwnerId,
  plotOwnerName,
  readOnly = false,
  heartsCount = 0,
  likedByMe = false,
  onToggleHeart,
  onEnterInteriorRoom,
  onClose,
}) => {
  const effectiveSchoolId = schoolId || currentUser?.schoolId || 'default-school';
  const effectiveOwnerId = plotOwnerId || currentUser?.id || 'guest-farmer';
  const effectiveOwnerName =
    plotOwnerName || currentUser?.fullNameTh || currentUser?.fullNameEn || 'ฉัน';

  const actorMeta = useMemo(
    () => ({
      name: currentUser?.fullNameTh || currentUser?.fullNameEn || 'ครู/นักเรียน',
      role: currentUser?.role || 'student',
    }),
    [currentUser]
  );

  const loadCurrentBlocks = useCallback(() => {
    if (plotMode === 'dream_plot') {
      return loadDreamPlotBlocks(effectiveSchoolId, effectiveOwnerId, effectiveOwnerName);
    }
    return loadSchoolLandBlocks(effectiveSchoolId);
  }, [plotMode, effectiveSchoolId, effectiveOwnerId, effectiveOwnerName]);

  const [blocks, setBlocks] = useState<SchoolLandBlock[]>(loadCurrentBlocks);
  const [undoStack, setUndoStack] = useState<SchoolLandBlock[][]>([]);
  const [toolMode, setToolMode] = useState<VoxelBuildTool>('place_block');
  const [selectedBlockType, setSelectedBlockType] = useState<VoxelBlockType>('brick');
  const [selectedStructureId, setSelectedStructureId] = useState<SchoolLandStructureId>('classroom_pavilion');
  const [cameraQuadrant, setCameraQuadrant] = useState(0);
  const [toolsPopupOpen, setToolsPopupOpen] = useState(false);
  const [hoverInfo, setHoverInfo] = useState<{ gx: number; gy: number; gz: number } | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  useEffect(() => {
    setBlocks(loadCurrentBlocks());
    setUndoStack([]);
  }, [loadCurrentBlocks]);

  const checkedInProfiles = useMemo(
    () => deriveCheckedInStudentProfiles(students, attendance, { maxAgents: 14 }),
    [students, attendance]
  );

  const waypoints = useMemo(() => extractVoxelStructureWaypoints(blocks), [blocks]);

  const persistBlocks = useCallback(
    (nextBlocks: SchoolLandBlock[]) => {
      if (readOnly) return;
      if (plotMode === 'dream_plot') {
        saveDreamPlotBlocks(
          effectiveSchoolId,
          effectiveOwnerId,
          nextBlocks,
          currentUser?.studentRecordId
        );
      } else {
        saveSchoolLandBlocks(effectiveSchoolId, nextBlocks);
      }
    },
    [readOnly, plotMode, effectiveSchoolId, effectiveOwnerId, currentUser?.studentRecordId]
  );

  const commitBlocks = useCallback(
    (nextBlocks: SchoolLandBlock[], recordUndo = true) => {
      if (readOnly) return;
      setBlocks((prev) => {
        if (recordUndo) {
          setUndoStack((hist) => [...hist.slice(-24), prev]);
        }
        persistBlocks(nextBlocks);
        return nextBlocks;
      });
    },
    [readOnly, persistBlocks]
  );

  const handleUndo = useCallback(() => {
    if (readOnly) return;
    setUndoStack((hist) => {
      if (hist.length === 0) return hist;
      const previous = hist[hist.length - 1];
      setBlocks(previous);
      persistBlocks(previous);
      return hist.slice(0, -1);
    });
  }, [readOnly, persistBlocks]);

  const handleResetStarter = useCallback(() => {
    if (readOnly) return;
    const starter =
      plotMode === 'dream_plot'
        ? createStarterDreamPlotBlocks(effectiveOwnerName)
        : createStarterSchoolLandBlocks();
    commitBlocks(starter, true);
    emitAppToast({
      tone: 'success',
      title: plotMode === 'dream_plot' ? 'รีเซ็ตบ้านในฝันเริ่มต้นแล้ว' : 'รีเซ็ตลานโรงเรียนเริ่มต้นแล้ว',
      message: 'จัดวางสิ่งปลูกสร้างเริ่มต้นเรียบร้อย',
    });
  }, [readOnly, plotMode, effectiveOwnerName, commitBlocks]);

  const handleClearLand = useCallback(() => {
    if (readOnly) return;
    commitBlocks([], true);
    emitAppToast({
      tone: 'info',
      title: 'เคลียร์พื้นที่แล้ว',
      message: 'สามารถวางบล็อกและอาคารใหม่ หรือกดย้อนกลับเพื่อกู้คืนได้',
    });
  }, [readOnly, commitBlocks]);

  // Refs shared directly with Three.js loop without recreating WebGL context
  const hostRef = useRef<HTMLDivElement | null>(null);
  const studentTagRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const studentActivityRefs = useRef<Record<string, HTMLSpanElement | null>>({});

  const blocksRef = useRef<SchoolLandBlock[]>(blocks);
  blocksRef.current = blocks;

  const waypointsRef = useRef<BuildingWaypoint[]>(waypoints);
  waypointsRef.current = waypoints;

  const toolConfigRef = useRef({
    toolMode,
    selectedBlockType,
    selectedStructureId,
    actorMeta,
    readOnly,
  });
  toolConfigRef.current = {
    toolMode,
    selectedBlockType,
    selectedStructureId,
    actorMeta,
    readOnly,
  };

  const commitBlocksRef = useRef(commitBlocks);
  commitBlocksRef.current = commitBlocks;

  const cameraSnapRef = useRef<{ quadrant: number; nonce: number } | null>(null);

  const sceneSyncRef = useRef<{
    rebuildBlocksMesh: (items: SchoolLandBlock[]) => void;
    rebuildStudents: (profiles: typeof checkedInProfiles, wps: BuildingWaypoint[]) => void;
    clearPreview: () => void;
  } | null>(null);

  useEffect(() => {
    sceneSyncRef.current?.rebuildBlocksMesh(blocks);
  }, [blocks]);

  useEffect(() => {
    sceneSyncRef.current?.rebuildStudents(checkedInProfiles, waypoints);
  }, [checkedInProfiles, waypoints]);

  useEffect(() => {
    sceneSyncRef.current?.clearPreview();
  }, [toolMode, selectedBlockType, selectedStructureId, readOnly]);

  const handleRotateCamera90 = () => {
    setCameraQuadrant((q) => {
      const next = (q + 1) % ISO_CAMERA_QUADRANTS.length;
      cameraSnapRef.current = { quadrant: next, nonce: Date.now() };
      return next;
    });
  };

  // Main Three.js Isometric Voxel Scene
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

    const initW = container.clientWidth || 900;
    const initH = container.clientHeight || 620;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(initW, initH);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFShadowMap;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(plotMode === 'dream_plot' ? '#d8ecff' : '#c7e7ff');
    scene.fog = new THREE.FogExp2(plotMode === 'dream_plot' ? '#d8ecff' : '#c7e7ff', 0.0085);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    // True Isometric Orthographic Camera
    const frustumHalf = 11.2;
    const aspect = initW / Math.max(1, initH);
    const camera = new THREE.OrthographicCamera(
      -frustumHalf * aspect,
      frustumHalf * aspect,
      frustumHalf,
      -frustumHalf,
      0.5,
      160
    );
    const q0 = ISO_CAMERA_QUADRANTS[0];
    camera.position.set(q0.x, q0.y, q0.z);
    camera.zoom = 1.05;
    camera.updateProjectionMatrix();

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.8, 0);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.09;
    controls.minZoom = 0.65;
    controls.maxZoom = 2.4;
    controls.maxPolarAngle = Math.PI * 0.44;
    controls.minPolarAngle = 0.35;
    controls.update();

    let isSnappingCam = false;
    const onControlStart = () => {
      isSnappingCam = false;
      cameraSnapRef.current = null;
    };
    controls.addEventListener('start', onControlStart);

    // Cozy outdoor lighting
    const hemiLight = new THREE.HemisphereLight('#e0f2fe', '#3f6212', 1.15);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight('#fffbeb', 2.25);
    sunLight.position.set(18, 28, 14);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.set(1024, 1024);
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 90;
    sunLight.shadow.camera.left = -14;
    sunLight.shadow.camera.right = 14;
    sunLight.shadow.camera.top = 14;
    sunLight.shadow.camera.bottom = -14;
    sunLight.shadow.bias = -0.0005;
    scene.add(sunLight);

    const worldTracker = new IslandAssetTracker();
    const grassTex = worldTracker.trackTex(createSchoolPlotGrassTexture(plotMode === 'dream_plot'));

    const outerMeadow = new THREE.Mesh(
      worldTracker.trackGeo(new THREE.BoxGeometry(42, 1.4, 42)),
      worldTracker.mat({ color: plotMode === 'dream_plot' ? '#95cf70' : '#86c25b', roughness: 0.94 })
    );
    outerMeadow.position.y = -1.15;
    outerMeadow.receiveShadow = !isSoftwareGl;
    scene.add(outerMeadow);

    const soilSlab = new THREE.Mesh(
      worldTracker.trackGeo(
        new THREE.BoxGeometry(SCHOOL_LAND_GRID_SIZE + 0.7, 0.9, SCHOOL_LAND_GRID_SIZE + 0.7)
      ),
      worldTracker.mat({ color: '#78350f', roughness: 0.88 })
    );
    soilSlab.position.y = -0.5;
    soilSlab.receiveShadow = !isSoftwareGl;
    scene.add(soilSlab);

    const plotFloorGeo = worldTracker.trackGeo(
      new THREE.BoxGeometry(SCHOOL_LAND_GRID_SIZE, 0.2, SCHOOL_LAND_GRID_SIZE)
    );
    const plotFloorMat = worldTracker.mat({
      map: grassTex,
      roughness: 0.86,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    });
    const plotFloorMesh = new THREE.Mesh(plotFloorGeo, plotFloorMat);
    plotFloorMesh.position.y = -0.1;
    plotFloorMesh.receiveShadow = !isSoftwareGl;
    plotFloorMesh.userData.isSchoolPlotFloor = true;
    scene.add(plotFloorMesh);

    const gridHelper = new THREE.GridHelper(
      SCHOOL_LAND_GRID_SIZE,
      SCHOOL_LAND_GRID_SIZE,
      '#ffffff',
      '#ffffff'
    );
    gridHelper.position.y = 0.008;
    const gridMats = Array.isArray(gridHelper.material) ? gridHelper.material : [gridHelper.material];
    gridMats.forEach((m) => {
      m.transparent = true;
      m.opacity = 0.26;
      worldTracker.trackMat(m);
    });
    worldTracker.trackGeo(gridHelper.geometry);
    scene.add(gridHelper);

    const unitCubeGeo = worldTracker.trackGeo(new THREE.BoxGeometry(0.98, 0.98, 0.98));
    const unitEdgeGeo = worldTracker.trackGeo(new THREE.EdgesGeometry(unitCubeGeo));
    const edgeLineMat = worldTracker.trackMat(
      new THREE.LineBasicMaterial({ color: '#0f172a', transparent: true, opacity: 0.22 })
    );

    const materialByBlockType = new Map<VoxelBlockType, THREE.MeshStandardMaterial>();
    VOXEL_BLOCK_CATALOG.forEach((def) => {
      materialByBlockType.set(
        def.type,
        worldTracker.mat({
          color: def.colorHex,
          roughness: def.roughness,
          metalness: def.metalness,
          emissive: def.emissiveHex || '#000000',
          emissiveIntensity: def.emissiveIntensity ?? 0,
          transparent: Boolean(def.transparent),
          opacity: def.opacity ?? 1,
        })
      );
    });

    const blocksGroup = new THREE.Group();
    scene.add(blocksGroup);
    let pickableBlockMeshes: THREE.Mesh[] = [];

    const rebuildBlocksMesh = (items: SchoolLandBlock[]) => {
      blocksGroup.clear();
      pickableBlockMeshes = [];

      for (let i = 0; i < items.length; i++) {
        const b = items[i];
        const worldPos = gridCellToWorld(b.gx, b.gz, SCHOOL_LAND_GRID_SIZE);
        const mat = materialByBlockType.get(b.type) || materialByBlockType.get('stone')!;
        const cube = new THREE.Mesh(unitCubeGeo, mat);
        cube.position.set(worldPos.x, b.gy + 0.5, worldPos.z);
        cube.castShadow = !isSoftwareGl && b.type !== 'glass';
        cube.receiveShadow = !isSoftwareGl;
        cube.userData.voxelBlock = b;

        const outline = new THREE.LineSegments(unitEdgeGeo, edgeLineMat);
        cube.add(outline);

        blocksGroup.add(cube);
        pickableBlockMeshes.push(cube);
      }
    };
    rebuildBlocksMesh(blocksRef.current);

    const previewGroup = new THREE.Group();
    scene.add(previewGroup);
    const previewValidMat = worldTracker.trackMat(
      new THREE.MeshBasicMaterial({ color: '#34d399', transparent: true, opacity: 0.55, depthWrite: false })
    );
    const previewInvalidMat = worldTracker.trackMat(
      new THREE.MeshBasicMaterial({ color: '#fb7185', transparent: true, opacity: 0.58, depthWrite: false })
    );
    const previewEraseMat = worldTracker.trackMat(
      new THREE.MeshBasicMaterial({ color: '#ef4444', transparent: true, opacity: 0.45, depthWrite: false })
    );

    const clearPreview = () => {
      previewGroup.clear();
    };

    // Checked-In Student Life Sim Layer
    const studentsGroup = new THREE.Group();
    scene.add(studentsGroup);
    let studentTracker = new IslandAssetTracker();
    let studentRigs: CheckedInStudentRigHandle[] = [];
    let studentAgents: StudentLifeSimAgent[] = [];

    const rebuildStudents = (profiles: typeof checkedInProfiles, wps: BuildingWaypoint[]) => {
      studentsGroup.clear();
      studentTracker.dispose();
      studentTracker = new IslandAssetTracker();
      studentRigs = [];

      const prevMap = new Map<string, StudentLifeSimAgent>();
      studentAgents.forEach((a) => prevMap.set(a.profile.studentId, a));

      const fresh = createStudentLifeSimAgents(profiles, wps);
      studentAgents = fresh.map((ag) => {
        const old = prevMap.get(ag.profile.studentId);
        return old ? { ...old, profile: ag.profile } : ag;
      });

      studentAgents.forEach((ag) => {
        const rig = buildCheckedInStudentRig(studentTracker, ag.profile, 0.78);
        rig.root.position.set(ag.x, 0, ag.z);
        rig.root.rotation.y = ag.yaw;
        studentsGroup.add(rig.root);
        studentRigs.push(rig);
      });
    };
    rebuildStudents(checkedInProfiles, waypointsRef.current);

    sceneSyncRef.current = {
      rebuildBlocksMesh,
      rebuildStudents,
      clearPreview,
    };

    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let pointerDownClient = { x: 0, y: 0 };

    const getHoverPlacement = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);

      const hits = raycaster.intersectObjects([...pickableBlockMeshes, plotFloorMesh], false);
      if (hits.length === 0) return null;

      const hit = hits[0];
      const hitBlock = hit.object.userData?.voxelBlock as SchoolLandBlock | undefined;
      const half = (SCHOOL_LAND_GRID_SIZE - 1) * 0.5;

      if (hitBlock) {
        if (hit.face) {
          _hitNormal.copy(hit.face.normal);
        } else {
          _hitNormal.set(0, 1, 0);
        }
        return {
          hitBlock,
          targetGx: hitBlock.gx + Math.round(_hitNormal.x),
          targetGy: hitBlock.gy + Math.round(_hitNormal.y),
          targetGz: hitBlock.gz + Math.round(_hitNormal.z),
        };
      }

      const gx = Math.round(hit.point.x + half);
      const gz = Math.round(hit.point.z + half);
      return {
        hitBlock: null,
        targetGx: gx,
        targetGy: 0,
        targetGz: gz,
      };
    };

    const isInsideGrid = (gx: number, gy: number, gz: number) =>
      gx >= 0 &&
      gx < SCHOOL_LAND_GRID_SIZE &&
      gz >= 0 &&
      gz < SCHOOL_LAND_GRID_SIZE &&
      gy >= 0 &&
      gy <= SCHOOL_LAND_MAX_HEIGHT;

    const updateHoverPreview = (clientX: number, clientY: number) => {
      clearPreview();
      if (toolConfigRef.current.readOnly) {
        renderer.domElement.style.cursor = 'grab';
        return;
      }
      const res = getHoverPlacement(clientX, clientY);
      if (!res) {
        setHoverInfo(null);
        renderer.domElement.style.cursor = 'grab';
        return;
      }

      const mode = toolConfigRef.current.toolMode;
      if (mode === 'erase') {
        if (res.hitBlock) {
          const wp = gridCellToWorld(res.hitBlock.gx, res.hitBlock.gz, SCHOOL_LAND_GRID_SIZE);
          const mesh = new THREE.Mesh(unitCubeGeo, previewEraseMat);
          mesh.scale.setScalar(1.06);
          mesh.position.set(wp.x, res.hitBlock.gy + 0.5, wp.z);
          previewGroup.add(mesh);
          setHoverInfo({ gx: res.hitBlock.gx, gy: res.hitBlock.gy, gz: res.hitBlock.gz });
          renderer.domElement.style.cursor = 'crosshair';
        } else {
          setHoverInfo(null);
          renderer.domElement.style.cursor = 'grab';
        }
        return;
      }

      if (mode === 'place_structure') {
        const originGx = res.hitBlock ? res.hitBlock.gx : res.targetGx;
        const originGz = res.hitBlock ? res.hitBlock.gz : res.targetGz;
        const def = SCHOOL_LAND_STRUCTURES.find(
          (s) => s.id === toolConfigRef.current.selectedStructureId
        );
        if (!def) return;
        const allInside = def.blocks.every((b) =>
          isInsideGrid(originGx + b.dx, b.dy, originGz + b.dz)
        );
        const mat = allInside ? previewValidMat : previewInvalidMat;
        def.blocks.forEach((b) => {
          const wp = gridCellToWorld(originGx + b.dx, originGz + b.dz, SCHOOL_LAND_GRID_SIZE);
          const ghost = new THREE.Mesh(unitCubeGeo, mat);
          ghost.scale.setScalar(1.01);
          ghost.position.set(wp.x, b.dy + 0.5, wp.z);
          previewGroup.add(ghost);
        });
        setHoverInfo({ gx: originGx, gy: 0, gz: originGz });
        renderer.domElement.style.cursor = allInside ? 'copy' : 'not-allowed';
        return;
      }

      const valid = isInsideGrid(res.targetGx, res.targetGy, res.targetGz);
      const wp = gridCellToWorld(res.targetGx, res.targetGz, SCHOOL_LAND_GRID_SIZE);
      const ghost = new THREE.Mesh(unitCubeGeo, valid ? previewValidMat : previewInvalidMat);
      ghost.scale.setScalar(1.02);
      ghost.position.set(wp.x, res.targetGy + 0.5, wp.z);
      previewGroup.add(ghost);
      setHoverInfo(valid ? { gx: res.targetGx, gy: res.targetGy, gz: res.targetGz } : null);
      renderer.domElement.style.cursor = valid ? 'copy' : 'not-allowed';
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownClient = { x: e.clientX, y: e.clientY };
    };

    const onPointerMove = (e: PointerEvent) => {
      updateHoverPreview(e.clientX, e.clientY);
    };

    const onPointerUp = (e: PointerEvent) => {
      if (toolConfigRef.current.readOnly) return;
      const dragDist = Math.hypot(e.clientX - pointerDownClient.x, e.clientY - pointerDownClient.y);
      if (dragDist > 6) return;

      const res = getHoverPlacement(e.clientX, e.clientY);
      if (!res) return;

      const cfg = toolConfigRef.current;

      if (e.button === 2 || e.shiftKey || cfg.toolMode === 'erase') {
        if (res.hitBlock) {
          const out = removeSchoolLandBlock(
            blocksRef.current,
            res.hitBlock.gx,
            res.hitBlock.gy,
            res.hitBlock.gz
          );
          if (out.ok) {
            commitBlocksRef.current(out.blocks, true);
          }
        }
        return;
      }

      if (e.button !== 0) return;

      if (cfg.toolMode === 'place_structure') {
        const originGx = res.hitBlock ? res.hitBlock.gx : res.targetGx;
        const originGz = res.hitBlock ? res.hitBlock.gz : res.targetGz;
        const out = stampSchoolLandStructure(
          blocksRef.current,
          originGx,
          originGz,
          cfg.selectedStructureId,
          cfg.actorMeta
        );
        if (out.ok) {
          commitBlocksRef.current(out.blocks, true);
          emitAppToast({
            tone: 'success',
            title: 'วางสิ่งปลูกสร้างสำเร็จ',
            message: `เพิ่มบล็อก ${out.addedCount} ก้อน`,
          });
        } else if (out.errorTh) {
          emitAppToast({
            tone: 'warning',
            title: 'ไม่สามารถวางตรงนี้ได้',
            message: out.errorTh,
          });
        }
        return;
      }

      const placed = placeSchoolLandBlock(
        blocksRef.current,
        res.targetGx,
        res.targetGy,
        res.targetGz,
        cfg.selectedBlockType,
        cfg.actorMeta
      );
      if (placed.ok) {
        commitBlocksRef.current(placed.blocks, true);
      } else if (placed.errorTh) {
        emitAppToast({
          tone: 'warning',
          title: 'วางบล็อกไม่สำเร็จ',
          message: placed.errorTh,
        });
      }
    };

    const onContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('contextmenu', onContextMenu);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 900;
      const h = container.clientHeight || 620;
      const asp = w / Math.max(1, h);
      camera.left = -frustumHalf * asp;
      camera.right = frustumHalf * asp;
      camera.top = frustumHalf;
      camera.bottom = -frustumHalf;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglUnavailable(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    let rafId = 0;
    let disposed = false;
    let prevTime = performance.now();
    let lastTagUpdateMs = 0;
    const rawGl = renderer.getContext();
    const isWebGL2 =
      typeof WebGL2RenderingContext !== 'undefined' && rawGl instanceof WebGL2RenderingContext;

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
        if (
          status === gl2.ALREADY_SIGNALED ||
          status === gl2.CONDITION_SATISFIED ||
          status === gl2.WAIT_FAILED
        ) {
          gl2.deleteSync(sync);
          rafId = requestAnimationFrame(nextTick);
        } else {
          setTimeout(poll, 4);
        }
      };
      setTimeout(poll, 0);
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - prevTime) / 1000);
      prevTime = now;

      if (cameraSnapRef.current) {
        isSnappingCam = true;
        const q = ISO_CAMERA_QUADRANTS[cameraSnapRef.current.quadrant] || ISO_CAMERA_QUADRANTS[0];
        _camGoalPos.set(q.x, q.y, q.z);
        cameraSnapRef.current = null;
      }
      if (isSnappingCam) {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _camGoalPos.x, 7, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _camGoalPos.y, 7, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _camGoalPos.z, 7, dt);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, 0, 7, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, 0.8, 7, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, 0, 7, dt);
        if (camera.position.distanceTo(_camGoalPos) < 0.2) {
          isSnappingCam = false;
        }
      }
      controls.update();

      const wps = waypointsRef.current;
      if (studentAgents.length > 0 && wps.length > 0) {
        stepStudentLifeSimAgents(studentAgents, wps, dt);
        for (let i = 0; i < studentAgents.length; i++) {
          const ag = studentAgents[i];
          const rig = studentRigs[i];
          if (!rig) continue;
          rig.root.position.set(ag.x, 0, ag.z);
          rig.root.rotation.y = ag.yaw;
          applyStudentLifeAnimation(rig, ag.animation, ag.animPhase, dt);
        }
      }

      renderer.render(scene, camera);

      const w = container.clientWidth || 900;
      const h = container.clientHeight || 620;
      const shouldUpdateText = now - lastTagUpdateMs > 320;
      if (shouldUpdateText) lastTagUpdateMs = now;

      for (let i = 0; i < studentAgents.length; i++) {
        const ag = studentAgents[i];
        const tagEl = studentTagRefs.current[ag.profile.studentId];
        if (!tagEl) continue;
        _projVec.set(ag.x, 1.85, ag.z);
        _projVec.project(camera);
        if (_projVec.z < -1 || _projVec.z > 1) {
          tagEl.style.opacity = '0';
          continue;
        }
        const sx = (_projVec.x * 0.5 + 0.5) * w;
        const sy = (-_projVec.y * 0.5 + 0.5) * h;
        const outOfBounds = sx < 10 || sx > w - 10 || sy < 44 || sy > h - 56;
        tagEl.style.opacity = outOfBounds ? '0' : '1';
        tagEl.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;

        if (shouldUpdateText) {
          const actEl = studentActivityRefs.current[ag.profile.studentId];
          if (actEl) {
            actEl.textContent = STUDENT_ACTIVITY_LABELS_TH[ag.animation];
          }
        }
      }

      afterDraw(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      sceneSyncRef.current = null;
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('contextmenu', onContextMenu);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      envTarget.dispose();
      studentTracker.dispose();
      worldTracker.dispose();
      renderer.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plotMode]);

  const activeBlockMeta = useMemo(
    () => VOXEL_BLOCK_CATALOG.find((b) => b.type === selectedBlockType) || VOXEL_BLOCK_CATALOG[0],
    [selectedBlockType]
  );
  const activeStructMeta = useMemo(
    () => SCHOOL_LAND_STRUCTURES.find((s) => s.id === selectedStructureId) || SCHOOL_LAND_STRUCTURES[0],
    [selectedStructureId]
  );

  if (webglUnavailable) {
    return (
      <div className="fixed inset-0 z-50 bg-gradient-to-b from-[#7DD3FC] via-[#BAE6FD] to-[#DCFCE7] flex items-center justify-center p-6">
        <div className="max-w-lg w-full rounded-3xl game-panel p-6 text-center space-y-3 text-[#2C2218]">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-b from-emerald-400 to-emerald-600 border-b-4 border-emerald-700 text-white flex items-center justify-center mx-auto shadow-md">
            <Blocks className="w-6 h-6" />
          </div>
          <h3 className="text-base font-black text-[#2C2218]">
            {plotMode === 'dream_plot' ? `ที่ดินในฝันของ ${effectiveOwnerName}` : 'ที่ดินโรงเรียน Isometric Voxel 3D'}
          </h3>
          <p className="text-xs text-[#5B4935]">
            อุปกรณ์นี้ยังไม่รองรับ WebGL 3D ในขณะนี้ แต่ข้อมูลบล็อก ({blocks.length} บล็อก) ถูกบันทึกปลอดภัยแล้ว
          </p>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="game-btn-sky h-10 px-5 rounded-xl text-xs font-black cursor-pointer inline-flex items-center justify-center"
            >
              กลับหน้าเมืองจำลอง
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-gradient-to-b from-[#7DD3FC] via-[#BAE6FD] to-[#DCFCE7] select-none overflow-hidden">
      {/* Fullscreen Isometric Three.js Host (Zero Viewport Clutter) */}
      <div ref={hostRef} className="w-full h-full touch-none" />

      {/* Projected Checked-In Student Activity Labels */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden z-10">
        {checkedInProfiles.map((st) => (
          <div
            key={st.studentId}
            ref={(el) => {
              studentTagRefs.current[st.studentId] = el;
            }}
            style={{ opacity: 0, willChange: 'transform, opacity' }}
            className="game-card absolute top-0 left-0 px-2 py-0.5 rounded-lg flex items-center gap-1.5 whitespace-nowrap"
          >
            <span
              className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                st.status === 'late' ? 'bg-amber-500' : 'bg-emerald-500'
              }`}
            />
            <span className="text-[10px] font-black text-[#2C2218]">{st.shortNameTh}</span>
            <span
              ref={(el) => {
                studentActivityRefs.current[st.studentId] = el;
              }}
              className="text-[9px] text-sky-700 font-bold"
            >
              เช็คอินแล้ว
            </span>
          </div>
        ))}
      </div>

      {/* Minimal Top Corner Bar (Non-obstructive) */}
      <div className="pointer-events-none absolute top-3 left-3 right-3 z-20 flex items-center justify-between gap-2">
        <div className="pointer-events-auto game-hud-bar rounded-2xl px-3 py-1.5 flex items-center gap-2.5 text-[#2C2218]">
          <div className="w-7 h-7 rounded-xl bg-gradient-to-b from-emerald-400 to-emerald-600 border-b-2 border-emerald-700 text-white flex items-center justify-center shrink-0">
            <Blocks className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-xs sm:text-sm font-black text-[#2C2218] leading-tight whitespace-nowrap">
              {plotMode === 'dream_plot'
                ? readOnly
                  ? `เยี่ยมชมที่ดินในฝัน · ${effectiveOwnerName}`
                  : `ที่ดินในฝันของ${effectiveOwnerName}`
                : 'ที่ดินโรงเรียน · Isometric Voxel'}
            </h2>
            <p className="text-[10px] text-[#5B4935] font-mono font-bold tabular-nums">
              {blocks.length} บล็อก · เช็คอิน <Users className="w-3 h-3 inline mx-0.5 text-sky-600" />
              {checkedInProfiles.length}
              {hoverInfo ? ` · (${hoverInfo.gx},${hoverInfo.gy},${hoverInfo.gz})` : ''}
            </p>
          </div>
        </div>

        <div className="pointer-events-auto flex items-center gap-1.5">
          {plotMode === 'dream_plot' && onToggleHeart && (
            <button
              type="button"
              onClick={onToggleHeart}
              className={`h-9 px-3 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer tabular-nums ${
                likedByMe ? 'game-btn-rose' : 'game-btn-cream text-rose-600'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${likedByMe ? 'fill-white' : 'text-rose-500'}`} />
              <span>{heartsCount}</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleRotateCamera90}
            title={`หมุนมุมมอง 90° (${ISO_CAMERA_QUADRANTS[cameraQuadrant].label})`}
            className="game-btn-cream h-9 w-9 sm:w-auto sm:px-3 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <RotateCw className="w-3.5 h-3.5 text-sky-600" />
            <span className="hidden sm:inline">90°</span>
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="game-btn-rose h-9 px-3 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <X className="w-4 h-4" />
              <span className="hidden sm:inline">กลับเมือง</span>
            </button>
          )}
        </div>
      </div>

      {/* Minimal Bottom Corner Popup Trigger */}
      <div className="pointer-events-none absolute bottom-3 left-3 right-3 z-20 flex items-end justify-center gap-2">
        {!readOnly && (
          <button
            type="button"
            onClick={() => setToolsPopupOpen(true)}
            className="pointer-events-auto game-btn-emerald h-10 px-4 rounded-xl text-xs font-black flex items-center gap-2 cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>
              เครื่องมือสร้าง:{' '}
              {toolMode === 'erase'
                ? 'ลบบล็อก'
                : toolMode === 'place_structure'
                  ? activeStructMeta.nameTh
                  : activeBlockMeta.nameTh}
            </span>
          </button>
        )}
        {!readOnly && undoStack.length > 0 && (
          <button
            type="button"
            onClick={handleUndo}
            title="ย้อนกลับ 1 ขั้น"
            className="pointer-events-auto game-btn-amber h-10 px-3 rounded-xl text-xs font-black flex items-center gap-1 cursor-pointer"
          >
            <Undo2 className="w-4 h-4" />
          </button>
        )}
        {plotMode === 'dream_plot' && !readOnly && onEnterInteriorRoom && (
          <button
            type="button"
            onClick={onEnterInteriorRoom}
            className="pointer-events-auto game-btn-violet h-10 px-4 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span>เข้าตกแต่งห้อง 3D</span>
          </button>
        )}
      </div>

      {/* Tactile Pop-up Voxel Builder Tools Dialog */}
      {toolsPopupOpen && !readOnly && (
        <div
          className="fixed inset-0 z-30 bg-[#1E293B]/45 flex items-center justify-center p-4"
          onClick={() => setToolsPopupOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-xl w-full rounded-3xl game-panel overflow-hidden text-[#2C2218]"
          >
            <div className="game-header-bar px-5 py-3.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-b from-emerald-400 to-emerald-600 border-b-2 border-emerald-700 text-white flex items-center justify-center shrink-0">
                  <Hammer className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-black text-[#2C2218]">เครื่องมือสร้างบล็อก Voxel</h3>
              </div>
              <button
                type="button"
                onClick={() => setToolsPopupOpen(false)}
                className="game-btn-cream w-8 h-8 rounded-xl flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="game-tab-tray p-1.5 rounded-2xl grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'place_block', label: 'วางบล็อกเดี่ยว', icon: Hammer },
                    { id: 'place_structure', label: 'วางอาคารชุด', icon: Building2 },
                    { id: 'erase', label: 'ลบบล็อก', icon: Eraser },
                  ] as const
                ).map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setToolMode(id)}
                    className={`h-10 px-3 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer ${
                      toolMode === id
                        ? id === 'erase'
                          ? 'game-btn-rose'
                          : 'game-btn-emerald'
                        : 'game-btn-cream'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{label}</span>
                  </button>
                ))}
              </div>

              {toolMode === 'place_block' && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {VOXEL_BLOCK_CATALOG.map((blk) => {
                    const active = selectedBlockType === blk.type;
                    return (
                      <button
                        key={blk.type}
                        type="button"
                        onClick={() => {
                          setSelectedBlockType(blk.type);
                          setToolsPopupOpen(false);
                        }}
                        className={`p-2.5 rounded-2xl text-left flex items-center gap-2 cursor-pointer transition ${
                          active
                            ? 'game-btn-emerald'
                            : 'game-card hover:-translate-y-0.5 text-[#2C2218]'
                        }`}
                      >
                        <span
                          className="w-5 h-5 rounded-md border-2 border-white/80 shadow-sm shrink-0"
                          style={{ backgroundColor: blk.colorHex }}
                        />
                        <span className="text-xs font-bold truncate">{blk.nameTh}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {toolMode === 'place_structure' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {SCHOOL_LAND_STRUCTURES.map((st) => {
                    const active = selectedStructureId === st.id;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => {
                          setSelectedStructureId(st.id);
                          setToolsPopupOpen(false);
                        }}
                        className={`p-3 rounded-2xl text-left cursor-pointer transition ${
                          active
                            ? 'game-btn-violet'
                            : 'game-card hover:-translate-y-0.5 text-[#2C2218]'
                        }`}
                      >
                        <p className="text-xs font-black">{st.nameTh}</p>
                        <p className={`text-[11px] mt-0.5 ${active ? 'text-violet-100' : 'text-[#6E5C46]'}`}>
                          {st.descTh}
                        </p>
                      </button>
                    );
                  })}
                </div>
              )}

              {toolMode === 'erase' && (
                <div className="p-3 rounded-2xl bg-gradient-to-r from-rose-50 to-amber-50 border-2 border-rose-300 text-xs font-semibold text-rose-800 flex items-center gap-2">
                  <Compass className="w-4 h-4 text-rose-500 shrink-0" />
                  <span>กดปิดหน้าต่างนี้แล้วคลิกบล็อกที่ต้องการลบ (หรือ Shift+คลิก / คลิกขวา ในโหมดวางบล็อก)</span>
                </div>
              )}

              <div className="pt-3 border-t-2 border-[#E7DCC4] flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      handleResetStarter();
                      setToolsPopupOpen(false);
                    }}
                    className="game-btn-cream h-9 px-3 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-sky-600" />
                    <span>รีเซ็ตแบบเริ่มต้น</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      handleClearLand();
                      setToolsPopupOpen(false);
                    }}
                    className="game-btn-rose h-9 px-3 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>ล้างทั้งหมด</span>
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setToolsPopupOpen(false)}
                  className="game-btn-emerald h-9 px-4 rounded-xl text-xs font-black cursor-pointer"
                >
                  ตกลง · เริ่มวางบล็อก
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
