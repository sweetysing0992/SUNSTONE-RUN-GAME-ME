import * as THREE from 'three';

export interface TempleTextures {
  roadColor: THREE.CanvasTexture;
  roadBump: THREE.CanvasTexture;
  stoneColor: THREE.CanvasTexture;
  woodColor: THREE.CanvasTexture;
  shadowTex: THREE.CanvasTexture;
  skyTex: THREE.CanvasTexture;
  dispose: () => void;
}

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function createTempleTextures(maxAnisotropy: number): TempleTextures {
  const aniso = Math.max(1, Math.min(maxAnisotropy, 8));

  // 1. Carved Sandstone Flagstone Road with 3 unmistakable lane tracks & moss cracks
  const roadCanvas = document.createElement('canvas');
  roadCanvas.width = 512;
  roadCanvas.height = 512;
  const rctx = roadCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 512;
  bumpCanvas.height = 512;
  const bctx = bumpCanvas.getContext('2d')!;

  const rand = seededRand(4049);

  // Base warm sandstone
  rctx.fillStyle = '#c4a678';
  rctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#888888';
  bctx.fillRect(0, 0, 512, 512);

  // Outer stone curb shading
  rctx.fillStyle = '#927955';
  rctx.fillRect(0, 0, 28, 512);
  rctx.fillRect(484, 0, 28, 512);

  // Slightly lighter sandstone tiles across rows
  const rows = 8;
  const rowH = 512 / rows;
  for (let row = 0; row < rows; row++) {
    const y = row * rowH;
    const cols = 6;
    const colW = 456 / cols;
    const offset = row % 2 === 0 ? 0 : colW * 0.5;
    for (let col = -1; col <= cols; col++) {
      const x = 28 + col * colW + offset;
      const shade = Math.floor((rand() - 0.5) * 26);
      const r = Math.min(255, Math.max(0, 196 + shade));
      const g = Math.min(255, Math.max(0, 166 + shade));
      const b = Math.min(255, Math.max(0, 120 + shade));
      rctx.fillStyle = `rgb(${r},${g},${b})`;
      rctx.fillRect(x + 2, y + 2, colW - 4, rowH - 4);

      const bv = Math.min(255, Math.max(0, 165 + Math.floor((rand() - 0.5) * 35)));
      bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bctx.fillRect(x + 3, y + 3, colW - 6, rowH - 6);

      // Mortar seam
      rctx.strokeStyle = 'rgba(72, 56, 36, 0.55)';
      rctx.lineWidth = 3;
      rctx.strokeRect(x + 1, y + 1, colW - 2, rowH - 2);

      bctx.strokeStyle = '#303030';
      bctx.lineWidth = 4;
      bctx.strokeRect(x + 1, y + 1, colW - 2, rowH - 2);

      // Occasional stone speckle / weathering
      for (let k = 0; k < 6; k++) {
        const sx = x + 4 + rand() * (colW - 8);
        const sy = y + 4 + rand() * (rowH - 8);
        rctx.fillStyle = rand() > 0.5 ? 'rgba(255,244,220,0.16)' : 'rgba(80,62,38,0.14)';
        rctx.fillRect(sx, sy, 3 + rand() * 5, 2 + rand() * 4);
      }
    }
  }

  // Moss tufts along outer curb edges
  for (let i = 0; i < 65; i++) {
    const side = rand() > 0.5 ? 24 + rand() * 28 : 460 + rand() * 28;
    const sy = rand() * 512;
    rctx.fillStyle = rand() > 0.4 ? 'rgba(66, 108, 48, 0.65)' : 'rgba(92, 132, 56, 0.55)';
    rctx.beginPath();
    rctx.arc(side, sy, 5 + rand() * 9, 0, Math.PI * 2);
    rctx.fill();
  }

  // Clear golden-ochre inlaid lane divider channels (between left/center and center/right)
  const roadWidth = 8.6;
  const laneWidth = 2.55;
  const divX1 = ((roadWidth * 0.5 - laneWidth * 0.5) / roadWidth) * 512;
  const divX2 = ((roadWidth * 0.5 + laneWidth * 0.5) / roadWidth) * 512;

  for (const dx of [divX1, divX2]) {
    rctx.fillStyle = 'rgba(72, 52, 28, 0.52)';
    rctx.fillRect(dx - 8, 0, 16, 512);
    rctx.fillStyle = 'rgba(232, 190, 96, 0.58)';
    rctx.fillRect(dx - 2.5, 0, 5, 512);

    // Subtle carved dashed chevrons inside lane seams
    rctx.fillStyle = 'rgba(255, 232, 168, 0.45)';
    for (let y = 16; y < 512; y += 64) {
      rctx.fillRect(dx - 3, y, 6, 26);
    }

    bctx.fillStyle = '#404040';
    bctx.fillRect(dx - 7, 0, 14, 512);
  }

  // Subtle brighter runner path sheen down the center of each lane
  for (const lx of [divX1 - (divX2 - divX1) * 0.5, 256, divX2 + (divX2 - divX1) * 0.5]) {
    const g = rctx.createLinearGradient(lx - 42, 0, lx + 42, 0);
    g.addColorStop(0, 'rgba(255,245,215,0)');
    g.addColorStop(0.5, 'rgba(255,240,200,0.14)');
    g.addColorStop(1, 'rgba(255,245,215,0)');
    rctx.fillStyle = g;
    rctx.fillRect(lx - 42, 0, 84, 512);
  }

  const roadColor = new THREE.CanvasTexture(roadCanvas);
  roadColor.wrapS = THREE.RepeatWrapping;
  roadColor.wrapT = THREE.RepeatWrapping;
  roadColor.repeat.set(1, 2.2);
  roadColor.colorSpace = THREE.SRGBColorSpace;
  roadColor.anisotropy = aniso;

  const roadBump = new THREE.CanvasTexture(bumpCanvas);
  roadBump.wrapS = THREE.RepeatWrapping;
  roadBump.wrapT = THREE.RepeatWrapping;
  roadBump.repeat.set(1, 2.2);
  roadBump.anisotropy = aniso;

  // 2. Carved Ruin Masonry Stone (pillars, arches, parapets)
  const stoneCanvas = document.createElement('canvas');
  stoneCanvas.width = 256;
  stoneCanvas.height = 256;
  const sctx = stoneCanvas.getContext('2d')!;
  const srand = seededRand(8123);

  sctx.fillStyle = '#a38d69';
  sctx.fillRect(0, 0, 256, 256);

  for (let r = 0; r < 6; r++) {
    const y = r * (256 / 6);
    const h = 256 / 6;
    const cols = 3;
    const off = r % 2 === 0 ? 0 : 42;
    for (let c = -1; c <= cols; c++) {
      const x = c * (256 / cols) + off;
      const w = 256 / cols;
      const delta = Math.floor((srand() - 0.5) * 28);
      sctx.fillStyle = `rgb(${164 + delta},${142 + delta},${105 + delta})`;
      sctx.fillRect(x + 2, y + 2, w - 4, h - 4);
      sctx.strokeStyle = 'rgba(58,46,32,0.52)';
      sctx.lineWidth = 3;
      sctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
    }
  }

  // Carved Mesoamerican geometric frieze band
  sctx.fillStyle = 'rgba(78, 60, 38, 0.35)';
  sctx.fillRect(0, 108, 256, 38);
  sctx.strokeStyle = 'rgba(218, 178, 92, 0.45)';
  sctx.lineWidth = 3;
  for (let x = 8; x < 256; x += 32) {
    sctx.strokeRect(x, 115, 20, 24);
    sctx.strokeRect(x + 5, 120, 10, 14);
  }

  // Moss patches
  for (let i = 0; i < 28; i++) {
    sctx.fillStyle = `rgba(68, 106, 46, ${0.28 + srand() * 0.35})`;
    sctx.beginPath();
    sctx.arc(srand() * 256, srand() * 256, 6 + srand() * 14, 0, Math.PI * 2);
    sctx.fill();
  }

  const stoneColor = new THREE.CanvasTexture(stoneCanvas);
  stoneColor.wrapS = THREE.RepeatWrapping;
  stoneColor.wrapT = THREE.RepeatWrapping;
  stoneColor.colorSpace = THREE.SRGBColorSpace;
  stoneColor.anisotropy = aniso;

  // 3. Weathered Jungle Bark / Fallen Log Texture
  const woodCanvas = document.createElement('canvas');
  woodCanvas.width = 256;
  woodCanvas.height = 256;
  const wctx = woodCanvas.getContext('2d')!;
  const wrand = seededRand(1291);
  wctx.fillStyle = '#624129';
  wctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 80; i++) {
    const x = wrand() * 256;
    const w = 2 + wrand() * 6;
    wctx.fillStyle = wrand() > 0.5 ? 'rgba(42,26,14,0.45)' : 'rgba(118,80,48,0.36)';
    wctx.fillRect(x, 0, w, 256);
  }
  for (let i = 0; i < 18; i++) {
    wctx.fillStyle = 'rgba(72,112,48,0.5)';
    wctx.beginPath();
    wctx.arc(wrand() * 256, wrand() * 256, 8 + wrand() * 12, 0, Math.PI * 2);
    wctx.fill();
  }
  const woodColor = new THREE.CanvasTexture(woodCanvas);
  woodColor.wrapS = THREE.RepeatWrapping;
  woodColor.wrapT = THREE.RepeatWrapping;
  woodColor.colorSpace = THREE.SRGBColorSpace;
  woodColor.anisotropy = aniso;

  // 4. Soft Radial Contact Shadow Texture
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 128;
  shadowCanvas.height = 128;
  const shctx = shadowCanvas.getContext('2d')!;
  const shGrad = shctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  shGrad.addColorStop(0, 'rgba(20, 14, 6, 0.72)');
  shGrad.addColorStop(0.55, 'rgba(20, 14, 6, 0.34)');
  shGrad.addColorStop(1, 'rgba(20, 14, 6, 0)');
  shctx.fillStyle = shGrad;
  shctx.fillRect(0, 0, 128, 128);
  const shadowTex = new THREE.CanvasTexture(shadowCanvas);

  // 5. Golden-Hour Tropical Sky Gradient Backdrop
  const skyCanvas = document.createElement('canvas');
  skyCanvas.width = 64;
  skyCanvas.height = 512;
  const skctx = skyCanvas.getContext('2d')!;
  const skyGrad = skctx.createLinearGradient(0, 0, 0, 512);
  skyGrad.addColorStop(0.0, '#1e5b78');
  skyGrad.addColorStop(0.28, '#4f96a6');
  skyGrad.addColorStop(0.54, '#e3be84');
  skyGrad.addColorStop(0.7, '#f2cc7c');
  skyGrad.addColorStop(0.84, '#d99e57');
  skyGrad.addColorStop(1.0, '#6a5b3e');
  skctx.fillStyle = skyGrad;
  skctx.fillRect(0, 0, 64, 512);
  const skyTex = new THREE.CanvasTexture(skyCanvas);
  skyTex.colorSpace = THREE.SRGBColorSpace;

  return {
    roadColor,
    roadBump,
    stoneColor,
    woodColor,
    shadowTex,
    skyTex,
    dispose: () => {
      roadColor.dispose();
      roadBump.dispose();
      stoneColor.dispose();
      woodColor.dispose();
      shadowTex.dispose();
      skyTex.dispose();
    },
  };
}
