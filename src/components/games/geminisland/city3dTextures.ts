import * as THREE from 'three';

export interface City3DTextureBundle {
  meadowGrass: THREE.CanvasTexture;
  meadowBump: THREE.CanvasTexture;
  cobblePlaza: THREE.CanvasTexture;
  cobbleBump: THREE.CanvasTexture;
  terracottaRoof: THREE.CanvasTexture;
  terracottaBump: THREE.CanvasTexture;
  brickWall: THREE.CanvasTexture;
  brickBump: THREE.CanvasTexture;
  stuccoAlbedo: THREE.CanvasTexture;
  stuccoBump: THREE.CanvasTexture;
  woodPlank: THREE.CanvasTexture;
  woodBump: THREE.CanvasTexture;
  asphaltRoad: THREE.CanvasTexture;
  foliageLeaf: THREE.CanvasTexture;
  foliageBump: THREE.CanvasTexture;
  windowFacade: THREE.CanvasTexture;
  windowEmissive: THREE.CanvasTexture;
  waterNormal: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dispose: () => void;
}

const makeSeedRng = (seed: number) => {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
};

const createProceduralTex = (
  size: number,
  draw: (ctx: CanvasRenderingContext2D, size: number) => void,
  repeatX = 1,
  repeatY = 1,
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
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
};

const createWaterNormalMap = (size = 256, maxAniso = 4): THREE.CanvasTexture => {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const img = ctx.createImageData(size, size);
    const data = img.data;
    const h = (u: number, v: number) => {
      const a = Math.PI * 2;
      return (
        Math.sin(u * a * 3 + v * a * 2) * 0.34 +
        Math.cos(u * a * 5 - v * a * 4) * 0.24 +
        Math.sin(u * a * 8 + v * a * 7) * 0.14 +
        Math.cos(u * a * 11 - v * a * 9) * 0.08
      );
    };
    const eps = 1 / size;
    const strength = 2.4;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const v = y / size;
        const nx = -(h(u + eps, v) - h(u - eps, v)) * strength;
        const ny = -(h(u, v + eps) - h(u, v - eps)) * strength;
        const nz = 1.0;
        const inv = 1 / Math.hypot(nx, ny, nz);
        const idx = (y * size + x) * 4;
        data[idx] = Math.round(((nx * inv) * 0.5 + 0.5) * 255);
        data[idx + 1] = Math.round(((ny * inv) * 0.5 + 0.5) * 255);
        data[idx + 2] = Math.round(((nz * inv) * 0.5 + 0.5) * 255);
        data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
};

