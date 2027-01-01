import { Texture } from 'pixi.js';
import { BLOCKER_KINDS, type BlockerKind, type Special } from '../core/types';

export interface Palette {
  base: string;
  light: string;
  dark: string;
  glow: string;
}

export interface IslandTheme {
  id: string;
  accent: string;
  accentSoft: string;
  metal: string;
  shadow: string;
}

/**
 * Небольшие тематические вариации не меняют читаемость фишек, а добавляют
 * острову собственный материал: мох, воду, янтарь, лунный иней и т.д.
 * Один и тот же набор форм поэтому выглядит по-разному на разных островах.
 */
export const ISLAND_THEMES: IslandTheme[] = [
  { id: 'emerald', accent: '#34d399', accentSoft: '#a7f3d0', metal: '#d7ffe9', shadow: '#064e3b' },
  { id: 'azure', accent: '#38bdf8', accentSoft: '#bae6fd', metal: '#dff7ff', shadow: '#075985' },
  { id: 'sun', accent: '#fbbf24', accentSoft: '#fde68a', metal: '#fff4c2', shadow: '#92400e' },
  { id: 'lunar', accent: '#a5b4fc', accentSoft: '#e0e7ff', metal: '#f5f7ff', shadow: '#3730a3' },
  { id: 'amethyst', accent: '#c084fc', accentSoft: '#f0d9ff', metal: '#fff0ff', shadow: '#6b21a8' },
  { id: 'wind', accent: '#6ee7b7', accentSoft: '#d1fae5', metal: '#ecfff8', shadow: '#166534' },
  { id: 'forge', accent: '#fb7185', accentSoft: '#fecdd3', metal: '#fff1f2', shadow: '#9f1239' },
  { id: 'crystal', accent: '#67e8f9', accentSoft: '#cffafe', metal: '#effcff', shadow: '#155e75' },
  { id: 'ruins', accent: '#a5b4fc', accentSoft: '#e0e7ff', metal: '#f1f0ff', shadow: '#4338ca' },
  { id: 'heart', accent: '#facc15', accentSoft: '#fef08a', metal: '#fffde0', shadow: '#a16207' },
];

export function islandTheme(islandId: number): IslandTheme {
  return ISLAND_THEMES[Math.max(0, Math.min(ISLAND_THEMES.length - 1, Math.floor(islandId) - 1))]!;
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
  /** Блокеры по виду; индекс в массиве — прочность минус один. */
  blockers: Record<BlockerKind, Texture[]>;
  /** Лёд: индекс — число слоёв минус один. */
  ice: Texture[];
  /** Цепи: индекс — число слоёв минус один. */
  chain: Texture[];
  fog: Texture;
  dark: Texture;
  artifact: Texture;
  key: Texture;
  /** Перегрев: индекс — число слоёв минус один. */
  heat: Texture[];
  themeId: string;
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
  ctx.lineJoin = 'round';
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.closePath();
  ctx.fillStyle = radial(ctx, 80, 72, 70, p);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(20,10,40,0.55)';
  ctx.lineWidth = 4;
  ctx.stroke();
  // The carved silhouette is the rune; keep the face smooth and easy to read.
  highlight(ctx, 62, 48, 16, 8, -0.6);
}

function paintDrop(ctx: CanvasRenderingContext2D, p: Palette): void {
  ctx.lineJoin = 'round';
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
  ctx.lineJoin = 'round';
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
  ctx.lineWidth = 5;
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
  ctx.lineJoin = 'round';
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
  // Preserve the sharp lightning silhouette, but leave its enamel face uncluttered.
  highlight(ctx, 58, 74, 10, 5, -0.9);
}

function paintSnow(ctx: CanvasRenderingContext2D, p: Palette): void {
  ctx.lineJoin = 'round';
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
  ctx.lineJoin = 'round';
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.closePath();
  ctx.fillStyle = radial(ctx, 80, 78, 82, p);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(35,10,60,0.6)';
  ctx.lineWidth = 4;
  ctx.stroke();
  // One clean prism silhouette reads better than a web of tiny facets at phone size.
  highlight(ctx, 64, 46, 9, 22, 0.25);
}

const PAINTERS = [paintRuby, paintDrop, paintLeaf, paintBolt, paintSnow, paintAmethyst];

function drawBase(color: number, colorblind: boolean): HTMLCanvasElement {
  const p = TOKEN_PALETTE[color] ?? TOKEN_PALETTE[0]!;
  const { canvas, ctx } = makeCanvas(SIZE);
  const face = makeCanvas(SIZE);
  face.ctx.save();
  if (color === 0) face.ctx.setTransform(1.24, 0, 0, 1.13, -19, -4);
  if (color === 1) face.ctx.setTransform(1, 0, 0, 0.92, 0, -1);
  (PAINTERS[color] ?? paintRuby)(face.ctx, p);
  face.ctx.restore();
  finishMaterial(face.ctx, color);
  // A solid lower bevel follows the exact alpha mask, including the snow branches.
  ctx.save();
  ctx.shadowColor = '#060920cc';
  ctx.shadowBlur = 7;
  ctx.shadowOffsetY = 4;
  ctx.drawImage(face.canvas, 2, 6);
  ctx.restore();
  ctx.globalCompositeOperation = 'source-atop';
  ctx.fillStyle = p.dark;
  ctx.fillRect(0, 0, SIZE, SIZE);
  ctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(face.canvas, 0, 0);
  // Серебряная оправа и светящееся ядро: осколок стихии в оправе хранителя.
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  const rim = ctx.createLinearGradient(10, 6, 150, 154);
  rim.addColorStop(0, 'rgba(255,255,255,0.85)');
  rim.addColorStop(0.35, 'rgba(215,225,235,0.45)');
  rim.addColorStop(0.7, 'rgba(140,155,175,0.35)');
  rim.addColorStop(1, 'rgba(255,255,255,0.7)');
  ctx.strokeStyle = rim;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(80, 80, 70, 0, Math.PI * 2);
  ctx.stroke();
  const core = ctx.createRadialGradient(66, 62, 2, 80, 84, 46);
  core.addColorStop(0, 'rgba(255,255,255,0.55)');
  core.addColorStop(0.45, p.glow.replace(/[\d.]+\)$/, '0.28)'));
  core.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = core;
  ctx.fillRect(0, 0, SIZE, SIZE);
  ctx.restore();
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

