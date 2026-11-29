import * as THREE from 'three';
import {
  CROP_MAP,
  DEFAULT_FARM_OWNER_CHARACTER,
  type BuildingId,
  type CropId,
  type FarmOwnerCharacter,
  type FarmTool,
  type VisitorRequest,
} from '../../../lib/schoolFarmEngine';
import type { Farm3DTextureBundle } from './farm3dTextures';

export type LandmarkAction =
  | 'barn'
  | 'wheel'
  | 'market'
  | 'shop'
  | 'mail'
  | 'visitors'
  | 'pond'
  | 'character';

export interface AnimatedWorldHandles {
  wheelDisc?: THREE.Object3D;
  truckGroup?: THREE.Object3D;
  truckBasePos?: THREE.Vector3;
  ducks: Array<{ mesh: THREE.Object3D; baseAngle: number; radiusX: number; radiusZ: number }>;
  pondRippleRing?: THREE.Mesh;
  clouds: Array<{ mesh: THREE.Object3D; speed: number; baseX: number }>;
  visitorsRoot: THREE.Group;
}

export class Farm3DAssetFactory {
  private geos: THREE.BufferGeometry[] = [];
  private mats = new Map<string, THREE.Material>();

  trackGeo<T extends THREE.BufferGeometry>(g: T): T {
    this.geos.push(g);
    return g;
  }

  getMat(
    key: string,
    opts: THREE.MeshStandardMaterialParameters & { physical?: boolean }
  ): THREE.MeshStandardMaterial {
    const existing = this.mats.get(key);
    if (existing) return existing as THREE.MeshStandardMaterial;
    const { physical, ...params } = opts;
    const mat = physical
      ? new THREE.MeshPhysicalMaterial(params)
      : new THREE.MeshStandardMaterial(params);
    this.mats.set(key, mat);
    return mat;
  }