export function createCity3DTextureBundle(maxAniso = 4): City3DTextureBundle {
  // 1. Lush Meadow Grass (designed to multiply cleanly with terrain vertexColors)
  const meadowGrass = createProceduralTex(
    256,
    (ctx, size) => {
      const rng = makeSeedRng(1101);
      ctx.fillStyle = '#e7f0de';
      ctx.fillRect(0, 0, size, size);

      // Soft botanical patch mottling
      for (let i = 0; i < 60; i++) {
        const x = rng() * size;
        const y = rng() * size;
        const rad = 14 + rng() * 28;
        const g = ctx.createRadialGradient(x, y, 2, x, y, rad);
        const bright = rng() > 0.45;
        g.addColorStop(0, bright ? 'rgba(255,255,255,0.22)' : 'rgba(130,155,112,0.18)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, rad, 0, Math.PI * 2);
        ctx.fill();
      }

      // Fine grass blades & clover specks
      for (let i = 0; i < 1600; i++) {
        const x = rng() * size;
        const y = rng() * size;
        const len = 3 + rng() * 5;
        const lean = (rng() - 0.5) * 3;
        ctx.strokeStyle =
          rng() > 0.52 ? 'rgba(255,255,255,0.26)' : 'rgba(105,130,85,0.24)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + lean, y - len);
        ctx.stroke();
      }
    },
    22,
    22,
    maxAniso
  );

  const meadowBump = createProceduralTex(
    256,
    (ctx, size) => {
      const rng = makeSeedRng(1102);
      ctx.fillStyle = '#808080';
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 1400; i++) {
        const x = rng() * size;
        const y = rng() * size;
        const v = Math.floor(95 + rng() * 75);
        ctx.strokeStyle = `rgb(${v},${v},${v})`;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + (rng() - 0.5) * 2.5, y - (3 + rng() * 4));
        ctx.stroke();
      }
    },
    22,
    22,
    maxAniso,
    true
  );

  // 2. Warm Sandstone Cobblestone Plaza & Boulevard Pavers
  const cobblePlaza = createProceduralTex(
    256,
    (ctx, size) => {
      const rng = makeSeedRng(2201);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(0, 0, size, size);
      const rows = 8;
      const rowH = size / rows;
      for (let r = 0; r < rows; r++) {
        const cols = 6;
        const colW = size / cols;
        const offset = (r % 2) * (colW * 0.5);
        for (let c = -1; c <= cols; c++) {
          const x = c * colW + offset + 2;
          const y = r * rowH + 2;
          const w = colW - 4;
          const h = rowH - 4;
          const shade = 205 + Math.floor(rng() * 34);
          const warm = Math.floor(rng() * 14);
          ctx.fillStyle = `rgb(${shade},${shade - 3},${shade - 10 - warm})`;
          ctx.beginPath();
          ctx.roundRect(x, y, w, h, 4);
          ctx.fill();

          // Top chamfer highlight
          ctx.fillStyle = 'rgba(255,255,255,0.22)';
          ctx.fillRect(x + 3, y + 2, w - 6, 3);
        }
      }
    },
    6,
    6,
    maxAniso
  );

  const cobbleBump = createProceduralTex(
    256,
    (ctx, size) => {
      const rng = makeSeedRng(2202);
      ctx.fillStyle = '#383838';
      ctx.fillRect(0, 0, size, size);
      const rows = 8;
      const rowH = size / rows;
      for (let r = 0; r < rows; r++) {
        const cols = 6;
        const colW = size / cols;
        const offset = (r % 2) * (colW * 0.5);
        for (let c = -1; c <= cols; c++) {
          const x = c * colW + offset + 2;
          const y = r * rowH + 2;
          const v = 165 + Math.floor(rng() * 50);
          ctx.fillStyle = `rgb(${v},${v},${v})`;
          ctx.beginPath();
          ctx.roundRect(x, y, colW - 4, rowH - 4, 4);
          ctx.fill();
        }
      }
    },
    6,
    6,
    maxAniso,
    true
  );

  // 3. Sculpted Terracotta Clay Roof Tiles
  const terracottaRoof = createProceduralTex(
    256,
    (ctx, size) => {
      const rng = makeSeedRng(3301);
      ctx.fillStyle = '#c2410c';
      ctx.fillRect(0, 0, size, size);
      const cols = 10;
      const rows = 8;
      const cw = size / cols;
      const rh = size / rows;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = c * cw;
          const y = r * rh;
          const g = ctx.createLinearGradient(x, y, x + cw, y);
          const v = (rng() - 0.5) * 18;
          g.addColorStop(0, `rgb(${Math.round(154 + v)},${Math.round(52 + v * 0.4)},18)`);
          g.addColorStop(0.45, `rgb(${Math.round(234 + v)},${Math.round(98 + v * 0.4)},28)`);
          g.addColorStop(1, `rgb(${Math.round(146 + v)},${Math.round(48 + v * 0.4)},16)`);
          ctx.fillStyle = g;
          ctx.fillRect(x, y, cw, rh - 2);
          ctx.fillStyle = 'rgba(40,12,4,0.34)';
          ctx.fillRect(x, y + rh - 3, cw, 3);
        }
      }
    },
    3,
    3,
    maxAniso
  );

  const terracottaBump = createProceduralTex(
    256,
    (ctx, size) => {
      ctx.fillStyle = '#707070';
      ctx.fillRect(0, 0, size, size);
      const cols = 10;
      const rows = 8;
      const cw = size / cols;
      const rh = size / rows;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = c * cw;
          const y = r * rh;
          const g = ctx.createLinearGradient(x, y, x + cw, y);
          g.addColorStop(0, '#555555');
          g.addColorStop(0.5, '#e8e8e8');
          g.addColorStop(1, '#555555');
          ctx.fillStyle = g;
          ctx.fillRect(x, y, cw, rh - 2);
          ctx.fillStyle = '#242424';
          ctx.fillRect(x, y + rh - 3, cw, 3);
        }
      }
    },
    3,
    3,
    maxAniso,
    true
  );

  // 4. Architectural Brick Wall Masonry
  const brickWall = createProceduralTex(
    256,
    (ctx, size) => {
      const rng = makeSeedRng(4401);
      ctx.fillStyle = '#d6d3d1';
      ctx.fillRect(0, 0, size, size);
      const rows = 10;
      const cols = 5;
      const rh = size / rows;
      const cw = size / cols;
      for (let r = 0; r < rows; r++) {
        const off = (r % 2) * (cw * 0.5);
        for (let c = -1; c <= cols; c++) {
          const x = c * cw + off + 1.5;
          const y = r * rh + 1.5;
          const base = 188 + Math.floor(rng() * 44);
          ctx.fillStyle = `rgb(${base},${Math.round(base * 0.48)},${Math.round(base * 0.42)})`;
          ctx.fillRect(x, y, cw - 3, rh - 3);
          ctx.fillStyle = 'rgba(255,255,255,0.14)';
          ctx.fillRect(x, y, cw - 3, 2);
        }
      }
    },
    2,
    2,
    maxAniso
  );

  const brickBump = createProceduralTex(
    256,
    (ctx, size) => {
      ctx.fillStyle = '#363636';
      ctx.fillRect(0, 0, size, size);
      const rows = 10;
      const cols = 5;
      const rh = size / rows;
      const cw = size / cols;
      for (let r = 0; r < rows; r++) {
        const off = (r % 2) * (cw * 0.5);
        for (let c = -1; c <= cols; c++) {
          ctx.fillStyle = '#dadada';
          ctx.fillRect(c * cw + off + 1.5, r * rh + 1.5, cw - 3, rh - 3);
        }
      }
    },
    2,
    2,
    maxAniso,
    true
  );

  // 5. Fine Travertine / Stucco Plaster
  const stuccoAlbedo = createProceduralTex(
    256,
    (ctx, size) => {
      const rng = makeSeedRng(5501);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 950; i++) {
        ctx.fillStyle =
          rng() > 0.5 ? 'rgba(255,255,255,0.34)' : 'rgba(148,163,184,0.12)';
        ctx.beginPath();
        ctx.arc(rng() * size, rng() * size, 1 + rng() * 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    2,
    2,
    maxAniso
  );

  const stuccoBump = createProceduralTex(
    256,
    (ctx, size) => {
      const rng = makeSeedRng(5502);
      ctx.fillStyle = '#808080';
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 1100; i++) {
        const v = Math.floor(105 + rng() * 55);
        ctx.fillStyle = `rgba(${v},${v},${v},0.48)`;
        ctx.beginPath();
        ctx.arc(rng() * size, rng() * size, 1 + rng() * 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    2,
    2,
    maxAniso,
    true
  );

  // 6. Warm Timber Planks
  const woodPlank = createProceduralTex(
    256,
    (ctx, size) => {
      const rng = makeSeedRng(6601);
      ctx.fillStyle = '#8d5228';
      ctx.fillRect(0, 0, size, size);
      const plankH = 24;
      for (let y = 0; y < size; y += plankH) {
        const shade = Math.floor((rng() - 0.5) * 18);
        ctx.fillStyle = `rgb(${164 + shade},${98 + Math.round(shade * 0.6)},${52 + Math.round(shade * 0.4)})`;
        ctx.fillRect(0, y, size, plankH - 2);
        ctx.fillStyle = '#4a230c';
        ctx.fillRect(0, y + plankH - 2, size, 2);
      }
      for (let i = 0; i < 240; i++) {
        ctx.strokeStyle =
          rng() > 0.5 ? 'rgba(255,235,205,0.14)' : 'rgba(42,18,6,0.18)';
        ctx.beginPath();
        const yy = rng() * size;
        ctx.moveTo(0, yy);
        ctx.lineTo(size, yy + (rng() - 0.5) * 4);
        ctx.stroke();
      }
    },
    1,
    4,
    maxAniso
  );

  const woodBump = createProceduralTex(
    256,
    (ctx, size) => {
      const rng = makeSeedRng(6602);
      ctx.fillStyle = '#909090';
      ctx.fillRect(0, 0, size, size);
      const plankH = 24;
      for (let y = 0; y < size; y += plankH) {
        ctx.fillStyle = '#c8c8c8';
        ctx.fillRect(0, y, size, plankH - 2);
        ctx.fillStyle = '#2a2a2a';
        ctx.fillRect(0, y + plankH - 2, size, 2);
      }
      for (let i = 0; i < 220; i++) {
        const v = Math.floor(110 + rng() * 70);
        ctx.strokeStyle = `rgba(${v},${v},${v},0.35)`;
        ctx.beginPath();
        const yy = rng() * size;
        ctx.moveTo(0, yy);
        ctx.lineTo(size, yy);
        ctx.stroke();
      }
    },
    1,
    4,
    maxAniso,
    true
  );

  // 7. Urban Asphalt Avenue with Sidewalks & Lane Dashes
  const asphaltRoad = createProceduralTex(
    256,
    (ctx, size) => {
      const rng = makeSeedRng(7701);
      ctx.fillStyle = '#2d3748';
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 2200; i++) {
        const v = 38 + Math.floor(rng() * 34);
        ctx.fillStyle = `rgb(${v},${v + 5},${v + 12})`;
        ctx.fillRect(rng() * size, rng() * size, 2, 2);
      }
      // Sidewalk stone borders
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(0, 0, 24, size);
      ctx.fillRect(size - 24, 0, 24, size);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(22, 0, 3, size);
      ctx.fillRect(size - 25, 0, 3, size);
      for (let y = 0; y < size; y += 32) {
        ctx.fillRect(0, y, 24, 2);
        ctx.fillRect(size - 24, y, 24, 2);
      }
      // Subtle lane edges & center dashed divider
      ctx.fillStyle = 'rgba(248,250,252,0.55)';
      ctx.fillRect(30, 0, 3, size);
      ctx.fillRect(size - 33, 0, 3, size);
      ctx.fillStyle = '#fde047';
      for (let y = 12; y < size; y += 48) {
        ctx.fillRect(size / 2 - 4, y, 8, 26);
      }
    },
    1,
    10,
    maxAniso
  );

  // 8. Organic Botanical Leaf Cluster Texture + Bump
  const foliageLeaf = createProceduralTex(
    256,
    (ctx, size) => {
      const rng = makeSeedRng(8801);
      ctx.fillStyle = '#d4eccb';
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 420; i++) {
        const x = rng() * size;
        const y = rng() * size;
        const r = 4 + rng() * 9;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rng() * Math.PI);
        ctx.fillStyle =
          rng() > 0.45 ? 'rgba(255,255,255,0.42)' : 'rgba(22,101,52,0.28)';
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 1.25, r * 0.72, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    },
    2,
    2,
    maxAniso
  );

  const foliageBump = createProceduralTex(
    256,
    (ctx, size) => {
      const rng = makeSeedRng(8802);
      ctx.fillStyle = '#808080';
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 380; i++) {
        const v = Math.floor(85 + rng() * 145);
        ctx.fillStyle = `rgba(${v},${v},${v},0.55)`;
        ctx.beginPath();
        ctx.arc(rng() * size, rng() * size, 4 + rng() * 8, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    2,
    2,
    maxAniso,
    true
  );

  // 9. Glass Curtain Wall Facade + Emissive Map for Evening/Night
  const drawWindowGrid = (
    ctx: CanvasRenderingContext2D,
    size: number,
    emissiveMode: boolean
  ) => {
    const cols = 4;
    const rows = 6;
    ctx.fillStyle = emissiveMode ? '#000000' : '#334155';
    ctx.fillRect(0, 0, size, size);
    const padX = 12;
    const padY = 10;
    const cellW = (size - padX * 2) / cols;
    const cellH = (size - padY * 2) / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = padX + c * cellW + 3.5;
        const y = padY + r * cellH + 3.5;
        const w = cellW - 7;
        const h = cellH - 7;
        const lit = (r * 3 + c * 5) % 4 !== 0;
        const warm = (r + c * 2) % 3 === 0;
        if (emissiveMode) {
          ctx.fillStyle = lit ? (warm ? '#fbbf24' : '#7dd3fc') : '#090d16';
          ctx.fillRect(x, y, w, h);
        } else {
          const g = ctx.createLinearGradient(x, y, x, y + h);
          if (lit) {
            g.addColorStop(0, warm ? '#fef3c7' : '#e0f2fe');
            g.addColorStop(1, warm ? '#f59e0b' : '#0284c7');
          } else {
            g.addColorStop(0, '#1e293b');
            g.addColorStop(1, '#0f172a');
          }
          ctx.fillStyle = g;
          ctx.fillRect(x, y, w, h);
          ctx.fillStyle = 'rgba(255,255,255,0.28)';
          ctx.fillRect(x + 2, y + 2, w * 0.34, h - 4);
        }
      }
    }
  };

  const windowFacade = createProceduralTex(
    256,
    (ctx, size) => drawWindowGrid(ctx, size, false),
    1,
    1,
    maxAniso
  );
  const windowEmissive = createProceduralTex(
    256,
    (ctx, size) => drawWindowGrid(ctx, size, true),
    1,
    1,
    maxAniso
  );

  // 10. Water Normal & Radial Soft Contact Shadow
  const waterNormal = createWaterNormalMap(256, maxAniso);

  const contactShadow = createProceduralTex(
    128,
    (ctx, size) => {
      const half = size / 2;
      const g = ctx.createRadialGradient(half, half, 2, half, half, half);
      g.addColorStop(0, 'rgba(15, 23, 42, 0.56)');
      g.addColorStop(0.5, 'rgba(15, 23, 42, 0.24)');
      g.addColorStop(1, 'rgba(15, 23, 42, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);
    },
    1,
    1,
    1
  );

  const allTextures = [
    meadowGrass,
    meadowBump,
    cobblePlaza,
    cobbleBump,
    terracottaRoof,
    terracottaBump,
    brickWall,
    brickBump,
    stuccoAlbedo,
    stuccoBump,
    woodPlank,
    woodBump,
    asphaltRoad,
    foliageLeaf,
    foliageBump,
    windowFacade,
    windowEmissive,
    waterNormal,
    contactShadow,
  ];

  return {
    meadowGrass,
    meadowBump,
    cobblePlaza,
    cobbleBump,
    terracottaRoof,
    terracottaBump,
    brickWall,
    brickBump,
    stuccoAlbedo,
    stuccoBump,
    woodPlank,
    woodBump,
    asphaltRoad,
    foliageLeaf,
    foliageBump,
    windowFacade,
    windowEmissive,
    waterNormal,
    contactShadow,
    dispose: () => {
      allTextures.forEach((t) => t.dispose());
    },
  };
}
