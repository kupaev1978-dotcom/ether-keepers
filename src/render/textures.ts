import { Texture } from 'pixi.js';
import type { Special } from '../core/types';

export interface Palette {
  base: string;
  light: string;
  dark: string;
  glow: string;
}

export const TOKEN_PALETTE: Palette[] = [
  { base: '#ff4d6d', light: '#ffc2cf', dark: '#9f1239', glow: 'rgba(255,77,109,0.9)' }, // рубин
  { base: '#38bdf8', light: '#bae6fd', dark: '#075985', glow: 'rgba(56,189,248,0.9)' }, // капля
  { base: '#34d399', light: '#a7f3d0', dark: '#065f46', glow: 'rgba(52,211,153,0.9)' }, // лист
  { base: '#fbbf24', light: '#fde68a', dark: '#92400e', glow: 'rgba(251,191,36,0.9)' }, // солнце
  { base: '#c7d2fe', light: '#f5f7ff', dark: '#6366f1', glow: 'rgba(199,210,254,0.95)' }, // луна
  { base: '#c084fc', light: '#f0d9ff', dark: '#6b21a8', glow: 'rgba(192,132,252,0.9)' }, // аметист
];

export interface TokenTextures {
  base: Texture[];
  badges: Record<Special, Texture | null>;
  particle: Texture;
  sparkle: Texture;
  colorblind: boolean;
}

const SIZE = 160;
const BADGE = 96;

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

function paintSun(ctx: CanvasRenderingContext2D, p: Palette): void {
  glow(ctx, p.glow, 18);
  ctx.save();
  ctx.translate(80, 80);
  for (let i = 0; i < 8; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 4);
    ctx.beginPath();
    ctx.moveTo(0, -46);
    ctx.lineTo(11, -70);
    ctx.quadraticCurveTo(0, -78, -11, -70);
    ctx.closePath();
    ctx.fillStyle = p.base;
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
  ctx.beginPath();
  ctx.arc(80, 80, 42, 0, Math.PI * 2);
  ctx.fillStyle = radial(ctx, 80, 80, 52, p);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(90,50,5,0.55)';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(80, 80, 22, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.32)';
  ctx.fill();
  highlight(ctx, 66, 66, 14, 8, -0.7);
}

