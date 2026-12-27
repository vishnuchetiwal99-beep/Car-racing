import * as THREE from 'three';

export interface ProceduralTextures {
  asphalt: THREE.CanvasTexture;
  asphaltBump: THREE.CanvasTexture;
  asphaltRoughness: THREE.CanvasTexture;
  curb: THREE.CanvasTexture;
  finishBanner: THREE.CanvasTexture;
  roadblock: THREE.CanvasTexture;
  chevronSign: THREE.CanvasTexture;
  bark: THREE.CanvasTexture;
  terrainDetail: THREE.CanvasTexture;
  terrainBump: THREE.CanvasTexture;
  rockBump: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  smoke: THREE.CanvasTexture;
}

export function createProceduralTextures(
  maxAnisotropy: number,
  isMobile = false
): ProceduralTextures {
  return {
    asphalt: createAsphaltTexture(maxAnisotropy, isMobile),
    asphaltBump: createAsphaltBumpTexture(maxAnisotropy, isMobile),
    asphaltRoughness: createAsphaltRoughnessTexture(maxAnisotropy, isMobile),
    curb: createCurbTexture(maxAnisotropy),
    finishBanner: createFinishBannerTexture(maxAnisotropy),
    roadblock: createRoadblockTexture(maxAnisotropy),
    chevronSign: createChevronSignTexture(maxAnisotropy),
    bark: createBarkTexture(maxAnisotropy),
    terrainDetail: createTerrainDetailTexture(maxAnisotropy, isMobile),
    terrainBump: createTerrainBumpTexture(maxAnisotropy, isMobile),
    rockBump: createRockBumpTexture(maxAnisotropy, isMobile),
    contactShadow: createContactShadowTexture(),
    smoke: createSmokeTexture(),
  };
}

export function disposeProceduralTextures(textures: ProceduralTextures): void {
  Object.values(textures).forEach((t) => t.dispose());
}

