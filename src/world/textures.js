import * as THREE from 'three';

function mulberry32(seed) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return { canvas, ctx: canvas.getContext('2d') };
}

// Variasi tekstur cat/roller sangat halus agar permukaan bersih tapi tidak flat
function addSubtleGrain(ctx, w, h, rng, count, colors, minR, maxR, alpha = 0.03) {
  for (let i = 0; i < count; i++) {
    const x = rng() * w;
    const y = rng() * h;
    const r = minR + rng() * (maxR - minR);
    const col = colors[Math.floor(rng() * colors.length)];
    const grad = ctx.createRadialGradient(x, y, r * 0.1, x, y, r);
    grad.addColorStop(0, col);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save();
    ctx.globalAlpha = alpha * (0.5 + rng() * 0.5);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function toTexture(canvas, repeatX = 1, repeatY = 1, offsetX = 0, offsetY = 0) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.offset.set(offsetX, offsetY);
  tex.anisotropy = 4;
  return tex;
}

// 1. Dinding hijau bersih (tanpa bercak lembab/jamur)
export function createGreenWallTexture(seed = 101, repeatX = 1, darker = false) {
  const { canvas, ctx } = makeCanvas(512, 512);
  const rng = mulberry32(seed);

  ctx.fillStyle = darker ? '#568d34' : '#71aa48';
  ctx.fillRect(0, 0, 512, 512);

  addSubtleGrain(
    ctx,
    512,
    512,
    rng,
    90,
    darker ? ['#4e822e', '#60993b'] : ['#69a042', '#79b250'],
    30,
    95,
    0.045
  );

  return toTexture(canvas, repeatX, 1);
}

// 2. Plafon bersih rata (Ruang 2)
export function createCeilingTexture() {
  const { canvas, ctx } = makeCanvas(512, 512);
  const rng = mulberry32(202);

  ctx.fillStyle = '#dfe2dc';
  ctx.fillRect(0, 0, 512, 512);

  addSubtleGrain(ctx, 512, 512, rng, 55, ['#d5d8d2', '#e7eae5'], 40, 110, 0.035);
  return toTexture(canvas, 1, 1);
}

// 3. Keramik lantai putih bersih dengan nat rapi
export function createFloorTileTexture(repeatX, repeatY, offsetX = 0, offsetY = 0) {
  const { canvas, ctx } = makeCanvas(256, 256);

  ctx.fillStyle = '#eceee9';
  ctx.fillRect(0, 0, 256, 256);

  // Highlight bevel tipis agar tiap kotak keramik terlihat jelas saat dihitung
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.lineWidth = 2;
  ctx.strokeRect(5, 5, 246, 246);

  // Garis nat keramik abu-abu bersih
  ctx.strokeStyle = '#9aa098';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 252, 252);

  return toTexture(canvas, repeatX, repeatY, offsetX, offsetY);
}

// 4. Sekat triplek Ruang 1 bersih (atas kuning krem, bawah cokelat tua)
export function createPartitionFrontTexture() {
  const { canvas, ctx } = makeCanvas(512, 512);
  const rng = mulberry32(505);

  // Bagian atas: kuning krem bersih
  ctx.fillStyle = '#eedb8c';
  ctx.fillRect(0, 0, 512, 290);
  addSubtleGrain(ctx, 512, 290, rng, 50, ['#e5d182', '#f4e398'], 35, 95, 0.035);

  // Bagian bawah: triplek cokelat hangat bersih
  ctx.fillStyle = '#945e43';
  ctx.fillRect(0, 290, 512, 222);

  // Serat kayu halus bersih
  ctx.strokeStyle = 'rgba(65,34,18,0.08)';
  ctx.lineWidth = 1.2;
  for (let y = 294; y < 512; y += 5) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  // Sambungan vertikal triplek tipis & rapi
  ctx.strokeStyle = 'rgba(72,56,36,0.22)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(190, 0);
  ctx.lineTo(190, 512);
  ctx.moveTo(395, 0);
  ctx.lineTo(395, 290);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 5. Kayu rangka kaso bersih
export function createWoodPlankTexture(baseColor = '#8d5832', seed = 606) {
  const { canvas, ctx } = makeCanvas(256, 256);
  const rng = mulberry32(seed);

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 65; i++) {
    ctx.strokeStyle = rng() > 0.5 ? 'rgba(58,30,14,0.1)' : 'rgba(185,125,78,0.1)';
    ctx.lineWidth = 1 + rng() * 2;
    const y = rng() * 256;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(85, y + (rng() - 0.5) * 8, 170, y + (rng() - 0.5) * 8, 256, y);
    ctx.stroke();
  }

  return toTexture(canvas, 1, 1);
}

