import { Application, Container, Graphics, Sprite, Text } from 'pixi.js';
import { audio } from '../audio/audio';
import type { Board } from '../core/board';
import type { MoveResult, Pos, Special } from '../core/types';
import { getTokenTextures, TOKEN_PALETTE, type TokenTextures } from './textures';

interface TileView {
  id: number;
  color: number;
  special: Special;
  r: number;
  c: number;
  container: Container;
  base: Sprite;
  badge: Sprite;
}

interface PooledView {
  container: Container;
  base: Sprite;
  badge: Sprite;
}

export interface BoardViewCallbacks {
  reduceMotion: () => boolean;
  colorblind: () => boolean;
  onSwapRequest: (a: Pos, b: Pos) => void;
}

const easeOutCubic = (t: number): number => 1 - Math.pow(1 - t, 3);
/** Special badge diameter relative to a cell: big enough to read at a glance. */
const BADGE_RATIO = 0.86;
const easeOutBack = (t: number): number => {
  const c1 = 1.15;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};

function tween(duration: number, update: (t: number) => void, ease: (t: number) => number = easeOutCubic): Promise<void> {
  if (duration <= 0) {
    update(1);
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    const start = performance.now();
    const frame = (now: number): void => {
      const raw = Math.min(1, (now - start) / duration);
      update(ease(raw));
      if (raw < 1) requestAnimationFrame(frame);
      else resolve();
    };
    requestAnimationFrame(frame);
  });
}

/**
 * PixiJS presentation of a Board. Owns no game rules: the controller asks the
 * board for a result and hands the result steps to this view to animate.
 */
export class BoardView {
  private app: Application | null = null;
  private host: HTMLElement | null = null;
  private callbacks: BoardViewCallbacks | null = null;
  private board: Board | null = null;
  private textures: TokenTextures | null = null;

  private bgLayer = new Graphics();
  private maskG = new Graphics();
  private boardLayer = new Container();
  private fxLayer = new Container();

  private views = new Map<number, TileView>();
  private pool: PooledView[] = [];
  private particlePool: Sprite[] = [];
  private activeParticles = 0;

  private cell = 44;
  private originX = 0;
  private originY = 0;
  private resizeObserver: ResizeObserver | null = null;
  private destroyed = false;

  private selected: Pos | null = null;
  private selG: Graphics | null = null;
  private hintG: Graphics | null = null;

  private shaking = false;
  private shakeUntil = 0;
  private shakePower = 0;

  get ready(): boolean {
    return this.app !== null && !this.destroyed;
  }

  async init(host: HTMLElement, board: Board, callbacks: BoardViewCallbacks): Promise<void> {
    this.host = host;
    this.callbacks = callbacks;
    this.app = new Application();
    await this.app.init({
      resizeTo: host,
      backgroundAlpha: 0,
      antialias: true,
      autoDensity: true,
      resolution: Math.min(window.devicePixelRatio || 1, 2),
      preference: 'webgl',
    });
    if (this.destroyed) return;
    host.appendChild(this.app.canvas);
    this.app.canvas.style.display = 'block';
    this.app.canvas.style.touchAction = 'none';

    this.textures = getTokenTextures(callbacks.colorblind());
    this.app.stage.addChild(this.bgLayer, this.maskG, this.boardLayer, this.fxLayer);
    this.boardLayer.mask = this.maskG;

    this.bindInput();

    this.resizeObserver = new ResizeObserver(() => {
      if (!this.app || this.destroyed) return;
      this.app.resize();
      this.layout();
    });
    this.resizeObserver.observe(host);

    this.setBoard(board);
  }

  setBoard(board: Board): void {
    if (!this.app || !this.textures) return;
    this.board = board;
    this.clearSelection();
    this.clearHint();
    for (const v of [...this.views.values()]) this.releaseView(v);
    this.views.clear();
    this.app.resize();
    this.layout();
    for (let r = 0; r < board.height; r++) {
      for (let c = 0; c < board.width; c++) {
        const tile = board.get(r, c);
        if (tile) this.addView(tile.id, tile.color, tile.special, r, c, true);
      }
    }
  }