/** Raised enamel-and-metal medallion shared by the five distinct bonus emblems. */
function badgePlate(ctx: CanvasRenderingContext2D, rim: string, glowColor: string): void {
  const c = BADGE / 2;
  ctx.save();
  ctx.shadowColor = glowColor;
  ctx.shadowBlur = 20;
  const platePath = (): void => {
    ctx.beginPath();
    ctx.moveTo(c, 7);
    ctx.lineTo(109, 20);
    ctx.lineTo(124, 38);
    ctx.lineTo(124, 90);
    ctx.lineTo(108, 108);
    ctx.lineTo(c, 121);
    ctx.lineTo(20, 108);
    ctx.lineTo(4, 90);
    ctx.lineTo(4, 38);
    ctx.lineTo(20, 20);
    ctx.closePath();
  };
  const pg = ctx.createRadialGradient(c, c, 18, c, c, 74);
  pg.addColorStop(0, 'rgba(189,164,255,0.3)');
  pg.addColorStop(0.65, 'rgba(72,49,130,0.22)');
  pg.addColorStop(1, 'rgba(16,10,48,0)');
  ctx.beginPath();
  ctx.arc(c, c, 60, 0, Math.PI * 2);
  ctx.fillStyle = pg;
  ctx.fill();
  ctx.shadowBlur = 0;
  const metal = ctx.createLinearGradient(15, 12, 112, 116);
  metal.addColorStop(0, '#fff9d8');
  metal.addColorStop(0.2, rim);
  metal.addColorStop(0.48, rim === '#ffe082' ? '#9a4518' : '#4c287c');
  metal.addColorStop(0.76, rim);
  metal.addColorStop(1, '#fff3bf');
  platePath();
  ctx.save();
  ctx.translate(0, 4);
  ctx.fillStyle = '#100a2b';
  ctx.fill();
  ctx.restore();
  platePath();
  ctx.lineWidth = 10;
  ctx.strokeStyle = metal;
  ctx.stroke();
  ctx.save();
  ctx.clip();
  const enamel = ctx.createRadialGradient(48, 34, 3, c, c, 72);
  enamel.addColorStop(0, '#62578e');
  enamel.addColorStop(0.48, '#302254');
  enamel.addColorStop(1, '#11112f');
  ctx.fillStyle = enamel;
  ctx.fillRect(0, 0, BADGE, BADGE);
  const core = ctx.createRadialGradient(c - 4, c - 6, 3, c, c, 51);
  core.addColorStop(0, 'rgba(255,250,220,0.52)');
  core.addColorStop(0.3, glowColor);
  core.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.beginPath();
  ctx.arc(c, c, 51, 0, Math.PI * 2);
  ctx.fillStyle = core;
  ctx.fill();
  ctx.globalAlpha = 0.3;
  ctx.beginPath();
  ctx.ellipse(43, 28, 24, 7, -0.62, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.restore();
  ctx.globalAlpha = 1;
  platePath();
  ctx.strokeStyle = 'rgba(255,255,255,0.62)';
  ctx.lineWidth = 2;
  ctx.stroke();
  for (const [x, y] of [[18, 36], [110, 36], [18, 91], [110, 91]] as const) {
    ctx.beginPath();
    ctx.arc(x, y, 3.2, 0, Math.PI * 2);
    ctx.fillStyle = '#fff4c2';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y + 1, 1.3, 0, Math.PI * 2);
    ctx.fillStyle = rim;
    ctx.fill();
  }
  highlight(ctx, 43, 28, 18, 4, -0.7);
  ctx.restore();
}

function drawRocket(ctx: CanvasRenderingContext2D): void {
  // Стрела рассвета: кристаллический луч с оперением-кристаллами. Направление — вправо; вертикальный вариант поворачивает холст.
  const c = BADGE / 2;
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  // trail of light
  glow(ctx, 'rgba(255,210,110,0.95)', 16);
  ctx.beginPath();
  ctx.moveTo(6, c);
  ctx.lineTo(40, c - 10);
  ctx.lineTo(40, c + 10);
  ctx.closePath();
  ctx.fillStyle = '#ffe9a8';
  ctx.fill();
  ctx.shadowBlur = 0;
  // crystal fletching
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(42, c + s * 12);
    ctx.lineTo(18, c + s * 40);
    ctx.lineTo(58, c + s * 30);
    ctx.closePath();
    const fg = ctx.createLinearGradient(20, c, 60, c + s * 40);
    fg.addColorStop(0, '#fff3cf');
    fg.addColorStop(1, '#f59e0b');
    ctx.fillStyle = fg;
    ctx.fill();
    ctx.strokeStyle = 'rgba(120,53,15,0.9)';
    ctx.lineWidth = 4;
    ctx.stroke();
  }
  // shaft
  ctx.beginPath();
  ctx.roundRect(36, c - 9, 58, 18, 9);
  const sg = ctx.createLinearGradient(36, c - 9, 36, c + 9);
  sg.addColorStop(0, '#fff7c2');
  sg.addColorStop(0.5, '#fbbf24');
  sg.addColorStop(1, '#d97706');
  ctx.fillStyle = sg;
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,53,15,0.95)';
  ctx.lineWidth = 4.5;
  ctx.stroke();
  // crystal head
  ctx.beginPath();
  ctx.moveTo(88, c - 24);
  ctx.lineTo(122, c);
  ctx.lineTo(88, c + 24);
  ctx.closePath();
  const hg = ctx.createLinearGradient(88, c - 24, 122, c + 24);
  hg.addColorStop(0, '#e0f7ff');
  hg.addColorStop(0.45, '#67e8f9');
  hg.addColorStop(1, '#0369a1');
  glow(ctx, 'rgba(103,232,249,0.9)', 12);
  ctx.fillStyle = hg;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(8,47,73,0.95)';
  ctx.lineWidth = 4.5;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(88, c);
  ctx.lineTo(112, c);
  ctx.stroke();
  ctx.restore();
}

