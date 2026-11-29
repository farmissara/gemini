import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  Blocks,
  Building2,
  ChevronDown,
  ChevronUp,
  Compass,
  Eraser,
  Hammer,
  RotateCcw,
  RotateCw,
  Trash2,
  Undo2,
  Users,
  X,
} from 'lucide-react';
import type { AttendanceRecord, AuthUser, Student } from '../../../types';
import { emitAppToast } from '../../common/ToastProvider';
import {
  createStarterSchoolLandBlocks,
  deriveCheckedInStudentProfiles,
  extractVoxelStructureWaypoints,
  gridCellToWorld,
  loadSchoolLandBlocks,
  placeSchoolLandBlock,
  removeSchoolLandBlock,
  saveSchoolLandBlocks,
  SCHOOL_LAND_GRID_SIZE,
  SCHOOL_LAND_MAX_HEIGHT,
  SCHOOL_LAND_STRUCTURES,
  stampSchoolLandStructure,
  stepStudentLifeSimAgents,
  STUDENT_ACTIVITY_LABELS_TH,
  createStudentLifeSimAgents,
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

function createSchoolPlotGrassTexture(): THREE.CanvasTexture {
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
          ctx.fillStyle = even ? '#5c913b' : '#528334';
        } else {
          ctx.fillStyle = even ? '#74b843' : '#68aa3b';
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
  onClose,
}) => {
  const effectiveSchoolId = schoolId || currentUser?.schoolId || 'default-school';
  const actorMeta = useMemo(
    () => ({
      name: currentUser?.fullNameTh || currentUser?.fullNameEn || 'ครู/นักเรียน',
      role: currentUser?.role || 'student',
    }),
    [currentUser]
  );

  const [blocks, setBlocks] = useState<SchoolLandBlock[]>(() => loadSchoolLandBlocks(effectiveSchoolId));
  const [undoStack, setUndoStack] = useState<SchoolLandBlock[][]>([]);
  const [toolMode, setToolMode] = useState<VoxelBuildTool>('place_block');
  const [selectedBlockType, setSelectedBlockType] = useState<VoxelBlockType>('brick');
  const [selectedStructureId, setSelectedStructureId] = useState<SchoolLandStructureId>('classroom_pavilion');
  const [cameraQuadrant, setCameraQuadrant] = useState(0);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [hoverInfo, setHoverInfo] = useState<{ gx: number; gy: number; gz: number } | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  // Sync blocks when schoolId switches
  useEffect(() => {
    setBlocks(loadSchoolLandBlocks(effectiveSchoolId));
    setUndoStack([]);
  }, [effectiveSchoolId]);

  const checkedInProfiles = useMemo(
    () => deriveCheckedInStudentProfiles(students, attendance, { maxAgents: 14 }),
    [students, attendance]
  );

  const waypoints = useMemo(() => extractVoxelStructureWaypoints(blocks), [blocks]);

  const commitBlocks = useCallback(
    (nextBlocks: SchoolLandBlock[], recordUndo = true) => {
      setBlocks((prev) => {
        if (recordUndo) {
          setUndoStack((hist) => [...hist.slice(-24), prev]);
        }
        saveSchoolLandBlocks(effectiveSchoolId, nextBlocks);
        return nextBlocks;
      });
    },
    [effectiveSchoolId]
  );

  const handleUndo = useCallback(() => {
    setUndoStack((hist) => {
      if (hist.length === 0) return hist;
      const previous = hist[hist.length - 1];
      setBlocks(previous);
      saveSchoolLandBlocks(effectiveSchoolId, previous);
      return hist.slice(0, -1);
    });
  }, [effectiveSchoolId]);

  const handleResetStarter = useCallback(() => {
    const starter = createStarterSchoolLandBlocks();
    commitBlocks(starter, true);
    emitAppToast({
      tone: 'success',
      title: 'รีเซ็ตลานโรงเรียนเริ่มต้นแล้ว',
      message: 'วางศาลาเรียน หอสมุดจิ๋ว และแปลงเกษตรครบพร้อมใช้งาน',
    });
  }, [commitBlocks]);

  const handleClearLand = useCallback(() => {
    commitBlocks([], true);
    emitAppToast({
      tone: 'info',
      title: 'เคลียร์ที่ดินโรงเรียนแล้ว',
      message: 'สามารถวางบล็อกและอาคารใหม่ หรือกดย้อนกลับเพื่อกู้คืนได้',
    });
  }, [commitBlocks]);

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
  });
  toolConfigRef.current = {
    toolMode,
    selectedBlockType,
    selectedStructureId,
    actorMeta,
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
  }, [toolMode, selectedBlockType, selectedStructureId]);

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
    scene.background = new THREE.Color('#c7e7ff');
    scene.fog = new THREE.FogExp2('#c7e7ff', 0.0085);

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

    // School Land Plinth & 16x16 Isometric Grass Grid
    const worldTracker = new IslandAssetTracker();
    const grassTex = worldTracker.trackTex(createSchoolPlotGrassTexture());

    const outerMeadow = new THREE.Mesh(
      worldTracker.trackGeo(new THREE.BoxGeometry(42, 1.4, 42)),
      worldTracker.mat({ color: '#86c25b', roughness: 0.94 })
    );
    outerMeadow.position.y = -1.15;
    outerMeadow.receiveShadow = !isSoftwareGl;
    scene.add(outerMeadow);

    // Warm soil & timber curb frame around 16x16 School Land
    const soilSlab = new THREE.Mesh(
      worldTracker.trackGeo(new THREE.BoxGeometry(SCHOOL_LAND_GRID_SIZE + 0.7, 0.9, SCHOOL_LAND_GRID_SIZE + 0.7)),
      worldTracker.mat({ color: '#78350f', roughness: 0.88 })
    );
    soilSlab.position.y = -0.5;
    soilSlab.receiveShadow = !isSoftwareGl;
    scene.add(soilSlab);

    const plotFloorGeo = worldTracker.trackGeo(new THREE.BoxGeometry(SCHOOL_LAND_GRID_SIZE, 0.2, SCHOOL_LAND_GRID_SIZE));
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

    const gridHelper = new THREE.GridHelper(SCHOOL_LAND_GRID_SIZE, SCHOOL_LAND_GRID_SIZE, '#ffffff', '#ffffff');
    gridHelper.position.y = 0.008;
    const gridMats = Array.isArray(gridHelper.material) ? gridHelper.material : [gridHelper.material];
    gridMats.forEach((m) => {
      m.transparent = true;
      m.opacity = 0.28;
      worldTracker.trackMat(m);
    });
    worldTracker.trackGeo(gridHelper.geometry);
    scene.add(gridHelper);

    // Shared voxel unit geometry + edge wireframe for crisp block definition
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

    // Placed Voxel Blocks Group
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

    // Ghost Hover Preview Group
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

      // Preserve existing agent positions if same student remains checked-in
      const prevMap = new Map<string, StudentLifeSimAgent>();
      studentAgents.forEach((a) => prevMap.set(a.profile.studentId, a));

      const fresh = createStudentLifeSimAgents(profiles, wps);
      studentAgents = fresh.map((ag) => {
        const old = prevMap.get(ag.profile.studentId);
        if (old) {
          return {
            ...old,
            profile: ag.profile,
          };
        }
        return ag;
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

    // Raycast Placement Helpers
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
        const addGx = hitBlock.gx + Math.round(_hitNormal.x);
        const addGy = hitBlock.gy + Math.round(_hitNormal.y);
        const addGz = hitBlock.gz + Math.round(_hitNormal.z);
        return {
          hitBlock,
          targetGx: addGx,
          targetGy: addGy,
          targetGz: addGz,
        };
      }

      // Hit ground grass plot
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
      const res = getHoverPlacement(clientX, clientY);
      clearPreview();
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

      // place_block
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
      const dragDist = Math.hypot(e.clientX - pointerDownClient.x, e.clientY - pointerDownClient.y);
      if (dragDist > 6) return;

      const res = getHoverPlacement(e.clientX, e.clientY);
      if (!res) return;

      const cfg = toolConfigRef.current;

      // Right-click or Shift+Click deletes hovered block quickly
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
            title: 'สร้างโครงสร้างบนที่ดินโรงเรียนแล้ว',
            message: `วางบล็อกเพิ่ม ${out.addedCount} ก้อน`,
          });
        } else if (out.errorTh) {
          emitAppToast({
            tone: 'warning',
            title: 'ไม่สามารถวางโครงสร้างตรงนี้ได้',
            message: out.errorTh,
          });
        }
        return;
      }

      // Single block placement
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

      // 1. Isometric 90-degree camera snap transition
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

      // 2. Checked-In Student Life Simulation Step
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

      // 3. Project Checked-In Student Labels cleanly (no React re-renders per frame)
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
    // Scene initializes once cleanly; dynamic changes sync via sceneSyncRef
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (webglUnavailable) {
    return (
      <div className="fixed inset-0 z-50 bg-[#0b1526] flex items-center justify-center p-6">
        <div className="max-w-lg w-full rounded-2xl bg-slate-900 border border-white/15 p-6 text-center space-y-3">
          <Blocks className="w-10 h-10 text-emerald-400 mx-auto" />
          <h3 className="text-base font-bold text-white">ที่ดินโรงเรียน Isometric Voxel 3D</h3>
          <p className="text-xs text-slate-300">
            อุปกรณ์นี้ยังไม่รองรับ WebGL 3D ในขณะนี้ แต่ข้อมูลบล็อกที่วางไว้ ({blocks.length} บล็อก) และนักเรียนที่เช็คอิน ({checkedInProfiles.length} คน) ยังคงบันทึกปลอดภัย
          </p>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold cursor-pointer"
            >
              กลับหน้าเมืองจำลอง
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#0b1526] select-none overflow-hidden">
      {/* Fullscreen Isometric Three.js Host */}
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
            className="absolute top-0 left-0 px-2 py-0.5 rounded-md bg-[#09111f]/90 border border-white/15 shadow-lg flex items-center gap-1.5 whitespace-nowrap"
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
              className="text-[9px] text-cyan-300 font-medium"
            >
              เช็คอินแล้ว
            </span>
          </div>
        ))}
      </div>

      {/* Compact Top Header Bar */}
      <div className="pointer-events-none absolute top-3 left-3 right-3 z-20 flex items-start justify-between gap-2">
        <div className="pointer-events-auto rounded-xl bg-[#0B1222]/94 border border-white/15 px-3 py-2 shadow-xl flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 flex items-center justify-center shrink-0">
              <Blocks className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-xs sm:text-sm font-bold text-white leading-tight">
                ที่ดินโรงเรียน · Isometric Voxel Land
              </h2>
              <p className="text-[11px] text-slate-300 font-mono tabular-nums">
                พื้นที่ {SCHOOL_LAND_GRID_SIZE}×{SCHOOL_LAND_GRID_SIZE} · {blocks.length} บล็อก ·{' '}
                {waypoints.length} โครงสร้าง
                {hoverInfo ? ` · พิกัด (${hoverInfo.gx}, ${hoverInfo.gy}, ${hoverInfo.gz})` : ''}
              </p>
            </div>
          </div>

          <span className="hidden sm:inline-block w-px h-6 bg-white/12" />

          <div className="flex items-center gap-1.5 text-xs">
            <Users className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
            <span className="font-bold text-white tabular-nums">{checkedInProfiles.length} คน</span>
            <span className="text-slate-300 text-[11px] hidden sm:inline">
              นักเรียนที่เช็คอินกำลังเดินทำกิจกรรมบนพื้นที่โรงเรียน
            </span>
          </div>
        </div>

        <div className="pointer-events-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleRotateCamera90}
            title={`หมุนมุมมอง Isometric 90° (${ISO_CAMERA_QUADRANTS[cameraQuadrant].label})`}
            className="h-9 px-3 rounded-xl bg-[#0B1222]/94 hover:bg-slate-800 border border-white/15 text-cyan-300 text-xs font-bold flex items-center gap-1.5 shadow-xl cursor-pointer whitespace-nowrap"
          >
            <RotateCw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">หมุนมุมมอง 90°</span>
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-xl cursor-pointer whitespace-nowrap"
            >
              <X className="w-4 h-4" />
              <span>กลับเมือง 3D</span>
            </button>
          )}
        </div>
      </div>

      {/* Collapsible Bottom Voxel Builder Dock */}
      <div className="pointer-events-none absolute bottom-3 left-3 right-3 z-20 flex flex-col items-center gap-1.5">
        <div className="pointer-events-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setDockCollapsed((v) => !v)}
            className="h-7 px-3 rounded-lg bg-[#0B1222]/94 hover:bg-slate-800 border border-white/15 text-slate-200 text-[11px] font-bold flex items-center gap-1 shadow-lg cursor-pointer"
          >
            {dockCollapsed ? (
              <>
                <ChevronUp className="w-3.5 h-3.5 text-emerald-300" />
                <span>เปิดแถบเครื่องมือสร้าง</span>
              </>
            ) : (
              <>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                <span>ซ่อนแถบเครื่องมือ</span>
              </>
            )}
          </button>
        </div>

        {!dockCollapsed && (
          <div className="pointer-events-auto max-w-4xl w-full sm:w-auto rounded-2xl bg-[#0B1222]/95 border border-white/15 p-2.5 shadow-2xl space-y-2">
            {/* Row 1: Tool Modes + Quick Actions */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1">
                {(
                  [
                    { id: 'place_block', label: 'วางบล็อกเดี่ยว', icon: Hammer, active: 'bg-emerald-600 text-white' },
                    { id: 'place_structure', label: 'วางอาคารสำเร็จรูป', icon: Building2, active: 'bg-indigo-600 text-white' },
                    { id: 'erase', label: 'ลบบล็อก', icon: Eraser, active: 'bg-rose-600 text-white' },
                  ] as const
                ).map(({ id, label, icon: Icon, active }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setToolMode(id)}
                    className={`h-8 px-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition whitespace-nowrap ${
                      toolMode === id
                        ? `${active} shadow`
                        : 'bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{label}</span>
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={handleUndo}
                  disabled={undoStack.length === 0}
                  className="h-8 px-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-40 border border-white/10 text-amber-300 text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                  <span>ย้อนกลับ</span>
                </button>
                <button
                  type="button"
                  onClick={handleResetStarter}
                  className="h-8 px-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-cyan-300 text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">ลานเริ่มต้น</span>
                </button>
                <button
                  type="button"
                  onClick={handleClearLand}
                  className="h-8 px-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-rose-300 text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">ล้างพื้นที่</span>
                </button>
              </div>
            </div>

            {/* Row 2: Block Palette or Preset Structures */}
            {toolMode === 'place_block' && (
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                {VOXEL_BLOCK_CATALOG.map((blk) => {
                  const isActive = selectedBlockType === blk.type;
                  return (
                    <button
                      key={blk.type}
                      type="button"
                      onClick={() => setSelectedBlockType(blk.type)}
                      className={`h-9 px-2.5 rounded-xl border text-xs font-bold flex items-center gap-2 shrink-0 cursor-pointer transition ${
                        isActive
                          ? 'bg-emerald-600/25 border-emerald-400 text-white shadow'
                          : 'bg-slate-900 border-white/10 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      <span
                        className="w-4 h-4 rounded border border-white/25 shrink-0"
                        style={{ backgroundColor: blk.colorHex }}
                      />
                      <span className="whitespace-nowrap">{blk.nameTh}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {toolMode === 'place_structure' && (
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                {SCHOOL_LAND_STRUCTURES.map((st) => {
                  const isActive = selectedStructureId === st.id;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setSelectedStructureId(st.id)}
                      className={`px-3 py-1.5 rounded-xl border text-left shrink-0 cursor-pointer transition ${
                        isActive
                          ? 'bg-indigo-600 border-indigo-300 text-white'
                          : 'bg-slate-900 border-white/10 text-slate-200 hover:bg-slate-800'
                      }`}
                    >
                      <p className="text-xs font-bold whitespace-nowrap">{st.nameTh}</p>
                      <p className="text-[10px] text-slate-300 font-mono tabular-nums">
                        {st.blocks.length} บล็อก · {st.descTh.slice(0, 28)}...
                      </p>
                    </button>
                  );
                })}
              </div>
            )}

            {toolMode === 'erase' && (
              <div className="px-2 py-1 text-[11px] text-rose-200 flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                <span>คลิกที่บล็อกที่ต้องการลบ (หรือกด Shift + คลิก / คลิกขวา ในโหมดวางบล็อกเพื่อลบได้ทันที)</span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
