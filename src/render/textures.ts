import { Texture } from 'pixi.js';
import type { Special } from '../core/types';

export interface Palette {
  base: string;
  light: string;
  dark: string;
  glow: string;
}

/**
 * Шесть стихий-самоцветов Эфира: огонь (рубин), вода (капля), жизнь (лист),
 * гроза (молния), стужа (снежинка), эфир (аметист). Одна тема — дары стихий,
 * у каждой фишки свой цвет и свой силуэт.
 */
export const TOKEN_PALETTE: Palette[] = [
  { base: '#ff4d6d', light: '#ffc2cf', dark: '#9f1239', glow: 'rgba(255,77,109,0.9)' }, // рубин — огонь
  { base: '#38bdf8', light: '#bae6fd', dark: '#075985', glow: 'rgba(56,189,248,0.9)' }, // капля — вода
  { base: '#34d399', light: '#a7f3d0', dark: '#065f46', glow: 'rgba(52,211,153,0.9)' }, // лист — жизнь
  { base: '#fbbf24', light: '#fde68a', dark: '#92400e', glow: 'rgba(251,191,36,0.9)' }, // молния — гроза
  { base: '#c7d2fe', light: '#f5f7ff', dark: '#6366f1', glow: 'rgba(199,210,254,0.95)' }, // снежинка — стужа
  { base: '#c084fc', light: '#f0d9ff', dark: '#6b21a8', glow: 'rgba(192,132,252,0.9)' }, // аметист — эфир
];

export interface TokenTextures {
  base: Texture[];
  badges: Record<Special, Texture | null>;
  particle: Texture;
  sparkle: Texture;
  colorblind: boolean;
}

const SIZE = 160;
const BADGE = 128;

function makeCanvas(size: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D is not available');
  return { canvas, ctx };
}

function radial(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, p: Palette): CanvasGradient {
  const g = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.1, cx, cy, r);
  g.addColorStop(0, p.light);
  g.addColorStop(0.45, p.base);
  g.addColorStop(1, p.dark);
  return g;
}

function glow(ctx: CanvasRenderingContext2D, color: string, blur: number): void {
  ctx.shadowColor = color;
  ctx.shadowBlur = blur;
}

function highlight(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, rot = -0.5): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.42)';
  ctx.fill();
  ctx.restore();
}

function paintRuby(ctx: CanvasRenderingContext2D, p: Palette): void {
  const pts: [number, number][] = [
    [80, 18],
    [122, 52],
    [110, 122],
    [50, 122],
    [38, 52],
  ];
  glow(ctx, p.glow, 18);
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.closePath();
  ctx.fillStyle = radial(ctx, 80, 72, 70, p);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(20,10,40,0.55)';
  ctx.lineWidth = 4;
  ctx.stroke();
  // facets
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(80, 18);
  ctx.lineTo(70, 72);
  ctx.lineTo(38, 52);
  ctx.moveTo(70, 72);
  ctx.lineTo(122, 52);
  ctx.moveTo(70, 72);
  ctx.lineTo(76, 122);
  ctx.stroke();
  highlight(ctx, 62, 48, 16, 8, -0.6);
}