  enableShadows(obj: THREE.Object3D, cast = true, receive = true) {
    obj.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        child.castShadow = cast;
        child.receiveShadow = receive;
      }
    });
  }

  box(w: number, h: number, d: number, key: string, matOpts: THREE.MeshStandardMaterialParameters) {
    const mesh = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(w, h, d)), this.getMat(key, matOpts));
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  cyl(
    rt: number,
    rb: number,
    h: number,
    seg: number,
    key: string,
    matOpts: THREE.MeshStandardMaterialParameters
  ) {
    const mesh = new THREE.Mesh(
      this.trackGeo(new THREE.CylinderGeometry(rt, rb, h, seg)),
      this.getMat(key, matOpts)
    );
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  cone(r: number, h: number, seg: number, key: string, matOpts: THREE.MeshStandardMaterialParameters) {
    const mesh = new THREE.Mesh(
      this.trackGeo(new THREE.ConeGeometry(r, h, seg)),
      this.getMat(key, matOpts)
    );
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  sphere(r: number, segW: number, segH: number, key: string, matOpts: THREE.MeshStandardMaterialParameters) {
    const mesh = new THREE.Mesh(
      this.trackGeo(new THREE.SphereGeometry(r, segW, segH)),
      this.getMat(key, matOpts)
    );
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  buildCropGroup(cropId: CropId, stageRatio: number, isReady: boolean): THREE.Group {
    const g = new THREE.Group();

    // Stage 0: freshly planted seeds in 3 mini earth mounds
    if (stageRatio <= 0) {
      for (const [ox, oz] of [
        [-0.22, -0.1],
        [0.02, 0.14],
        [0.22, -0.06],
      ]) {
        const mound = this.sphere(0.08, 8, 6, 'seed-mound', { color: 0x5c3012, roughness: 0.95 });
        mound.scale.set(1.2, 0.45, 1.1);
        mound.position.set(ox, 0.02, oz);
        g.add(mound);

        const seed = this.sphere(0.04, 8, 6, 'seed-kernel', { color: 0xfde68a, roughness: 0.5 });
        seed.scale.set(1.2, 0.7, 0.9);
        seed.position.set(ox, 0.055, oz);
        g.add(seed);
      }
      return g;
    }

    // Stage 1: tender twin-leaf sprout
    if (stageRatio < 0.5) {
      const stem = this.cyl(0.022, 0.03, 0.24, 6, 'leaf-stem', { color: 0x15803d, roughness: 0.72 });
      stem.position.y = 0.12;
      g.add(stem);

      for (const dir of [-1, 1]) {
        const leaf = this.sphere(0.1, 8, 6, 'sprout-leaf', { color: 0x4ade80, roughness: 0.55 });
        leaf.scale.set(1.35, 0.35, 0.75);
        leaf.position.set(dir * 0.11, 0.22, 0);
        leaf.rotation.z = dir * -0.45;
        g.add(leaf);
      }
      return g;
    }

    // Stage 2: flowering lush mid-growth bush
    if (!isReady) {
      const accentHex = CROP_MAP[cropId]?.accentColor || '#fef08a';
      for (const [ox, oy, oz, rad] of [
        [-0.14, 0.16, 0.06, 0.17],
        [0.14, 0.15, -0.05, 0.16],
        [0, 0.24, 0, 0.19],
      ]) {
        const bush = this.sphere(rad, 10, 8, 'mid-bush', { color: 0x22c55e, roughness: 0.68 });
        bush.scale.set(1.1, 0.9, 1.05);
        bush.position.set(ox, oy, oz);
        g.add(bush);
      }
      for (const [fx, fy, fz] of [
        [-0.08, 0.36, 0.09],
        [0.11, 0.32, -0.06],
      ]) {
        const bud = this.sphere(0.055, 8, 6, `bud-${accentHex}`, { color: accentHex, roughness: 0.4 });
        bud.position.set(fx, fy, fz);
        g.add(bud);
      }
      return g;
    }

    // Stage 3: rich species-specific harvestable 3D crop
    const harvestRoot = new THREE.Group();
    harvestRoot.userData.animateKind = 'harvestReady';

    switch (cropId) {
      case 'corn': {
        for (const [ox, oz, h] of [
          [-0.16, -0.08, 0.74],
          [0.14, 0.06, 0.82],
          [0.0, -0.14, 0.68],
        ]) {
          const stalk = this.cyl(0.03, 0.045, h, 7, 'corn-stalk', { color: 0x16a34a, roughness: 0.7 });
          stalk.position.set(ox, h / 2, oz);
          harvestRoot.add(stalk);

          const cob = this.cyl(0.065, 0.055, 0.25, 8, 'corn-cob', { color: 0xfacc15, roughness: 0.42 });
          cob.position.set(ox + 0.05, h * 0.64, oz + 0.04);
          cob.rotation.z = -0.35;
          harvestRoot.add(cob);

          const husk = this.cone(0.09, 0.22, 6, 'corn-husk', { color: 0x4ade80, roughness: 0.68 });
          husk.position.set(ox - 0.02, h * 0.56, oz);
          husk.rotation.z = 0.4;
          harvestRoot.add(husk);
        }
        break;
      }
      case 'carrot': {
        for (const [ox, oz] of [
          [-0.18, 0.05],
          [0.02, -0.12],
          [0.18, 0.1],
        ]) {
          const root = this.cone(0.075, 0.16, 8, 'carrot-body', { color: 0xf97316, roughness: 0.5 });
          root.rotation.x = Math.PI;
          root.position.set(ox, 0.06, oz);
          harvestRoot.add(root);

          for (let i = -1; i <= 1; i += 1) {
            const frond = this.cone(0.04, 0.24, 5, 'carrot-top', { color: 0x22c55e, roughness: 0.65 });
            frond.position.set(ox + i * 0.035, 0.22, oz);
            frond.rotation.z = i * -0.25;
            harvestRoot.add(frond);
          }
        }
        break;
      }
      case 'tomato': {
        const bush = this.sphere(0.28, 10, 8, 'tomato-bush', { color: 0x16a34a, roughness: 0.7 });
        bush.scale.set(1.1, 1.15, 1.05);
        bush.position.y = 0.26;
        harvestRoot.add(bush);
        for (const [tx, ty, tz] of [
          [-0.18, 0.22, 0.16],
          [0.16, 0.26, 0.14],
          [0.02, 0.39, -0.12],
          [-0.1, 0.34, -0.14],
        ]) {
          const tom = this.sphere(0.075, 10, 8, 'tomato-fruit', { color: 0xef4444, roughness: 0.24 });
          tom.position.set(tx, ty, tz);
          harvestRoot.add(tom);
        }
        break;
      }
      case 'strawberry': {
        const leaves = this.sphere(0.26, 10, 8, 'berry-leaves', { color: 0x15803d, roughness: 0.68 });
        leaves.scale.set(1.2, 0.65, 1.15);
        leaves.position.y = 0.15;
        harvestRoot.add(leaves);
        for (const [sx, sy, sz] of [
          [-0.18, 0.14, 0.16],
          [0.16, 0.16, 0.14],
          [0.02, 0.22, -0.18],
        ]) {
          const berry = this.cone(0.068, 0.13, 8, 'strawberry-fruit', { color: 0xf43f5e, roughness: 0.35 });
          berry.rotation.x = Math.PI;
          berry.position.set(sx, sy, sz);
          harvestRoot.add(berry);
        }
        break;
      }
      case 'sunflower': {
        for (const [ox, oz, h] of [
          [-0.12, 0.08, 0.64],
          [0.12, -0.06, 0.78],
        ]) {
          const stalk = this.cyl(0.028, 0.036, h, 7, 'sun-stalk', { color: 0x16a34a, roughness: 0.72 });
          stalk.position.set(ox, h / 2, oz);
          harvestRoot.add(stalk);

          const disc = this.cyl(0.18, 0.18, 0.04, 12, 'sun-petals', { color: 0xfacc15, roughness: 0.45 });
          disc.rotation.x = Math.PI * 0.38;
          disc.position.set(ox, h + 0.04, oz + 0.04);
          harvestRoot.add(disc);

          const core = this.cyl(0.09, 0.09, 0.055, 10, 'sun-core', { color: 0x78350f, roughness: 0.8 });
          core.rotation.x = Math.PI * 0.38;
          core.position.set(ox, h + 0.04, oz + 0.045);
          harvestRoot.add(core);
        }
        break;
      }
      case 'jasmine_rice': {
        for (let i = 0; i < 6; i += 1) {
          const ang = (i / 6) * Math.PI * 2;
          const blade = this.cyl(0.018, 0.03, 0.56, 5, 'rice-stalk', { color: 0xca8a04, roughness: 0.65 });
          blade.position.set(Math.cos(ang) * 0.12, 0.26, Math.sin(ang) * 0.12);
          blade.rotation.z = -Math.cos(ang) * 0.32;
          blade.rotation.x = Math.sin(ang) * 0.32;
          harvestRoot.add(blade);

          const grain = this.sphere(0.055, 7, 6, 'rice-ear', { color: 0xfef08a, roughness: 0.48 });
          grain.scale.set(0.8, 1.8, 0.8);
          grain.position.set(Math.cos(ang) * 0.22, 0.49, Math.sin(ang) * 0.22);
          harvestRoot.add(grain);
        }
        break;
      }
      case 'butterfly_pea': {
        const trellis = this.box(0.46, 0.44, 0.05, 'pea-trellis', { color: 0x92400e, roughness: 0.8 });
        trellis.position.y = 0.24;
        harvestRoot.add(trellis);
        const vine = this.box(0.42, 0.38, 0.12, 'pea-vine', { color: 0x15803d, roughness: 0.72 });
        vine.position.y = 0.25;
        harvestRoot.add(vine);
        for (const [fx, fy, fz] of [
          [-0.14, 0.36, 0.09],
          [0.12, 0.3, -0.09],
          [0, 0.42, 0.08],
          [-0.08, 0.18, -0.08],
        ]) {
          const flower = this.sphere(0.068, 8, 6, 'pea-bloom', { color: 0x4f46e5, roughness: 0.35 });
          flower.position.set(fx, fy, fz);
          harvestRoot.add(flower);
        }
        break;
      }
      case 'pandan': {
        for (let i = 0; i < 8; i += 1) {
          const ang = (i / 8) * Math.PI * 2;
          const sword = this.cone(0.055, 0.56, 4, 'pandan-leaf', { color: i % 2 === 0 ? 0x16a34a : 0x22c55e, roughness: 0.55 });
          sword.position.set(Math.cos(ang) * 0.11, 0.25, Math.sin(ang) * 0.11);
          sword.rotation.z = -Math.cos(ang) * 0.38;
          sword.rotation.x = Math.sin(ang) * 0.38;
          harvestRoot.add(sword);
        }
        break;
      }
      case 'coconut': {
        const trunk = this.cyl(0.06, 0.09, 0.62, 8, 'palm-trunk', { color: 0x92400e, roughness: 0.85 });
        trunk.position.y = 0.31;
        trunk.rotation.z = 0.08;
        harvestRoot.add(trunk);
        for (let i = 0; i < 6; i += 1) {
          const ang = (i / 6) * Math.PI * 2;
          const frond = this.box(0.46, 0.035, 0.12, 'palm-frond', { color: 0x16a34a, roughness: 0.6 });
          frond.position.set(Math.cos(ang) * 0.22 - 0.03, 0.62, Math.sin(ang) * 0.22);
          frond.rotation.y = -ang;
          frond.rotation.z = -0.28;
          harvestRoot.add(frond);
        }
        for (const [cx, cz] of [
          [-0.08, 0.06],
          [0.06, -0.04],
          [0.02, 0.09],
        ]) {
          const nut = this.sphere(0.075, 8, 6, 'coconut-nut', { color: 0x65a30d, roughness: 0.45 });
          nut.position.set(cx, 0.53, cz);
          harvestRoot.add(nut);
        }
        break;
      }
      case 'mango': {
        const trunk = this.cyl(0.06, 0.085, 0.44, 7, 'mango-trunk', { color: 0x78350f, roughness: 0.85 });
        trunk.position.y = 0.22;
        harvestRoot.add(trunk);
        const crown = this.sphere(0.32, 10, 8, 'mango-crown', { color: 0x16a34a, roughness: 0.68 });
        crown.scale.set(1.1, 0.85, 1.1);
        crown.position.y = 0.54;
        harvestRoot.add(crown);
        for (const [mx, my, mz] of [
          [-0.22, 0.42, 0.14],
          [0.2, 0.46, 0.12],
          [0, 0.44, -0.22],
        ]) {
          const mango = this.sphere(0.072, 8, 6, 'mango-fruit', { color: 0xfbbf24, roughness: 0.3 });
          mango.scale.set(0.85, 1.3, 0.85);
          mango.position.set(mx, my, mz);
          harvestRoot.add(mango);
        }
        break;
      }
      case 'pumpkin': {
        for (const [px, pz, rad] of [
          [-0.14, 0.08, 0.17],
          [0.14, -0.08, 0.15],
        ]) {
          const gourd = this.sphere(rad, 10, 8, 'pumpkin-body', { color: 0xf97316, roughness: 0.45 });
          gourd.scale.set(1.18, 0.82, 1.18);
          gourd.position.set(px, rad * 0.78, pz);
          harvestRoot.add(gourd);
          const stem = this.cyl(0.025, 0.035, 0.1, 6, 'pumpkin-stem', { color: 0x15803d, roughness: 0.7 });
          stem.position.set(px, rad * 1.65, pz);
          harvestRoot.add(stem);
        }
        break;
      }
      case 'golden_melon': {
        const pad = this.sphere(0.24, 10, 6, 'melon-leaf', { color: 0x16a34a, roughness: 0.72 });
        pad.scale.set(1.3, 0.25, 1.2);
        pad.position.y = 0.05;
        harvestRoot.add(pad);
        const melon = this.sphere(0.2, 12, 10, 'golden-melon', { color: 0xfbbf24, roughness: 0.28, metalness: 0.15 });
        melon.position.y = 0.22;
        harvestRoot.add(melon);
        break;
      }
      case 'banana': {
        const trunk = this.cyl(0.065, 0.09, 0.48, 8, 'banana-trunk', { color: 0x65a30d, roughness: 0.72 });
        trunk.position.y = 0.24;
        harvestRoot.add(trunk);
        for (let i = 0; i < 5; i += 1) {
          const ang = (i / 5) * Math.PI * 2;
          const leaf = this.box(0.42, 0.03, 0.16, 'banana-leaf', { color: 0x22c55e, roughness: 0.58 });
          leaf.position.set(Math.cos(ang) * 0.2, 0.52, Math.sin(ang) * 0.2);
          leaf.rotation.y = -ang;
          leaf.rotation.z = -0.22;
          harvestRoot.add(leaf);
        }
        const bunch = this.cyl(0.07, 0.05, 0.2, 7, 'banana-bunch', { color: 0xfde047, roughness: 0.4 });
        bunch.position.set(0.11, 0.38, 0.06);
        bunch.rotation.z = 0.35;
        harvestRoot.add(bunch);
        break;
      }
      case 'watermelon': {
        const leaf = this.sphere(0.26, 8, 6, 'wm-leaf', { color: 0x22c55e, roughness: 0.7 });
        leaf.scale.set(1.2, 0.24, 1.15);
        leaf.position.y = 0.04;
        harvestRoot.add(leaf);
        const fruit = this.sphere(0.19, 12, 10, 'watermelon-fruit', { color: 0x15803d, roughness: 0.32 });
        fruit.scale.set(1.22, 0.9, 0.95);
        fruit.position.y = 0.18;
        harvestRoot.add(fruit);
        break;
      }
      case 'pineapple': {
        const body = this.sphere(0.16, 10, 8, 'pine-fruit', { color: 0xfacc15, roughness: 0.48 });
        body.scale.set(0.95, 1.32, 0.95);
        body.position.y = 0.2;
        harvestRoot.add(body);
        for (let i = 0; i < 6; i += 1) {
          const ang = (i / 6) * Math.PI * 2;
          const crown = this.cone(0.05, 0.22, 4, 'pine-crown', { color: 0x16a34a, roughness: 0.62 });
          crown.position.set(Math.cos(ang) * 0.05, 0.44, Math.sin(ang) * 0.05);
          crown.rotation.z = -Math.cos(ang) * 0.32;
          crown.rotation.x = Math.sin(ang) * 0.32;
          harvestRoot.add(crown);
        }
        break;
      }
      case 'chili': {
        const bush = this.sphere(0.24, 10, 8, 'chili-bush', { color: 0x15803d, roughness: 0.68 });
        bush.position.y = 0.24;
        harvestRoot.add(bush);
        for (const [cx, cy, cz] of [
          [-0.14, 0.2, 0.15],
          [0.14, 0.24, 0.12],
          [0.02, 0.32, -0.14],
        ]) {
          const pod = this.cone(0.036, 0.16, 6, 'chili-pod', { color: 0xdc2626, roughness: 0.25 });
          pod.rotation.x = Math.PI;
          pod.position.set(cx, cy, cz);
          harvestRoot.add(pod);
        }
        break;
      }
      case 'holy_basil': {
        for (const [ox, oy, oz, r] of [
          [-0.12, 0.15, 0.08, 0.14],
          [0.12, 0.15, -0.06, 0.14],
          [0, 0.26, 0, 0.17],
        ]) {
          const clump = this.sphere(r, 8, 6, 'basil-leaf', { color: 0x22c55e, roughness: 0.65 });
          clump.position.set(ox, oy, oz);
          harvestRoot.add(clump);
        }
        const spike = this.cone(0.045, 0.22, 6, 'basil-flower', { color: 0x9333ea, roughness: 0.45 });
        spike.position.y = 0.45;
        harvestRoot.add(spike);
        break;
      }
      case 'morning_glory':
      default: {
        for (const [ox, oz] of [
          [-0.13, -0.05],
          [0.0, 0.08],
          [0.14, -0.04],
        ]) {
          const stem = this.cyl(0.024, 0.032, 0.4, 6, 'mg-stem', { color: 0x16a34a, roughness: 0.65 });
          stem.position.set(ox, 0.2, oz);
          harvestRoot.add(stem);
          const leaf = this.cone(0.09, 0.18, 4, 'mg-leaf', { color: 0x4ade80, roughness: 0.55 });
          leaf.position.set(ox, 0.42, oz);
          harvestRoot.add(leaf);
        }
        break;
      }
    }

    g.add(harvestRoot);
    return g;
  }

  buildWeedGroup(variant?: 'weed' | 'pest'): THREE.Group {
    const g = new THREE.Group();
    if (variant === 'pest') {
      const leaf = this.sphere(0.22, 8, 6, 'pest-pad', { color: 0x65a30d, roughness: 0.8 });
      leaf.scale.set(1.2, 0.35, 1.0);
      leaf.position.y = 0.08;
      g.add(leaf);
      for (const [bx, bz] of [
        [-0.1, 0.04],
        [0.04, -0.06],
        [0.12, 0.08],
      ]) {
        const bug = this.sphere(0.075, 8, 6, 'pest-bug', { color: 0xe11d48, roughness: 0.35 });
        bug.position.set(bx, 0.16, bz);
        g.add(bug);
      }
    } else {
      for (let i = 0; i < 6; i += 1) {
        const ang = (i / 6) * Math.PI * 2;
        const spike = this.cone(0.07, 0.36 + (i % 2) * 0.12, 5, 'weed-thorn', {
          color: 0x6b21a8,
          roughness: 0.78,
        });
        spike.position.set(Math.cos(ang) * 0.14, 0.17, Math.sin(ang) * 0.14);
        spike.rotation.z = -Math.cos(ang) * 0.35;
        spike.rotation.x = Math.sin(ang) * 0.35;
        g.add(spike);
      }
    }
    return g;
  }

  buildBuildingGroup(buildingId: BuildingId, level: number): THREE.Group {
    const g = new THREE.Group();
    const isUpgraded = level >= 2;
    const roofTrimColor = level >= 3 ? 0xfacc15 : isUpgraded ? 0xfb923c : null;

    switch (buildingId) {
      case 'farm_cottage': {
        // Raised teak deck
        const deck = this.box(0.86, 0.1, 0.86, 'teak-deck', { color: 0x92400e, roughness: 0.78 });
        deck.position.y = 0.05;
        g.add(deck);

        // Cream walls
        const walls = this.box(0.68, 0.46, 0.64, 'cottage-wall', { color: 0xfef3c7, roughness: 0.75 });
        walls.position.y = 0.33;
        g.add(walls);

        // Arched wooden door + porch lantern
        const door = this.box(0.18, 0.3, 0.04, 'teak-door', { color: 0x78350f, roughness: 0.75 });
        door.position.set(-0.1, 0.25, 0.33);
        g.add(door);

        const win = this.box(0.18, 0.16, 0.04, 'sky-glass', { color: 0x7dd3fc, roughness: 0.18, metalness: 0.2 });
        win.position.set(0.16, 0.34, 0.33);
        g.add(win);

        const lantern = this.sphere(0.055, 8, 6, 'warm-lantern', {
          color: 0xfef08a,
          emissive: 0xf59e0b,
          emissiveIntensity: 0.8,
          roughness: 0.25,
        });
        lantern.position.set(-0.26, 0.44, 0.36);
        g.add(lantern);

        // Tiered Thai terracotta roof
        const lowerRoof = this.cone(0.6, 0.34, 4, 'terracotta-roof', { color: 0x9a3412, roughness: 0.62 });
        lowerRoof.rotation.y = Math.PI / 4;
        lowerRoof.position.y = 0.71;
        g.add(lowerRoof);

        const upperRoof = this.cone(0.35, 0.28, 4, 'upper-roof', { color: 0xb45309, roughness: 0.6 });
        upperRoof.rotation.y = Math.PI / 4;
        upperRoof.position.y = 0.94;
        g.add(upperRoof);

        const spire = this.cone(0.045, 0.15, 6, 'gold-finial', {
          color: roofTrimColor || 0xfacc15,
          roughness: 0.32,
          metalness: 0.55,
        });
        spire.position.y = 1.14;
        g.add(spire);
        break;
      }

      case 'garden_cafe': {
        const deck = this.box(0.88, 0.09, 0.88, 'cafe-deck', { color: 0xa16207, roughness: 0.76 });
        deck.position.y = 0.045;
        g.add(deck);

        const glassBox = this.box(0.68, 0.44, 0.64, 'cafe-glass', {
          color: 0xd1fae5,
          roughness: 0.18,
          metalness: 0.1,
          transparent: true,
          opacity: 0.85,
        });
        glassBox.position.y = 0.31;
        g.add(glassBox);

        // Bamboo corner posts
        for (const [px, pz] of [
          [-0.33, -0.31],
          [0.33, -0.31],
          [-0.33, 0.31],
          [0.33, 0.31],
        ]) {
          const post = this.cyl(0.03, 0.035, 0.48, 6, 'bamboo-post', { color: 0x78350f, roughness: 0.78 });
          post.position.set(px, 0.33, pz);
          g.add(post);
        }

        // Forest-green striped awning roof
        const roof = this.cone(0.62, 0.32, 4, 'cafe-roof', {
          color: roofTrimColor || 0x15803d,
          roughness: 0.58,
        });
        roof.rotation.y = Math.PI / 4;
        roof.position.y = 0.71;
        g.add(roof);

        // Rooftop coffee cup emblem
        const cup = this.cyl(0.11, 0.08, 0.14, 10, 'cafe-cup-sign', { color: 0xfffbeb, roughness: 0.35 });
        cup.position.y = 0.94;
        g.add(cup);

        // Outdoor table
        const table = this.cyl(0.14, 0.14, 0.03, 10, 'cafe-table', { color: 0xfef3c7, roughness: 0.55 });
        table.position.set(-0.34, 0.24, 0.34);
        g.add(table);
        const leg = this.cyl(0.025, 0.03, 0.18, 6, 'cafe-table-leg', { color: 0x78350f, roughness: 0.8 });
        leg.position.set(-0.34, 0.14, 0.34);
        g.add(leg);
        break;
      }

      case 'chicken_coop': {
        const body = this.box(0.56, 0.34, 0.52, 'coop-wall', { color: 0xfef3c7, roughness: 0.76 });
        body.position.set(-0.06, 0.2, -0.04);
        g.add(body);

        const roof = this.cone(0.46, 0.28, 4, 'coop-roof', {
          color: roofTrimColor || 0xdc2626,
          roughness: 0.6,
        });
        roof.rotation.y = Math.PI / 4;
        roof.position.set(-0.06, 0.51, -0.04);
        g.add(roof);

        // Animated bobbing 3D hens outside coop
        const hen1 = new THREE.Group();
        hen1.userData.animateKind = 'animalBob';
        const hBody = this.sphere(0.11, 8, 6, 'hen-white', { color: 0xffffff, roughness: 0.6 });
        hBody.scale.set(1.2, 0.9, 0.95);
        hBody.position.y = 0.1;
        hen1.add(hBody);
        const hHead = this.sphere(0.065, 8, 6, 'hen-white', { color: 0xffffff, roughness: 0.6 });
        hHead.position.set(0.1, 0.19, 0);
        hen1.add(hHead);
        const comb = this.sphere(0.028, 6, 6, 'hen-comb', { color: 0xef4444, roughness: 0.5 });
        comb.position.set(0.1, 0.26, 0);
        hen1.add(comb);
        const beak = this.cone(0.022, 0.055, 4, 'hen-beak', { color: 0xf97316, roughness: 0.5 });
        beak.rotation.z = -Math.PI / 2;
        beak.position.set(0.18, 0.19, 0);
        hen1.add(beak);
        hen1.position.set(0.24, 0, 0.24);
        g.add(hen1);
        break;
      }

      case 'dairy_barn': {
        const body = this.box(0.68, 0.44, 0.6, 'barn-red', { color: 0xdc2626, roughness: 0.66 });
        body.position.set(-0.05, 0.22, -0.05);
        g.add(body);

        const roof = this.cone(0.54, 0.34, 4, 'barn-roof', {
          color: roofTrimColor || 0x78350f,
          roughness: 0.68,
        });
        roof.rotation.y = Math.PI / 4;
        roof.position.set(-0.05, 0.61, -0.05);
        g.add(roof);

        const door = this.box(0.22, 0.28, 0.04, 'barn-door', { color: 0xfef2f2, roughness: 0.72 });
        door.position.set(-0.05, 0.15, 0.26);
        g.add(door);

        // Mini spotted cow
        const cow = new THREE.Group();
        cow.userData.animateKind = 'animalBob';
        const cBody = this.box(0.26, 0.17, 0.16, 'cow-white', { color: 0xffffff, roughness: 0.68 });
        cBody.position.y = 0.15;
        cow.add(cBody);
        const cSpot = this.sphere(0.06, 6, 6, 'cow-spot', { color: 0x1e293b, roughness: 0.7 });
        cSpot.position.set(0.02, 0.17, 0.07);
        cow.add(cSpot);
        const cHead = this.box(0.11, 0.11, 0.11, 'cow-white', { color: 0xffffff, roughness: 0.68 });
        cHead.position.set(0.16, 0.2, 0);
        cow.add(cHead);
        cow.position.set(0.22, 0, 0.26);
        cow.rotation.y = -0.5;
        g.add(cow);
        break;
      }

      case 'sheep_pen': {
        // White picket fence perimeter
        for (const [fx, fz, rw, rd] of [
          [0, -0.38, 0.8, 0.04],
          [0, 0.38, 0.8, 0.04],
          [-0.38, 0, 0.04, 0.8],
          [0.38, 0, 0.04, 0.8],
        ]) {
          const rail = this.box(rw, 0.06, rd, 'white-fence', { color: 0xf8fafc, roughness: 0.55 });
          rail.position.set(fx, 0.14, fz);
          g.add(rail);
        }
        for (const [px, pz] of [
          [-0.38, -0.38],
          [0.38, -0.38],
          [-0.38, 0.38],
          [0.38, 0.38],
        ]) {
          const post = this.box(0.06, 0.24, 0.06, 'white-fence', { color: 0xf8fafc, roughness: 0.55 });
          post.position.set(px, 0.12, pz);
          g.add(post);
        }
        for (const [sx, sz, rot] of [
          [-0.14, 0.06, 0.3],
          [0.14, -0.1, -0.6],
        ]) {
          const sheep = new THREE.Group();
          sheep.userData.animateKind = 'animalBob';
          const wool = this.sphere(0.13, 10, 8, 'sheep-wool', { color: 0xffffff, roughness: 0.85 });
          wool.scale.set(1.2, 0.95, 1.0);
          wool.position.y = 0.14;
          sheep.add(wool);
          const head = this.sphere(0.07, 8, 6, 'sheep-face', { color: 0x334155, roughness: 0.72 });
          head.position.set(0.14, 0.16, 0);
          sheep.add(head);
          sheep.position.set(sx, 0, sz);
          sheep.rotation.y = rot;
          g.add(sheep);
        }
        break;
      }

      case 'windmill_bakery': {
        const plinth = this.cyl(0.4, 0.43, 0.12, 12, 'brick-base', { color: 0xea580c, roughness: 0.76 });
        plinth.position.y = 0.06;
        g.add(plinth);
        const dome = this.sphere(0.36, 12, 10, 'oven-cream', { color: 0xfef3c7, roughness: 0.72 });
        dome.scale.set(1, 1.08, 1);
        dome.position.y = 0.18;
        g.add(dome);
        const chimney = this.cyl(0.075, 0.09, 0.42, 8, 'brick-chimney', { color: 0xb45309, roughness: 0.78 });
        chimney.position.set(0, 0.64, -0.06);
        g.add(chimney);
        const arch = this.box(0.18, 0.16, 0.08, 'oven-fire', {
          color: 0xf97316,
          emissive: 0xea580c,
          emissiveIntensity: 0.9,
          roughness: 0.4,
        });
        arch.position.set(0, 0.14, 0.34);
        g.add(arch);
        break;
      }

      case 'lotus_fish_pond': {
        const rim = this.cyl(0.44, 0.46, 0.08, 16, 'pond-stone', { color: 0x84cc16, roughness: 0.8 });
        rim.position.y = 0.04;
        g.add(rim);
        const water = this.cyl(0.39, 0.39, 0.09, 16, 'pond-aqua', {
          color: 0x0ea5e9,
          roughness: 0.15,
          metalness: 0.1,
        });
        water.position.y = 0.045;
        g.add(water);
        for (const [lx, lz, fColor] of [
          [-0.14, 0.08, 0xf472b6],
          [0.16, -0.1, 0xfbcfe8],
        ]) {
          const pad = this.cyl(0.1, 0.1, 0.02, 10, 'lotus-pad', { color: 0x16a34a, roughness: 0.6 });
          pad.position.set(lx, 0.095, lz);
          g.add(pad);
          const lotus = this.sphere(0.055, 8, 6, `lotus-${fColor}`, { color: fColor, roughness: 0.35 });
          lotus.position.set(lx, 0.13, lz);
          g.add(lotus);
        }
        break;
      }

      case 'town_fountain': {
        const base = this.cyl(0.42, 0.45, 0.12, 16, 'fountain-stone', { color: 0xcbd5e1, roughness: 0.55 });
        base.position.y = 0.06;
        g.add(base);
        const pool = this.cyl(0.36, 0.36, 0.13, 16, 'fountain-water', { color: 0x38bdf8, roughness: 0.12 });
        pool.position.y = 0.065;
        g.add(pool);
        const spire = this.cyl(0.08, 0.12, 0.46, 10, 'fountain-spire', { color: 0xe2e8f0, roughness: 0.5 });
        spire.position.y = 0.28;
        g.add(spire);
        const topBowl = this.cyl(0.18, 0.06, 0.08, 12, 'fountain-stone', { color: 0xcbd5e1, roughness: 0.55 });
        topBowl.position.y = 0.48;
        g.add(topBowl);
        break;
      }

      case 'school_greenhouse': {
        const base = this.box(0.76, 0.12, 0.72, 'gh-stone', { color: 0x94a3b8, roughness: 0.72 });
        base.position.y = 0.06;
        g.add(base);
        const glass = this.box(0.7, 0.38, 0.66, 'gh-glass', {
          color: 0xbae6fd,
          roughness: 0.1,
          metalness: 0.15,
          transparent: true,
          opacity: 0.62,
        });
        glass.position.y = 0.31;
        g.add(glass);
        const roof = this.cone(0.56, 0.28, 4, 'gh-roof', {
          color: roofTrimColor || 0xe0f2fe,
          roughness: 0.15,
          transparent: true,
          opacity: 0.78,
        });
        roof.rotation.y = Math.PI / 4;
        roof.position.y = 0.64;
        g.add(roof);
        const innerPlant = this.sphere(0.18, 8, 6, 'gh-flora', { color: 0x22c55e, roughness: 0.65 });
        innerPlant.position.y = 0.24;
        g.add(innerPlant);
        break;
      }

      case 'juice_stand': {
        const counter = this.box(0.68, 0.28, 0.52, 'juice-wood', { color: 0xf59e0b, roughness: 0.72 });
        counter.position.y = 0.14;
        g.add(counter);
        for (const px of [-0.28, 0.28]) {
          const post = this.cyl(0.025, 0.025, 0.36, 6, 'teak-post', { color: 0x78350f, roughness: 0.8 });
          post.position.set(px, 0.44, 0.2);
          g.add(post);
        }
        const canopy = this.box(0.76, 0.1, 0.6, 'juice-canopy', {
          color: roofTrimColor || 0xfb7185,
          roughness: 0.55,
        });
        canopy.position.y = 0.64;
        canopy.rotation.x = 0.12;
        g.add(canopy);
        const jar = this.cyl(0.08, 0.08, 0.18, 10, 'juice-jar', { color: 0xf43f5e, roughness: 0.2 });
        jar.position.set(0, 0.37, 0.12);
        g.add(jar);
        break;
      }

      case 'herbal_pavilion': {
        const deck = this.box(0.76, 0.09, 0.76, 'herb-deck', { color: 0xd97706, roughness: 0.76 });
        deck.position.y = 0.045;
        g.add(deck);
        for (const [px, pz] of [
          [-0.3, -0.3],
          [0.3, -0.3],
          [-0.3, 0.3],
          [0.3, 0.3],
        ]) {
          const post = this.cyl(0.028, 0.03, 0.46, 6, 'teak-post', { color: 0x78350f, roughness: 0.8 });
          post.position.set(px, 0.31, pz);
          g.add(post);
        }
        const roof = this.cone(0.58, 0.34, 4, 'thatch-roof', {
          color: roofTrimColor || 0xca8a04,
          roughness: 0.82,
        });
        roof.rotation.y = Math.PI / 4;
        roof.position.y = 0.7;
        g.add(roof);
        const bundle1 = this.sphere(0.075, 8, 6, 'herb-indigo', { color: 0x6366f1, roughness: 0.55 });
        bundle1.position.set(-0.14, 0.42, 0.22);
        g.add(bundle1);
        const bundle2 = this.sphere(0.075, 8, 6, 'herb-green', { color: 0x22c55e, roughness: 0.55 });
        bundle2.position.set(0.14, 0.42, 0.22);
        g.add(bundle2);
        break;
      }

      case 'thai_kitchen': {
        const body = this.box(0.68, 0.4, 0.62, 'kitchen-wall', { color: 0xfef3c7, roughness: 0.74 });
        body.position.y = 0.2;
        g.add(body);
        const roof = this.cone(0.56, 0.32, 4, 'kitchen-roof', {
          color: roofTrimColor || 0xb45309,
          roughness: 0.68,
        });
        roof.rotation.y = Math.PI / 4;
        roof.position.y = 0.56;
        g.add(roof);
        const stove = this.cyl(0.11, 0.13, 0.14, 8, 'clay-stove', { color: 0x9a3412, roughness: 0.85 });
        stove.position.set(0.24, 0.07, 0.28);
        g.add(stove);
        break;
      }

      case 'wooden_fence': {
        for (const px of [-0.3, 0, 0.3]) {
          const post = this.box(0.08, 0.32, 0.08, 'fence-oak', { color: 0x65a30d, roughness: 0.78 });
          post.position.set(px, 0.16, 0);
          g.add(post);
        }
        const rail1 = this.box(0.84, 0.06, 0.05, 'fence-rail', { color: 0xa3e635, roughness: 0.72 });
        rail1.position.y = 0.22;
        g.add(rail1);
        const rail2 = this.box(0.84, 0.06, 0.05, 'fence-rail', { color: 0xa3e635, roughness: 0.72 });
        rail2.position.y = 0.11;
        g.add(rail2);
        break;
      }

      case 'cobble_path': {
        for (const [sx, sz, rad] of [
          [-0.2, -0.14, 0.13],
          [0.16, -0.12, 0.11],
          [-0.08, 0.16, 0.12],
          [0.2, 0.15, 0.1],
        ]) {
          const stone = this.cyl(rad, rad * 1.08, 0.05, 8, 'path-stone', { color: 0xd97706, roughness: 0.78 });
          stone.position.set(sx, 0.025, sz);
          g.add(stone);
        }
        break;
      }

      case 'fishery_pier': {
        const water = this.box(0.88, 0.05, 0.88, 'pier-water', { color: 0x0284c7, roughness: 0.15 });
        water.position.y = 0.025;
        g.add(water);
        const dock = this.box(0.7, 0.08, 0.44, 'pier-wood', { color: 0xb45309, roughness: 0.78 });
        dock.position.set(0, 0.09, -0.1);
        g.add(dock);
        const roof = this.cone(0.38, 0.26, 4, 'pier-roof', {
          color: roofTrimColor || 0x0ea5e9,
          roughness: 0.55,
        });
        roof.rotation.y = Math.PI / 4;
        roof.position.set(0, 0.5, -0.1);
        g.add(roof);
        break;
      }

      case 'craft_studio': {
        const walls = this.box(0.68, 0.42, 0.62, 'studio-wall', { color: 0xe0e7ff, roughness: 0.72 });
        walls.position.y = 0.21;
        g.add(walls);
        const roof = this.cone(0.55, 0.32, 4, 'studio-roof', {
          color: roofTrimColor || 0x4f46e5,
          roughness: 0.52,
        });
        roof.rotation.y = Math.PI / 4;
        roof.position.y = 0.58;
        g.add(roof);
        break;
      }

      case 'digital_hub':
      default: {
        const walls = this.box(0.7, 0.44, 0.64, 'hub-wall', { color: 0xfaf5ff, roughness: 0.65 });
        walls.position.y = 0.22;
        g.add(walls);
        const roof = this.cone(0.56, 0.34, 4, 'hub-roof', {
          color: roofTrimColor || 0x7c3aed,
          roughness: 0.45,
        });
        roof.rotation.y = Math.PI / 4;
        roof.position.y = 0.61;
        g.add(roof);
        const screen = this.box(0.28, 0.16, 0.04, 'hub-screen', {
          color: 0x38bdf8,
          emissive: 0x0284c7,
          emissiveIntensity: 0.5,
          roughness: 0.18,
        });
        screen.position.set(0, 0.28, 0.33);
        g.add(screen);
        break;
      }
    }

    return g;
  }

  buildOwnerCharacterGroup(
    character: FarmOwnerCharacter | undefined,
    activeTool: FarmTool,
    readOnly: boolean
  ): THREE.Group {
    const c = character || DEFAULT_FARM_OWNER_CHARACTER;
    const g = new THREE.Group();

    // Boots
    for (const bx of [-0.075, 0.075]) {
      const boot = this.box(0.08, 0.09, 0.11, 'owner-boot', { color: 0x78350f, roughness: 0.8 });
      boot.position.set(bx, 0.045, 0);
      g.add(boot);
    }

    // Torso / shirt + overalls
    const shirt = this.cyl(0.11, 0.13, 0.26, 10, 'owner-shirt', { color: 0xfffbeb, roughness: 0.72 });
    shirt.position.y = 0.23;
    g.add(shirt);

    const outfit = this.cyl(0.115, 0.145, 0.17, 10, `owner-outfit-${c.outfitColor}`, {
      color: c.outfitColor,
      roughness: 0.68,
    });
    outfit.position.y = 0.17;
    g.add(outfit);

    // Arms
    const leftArm = this.cyl(0.036, 0.036, 0.19, 6, 'owner-skin', { color: 0xfed7aa, roughness: 0.6 });
    leftArm.position.set(-0.15, 0.25, 0);
    leftArm.rotation.z = 0.35;
    g.add(leftArm);

    const rightArm = this.cyl(0.036, 0.036, 0.19, 6, 'owner-skin', { color: 0xfed7aa, roughness: 0.6 });
    rightArm.position.set(0.15, 0.24, 0.04);
    rightArm.rotation.z = -0.4;
    rightArm.rotation.x = -0.35;
    g.add(rightArm);

    // Active tool prop in right hand
    if (!readOnly && activeTool === 'water') {
      const can = this.box(0.11, 0.1, 0.08, 'tool-can', { color: 0x0284c7, roughness: 0.38, metalness: 0.25 });
      can.position.set(0.22, 0.19, 0.1);
      g.add(can);
    } else if (!readOnly && (activeTool === 'till' || activeTool === 'clear_weed')) {
      const handle = this.cyl(0.014, 0.014, 0.28, 6, 'tool-wood', { color: 0x78350f, roughness: 0.78 });
      handle.position.set(0.22, 0.24, 0.1);
      handle.rotation.x = 0.5;
      g.add(handle);
    } else {
      const basket = this.cyl(0.08, 0.06, 0.09, 8, 'tool-basket', { color: 0xd97706, roughness: 0.72 });
      basket.position.set(0.21, 0.18, 0.09);
      g.add(basket);
    }

    // Head + hair + eyes
    const head = this.sphere(0.14, 12, 10, 'owner-skin', { color: 0xfed7aa, roughness: 0.58 });
    head.position.y = 0.47;
    g.add(head);

    const hair = this.sphere(0.143, 10, 8, `owner-hair-${c.hairColor}`, {
      color: c.hairColor,
      roughness: 0.75,
    });
    hair.scale.set(1.02, 0.78, 1.02);
    hair.position.set(0, 0.52, -0.02);
    g.add(hair);

    for (const ex of [-0.046, 0.046]) {
      const eye = this.sphere(0.018, 6, 6, 'owner-eye', { color: 0x0f172a, roughness: 0.3 });
      eye.position.set(ex, 0.47, 0.125);
      g.add(eye);
    }

    // Hat
    const brim = this.cyl(0.23, 0.24, 0.028, 14, `owner-hat-${c.hatColor}`, {
      color: c.hatColor,
      roughness: 0.65,
    });
    brim.position.y = 0.575;
    g.add(brim);
    const crown = this.cyl(0.11, 0.14, 0.11, 12, `owner-hat-${c.hatColor}`, {
      color: c.hatColor,
      roughness: 0.65,
    });
    crown.position.y = 0.635;
    g.add(crown);

    return g;
  }

  buildVisitorNpc(visitor: VisitorRequest, index: number): THREE.Group {
    const g = new THREE.Group();
    const shirtColor =
      visitor.npcId === 'aunt_malee'
        ? 0xec4899
        : visitor.npcId === 'uncle_somchai'
          ? 0x0284c7
          : visitor.npcId === 'teacher_dao'
            ? 0x7c3aed
            : 0x10b981;

    const body = this.cyl(0.11, 0.13, 0.28, 10, `npc-shirt-${shirtColor}`, { color: shirtColor, roughness: 0.68 });
    body.position.y = 0.15;
    g.add(body);

    const head = this.sphere(0.13, 10, 8, 'owner-skin', { color: 0xfed7aa, roughness: 0.58 });
    head.position.y = 0.39;
    g.add(head);

    if (visitor.npcId === 'uncle_somchai') {
      const hat = this.cyl(0.19, 0.2, 0.03, 12, 'npc-hat-amber', { color: 0xf59e0b, roughness: 0.68 });
      hat.position.y = 0.49;
      g.add(hat);
    } else if (visitor.npcId === 'aunt_malee') {
      const bun = this.sphere(0.075, 8, 6, 'npc-bun', { color: 0x334155, roughness: 0.8 });
      bun.position.set(0, 0.52, -0.04);
      g.add(bun);
    }

    g.userData.animateKind = 'animalBob';
    g.position.set(index === 0 ? -0.45 : 0.45, 0.08, 0.18);
    return g;
  }

  buildWorldSceneryAndLandmarks(
    scene: THREE.Scene,
    textures: Farm3DTextureBundle,
    gridSize: 6 | 8,
    readOnly: boolean
  ): {
    handles: AnimatedWorldHandles;
    landmarkTargets: Map<LandmarkAction, THREE.Object3D>;
    clickableMeshes: THREE.Object3D[];
  } {
    const handles: AnimatedWorldHandles = {
      ducks: [],
      clouds: [],
      visitorsRoot: new THREE.Group(),
    };
    const landmarkTargets = new Map<LandmarkAction, THREE.Object3D>();
    const clickableMeshes: THREE.Object3D[] = [];

    const gridSpan = gridSize * 1.15;
    const halfSpan = gridSpan / 2;

    // 1. Continuous Undulating Green Meadow & Distant Rolling Valley Hills
    const terrainGeo = this.trackGeo(new THREE.PlaneGeometry(140, 140, 52, 52));
    terrainGeo.rotateX(-Math.PI / 2);
    const posAttr = terrainGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < posAttr.count; i += 1) {
      const x = posAttr.getX(i);
      const z = posAttr.getZ(i);
      const distFromFarm = Math.max(Math.abs(x) - (halfSpan + 2.2), Math.abs(z) - (halfSpan + 2.2), 0);
      const hillBlend = THREE.MathUtils.smoothstep(distFromFarm, 1.5, 22);
      const rolling =
        (Math.sin(x * 0.16) * Math.cos(z * 0.14) * 2.2 +
          Math.sin(x * 0.08 + z * 0.09) * 3.4 +
          2.6) *
        hillBlend;
      posAttr.setY(i, -0.18 + rolling);
    }
    terrainGeo.computeVertexNormals();

    const terrainMat = new THREE.MeshStandardMaterial({
      map: textures.meadowGround,
      roughness: 0.92,
      metalness: 0.0,
    });
    this.mats.set('valley-terrain', terrainMat);
    const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
    terrainMesh.receiveShadow = true;
    scene.add(terrainMesh);

    // 2. Winding Country Road passing the Roadside Stall & Delivery Truck
    const roadZ = halfSpan + 1.85;
    const roadGeo = this.trackGeo(new THREE.BoxGeometry(58, 0.06, 1.85));
    const roadMat = new THREE.MeshStandardMaterial({
      map: textures.roadGravel,
      roughness: 0.9,
      metalness: 0,
    });
    this.mats.set('country-road', roadMat);
    const road = new THREE.Mesh(roadGeo, roadMat);
    road.position.set(2, -0.13, roadZ);
    road.rotation.y = -0.16;
    road.receiveShadow = true;
    scene.add(road);

    // Secondary spur road to upper-right truck bay
    const spurRoad = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.75, 0.06, 22)), roadMat);
    spurRoad.position.set(halfSpan + 2.5, -0.13, -1.5);
    spurRoad.receiveShadow = true;
    scene.add(spurRoad);

    // 3. Carved Stone & Timber Terrace Plinth under the Interactive Farm Grid
    const plinthW = gridSpan + 0.72;
    const stoneMat = new THREE.MeshStandardMaterial({
      map: textures.terraceStone,
      roughness: 0.85,
    });
    this.mats.set('terrace-stone', stoneMat);
    const plinth = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(plinthW, 0.34, plinthW)), stoneMat);
    plinth.position.set(0, -0.16, 0);
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    scene.add(plinth);

    const turfApronMat = new THREE.MeshStandardMaterial({
      map: textures.grassSunlit,
      roughness: 0.86,
    });
    this.mats.set('turf-apron', turfApronMat);
    const apron = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(plinthW + 0.08, 0.06, plinthW + 0.08)),
      turfApronMat
    );
    apron.position.set(0, 0.01, 0);
    apron.receiveShadow = true;
    scene.add(apron);

    // 4 Corner Stone Garden Lanterns
    const cornerOffset = plinthW / 2 - 0.15;
    for (const [lx, lz] of [
      [-cornerOffset, -cornerOffset],
      [cornerOffset, -cornerOffset],
      [-cornerOffset, cornerOffset],
      [cornerOffset, cornerOffset],
    ]) {
      const post = this.cyl(0.11, 0.14, 0.28, 6, 'lantern-stone', { color: 0x78716c, roughness: 0.8 });
      post.position.set(lx, 0.16, lz);
      scene.add(post);
      const glow = this.sphere(0.085, 8, 6, 'lantern-glow', {
        color: 0xfef08a,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.9,
        roughness: 0.25,
      });
      glow.position.set(lx, 0.34, lz);
      scene.add(glow);
      const cap = this.cone(0.16, 0.12, 4, 'lantern-cap', { color: 0x57534e, roughness: 0.8 });
      cap.rotation.y = Math.PI / 4;
      cap.position.set(lx, 0.43, lz);
      scene.add(cap);
    }

    // 4. Instanced Lush Valley Trees & Orchard Groves (fast batched rendering!)
    const treePositions: Array<[number, number, number]> = [];
    const safeMin = halfSpan + 3.6;
    const rng = (seed: number) => {
      const x = Math.sin(seed * 91.7) * 43758.5453;
      return x - Math.floor(x);
    };
    for (let i = 0; i < 64; i += 1) {
      const angle = (i / 64) * Math.PI * 2 + rng(i + 1) * 0.14;
      const dist = safeMin + 2.4 + rng(i + 101) * 18;
      const tx = Math.cos(angle) * dist;
      const tz = Math.sin(angle) * dist;
      // Keep front camera sightline clear of tall trees blocking the farm
      if (tz > halfSpan + 1.5 && tx > -4 && tx < 6) continue;
      if (Math.abs(tz - roadZ) < 2.2) continue;
      const distFromFarm = Math.max(Math.abs(tx) - (halfSpan + 2.2), Math.abs(tz) - (halfSpan + 2.2), 0);
      const hillBlend = THREE.MathUtils.smoothstep(distFromFarm, 1.5, 22);
      const ty =
        -0.18 +
        (Math.sin(tx * 0.16) * Math.cos(tz * 0.14) * 2.2 +
          Math.sin(tx * 0.08 + tz * 0.09) * 3.4 +
          2.6) *
          hillBlend;
      treePositions.push([tx, ty, tz]);
    }

    if (treePositions.length > 0) {
      const trunkGeo = this.trackGeo(new THREE.CylinderGeometry(0.14, 0.22, 1.1, 7));
      const trunkMat = this.getMat('valley-trunk', { color: 0x7c4a24, roughness: 0.88 });
      const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treePositions.length);
      trunks.castShadow = true;
      trunks.receiveShadow = true;

      const foliageGeo = this.trackGeo(new THREE.SphereGeometry(0.85, 10, 8));
      const foliageMat = this.getMat('valley-foliage', { color: 0x2f8525, roughness: 0.72 });
      const crowns = new THREE.InstancedMesh(foliageGeo, foliageMat, treePositions.length);
      crowns.castShadow = true;
      crowns.receiveShadow = true;

      const dummy = new THREE.Object3D();
      const tint = new THREE.Color();
      treePositions.forEach(([tx, ty, tz], idx) => {
        const sc = 0.8 + rng(idx + 300) * 0.7;
        dummy.position.set(tx, ty + 0.5 * sc, tz);
        dummy.scale.set(sc, sc, sc);
        dummy.rotation.y = rng(idx + 500) * Math.PI * 2;
        dummy.updateMatrix();
        trunks.setMatrixAt(idx, dummy.matrix);

        dummy.position.set(tx, ty + 1.35 * sc, tz);
        dummy.scale.set(sc * 1.05, sc * 0.92, sc * 1.05);
        dummy.updateMatrix();
        crowns.setMatrixAt(idx, dummy.matrix);

        tint.setHSL(0.27 + (rng(idx + 700) - 0.5) * 0.05, 0.62, 0.34 + rng(idx + 800) * 0.1);
        crowns.setColorAt(idx, tint);
      });
      trunks.computeBoundingSphere();
      crowns.computeBoundingSphere();
      scene.add(trunks);
      scene.add(crowns);
    }

    // 5. Soft Sculpted Drifting Clouds High in the Valley Sky
    for (const [cx, cy, cz, speed] of [
      [-14, 15, -20, 0.35],
      [6, 17, -24, 0.25],
      [20, 14, -14, 0.4],
    ] as Array<[number, number, number, number]>) {
      const cloud = new THREE.Group();
      for (const [ox, oy, oz, rad] of [
        [0, 0, 0, 1.35],
        [-1.1, -0.2, 0.2, 0.95],
        [1.1, -0.15, -0.1, 1.0],
      ]) {
        const puff = this.sphere(rad, 10, 8, 'sky-cloud', { color: 0xffffff, roughness: 0.95 });
        puff.castShadow = false;
        puff.receiveShadow = false;
        puff.scale.set(1.25, 0.68, 0.95);
        puff.position.set(ox, oy, oz);
        cloud.add(puff);
      }
      cloud.position.set(cx, cy, cz);
      scene.add(cloud);
      handles.clouds.push({ mesh: cloud, speed, baseX: cx });
    }

    // 6. Interactive 3D World Landmarks around the Farm Terrace
    const registerLandmark = (action: LandmarkAction, root: THREE.Group, hitSize: [number, number, number]) => {
      root.userData.landmarkAction = action;
      const hitBox = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(hitSize[0], hitSize[1], hitSize[2])),
        this.getMat('invisible-hit', { visible: false })
      );
      hitBox.position.y = hitSize[1] / 2;
      hitBox.userData.landmarkAction = action;
      root.add(hitBox);
      clickableMeshes.push(hitBox);
      landmarkTargets.set(action, root);
      scene.add(root);
    };

    // 6A. Shaded Garden Barn / Root Cellar (Left of Farm Terrace)
    const barnGroup = new THREE.Group();
    const turfMound = this.sphere(1.05, 14, 10, 'barn-turf-mound', { color: 0x5b9622, roughness: 0.85 });
    turfMound.scale.set(1.15, 0.72, 1.0);
    turfMound.position.y = 0.22;
    barnGroup.add(turfMound);
    const barnFace = this.box(1.35, 0.72, 0.9, 'barn-wood-arch', { color: 0x92521e, roughness: 0.8 });
    barnFace.position.set(0, 0.35, 0.36);
    barnGroup.add(barnFace);
    const barnDoor = this.box(0.55, 0.58, 0.14, 'barn-crimson-door', { color: 0xb91c1c, roughness: 0.65 });
    barnDoor.position.set(0.24, 0.29, 0.8);
    barnGroup.add(barnDoor);
    const crate = this.box(0.45, 0.32, 0.36, 'harvest-crate', { color: 0xb45309, roughness: 0.75 });
    crate.position.set(-0.42, 0.16, 0.86);
    barnGroup.add(crate);
    const lantern = this.sphere(0.09, 8, 6, 'lantern-glow', {
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.9,
      roughness: 0.25,
    });
    lantern.position.set(-0.08, 0.56, 0.88);
    barnGroup.add(lantern);
    barnGroup.position.set(-(halfSpan + 2.05), -0.12, -0.35);
    barnGroup.rotation.y = 0.45;
    registerLandmark('barn', barnGroup, [2.4, 1.8, 2.2]);

    // 6B. Duck Pond + Arched Wooden Bridge (Bottom-Center Foreground beside Road)
    const pondGroup = new THREE.Group();
    const pondRim = this.cyl(1.45, 1.55, 0.14, 20, 'pond-earth-rim', { color: 0x84cc16, roughness: 0.88 });
    pondRim.scale.set(1.35, 1, 0.82);
    pondRim.position.y = 0.04;
    pondGroup.add(pondRim);
    const pondWaterMat = new THREE.MeshStandardMaterial({
      map: textures.waterRipple,
      roughness: 0.14,
      metalness: 0.12,
    });
    this.mats.set('pond-water-surf', pondWaterMat);
    const pondWater = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(1.32, 1.32, 0.15, 20)), pondWaterMat);
    pondWater.scale.set(1.32, 1, 0.78);
    pondWater.position.y = 0.05;
    pondWater.receiveShadow = true;
    pondGroup.add(pondWater);

    // Arched bridge planks
    for (let i = -3; i <= 3; i += 1) {
      const plank = this.box(0.22, 0.08, 0.65, 'bridge-wood', { color: 0x92400e, roughness: 0.78 });
      const arcY = 0.28 - (i * i) * 0.015;
      plank.position.set(i * 0.25, arcY, 0);
      plank.rotation.z = -i * 0.08;
      pondGroup.add(plank);
    }
    // 2 Swimming 3D ducks
    for (const [baseAng, rx, rz] of [
      [0, 0.95, 0.52],
      [Math.PI, 0.78, 0.44],
    ] as Array<[number, number, number]>) {
      const duck = new THREE.Group();
      const dBody = this.sphere(0.12, 8, 6, 'duck-green', { color: 0x15803d, roughness: 0.55 });
      dBody.scale.set(1.35, 0.85, 0.95);
      dBody.position.y = 0.14;
      duck.add(dBody);
      const dHead = this.sphere(0.075, 8, 6, 'duck-head', { color: 0x14532d, roughness: 0.45 });
      dHead.position.set(0.11, 0.23, 0);
      duck.add(dHead);
      const dBill = this.cone(0.025, 0.07, 4, 'duck-bill', { color: 0xfacc15, roughness: 0.45 });
      dBill.rotation.z = -Math.PI / 2;
      dBill.position.set(0.2, 0.22, 0);
      duck.add(dBill);
      pondGroup.add(duck);
      handles.ducks.push({ mesh: duck, baseAngle: baseAng, radiusX: rx, radiusZ: rz });
    }
    // Pond ripple ring (shown on tap)
    const rippleRing = new THREE.Mesh(
      this.trackGeo(new THREE.RingGeometry(0.25, 0.34, 24)),
      this.getMat('pond-ripple-ring', {
        color: 0xffffff,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
      })
    );
    rippleRing.rotation.x = -Math.PI / 2;
    rippleRing.position.y = 0.14;
    pondGroup.add(rippleRing);
    handles.pondRippleRing = rippleRing;
    pondGroup.position.set(0.1, -0.12, halfSpan + 3.05);
    registerLandmark('pond', pondGroup, [3.6, 1.0, 2.2]);

    if (!readOnly) {
      // 6C. Lucky Spin Wheel Wagon (Upper-Right Meadow)
      const wheelGroup = new THREE.Group();
      const cart = this.box(0.92, 0.38, 0.64, 'cart-wood', { color: 0x7c3e12, roughness: 0.78 });
      cart.position.y = 0.32;
      wheelGroup.add(cart);
      for (const [wx, wz] of [
        [-0.32, 0.34],
        [0.32, 0.34],
        [-0.32, -0.34],
        [0.32, -0.34],
      ]) {
        const w = this.cyl(0.18, 0.18, 0.07, 12, 'cart-wheel', { color: 0x1e293b, roughness: 0.7 });
        w.rotation.x = Math.PI / 2;
        w.position.set(wx, 0.18, wz);
        wheelGroup.add(w);
      }
      const wheelDisc = new THREE.Group();
      const rim = this.cyl(0.56, 0.56, 0.1, 16, 'spin-gold', { color: 0xfacc15, roughness: 0.38 });
      rim.rotation.x = Math.PI / 2;
      wheelDisc.add(rim);
      for (const [idx, colorHex] of [0xef4444, 0x38bdf8, 0x22c55e, 0xf59e0b].entries()) {
        const slice = this.box(0.45, 0.45, 0.12, `spin-slice-${colorHex}`, { color: colorHex, roughness: 0.45 });
        slice.rotation.z = (idx * Math.PI) / 4;
        wheelDisc.add(slice);
      }
      wheelDisc.position.set(0, 0.96, 0.04);
      wheelGroup.add(wheelDisc);
      handles.wheelDisc = wheelDisc;
      wheelGroup.position.set(halfSpan + 1.5, -0.14, -halfSpan - 1.15);
      wheelGroup.rotation.y = -0.5;
      registerLandmark('wheel', wheelGroup, [1.6, 1.8, 1.4]);

      // 6D. Delivery Truck + Order Post (Right Roadside)
      const marketGroup = new THREE.Group();
      // Order Post
      const post = this.cyl(0.06, 0.07, 1.05, 6, 'order-post', { color: 0x5c2d0c, roughness: 0.82 });
      post.position.set(-1.15, 0.52, -0.15);
      marketGroup.add(post);
      const board = this.box(0.95, 0.72, 0.1, 'order-board', { color: 0xfef3c7, roughness: 0.65 });
      board.position.set(-1.15, 0.92, -0.1);
      marketGroup.add(board);

      // Delivery Truck
      const truck = new THREE.Group();
      const bed = this.box(1.15, 0.66, 0.78, 'truck-bed', { color: 0x15803d, roughness: 0.55 });
      bed.position.set(-0.26, 0.52, 0);
      truck.add(bed);
      const cab = this.box(0.62, 0.56, 0.74, 'truck-cab', { color: 0xdc2626, roughness: 0.4 });
      cab.position.set(0.6, 0.46, 0);
      truck.add(cab);
      const windshield = this.box(0.06, 0.28, 0.6, 'truck-glass', { color: 0xbae6fd, roughness: 0.12 });
      windshield.position.set(0.9, 0.54, 0);
      truck.add(windshield);
      for (const [wx, wz] of [
        [-0.45, 0.39],
        [-0.45, -0.39],
        [0.58, 0.39],
        [0.58, -0.39],
      ]) {
        const tire = this.cyl(0.2, 0.2, 0.12, 12, 'truck-tire', { color: 0x0f172a, roughness: 0.82 });
        tire.rotation.x = Math.PI / 2;
        tire.position.set(wx, 0.2, wz);
        truck.add(tire);
      }
      truck.position.set(0.35, 0, 0.12);
      marketGroup.add(truck);
      handles.truckGroup = truck;
      handles.truckBasePos = truck.position.clone();

      marketGroup.position.set(halfSpan + 2.45, -0.13, -0.75);
      marketGroup.rotation.y = -0.35;
      registerLandmark('market', marketGroup, [3.0, 1.6, 1.8]);

      // 6E. Bamboo Roadside Produce Stall (Front-Left along Country Road)
      const shopGroup = new THREE.Group();
      const counter = this.box(1.55, 0.58, 0.76, 'stall-counter', { color: 0x92400e, roughness: 0.78 });
      counter.position.y = 0.29;
      shopGroup.add(counter);
      for (const px of [-0.68, 0.68]) {
        const pole = this.cyl(0.04, 0.045, 0.9, 6, 'stall-pole', { color: 0x5c2d0c, roughness: 0.82 });
        pole.position.set(px, 0.9, -0.25);
        shopGroup.add(pole);
      }
      const canopy = this.box(1.78, 0.12, 1.05, 'stall-canopy', { color: 0x15803d, roughness: 0.58 });
      canopy.position.set(0, 1.32, 0.05);
      canopy.rotation.x = 0.22;
      shopGroup.add(canopy);
      for (const [fx, colHex] of [
        [-0.38, 0x6366f1],
        [0, 0xfbbf24],
        [0.38, 0x22c55e],
      ] as Array<[number, number]>) {
        const fruitBasket = this.sphere(0.16, 8, 6, `stall-fruit-${colHex}`, { color: colHex, roughness: 0.4 });
        fruitBasket.position.set(fx, 0.66, 0.08);
        shopGroup.add(fruitBasket);
      }
      shopGroup.position.set(-halfSpan + 0.15, -0.13, roadZ - 0.35);
      shopGroup.rotation.y = 0.28;
      registerLandmark('shop', shopGroup, [2.1, 1.8, 1.5]);

      // 6F. Silver Farm Mailbox beside Roadside Stall
      const mailGroup = new THREE.Group();
      const mPost = this.cyl(0.04, 0.05, 0.58, 6, 'mail-post', { color: 0x5c2d0c, roughness: 0.82 });
      mPost.position.y = 0.29;
      mailGroup.add(mPost);
      const mBox = this.box(0.24, 0.2, 0.38, 'mail-silver', { color: 0xcbd5e1, roughness: 0.35, metalness: 0.6 });
      mBox.position.y = 0.62;
      mailGroup.add(mBox);
      const mFlag = this.box(0.04, 0.18, 0.08, 'mail-flag', { color: 0x16a34a, roughness: 0.5 });
      mFlag.position.set(0.14, 0.72, -0.06);
      mailGroup.add(mFlag);
      mailGroup.position.set(-halfSpan + 1.65, -0.13, roadZ - 0.12);
      mailGroup.rotation.y = 0.25;
      registerLandmark('mail', mailGroup, [0.9, 1.2, 0.9]);

      // 6G. Garden Cafe Guest Patio & Visitors (Front-Right Terrace)
      const visitorsGroup = new THREE.Group();
      const patioDeck = this.box(1.9, 0.12, 1.45, 'patio-wood', { color: 0xa16207, roughness: 0.78 });
      patioDeck.position.y = 0.06;
      visitorsGroup.add(patioDeck);
      const tableTop = this.cyl(0.32, 0.32, 0.06, 12, 'patio-table', { color: 0xfef3c7, roughness: 0.55 });
      tableTop.position.set(0, 0.42, -0.06);
      visitorsGroup.add(tableTop);
      const tablePole = this.cyl(0.04, 0.04, 0.95, 8, 'patio-pole', { color: 0x78350f, roughness: 0.8 });
      tablePole.position.set(0, 0.54, -0.06);
      visitorsGroup.add(tablePole);
      const umbrella = this.cone(0.75, 0.28, 8, 'patio-umbrella', { color: 0x15803d, roughness: 0.62 });
      umbrella.position.set(0, 1.12, -0.06);
      visitorsGroup.add(umbrella);
      visitorsGroup.add(handles.visitorsRoot);
      visitorsGroup.position.set(halfSpan + 0.6, -0.12, halfSpan + 1.5);
      visitorsGroup.rotation.y = -0.45;
      registerLandmark('visitors', visitorsGroup, [2.4, 1.7, 1.8]);
    } else {
      // Still attach empty visitorsRoot so refs don't fail
      scene.add(handles.visitorsRoot);
    }

    return { handles, landmarkTargets, clickableMeshes };
  }

  dispose() {
    this.geos.forEach((g) => g.dispose());
    this.geos = [];
    this.mats.forEach((m) => m.dispose());
    this.mats.clear();
  }
}