function drawBomb(ctx: CanvasRenderingContext2D): void {
  // Ядро Эфира: гранёный шар с горящим сердцем, без фитиля и военной формы.
  const c = BADGE / 2;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  glow(ctx, 'rgba(251,191,36,0.95)', 18);
  const bg = ctx.createRadialGradient(c - 16, c - 18, 4, c, c, 46);
  bg.addColorStop(0, '#e0f2fe');
  bg.addColorStop(0.45, '#38bdf8');
  bg.addColorStop(1, '#1e3a8a');
  ctx.beginPath();
  ctx.arc(c, c, 42, 0, Math.PI * 2);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#fde68a';
  ctx.lineWidth = 5;
  ctx.stroke();
  // facets
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(c - 42, c - 8);
  ctx.lineTo(c + 42, c - 8);
  ctx.moveTo(c - 20, c - 36);
  ctx.lineTo(c - 8, c + 40);
  ctx.moveTo(c + 22, c - 34);
  ctx.lineTo(c + 12, c + 40);
  ctx.stroke();
  // burning heart
  glow(ctx, 'rgba(255,170,60,1)', 16);
  const heart = ctx.createRadialGradient(c - 3, c + 3, 2, c, c + 6, 24);
  heart.addColorStop(0, '#ffffff');
  heart.addColorStop(0.35, '#fde047');
  heart.addColorStop(0.75, '#fb923c');
  heart.addColorStop(1, 'rgba(234,88,12,0)');
  ctx.beginPath();
  ctx.arc(c, c + 6, 22, 0, Math.PI * 2);
  ctx.fillStyle = heart;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.beginPath();
  ctx.arc(c, c + 6, 8, 0, Math.PI * 2);
  ctx.fillStyle = '#fffbe6';
  ctx.fill();
  // small sparks rising
  ctx.fillStyle = '#fde68a';
  for (const [x, y, r] of [[c - 24, c - 30, 4], [c + 16, c - 38, 3], [c + 30, c - 18, 2.5]] as const) {
    ctx.beginPath();
    ctx.moveTo(x, y - r * 2);
    ctx.lineTo(x + r, y);
    ctx.lineTo(x, y + r * 2);
    ctx.lineTo(x - r, y);
    ctx.closePath();
    ctx.fill();
  }
  highlight(ctx, c - 16, c - 16, 13, 7, -0.7);
  ctx.restore();
}