// 6. Pintu kayu 6 panel cokelat bersih (tanpa bercak cat terkelupas)
export function createWoodDoorTexture(seed = 707) {
  const { canvas, ctx } = makeCanvas(256, 512);
  const rng = mulberry32(seed);

  ctx.fillStyle = '#4e3023';
  ctx.fillRect(0, 0, 256, 512);

  for (let i = 0; i < 90; i++) {
    const x = rng() * 256;
    ctx.strokeStyle = rng() > 0.5 ? 'rgba(34,18,12,0.12)' : 'rgba(115,74,52,0.12)';
    ctx.lineWidth = 1 + rng() * 1.5;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }

  const drawPanel = (px, py, pw, ph) => {
    ctx.fillStyle = '#3e251a';
    ctx.fillRect(px, py, pw, ph);
    ctx.fillStyle = '#5a3829';
    ctx.fillRect(px + 8, py + 8, pw - 16, ph - 16);
    ctx.strokeStyle = 'rgba(255,235,215,0.12)';
    ctx.lineWidth = 2;
    ctx.strokeRect(px + 2, py + 2, pw - 4, ph - 4);
  };

  for (const cx of [24, 140]) {
    for (const [ry, rh] of [[28, 130], [186, 130], [344, 134]]) {
      drawPanel(cx, ry, 92, rh);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 7. Keramik kamar mandi 25x25cm motif lingkaran bersih
export function createBathroomTileTexture(repeatX, repeatY) {
  const { canvas, ctx } = makeCanvas(256, 256);

  ctx.fillStyle = '#d4d0c3';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(150,146,134,0.55)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(128, 128, 92, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(160,156,144,0.45)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(128, 128, 62, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(142,138,126,0.45)';
  ctx.lineWidth = 4;
  for (const [cx, cy] of [[0, 0], [256, 0], [0, 256], [256, 256]]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 48, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.strokeStyle = '#8b877a';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 252, 252);

  return toTexture(canvas, repeatX, repeatY);
}

// 8. Dinding dapur kuning bersih (tanpa mengelupas, lembab, atau coretan)
export function createKitchenYellowTexture(seed = 909) {
  const { canvas, ctx } = makeCanvas(512, 512);
  const rng = mulberry32(seed);

  ctx.fillStyle = '#d9bc4a';
  ctx.fillRect(0, 0, 512, 512);

  addSubtleGrain(ctx, 512, 512, rng, 70, ['#cfaf3f', '#e1c556'], 35, 95, 0.04);
  return toTexture(canvas, 1, 1);
}

// 9. Tembok beton halaman belakang bersih rata
export function createConcreteWallTexture(seed = 1010) {
  const { canvas, ctx } = makeCanvas(512, 512);
  const rng = mulberry32(seed);

  ctx.fillStyle = '#bebbb0';
  ctx.fillRect(0, 0, 512, 512);

  addSubtleGrain(ctx, 512, 512, rng, 85, ['#b3b0a5', '#c8c5ba'], 30, 95, 0.045);
  return toTexture(canvas, 1, 1);
}

// 10. Lantai semen halaman belakang bersih
export function createBackyardFloorTexture() {
  const { canvas, ctx } = makeCanvas(512, 512);
  const rng = mulberry32(1111);

  ctx.fillStyle = '#b4b1a7';
  ctx.fillRect(0, 0, 512, 512);

  addSubtleGrain(ctx, 512, 512, rng, 95, ['#aaa79d', '#bebbb1'], 28, 90, 0.045);
  return toTexture(canvas, 1, 1);
}

// 11. Pagar seng bergelombang merah bersih (tanpa karat/kotoran)
export function createZincFenceTexture() {
  const { canvas, ctx } = makeCanvas(512, 512);

  const stripes = 28;
  const sw = 512 / stripes;
  for (let i = 0; i < stripes; i++) {
    const grad = ctx.createLinearGradient(i * sw, 0, (i + 1) * sw, 0);
    grad.addColorStop(0, '#72211e');
    grad.addColorStop(0.35, '#9f3430');
    grad.addColorStop(0.55, '#b13e39');
    grad.addColorStop(1, '#5e1a18');
    ctx.fillStyle = grad;
    ctx.fillRect(i * sw, 0, sw + 1, 512);
  }

  return toTexture(canvas, 1, 1);
}