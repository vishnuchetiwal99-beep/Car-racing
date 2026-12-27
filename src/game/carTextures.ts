import * as THREE from 'three';

export interface SupercarTextures {
  carbonMap: THREE.CanvasTexture;
  carbonBump: THREE.CanvasTexture;
  grilleMap: THREE.CanvasTexture;
  rotorMap: THREE.CanvasTexture;
  rotorBump: THREE.CanvasTexture;
  tireTreadMap: THREE.CanvasTexture;
  tireTreadBump: THREE.CanvasTexture;
  tireSidewallMap: THREE.CanvasTexture;
  tireSidewallBump: THREE.CanvasTexture;
  metalFlakeRoughness: THREE.CanvasTexture;
  dashScreenMap: THREE.CanvasTexture;
  radiatorMap: THREE.CanvasTexture;
  emblemMap: THREE.CanvasTexture;
  dispose: () => void;
}

let cachedTextures: SupercarTextures | null = null;
let refCount = 0;

export function acquireSupercarTextures(_maxAnisotropy?: number): SupercarTextures {
  refCount++;
  if (cachedTextures) return cachedTextures;

  const carbon = createCarbonWeaveTextures();
  const grilleMap = createHoneycombGrilleTexture();
  const rotor = createBrakeRotorTextures();
  const tire = createTireTreadTextures();
  const sidewall = createTireSidewallTextures();
  const metalFlakeRoughness = createMetalFlakeRoughnessTexture();
  const dashScreenMap = createDashScreenTexture();
  const radiatorMap = createRadiatorCoreTexture();
  const emblemMap = createEmblemCrestTexture();

  cachedTextures = {
    carbonMap: carbon.map,
    carbonBump: carbon.bump,
    grilleMap,
    rotorMap: rotor.map,
    rotorBump: rotor.bump,
    tireTreadMap: tire.map,
    tireTreadBump: tire.bump,
    tireSidewallMap: sidewall.map,
    tireSidewallBump: sidewall.bump,
    metalFlakeRoughness,
    dashScreenMap,
    radiatorMap,
    emblemMap,
    dispose: () => {
      refCount = Math.max(0, refCount - 1);
      if (refCount === 0 && cachedTextures) {
        cachedTextures.carbonMap.dispose();
        cachedTextures.carbonBump.dispose();
        cachedTextures.grilleMap.dispose();
        cachedTextures.rotorMap.dispose();
        cachedTextures.rotorBump.dispose();
        cachedTextures.tireTreadMap.dispose();
        cachedTextures.tireTreadBump.dispose();
        cachedTextures.tireSidewallMap.dispose();
        cachedTextures.tireSidewallBump.dispose();
        cachedTextures.metalFlakeRoughness.dispose();
        cachedTextures.dashScreenMap.dispose();
        cachedTextures.radiatorMap.dispose();
        cachedTextures.emblemMap.dispose();
        cachedTextures = null;
      }
    },
  };

  return cachedTextures;
}