function createAsphaltTexture(
  anisotropy: number,
  isMobile: boolean
): THREE.CanvasTexture {
  const size = isMobile ? 512 : 1024;
  const sScale = size / 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.save();
  ctx.scale(sScale, sScale);

  // Rich weathered charcoal Alpine tarmac
  ctx.fillStyle = '#2a2f38';
  ctx.fillRect(0, 0, 1024, 1024);

  // Subtle sun-faded shoulder edges
  const edgeL = ctx.createLinearGradient(0, 0, 110, 0);
  edgeL.addColorStop(0, 'rgba(92, 86, 74, 0.34)');
  edgeL.addColorStop(1, 'rgba(92, 86, 74, 0)');
  ctx.fillStyle = edgeL;
  ctx.fillRect(0, 0, 110, 1024);

  const edgeR = ctx.createLinearGradient(1024, 0, 914, 0);
  edgeR.addColorStop(0, 'rgba(92, 86, 74, 0.34)');
  edgeR.addColorStop(1, 'rgba(92, 86, 74, 0)');
  ctx.fillStyle = edgeR;
  ctx.fillRect(914, 0, 110, 1024);

  // Dark rubbered tire racing grooves in both lanes
  for (const cx of [300, 724]) {
    const g = ctx.createLinearGradient(cx - 125, 0, cx + 125, 0);
    g.addColorStop(0, 'rgba(14, 17, 22, 0)');
    g.addColorStop(0.28, 'rgba(14, 17, 22, 0.36)');
    g.addColorStop(0.5, 'rgba(20, 24, 30, 0.14)');
    g.addColorStop(0.72, 'rgba(14, 17, 22, 0.36)');
    g.addColorStop(1, 'rgba(14, 17, 22, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(cx - 125, 0, 250, 1024);
  }

  // Fine mineral aggregate speckle
  const speckleCount = isMobile ? 7500 : 24000;
  for (let i = 0; i < speckleCount; i++) {
    const x = Math.random() * 1024;
    const y = Math.random() * 1024;
    const s = 30 + Math.floor(Math.random() * 44);
    ctx.fillStyle = `rgb(${s}, ${s + 2}, ${s + 6})`;
    ctx.fillRect(x, y, Math.random() > 0.7 ? 2 : 1, Math.random() > 0.7 ? 2 : 1);
  }

  // Crisp subtle hairline tar cracks
  ctx.strokeStyle = 'rgba(12, 15, 20, 0.55)';
  ctx.lineWidth = 1.6;
  for (let k = 0; k < 5; k++) {
    let cx = 80 + Math.random() * 864;
    let cy = Math.random() * 1024;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    for (let s = 0; s < 14; s++) {
      cx += (Math.random() - 0.5) * 32;
      cy += 18 + Math.random() * 22;
      ctx.lineTo(cx, cy);
    }
    ctx.stroke();
  }

  // Outer solid painted white shoulder lines with slight wear
  ctx.fillStyle = '#e5e9f0';
  ctx.fillRect(42, 0, 18, 1024);
  ctx.fillRect(964, 0, 18, 1024);

  // Subtle amber double-dash racing centerline
  ctx.fillStyle = '#f59e0b';
  for (let y = 32; y < 1024; y += 256) {
    ctx.fillRect(500, y, 24, 144);
  }

  // Slight tire scuffing over painted markings
  ctx.fillStyle = 'rgba(28, 33, 42, 0.14)';
  const scuffCount = isMobile ? 240 : 600;
  for (let i = 0; i < scuffCount; i++) {
    const x = Math.random() > 0.5 ? 40 + Math.random() * 24 : 960 + Math.random() * 24;
    ctx.fillRect(x, Math.random() * 1024, 4, 10);
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = anisotropy;
  return tex;
}

function createAsphaltBumpTexture(
  anisotropy: number,
  isMobile: boolean
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 512, 512);

  const count = isMobile ? 6500 : 20000;
  for (let i = 0; i < count; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 70 + Math.floor(Math.random() * 115);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = anisotropy;
  return tex;
}

function createAsphaltRoughnessTexture(
  anisotropy: number,
  isMobile: boolean
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Matte coarse aggregate base (high roughness ~0.82 -> 210)
  ctx.fillStyle = '#d4d4d4';
  ctx.fillRect(0, 0, 512, 512);

  // Glossy sun-polished rubbered tire grooves (~0.48 -> 122)
  for (const cx of [150, 362]) {
    const g = ctx.createLinearGradient(cx - 58, 0, cx + 58, 0);
    g.addColorStop(0, 'rgba(115, 115, 115, 0)');
    g.addColorStop(0.5, 'rgba(105, 105, 105, 0.72)');
    g.addColorStop(1, 'rgba(115, 115, 115, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(cx - 58, 0, 116, 512);
  }

  // Painted lines slightly smoother
  ctx.fillStyle = '#999999';
  ctx.fillRect(21, 0, 9, 512);
  ctx.fillRect(482, 0, 9, 512);

  const count = isMobile ? 2500 : 6000;
  for (let i = 0; i < count; i++) {
    const v = 140 + Math.floor(Math.random() * 90);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = anisotropy;
  return tex;
}

function createCurbTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const stripeH = 64;
  for (let y = 0; y < 256; y += stripeH) {
    ctx.fillStyle = (y / stripeH) % 2 === 0 ? '#dc2626' : '#f8fafc';
    ctx.fillRect(0, y, 128, stripeH);
  }
  // Rumble curb bevel shadow seams
  for (let y = 0; y < 256; y += 32) {
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.fillRect(0, y, 128, 4);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fillRect(0, 0, 14, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = anisotropy;
  return tex;
}

function createFinishBannerTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0d1420';
  ctx.fillRect(0, 0, 1024, 256);

  const cell = 32;
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 5; col++) {
      ctx.fillStyle = (row + col) % 2 === 0 ? '#f8fafc' : '#1e293b';
      ctx.fillRect(col * cell, row * cell, cell, cell);
      ctx.fillRect(1024 - (col + 1) * cell, row * cell, cell, cell);
    }
  }

  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(160, 0, 704, 14);
  ctx.fillRect(160, 242, 704, 14);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 74px "Chakra Petch", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ALPINE DRIFT', 512, 106);

  ctx.fillStyle = '#f59e0b';
  ctx.font = 'bold 34px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('SARIKA SHOWDOWN · FINISH', 512, 178);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

function createRoadblockTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 512, 128);

  ctx.fillStyle = '#ea580c';
  for (let x = -128; x < 640; x += 96) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 48, 0);
    ctx.lineTo(x + 112, 128);
    ctx.lineTo(x + 64, 128);
    ctx.closePath();
    ctx.fill();
  }

  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 504, 120);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

function createChevronSignTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 256, 128);

  // High-contrast Alpine hairpin chevron arrow
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.moveTo(42, 10);
  ctx.lineTo(132, 10);
  ctx.lineTo(208, 64);
  ctx.lineTo(132, 118);
  ctx.lineTo(42, 118);
  ctx.lineTo(118, 64);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 250, 122);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

function createBarkTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#5c4028';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 450; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const w = 2 + Math.random() * 4;
    const h = 14 + Math.random() * 34;
    ctx.fillStyle = Math.random() > 0.5 ? '#3d2817' : '#745236';
    ctx.fillRect(x, y, w, h);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = anisotropy;
  return tex;
}

function createTerrainDetailTexture(
  anisotropy: number,
  isMobile: boolean
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Neutral bright base multiplied with terrain vertex colors (keeps colors true while adding crisp detail)
  ctx.fillStyle = '#ebebeb';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle organic patches
  const patchCount = isMobile ? 350 : 900;
  for (let i = 0; i < patchCount; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 3 + Math.random() * 11;
    const v = 212 + Math.floor(Math.random() * 42);
    ctx.fillStyle = `rgba(${v}, ${v}, ${v}, 0.28)`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Crisp grass/rock micro-grain
  const grainCount = isMobile ? 5000 : 16000;
  for (let i = 0; i < grainCount; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 185 + Math.floor(Math.random() * 70);
    ctx.fillStyle = `rgba(${v}, ${v}, ${v}, 0.45)`;
    ctx.fillRect(x, y, 2, 3);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(36, 36);
  tex.anisotropy = anisotropy;
  return tex;
}

function createTerrainBumpTexture(
  anisotropy: number,
  isMobile: boolean
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 512, 512);

  const count = isMobile ? 5500 : 18000;
  for (let i = 0; i < count; i++) {
    const v = 50 + Math.floor(Math.random() * 155);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(36, 36);
  tex.anisotropy = anisotropy;
  return tex;
}

function createRockBumpTexture(
  anisotropy: number,
  isMobile: boolean
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);

  const count = isMobile ? 2200 : 6500;
  for (let i = 0; i < count; i++) {
    const v = 40 + Math.floor(Math.random() * 175);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 3);
  }
  ctx.strokeStyle = 'rgba(30,30,30,0.45)';
  ctx.lineWidth = 2;
  for (let k = 0; k < 14; k++) {
    ctx.beginPath();
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    ctx.moveTo(x, y);
    ctx.lineTo(x + (Math.random() - 0.5) * 70, y + (Math.random() - 0.5) * 70);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = anisotropy;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
  grad.addColorStop(0, 'rgba(8, 12, 20, 0.78)');
  grad.addColorStop(0.55, 'rgba(8, 12, 20, 0.4)');
  grad.addColorStop(1, 'rgba(8, 12, 20, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSmokeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 60);
  grad.addColorStop(0, 'rgba(241, 245, 249, 0.88)');
  grad.addColorStop(0.5, 'rgba(226, 232, 240, 0.45)');
  grad.addColorStop(1, 'rgba(226, 232, 240, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