  private layout(): void {
    const app = this.app;
    const board = this.board;
    if (!app || !board) return;
    const w = app.screen.width;
    const h = app.screen.height;
    if (w < 20 || h < 20) return;
    const pad = 4;
    const cell = Math.floor(Math.min((w - pad * 2) / board.width, (h - pad * 2) / board.height));
    this.cell = Math.max(20, cell);
    this.originX = Math.round((w - this.cell * board.width) / 2);
    this.originY = Math.round((h - this.cell * board.height) / 2);
    this.boardLayer.position.set(this.originX, this.originY);

    const bw = this.cell * board.width;
    const bh = this.cell * board.height;

    this.bgLayer.clear();
    this.bgLayer
      .roundRect(this.originX - 4, this.originY - 4, bw + 8, bh + 8, this.cell * 0.32)
      .fill({ color: 0x0a0725, alpha: 0.5 });
    this.bgLayer
      .roundRect(this.originX - 4, this.originY - 4, bw + 8, bh + 8, this.cell * 0.32)
      .stroke({ width: 2, color: 0xffffff, alpha: 0.16 });
    for (let r = 0; r < board.height; r++) {
      for (let c = 0; c < board.width; c++) {
        const even = (r + c) % 2 === 0;
        this.bgLayer
          .roundRect(this.originX + c * this.cell + 3, this.originY + r * this.cell + 3, this.cell - 6, this.cell - 6, this.cell * 0.2)
          .fill({ color: even ? 0xffffff : 0x9f8fff, alpha: even ? 0.055 : 0.09 });
      }
    }

    this.maskG.clear();
    this.maskG.roundRect(this.originX, this.originY, bw, bh, this.cell * 0.26).fill(0xffffff);

    for (const v of this.views.values()) {
      this.applySize(v);
      v.container.position.set(this.cx(v.c), this.cy(v.r));
    }
  }

  private applySize(v: TileView): void {
    const size = this.cell * 1.06;
    v.base.width = size;
    v.base.height = size;
    if (v.special !== 'none') {
      const bs = this.cell * BADGE_RATIO;
      v.badge.width = bs;
      v.badge.height = bs;
    }
  }

  private cx(c: number): number {
    return (c + 0.5) * this.cell;
  }

  private cy(r: number): number {
    return (r + 0.5) * this.cell;
  }

  /** Screen-space centre of a board cell, used for effects and particles. */
  private sx(c: number): number {
    return this.originX + this.cx(c);
  }

  private sy(r: number): number {
    return this.originY + this.cy(r);
  }

  private addView(id: number, color: number, special: Special, r: number, c: number, pop = false): TileView {
    const textures = this.textures;
    if (!textures) throw new Error('Textures are not ready');
    const pooled = this.pool.pop();
    let container: Container;
    let base: Sprite;
    let badge: Sprite;
    if (pooled) {
      container = pooled.container;
      base = pooled.base;
      badge = pooled.badge;
    } else {
      container = new Container();
      base = new Sprite();
      base.anchor.set(0.5);
      badge = new Sprite();
      badge.anchor.set(0.5);
      container.addChild(base, badge);
    }
    base.texture = textures.base[color] ?? textures.base[0]!;
    const badgeTex = textures.badges[special];
    badge.visible = !!badgeTex;
    if (badgeTex) badge.texture = badgeTex;
    container.visible = true;
    container.alpha = 1;
    container.position.set(this.cx(c), this.cy(r));
    const view: TileView = { id, color, special, r, c, container, base, badge };
    this.applySize(view);
    this.boardLayer.addChild(container);
    this.views.set(id, view);
    if (pop && !this.reduce) {
      container.scale.set(0.3);
      void tween(260, (t) => container.scale.set(0.3 + 0.7 * t), easeOutBack);
    }
    return view;
  }

  private releaseView(v: TileView): void {
    if (v.container.parent) v.container.parent.removeChild(v.container);
    v.container.scale.set(1);
    v.container.alpha = 1;
    v.container.visible = true;
    this.pool.push({ container: v.container, base: v.base, badge: v.badge });
  }

  private viewAt(r: number, c: number): TileView | null {
    for (const v of this.views.values()) {
      if (v.r === r && v.c === c) return v;
    }
    return null;
  }

  private viewById(id: number): TileView | null {
    return this.views.get(id) ?? null;
  }

