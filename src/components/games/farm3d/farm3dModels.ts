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
  windmillBlades?: THREE.Object3D;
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
  private textures: Farm3DTextureBundle | null = null;

  attachTextures(textures: Farm3DTextureBundle) {
    this.textures = textures;
  }

  trackGeo<T extends THREE.BufferGeometry>(g: T): T {
    this.geos.push(g);
    return g;
  }

  getMat(
    key: string,
    opts: THREE.MeshStandardMaterialParameters & { physical?: boolean; clearcoat?: number; clearcoatRoughness?: number }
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

  addContactShadow(parent: THREE.Object3D, radius = 0.24, opacity = 0.42, y = 0.008) {
    if (!this.textures?.contactShadow) return;
    const mat = this.getMat(`contact-shadow-${opacity.toFixed(2)}`, {
      map: this.textures.contactShadow,
      transparent: true,
      opacity,
      depthWrite: false,
      roughness: 1,
    });
    const plane = new THREE.Mesh(this.trackGeo(new THREE.PlaneGeometry(radius * 2, radius * 2)), mat);
    plane.rotation.x = -Math.PI / 2;
    plane.position.y = y;
    plane.castShadow = false;
    plane.receiveShadow = false;
    parent.add(plane);
  }

  /**
   * Builds expressive cartoon-realistic eyes (sclera + dark iris + specular catchlight), eyebrows, nose, and smile.
   */
  addFaceFeatures(
    parent: THREE.Object3D,
    headY: number,
    faceZ: number,
    eyeSpread = 0.046,
    scale = 1,
    hasMustache = false,
    hasGlasses = false
  ) {
    for (const dir of [-1, 1]) {
      const ex = dir * eyeSpread;
      // Sclera
      const sclera = this.sphere(0.02 * scale, 8, 6, 'face-sclera', { color: 0xffffff, roughness: 0.25 });
      sclera.scale.set(0.95, 1.1, 0.55);
      sclera.position.set(ex, headY + 0.006 * scale, faceZ);
      sclera.castShadow = false;
      parent.add(sclera);

      // Iris
      const iris = this.sphere(0.013 * scale, 8, 6, 'face-iris', { color: 0x1e293b, roughness: 0.18 });
      iris.scale.set(0.9, 1.05, 0.55);
      iris.position.set(ex, headY + 0.005 * scale, faceZ + 0.008 * scale);
      iris.castShadow = false;
      parent.add(iris);

      // Catchlight highlight
      const glint = this.sphere(0.0045 * scale, 6, 4, 'face-glint', {
        color: 0xffffff,
        emissive: 0xffffff,
        emissiveIntensity: 0.45,
      });
      glint.position.set(ex - 0.004 * scale, headY + 0.012 * scale, faceZ + 0.013 * scale);
      glint.castShadow = false;
      parent.add(glint);

      // Eyebrow
      const brow = this.box(0.032 * scale, 0.008 * scale, 0.01 * scale, 'face-brow', {
        color: 0x3f2718,
        roughness: 0.85,
      });
      brow.position.set(ex, headY + 0.035 * scale, faceZ + 0.004 * scale);
      brow.rotation.z = dir * -0.1;
      brow.castShadow = false;
      parent.add(brow);

      // Rosy cheek
      const blush = this.sphere(0.017 * scale, 6, 6, 'face-blush', {
        color: 0xfda4af,
        roughness: 0.7,
        transparent: true,
        opacity: 0.6,
      });
      blush.scale.set(1.25, 0.7, 0.35);
      blush.position.set(ex * 1.28, headY - 0.022 * scale, faceZ - 0.006 * scale);
      blush.castShadow = false;
      parent.add(blush);
    }

    // Subtle sculpted nose
    const nose = this.sphere(0.014 * scale, 7, 6, 'face-nose', { color: 0xfdba74, roughness: 0.6 });
    nose.position.set(0, headY - 0.01 * scale, faceZ + 0.01 * scale);
    nose.castShadow = false;
    parent.add(nose);

    // Gentle smile
    const smile = this.box(0.036 * scale, 0.008 * scale, 0.01 * scale, 'face-smile', {
      color: 0x9a3412,
      roughness: 0.55,
    });
    smile.position.set(0, headY - 0.038 * scale, faceZ + 0.002 * scale);
    smile.castShadow = false;
    parent.add(smile);

    if (hasMustache) {
      const stache = this.box(0.075 * scale, 0.016 * scale, 0.018 * scale, 'face-stache', {
        color: 0x475569,
        roughness: 0.8,
      });
      stache.position.set(0, headY - 0.025 * scale, faceZ + 0.008 * scale);
      parent.add(stache);
    }

    if (hasGlasses) {
      for (const dir of [-1, 1]) {
        const rim = new THREE.Mesh(
          this.trackGeo(new THREE.TorusGeometry(0.026 * scale, 0.004 * scale, 6, 14)),
          this.getMat('face-glasses', { color: 0x334155, roughness: 0.3, metalness: 0.65 })
        );
        rim.position.set(dir * eyeSpread, headY + 0.006 * scale, faceZ + 0.016 * scale);
        parent.add(rim);
      }
      const bridge = this.box(0.026 * scale, 0.005 * scale, 0.005 * scale, 'face-glasses', {
        color: 0x334155,
        roughness: 0.3,
        metalness: 0.65,
      });
      bridge.position.set(0, headY + 0.008 * scale, faceZ + 0.016 * scale);
      parent.add(bridge);
    }
  }

  enableShadows(obj: THREE.Object3D, cast = true, receive = true) {
    obj.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        child.castShadow = cast;
        child.receiveShadow = receive;
      }
    });
  }

  box(
    w: number,
    h: number,
    d: number,
    key: string,
    matOpts: THREE.MeshStandardMaterialParameters & { physical?: boolean; clearcoat?: number; clearcoatRoughness?: number }
  ) {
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
    matOpts: THREE.MeshStandardMaterialParameters & { physical?: boolean; clearcoat?: number; clearcoatRoughness?: number }
  ) {
    const mesh = new THREE.Mesh(
      this.trackGeo(new THREE.CylinderGeometry(rt, rb, h, seg)),
      this.getMat(key, matOpts)
    );
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  cone(
    r: number,
    h: number,
    seg: number,
    key: string,
    matOpts: THREE.MeshStandardMaterialParameters & { physical?: boolean; clearcoat?: number; clearcoatRoughness?: number }
  ) {
    const mesh = new THREE.Mesh(
      this.trackGeo(new THREE.ConeGeometry(r, h, seg)),
      this.getMat(key, matOpts)
    );
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  sphere(
    r: number,
    segW: number,
    segH: number,
    key: string,
    matOpts: THREE.MeshStandardMaterialParameters & { physical?: boolean; clearcoat?: number; clearcoatRoughness?: number }
  ) {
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
        const trunk = this.cyl(0.055, 0.095, 0.64, 9, 'palm-trunk', {
          color: 0xa16207,
          map: this.textures?.barkWood,
          roughness: 0.85,
        });
        trunk.position.y = 0.32;
        trunk.rotation.z = 0.08;
        harvestRoot.add(trunk);
        for (let i = 0; i < 7; i += 1) {
          const ang = (i / 7) * Math.PI * 2;
          const frondGroup = new THREE.Group();
          frondGroup.position.set(-0.02, 0.63, 0);
          frondGroup.rotation.y = -ang;
          const innerBlade = this.box(0.26, 0.028, 0.13, 'palm-frond', { color: 0x16a34a, roughness: 0.56 });
          innerBlade.position.set(0.14, 0.03, 0);
          innerBlade.rotation.z = 0.15;
          frondGroup.add(innerBlade);
          const outerBlade = this.box(0.24, 0.022, 0.09, 'palm-frond-tip', { color: 0x22c55e, roughness: 0.54 });
          outerBlade.position.set(0.35, -0.02, 0);
          outerBlade.rotation.z = -0.42;
          frondGroup.add(outerBlade);
          harvestRoot.add(frondGroup);
        }
        for (const [cx, cz] of [
          [-0.08, 0.06],
          [0.06, -0.04],
          [0.02, 0.09],
        ]) {
          const nut = this.sphere(0.075, 8, 6, 'coconut-nut', { color: 0x65a30d, roughness: 0.42 });
          nut.position.set(cx, 0.54, cz);
          harvestRoot.add(nut);
        }
        break;
      }
      case 'mango': {
        const trunk = this.cyl(0.055, 0.088, 0.46, 8, 'mango-trunk', {
          color: 0x78350f,
          map: this.textures?.barkWood,
          roughness: 0.85,
        });
        trunk.position.y = 0.23;
        harvestRoot.add(trunk);
        for (const [cx, cy, cz, r] of [
          [0, 0.56, 0, 0.28],
          [-0.14, 0.49, 0.1, 0.2],
          [0.14, 0.5, -0.08, 0.21],
        ]) {
          const crown = this.sphere(r, 10, 8, 'mango-crown', {
            color: 0x16a34a,
            map: this.textures?.foliageCanopy,
            roughness: 0.68,
          });
          crown.position.set(cx, cy, cz);
          harvestRoot.add(crown);
        }
        for (const [mx, my, mz] of [
          [-0.22, 0.4, 0.14],
          [0.2, 0.44, 0.12],
          [0, 0.42, -0.22],
        ]) {
          const mango = this.sphere(0.072, 8, 6, 'mango-fruit', { color: 0xfbbf24, roughness: 0.28 });
          mango.scale.set(0.85, 1.32, 0.85);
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
          // Ribbed realistic pumpkin via rotated lobes
          for (let lobe = 0; lobe < 4; lobe += 1) {
            const rib = this.sphere(rad * 0.92, 9, 8, 'pumpkin-body', { color: 0xf97316, roughness: 0.42 });
            rib.scale.set(1.22, 0.82, 0.82);
            rib.rotation.y = (lobe / 4) * Math.PI;
            rib.position.set(px, rad * 0.78, pz);
            harvestRoot.add(rib);
          }
          const stem = this.cyl(0.022, 0.036, 0.11, 6, 'pumpkin-stem', { color: 0x15803d, roughness: 0.72 });
          stem.position.set(px, rad * 1.66, pz);
          stem.rotation.z = 0.18;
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
    this.addContactShadow(g, 0.48, 0.34, 0.006);

    switch (buildingId) {
      case 'farm_cottage': {
        // Raised timber deck with porch step
        const deck = this.box(0.88, 0.1, 0.88, 'teak-deck', {
          color: 0xb45309,
          map: this.textures?.woodPlank,
          bumpMap: this.textures?.woodBump,
          bumpScale: 0.025,
          roughness: 0.78,
        });
        deck.position.y = 0.05;
        g.add(deck);

        const step = this.box(0.36, 0.05, 0.12, 'teak-step', {
          color: 0x92400e,
          map: this.textures?.woodPlank,
          roughness: 0.8,
        });
        step.position.set(-0.1, 0.025, 0.47);
        g.add(step);

        // Stucco cottage walls with corner timber beams
        const walls = this.box(0.68, 0.46, 0.64, 'cottage-wall-tex', {
          color: 0xfff8e7,
          map: this.textures?.stuccoWall,
          bumpMap: this.textures?.stuccoBump,
          bumpScale: 0.02,
          roughness: 0.78,
        });
        walls.position.y = 0.33;
        g.add(walls);

        for (const [cx, cz] of [
          [-0.33, -0.31],
          [0.33, -0.31],
          [-0.33, 0.31],
          [0.33, 0.31],
        ]) {
          const beam = this.box(0.05, 0.46, 0.05, 'cottage-beam', { color: 0x78350f, roughness: 0.82 });
          beam.position.set(cx, 0.33, cz);
          g.add(beam);
        }

        // Framed wooden door + handle + stone chimney
        const door = this.box(0.18, 0.3, 0.04, 'teak-door', {
          color: 0x78350f,
          map: this.textures?.woodPlank,
          roughness: 0.75,
        });
        door.position.set(-0.1, 0.25, 0.33);
        g.add(door);

        const winFrame = this.box(0.22, 0.2, 0.04, 'win-frame', { color: 0x78350f, roughness: 0.75 });
        winFrame.position.set(0.16, 0.34, 0.325);
        g.add(winFrame);

        const win = this.box(0.17, 0.15, 0.05, 'sky-glass-glow', {
          color: 0xbae6fd,
          emissive: 0xfef08a,
          emissiveIntensity: 0.22,
          roughness: 0.14,
          metalness: 0.22,
        });
        win.position.set(0.16, 0.34, 0.335);
        g.add(win);

        // Window flower box
        const flowerBox = this.box(0.22, 0.055, 0.07, 'win-flowerbox', { color: 0x92400e, roughness: 0.8 });
        flowerBox.position.set(0.16, 0.22, 0.36);
        g.add(flowerBox);
        for (const [bx, fcol] of [
          [0.1, 0xf43f5e],
          [0.16, 0xfacc15],
          [0.22, 0xec4899],
        ] as const) {
          const bl = this.sphere(0.028, 6, 6, `cottage-bloom-${fcol}`, { color: fcol, roughness: 0.5 });
          bl.position.set(bx, 0.26, 0.365);
          g.add(bl);
        }

        const lantern = this.sphere(0.05, 8, 6, 'warm-lantern', {
          color: 0xfef08a,
          emissive: 0xf59e0b,
          emissiveIntensity: 0.85,
          roughness: 0.22,
        });
        lantern.position.set(-0.26, 0.44, 0.36);
        g.add(lantern);

        // Chimney
        const chimney = this.box(0.12, 0.32, 0.12, 'cottage-chimney', {
          color: 0x9a3412,
          map: this.textures?.terraceStone,
          roughness: 0.82,
        });
        chimney.position.set(0.2, 0.88, -0.14);
        g.add(chimney);

        // Tiered Thai terracotta tiled roofs
        const lowerRoof = this.cone(0.62, 0.34, 4, 'terracotta-roof-tex', {
          color: 0xffffff,
          map: this.textures?.roofTiles,
          bumpMap: this.textures?.roofTileBump,
          bumpScale: 0.03,
          roughness: 0.64,
        });
        lowerRoof.rotation.y = Math.PI / 4;
        lowerRoof.position.y = 0.71;
        g.add(lowerRoof);

        const upperRoof = this.cone(0.36, 0.28, 4, 'upper-roof-tex', {
          color: 0xfed7aa,
          map: this.textures?.roofTiles,
          bumpMap: this.textures?.roofTileBump,
          bumpScale: 0.025,
          roughness: 0.6,
        });
        upperRoof.rotation.y = Math.PI / 4;
        upperRoof.position.y = 0.94;
        g.add(upperRoof);

        const spire = this.cone(0.045, 0.16, 8, 'gold-finial', {
          color: roofTrimColor || 0xfacc15,
          roughness: 0.26,
          metalness: 0.65,
        });
        spire.position.y = 1.14;
        g.add(spire);
        break;
      }

      case 'garden_cafe': {
        const deck = this.box(0.9, 0.09, 0.9, 'cafe-deck', {
          color: 0xb45309,
          map: this.textures?.woodPlank,
          bumpMap: this.textures?.woodBump,
          bumpScale: 0.02,
          roughness: 0.76,
        });
        deck.position.y = 0.045;
        g.add(deck);

        const glassBox = this.box(0.68, 0.44, 0.64, 'cafe-glass', {
          color: 0xd1fae5,
          roughness: 0.14,
          metalness: 0.14,
          transparent: true,
          opacity: 0.82,
        });
        glassBox.position.y = 0.31;
        g.add(glassBox);

        for (const [px, pz] of [
          [-0.33, -0.31],
          [0.33, -0.31],
          [-0.33, 0.31],
          [0.33, 0.31],
        ]) {
          const post = this.cyl(0.032, 0.038, 0.48, 8, 'bamboo-post', {
            color: 0x78350f,
            map: this.textures?.barkWood,
            roughness: 0.78,
          });
          post.position.set(px, 0.33, pz);
          g.add(post);
        }

        const roof = this.cone(0.64, 0.32, 4, 'cafe-roof', {
          color: roofTrimColor || 0x15803d,
          bumpMap: this.textures?.roofTileBump,
          bumpScale: 0.022,
          roughness: 0.56,
        });
        roof.rotation.y = Math.PI / 4;
        roof.position.y = 0.71;
        g.add(roof);

        // Sculpted rooftop coffee mug + handle
        const cup = this.cyl(0.11, 0.08, 0.14, 12, 'cafe-cup-sign', { color: 0xfffbeb, roughness: 0.32 });
        cup.position.y = 0.94;
        g.add(cup);
        const coffeeTop = this.cyl(0.095, 0.095, 0.02, 12, 'cafe-espresso', { color: 0x451a03, roughness: 0.25 });
        coffeeTop.position.y = 1.005;
        g.add(coffeeTop);

        const table = this.cyl(0.14, 0.14, 0.03, 12, 'cafe-table', { color: 0xfef3c7, roughness: 0.55 });
        table.position.set(-0.34, 0.24, 0.34);
        g.add(table);
        const leg = this.cyl(0.025, 0.03, 0.18, 6, 'cafe-table-leg', { color: 0x78350f, roughness: 0.8 });
        leg.position.set(-0.34, 0.14, 0.34);
        g.add(leg);
        break;
      }

      case 'chicken_coop': {
        const deck = this.box(0.66, 0.06, 0.6, 'coop-deck', {
          color: 0x92400e,
          map: this.textures?.woodPlank,
          roughness: 0.8,
        });
        deck.position.set(-0.06, 0.03, -0.04);
        g.add(deck);

        const body = this.box(0.56, 0.34, 0.52, 'coop-wall', {
          color: 0xfff8dc,
          map: this.textures?.stuccoWall,
          bumpMap: this.textures?.stuccoBump,
          bumpScale: 0.015,
          roughness: 0.76,
        });
        body.position.set(-0.06, 0.22, -0.04);
        g.add(body);

        const coopDoor = this.box(0.18, 0.2, 0.04, 'coop-door', { color: 0x451a03, roughness: 0.82 });
        coopDoor.position.set(-0.06, 0.15, 0.22);
        g.add(coopDoor);

        const roof = this.cone(0.47, 0.28, 4, 'coop-roof', {
          color: roofTrimColor || 0xdc2626,
          bumpMap: this.textures?.roofTileBump,
          bumpScale: 0.025,
          roughness: 0.58,
        });
        roof.rotation.y = Math.PI / 4;
        roof.position.set(-0.06, 0.53, -0.04);
        g.add(roof);

        // Detailed articulated Hen + Chick
        const buildHen = (featherColor: number, sc: number, xPos: number, zPos: number, yaw: number) => {
          const hen = new THREE.Group();
          hen.userData.animateKind = 'animalBob';
          const hBody = this.sphere(0.11 * sc, 10, 8, `hen-${featherColor}`, { color: featherColor, roughness: 0.58 });
          hBody.scale.set(1.22, 0.92, 0.95);
          hBody.position.y = 0.12 * sc;
          hen.add(hBody);
          // Folded wings
          for (const wz of [-0.085, 0.085]) {
            const wing = this.sphere(0.06 * sc, 8, 6, `hen-${featherColor}`, { color: featherColor, roughness: 0.62 });
            wing.scale.set(1.15, 0.7, 0.45);
            wing.position.set(-0.01 * sc, 0.13 * sc, wz * sc);
            hen.add(wing);
          }
          // Tail fan
          const tail = this.cone(0.055 * sc, 0.12 * sc, 5, `hen-${featherColor}`, { color: featherColor, roughness: 0.62 });
          tail.rotation.z = 0.72;
          tail.position.set(-0.13 * sc, 0.18 * sc, 0);
          hen.add(tail);
          // Head, eyes, comb, wattle & beak
          const hHead = this.sphere(0.065 * sc, 9, 7, `hen-${featherColor}`, { color: featherColor, roughness: 0.56 });
          hHead.position.set(0.1 * sc, 0.21 * sc, 0);
          hen.add(hHead);
          for (const ez of [-0.042, 0.042]) {
            const eye = this.sphere(0.013 * sc, 6, 5, 'animal-eye', { color: 0x0f172a, roughness: 0.2 });
            eye.position.set(0.135 * sc, 0.22 * sc, ez * sc);
            hen.add(eye);
          }
          const comb = this.sphere(0.028 * sc, 6, 6, 'hen-comb', { color: 0xef4444, roughness: 0.45 });
          comb.scale.set(1.3, 1.0, 0.6);
          comb.position.set(0.1 * sc, 0.275 * sc, 0);
          hen.add(comb);
          const beak = this.cone(0.022 * sc, 0.055 * sc, 4, 'hen-beak', { color: 0xf97316, roughness: 0.45 });
          beak.rotation.z = -Math.PI / 2;
          beak.position.set(0.175 * sc, 0.205 * sc, 0);
          hen.add(beak);
          // Orange legs
          for (const lz of [-0.035, 0.035]) {
            const leg = this.cyl(0.01 * sc, 0.01 * sc, 0.06 * sc, 5, 'hen-leg', { color: 0xf97316, roughness: 0.6 });
            leg.position.set(0, 0.03 * sc, lz * sc);
            hen.add(leg);
          }
          hen.position.set(xPos, 0, zPos);
          hen.rotation.y = yaw;
          g.add(hen);
        };
        buildHen(0xffffff, 1.0, 0.24, 0.22, -0.4);
        buildHen(0xfde047, 0.62, 0.05, 0.34, 0.65);
        break;
      }

      case 'dairy_barn': {
        const body = this.box(0.68, 0.44, 0.6, 'barn-red-tex', {
          color: 0xdc2626,
          map: this.textures?.woodPlank,
          bumpMap: this.textures?.woodBump,
          bumpScale: 0.02,
          roughness: 0.66,
        });
        body.position.set(-0.05, 0.22, -0.05);
        g.add(body);

        const roof = this.cone(0.55, 0.35, 4, 'barn-roof-tex', {
          color: roofTrimColor || 0x78350f,
          bumpMap: this.textures?.roofTileBump,
          bumpScale: 0.025,
          roughness: 0.68,
        });
        roof.rotation.y = Math.PI / 4;
        roof.position.set(-0.05, 0.61, -0.05);
        g.add(roof);

        const door = this.box(0.24, 0.3, 0.04, 'barn-door', { color: 0xfef2f2, roughness: 0.72 });
        door.position.set(-0.05, 0.16, 0.26);
        g.add(door);
        const cross1 = this.box(0.22, 0.03, 0.05, 'barn-x', { color: 0x991b1b, roughness: 0.7 });
        cross1.position.set(-0.05, 0.16, 0.265);
        cross1.rotation.z = 0.65;
        g.add(cross1);

        // Lifelike Multi-part Dairy Cow (4 legs with hooves, curved horns, snout, spots, tail, ears)
        const cow = new THREE.Group();
        cow.userData.animateKind = 'animalBob';
        const cBody = this.sphere(0.115, 10, 8, 'cow-white', { color: 0xffffff, roughness: 0.66 });
        cBody.scale.set(1.45, 0.92, 0.88);
        cBody.position.y = 0.18;
        cow.add(cBody);

        // 4 legs + dark hooves
        for (const [lx, lz] of [
          [-0.09, -0.06],
          [-0.09, 0.06],
          [0.09, -0.06],
          [0.09, 0.06],
        ]) {
          const leg = this.cyl(0.022, 0.018, 0.13, 6, 'cow-white', { color: 0xffffff, roughness: 0.7 });
          leg.position.set(lx, 0.065, lz);
          cow.add(leg);
          const hoof = this.cyl(0.02, 0.022, 0.025, 6, 'cow-hoof', { color: 0x1e293b, roughness: 0.65 });
          hoof.position.set(lx, 0.012, lz);
          cow.add(hoof);
        }

        // Organic dark patches
        for (const [sx, sy, sz, sr] of [
          [-0.04, 0.21, 0.08, 0.052],
          [0.04, 0.2, -0.075, 0.048],
          [-0.09, 0.23, -0.04, 0.04],
        ]) {
          const cSpot = this.sphere(sr, 7, 6, 'cow-spot', { color: 0x1e293b, roughness: 0.7 });
          cSpot.scale.set(1.2, 0.9, 0.6);
          cSpot.position.set(sx, sy, sz);
          cow.add(cSpot);
        }

        // Head + pink snout + ears + horns + eyes
        const cHead = this.sphere(0.075, 10, 8, 'cow-white', { color: 0xffffff, roughness: 0.64 });
        cHead.scale.set(1.15, 0.98, 0.95);
        cHead.position.set(0.18, 0.24, 0);
        cow.add(cHead);
        const snout = this.sphere(0.05, 8, 6, 'cow-snout', { color: 0xfbcfe8, roughness: 0.55 });
        snout.scale.set(0.9, 0.78, 1.1);
        snout.position.set(0.245, 0.22, 0);
        cow.add(snout);
        for (const side of [-1, 1]) {
          const ear = this.sphere(0.026, 6, 5, 'cow-spot', { color: 0x1e293b, roughness: 0.7 });
          ear.scale.set(0.55, 0.5, 1.35);
          ear.position.set(0.16, 0.275, side * 0.075);
          cow.add(ear);
          const horn = this.cone(0.013, 0.05, 5, 'cow-horn', { color: 0xfef3c7, roughness: 0.45 });
          horn.position.set(0.17, 0.32, side * 0.045);
          horn.rotation.x = side * -0.45;
          cow.add(horn);
          const eye = this.sphere(0.013, 6, 5, 'animal-eye', { color: 0x0f172a, roughness: 0.2 });
          eye.position.set(0.215, 0.26, side * 0.055);
          cow.add(eye);
        }
        // Tail
        const tail = this.cyl(0.01, 0.008, 0.14, 5, 'cow-spot', { color: 0x1e293b, roughness: 0.7 });
        tail.position.set(-0.18, 0.16, 0);
        tail.rotation.z = -0.5;
        cow.add(tail);

        cow.position.set(0.22, 0, 0.24);
        cow.rotation.y = -0.5;
        g.add(cow);
        break;
      }

      case 'sheep_pen': {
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
          const post = this.box(0.06, 0.25, 0.06, 'white-fence', { color: 0xf8fafc, roughness: 0.55 });
          post.position.set(px, 0.125, pz);
          g.add(post);
        }
        for (const [sx, sz, rot] of [
          [-0.14, 0.06, 0.3],
          [0.14, -0.1, -0.6],
        ]) {
          const sheep = new THREE.Group();
          sheep.userData.animateKind = 'animalBob';
          // Clustered fluffy fleece spheres
          for (const [wx, wy, wz, wr] of [
            [0, 0.15, 0, 0.1],
            [-0.07, 0.15, 0.03, 0.08],
            [0.06, 0.16, -0.03, 0.085],
            [-0.05, 0.18, -0.03, 0.075],
            [0.04, 0.18, 0.04, 0.075],
          ]) {
            const puff = this.sphere(wr, 8, 7, 'sheep-wool', { color: 0xfffbeb, roughness: 0.88 });
            puff.position.set(wx, wy, wz);
            sheep.add(puff);
          }
          // 4 dark legs
          for (const [lx, lz] of [
            [-0.06, -0.045],
            [-0.06, 0.045],
            [0.06, -0.045],
            [0.06, 0.045],
          ]) {
            const leg = this.cyl(0.016, 0.014, 0.09, 6, 'sheep-face', { color: 0x334155, roughness: 0.72 });
            leg.position.set(lx, 0.045, lz);
            sheep.add(leg);
          }
          // Expressive head + floppy ears + eyes
          const head = this.sphere(0.065, 9, 7, 'sheep-face', { color: 0x334155, roughness: 0.7 });
          head.scale.set(1.1, 0.95, 0.95);
          head.position.set(0.13, 0.18, 0);
          sheep.add(head);
          const woolCap = this.sphere(0.048, 7, 6, 'sheep-wool', { color: 0xfffbeb, roughness: 0.88 });
          woolCap.position.set(0.11, 0.23, 0);
          sheep.add(woolCap);
          for (const side of [-1, 1]) {
            const ear = this.sphere(0.022, 6, 5, 'sheep-face', { color: 0x334155, roughness: 0.72 });
            ear.scale.set(0.6, 0.5, 1.3);
            ear.position.set(0.11, 0.19, side * 0.065);
            sheep.add(ear);
            const eye = this.sphere(0.011, 6, 5, 'face-sclera', { color: 0xffffff, roughness: 0.25 });
            eye.position.set(0.17, 0.195, side * 0.036);
            sheep.add(eye);
          }
          sheep.position.set(sx, 0, sz);
          sheep.rotation.y = rot;
          g.add(sheep);
        }
        break;
      }

      case 'windmill_bakery': {
        const plinth = this.cyl(0.4, 0.43, 0.12, 14, 'brick-base-tex', {
          color: 0xea580c,
          map: this.textures?.terraceStone,
          bumpMap: this.textures?.stoneBump,
          bumpScale: 0.025,
          roughness: 0.76,
        });
        plinth.position.y = 0.06;
        g.add(plinth);
        const dome = this.sphere(0.36, 14, 10, 'oven-cream-tex', {
          color: 0xfff8e7,
          map: this.textures?.stuccoWall,
          bumpMap: this.textures?.stuccoBump,
          bumpScale: 0.018,
          roughness: 0.72,
        });
        dome.scale.set(1, 1.08, 1);
        dome.position.y = 0.18;
        g.add(dome);
        const chimney = this.cyl(0.075, 0.09, 0.42, 8, 'brick-chimney', {
          color: 0xb45309,
          map: this.textures?.terraceStone,
          roughness: 0.78,
        });
        chimney.position.set(0, 0.64, -0.06);
        g.add(chimney);
        const arch = this.box(0.18, 0.16, 0.08, 'oven-fire', {
          color: 0xf97316,
          emissive: 0xea580c,
          emissiveIntensity: 0.95,
          roughness: 0.35,
        });
        arch.position.set(0, 0.14, 0.34);
        g.add(arch);
        // Decorative bakery windmill sails on side
        const sailHub = new THREE.Group();
        sailHub.position.set(0.28, 0.42, 0.22);
        sailHub.rotation.y = 0.4;
        for (let b = 0; b < 4; b += 1) {
          const blade = this.box(0.055, 0.24, 0.016, 'sail-wood', { color: 0xfef3c7, roughness: 0.65 });
          const ang = (b * Math.PI) / 2;
          blade.position.set(Math.cos(ang) * 0.12, Math.sin(ang) * 0.12, 0);
          blade.rotation.z = ang - Math.PI / 2;
          sailHub.add(blade);
        }
        g.add(sailHub);
        break;
      }

      case 'lotus_fish_pond': {
        const rim = this.cyl(0.44, 0.46, 0.08, 18, 'pond-stone', {
          color: 0x84cc16,
          map: this.textures?.grassSunlit,
          roughness: 0.8,
        });
        rim.position.y = 0.04;
        g.add(rim);
        const water = this.cyl(0.39, 0.39, 0.09, 18, 'pond-aqua', {
          color: 0x0ea5e9,
          normalMap: this.textures?.waterNormal,
          roughness: 0.12,
          metalness: 0.14,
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
        const base = this.cyl(0.42, 0.45, 0.12, 18, 'fountain-stone', {
          color: 0xcbd5e1,
          bumpMap: this.textures?.stoneBump,
          bumpScale: 0.015,
          roughness: 0.52,
        });
        base.position.y = 0.06;
        g.add(base);
        const pool = this.cyl(0.36, 0.36, 0.13, 18, 'fountain-water', {
          color: 0x38bdf8,
          normalMap: this.textures?.waterNormal,
          roughness: 0.1,
        });
        pool.position.y = 0.065;
        g.add(pool);
        const spire = this.cyl(0.08, 0.12, 0.46, 12, 'fountain-spire', { color: 0xe2e8f0, roughness: 0.48 });
        spire.position.y = 0.28;
        g.add(spire);
        const topBowl = this.cyl(0.18, 0.06, 0.08, 14, 'fountain-stone', { color: 0xcbd5e1, roughness: 0.52 });
        topBowl.position.y = 0.48;
        g.add(topBowl);
        break;
      }

      case 'school_greenhouse': {
        const base = this.box(0.76, 0.12, 0.72, 'gh-stone', {
          color: 0x94a3b8,
          map: this.textures?.terraceStone,
          bumpMap: this.textures?.stoneBump,
          bumpScale: 0.02,
          roughness: 0.72,
        });
        base.position.y = 0.06;
        g.add(base);
        const glass = this.box(0.7, 0.38, 0.66, 'gh-glass', {
          color: 0xbae6fd,
          roughness: 0.08,
          metalness: 0.16,
          transparent: true,
          opacity: 0.58,
        });
        glass.position.y = 0.31;
        g.add(glass);
        // Timber structural mullions
        for (const [mx, mz] of [
          [-0.35, -0.33],
          [0.35, -0.33],
          [-0.35, 0.33],
          [0.35, 0.33],
        ]) {
          const mPost = this.box(0.035, 0.4, 0.035, 'gh-mullion', { color: 0xf8fafc, roughness: 0.5 });
          mPost.position.set(mx, 0.31, mz);
          g.add(mPost);
        }
        const roof = this.cone(0.56, 0.28, 4, 'gh-roof', {
          color: roofTrimColor || 0xe0f2fe,
          roughness: 0.12,
          transparent: true,
          opacity: 0.76,
        });
        roof.rotation.y = Math.PI / 4;
        roof.position.y = 0.64;
        g.add(roof);
        const innerPlant = this.sphere(0.18, 8, 6, 'gh-flora', {
          color: 0x22c55e,
          map: this.textures?.foliageCanopy,
          roughness: 0.65,
        });
        innerPlant.position.y = 0.24;
        g.add(innerPlant);
        break;
      }

      case 'juice_stand': {
        const counter = this.box(0.68, 0.28, 0.52, 'juice-wood', {
          color: 0xf59e0b,
          map: this.textures?.woodPlank,
          bumpMap: this.textures?.woodBump,
          bumpScale: 0.02,
          roughness: 0.72,
        });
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
        const jar = this.cyl(0.08, 0.08, 0.18, 10, 'juice-jar', { color: 0xf43f5e, roughness: 0.18 });
        jar.position.set(0, 0.37, 0.12);
        g.add(jar);
        break;
      }

      case 'herbal_pavilion': {
        const deck = this.box(0.76, 0.09, 0.76, 'herb-deck', {
          color: 0xd97706,
          map: this.textures?.woodPlank,
          roughness: 0.76,
        });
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
          bumpMap: this.textures?.roofTileBump,
          bumpScale: 0.022,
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
        const body = this.box(0.68, 0.4, 0.62, 'kitchen-wall', {
          color: 0xfff8e7,
          map: this.textures?.stuccoWall,
          bumpMap: this.textures?.stuccoBump,
          bumpScale: 0.018,
          roughness: 0.74,
        });
        body.position.y = 0.2;
        g.add(body);
        const roof = this.cone(0.56, 0.32, 4, 'kitchen-roof', {
          color: roofTrimColor || 0xb45309,
          map: this.textures?.roofTiles,
          bumpMap: this.textures?.roofTileBump,
          bumpScale: 0.026,
          roughness: 0.66,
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
          const post = this.box(0.08, 0.32, 0.08, 'fence-oak', {
            color: 0x84cc16,
            map: this.textures?.woodPlank,
            roughness: 0.78,
          });
          post.position.set(px, 0.16, 0);
          g.add(post);
          const cap = this.cone(0.055, 0.07, 4, 'fence-cap', { color: 0x65a30d, roughness: 0.75 });
          cap.rotation.y = Math.PI / 4;
          cap.position.set(px, 0.35, 0);
          g.add(cap);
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
          const stone = this.cyl(rad, rad * 1.08, 0.05, 8, 'path-stone', {
            color: 0xd97706,
            bumpMap: this.textures?.cobbleBump,
            bumpScale: 0.02,
            roughness: 0.78,
          });
          stone.position.set(sx, 0.025, sz);
          g.add(stone);
        }
        break;
      }

      case 'fishery_pier': {
        const water = this.box(0.88, 0.05, 0.88, 'pier-water', {
          color: 0x0284c7,
          normalMap: this.textures?.waterNormal,
          roughness: 0.12,
        });
        water.position.y = 0.025;
        g.add(water);
        const dock = this.box(0.7, 0.08, 0.44, 'pier-wood', {
          color: 0xb45309,
          map: this.textures?.woodPlank,
          roughness: 0.78,
        });
        dock.position.set(0, 0.09, -0.1);
        g.add(dock);
        const roof = this.cone(0.38, 0.26, 4, 'pier-roof', {
          color: roofTrimColor || 0x0ea5e9,
          bumpMap: this.textures?.roofTileBump,
          bumpScale: 0.02,
          roughness: 0.55,
        });
        roof.rotation.y = Math.PI / 4;
        roof.position.set(0, 0.5, -0.1);
        g.add(roof);
        break;
      }

      case 'craft_studio': {
        const walls = this.box(0.68, 0.42, 0.62, 'studio-wall', {
          color: 0xe0e7ff,
          map: this.textures?.stuccoWall,
          bumpMap: this.textures?.stuccoBump,
          bumpScale: 0.018,
          roughness: 0.72,
        });
        walls.position.y = 0.21;
        g.add(walls);
        const roof = this.cone(0.55, 0.32, 4, 'studio-roof', {
          color: roofTrimColor || 0x4f46e5,
          bumpMap: this.textures?.roofTileBump,
          bumpScale: 0.025,
          roughness: 0.52,
        });
        roof.rotation.y = Math.PI / 4;
        roof.position.y = 0.58;
        g.add(roof);
        break;
      }

      case 'digital_hub':
      default: {
        const walls = this.box(0.7, 0.44, 0.64, 'hub-wall', {
          color: 0xfaf5ff,
          map: this.textures?.stuccoWall,
          bumpMap: this.textures?.stuccoBump,
          bumpScale: 0.018,
          roughness: 0.65,
        });
        walls.position.y = 0.22;
        g.add(walls);
        const roof = this.cone(0.56, 0.34, 4, 'hub-roof', {
          color: roofTrimColor || 0x7c3aed,
          bumpMap: this.textures?.roofTileBump,
          bumpScale: 0.025,
          roughness: 0.45,
        });
        roof.rotation.y = Math.PI / 4;
        roof.position.y = 0.61;
        g.add(roof);
        const screen = this.box(0.28, 0.16, 0.04, 'hub-screen', {
          color: 0x38bdf8,
          emissive: 0x0284c7,
          emissiveIntensity: 0.55,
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
    this.addContactShadow(g, 0.22, 0.44, 0.005);

    // Sculpted boots with dark soles
    for (const bx of [-0.068, 0.068]) {
      const sole = this.box(0.084, 0.025, 0.12, 'boot-sole', { color: 0x1e293b, roughness: 0.85 });
      sole.position.set(bx, 0.012, 0.01);
      g.add(sole);
      const boot = this.box(0.074, 0.075, 0.105, 'owner-boot', { color: 0x78350f, roughness: 0.78 });
      boot.position.set(bx, 0.06, 0);
      g.add(boot);
      const leg = this.cyl(0.044, 0.042, 0.11, 8, `owner-outfit-${c.outfitColor}`, {
        color: c.outfitColor,
        roughness: 0.7,
      });
      leg.position.set(bx, 0.125, 0);
      g.add(leg);
    }

    // Fitted shirt + tailored overalls + front pocket + brass buttons
    const shirt = this.cyl(0.1, 0.125, 0.24, 12, 'owner-shirt', { color: 0xfffbeb, roughness: 0.7 });
    shirt.position.y = 0.28;
    g.add(shirt);

    const collar = this.cyl(0.07, 0.095, 0.04, 10, 'owner-shirt', { color: 0xfffbeb, roughness: 0.68 });
    collar.position.y = 0.395;
    g.add(collar);

    const outfit = this.cyl(0.112, 0.138, 0.16, 12, `owner-outfit-${c.outfitColor}`, {
      color: c.outfitColor,
      roughness: 0.68,
    });
    outfit.position.y = 0.21;
    g.add(outfit);

    const bib = this.box(0.12, 0.11, 0.04, `owner-outfit-${c.outfitColor}`, {
      color: c.outfitColor,
      roughness: 0.68,
    });
    bib.position.set(0, 0.31, 0.105);
    g.add(bib);

    for (const bx of [-0.04, 0.04]) {
      const btn = this.sphere(0.013, 6, 6, 'brass-btn', { color: 0xfacc15, roughness: 0.28, metalness: 0.65 });
      btn.position.set(bx, 0.34, 0.126);
      g.add(btn);
    }

    // Articulated sleeves & arms with rounded hands
    for (const dir of [-1, 1]) {
      const armPivot = new THREE.Group();
      armPivot.position.set(dir * 0.135, 0.35, 0);
      armPivot.rotation.z = dir * -0.28;
      if (dir === 1) armPivot.rotation.x = -0.36;
      const sleeve = this.cyl(0.04, 0.036, 0.08, 8, 'owner-shirt', { color: 0xfffbeb, roughness: 0.7 });
      sleeve.position.y = -0.03;
      armPivot.add(sleeve);
      const forearm = this.cyl(0.032, 0.028, 0.13, 8, 'owner-skin', { color: 0xfed7aa, roughness: 0.58 });
      forearm.position.y = -0.11;
      armPivot.add(forearm);
      const hand = this.sphere(0.03, 7, 6, 'owner-skin', { color: 0xfed7aa, roughness: 0.58 });
      hand.position.y = -0.18;
      armPivot.add(hand);
      g.add(armPivot);
    }

    // Detailed Tool Prop in Right Hand
    if (!readOnly && activeTool === 'water') {
      const can = this.cyl(0.055, 0.062, 0.11, 10, 'tool-can', {
        color: 0x0284c7,
        roughness: 0.32,
        metalness: 0.35,
      });
      can.position.set(0.21, 0.19, 0.12);
      g.add(can);
      const spout = this.cyl(0.012, 0.02, 0.12, 6, 'tool-can', {
        color: 0x0284c7,
        roughness: 0.32,
        metalness: 0.35,
      });
      spout.position.set(0.23, 0.22, 0.2);
      spout.rotation.x = 0.85;
      g.add(spout);
    } else if (!readOnly && (activeTool === 'till' || activeTool === 'clear_weed')) {
      const handle = this.cyl(0.014, 0.015, 0.32, 6, 'tool-wood', { color: 0x78350f, roughness: 0.78 });
      handle.position.set(0.21, 0.24, 0.11);
      handle.rotation.x = 0.45;
      g.add(handle);
      const blade = this.box(0.09, 0.05, 0.015, 'tool-steel', { color: 0xcbd5e1, roughness: 0.3, metalness: 0.7 });
      blade.position.set(0.21, 0.12, 0.18);
      g.add(blade);
    } else {
      const basket = this.cyl(0.085, 0.062, 0.095, 10, 'tool-basket', {
        color: 0xd97706,
        map: this.textures?.woodPlank,
        roughness: 0.72,
      });
      basket.position.set(0.21, 0.18, 0.1);
      g.add(basket);
      const apple = this.sphere(0.032, 6, 6, 'basket-apple', { color: 0xef4444, roughness: 0.32 });
      apple.position.set(0.21, 0.23, 0.1);
      g.add(apple);
    }

    // Neck + sculpted head + ears + layered hair + expressive facial features
    const neck = this.cyl(0.042, 0.048, 0.05, 8, 'owner-skin', { color: 0xfed7aa, roughness: 0.58 });
    neck.position.y = 0.415;
    g.add(neck);

    const head = this.sphere(0.142, 14, 12, 'owner-skin', { color: 0xfed7aa, roughness: 0.56 });
    head.scale.set(1, 1.03, 0.96);
    head.position.y = 0.52;
    g.add(head);

    for (const dir of [-1, 1]) {
      const ear = this.sphere(0.028, 7, 6, 'owner-skin', { color: 0xfed7aa, roughness: 0.58 });
      ear.scale.set(0.65, 1, 0.8);
      ear.position.set(dir * 0.136, 0.515, -0.005);
      g.add(ear);
    }

    const hair = this.sphere(0.146, 12, 10, `owner-hair-${c.hairColor}`, {
      color: c.hairColor,
      roughness: 0.75,
    });
    hair.scale.set(1.03, 0.84, 1.03);
    hair.position.set(0, 0.565, -0.025);
    g.add(hair);

    // Front hair fringe
    const bangs = this.box(0.16, 0.04, 0.06, `owner-hair-${c.hairColor}`, {
      color: c.hairColor,
      roughness: 0.75,
    });
    bangs.position.set(0, 0.605, 0.105);
    bangs.rotation.x = 0.25;
    g.add(bangs);

    this.addFaceFeatures(g, 0.515, 0.132, 0.048, 1.0, false, false);

    // Woven Straw / Felt Hat with ribbon band
    const brim = this.cyl(0.24, 0.25, 0.026, 16, `owner-hat-${c.hatColor}`, {
      color: c.hatColor,
      roughness: 0.68,
    });
    brim.position.y = 0.625;
    g.add(brim);
    const band = this.cyl(0.144, 0.146, 0.032, 14, `owner-hat-band-${c.outfitColor}`, {
      color: c.outfitColor,
      roughness: 0.5,
    });
    band.position.y = 0.648;
    g.add(band);
    const crown = this.cyl(0.115, 0.142, 0.105, 14, `owner-hat-${c.hatColor}`, {
      color: c.hatColor,
      roughness: 0.68,
    });
    crown.position.y = 0.69;
    g.add(crown);

    return g;
  }

  buildVisitorNpc(visitor: VisitorRequest, index: number): THREE.Group {
    const g = new THREE.Group();
    this.addContactShadow(g, 0.2, 0.4, 0.005);

    const shirtColor =
      visitor.npcId === 'aunt_malee'
        ? 0xec4899
        : visitor.npcId === 'uncle_somchai'
          ? 0x0284c7
          : visitor.npcId === 'teacher_dao'
            ? 0x7c3aed
            : 0x10b981;
    const hairColor =
      visitor.npcId === 'aunt_malee'
        ? 0x334155
        : visitor.npcId === 'uncle_somchai'
          ? 0x475569
          : 0x1e293b;

    // Shoes & legs
    for (const lx of [-0.055, 0.055]) {
      const shoe = this.box(0.07, 0.05, 0.095, 'npc-shoe', { color: 0x1e293b, roughness: 0.78 });
      shoe.position.set(lx, 0.025, 0.01);
      g.add(shoe);
      const pant = this.cyl(0.038, 0.036, 0.1, 7, 'npc-pants', { color: 0x334155, roughness: 0.75 });
      pant.position.set(lx, 0.09, 0);
      g.add(pant);
    }

    // Torso + collar/apron + arms
    const body = this.cyl(0.1, 0.125, 0.24, 10, `npc-shirt-${shirtColor}`, { color: shirtColor, roughness: 0.66 });
    body.position.y = 0.24;
    g.add(body);

    if (visitor.npcId === 'aunt_malee') {
      const apron = this.box(0.15, 0.19, 0.04, 'npc-apron', { color: 0xfffbeb, roughness: 0.72 });
      apron.position.set(0, 0.22, 0.098);
      g.add(apron);
    }

    for (const dir of [-1, 1]) {
      const arm = this.cyl(0.032, 0.028, 0.17, 7, `npc-shirt-${shirtColor}`, { color: shirtColor, roughness: 0.66 });
      arm.position.set(dir * 0.125, 0.23, 0);
      arm.rotation.z = dir * 0.25;
      g.add(arm);
      const hand = this.sphere(0.026, 6, 5, 'owner-skin', { color: 0xfed7aa, roughness: 0.58 });
      hand.position.set(dir * 0.148, 0.15, 0);
      g.add(hand);
    }

    // Neck + sculpted head + hair + expressive face
    const neck = this.cyl(0.038, 0.044, 0.04, 7, 'owner-skin', { color: 0xfed7aa, roughness: 0.58 });
    neck.position.y = 0.37;
    g.add(neck);

    const head = this.sphere(0.128, 12, 10, 'owner-skin', { color: 0xfed7aa, roughness: 0.56 });
    head.position.y = 0.46;
    g.add(head);

    const hair = this.sphere(0.132, 10, 8, `npc-hair-${hairColor}`, { color: hairColor, roughness: 0.76 });
    hair.scale.set(1.02, 0.82, 1.02);
    hair.position.set(0, 0.5, -0.02);
    g.add(hair);

    this.addFaceFeatures(
      g,
      0.455,
      0.118,
      0.042,
      0.9,
      visitor.npcId === 'uncle_somchai',
      visitor.npcId === 'teacher_dao'
    );

    if (visitor.npcId === 'uncle_somchai') {
      const hat = this.cyl(0.2, 0.21, 0.025, 14, 'npc-hat-amber', { color: 0xf59e0b, roughness: 0.68 });
      hat.position.y = 0.555;
      g.add(hat);
      const hatTop = this.cyl(0.1, 0.12, 0.08, 12, 'npc-hat-amber', { color: 0xf59e0b, roughness: 0.68 });
      hatTop.position.y = 0.6;
      g.add(hatTop);
    } else if (visitor.npcId === 'aunt_malee') {
      const bun = this.sphere(0.068, 8, 6, 'npc-bun', { color: 0x334155, roughness: 0.78 });
      bun.position.set(0, 0.57, -0.06);
      g.add(bun);
    } else if (visitor.npcId === 'teacher_dao') {
      const ponytail = this.sphere(0.058, 8, 6, 'npc-hair-dark', { color: 0x1e293b, roughness: 0.76 });
      ponytail.scale.set(0.85, 1.3, 0.9);
      ponytail.position.set(0, 0.48, -0.14);
      g.add(ponytail);
    } else {
      // Student backpack
      const pack = this.box(0.14, 0.17, 0.08, 'npc-pack', { color: 0x2563eb, roughness: 0.65 });
      pack.position.set(0, 0.25, -0.12);
      g.add(pack);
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
    this.attachTextures(textures);
    const handles: AnimatedWorldHandles = {
      ducks: [],
      clouds: [],
      visitorsRoot: new THREE.Group(),
    };
    const landmarkTargets = new Map<LandmarkAction, THREE.Object3D>();
    const clickableMeshes: THREE.Object3D[] = [];

    const gridSpan = gridSize * 1.15;
    const halfSpan = gridSpan / 2;

    // 0. Atmospheric Gradient Sky Dome + Warm Morning Sun Glow
    const skyGeo = this.trackGeo(new THREE.SphereGeometry(95, 24, 16));
    const skyPos = skyGeo.attributes.position as THREE.BufferAttribute;
    const skyCols = new Float32Array(skyPos.count * 3);
    const zenith = new THREE.Color('#2563eb');
    const midSky = new THREE.Color('#7dd3fc');
    const horizon = new THREE.Color('#e0f7fa');
    const cTmp = new THREE.Color();
    for (let i = 0; i < skyPos.count; i += 1) {
      const h = THREE.MathUtils.clamp((skyPos.getY(i) + 6) / 72, 0, 1);
      if (h < 0.35) {
        cTmp.copy(horizon).lerp(midSky, h / 0.35);
      } else {
        cTmp.copy(midSky).lerp(zenith, (h - 0.35) / 0.65);
      }
      skyCols[i * 3] = cTmp.r;
      skyCols[i * 3 + 1] = cTmp.g;
      skyCols[i * 3 + 2] = cTmp.b;
    }
    skyGeo.setAttribute('color', new THREE.BufferAttribute(skyCols, 3));
    const skyMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false });
    this.mats.set('valley-sky-dome', skyMat);
    const skyDome = new THREE.Mesh(skyGeo, skyMat);
    scene.add(skyDome);

    // 1. Continuous Undulating Green Meadow & Distant Rolling Valley Hills
    const terrainGeo = this.trackGeo(new THREE.PlaneGeometry(140, 140, 56, 56));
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

    const spurRoad = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.75, 0.06, 22)), roadMat);
    spurRoad.position.set(halfSpan + 2.5, -0.13, -1.5);
    spurRoad.receiveShadow = true;
    scene.add(spurRoad);

    // 3. Carved Stone & Timber Terrace Plinth under the Interactive Farm Grid
    const plinthW = gridSpan + 0.72;
    const stoneMat = new THREE.MeshStandardMaterial({
      map: textures.terraceStone,
      bumpMap: textures.stoneBump,
      bumpScale: 0.03,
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
      const post = this.cyl(0.11, 0.14, 0.28, 6, 'lantern-stone', {
        color: 0x78716c,
        bumpMap: this.textures?.stoneBump,
        bumpScale: 0.015,
        roughness: 0.8,
      });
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

    // 4. Instanced Lush Valley Trees (Bark-textured trunks + multi-cluster foliage)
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
      const trunkGeo = this.trackGeo(new THREE.CylinderGeometry(0.13, 0.23, 1.15, 8));
      const trunkMat = this.getMat('valley-trunk', {
        color: 0x854d27,
        map: textures.barkWood,
        roughness: 0.88,
      });
      const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treePositions.length);
      trunks.castShadow = true;
      trunks.receiveShadow = true;

      const foliageGeo = this.trackGeo(new THREE.DodecahedronGeometry(0.8, 1));
      const foliageMat = this.getMat('valley-foliage', {
        color: 0xffffff,
        map: textures.foliageCanopy,
        roughness: 0.74,
      });
      const crowns = new THREE.InstancedMesh(foliageGeo, foliageMat, treePositions.length * 2);
      crowns.castShadow = true;
      crowns.receiveShadow = true;

      const dummy = new THREE.Object3D();
      const tint = new THREE.Color();
      treePositions.forEach(([tx, ty, tz], idx) => {
        const sc = 0.8 + rng(idx + 300) * 0.7;
        dummy.position.set(tx, ty + 0.52 * sc, tz);
        dummy.scale.set(sc, sc, sc);
        dummy.rotation.y = rng(idx + 500) * Math.PI * 2;
        dummy.updateMatrix();
        trunks.setMatrixAt(idx, dummy.matrix);

        dummy.position.set(tx, ty + 1.32 * sc, tz);
        dummy.scale.set(sc * 1.12, sc * 0.9, sc * 1.12);
        dummy.updateMatrix();
        crowns.setMatrixAt(idx * 2, dummy.matrix);

        dummy.position.set(tx + (rng(idx + 555) - 0.5) * 0.45 * sc, ty + 1.82 * sc, tz + (rng(idx + 666) - 0.5) * 0.45 * sc);
        dummy.scale.set(sc * 0.78, sc * 0.74, sc * 0.78);
        dummy.updateMatrix();
        crowns.setMatrixAt(idx * 2 + 1, dummy.matrix);

        tint.setHSL(0.27 + (rng(idx + 700) - 0.5) * 0.05, 0.52, 0.78 + rng(idx + 800) * 0.14);
        crowns.setColorAt(idx * 2, tint);
        crowns.setColorAt(idx * 2 + 1, tint.clone().offsetHSL(0.01, 0, 0.06));
      });
      if (crowns.instanceColor) crowns.instanceColor.needsUpdate = true;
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
        [0.15, 0.35, -0.15, 0.85],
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
    this.addContactShadow(barnGroup, 1.35, 0.32, 0.02);
    const turfMound = this.sphere(1.05, 14, 10, 'barn-turf-mound', {
      color: 0x5b9622,
      map: textures.grassSunlit,
      roughness: 0.85,
    });
    turfMound.scale.set(1.15, 0.72, 1.0);
    turfMound.position.y = 0.22;
    barnGroup.add(turfMound);
    const barnFace = this.box(1.35, 0.72, 0.9, 'barn-wood-arch', {
      color: 0x92521e,
      map: textures.woodPlank,
      bumpMap: textures.woodBump,
      bumpScale: 0.025,
      roughness: 0.8,
    });
    barnFace.position.set(0, 0.35, 0.36);
    barnGroup.add(barnFace);
    const barnDoor = this.box(0.55, 0.58, 0.14, 'barn-crimson-door', { color: 0xb91c1c, roughness: 0.62 });
    barnDoor.position.set(0.24, 0.29, 0.8);
    barnGroup.add(barnDoor);
    const crate = this.box(0.45, 0.32, 0.36, 'harvest-crate', {
      color: 0xb45309,
      map: textures.woodPlank,
      roughness: 0.75,
    });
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
    const pondRim = this.cyl(1.45, 1.55, 0.14, 24, 'pond-earth-rim', {
      color: 0x84cc16,
      map: textures.grassSunlit,
      roughness: 0.88,
    });
    pondRim.scale.set(1.35, 1, 0.82);
    pondRim.position.y = 0.04;
    pondGroup.add(pondRim);
    const pondWaterMat = new THREE.MeshStandardMaterial({
      map: textures.waterRipple,
      normalMap: textures.waterNormal,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughness: 0.1,
      metalness: 0.18,
    });
    this.mats.set('pond-water-surf', pondWaterMat);
    const pondWater = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(1.32, 1.32, 0.15, 24)), pondWaterMat);
    pondWater.scale.set(1.32, 1, 0.78);
    pondWater.position.y = 0.05;
    pondWater.receiveShadow = true;
    pondGroup.add(pondWater);

    for (let i = -3; i <= 3; i += 1) {
      const plank = this.box(0.22, 0.08, 0.65, 'bridge-wood', {
        color: 0x92400e,
        map: textures.woodPlank,
        roughness: 0.78,
      });
      const arcY = 0.28 - i * i * 0.015;
      plank.position.set(i * 0.25, arcY, 0);
      plank.rotation.z = -i * 0.08;
      pondGroup.add(plank);
    }
    // 2 Detailed Swimming Ducks (folded wings, eyes, curved tail, orange bill)
    for (const [baseAng, rx, rz] of [
      [0, 0.95, 0.52],
      [Math.PI, 0.78, 0.44],
    ] as Array<[number, number, number]>) {
      const duck = new THREE.Group();
      const dBody = this.sphere(0.12, 10, 8, 'duck-green', { color: 0x15803d, roughness: 0.55 });
      dBody.scale.set(1.35, 0.85, 0.95);
      dBody.position.y = 0.14;
      duck.add(dBody);
      for (const wz of [-0.085, 0.085]) {
        const wing = this.sphere(0.065, 7, 6, 'duck-wing', { color: 0x166534, roughness: 0.6 });
        wing.scale.set(1.2, 0.65, 0.45);
        wing.position.set(-0.02, 0.16, wz);
        duck.add(wing);
      }
      const dHead = this.sphere(0.075, 9, 7, 'duck-head', { color: 0x14532d, roughness: 0.45 });
      dHead.position.set(0.11, 0.23, 0);
      duck.add(dHead);
      for (const ez of [-0.045, 0.045]) {
        const eye = this.sphere(0.014, 6, 5, 'animal-eye', { color: 0x0f172a, roughness: 0.2 });
        eye.position.set(0.145, 0.245, ez);
        duck.add(eye);
      }
      const dBill = this.cone(0.028, 0.075, 5, 'duck-bill', { color: 0xfacc15, roughness: 0.45 });
      dBill.rotation.z = -Math.PI / 2;
      dBill.position.set(0.205, 0.22, 0);
      duck.add(dBill);
      pondGroup.add(duck);
      handles.ducks.push({ mesh: duck, baseAngle: baseAng, radiusX: rx, radiusZ: rz });
    }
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
      this.addContactShadow(wheelGroup, 0.8, 0.3, 0.02);
      const cart = this.box(0.92, 0.38, 0.64, 'cart-wood', {
        color: 0x7c3e12,
        map: textures.woodPlank,
        roughness: 0.78,
      });
      cart.position.y = 0.32;
      wheelGroup.add(cart);
      for (const [wx, wz] of [
        [-0.32, 0.34],
        [0.32, 0.34],
        [-0.32, -0.34],
        [0.32, -0.34],
      ]) {
        const w = this.cyl(0.18, 0.18, 0.07, 14, 'cart-wheel', { color: 0x1e293b, roughness: 0.7 });
        w.rotation.x = Math.PI / 2;
        w.position.set(wx, 0.18, wz);
        wheelGroup.add(w);
        const hub = this.cyl(0.08, 0.08, 0.08, 10, 'cart-hub', { color: 0xfbbf24, roughness: 0.4, metalness: 0.5 });
        hub.rotation.x = Math.PI / 2;
        hub.position.set(wx, 0.18, wz);
        wheelGroup.add(hub);
      }
      const wheelDisc = new THREE.Group();
      const rim = this.cyl(0.56, 0.56, 0.1, 20, 'spin-gold', { color: 0xfacc15, roughness: 0.32, metalness: 0.45 });
      rim.rotation.x = Math.PI / 2;
      wheelDisc.add(rim);
      for (const [idx, colorHex] of [0xef4444, 0x38bdf8, 0x22c55e, 0xf59e0b].entries()) {
        const slice = this.box(0.45, 0.45, 0.12, `spin-slice-${colorHex}`, { color: colorHex, roughness: 0.42 });
        slice.rotation.z = (idx * Math.PI) / 4;
        wheelDisc.add(slice);
      }
      wheelDisc.position.set(0, 0.96, 0.04);
      wheelGroup.add(wheelDisc);
      handles.wheelDisc = wheelDisc;
      wheelGroup.position.set(halfSpan + 1.5, -0.14, -halfSpan - 1.15);
      wheelGroup.rotation.y = -0.5;
      registerLandmark('wheel', wheelGroup, [1.6, 1.8, 1.4]);

      // 6D. Delivery Truck (Clearcoat Cab + Headlights + Wheel Rims + Produce Crates) + Order Post
      const marketGroup = new THREE.Group();
      this.addContactShadow(marketGroup, 1.3, 0.32, 0.02);
      const post = this.cyl(0.06, 0.07, 1.05, 6, 'order-post', { color: 0x5c2d0c, roughness: 0.82 });
      post.position.set(-1.15, 0.52, -0.15);
      marketGroup.add(post);
      const board = this.box(0.95, 0.72, 0.1, 'order-board', { color: 0xfef3c7, roughness: 0.65 });
      board.position.set(-1.15, 0.92, -0.1);
      marketGroup.add(board);

      const truck = new THREE.Group();
      const bed = this.box(1.15, 0.66, 0.78, 'truck-bed', {
        color: 0x15803d,
        map: textures.woodPlank,
        roughness: 0.55,
      });
      bed.position.set(-0.26, 0.52, 0);
      truck.add(bed);
      const cab = this.box(0.62, 0.56, 0.74, 'truck-cab-gloss', {
        color: 0xdc2626,
        roughness: 0.24,
        metalness: 0.35,
        physical: true,
        clearcoat: 0.9,
        clearcoatRoughness: 0.12,
      });
      cab.position.set(0.6, 0.46, 0);
      truck.add(cab);
      const windshield = this.box(0.06, 0.28, 0.6, 'truck-glass', { color: 0xbae6fd, roughness: 0.08, metalness: 0.25 });
      windshield.position.set(0.9, 0.54, 0);
      truck.add(windshield);
      const bumper = this.box(0.1, 0.1, 0.78, 'truck-chrome', { color: 0xe2e8f0, roughness: 0.22, metalness: 0.8 });
      bumper.position.set(0.93, 0.22, 0);
      truck.add(bumper);
      for (const hz of [-0.24, 0.24]) {
        const hl = this.sphere(0.05, 7, 6, 'truck-headlight', {
          color: 0xfef08a,
          emissive: 0xfef08a,
          emissiveIntensity: 0.85,
        });
        hl.position.set(0.92, 0.32, hz);
        truck.add(hl);
      }
      for (const [wx, wz] of [
        [-0.45, 0.39],
        [-0.45, -0.39],
        [0.58, 0.39],
        [0.58, -0.39],
      ]) {
        const tire = this.cyl(0.2, 0.2, 0.12, 14, 'truck-tire', { color: 0x0f172a, roughness: 0.84 });
        tire.rotation.x = Math.PI / 2;
        tire.position.set(wx, 0.2, wz);
        truck.add(tire);
        const rimDisk = this.cyl(0.11, 0.11, 0.13, 12, 'truck-chrome', {
          color: 0xe2e8f0,
          roughness: 0.24,
          metalness: 0.78,
        });
        rimDisk.rotation.x = Math.PI / 2;
        rimDisk.position.set(wx, 0.2, wz);
        truck.add(rimDisk);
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
      this.addContactShadow(shopGroup, 1.0, 0.3, 0.02);
      const counter = this.box(1.55, 0.58, 0.76, 'stall-counter', {
        color: 0x92400e,
        map: textures.woodPlank,
        bumpMap: textures.woodBump,
        bumpScale: 0.02,
        roughness: 0.78,
      });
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
