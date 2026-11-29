import * as THREE from 'three';

export interface Farm3DTextureBundle {
  grassSunlit: THREE.CanvasTexture;
  grassLocked: THREE.CanvasTexture;
  meadowGround: THREE.CanvasTexture;
  soilDry: THREE.CanvasTexture;
  soilMoist: THREE.CanvasTexture;
  cobble: THREE.CanvasTexture;
  woodPlank: THREE.CanvasTexture;
  terraceStone: THREE.CanvasTexture;
  roadGravel: THREE.CanvasTexture;
  waterRipple: THREE.CanvasTexture;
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
  maxAniso = 4
): THREE.CanvasTexture => {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    draw(ctx, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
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
      grad.addColorStop(1, '#5a9b22');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);

      for (let i = 0; i < 420; i += 1) {
        const x = rng() * size;
        const y = rng() * size;
        const r = 4 + rng() * 14;
        ctx.fillStyle = rng() > 0.5 ? 'rgba(163, 230, 53, 0.14)' : 'rgba(54, 83, 20, 0.12)';
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      for (let i = 0; i < 520; i += 1) {
        const x = rng() * size;
        const y = rng() * size;
        ctx.strokeStyle = rng() > 0.45 ? 'rgba(190, 242, 100, 0.45)' : 'rgba(46, 94, 15, 0.38)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + (rng() - 0.5) * 4, y - 5 - rng() * 5);
        ctx.stroke();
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
      ctx.fillStyle = '#62a428';
      ctx.fillRect(0, 0, size, size);

      for (let i = 0; i < 700; i += 1) {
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
      for (let i = 0; i < 900; i += 1) {
        const x = rng() * size;
        const y = rng() * size;
        ctx.fillStyle = rng() > 0.5 ? 'rgba(217, 249, 157, 0.22)' : 'rgba(54, 83, 20, 0.2)';
        ctx.fillRect(x, y, 2, 6);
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

      // Furrow ridges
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
      // Organic loam crumbs
      for (let i = 0; i < 550; i += 1) {
        const x = rng() * size;
        const y = rng() * size;
        ctx.fillStyle = rng() > 0.5 ? 'rgba(253, 230, 138, 0.14)' : 'rgba(42, 18, 5, 0.22)';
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
      for (let i = 0; i < 480; i += 1) {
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

  const cobble = createCanvasTex(
    256,
    (ctx, size) => {
      const rng = makeRng(606);
      ctx.fillStyle = '#658b43';
      ctx.fillRect(0, 0, size, size);

      const stones = [
        [44, 46, 32, 24],
        [124, 42, 38, 25],
        [208, 52, 30, 26],
        [48, 128, 36, 28],
        [136, 124, 34, 24],
        [210, 134, 30, 26],
        [52, 208, 34, 26],
        [132, 212, 36, 24],
        [210, 208, 32, 26],
      ];
      stones.forEach(([sx, sy, rx, ry], idx) => {
        const shade = 195 + Math.floor(rng() * 35) - (idx % 2) * 18;
        ctx.fillStyle = `rgb(${shade}, ${shade - 8}, ${shade - 16})`;
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(sx, sy, rx, ry, (rng() - 0.5) * 0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.beginPath();
        ctx.ellipse(sx - rx * 0.22, sy - ry * 0.24, rx * 0.48, ry * 0.36, 0, 0, Math.PI * 2);
        ctx.fill();
      });
    },
    1,
    maxAniso
  );

  const woodPlank = createCanvasTex(
    256,
    (ctx, size) => {
      const rng = makeRng(707);
      ctx.fillStyle = '#9a5b25';
      ctx.fillRect(0, 0, size, size);

      for (let i = 0; i < 4; i += 1) {
        const y = i * (size / 4);
        ctx.fillStyle = i % 2 === 0 ? '#a86429' : '#8e511e';
        ctx.fillRect(0, y, size, size / 4 - 2);
        ctx.fillStyle = '#5c300d';
        ctx.fillRect(0, y + size / 4 - 2, size, 2);
      }
      for (let i = 0; i < 180; i += 1) {
        const y = rng() * size;
        ctx.strokeStyle = rng() > 0.5 ? 'rgba(254, 243, 199, 0.14)' : 'rgba(69, 26, 3, 0.2)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(size, y + (rng() - 0.5) * 4);
        ctx.stroke();
      }
    },
    2,
    maxAniso
  );

  const terraceStone = createCanvasTex(
    256,
    (ctx, size) => {
      const rng = makeRng(808);
      ctx.fillStyle = '#755336';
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
          ctx.fillStyle = 'rgba(255,255,255,0.1)';
          ctx.fillRect(x + 3, y + 3, cellW - 6, 4);
        }
      }
    },
    3,
    maxAniso
  );

  const roadGravel = createCanvasTex(
    256,
    (ctx, size) => {
      const rng = makeRng(909);
      ctx.fillStyle = '#d4a66a';
      ctx.fillRect(0, 0, size, size);

      for (let i = 0; i < 650; i += 1) {
        const x = rng() * size;
        const y = rng() * size;
        const r = 1 + rng() * 3.2;
        ctx.fillStyle =
          rng() > 0.5
            ? 'rgba(254, 243, 199, 0.35)'
            : rng() > 0.2
              ? 'rgba(146, 64, 14, 0.22)'
              : 'rgba(120, 113, 108, 0.28)';
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      // Faint wagon wheel tracks
      ctx.fillStyle = 'rgba(120, 53, 15, 0.14)';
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

  const all = [
    grassSunlit,
    grassLocked,
    meadowGround,
    soilDry,
    soilMoist,
    cobble,
    woodPlank,
    terraceStone,
    roadGravel,
    waterRipple,
  ];

  return {
    grassSunlit,
    grassLocked,
    meadowGround,
    soilDry,
    soilMoist,
    cobble,
    woodPlank,
    terraceStone,
    roadGravel,
    waterRipple,
    dispose: () => {
      all.forEach((t) => t.dispose());
    },
  };
};
