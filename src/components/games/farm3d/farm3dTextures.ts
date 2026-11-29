import * as THREE from 'three';

export interface Farm3DTextureBundle {
  grassSunlit: THREE.CanvasTexture;
  grassLocked: THREE.CanvasTexture;
  meadowGround: THREE.CanvasTexture;
  soilDry: THREE.CanvasTexture;
  soilMoist: THREE.CanvasTexture;
  soilBump: THREE.CanvasTexture;
  cobble: THREE.CanvasTexture;
  cobbleBump: THREE.CanvasTexture;
  woodPlank: THREE.CanvasTexture;
  woodBump: THREE.CanvasTexture;
  terraceStone: THREE.CanvasTexture;
  stoneBump: THREE.CanvasTexture;
  stuccoWall: THREE.CanvasTexture;
  stuccoBump: THREE.CanvasTexture;
  roofTiles: THREE.CanvasTexture;
  roofTileBump: THREE.CanvasTexture;
  roadGravel: THREE.CanvasTexture;
  waterRipple: THREE.CanvasTexture;
  waterNormal: THREE.CanvasTexture;
  barkWood: THREE.CanvasTexture;
  foliageCanopy: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dispose: () => void;
}

const makeRng = (seed: number) => {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
};

const createCanvasTex = (
  size: number,
  draw: (ctx: CanvasRenderingContext2D, size: number) => void,
  repeat = 1,
  maxAniso = 4,
  isLinearData = false
): THREE.CanvasTexture => {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    draw(ctx, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isLinearData ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
};

/**
 * Generates a tileable tangent-space normal map from a multi-octave height field.
 * Must stay in THREE.NoColorSpace so normals decode accurately.
 */
const createWaterNormalTex = (size = 128, maxAniso = 4): THREE.CanvasTexture => {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const img = ctx.createImageData(size, size);
    const data = img.data;
    const heightAt = (u: number, v: number) => {
      const a = Math.PI * 2;
      return (
        Math.sin(u * a * 3 + v * a * 2) * 0.35 +
        Math.cos(u * a * 5 - v * a * 4) * 0.25 +
        Math.sin(u * a * 7 + v * a * 6) * 0.15 +
        Math.cos(u * a * 2 + v * a * 7) * 0.15
      );
    };
    const eps = 1 / size;
    const strength = 2.1;
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        const u = x / size;
        const v = y / size;
        const dx = (heightAt(u + eps, v) - heightAt(u - eps, v)) * strength;
        const dy = (heightAt(u, v + eps) - heightAt(u, v - eps)) * strength;
        const nx = -dx;
        const ny = -dy;
        const nz = 1.0;
        const invLen = 1 / Math.hypot(nx, ny, nz);
        const idx = (y * size + x) * 4;
        data[idx] = Math.round(((nx * invLen) * 0.5 + 0.5) * 255);
        data[idx + 1] = Math.round(((ny * invLen) * 0.5 + 0.5) * 255);
        data[idx + 2] = Math.round(((nz * invLen) * 0.5 + 0.5) * 255);
        data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
};

export const createFarm3DTextureBundle = (maxAniso = 4): Farm3DTextureBundle => {
  const grassSunlit = createCanvasTex(
    256,
    (ctx, size) => {
      const rng = makeRng(101);
      const grad = ctx.createLinearGradient(0, 0, size, size);
      grad.addColorStop(0, '#78be35');
      grad.addColorStop(0.5, '#69ae2c');
      grad.addColorStop(1, '#589821');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);

      for (let i = 0; i < 460; i += 1) {
        const x = rng() * size;
        const y = rng() * size;
        const r = 4 + rng() * 14;
        ctx.fillStyle = rng() > 0.5 ? 'rgba(163, 230, 53, 0.14)' : 'rgba(54, 83, 20, 0.12)';
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      for (let i = 0; i < 620; i += 1) {
        const x = rng() * size;
        const y = rng() * size;
        ctx.strokeStyle = rng() > 0.45 ? 'rgba(190, 242, 100, 0.48)' : 'rgba(46, 94, 15, 0.4)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + (rng() - 0.5) * 4, y - 5 - rng() * 5);
        ctx.stroke();
      }
      // Subtle clover blossoms
      for (let i = 0; i < 16; i += 1) {
        const x = rng() * size;
        const y = rng() * size;
        ctx.fillStyle = rng() > 0.4 ? 'rgba(254, 249, 195, 0.65)' : 'rgba(255, 255, 255, 0.6)';
        ctx.beginPath();
        ctx.arc(x, y, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    1,
    maxAniso
  );

  const grassLocked = createCanvasTex(
    256,
    (ctx, size) => {
      const rng = makeRng(202);
      const grad = ctx.createLinearGradient(0, 0, size, size);
      grad.addColorStop(0, '#5a8e29');
      grad.addColorStop(1, '#436e1c');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);

      for (let i = 0; i < 380; i += 1) {
        const x = rng() * size;
        const y = rng() * size;
        ctx.fillStyle = rng() > 0.5 ? 'rgba(132, 204, 22, 0.12)' : 'rgba(26, 46, 5, 0.16)';
        ctx.beginPath();
        ctx.arc(x, y, 4 + rng() * 10, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    1,
    maxAniso
  );

  const meadowGround = createCanvasTex(
    512,
    (ctx, size) => {
      const rng = makeRng(303);
      ctx.fillStyle = '#5ea126';
      ctx.fillRect(0, 0, size, size);

      for (let i = 0; i < 750; i += 1) {
        const x = rng() * size;
        const y = rng() * size;
        const r = 10 + rng() * 34;
        ctx.fillStyle =
          rng() > 0.55
            ? 'rgba(163, 230, 53, 0.12)'
            : rng() > 0.25
              ? 'rgba(77, 124, 15, 0.14)'
              : 'rgba(101, 163, 13, 0.16)';
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      for (let i = 0; i < 1100; i += 1) {
        const x = rng() * size;
        const y = rng() * size;
        ctx.fillStyle = rng() > 0.5 ? 'rgba(217, 249, 157, 0.22)' : 'rgba(54, 83, 20, 0.22)';
        ctx.fillRect(x, y, 2, 6);
      }
      // Wildflower speckles
      for (let i = 0; i < 45; i += 1) {
        ctx.fillStyle = i % 3 === 0 ? 'rgba(253, 224, 71, 0.45)' : 'rgba(255, 255, 255, 0.45)';
        ctx.beginPath();
        ctx.arc(rng() * size, rng() * size, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    14,
    maxAniso
  );

  const soilDry = createCanvasTex(
    256,
    (ctx, size) => {
      const rng = makeRng(404);
      ctx.fillStyle = '#9b5c2b';
      ctx.fillRect(0, 0, size, size);

      for (let row = 0; row < 6; row += 1) {
        const y = ((row + 0.5) * size) / 6;
        const ridge = ctx.createLinearGradient(0, y - 18, 0, y + 18);
        ridge.addColorStop(0, '#6a3813');
        ridge.addColorStop(0.45, '#be7940');
        ridge.addColorStop(0.75, '#9b5c2b');
        ridge.addColorStop(1, '#582c0d');
        ctx.fillStyle = ridge;
        ctx.fillRect(0, y - 18, size, 36);
      }
      for (let i = 0; i < 650; i += 1) {
        const x = rng() * size;
        const y = rng() * size;
        ctx.fillStyle = rng() > 0.5 ? 'rgba(253, 230, 138, 0.14)' : 'rgba(42, 18, 5, 0.24)';
        ctx.beginPath();
        ctx.arc(x, y, 1 + rng() * 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    1,
    maxAniso
  );

  const soilMoist = createCanvasTex(
    256,
    (ctx, size) => {
      const rng = makeRng(505);
      ctx.fillStyle = '#5f3213';
      ctx.fillRect(0, 0, size, size);

      for (let row = 0; row < 6; row += 1) {
        const y = ((row + 0.5) * size) / 6;
        const ridge = ctx.createLinearGradient(0, y - 18, 0, y + 18);
        ridge.addColorStop(0, '#361907');
        ridge.addColorStop(0.45, '#78421b');
        ridge.addColorStop(0.75, '#592e10');
        ridge.addColorStop(1, '#2b1204');
        ctx.fillStyle = ridge;
        ctx.fillRect(0, y - 18, size, 36);
      }
      for (let i = 0; i < 520; i += 1) {
        const x = rng() * size;
        const y = rng() * size;
        ctx.fillStyle = rng() > 0.65 ? 'rgba(186, 230, 253, 0.08)' : 'rgba(26, 10, 2, 0.26)';
        ctx.beginPath();
        ctx.arc(x, y, 1 + rng() * 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    1,
    maxAniso
  );

  const soilBump = createCanvasTex(
    256,
    (ctx, size) => {
      const rng = makeRng(555);
      ctx.fillStyle = '#707070';
      ctx.fillRect(0, 0, size, size);
      for (let row = 0; row < 6; row += 1) {
        const y = ((row + 0.5) * size) / 6;
        const ridge = ctx.createLinearGradient(0, y - 18, 0, y + 18);
        ridge.addColorStop(0, '#282828');
        ridge.addColorStop(0.5, '#efefef');
        ridge.addColorStop(1, '#282828');
        ctx.fillStyle = ridge;
        ctx.fillRect(0, y - 18, size, 36);
      }
      for (let i = 0; i < 650; i += 1) {
        const v = Math.floor(80 + rng() * 140);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.beginPath();
        ctx.arc(rng() * size, rng() * size, 1 + rng() * 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    1,
    maxAniso,
    true
  );

  const cobbleStones = [
    [44, 46, 32, 24, 0.12],
    [124, 42, 38, 25, -0.08],
    [208, 52, 30, 26, 0.16],
    [48, 128, 36, 28, -0.15],
    [136, 124, 34, 24, 0.09],
    [210, 134, 30, 26, -0.11],
    [52, 208, 34, 26, 0.14],
    [132, 212, 36, 24, -0.07],
    [210, 208, 32, 26, 0.1],
  ] as const;

  const cobble = createCanvasTex(
    256,
    (ctx, size) => {
      const rng = makeRng(606);
      ctx.fillStyle = '#5e7f3d';
      ctx.fillRect(0, 0, size, size);

      cobbleStones.forEach(([sx, sy, rx, ry, rot], idx) => {
        const shade = 192 + Math.floor(rng() * 35) - (idx % 2) * 18;
        ctx.fillStyle = `rgb(${shade}, ${shade - 8}, ${shade - 16})`;
        ctx.strokeStyle = '#526071';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(sx, sy, rx, ry, rot, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = 'rgba(255,255,255,0.26)';
        ctx.beginPath();
        ctx.ellipse(sx - rx * 0.22, sy - ry * 0.24, rx * 0.48, ry * 0.36, 0, 0, Math.PI * 2);
        ctx.fill();
      });
    },
    1,
    maxAniso
  );

  const cobbleBump = createCanvasTex(
    256,
    (ctx, size) => {
      ctx.fillStyle = '#242424';
      ctx.fillRect(0, 0, size, size);
      cobbleStones.forEach(([sx, sy, rx, ry, rot]) => {
        const g = ctx.createRadialGradient(sx - 5, sy - 5, 3, sx, sy, Math.max(rx, ry));
        g.addColorStop(0, '#f2f2f2');
        g.addColorStop(0.78, '#b8b8b8');
        g.addColorStop(1, '#323232');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(sx, sy, rx, ry, rot, 0, Math.PI * 2);
        ctx.fill();
      });
    },
    1,
    maxAniso,
    true
  );

  const woodPlank = createCanvasTex(
    256,
    (ctx, size) => {
      const rng = makeRng(707);
      ctx.fillStyle = '#9a5b25';
      ctx.fillRect(0, 0, size, size);

      for (let i = 0; i < 4; i += 1) {
        const y = i * (size / 4);
        ctx.fillStyle = i % 2 === 0 ? '#ab662a' : '#8e511e';
        ctx.fillRect(0, y, size, size / 4 - 2);
        ctx.fillStyle = '#4e2709';
        ctx.fillRect(0, y + size / 4 - 3, size, 3);
      }
      for (let i = 0; i < 220; i += 1) {
        const y = rng() * size;
        ctx.strokeStyle = rng() > 0.5 ? 'rgba(254, 243, 199, 0.16)' : 'rgba(69, 26, 3, 0.22)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(size, y + (rng() - 0.5) * 4);
        ctx.stroke();
      }
      // Subtle wood knots & nail heads
      for (let i = 0; i < 4; i += 1) {
        const y = i * (size / 4) + size / 8;
        ctx.fillStyle = '#3e1f07';
        ctx.beginPath();
        ctx.arc(14, y - 10, 2.2, 0, Math.PI * 2);
        ctx.arc(14, y + 10, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    2,
    maxAniso
  );

  const woodBump = createCanvasTex(
    256,
    (ctx, size) => {
      const rng = makeRng(717);
      ctx.fillStyle = '#9e9e9e';
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 4; i += 1) {
        const y = i * (size / 4);
        ctx.fillStyle = '#202020';
        ctx.fillRect(0, y + size / 4 - 3, size, 3);
      }
      for (let i = 0; i < 200; i += 1) {
        const y = rng() * size;
        ctx.strokeStyle = rng() > 0.5 ? 'rgba(230,230,230,0.35)' : 'rgba(60,60,60,0.35)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(size, y + (rng() - 0.5) * 4);
        ctx.stroke();
      }
    },
    2,
    maxAniso,
    true
  );

  const terraceStone = createCanvasTex(
    256,
    (ctx, size) => {
      const rng = makeRng(808);
      ctx.fillStyle = '#6f4e32';
      ctx.fillRect(0, 0, size, size);

      const rows = 4;
      const cols = 4;
      const cellW = size / cols;
      const cellH = size / rows;
      for (let r = 0; r < rows; r += 1) {
        const offset = (r % 2) * (cellW * 0.5);
        for (let c = -1; c <= cols; c += 1) {
          const x = c * cellW + offset;
          const y = r * cellH;
          const tone = 92 + Math.floor(rng() * 34);
          ctx.fillStyle = `rgb(${tone + 26}, ${tone + 6}, ${tone - 14})`;
          ctx.fillRect(x + 2, y + 2, cellW - 4, cellH - 4);
          ctx.fillStyle = 'rgba(255,255,255,0.12)';
          ctx.fillRect(x + 3, y + 3, cellW - 6, 4);
        }
      }
    },
    3,
    maxAniso
  );

  const stoneBump = createCanvasTex(
    256,
    (ctx, size) => {
      const rng = makeRng(818);
      ctx.fillStyle = '#252525';
      ctx.fillRect(0, 0, size, size);
      const rows = 4;
      const cols = 4;
      const cellW = size / cols;
      const cellH = size / rows;
      for (let r = 0; r < rows; r += 1) {
        const offset = (r % 2) * (cellW * 0.5);
        for (let c = -1; c <= cols; c += 1) {
          const x = c * cellW + offset;
          const y = r * cellH;
          const v = 175 + Math.floor(rng() * 45);
          ctx.fillStyle = `rgb(${v},${v},${v})`;
          ctx.fillRect(x + 3, y + 3, cellW - 6, cellH - 6);
        }
      }
    },
    3,
    maxAniso,
    true
  );

  const stuccoWall = createCanvasTex(
    256,
    (ctx, size) => {
      const rng = makeRng(840);
      ctx.fillStyle = '#fef6e0';
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 900; i += 1) {
        const x = rng() * size;
        const y = rng() * size;
        ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.22)' : 'rgba(217, 179, 130, 0.14)';
        ctx.beginPath();
        ctx.arc(x, y, 2 + rng() * 6, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    2,
    maxAniso
  );

  const stuccoBump = createCanvasTex(
    256,
    (ctx, size) => {
      const rng = makeRng(841);
      ctx.fillStyle = '#808080';
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 1200; i += 1) {
        const v = Math.floor(105 + rng() * 55);
        ctx.fillStyle = `rgba(${v},${v},${v},0.45)`;
        ctx.beginPath();
        ctx.arc(rng() * size, rng() * size, 1.5 + rng() * 4, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    2,
    maxAniso,
    true
  );

  const roofTiles = createCanvasTex(
    256,
    (ctx, size) => {
      const rng = makeRng(880);
      ctx.fillStyle = '#a83c17';
      ctx.fillRect(0, 0, size, size);
      const rows = 8;
      const cols = 8;
      const cw = size / cols;
      const ch = size / rows;
      for (let r = 0; r < rows; r += 1) {
        const shift = (r % 2) * (cw * 0.5);
        for (let c = -1; c <= cols; c += 1) {
          const x = c * cw + shift;
          const y = r * ch;
          const shade = 148 + Math.floor(rng() * 34);
          ctx.fillStyle = `rgb(${shade + 25}, ${Math.floor(shade * 0.44)}, ${Math.floor(shade * 0.22)})`;
          ctx.beginPath();
          ctx.roundRect(x + 1, y + 1, cw - 2, ch - 2, [0, 0, 8, 8]);
          ctx.fill();
          ctx.fillStyle = 'rgba(0,0,0,0.22)';
          ctx.fillRect(x, y + ch - 3, cw, 3);
        }
      }
    },
    2,
    maxAniso
  );

  const roofTileBump = createCanvasTex(
    256,
    (ctx, size) => {
      ctx.fillStyle = '#404040';
      ctx.fillRect(0, 0, size, size);
      const rows = 8;
      const cols = 8;
      const cw = size / cols;
      const ch = size / rows;
      for (let r = 0; r < rows; r += 1) {
        const shift = (r % 2) * (cw * 0.5);
        for (let c = -1; c <= cols; c += 1) {
          const x = c * cw + shift;
          const y = r * ch;
          const g = ctx.createLinearGradient(0, y, 0, y + ch);
          g.addColorStop(0, '#9a9a9a');
          g.addColorStop(0.8, '#efefef');
          g.addColorStop(1, '#2a2a2a');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.roundRect(x + 1, y + 1, cw - 2, ch - 2, [0, 0, 8, 8]);
          ctx.fill();
        }
      }
    },
    2,
    maxAniso,
    true
  );

  const roadGravel = createCanvasTex(
    256,
    (ctx, size) => {
      const rng = makeRng(909);
      ctx.fillStyle = '#d4a66a';
      ctx.fillRect(0, 0, size, size);

      for (let i = 0; i < 750; i += 1) {
        const x = rng() * size;
        const y = rng() * size;
        const r = 1 + rng() * 3.2;
        ctx.fillStyle =
          rng() > 0.5
            ? 'rgba(254, 243, 199, 0.35)'
            : rng() > 0.2
              ? 'rgba(146, 64, 14, 0.24)'
              : 'rgba(120, 113, 108, 0.3)';
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(120, 53, 15, 0.16)';
      ctx.fillRect(0, size * 0.26, size, 18);
      ctx.fillRect(0, size * 0.68, size, 18);
    },
    6,
    maxAniso
  );

  const waterRipple = createCanvasTex(
    256,
    (ctx, size) => {
      const rng = makeRng(1010);
      const grad = ctx.createRadialGradient(size * 0.42, size * 0.38, 12, size * 0.5, size * 0.5, size * 0.72);
      grad.addColorStop(0, '#38bdf8');
      grad.addColorStop(0.6, '#0ea5e9');
      grad.addColorStop(1, '#0284c7');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);

      for (let i = 0; i < 24; i += 1) {
        const x = rng() * size;
        const y = rng() * size;
        const rx = 14 + rng() * 26;
        const ry = 5 + rng() * 10;
        ctx.strokeStyle = 'rgba(224, 242, 254, 0.32)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    },
    1,
    maxAniso
  );

  const waterNormal = createWaterNormalTex(128, maxAniso);

  const barkWood = createCanvasTex(
    128,
    (ctx, size) => {
      const rng = makeRng(1111);
      ctx.fillStyle = '#6f4222';
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 140; i += 1) {
        const x = rng() * size;
        ctx.strokeStyle = rng() > 0.5 ? 'rgba(54, 28, 12, 0.48)' : 'rgba(154, 102, 58, 0.28)';
        ctx.lineWidth = 1.5 + rng() * 2;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + (rng() - 0.5) * 6, size);
        ctx.stroke();
      }
    },
    1,
    maxAniso
  );

  const foliageCanopy = createCanvasTex(
    128,
    (ctx, size) => {
      const rng = makeRng(1212);
      ctx.fillStyle = '#2d8225';
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 220; i += 1) {
        const x = rng() * size;
        const y = rng() * size;
        const r = 3 + rng() * 7;
        ctx.fillStyle = rng() > 0.45 ? 'rgba(132, 204, 22, 0.28)' : 'rgba(20, 83, 45, 0.32)';
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    2,
    maxAniso
  );

  const contactShadow = createCanvasTex(
    128,
    (ctx, size) => {
      const c = size / 2;
      const g = ctx.createRadialGradient(c, c, 2, c, c, c);
      g.addColorStop(0, 'rgba(15, 23, 42, 0.55)');
      g.addColorStop(0.55, 'rgba(15, 23, 42, 0.22)');
      g.addColorStop(1, 'rgba(15, 23, 42, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);
    },
    1,
    1
  );
  contactShadow.wrapS = THREE.ClampToEdgeWrapping;
  contactShadow.wrapT = THREE.ClampToEdgeWrapping;

  const all = [
    grassSunlit,
    grassLocked,
    meadowGround,
    soilDry,
    soilMoist,
    soilBump,
    cobble,
    cobbleBump,
    woodPlank,
    woodBump,
    terraceStone,
    stoneBump,
    stuccoWall,
    stuccoBump,
    roofTiles,
    roofTileBump,
    roadGravel,
    waterRipple,
    waterNormal,
    barkWood,
    foliageCanopy,
    contactShadow,
  ];

  return {
    grassSunlit,
    grassLocked,
    meadowGround,
    soilDry,
    soilMoist,
    soilBump,
    cobble,
    cobbleBump,
    woodPlank,
    woodBump,
    terraceStone,
    stoneBump,
    stuccoWall,
    stuccoBump,
    roofTiles,
    roofTileBump,
    roadGravel,
    waterRipple,
    waterNormal,
    barkWood,
    foliageCanopy,
    contactShadow,
    dispose: () => {
      all.forEach((t) => t.dispose());
    },
  };
};
