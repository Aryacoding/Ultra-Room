import * as THREE from 'three';

export const SUIT_META = [
  { symbol: '♠', color: '#181c24', name: 'S' },
  { symbol: '♥', color: '#c92a2a', name: 'H' },
  { symbol: '♦', color: '#c92a2a', name: 'D' },
  { symbol: '♣', color: '#181c24', name: 'C' },
];

export function rankLabel(r) {
  if (r === 14) return 'A';
  if (r === 13) return 'K';
  if (r === 12) return 'Q';
  if (r === 11) return 'J';
  return String(r);
}

export function formatCardText(card) {
  if (!card) return '';
  const suit = SUIT_META[card.s];
  return `${rankLabel(card.r)}${suit ? suit.symbol : ''}`;
}

const frontCache = new Map();
let backCache = null;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function createCardFrontTexture(card) {
  const key = `${card.r}-${card.s}`;
  if (frontCache.has(key)) return frontCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 224;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#fcfbf7';
  roundRect(ctx, 2, 2, 156, 220, 14);
  ctx.fill();
  ctx.strokeStyle = '#cbd2d9';
  ctx.lineWidth = 4;
  ctx.stroke();

  const suit = SUIT_META[card.s] || SUIT_META[0];
  const rText = rankLabel(card.r);
  ctx.fillStyle = suit.color;

  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(rText, 14, 12);
  ctx.font = '28px system-ui, sans-serif';
  ctx.fillText(suit.symbol, 16, 48);

  ctx.font = '68px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(suit.symbol, 80, 114);

  ctx.save();
  ctx.translate(160, 224);
  ctx.rotate(Math.PI);
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(rText, 14, 12);
  ctx.font = '28px system-ui, sans-serif';
  ctx.fillText(suit.symbol, 16, 48);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  frontCache.set(key, tex);
  return tex;
}

export function createCardBackTexture() {
  if (backCache) return backCache;

  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 224;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#f8f8f4';
  roundRect(ctx, 2, 2, 156, 220, 14);
  ctx.fill();

  ctx.fillStyle = '#991b1b';
  roundRect(ctx, 12, 12, 136, 200, 10);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 2;
  for (let i = -200; i < 360; i += 16) {
    ctx.beginPath();
    ctx.moveTo(14, i);
    ctx.lineTo(146, i + 132);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(146, i);
    ctx.lineTo(14, i + 132);
    ctx.stroke();
  }

  ctx.strokeStyle = '#fde68a';
  ctx.lineWidth = 4;
  roundRect(ctx, 22, 22, 116, 180, 6);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  backCache = tex;
  return tex;
}