function createCarbonWeaveTextures(): {
  map: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const size = 128;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext('2d')!;

  cctx.fillStyle = '#0e1218';
  cctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#404040';
  bctx.fillRect(0, 0, size, size);

  // 2x2 diagonal twill carbon fiber weave
  const cell = 16;
  for (let y = 0; y < size; y += cell) {
    for (let x = 0; x < size; x += cell) {
      const ix = x / cell;
      const iy = y / cell;
      const isWarp = (ix + iy) % 4 < 2;

      const gradC = isWarp
        ? cctx.createLinearGradient(x, y, x + cell, y)
        : cctx.createLinearGradient(x, y, x, y + cell);
      gradC.addColorStop(0, '#10141c');
      gradC.addColorStop(0.5, isWarp ? '#2d3544' : '#232a36');
      gradC.addColorStop(1, '#10141c');
      cctx.fillStyle = gradC;
      cctx.fillRect(x, y, cell, cell);

      const gradB = isWarp
        ? bctx.createLinearGradient(x, y, x + cell, y)
        : bctx.createLinearGradient(x, y, x, y + cell);
      gradB.addColorStop(0, '#2a2a2a');
      gradB.addColorStop(0.5, '#d8d8d8');
      gradB.addColorStop(1, '#2a2a2a');
      bctx.fillStyle = gradB;
      bctx.fillRect(x, y, cell, cell);
    }
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(4, 4);

  const bump = new THREE.CanvasTexture(bumpCanvas);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(4, 4);

  return { map, bump };
}

function createHoneycombGrilleTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#04060a';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = '#3b4656';
  ctx.lineWidth = 2.0;
  const r = 7;
  const dx = r * 1.5;
  const dy = r * Math.sqrt(3);

  for (let row = -1; row < size / dy + 2; row++) {
    for (let col = -1; col < size / dx + 2; col++) {
      const cx = col * dx;
      const cy = row * dy + (col % 2 === 0 ? 0 : dy * 0.5);
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const ang = (i * Math.PI) / 3;
        const px = cx + Math.cos(ang) * r;
        const py = cy + Math.sin(ang) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1.5);
  return tex;
}

function createBrakeRotorTextures(): {
  map: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const size = 512;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const cctx = cCanvas.getContext('2d')!;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bctx = bCanvas.getContext('2d')!;

  const cx = size / 2;
  const cy = size / 2;

  // Carbon-ceramic friction ring base (rich metallic graphite)
  cctx.fillStyle = '#5c6472';
  cctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#a8a8a8';
  bctx.fillRect(0, 0, size, size);

  // Subtle brushed radial lathe sheen across rotor swept face
  for (let r = 114; r < 252; r += 3) {
    const bright = r % 6 === 0 ? '#737c8c' : '#4a515e';
    cctx.strokeStyle = bright;
    cctx.lineWidth = 1.9;
    cctx.beginPath();
    cctx.arc(cx, cy, r, 0, Math.PI * 2);
    cctx.stroke();

    bctx.strokeStyle = r % 6 === 0 ? '#cecece' : '#7a7a7a';
    bctx.lineWidth = 1.6;
    bctx.beginPath();
    bctx.arc(cx, cy, r, 0, Math.PI * 2);
    bctx.stroke();
  }

  // Outer chamfered machined rotor edge
  cctx.strokeStyle = '#9aa3b2';
  cctx.lineWidth = 6;
  cctx.beginPath();
  cctx.arc(cx, cy, 249, 0, Math.PI * 2);
  cctx.stroke();

  // Spiral cross-drilled cooling holes (16 banks x 4 holes)
  const banks = 16;
  for (let i = 0; i < banks; i++) {
    const baseAngle = (i / banks) * Math.PI * 2;
    cctx.strokeStyle = '#1f252e';
    cctx.lineWidth = 3.2;
    cctx.beginPath();
    cctx.arc(cx, cy, 182, baseAngle + 0.08, baseAngle + 0.22);
    cctx.stroke();

    for (let k = 0; k < 4; k++) {
      const r = 136 + k * 28;
      const ang = baseAngle + k * 0.105;
      const x = cx + Math.cos(ang) * r;
      const y = cy + Math.sin(ang) * r;

      cctx.fillStyle = '#0d1016';
      cctx.beginPath();
      cctx.arc(x, y, 6.2, 0, Math.PI * 2);
      cctx.fill();

      cctx.strokeStyle = '#8b95a5';
      cctx.lineWidth = 1.5;
      cctx.stroke();

      bctx.fillStyle = '#101010';
      bctx.beginPath();
      bctx.arc(x, y, 6.6, 0, Math.PI * 2);
      bctx.fill();
    }
  }

  // Dark anodized aluminum rotor bell/hat + outer machined ring
  cctx.fillStyle = '#1d2430';
  cctx.beginPath();
  cctx.arc(cx, cy, 114, 0, Math.PI * 2);
  cctx.fill();

  cctx.strokeStyle = '#475569';
  cctx.lineWidth = 5;
  cctx.beginPath();
  cctx.arc(cx, cy, 111, 0, Math.PI * 2);
  cctx.stroke();

  // 10 floating rotor stainless bobbins
  for (let b = 0; b < 10; b++) {
    const ang = (b / 10) * Math.PI * 2;
    const bx = cx + Math.cos(ang) * 104;
    const by = cy + Math.sin(ang) * 104;
    cctx.fillStyle = '#0f141c';
    cctx.beginPath();
    cctx.arc(bx, by, 7.5, 0, Math.PI * 2);
    cctx.fill();
    cctx.fillStyle = '#cbd5e1';
    cctx.beginPath();
    cctx.arc(bx, by, 4.8, 0, Math.PI * 2);
    cctx.fill();
  }

  const map = new THREE.CanvasTexture(cCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const bump = new THREE.CanvasTexture(bCanvas);
  bump.anisotropy = 4;
  return { map, bump };
}

function createTireTreadTextures(): {
  map: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const w = 512;
  const h = 512;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = w;
  cCanvas.height = h;
  const cctx = cCanvas.getContext('2d')!;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = w;
  bCanvas.height = h;
  const bctx = bCanvas.getContext('2d')!;

  // Rich satin matte racing compound rubber
  cctx.fillStyle = '#1b1f26';
  cctx.fillRect(0, 0, w, h);
  bctx.fillStyle = '#d4d4d4';
  bctx.fillRect(0, 0, w, h);

  // Subtle rubber micro-texture grain
  for (let i = 0; i < 6000; i++) {
    const gx = Math.random() * w;
    const gy = Math.random() * h;
    const v = 22 + Math.floor(Math.random() * 14);
    cctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
    cctx.fillRect(gx, gy, 2, 2);
    const bv = 190 + Math.floor(Math.random() * 40);
    bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bctx.fillRect(gx, gy, 2, 2);
  }

  // 4 deep circumferential rain channels
  for (const [y, gw] of [
    [122, 16],
    [206, 18],
    [306, 18],
    [390, 16],
  ]) {
    cctx.fillStyle = '#07090d';
    cctx.fillRect(0, y - gw * 0.5, w, gw);
    bctx.fillStyle = '#181818';
    bctx.fillRect(0, y - gw * 0.5, w, gw);
  }

  // Angled directional motorsport shoulder tread blocks & center rib sipes
  cctx.strokeStyle = '#080a0f';
  bctx.strokeStyle = '#1c1c1c';
  cctx.lineCap = 'round';
  bctx.lineCap = 'round';
  for (let x = -48; x < w + 64; x += 36) {
    cctx.lineWidth = 8;
    bctx.lineWidth = 9;
    cctx.beginPath();
    cctx.moveTo(x + 18, 12);
    cctx.lineTo(x, 118);
    cctx.moveTo(x + 18, 500);
    cctx.lineTo(x, 394);
    cctx.stroke();

    bctx.beginPath();
    bctx.moveTo(x + 18, 12);
    bctx.lineTo(x, 118);
    bctx.moveTo(x + 18, 500);
    bctx.lineTo(x, 394);
    bctx.stroke();

    cctx.lineWidth = 5;
    bctx.lineWidth = 5.5;
    cctx.beginPath();
    cctx.moveTo(x + 8, 128);
    cctx.lineTo(x - 6, 200);
    cctx.moveTo(x + 8, 384);
    cctx.lineTo(x - 6, 312);
    cctx.stroke();

    bctx.beginPath();
    bctx.moveTo(x + 8, 128);
    bctx.lineTo(x - 6, 200);
    bctx.moveTo(x + 8, 384);
    bctx.lineTo(x - 6, 312);
    bctx.stroke();

    cctx.lineWidth = 4;
    bctx.lineWidth = 4;
    cctx.beginPath();
    cctx.moveTo(x + 12, 214);
    cctx.lineTo(x + 2, 256);
    cctx.lineTo(x + 12, 298);
    cctx.stroke();

    bctx.beginPath();
    bctx.moveTo(x + 12, 214);
    bctx.lineTo(x + 2, 256);
    bctx.lineTo(x + 12, 298);
    bctx.stroke();
  }

  const map = new THREE.CanvasTexture(cCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  map.repeat.set(5, 1);
  map.anisotropy = 4;

  const bump = new THREE.CanvasTexture(bCanvas);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.ClampToEdgeWrapping;
  bump.repeat.set(5, 1);
  bump.anisotropy = 4;

  return { map, bump };
}

function createTireSidewallTextures(): {
  map: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const size = 512;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const cctx = cCanvas.getContext('2d')!;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bctx = bCanvas.getContext('2d')!;

  const cx = size / 2;
  const cy = size / 2;

  const radGrad = cctx.createRadialGradient(cx, cy, 165, cx, cy, 256);
  radGrad.addColorStop(0, '#101318');
  radGrad.addColorStop(0.16, '#1f242c');
  radGrad.addColorStop(0.45, '#191d24');
  radGrad.addColorStop(0.84, '#20252d');
  radGrad.addColorStop(1, '#12151a');
  cctx.fillStyle = radGrad;
  cctx.fillRect(0, 0, size, size);

  bctx.fillStyle = '#888888';
  bctx.fillRect(0, 0, size, size);

  for (const [r, lw, col, bCol] of [
    [182, 4.5, '#2b313c', '#cfcfcf'],
    [194, 2, '#0c0e12', '#383838'],
    [228, 1.8, '#29303b', '#b8b8b8'],
    [238, 2.2, '#0b0d11', '#383838'],
  ] as const) {
    cctx.strokeStyle = col;
    cctx.lineWidth = lw;
    cctx.beginPath();
    cctx.arc(cx, cy, r, 0, Math.PI * 2);
    cctx.stroke();

    bctx.strokeStyle = bCol;
    bctx.lineWidth = lw + 0.5;
    bctx.beginPath();
    bctx.arc(cx, cy, r, 0, Math.PI * 2);
    bctx.stroke();
  }

  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2;
    const x1 = cx + Math.cos(a) * 239;
    const y1 = cy + Math.sin(a) * 239;
    const x2 = cx + Math.cos(a) * 253;
    const y2 = cy + Math.sin(a) * 253;
    cctx.strokeStyle = '#0c0f14';
    cctx.lineWidth = 3.2;
    cctx.beginPath();
    cctx.moveTo(x1, y1);
    cctx.lineTo(x2, y2);
    cctx.stroke();

    bctx.strokeStyle = '#303030';
    bctx.lineWidth = 3.5;
    bctx.beginPath();
    bctx.moveTo(x1, y1);
    bctx.lineTo(x2, y2);
    bctx.stroke();
  }

  for (const startAngle of [0.18, Math.PI + 0.18]) {
    cctx.strokeStyle = '#252b36';
    cctx.lineWidth = 18;
    cctx.beginPath();
    cctx.arc(cx, cy, 212, startAngle, startAngle + 0.85);
    cctx.stroke();
  }

  const drawArcText = (text: string, r: number, startAngle: number, step: number, color: string) => {
    cctx.save();
    cctx.fillStyle = color;
    cctx.font = 'bold 16px "Chakra Petch", sans-serif';
    cctx.textAlign = 'center';
    cctx.textBaseline = 'middle';
    bctx.save();
    bctx.fillStyle = '#f0f0f0';
    bctx.font = 'bold 16px "Chakra Petch", sans-serif';
    bctx.textAlign = 'center';
    bctx.textBaseline = 'middle';
    for (let i = 0; i < text.length; i++) {
      const a = startAngle + i * step;
      cctx.save();
      cctx.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      cctx.rotate(a + Math.PI / 2);
      cctx.fillText(text[i], 0, 0);
      cctx.restore();

      bctx.save();
      bctx.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      bctx.rotate(a + Math.PI / 2);
      bctx.fillText(text[i], 0, 0);
      bctx.restore();
    }
    cctx.restore();
    bctx.restore();
  };

  drawArcText('APEX CORSA', 212, -Math.PI / 2 - 0.34, 0.075, 'rgba(226, 232, 240, 0.90)');
  drawArcText('SPORT CUP', 212, Math.PI / 2 - 0.30, 0.075, 'rgba(226, 232, 240, 0.90)');

  for (const base of [0, Math.PI]) {
    cctx.strokeStyle = '#ef4444';
    cctx.lineWidth = 3.5;
    cctx.beginPath();
    cctx.arc(cx, cy, 212, base - 0.24, base + 0.24);
    cctx.stroke();

    cctx.fillStyle = '#94a3b8';
    for (const off of [-0.34, 0.34]) {
      cctx.beginPath();
      cctx.arc(cx + Math.cos(base + off) * 212, cy + Math.sin(base + off) * 212, 3, 0, Math.PI * 2);
      cctx.fill();
    }
  }

  const map = new THREE.CanvasTexture(cCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const bump = new THREE.CanvasTexture(bCanvas);
  bump.anisotropy = 4;
  return { map, bump };
}

function createMetalFlakeRoughnessTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = 'rgb(38, 38, 38)';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 4200; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const v = 24 + Math.floor(Math.random() * 44);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(x, y, 1, 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  return tex;
}

function createDashScreenTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#070b14';
  ctx.fillRect(0, 0, 256, 64);

  const grad = ctx.createLinearGradient(20, 0, 236, 0);
  grad.addColorStop(0, '#38bdf8');
  grad.addColorStop(0.65, '#f59e0b');
  grad.addColorStop(1, '#ef4444');
  ctx.fillStyle = grad;
  ctx.fillRect(18, 12, 220, 12);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 28px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('248  G5', 128, 52);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createLicensePlateTexture(
  plateCode: string,
  anisotropy = 4
): THREE.CanvasTexture {
  const w = 256;
  const h = 64;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#f1f5f9');
  bg.addColorStop(0.5, '#e2e8f0');
  bg.addColorStop(1, '#cbd5e1');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, w - 4, h - 4);

  const bandGrad = ctx.createLinearGradient(0, 0, 0, h);
  bandGrad.addColorStop(0, '#1d4ed8');
  bandGrad.addColorStop(1, '#1e3a8a');
  ctx.fillStyle = bandGrad;
  ctx.fillRect(4, 4, 34, h - 8);

  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 1.6;
  ctx.setLineDash([2.2, 2.8]);
  ctx.beginPath();
  ctx.arc(21, 22, 9.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('CH', 21, 47);

  ctx.font = 'bold 31px "Chakra Petch", monospace, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.fillText(plateCode, 146, 35);
  ctx.fillStyle = '#0f172a';
  ctx.fillText(plateCode, 145, 33);

  ctx.fillStyle = '#64748b';
  for (const [bx, by] of [
    [48, 12],
    [244, 12],
    [48, 52],
    [244, 52],
  ]) {
    ctx.beginPath();
    ctx.arc(bx, by, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, Math.min(16, Math.floor(anisotropy)));
  return tex;
}

function createRadiatorCoreTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#070a10';
  ctx.fillRect(0, 0, w, h);

  // Subtle brushed horizontal aluminum intercooler tubes & micro cooling fins
  for (let y = 6; y < h - 4; y += 10) {
    const grad = ctx.createLinearGradient(0, y, 0, y + 7);
    grad.addColorStop(0, '#10151e');
    grad.addColorStop(0.45, '#3b4554');
    grad.addColorStop(0.7, '#222a36');
    grad.addColorStop(1, '#090c12');
    ctx.fillStyle = grad;
    ctx.fillRect(10, y, w - 20, 6);

    ctx.fillStyle = '#18202c';
    for (let x = 12; x < w - 12; x += 6) {
      ctx.fillRect(x, y + 6, 2, 4);
    }
  }

  // Dark vertical end-tanks with subtle vignette depth
  const vig = ctx.createLinearGradient(0, 0, w, 0);
  vig.addColorStop(0, 'rgba(3,5,8,0.88)');
  vig.addColorStop(0.14, 'rgba(3,5,8,0.12)');
  vig.addColorStop(0.5, 'rgba(220,232,248,0.08)');
  vig.addColorStop(0.86, 'rgba(3,5,8,0.12)');
  vig.addColorStop(1, 'rgba(3,5,8,0.88)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);

  const vGrad = ctx.createLinearGradient(0, 0, 0, h);
  vGrad.addColorStop(0, 'rgba(2,4,7,0.82)');
  vGrad.addColorStop(0.28, 'rgba(2,4,7,0.05)');
  vGrad.addColorStop(0.78, 'rgba(2,4,7,0.08)');
  vGrad.addColorStop(1, 'rgba(2,4,7,0.85)');
  ctx.fillStyle = vGrad;
  ctx.fillRect(0, 0, w, h);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createEmblemCrestTexture(): THREE.CanvasTexture {
  const s = 128;
  const canvas = document.createElement('canvas');
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, s, s);
  ctx.fillStyle = '#0c1018';
  ctx.beginPath();
  ctx.moveTo(s * 0.5, s * 0.92);
  ctx.quadraticCurveTo(s * 0.88, s * 0.68, s * 0.86, s * 0.16);
  ctx.lineTo(s * 0.14, s * 0.16);
  ctx.quadraticCurveTo(s * 0.12, s * 0.68, s * 0.5, s * 0.92);
  ctx.closePath();
  ctx.fill();

  const gold = ctx.createLinearGradient(0, 0, s, s);
  gold.addColorStop(0, '#fde68a');
  gold.addColorStop(0.45, '#d97706');
  gold.addColorStop(0.75, '#fef08a');
  gold.addColorStop(1, '#92400e');
  ctx.strokeStyle = gold;
  ctx.lineWidth = 10;
  ctx.stroke();

  // Sharp stylized wing/chevron crest mark inside shield
  ctx.fillStyle = gold;
  ctx.beginPath();
  ctx.moveTo(s * 0.5, s * 0.28);
  ctx.lineTo(s * 0.72, s * 0.54);
  ctx.lineTo(s * 0.58, s * 0.50);
  ctx.lineTo(s * 0.5, s * 0.76);
  ctx.lineTo(s * 0.42, s * 0.50);
  ctx.lineTo(s * 0.28, s * 0.54);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