function paintMoon(ctx: CanvasRenderingContext2D, p: Palette): void {
  glow(ctx, p.glow, 18);
  ctx.beginPath();
  ctx.arc(80, 80, 56, 0, Math.PI * 2);
  ctx.fillStyle = radial(ctx, 80, 80, 64, p);
  ctx.fill();
  ctx.shadowBlur = 0;
  // Cut out the crescent
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.beginPath();
  ctx.arc(102, 64, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Soft inner shade on the crescent
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  const shade = ctx.createLinearGradient(20, 20, 110, 130);
  shade.addColorStop(0, 'rgba(255,255,255,0.35)');
  shade.addColorStop(1, 'rgba(60,70,160,0.35)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, SIZE, SIZE);
  ctx.restore();
  // Little star in the hollow
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? 12 : 4;
    const a = (i * Math.PI) / 4;
    const x = 100 + Math.cos(a) * r;
    const y = 60 + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fill();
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

const PAINTERS = [paintRuby, paintDrop, paintLeaf, paintSun, paintMoon, paintAmethyst];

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

function badgeCanvas(kind: Exclude<Special, 'none'>): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(BADGE);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const c = BADGE / 2;

  const drawRocket = (): void => {
    // Horizontal rocket pointing right.
    ctx.save();
    ctx.shadowColor = 'rgba(255,160,40,0.95)';
    ctx.shadowBlur = 12;
    // flame
    ctx.beginPath();
    ctx.moveTo(22, c);
    ctx.lineTo(4, c - 12);
    ctx.lineTo(10, c);
    ctx.lineTo(4, c + 12);
    ctx.closePath();
    ctx.fillStyle = '#fb923c';
    ctx.fill();
    // nose
    ctx.beginPath();
    ctx.moveTo(62, c - 14);
    ctx.lineTo(92, c);
    ctx.lineTo(62, c + 14);
    ctx.closePath();
    ctx.fillStyle = '#ef4444';
    ctx.fill();
    // body
    ctx.beginPath();
    ctx.roundRect(20, c - 12, 46, 24, 10);
    ctx.fillStyle = '#fde047';
    ctx.fill();
    // fins
    ctx.beginPath();
    ctx.moveTo(26, c - 12);
    ctx.lineTo(18, c - 24);
    ctx.lineTo(38, c - 12);
    ctx.closePath();
    ctx.moveTo(26, c + 12);
    ctx.lineTo(18, c + 24);
    ctx.lineTo(38, c + 12);
    ctx.closePath();
    ctx.fillStyle = '#ef4444';
    ctx.fill();
    ctx.restore();
    // window
    ctx.beginPath();
    ctx.arc(48, c, 6, 0, Math.PI * 2);
    ctx.fillStyle = '#38bdf8';
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(20, c - 12, 46, 24, 10);
    ctx.stroke();
  };

  switch (kind) {
    case 'rocketH':
      drawRocket();
      break;
    case 'rocketV':
      ctx.translate(c, c);
      ctx.rotate(Math.PI / 2);
      ctx.translate(-c, -c);
      drawRocket();
      break;
    case 'bomb': {
      ctx.shadowColor = 'rgba(251,191,36,0.9)';
      ctx.shadowBlur = 12;
      const g = ctx.createRadialGradient(c - 8, c - 6, 4, c, c + 2, 28);
      g.addColorStop(0, '#64748b');
      g.addColorStop(0.5, '#1e293b');
      g.addColorStop(1, '#020617');
      ctx.beginPath();
      ctx.arc(c, c + 4, 26, 0, Math.PI * 2);
      ctx.fillStyle = g;
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 3;
      ctx.stroke();
      // fuse
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(c + 12, c - 16);
      ctx.quadraticCurveTo(c + 22, c - 30, c + 32, c - 26);
      ctx.stroke();
      // spark
      ctx.fillStyle = '#fde047';
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        const r = i % 2 === 0 ? 10 : 4;
        const x = c + 32 + Math.cos(a) * r;
        const y = c - 26 + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
      highlight(ctx, c - 9, c - 4, 8, 5, -0.6);
      break;
    }
    case 'dragon': {
      ctx.shadowColor = 'rgba(253,224,71,0.95)';
      ctx.shadowBlur = 12;
      const wing = (side: number): void => {
        ctx.save();
        ctx.translate(c, c + 14);
        ctx.scale(side, 1);
        ctx.beginPath();
        ctx.moveTo(2, 0);
        ctx.quadraticCurveTo(18, -30, 46, -24);
        ctx.quadraticCurveTo(34, -10, 40, 2);
        ctx.quadraticCurveTo(24, 0, 14, 12);
        ctx.closePath();
        ctx.fillStyle = '#fde68a';
        ctx.fill();
        ctx.strokeStyle = '#b45309';
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.restore();
      };
      wing(-1);
      wing(1);
      // body + head
      ctx.beginPath();
      ctx.arc(c, c + 16, 11, 0, Math.PI * 2);
      ctx.fillStyle = '#fbbf24';
      ctx.fill();
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(c, c - 6, 10, 0, Math.PI * 2);
      ctx.fillStyle = '#fde68a';
      ctx.fill();
      ctx.stroke();
      // eyes and horns
      ctx.fillStyle = '#1e1b4b';
      ctx.beginPath();
      ctx.arc(c - 4, c - 7, 2, 0, Math.PI * 2);
      ctx.arc(c + 4, c - 7, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(c - 6, c - 15);
      ctx.lineTo(c - 10, c - 24);
      ctx.moveTo(c + 6, c - 15);
      ctx.lineTo(c + 10, c - 24);
      ctx.stroke();
      break;
    }
    case 'sphere': {
      const colors = ['#ff4d6d', '#fbbf24', '#34d399', '#38bdf8', '#6366f1', '#c084fc'];
      ctx.shadowColor = 'rgba(255,255,255,0.9)';
      ctx.shadowBlur = 10;
      ctx.lineWidth = 8;
      colors.forEach((col, i) => {
        ctx.strokeStyle = col;
        ctx.beginPath();
        ctx.arc(c, c, 30, (i * Math.PI) / 3 - Math.PI / 2 + 0.06, ((i + 1) * Math.PI) / 3 - Math.PI / 2 - 0.06);
        ctx.stroke();
      });
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(255,255,255,0.95)';
      for (let i = 0; i < 8; i++) {
        const r = i % 2 === 0 ? 16 : 6;
        const a = (i * Math.PI) / 4;
        const x = c + Math.cos(a) * r;
        const y = c + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
      break;
    }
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