function paintDrop(ctx: CanvasRenderingContext2D, p: Palette): void {
  glow(ctx, p.glow, 18);
  ctx.beginPath();
  ctx.moveTo(80, 14);
  ctx.bezierCurveTo(112, 52, 132, 82, 132, 104);
  ctx.arc(80, 104, 52, 0, Math.PI, false);
  ctx.bezierCurveTo(28, 82, 48, 52, 80, 14);
  ctx.closePath();
  ctx.fillStyle = radial(ctx, 80, 96, 78, p);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(10,30,60,0.55)';
  ctx.lineWidth = 4;
  ctx.stroke();
  highlight(ctx, 62, 92, 13, 20, 0.35);
  ctx.beginPath();
  ctx.arc(98, 112, 8, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.fill();
}

function paintLeaf(ctx: CanvasRenderingContext2D, p: Palette): void {
  glow(ctx, p.glow, 18);
  ctx.beginPath();
  ctx.moveTo(26, 132);
  ctx.bezierCurveTo(20, 78, 58, 30, 132, 24);
  ctx.bezierCurveTo(138, 98, 92, 136, 26, 132);
  ctx.closePath();
  ctx.fillStyle = radial(ctx, 76, 78, 82, p);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(6,50,35,0.55)';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(34, 124);
  ctx.quadraticCurveTo(78, 84, 122, 36);
  ctx.moveTo(62, 96);
  ctx.lineTo(60, 66);
  ctx.moveTo(84, 74);
  ctx.lineTo(108, 74);
  ctx.stroke();
  highlight(ctx, 56, 58, 12, 7, -0.8);
}

function paintBolt(ctx: CanvasRenderingContext2D, p: Palette): void {
  const pts: [number, number][] = [
    [100, 8],
    [26, 94],
    [66, 94],
    [52, 152],
    [134, 58],
    [92, 58],
  ];
  glow(ctx, p.glow, 18);
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.closePath();
  const g = ctx.createLinearGradient(40, 10, 120, 150);
  g.addColorStop(0, p.light);
  g.addColorStop(0.45, p.base);
  g.addColorStop(1, p.dark);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(70,35,0,0.65)';
  ctx.lineWidth = 5;
  ctx.stroke();
  // bright facet edges, like the other gemstones
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(96, 20);
  ctx.lineTo(72, 64);
  ctx.lineTo(88, 66);
  ctx.moveTo(66, 104);
  ctx.lineTo(60, 136);
  ctx.stroke();
  highlight(ctx, 58, 74, 10, 5, -0.9);
}

function paintSnow(ctx: CanvasRenderingContext2D, p: Palette): void {
  glow(ctx, p.glow, 18);
  ctx.save();
  ctx.translate(80, 80);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const arms = (style: string | CanvasGradient, width: number): void => {
    ctx.strokeStyle = style;
    ctx.lineWidth = width;
    for (let i = 0; i < 6; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 3);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -64);
      ctx.moveTo(0, -42);
      ctx.lineTo(-19, -60);
      ctx.moveTo(0, -42);
      ctx.lineTo(19, -60);
      ctx.moveTo(0, -25);
      ctx.lineTo(-12, -38);
      ctx.moveTo(0, -25);
      ctx.lineTo(12, -38);
      ctx.stroke();
      ctx.restore();
    }
  };
  // dark rim first, then the icy fill on top: the crystal stays readable on any background
  arms('rgba(43,45,125,0.7)', 16);
  ctx.shadowBlur = 0;
  const g = ctx.createRadialGradient(-16, -20, 4, 0, 0, 70);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.45, p.base);
  g.addColorStop(1, p.dark);
  arms(g, 10);
  ctx.beginPath();
  ctx.arc(0, 0, 15, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = 'rgba(43,45,125,0.75)';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 - Math.PI / 6;
    const x = Math.cos(a) * 8;
    const y = Math.sin(a) * 8;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = p.base;
  ctx.fill();
  ctx.restore();
}

function paintAmethyst(ctx: CanvasRenderingContext2D, p: Palette): void {
  const pts: [number, number][] = [
    [80, 10],
    [118, 52],
    [104, 148],
    [56, 148],
    [42, 52],
  ];
  glow(ctx, p.glow, 18);
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.closePath();
  ctx.fillStyle = radial(ctx, 80, 78, 82, p);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(35,10,60,0.6)';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(80, 10);
  ctx.lineTo(72, 60);
  ctx.lineTo(42, 52);
  ctx.moveTo(72, 60);
  ctx.lineTo(118, 52);
  ctx.moveTo(72, 60);
  ctx.lineTo(80, 148);
  ctx.moveTo(72, 60);
  ctx.lineTo(56, 148);
  ctx.stroke();
  highlight(ctx, 64, 46, 9, 22, 0.25);
}

const PAINTERS = [paintRuby, paintDrop, paintLeaf, paintBolt, paintSnow, paintAmethyst];