  private get reduce(): boolean {
    return this.callbacks?.reduceMotion() ?? false;
  }

  private dur(ms: number): number {
    return this.reduce ? 0 : ms;
  }

  // ---------------------------------------------------------------- input

  private bindInput(): void {
    const el = this.app?.canvas;
    if (!el) return;
    let startX = 0;
    let startY = 0;
    let startCell: Pos | null = null;
    let swiped = false;

    const pointToPos = (clientX: number, clientY: number): { x: number; y: number } => {
      const rect = el.getBoundingClientRect();
      const app = this.app;
      const scaleX = app ? app.screen.width / Math.max(1, rect.width) : 1;
      const scaleY = app ? app.screen.height / Math.max(1, rect.height) : 1;
      return { x: (clientX - rect.left) * scaleX, y: (clientY - rect.top) * scaleY };
    };

    el.addEventListener('pointerdown', (e) => {
      audio.unlock();
      const p = pointToPos(e.clientX, e.clientY);
      startX = p.x;
      startY = p.y;
      startCell = this.posFromPoint(p.x, p.y);
      swiped = false;
      try {
        el.setPointerCapture(e.pointerId);
      } catch {
        // pointer capture is best-effort
      }
    });

    el.addEventListener('pointermove', (e) => {
      if (!startCell || swiped) return;
      const p = pointToPos(e.clientX, e.clientY);
      const dx = p.x - startX;
      const dy = p.y - startY;
      const threshold = Math.max(16, this.cell * 0.28);
      if (Math.max(Math.abs(dx), Math.abs(dy)) < threshold) return;
      swiped = true;
      const dir: Pos =
        Math.abs(dx) > Math.abs(dy) ? { r: 0, c: dx > 0 ? 1 : -1 } : { r: dy > 0 ? 1 : -1, c: 0 };
      const target = { r: startCell.r + dir.r, c: startCell.c + dir.c };
      const from = startCell;
      startCell = null;
      this.clearSelection();
      if (this.board && this.board.inBounds(target.r, target.c)) this.callbacks?.onSwapRequest(from, target);
    });

    el.addEventListener('pointerup', (e) => {
      if (!swiped && startCell) {
        const p = pointToPos(e.clientX, e.clientY);
        this.handleTap(this.posFromPoint(p.x, p.y) ?? startCell);
      }
      startCell = null;
      swiped = false;
    });

    el.addEventListener('pointercancel', () => {
      startCell = null;
      swiped = false;
    });

    el.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  private posFromPoint(x: number, y: number): Pos | null {
    const board = this.board;
    if (!board) return null;
    const c = Math.floor((x - this.originX) / this.cell);
    const r = Math.floor((y - this.originY) / this.cell);
    if (r < 0 || r >= board.height || c < 0 || c >= board.width) return null;
    return { r, c };
  }

  private handleTap(cell: Pos): void {
    if (!this.selected) {
      this.setSelection(cell);
      return;
    }
    const prev = this.selected;
    if (prev.r === cell.r && prev.c === cell.c) {
      this.clearSelection();
      return;
    }
    if (Math.abs(prev.r - cell.r) + Math.abs(prev.c - cell.c) === 1) {
      this.clearSelection();
      this.callbacks?.onSwapRequest(prev, cell);
      return;
    }
    this.setSelection(cell);
  }

  private setSelection(cell: Pos): void {
    this.selected = cell;
    this.drawSelection();
  }

  clearSelection(): void {
    this.selected = null;
    this.drawSelection();
  }

  private drawSelection(): void {
    if (!this.app) return;
    if (this.selG) {
      this.selG.destroy();
      this.selG = null;
    }
    const cell = this.selected;
    if (!cell) return;
    const g = new Graphics();
    g.roundRect(this.originX + cell.c * this.cell + 2, this.originY + cell.r * this.cell + 2, this.cell - 4, this.cell - 4, this.cell * 0.22)
      .fill({ color: 0xffffff, alpha: 0.12 })
      .stroke({ width: 3, color: 0xffe082, alpha: 0.95 });
    this.fxLayer.addChild(g);
    this.selG = g;
  }

  // ---------------------------------------------------------------- hints

  showHint(a: Pos, b: Pos): void {
    if (!this.app) return;
    this.clearHint();
    const g = new Graphics();
    for (const p of [a, b]) {
      g.roundRect(this.originX + p.c * this.cell + 3, this.originY + p.r * this.cell + 3, this.cell - 6, this.cell - 6, this.cell * 0.24)
        .stroke({ width: 4, color: 0xffe082, alpha: 1 });
    }
    this.fxLayer.addChild(g);
    this.hintG = g;
    const loop = (): void => {
      if (this.hintG !== g) return;
      g.alpha = 0.35 + 0.65 * Math.abs(Math.sin(performance.now() / 300));
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  clearHint(): void {
    if (this.hintG) {
      this.hintG.destroy();
      this.hintG = null;
    }
  }

  // ---------------------------------------------------------------- animation

  async animateSwap(a: Pos, b: Pos, valid: boolean): Promise<void> {
    if (!this.app) return;
    this.clearHint();
    const va = this.viewAt(a.r, a.c);
    const vb = this.viewAt(b.r, b.c);
    if (!va || !vb) return;
    const ax = this.cx(a.c);
    const ay = this.cy(a.r);
    const bx = this.cx(b.c);
    const by = this.cy(b.r);
    const d = this.dur(125);
    await tween(d, (t) => {
      va.container.position.set(ax + (bx - ax) * t, ay + (by - ay) * t);
      vb.container.position.set(bx + (ax - bx) * t, by + (ay - by) * t);
    });
    if (valid) {
      va.r = b.r;
      va.c = b.c;
      vb.r = a.r;
      vb.c = a.c;
    } else {
      await tween(d, (t) => {
        const k = 1 - t;
        va.container.position.set(ax + (bx - ax) * k, ay + (by - ay) * k);
        vb.container.position.set(bx + (ax - bx) * k, by + (ay - by) * k);
      });
    }
    va.container.position.set(this.cx(va.c), this.cy(va.r));
    vb.container.position.set(this.cx(vb.c), this.cy(vb.r));
  }

  async animateResult(result: MoveResult, cascadeLabel: (n: number) => void): Promise<void> {
    if (!this.app) return;
    let cascade = 0;
    for (const step of result.steps) {
      if (step.kind === 'swap' || step.kind === 'swapBack') continue;
      if (step.kind === 'clear') {
        if (step.cells.length === 0 && step.created.length === 0) continue;
        if (step.cells.length > 0) cascade++;
        cascadeLabel(cascade);
        if (step.cells.length > 0) {
          audio.playMatch(cascade);
          if (cascade >= 4) this.shake(Math.min(9, 3 + cascade));
          else if (step.cells.length >= 8) this.shake(5);
        }
        if (step.combo) {
          const mid = step.cells[Math.floor(step.cells.length / 2)] ?? { r: 3, c: 3 };
          this.popText(this.sx(mid.c), this.sy(mid.r), step.combo, 0xffe082, 900);
          audio.playSpecial('bomb');
        } else if (step.cells.length >= 4) {
          const mid = step.cells[Math.floor(step.cells.length / 2)] ?? { r: 3, c: 3 };
          this.popText(this.sx(mid.c), this.sy(mid.r), `+${step.cells.length * 30 * cascade}`, 0xffffff, 600);
        }

        const dying: TileView[] = [];
        for (const p of step.cells) {
          const v = this.viewAt(p.r, p.c);
          if (v) {
            dying.push(v);
            this.burst(this.sx(p.c), this.sy(p.r), v.color, v.special !== 'none');
            this.views.delete(v.id);
          }
        }
        for (const created of step.created) {
          const v = this.viewAt(created.pos.r, created.pos.c);
          if (v) {
            v.special = created.special;
            this.applyBadge(v);
            this.sparkle(this.sx(v.c), this.sy(v.r));
            audio.playSpecial(created.special);
          }
        }
        if (dying.length > 0) {
          const d = this.dur(150);
          await tween(d, (t) => {
            for (const v of dying) {
              v.container.scale.set(1 - 0.55 * t);
              v.container.alpha = 1 - t;
            }
          });
          for (const v of dying) this.releaseView(v);
        }
      } else if (step.kind === 'fall') {
        const spawnPerCol = new Map<number, number>();
        for (const s of step.spawns) spawnPerCol.set(s.col, (spawnPerCol.get(s.col) ?? 0) + 1);
        const anim: { v: TileView; fromY: number; toY: number; toRow: number }[] = [];
        let maxDist = 1;
        for (const m of step.moves) {
          const v = this.viewById(m.id);
          if (!v) continue;
          const fromY = this.cy(m.fromRow);
          const toY = this.cy(m.toRow);
          v.container.position.set(this.cx(m.col), fromY);
          anim.push({ v, fromY, toY, toRow: m.toRow });
          maxDist = Math.max(maxDist, Math.abs(m.toRow - m.fromRow));
        }
        for (const s of step.spawns) {
          const k = spawnPerCol.get(s.col) ?? 1;
          const v = this.addView(s.id, s.color, s.special, s.row, s.col);
          const fromY = this.cy(s.row - k);
          const toY = this.cy(s.row);
          v.container.position.set(this.cx(s.col), fromY);
          anim.push({ v, fromY, toY, toRow: s.row });
          maxDist = Math.max(maxDist, k);
        }
        if (anim.length > 0) {
          const d = this.dur(Math.min(460, 170 + maxDist * 22));
          await tween(d, (t) => {
            for (const a of anim) {
              const y = a.fromY + (a.toY - a.fromY) * t;
              a.v.container.position.y = y;
              const squash = Math.sin(Math.min(1, Math.max(0, (t - 0.82) / 0.18)) * Math.PI);
              a.v.container.scale.set(1 + 0.07 * squash, 1 - 0.09 * squash);
            }
          }, easeOutBack);
          for (const a of anim) {
            a.v.container.position.set(this.cx(a.v.c), a.toY);
            a.v.container.scale.set(1);
            a.v.r = a.toRow;
          }
        }
      } else if (step.kind === 'shuffle') {
        const d = this.dur(300);
        const items: { v: TileView; x: number; y: number }[] = [];
        for (const e of step.layout) {
          const v = this.viewById(e.id);
          if (!v) continue;
          items.push({ v, x: this.cx(e.c), y: this.cy(e.r) });
          v.r = e.r;
          v.c = e.c;
        }
        if (items.length > 0) {
          audio.playShuffle();
          await tween(d, (t) => {
            for (const it of items) {
              const ox = it.v.container.position.x;
              const oy = it.v.container.position.y;
              it.v.container.position.set(ox + (it.x - ox) * t, oy + (it.y - oy) * t);
            }
          });
          for (const it of items) it.v.container.position.set(it.x, it.y);
          this.popText(this.sx(Math.floor(step.layout[0]?.c ?? 3)), this.sy(1), 'Перемешиваем!', 0xbae6fd, 800);
        }
      }
    }
  }

  private applyBadge(v: TileView): void {
    const textures = this.textures;
    if (!textures) return;
    const tex = textures.badges[v.special];
    v.badge.visible = !!tex;
    if (tex) v.badge.texture = tex;
    this.applySize(v);
    if (tex && !this.reduce) {
      v.badge.scale.set(0.2);
      const target = this.cell * BADGE_RATIO;
      v.badge.width = target;
      v.badge.height = target;
      void tween(280, (t) => {
        const s = 0.2 + 0.8 * t;
        v.badge.scale.set((target / Math.max(1, v.badge.texture.width)) * s);
      }, easeOutBack);
    }
  }

  refreshTextures(): void {
    if (!this.callbacks) return;
    this.textures = getTokenTextures(this.callbacks.colorblind());
    for (const v of this.views.values()) {
      v.base.texture = this.textures.base[v.color] ?? this.textures.base[0]!;
      const tex = this.textures.badges[v.special];
      v.badge.visible = !!tex;
      if (tex) v.badge.texture = tex;
      this.applySize(v);
    }
  }

  // ---------------------------------------------------------------- effects

  private burst(x: number, y: number, colorIndex: number, strong: boolean): void {
    if (!this.textures || this.reduce) return;
    const palette = TOKEN_PALETTE[colorIndex] ?? TOKEN_PALETTE[0]!;
    const tint = parseInt(palette.base.slice(1), 16);
    const count = strong ? 8 : 4;
    for (let i = 0; i < count; i++) {
      if (this.activeParticles >= 160) break;
      const s = this.particlePool.pop() ?? new Sprite(this.textures.particle);
      s.texture = strong ? this.textures.sparkle : this.textures.particle;
      s.anchor.set(0.5);
      s.tint = strong ? 0xfff2b0 : tint;
      s.position.set(x, y);
      s.scale.set(strong ? 0.5 : 0.55);
      s.alpha = 1;
      s.visible = true;
      s.rotation = Math.random() * Math.PI;
      this.fxLayer.addChild(s);
      this.activeParticles++;
      const angle = Math.random() * Math.PI * 2;
      const dist = 12 + Math.random() * this.cell * (strong ? 0.85 : 0.55);
      const dur = 300 + Math.random() * 220;
      void tween(dur, (t) => {
        s.position.set(x + Math.cos(angle) * dist * t, y + Math.sin(angle) * dist * t + this.cell * 0.5 * t * t);
        s.alpha = 1 - t;
        s.scale.set((strong ? 0.55 : 0.55) * (1 - 0.55 * t));
        s.rotation += 0.04;
      }).then(() => {
        this.fxLayer.removeChild(s);
        s.visible = false;
        this.particlePool.push(s);
        this.activeParticles--;
      });
    }
  }

  private sparkle(x: number, y: number): void {
    if (!this.textures || this.reduce) return;
    const s = new Sprite(this.textures.sparkle);
    s.anchor.set(0.5);
    s.position.set(x, y);
    s.scale.set(0.2);
    s.tint = 0xfff4c0;
    this.fxLayer.addChild(s);
    void tween(360, (t) => {
      s.scale.set(0.2 + 0.9 * t);
      s.alpha = 1 - t;
      s.rotation = t * 1.2;
    }).then(() => {
      this.fxLayer.removeChild(s);
      s.destroy();
    });
  }

  private popText(x: number, y: number, text: string, color: number, holdMs: number): void {
    if (!this.app || this.reduce) return;
    const t = new Text({
      text,
      style: {
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
        fontSize: Math.max(18, Math.round(this.cell * 0.42)),
        fontWeight: '800',
        fill: color,
        stroke: { color: 0x120c33, width: 5 },
      },
    });
    t.anchor.set(0.5);
    t.position.set(x, y);
    this.fxLayer.addChild(t);
    const dur = 650 + holdMs;
    void tween(dur, (k) => {
      t.position.y = y - 46 * k;
      t.alpha = k > 0.65 ? Math.max(0, 1 - (k - 0.65) / 0.35) : 1;
    }).then(() => {
      this.fxLayer.removeChild(t);
      t.destroy();
    });
  }

  private shake(power: number): void {
    if (this.reduce) return;
    this.shakePower = power;
    this.shakeUntil = performance.now() + 180;
    if (this.shaking) return;
    this.shaking = true;
    const loop = (): void => {
      const now = performance.now();
      if (now >= this.shakeUntil || this.reduce || !this.app) {
        this.boardLayer.position.set(this.originX, this.originY);
        this.shaking = false;
        return;
      }
      const k = (this.shakeUntil - now) / 180;
      this.boardLayer.position.set(
        this.originX + (Math.random() * 2 - 1) * this.shakePower * k,
        this.originY + (Math.random() * 2 - 1) * this.shakePower * k,
      );
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  celebrate(): void {
    if (!this.app || this.reduce || !this.textures) return;
    for (let i = 0; i < 10; i++) {
      const x = this.originX + Math.random() * this.cell * (this.board?.width ?? 8);
      const y = this.originY + Math.random() * this.cell * (this.board?.height ?? 8) * 0.6;
      this.burst(x, y, Math.floor(Math.random() * 6), true);
    }
  }

  destroy(): void {
    this.destroyed = true;
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    this.hintG?.destroy();
    this.selG?.destroy();
    if (this.app) {
      const app = this.app;
      this.app = null;
      try {
        app.destroy(true, { children: true });
      } catch {
        // ignore teardown errors on iOS
      }
    }
    this.views.clear();
    this.pool = [];
    this.particlePool = [];
    this.host = null;
    this.board = null;
  }
}