function drawDragon(ctx: CanvasRenderingContext2D): void {
  // Вестник Эфира: крылатое семя света, а не дракончик Искры.
  const c = BADGE / 2;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const wing = (side: number): void => {
    ctx.save();
    ctx.translate(c, c + 4);
    ctx.scale(side, 1);
    glow(ctx, 'rgba(153,246,228,0.9)', 12);
    ctx.beginPath();
    ctx.moveTo(4, 0);
    ctx.quadraticCurveTo(22, -42, 56, -38);
    ctx.quadraticCurveTo(46, -20, 50, -2);
    ctx.quadraticCurveTo(32, -6, 24, 10);
    ctx.closePath();
    const membrane = ctx.createLinearGradient(10, -40, 52, 12);
    membrane.addColorStop(0, '#ecfeff');
    membrane.addColorStop(0.55, '#67e8f9');
    membrane.addColorStop(1, '#0e7490');
    ctx.fillStyle = membrane;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(8,47,73,0.9)';
    ctx.lineWidth = 4.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(16, -2);
    ctx.quadraticCurveTo(30, -20, 46, -26);
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  };
  wing(-1);
  wing(1);
  // seed body
  glow(ctx, 'rgba(255,230,150,0.95)', 14);
  const body = ctx.createRadialGradient(c - 8, c + 6, 3, c, c + 16, 34);
  body.addColorStop(0, '#ffffff');
  body.addColorStop(0.4, '#fde68a');
  body.addColorStop(1, '#d97706');
  ctx.beginPath();
  ctx.ellipse(c, c + 18, 20, 27, 0, 0, Math.PI * 2);
  ctx.fillStyle = body;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(120,53,15,0.95)';
  ctx.lineWidth = 4.5;
  ctx.stroke();
  // sprout on top
  ctx.strokeStyle = '#16a34a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(c, c - 8);
  ctx.quadraticCurveTo(c + 2, c - 18, c + 8, c - 22);
  ctx.stroke();
  ctx.fillStyle = '#4ade80';
  for (const s of [-1, 1]) {
    ctx.save();
    ctx.translate(c + s * 8, c - 22);
    ctx.rotate(s * -0.6);
    ctx.beginPath();
    ctx.ellipse(s * 7, 0, 9, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // calm face: two closed happy eyes and a smile — a seed, not a dragon
  ctx.strokeStyle = 'rgba(120,53,15,0.95)';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(c - 8, c + 14, 5, Math.PI * 1.15, Math.PI * 1.85);
  ctx.arc(c + 8, c + 14, 5, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(c, c + 24, 6, 0.25, Math.PI - 0.25);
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
  ctx.save();
  ctx.translate(c, c);
  ctx.rotate(-0.48);
  ctx.beginPath();
  ctx.ellipse(0, 0, 55, 17, 0, Math.PI, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.86)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(0, 0, 55, 17, 0, 0, Math.PI);
  ctx.strokeStyle = 'rgba(196,181,253,0.9)';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(52, 0, 5, 0, Math.PI * 2);
  ctx.fillStyle = '#fff7c2';
  ctx.fill();
  ctx.restore();
  ctx.restore();
}

function pips(ctx: CanvasRenderingContext2D, count: number, x = 134, y = 28): void {
  for (let i = 0; i < count; i++) {
    ctx.beginPath();
    ctx.arc(x - i * 15, y, 6.5, 0, Math.PI * 2);
    ctx.fillStyle = '#ffe082';
    ctx.fill();
    ctx.strokeStyle = 'rgba(20,10,40,0.85)';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
}

function paintCrate(ctx: CanvasRenderingContext2D, hp: number): void {
  // Запечатанный узел скверны: известняковый блок с тёмной печатью, а не деревянный ящик.
  ctx.save();
  const x = 20;
  const y = 26;
  const w = 120;
  const h = 108;
  glow(ctx, 'rgba(150,140,220,0.8)', 14);
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 16);
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, '#e8e2d2');
  g.addColorStop(0.5, '#b9bfae');
  g.addColorStop(1, '#77806f');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#39413a';
  ctx.lineWidth = 6;
  ctx.stroke();
  // stone seams
  ctx.strokeStyle = 'rgba(57,65,58,0.5)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + 6, y + h / 2);
  ctx.lineTo(x + w - 6, y + h / 2);
  ctx.moveTo(x + w / 2, y + 6);
  ctx.lineTo(x + w / 2, y + h - 6);
  ctx.stroke();
  // dark seal with violet crack-glow
  glow(ctx, 'rgba(168,140,255,0.9)', 10);
  ctx.beginPath();
  ctx.arc(80, 80, 30, 0, Math.PI * 2);
  ctx.fillStyle = '#241b4d';
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#8f7fe0';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.strokeStyle = '#c4b5fd';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(80, 80, 21, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#e9d5ff';
  ctx.beginPath();
  ctx.moveTo(80, 66);
  ctx.lineTo(86, 78);
  ctx.lineTo(80, 94);
  ctx.lineTo(74, 78);
  ctx.closePath();
  ctx.fill();
  if (hp <= 1) {
    ctx.strokeStyle = 'rgba(36,27,77,0.9)';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(104, 38);
    ctx.lineTo(94, 58);
    ctx.lineTo(108, 74);
    ctx.stroke();
  }
  highlight(ctx, x + 40, y + 22, 24, 9, -0.4);
  pips(ctx, Math.max(1, hp));
  ctx.restore();
}

function paintStone(ctx: CanvasRenderingContext2D, hp: number): void {
  // Руинный блок: бледно-голубой камень с угасшим маршрутом света.
  ctx.save();
  const pts: [number, number][] = [
    [80, 14],
    [134, 42],
    [142, 108],
    [104, 148],
    [52, 146],
    [18, 104],
    [24, 44],
  ];
  glow(ctx, 'rgba(150,190,230,0.8)', 14);
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.closePath();
  const g = ctx.createLinearGradient(30, 20, 130, 150);
  g.addColorStop(0, '#dfeaf2');
  g.addColorStop(0.5, '#9db4c4');
  g.addColorStop(1, '#5d7488');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#2c3e4f';
  ctx.lineWidth = 6;
  ctx.stroke();
  // extinguished light route carved into the block
  ctx.strokeStyle = 'rgba(44,62,79,0.75)';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(48, 108);
  ctx.lineTo(72, 76);
  ctx.lineTo(94, 92);
  ctx.lineTo(116, 52);
  ctx.stroke();
  for (const [x, y] of [[48, 108], [72, 76], [94, 92], [116, 52]] as const) {
    ctx.beginPath();
    ctx.arc(x, y, 7, 0, Math.PI * 2);
    ctx.fillStyle = '#33415599';
    ctx.fill();
    ctx.strokeStyle = '#2c3e4f';
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  if (hp <= 2) {
    ctx.strokeStyle = 'rgba(44,62,79,0.85)';
    ctx.lineWidth = hp === 1 ? 6 : 4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(58, 42);
    ctx.lineTo(70, 66);
    ctx.lineTo(54, 87);
    if (hp === 1) {
      ctx.lineTo(69, 106);
      ctx.lineTo(62, 132);
      ctx.moveTo(70, 66);
      ctx.lineTo(103, 73);
      ctx.lineTo(116, 96);
      ctx.moveTo(54, 87);
      ctx.lineTo(34, 105);
    }
    ctx.stroke();
  }
  highlight(ctx, 62, 40, 20, 9, -0.5);
  pips(ctx, hp);
  ctx.restore();
}

function paintVine(ctx: CanvasRenderingContext2D, hp: number): void {
  // Лианы забвения: тёмные шипастые плети с фиолетовым отливом скверны.
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  glow(ctx, 'rgba(150,120,220,0.75)', 14);
  const vines: [number, number][][] = [
    [
      [16, 38],
      [46, 72],
      [70, 44],
      [96, 78],
      [142, 52],
    ],
    [
      [20, 122],
      [56, 92],
      [80, 122],
      [112, 90],
      [144, 118],
    ],
    [
      [38, 16],
      [56, 52],
      [62, 84],
      [46, 116],
      [32, 144],
    ],
    [
      [126, 16],
      [108, 52],
      [100, 84],
      [116, 116],
      [130, 146],
    ],
  ];
  const activeVines = hp >= 2 ? vines : vines.slice(0, 2);
  const draw = (style: string | CanvasGradient, width: number): void => {
    ctx.strokeStyle = style;
    ctx.lineWidth = width;
    for (const v of activeVines) {
      const [p0, p1, p2, p3, p4] = v;
      if (!p0 || !p1 || !p2 || !p3 || !p4) continue;
      ctx.beginPath();
      ctx.moveTo(p0[0], p0[1]);
      ctx.quadraticCurveTo(p1[0], p1[1], p2[0], p2[1]);
      ctx.quadraticCurveTo(p3[0], p3[1], p4[0], p4[1]);
      ctx.stroke();
    }
  };
  draw('rgba(24,16,48,0.88)', 21);
  ctx.shadowBlur = 0;
  const g = ctx.createLinearGradient(0, 0, 160, 160);
  g.addColorStop(0, '#5b4a8a');
  g.addColorStop(0.5, '#3d2c63');
  g.addColorStop(1, '#241843');
  draw(g, 12);
  // thorns
  ctx.fillStyle = '#c9b8ff';
  for (const [lx, ly, rot] of [
    [42, 52, -0.6],
    [92, 58, 0.5],
    [54, 106, -0.4],
    [112, 100, 0.7],
    [74, 28, 0.2],
    [104, 132, -0.3],
  ] as const) {
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.moveTo(-10, 0);
    ctx.lineTo(10, -3);
    ctx.lineTo(4, 0);
    ctx.lineTo(10, 3);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  pips(ctx, hp);
  ctx.restore();
}

function paintRoot(ctx: CanvasRenderingContext2D, hp: number): void {
  // Корни скверны: корявые тёмные корни с фиолетовыми прожилками.
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  glow(ctx, 'rgba(140,110,200,0.75)', 14);
  const roots: [number, number][][] = [
    [
      [18, 34],
      [48, 66],
      [74, 42],
      [98, 76],
      [142, 48],
    ],
    [
      [22, 126],
      [58, 94],
      [82, 124],
      [114, 92],
      [144, 120],
    ],
    [
      [40, 14],
      [58, 48],
      [60, 82],
      [44, 114],
      [30, 146],
    ],
    [
      [124, 16],
      [106, 50],
      [102, 82],
      [118, 114],
      [132, 144],
    ],
    [
      [16, 72],
      [48, 84],
      [78, 82],
      [110, 88],
      [146, 74],
    ],
  ];
  const activeRoots = hp >= 2 ? roots : roots.filter((_, i) => i !== 1 && i !== 4);
  const draw = (style: string | CanvasGradient, width: number): void => {
    ctx.strokeStyle = style;
    ctx.lineWidth = width;
    for (const v of activeRoots) {
      const [p0, p1, p2, p3, p4] = v;
      if (!p0 || !p1 || !p2 || !p3 || !p4) continue;
      ctx.beginPath();
      ctx.moveTo(p0[0], p0[1]);
      ctx.quadraticCurveTo(p1[0], p1[1], p2[0], p2[1]);
      ctx.quadraticCurveTo(p3[0], p3[1], p4[0], p4[1]);
      ctx.stroke();
    }
  };
  draw('rgba(20,14,40,0.9)', 22);
  ctx.shadowBlur = 0;
  const g = ctx.createLinearGradient(0, 0, 160, 160);
  g.addColorStop(0, '#4a3566');
  g.addColorStop(0.5, '#33234d');
  g.addColorStop(1, '#1e1433');
  draw(g, 12);
  ctx.strokeStyle = 'rgba(180,150,255,0.5)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(34, 52);
  ctx.quadraticCurveTo(64, 70, 92, 56);
  ctx.moveTo(52, 108);
  ctx.quadraticCurveTo(84, 92, 116, 104);
  ctx.stroke();
  pips(ctx, hp);
  ctx.restore();
}

function paintLock(ctx: CanvasRenderingContext2D, hp: number): void {
  // Печать замка: круглая серебряно-золотая печать со скважиной; ключ — светлячок-ключ.
  ctx.save();
  glow(ctx, 'rgba(250,220,140,0.9)', 16);
  const body = ctx.createRadialGradient(62, 52, 8, 80, 82, 62);
  body.addColorStop(0, '#fff6d8');
  body.addColorStop(0.45, '#e8c36a');
  body.addColorStop(0.8, '#a8742a');
  body.addColorStop(1, '#6e4514');
  ctx.beginPath();
  ctx.arc(80, 82, 54, 0, Math.PI * 2);
  ctx.fillStyle = body;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#4a2c08';
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,248,205,0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(80, 82, 44, 0, Math.PI * 2);
  ctx.stroke();
  // runes around the rim
  ctx.fillStyle = '#5b3a10';
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + 0.2;
    ctx.beginPath();
    ctx.arc(80 + Math.cos(a) * 36, 82 + Math.sin(a) * 36, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  if (hp <= 2) {
    ctx.strokeStyle = 'rgba(74,44,8,0.9)';
    ctx.lineWidth = hp === 1 ? 6 : 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(108, 52);
    ctx.lineTo(96, 70);
    ctx.lineTo(110, 84);
    if (hp === 1) {
      ctx.lineTo(95, 102);
      ctx.moveTo(96, 70);
      ctx.lineTo(78, 62);
    }
    ctx.stroke();
  }
  // keyhole
  ctx.fillStyle = '#2b1606';
  ctx.beginPath();
  ctx.arc(80, 74, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(73, 78);
  ctx.lineTo(87, 78);
  ctx.lineTo(92, 108);
  ctx.lineTo(68, 108);
  ctx.closePath();
  ctx.fill();
  highlight(ctx, 58, 54, 16, 8, -0.5);
  pips(ctx, hp);
  ctx.restore();
}

function iceCanvas(layers: number): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(SIZE);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(12, 12, 136, 136, 34);
  const g = ctx.createLinearGradient(0, 0, 160, 160);
  if (layers >= 2) {
    g.addColorStop(0, 'rgba(207,236,255,0.8)');
    g.addColorStop(0.5, 'rgba(125,200,255,0.55)');
    g.addColorStop(1, 'rgba(56,140,230,0.74)');
  } else {
    g.addColorStop(0, 'rgba(224,244,255,0.52)');
    g.addColorStop(0.5, 'rgba(147,213,255,0.32)');
    g.addColorStop(1, 'rgba(96,170,240,0.52)');
  }
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = 'rgba(240,250,255,0.92)';
  ctx.lineWidth = 7;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(26, 54);
  ctx.lineTo(52, 34);
  ctx.moveTo(134, 54);
  ctx.lineTo(108, 34);
  ctx.moveTo(26, 106);
  ctx.lineTo(52, 126);
  ctx.moveTo(134, 106);
  ctx.lineTo(108, 126);
  ctx.stroke();
  ctx.strokeStyle = layers >= 2 ? 'rgba(255,255,255,0.38)' : 'rgba(45,105,180,0.9)';
  ctx.lineWidth = layers >= 2 ? 2.5 : 5;
  ctx.beginPath();
  if (layers >= 2) {
    ctx.moveTo(70, 46);
    ctx.lineTo(96, 78);
    ctx.lineTo(80, 100);
  } else {
    ctx.moveTo(70, 42);
    ctx.lineTo(84, 69);
    ctx.lineTo(69, 85);
    ctx.lineTo(83, 103);
    ctx.lineTo(72, 125);
    ctx.moveTo(84, 69);
    ctx.lineTo(111, 77);
    ctx.lineTo(126, 98);
    ctx.moveTo(69, 85);
    ctx.lineTo(48, 98);
  }
  ctx.stroke();
  if (layers <= 1) {
    ctx.fillStyle = 'rgba(240,250,255,0.74)';
    ctx.beginPath();
    ctx.moveTo(118, 116);
    ctx.lineTo(137, 106);
    ctx.lineTo(132, 131);
    ctx.closePath();
    ctx.fill();
  }
  if (layers >= 2) pips(ctx, layers);
  ctx.restore();
  return canvas;
}

function chainCanvas(layers: number): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(SIZE);
  ctx.save();
  ctx.lineCap = 'round';
  const drawChain = (x1: number, y1: number, x2: number, y2: number): void => {
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(15,23,42,0.8)';
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.setLineDash([12, 9]);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.setLineDash([]);
  };
  drawChain(26, 26, 134, 134);
  drawChain(134, 26, 26, 134);
  if (layers >= 2) {
    drawChain(26, 80, 134, 80);
    drawChain(80, 26, 80, 134);
  } else {
    ctx.globalCompositeOperation = 'destination-out';
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.moveTo(38, 38);
    ctx.lineTo(50, 50);
    ctx.stroke();
    ctx.globalCompositeOperation = 'source-over';
    ctx.save();
    ctx.translate(45, 44);
    ctx.rotate(-0.75);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(0, 0, 7, 11, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(80, 80, 17, 0, Math.PI * 2);
  ctx.fillStyle = '#e2e8f0';
  ctx.fill();
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(80, 80, 8, 0, Math.PI * 2);
  ctx.fillStyle = '#64748b';
  ctx.fill();
  pips(ctx, layers);
  ctx.restore();
  return canvas;
}

function heatCanvas(layers: number): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(SIZE);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(12, 12, 136, 136, 34);
  const g = ctx.createLinearGradient(0, 0, 0, SIZE);
  if (layers >= 2) {
    g.addColorStop(0, 'rgba(255,196,84,0.34)');
    g.addColorStop(0.5, 'rgba(255,112,60,0.2)');
    g.addColorStop(1, 'rgba(220,38,60,0.38)');
  } else {
    g.addColorStop(0, 'rgba(255,214,120,0.22)');
    g.addColorStop(1, 'rgba(255,120,70,0.26)');
  }
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = layers >= 2 ? 'rgba(255,140,66,0.95)' : 'rgba(255,176,84,0.8)';
  ctx.lineWidth = layers >= 2 ? 9 : 6;
  ctx.stroke();
  ctx.fillStyle = layers >= 2 ? 'rgba(255,196,84,0.9)' : 'rgba(255,170,80,0.75)';
  const flame = (x: number, y: number, s: number): void => {
    ctx.beginPath();
    ctx.moveTo(x, y - 26 * s);
    ctx.quadraticCurveTo(x + 14 * s, y - 4 * s, x, y + 10 * s);
    ctx.quadraticCurveTo(x - 14 * s, y - 4 * s, x, y - 26 * s);
    ctx.fill();
  };
  const flameScale = layers >= 2 ? 1.1 : 0.72;
  flame(42, 42, flameScale);
  flame(118, 42, flameScale);
  flame(42, 118, flameScale);
  flame(118, 118, flameScale);
  if (layers <= 1) {
    ctx.strokeStyle = 'rgba(126,34,27,0.78)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(37, 79);
    ctx.lineTo(64, 92);
    ctx.lineTo(80, 77);
    ctx.lineTo(101, 95);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,209,102,0.9)';
    for (const [x, y] of [[67, 72], [96, 113], [57, 124]] as const) {
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (layers >= 2) pips(ctx, layers);
  ctx.restore();
  return canvas;
}

function fogCanvas(): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(SIZE);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(12, 12, 136, 136, 34);
  ctx.clip();
  ctx.fillStyle = 'rgba(226,232,255,0.94)';
  ctx.fillRect(0, 0, SIZE, SIZE);
  const puffs: [number, number, number][] = [
    [50, 56, 38],
    [100, 48, 34],
    [118, 88, 40],
    [66, 104, 44],
    [44, 96, 32],
    [80, 70, 40],
  ];
  for (const [x, y, r] of puffs) {
    const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.15, x, y, r);
    g.addColorStop(0, 'rgba(255,255,255,0.98)');
    g.addColorStop(0.7, 'rgba(214,220,250,0.95)');
    g.addColorStop(1, 'rgba(170,180,230,0.75)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(140,150,220,0.55)';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(62, 92, 22, 0.2, 2.4);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(102, 70, 18, 3.3, 5.4);
  ctx.stroke();
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(12, 12, 136, 136, 34);
  ctx.stroke();
  ctx.restore();
  return canvas;
}

function darkCanvas(): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(SIZE);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(10, 10, 140, 140, 34);
  const g = ctx.createRadialGradient(80, 80, 18, 80, 80, 96);
  g.addColorStop(0, 'rgba(6,4,26,0.3)');
  g.addColorStop(0.7, 'rgba(6,4,26,0.68)');
  g.addColorStop(1, 'rgba(6,4,26,0.86)');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,110,220,0.55)';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = 'rgba(200,210,255,0.75)';
  const stars: [number, number, number][] = [
    [44, 44, 3],
    [118, 54, 2.5],
    [56, 116, 2.5],
    [112, 110, 3],
    [84, 34, 2],
    [36, 84, 2],
  ];
  for (const [x, y, r] of stars) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  return canvas;
}

function artifactCanvas(): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(SIZE);
  ctx.save();
  ctx.translate(80, 80);
  glow(ctx, 'rgba(255,214,102,0.95)', 20);
  ctx.strokeStyle = 'rgba(255,226,130,0.9)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(0, 0, 62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.shadowBlur = 0;
  const pts: [number, number][] = [
    [0, -54],
    [34, -6],
    [0, 56],
    [-34, -6],
  ];
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.closePath();
  const g = ctx.createRadialGradient(-12, -18, 6, 0, 0, 70);
  g.addColorStop(0, '#fffbe6');
  g.addColorStop(0.45, '#fbbf24');
  g.addColorStop(1, '#b45309');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = 'rgba(90,45,5,0.85)';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(0, -54);
  ctx.lineTo(-8, -6);
  ctx.lineTo(-34, -6);
  ctx.moveTo(-8, -6);
  ctx.lineTo(0, 56);
  ctx.moveTo(-8, -6);
  ctx.lineTo(34, -6);
  ctx.stroke();
  highlight(ctx, -16, -22, 8, 14, 0.3);
  ctx.fillStyle = '#fffbe6';
  for (const [x, y, r] of [
    [44, -40, 4],
    [-46, 30, 3.5],
    [40, 38, 3],
  ] as const) {
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const rr = i % 2 === 0 ? r * 2 : r * 0.7;
      const a = (i * Math.PI) / 4;
      const px = x + Math.cos(a) * rr;
      const py = y + Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  return canvas;
}

function keyCanvas(): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(64);
  ctx.save();
  ctx.translate(32, 32);
  ctx.rotate(-0.6);
  ctx.lineCap = 'round';
  const draw = (style: string, width: number): void => {
    ctx.strokeStyle = style;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(-2, -6);
    ctx.lineTo(22, -6);
    ctx.moveTo(15, -6);
    ctx.lineTo(15, 4);
    ctx.moveTo(22, -6);
    ctx.lineTo(22, 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-14, -6, 11, 0, Math.PI * 2);
    ctx.stroke();
  };
  draw('rgba(40,20,5,0.9)', 11);
  draw('#ffe082', 6);
  ctx.restore();
  return canvas;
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

/** Adds a small material signature so each island has its own collectible set. */
function themeOverlay(canvas: HTMLCanvasElement, theme: IslandTheme, alpha: number): HTMLCanvasElement {
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  ctx.save();
  ctx.scale(canvas.width / SIZE, canvas.height / SIZE);
  ctx.globalAlpha = alpha;
  ctx.lineCap = 'round';
  ctx.lineWidth = 3;
  ctx.strokeStyle = theme.accentSoft;
  ctx.beginPath();
  ctx.arc(80, 80, 69, -2.55, -1.9);
  ctx.stroke();
  ctx.globalAlpha = alpha * 0.8;
  ctx.strokeStyle = theme.accent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(80, 80, 73, 0.18, 0.82);
  ctx.stroke();
  ctx.globalAlpha = alpha * 0.9;
  ctx.fillStyle = theme.metal;
  for (const [x, y] of [[24, 28], [136, 132]] as const) {
    ctx.beginPath();
    ctx.moveTo(x, y - 5);
    ctx.lineTo(x + 5, y);
    ctx.lineTo(x, y + 5);
    ctx.lineTo(x - 5, y);
    ctx.closePath();
    ctx.fill();
  }
  // Лёгкий материал острова: рисунок различает темы, но не конкурирует с
  // силуэтом фишки и не ослабляет colorblind-контраст.
  ctx.globalAlpha = alpha * 0.62;
  ctx.strokeStyle = theme.accentSoft;
  ctx.lineWidth = 2;
  if (theme.id === 'azure') {
    for (const y of [58, 82, 106]) { ctx.beginPath(); ctx.arc(80, y, 32, 0.2, 2.9); ctx.stroke(); }
  } else if (theme.id === 'sun' || theme.id === 'heart') {
    for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; ctx.beginPath(); ctx.moveTo(80 + Math.cos(a) * 48, 80 + Math.sin(a) * 48); ctx.lineTo(80 + Math.cos(a) * 63, 80 + Math.sin(a) * 63); ctx.stroke(); }
  } else if (theme.id === 'lunar' || theme.id === 'ruins') {
    ctx.setLineDash([5, 6]); ctx.beginPath(); ctx.arc(80, 80, 57, -2.8, 1.1); ctx.stroke(); ctx.setLineDash([]);
  } else if (theme.id === 'crystal' || theme.id === 'amethyst') {
    ctx.beginPath(); ctx.moveTo(42, 116); ctx.lineTo(64, 48); ctx.lineTo(84, 112); ctx.lineTo(108, 42); ctx.stroke();
  } else if (theme.id === 'forge') {
    ctx.beginPath(); ctx.moveTo(42, 122); ctx.quadraticCurveTo(80, 68, 118, 122); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.arc(80, 80, 54, 0.7, 2.35); ctx.stroke();
  }
  ctx.restore();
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

export function getTokenTextures(colorblind: boolean, themeId = 'emerald'): TokenTextures {
  if (cached && cached.colorblind === colorblind && cached.themeId === themeId) return cached;
  if (cached) destroyTokenTextures(cached);
  const theme = ISLAND_THEMES.find((entry) => entry.id === themeId) ?? ISLAND_THEMES[0]!;
  const base = TOKEN_PALETTE.map((_, i) => Texture.from(themeOverlay(drawBase(i, colorblind), theme, 0.42)));
  const badges: Record<Special, Texture | null> = {
    none: null,
    rocketH: Texture.from(themeOverlay(badgeCanvas('rocketH'), theme, 0.55)),
    rocketV: Texture.from(themeOverlay(badgeCanvas('rocketV'), theme, 0.55)),
    bomb: Texture.from(themeOverlay(badgeCanvas('bomb'), theme, 0.55)),
    dragon: Texture.from(themeOverlay(badgeCanvas('dragon'), theme, 0.55)),
    sphere: Texture.from(themeOverlay(badgeCanvas('sphere'), theme, 0.55)),
  };
  cached = {
    base,
    badges,
    particle: Texture.from(particleCanvas()),
    sparkle: Texture.from(sparkleCanvas()),
    colorblind,
    blockers: {
      crate: [Texture.from(blockerCanvas('crate', 1)), Texture.from(blockerCanvas('crate', 2))],
      stone: [Texture.from(blockerCanvas('stone', 1)), Texture.from(blockerCanvas('stone', 2)), Texture.from(blockerCanvas('stone', 3))],
      vine: [Texture.from(blockerCanvas('vine', 1)), Texture.from(blockerCanvas('vine', 2))],
      lock: [Texture.from(blockerCanvas('lock', 1)), Texture.from(blockerCanvas('lock', 2)), Texture.from(blockerCanvas('lock', 3))],
      root: [Texture.from(blockerCanvas('root', 1)), Texture.from(blockerCanvas('root', 2))],
      thorn: [Texture.from(blockerCanvas('thorn', 1)), Texture.from(blockerCanvas('thorn', 2))],
      mirror: [Texture.from(blockerCanvas('mirror', 1)), Texture.from(blockerCanvas('mirror', 2))],
    },
    ice: [Texture.from(iceCanvas(1)), Texture.from(iceCanvas(2))],
    chain: [Texture.from(chainCanvas(1)), Texture.from(chainCanvas(2))],
    fog: Texture.from(fogCanvas()),
    dark: Texture.from(darkCanvas()),
    artifact: Texture.from(artifactCanvas()),
    key: Texture.from(keyCanvas()),
    heat: [Texture.from(heatCanvas(1)), Texture.from(heatCanvas(2))],
    themeId: theme.id,
  };
  return cached;
}

function blockerCanvas(kind: BlockerKind, hp: number): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(SIZE);
  switch (kind) {
    case 'crate':
      paintCrate(ctx, hp);
      break;
    case 'stone':
      paintStone(ctx, hp);
      break;
    case 'vine':
      paintVine(ctx, hp);
      break;
    case 'lock':
      paintLock(ctx, hp);
      break;
    case 'root':
      paintRoot(ctx, hp);
      break;
    case 'thorn':
      paintThorn(ctx, hp);
      break;
    case 'mirror':
      paintMirror(ctx, hp);
      break;
  }
  return canvas;
}

/** Шипы забвения (этап 3): снимаются только вспышкой бонуса. */
function paintThorn(ctx: CanvasRenderingContext2D, hp: number): void {
  // Тот же язык, что у остальных печатей: каменный блок-основа с тёмной
  // круглой печатью скверны, фиолетовым свечением трещин, бликом и точками hp.
  ctx.save();
  const x = 20;
  const y = 26;
  const w = 120;
  const h = 108;
  glow(ctx, 'rgba(150,140,220,0.8)', 14);
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 16);
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, '#d9d2e4');
  g.addColorStop(0.5, '#a99ec0');
  g.addColorStop(1, '#6f6390');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#332b4d';
  ctx.lineWidth = 6;
  ctx.stroke();
  // тёмная круглая печать с фиолетовым свечением, как у ящика
  glow(ctx, 'rgba(168,140,255,0.9)', 10);
  ctx.beginPath();
  ctx.arc(80, 80, 30, 0, Math.PI * 2);
  ctx.fillStyle = '#241b4d';
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#8f7fe0';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.strokeStyle = '#c4b5fd';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(80, 80, 21, 0, Math.PI * 2);
  ctx.stroke();
  // шипы-кольцо внутри печати: их берёт только вспышка
  const spikes = hp >= 2 ? 9 : 6;
  ctx.fillStyle = '#c9b8ff';
  for (let i = 0; i < spikes; i++) {
    const a = (i / spikes) * Math.PI * 2;
    const cx = 80 + Math.cos(a) * 17;
    const cy = 80 + Math.sin(a) * 17;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 11, cy + Math.sin(a) * 11);
    ctx.lineTo(cx + Math.cos(a + 2.5) * 4, cy + Math.sin(a + 2.5) * 4);
    ctx.lineTo(cx + Math.cos(a - 2.5) * 4, cy + Math.sin(a - 2.5) * 4);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#e9dcff';
  ctx.beginPath();
  ctx.arc(80, 80, hp >= 2 ? 7 : 5, 0, Math.PI * 2);
  ctx.fill();
  if (hp <= 1) {
    ctx.strokeStyle = 'rgba(36,27,77,0.9)';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(104, 38);
    ctx.lineTo(94, 58);
    ctx.lineTo(108, 74);
    ctx.stroke();
  }
  highlight(ctx, x + 40, y + 22, 24, 9, -0.4);
  pips(ctx, Math.max(1, hp));
  ctx.restore();
}

/** Зеркальная печать (этап 3): снимается только прямым совпадением в клетку. */
function paintMirror(ctx: CanvasRenderingContext2D, hp: number): void {
  // Зеркальная печать в том же стиле: бледно-голубой руинный блок (как камень),
  // угасший маршрут света с отражением и трещины по прочности.
  ctx.save();
  const pts: [number, number][] = [
    [80, 14],
    [134, 42],
    [142, 108],
    [104, 148],
    [52, 146],
    [18, 104],
    [24, 44],
  ];
  glow(ctx, 'rgba(150,190,230,0.8)', 14);
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.closePath();
  const g = ctx.createLinearGradient(30, 20, 130, 150);
  g.addColorStop(0, '#dfeaf2');
  g.addColorStop(0.5, '#9db4c4');
  g.addColorStop(1, '#5d7488');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#2c3e4f';
  ctx.lineWidth = 6;
  ctx.stroke();
  // зеркальный маршрут: линия и её бледное отражение
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(44,62,79,0.75)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(48, 108);
  ctx.lineTo(72, 76);
  ctx.lineTo(94, 92);
  ctx.lineTo(116, 52);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(223,234,242,0.65)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(48, 118);
  ctx.lineTo(72, 86);
  ctx.lineTo(94, 102);
  ctx.lineTo(116, 62);
  ctx.stroke();
  for (const [x, y] of [[48, 108], [72, 76], [94, 92], [116, 52]] as const) {
    ctx.beginPath();
    ctx.arc(x, y, 7, 0, Math.PI * 2);
    ctx.fillStyle = '#33415599';
    ctx.fill();
    ctx.strokeStyle = '#2c3e4f';
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  if (hp <= 2) {
    ctx.strokeStyle = 'rgba(44,62,79,0.85)';
    ctx.lineWidth = hp === 1 ? 6 : 4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(58, 42);
    ctx.lineTo(70, 66);
    ctx.lineTo(54, 87);
    if (hp === 1) {
      ctx.lineTo(69, 106);
      ctx.lineTo(62, 132);
      ctx.moveTo(70, 66);
      ctx.lineTo(103, 73);
      ctx.lineTo(116, 96);
      ctx.moveTo(54, 87);
      ctx.lineTo(34, 105);
    }
    ctx.stroke();
  }
  highlight(ctx, 62, 40, 20, 9, -0.5);
  pips(ctx, hp);
  ctx.restore();
}

export function destroyTokenTextures(textures: TokenTextures): void {
  for (const t of textures.base) t.destroy(true);
  for (const t of Object.values(textures.badges)) t?.destroy(true);
  for (const kind of BLOCKER_KINDS) for (const t of textures.blockers[kind]) t.destroy(true);
  for (const t of textures.ice) t.destroy(true);
  for (const t of textures.chain) t.destroy(true);
  textures.fog.destroy(true);
  textures.dark.destroy(true);
  textures.artifact.destroy(true);
  textures.key.destroy(true);
  for (const t of textures.heat) t.destroy(true);
  textures.particle.destroy(true);
  textures.sparkle.destroy(true);
  if (cached === textures) cached = null;
}


const goalImages = new Map<string, string>();
export function tokenImage(color: number, colorblind: boolean): string {
  const key = `${color}:${colorblind}`;
  const cachedImage = goalImages.get(key);
  if (cachedImage) return cachedImage;
  const image = drawBase(color, colorblind).toDataURL();
  goalImages.set(key, image);
  return image;
}

function finishMaterial(ctx: CanvasRenderingContext2D, color: number): void {
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  const p = TOKEN_PALETTE[color] ?? TOKEN_PALETTE[0]!;
  const sheen = ctx.createLinearGradient(24, 12, 132, 150);
  sheen.addColorStop(0, 'rgba(255,255,255,0.32)');
  sheen.addColorStop(0.24, 'rgba(255,255,255,0.14)');
  sheen.addColorStop(0.52, 'rgba(255,255,255,0.015)');
  sheen.addColorStop(0.8, 'rgba(10,14,36,0.025)');
  sheen.addColorStop(1, 'rgba(8,10,32,0.16)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, SIZE, SIZE);
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = p.light;
  ctx.beginPath();
  ctx.ellipse(104, 119, 25, 7, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  highlight(ctx, 57, 34, 27, 7, -0.62);
  ctx.restore();
}