function drawBase(color: number, colorblind: boolean): HTMLCanvasElement {
  const p = TOKEN_PALETTE[color] ?? TOKEN_PALETTE[0]!;
  const { canvas, ctx } = makeCanvas(SIZE);
  (PAINTERS[color] ?? paintRuby)(ctx, p);
  if (colorblind) {
    // High-contrast ring plus one white pip per colour for colour-blind players.
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(80, 80, 66, 0, Math.PI * 2);
    ctx.stroke();
    const pips = color + 1;
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = 'rgba(15,10,40,0.9)';
    ctx.lineWidth = 2;
    for (let i = 0; i < pips; i++) {
      const x = 80 + (i - (pips - 1) / 2) * 13;
      ctx.beginPath();
      ctx.arc(x, 142, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }
  return canvas;
}

/** Dark round backplate with a bright rim: the same frame for every bonus emblem. */
function badgePlate(ctx: CanvasRenderingContext2D, rim: string, glowColor: string): void {
  const c = BADGE / 2;
  ctx.save();
  ctx.shadowColor = glowColor;
  ctx.shadowBlur = 16;
  const pg = ctx.createRadialGradient(c, c, 4, c, c, 60);
  pg.addColorStop(0, 'rgba(16,10,48,0.88)');
  pg.addColorStop(0.7, 'rgba(16,10,48,0.72)');
  pg.addColorStop(1, 'rgba(16,10,48,0)');
  ctx.beginPath();
  ctx.arc(c, c, 60, 0, Math.PI * 2);
  ctx.fillStyle = pg;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.beginPath();
  ctx.arc(c, c, 52, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(c, c, 48, 0, Math.PI * 2);
  ctx.strokeStyle = rim;
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.restore();
}

function drawRocket(ctx: CanvasRenderingContext2D): void {
  const c = BADGE / 2;
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  // flame
  glow(ctx, 'rgba(255,150,40,0.95)', 14);
  ctx.beginPath();
  ctx.moveTo(4, c);
  ctx.lineTo(36, c - 22);
  ctx.lineTo(28, c);
  ctx.lineTo(36, c + 22);
  ctx.closePath();
  ctx.fillStyle = '#fb923c';
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(14, c);
  ctx.lineTo(36, c - 11);
  ctx.lineTo(31, c);
  ctx.lineTo(36, c + 11);
  ctx.closePath();
  ctx.fillStyle = '#fde047';
  ctx.fill();
  ctx.shadowBlur = 0;
  // fins
  ctx.beginPath();
  ctx.moveTo(40, c - 24);
  ctx.lineTo(20, c - 48);
  ctx.lineTo(70, c - 26);
  ctx.closePath();
  ctx.moveTo(40, c + 24);
  ctx.lineTo(20, c + 48);
  ctx.lineTo(70, c + 26);
  ctx.closePath();
  ctx.fillStyle = '#ef4444';
  ctx.fill();
  ctx.strokeStyle = 'rgba(127,29,29,0.9)';
  ctx.lineWidth = 4.5;
  ctx.stroke();
  // nose cone
  ctx.beginPath();
  ctx.moveTo(84, c - 26);
  ctx.lineTo(124, c);
  ctx.lineTo(84, c + 26);
  ctx.closePath();
  ctx.fillStyle = '#f87171';
  ctx.fill();
  ctx.stroke();
  // body
  ctx.beginPath();
  ctx.roundRect(26, c - 26, 60, 52, 22);
  const bg = ctx.createLinearGradient(0, c - 26, 0, c + 26);
  bg.addColorStop(0, '#fff7c2');
  bg.addColorStop(0.5, '#fbbf24');
  bg.addColorStop(1, '#f59e0b');
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,53,15,0.95)';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(32, c - 20, 48, 40, 17);
  ctx.stroke();
  // porthole
  ctx.beginPath();
  ctx.arc(64, c, 15, 0, Math.PI * 2);
  ctx.fillStyle = '#38bdf8';
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(59, c - 5, 5, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fill();
  ctx.restore();
}

function drawBomb(ctx: CanvasRenderingContext2D): void {
  const c = BADGE / 2;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  glow(ctx, 'rgba(251,191,36,0.95)', 14);
  const bg = ctx.createRadialGradient(c - 16, c - 26, 4, c, c + 10, 58);
  bg.addColorStop(0, '#94a3b8');
  bg.addColorStop(0.5, '#1e293b');
  bg.addColorStop(1, '#020617');
  ctx.beginPath();
  ctx.arc(c, c + 10, 42, 0, Math.PI * 2);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 6;
  ctx.stroke();
  // cap
  ctx.beginPath();
  ctx.roundRect(c - 13, c - 40, 26, 16, 6);
  ctx.fillStyle = '#64748b';
  ctx.fill();
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 4;
  ctx.stroke();
  // fuse
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(c, c - 38);
  ctx.quadraticCurveTo(c + 18, c - 58, c + 36, c - 48);
  ctx.stroke();
  // spark
  glow(ctx, 'rgba(253,224,71,1)', 16);
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 6 : 17;
    const a = (i * Math.PI) / 5;
    const x = c + 36 + Math.cos(a) * r;
    const y = c - 48 + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = '#fde047';
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.beginPath();
  ctx.arc(c + 36, c - 48, 5, 0, Math.PI * 2);
  ctx.fillStyle = '#fffbe6';
  ctx.fill();
  highlight(ctx, c - 16, c - 6, 12, 7, -0.7);
  ctx.restore();
}

function drawDragon(ctx: CanvasRenderingContext2D): void {
  const c = BADGE / 2;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const wing = (side: number): void => {
    ctx.save();
    ctx.translate(c, c + 16);
    ctx.scale(side, 1);
    glow(ctx, 'rgba(253,224,71,0.9)', 12);
    ctx.beginPath();
    ctx.moveTo(4, 2);
    ctx.quadraticCurveTo(24, -46, 60, -42);
    ctx.quadraticCurveTo(48, -24, 54, -4);
    ctx.quadraticCurveTo(34, -8, 26, 10);
    ctx.closePath();
    ctx.fillStyle = '#fde68a';
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(146,64,14,0.95)';
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.quadraticCurveTo(30, -22, 48, -30);
    ctx.strokeStyle = 'rgba(251,191,36,0.9)';
    ctx.lineWidth = 3.5;
    ctx.stroke();
    ctx.restore();
  };
  wing(-1);
  wing(1);
  // body and belly
  ctx.beginPath();
  ctx.ellipse(c, c + 38, 18, 20, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#f59e0b';
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,53,15,0.95)';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(c, c + 42, 9, 12, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#fef3c7';
  ctx.fill();
  // head
  ctx.beginPath();
  ctx.arc(c, c + 8, 19, 0, Math.PI * 2);
  ctx.fillStyle = '#fde68a';
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,53,15,0.95)';
  ctx.lineWidth = 5;
  ctx.stroke();
  // horns
  ctx.strokeStyle = '#b45309';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(c - 11, c - 6);
  ctx.lineTo(c - 20, c - 24);
  ctx.moveTo(c + 11, c - 6);
  ctx.lineTo(c + 20, c - 24);
  ctx.stroke();
  // eyes and smile
  ctx.fillStyle = '#1e1b4b';
  ctx.beginPath();
  ctx.arc(c - 7, c + 5, 4.2, 0, Math.PI * 2);
  ctx.arc(c + 7, c + 5, 4.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(c - 8.3, c + 3.6, 1.6, 0, Math.PI * 2);
  ctx.arc(c + 5.7, c + 3.6, 1.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,53,15,0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(c, c + 13, 6, 0.2, Math.PI - 0.2);
  ctx.stroke();
  ctx.restore();
}

function drawSphere(ctx: CanvasRenderingContext2D): void {
  const c = BADGE / 2;
  ctx.save();
  glow(ctx, 'rgba(255,255,255,0.9)', 14);
  ctx.beginPath();
  ctx.arc(c, c, 50, 0, Math.PI * 2);
  const bg = ctx.createRadialGradient(c - 16, c - 18, 6, c, c, 52);
  bg.addColorStop(0, '#c7d2fe');
  bg.addColorStop(0.5, '#6366f1');
  bg.addColorStop(1, '#1e1b4b');
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,255,255,0.95)';
  ctx.lineWidth = 4;
  ctx.stroke();
  const colors = ['#ff4d6d', '#fbbf24', '#34d399', '#38bdf8', '#6366f1', '#c084fc'];
  ctx.lineWidth = 12;
  colors.forEach((col, i) => {
    ctx.strokeStyle = col;
    ctx.beginPath();
    ctx.arc(c, c, 38, (i * Math.PI) / 3 - Math.PI / 2 + 0.08, ((i + 1) * Math.PI) / 3 - Math.PI / 2 - 0.08);
    ctx.stroke();
  });
  glow(ctx, 'rgba(255,255,255,1)', 12);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 ? 8 : 24;
    const a = (i * Math.PI) / 4;
    const x = c + Math.cos(a) * r;
    const y = c + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(c, c, 44, Math.PI * 1.05, Math.PI * 1.35);
  ctx.stroke();
  ctx.restore();
}

function badgeCanvas(kind: Exclude<Special, 'none'>): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(BADGE);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  switch (kind) {
    case 'rocketH':
      badgePlate(ctx, '#ffe082', 'rgba(255,220,120,0.8)');
      drawRocket(ctx);
      break;
    case 'rocketV':
      badgePlate(ctx, '#ffe082', 'rgba(255,220,120,0.8)');
      ctx.translate(BADGE / 2, BADGE / 2);
      ctx.rotate(Math.PI / 2);
      ctx.translate(-BADGE / 2, -BADGE / 2);
      drawRocket(ctx);
      break;
    case 'bomb':
      badgePlate(ctx, '#ffe082', 'rgba(255,220,120,0.8)');
      drawBomb(ctx);
      break;
    case 'dragon':
      badgePlate(ctx, '#ffe082', 'rgba(255,220,120,0.8)');
      drawDragon(ctx);
      break;
    case 'sphere':
      badgePlate(ctx, '#c084fc', 'rgba(200,160,255,0.85)');
      drawSphere(ctx);
      break;
  }
  return canvas;
}

function particleCanvas(): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(32);
  const g = ctx.createRadialGradient(16, 16, 1, 16, 16, 15);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.4, 'rgba(255,255,255,0.85)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 32, 32);
  return canvas;
}

function sparkleCanvas(): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(48);
  ctx.translate(24, 24);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? 22 : 6;
    const a = (i * Math.PI) / 4;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  return canvas;
}

let cached: TokenTextures | null = null;

export function getTokenTextures(colorblind: boolean): TokenTextures {
  if (cached && cached.colorblind === colorblind) return cached;
  if (cached) destroyTokenTextures(cached);
  const base = TOKEN_PALETTE.map((_, i) => Texture.from(drawBase(i, colorblind)));
  const badges: Record<Special, Texture | null> = {
    none: null,
    rocketH: Texture.from(badgeCanvas('rocketH')),
    rocketV: Texture.from(badgeCanvas('rocketV')),
    bomb: Texture.from(badgeCanvas('bomb')),
    dragon: Texture.from(badgeCanvas('dragon')),
    sphere: Texture.from(badgeCanvas('sphere')),
  };
  cached = {
    base,
    badges,
    particle: Texture.from(particleCanvas()),
    sparkle: Texture.from(sparkleCanvas()),
    colorblind,
  };
  return cached;
}

export function destroyTokenTextures(textures: TokenTextures): void {
  for (const t of textures.base) t.destroy(true);
  for (const t of Object.values(textures.badges)) t?.destroy(true);
  textures.particle.destroy(true);
  textures.sparkle.destroy(true);
  if (cached === textures) cached = null;
}
