import { Application, Container, Graphics, Sprite, Text } from 'pixi.js';
import { audio } from '../audio/audio';
import type { Board } from '../core/board';
import {
  litRuneCount,
  mirrorCell,
  pathLitCount,
  type ReflectionLayer,
  type ReflectionState,
} from '../core/reflection';
import type { BlockerKind, MoveResult, ObstacleHit, Pos, ReflectionDef, Special, Step } from '../core/types';
import { getTokenTextures, islandTheme, TOKEN_PALETTE, type TokenTextures } from './textures';

interface TileView {
  id: number;
  color: number;
  special: Special;
  r: number;
  c: number;
  container: Container;
  base: Sprite;
  badge: Sprite;
  keySprite: Sprite;
}

interface PooledView {
  container: Container;
  base: Sprite;
  badge: Sprite;
  keySprite: Sprite;
}

interface CellFx {
  blocker?: Sprite;
  ice?: Sprite;
  chain?: Sprite;
  fog?: Sprite;
  dark?: Sprite;
  heat?: Sprite;
}

interface ArtifactView {
  id: number;
  r: number;
  c: number;
  sprite: Sprite;
}

export interface BoardViewCallbacks {
  reduceMotion: () => boolean;
  colorblind: () => boolean;
  fastAnimations: () => boolean;
  shakeEnabled: () => boolean;
  onSwapRequest: (a: Pos, b: Pos) => void;
  /** Двойное касание по бонусу: запуск на месте. */
  onActivateBonus?: (pos: Pos) => void;
  /** Первое выделение бонуса — подсказка игроку. */
  onBonusSelected?: (special: Special) => void;
  onCollectToken?: (color: number, clientX: number, clientY: number) => void;
  islandId?: () => number;
}

const easeOutCubic = (t: number): number => 1 - Math.pow(1 - t, 3);
/** Standalone bonus medallion diameter relative to a cell (no gem underneath). */
const BONUS_RATIO = 1.12;
/** Cell overlays (blockers, ice, fog, darkness) fill the whole cell. */
const OVERLAY_RATIO = 1.04;
const ARTIFACT_RATIO = 0.98;
const KEY_RATIO = 0.46;
const TEXTURE_SIZE = 160;
const KEY_TEXTURE_SIZE = 64;
const easeOutBack = (t: number): number => {
  const c1 = 1.15;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};

type MatchTier = 'triple' | 'quad' | 'line' | 'combo';

function matchTier(size: number, combo: boolean): MatchTier {
  if (combo) return 'combo';
  if (size >= 5) return 'line';
  if (size === 4) return 'quad';
  return 'triple';
}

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
  private tilesLayer = new Container();
  private cellFxLayer = new Container();
  private reflectionLayer = new Container();
  private fxLayer = new Container();

  private views = new Map<number, TileView>();
  private pool: PooledView[] = [];
  private cellFx = new Map<number, CellFx>();
  private artifactViews = new Map<number, ArtifactView>();
  private particlePool: Sprite[] = [];
  private activeParticles = 0;

  private cell = 44;
  private originX = 0;
  private originY = 0;
  private resizeObserver: ResizeObserver | null = null;
  private destroyed = false;

  private selected: Pos | null = null;
  private pickCallback: ((pos: Pos) => void) | null = null;
  private selG: Graphics | null = null;
  private hintG: Graphics | null = null;
  private fusionG: Graphics | null = null;
  private fusionCells: Pos[] = [];
  private fusionColor = 0xffe082;

  private reflectionG: Graphics | null = null;
  private reflectionInfo: { def: ReflectionDef; state: ReflectionState; layer: ReflectionLayer } | null = null;
  private reflectionSig = '';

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

    this.textures = getTokenTextures(callbacks.colorblind(), islandTheme(callbacks.islandId?.() ?? 1).id);
    this.boardLayer.addChild(this.tilesLayer, this.cellFxLayer);
    this.app.stage.addChild(this.bgLayer, this.maskG, this.boardLayer, this.reflectionLayer, this.fxLayer);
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

  setBoard(board: Board, pop = true): void {
    if (!this.app || !this.textures) return;
    this.board = board;
    this.pickCallback = null;
    this.clearSelection();
    this.clearHint();
    this.clearFusionPreview();
    for (const v of [...this.views.values()]) this.releaseView(v);
    this.views.clear();
    this.clearOverlays();
    this.clearArtifacts();
    this.app.resize();
    this.layout();
    for (let r = 0; r < board.height; r++) {
      for (let c = 0; c < board.width; c++) {
        const tile = board.get(r, c);
        if (tile) this.addView(tile.id, tile.color, tile.special, r, c, pop, !!tile.key);
      }
    }
    this.buildOverlays();
    this.buildArtifacts();
    this.positionOverlays();
  }

  /** Rebuilds every sprite from the current Board state (used after a boss attack). */
  refreshBoard(): void {
    if (!this.app || !this.board) return;
    this.setBoard(this.board, false);
  }

  private clearOverlays(): void {
    for (const fx of this.cellFx.values()) {
      for (const spr of [fx.blocker, fx.ice, fx.chain, fx.fog, fx.dark, fx.heat]) {
        if (!spr) continue;
        spr.parent?.removeChild(spr);
        if (!spr.destroyed) spr.destroy();
      }
    }
    this.cellFx.clear();
  }

  private clearArtifacts(): void {
    for (const av of this.artifactViews.values()) {
      av.sprite.parent?.removeChild(av.sprite);
      if (!av.sprite.destroyed) av.sprite.destroy();
    }
    this.artifactViews.clear();
  }

  private blockerTexture(kind: BlockerKind, hp: number): ReturnType<typeof getTokenTextures>['fog'] {
    const tex = this.textures!;
    const arr = tex.blockers[kind];
    return arr[Math.min(arr.length - 1, Math.max(0, hp - 1))] ?? arr[0]!;
  }

  private makeOverlaySprite(texture: Sprite['texture']): Sprite {
    const s = new Sprite(texture);
    s.anchor.set(0.5);
    return s;
  }

  private buildOverlays(): void {
    const tex = this.textures;
    const board = this.board;
    if (!tex || !board) return;
    const W = board.width;
    const H = board.height;
    for (let r = 0; r < H; r++) {
      for (let c = 0; c < W; c++) {
        const i = r * W + c;
        const fx: CellFx = {};
        const blocker = board.blockers[i];
        if (blocker) fx.blocker = this.makeOverlaySprite(this.blockerTexture(blocker.kind, blocker.hp));
        const ice = board.ice[i]!;
        if (ice > 0) fx.ice = this.makeOverlaySprite(tex.ice[Math.min(1, ice - 1)] ?? tex.ice[0]!);
        const tile = board.get(r, c);
        const chain = tile?.chain ?? 0;
        if (chain > 0 && ice <= 0) fx.chain = this.makeOverlaySprite(tex.chain[Math.min(1, chain - 1)] ?? tex.chain[0]!);
        if (board.fog[i]! > 0) fx.fog = this.makeOverlaySprite(tex.fog);
        if (board.dark[i]! > 0) fx.dark = this.makeOverlaySprite(tex.dark);
        const heat = board.heat[i] ?? 0;
        if (heat > 0) fx.heat = this.makeOverlaySprite(tex.heat[Math.min(1, heat - 1)] ?? tex.heat[0]!);
        if (!fx.blocker && !fx.ice && !fx.chain && !fx.fog && !fx.dark && !fx.heat) continue;
        this.cellFx.set(i, fx);
        for (const spr of [fx.blocker, fx.ice, fx.chain, fx.fog, fx.dark, fx.heat]) {
          if (spr) this.cellFxLayer.addChild(spr);
        }
      }
    }
  }

  private buildArtifacts(): void {
    const tex = this.textures;
    const board = this.board;
    if (!tex || !board) return;
    const W = board.width;
    const H = board.height;
    for (let r = 0; r < H; r++) {
      for (let c = 0; c < W; c++) {
        const art = board.artifacts[r * W + c];
        if (!art) continue;
        const sprite = this.makeOverlaySprite(tex.artifact);
        this.tilesLayer.addChild(sprite);
        this.artifactViews.set(art.id, { id: art.id, r, c, sprite });
      }
    }
  }

  private positionOverlays(): void {
    const board = this.board;
    if (!board) return;
    const W = board.width;
    const k = (this.cell * OVERLAY_RATIO) / TEXTURE_SIZE;
    for (const [i, fx] of this.cellFx) {
      const r = Math.floor(i / W);
      const c = i % W;
      for (const spr of [fx.blocker, fx.ice, fx.chain, fx.fog, fx.dark, fx.heat]) {
        if (!spr) continue;
        spr.position.set(this.cx(c), this.cy(r));
        spr.scale.set(k, k);
      }
    }
    const ak = (this.cell * ARTIFACT_RATIO) / TEXTURE_SIZE;
    for (const av of this.artifactViews.values()) {
      av.sprite.position.set(this.cx(av.c), this.cy(av.r));
      av.sprite.scale.set(ak, ak);
    }
  }

  private layout(): void {
    const app = this.app;
    const board = this.board;
    if (!app || !board) return;
    const w = app.screen.width;
    const h = app.screen.height;
    if (w < 20 || h < 20) return;
    const pad = 2;
    const cell = Math.min((w - pad * 2) / board.width, (h - pad * 2) / board.height);
    this.cell = Math.max(20, cell);
    this.originX = (w - this.cell * board.width) / 2;
    this.originY = (h - this.cell * board.height) / 2;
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
        if (board.hole[r * board.width + c]) continue;
        const even = (r + c) % 2 === 0;
        this.bgLayer
          .roundRect(this.originX + c * this.cell + 3, this.originY + r * this.cell + 3, this.cell - 6, this.cell - 6, this.cell * 0.2)
          .fill({ color: even ? 0xffffff : 0x9f8fff, alpha: even ? 0.055 : 0.09 });
      }
    }
    this.drawMechanisms();

    this.maskG.clear();
    this.maskG.roundRect(this.originX, this.originY, bw, bh, this.cell * 0.26).fill(0xffffff);

    for (const v of this.views.values()) {
      this.applySize(v);
      v.container.position.set(this.cx(v.c), this.cy(v.r));
    }
    this.positionOverlays();
    this.drawFusionPreview();
    this.syncReflectionDrawing();
  }

  /** Portals and conveyors live under the tiles and never move. */
  private drawMechanisms(): void {
    const board = this.board;
    if (!board) return;
    const W = board.width;
    const H = board.height;
    const g = this.bgLayer;
    const seenPortal = new Set<number>();
    const portalColours = [0x38bdf8, 0xc084fc, 0xfbbf24];
    const ring = (cx: number, cy: number, radius: number, width: number, color: number, alpha: number): void => {
      // moveTo before arc: without it Pixi connects the new arc to the previous path with a long line.
      g.moveTo(cx + radius, cy);
      g.arc(cx, cy, radius, 0, Math.PI * 2);
      g.stroke({ width, color, alpha });
    };
    const arc = (cx: number, cy: number, radius: number, a0: number, a1: number, width: number, color: number, alpha: number): void => {
      g.moveTo(cx + Math.cos(a0) * radius, cy + Math.sin(a0) * radius);
      g.arc(cx, cy, radius, a0, a1);
      g.stroke({ width, color, alpha });
    };
    for (let r = 0; r < H; r++) {
      for (let c = 0; c < W; c++) {
        const id = board.portal[r * W + c]!;
        if (id <= 0 || seenPortal.has(id)) continue;
        seenPortal.add(id);
        const colour = portalColours[(id - 1) % portalColours.length]!;
        for (let i = 0; i < board.portal.length; i++) {
          if (board.portal[i] !== id) continue;
          const pr = Math.floor(i / W);
          const pc = i % W;
          const x = this.originX + this.cx(pc);
          const y = this.originY + this.cy(pr);
          const rad = this.cell * 0.36;
          g.circle(x, y, rad).fill({ color: 0x0b0824, alpha: 0.55 });
          ring(x, y, rad, Math.max(2, this.cell * 0.075), colour, 0.9);
          arc(x, y, rad * 0.55, 0.6, 3.9, Math.max(2, this.cell * 0.055), 0xffffff, 0.75);
          g.circle(x, y, this.cell * 0.07).fill({ color: 0xffffff, alpha: 0.85 });
        }
      }
    }
    for (const belt of board.belts) {
      const n = belt.cells.length;
      if (n === 0) continue;
      for (let i = 0; i < n; i++) {
        const p = belt.cells[i]!;
        const next = belt.cells[(i + belt.dir + n) % n]!;
        const x = this.originX + this.cx(p.c);
        const y = this.originY + this.cy(p.r);
        const half = this.cell * 0.42;
        g.roundRect(x - half, y - half, half * 2, half * 2, this.cell * 0.22).fill({ color: 0x22d3ee, alpha: 0.14 });
        g.roundRect(x - half, y - half, half * 2, half * 2, this.cell * 0.22).stroke({ width: 1.5, color: 0x67e8f9, alpha: 0.35 });
        const dx = next.c - p.c;
        const dy = next.r - p.r;
        const ang = Math.atan2(dy, dx);
        const size = this.cell * 0.2;
        const tipX = x + Math.cos(ang) * this.cell * 0.22;
        const tipY = y + Math.sin(ang) * this.cell * 0.22;
        const leftX = tipX - Math.cos(ang - 0.9) * size;
        const leftY = tipY - Math.sin(ang - 0.9) * size;
        const rightX = tipX - Math.cos(ang + 0.9) * size;
        const rightY = tipY - Math.sin(ang + 0.9) * size;
        g.moveTo(leftX, leftY)
          .lineTo(tipX, tipY)
          .lineTo(rightX, rightY)
          .stroke({ width: Math.max(2.5, this.cell * 0.085), color: 0x67e8f9, alpha: 0.8 });
      }
    }
    // Changing cells: a violet frame with two cycling arcs.
    for (let r = 0; r < H; r++) {
      for (let c = 0; c < W; c++) {
        if (!board.shiftCell[r * W + c]) continue;
        const x = this.originX + this.cx(c);
        const y = this.originY + this.cy(r);
        const half = this.cell * 0.43;
        g.roundRect(x - half, y - half, half * 2, half * 2, this.cell * 0.22).fill({ color: 0xa78bfa, alpha: 0.14 });
        g.roundRect(x - half, y - half, half * 2, half * 2, this.cell * 0.22).stroke({ width: 2, color: 0xc4b5fd, alpha: 0.6 });
        arc(x, y, this.cell * 0.27, -0.4, 1.2, Math.max(2, this.cell * 0.07), 0xe9d5ff, 0.85);
        arc(x, y, this.cell * 0.27, 2.7, 4.3, Math.max(2, this.cell * 0.07), 0xe9d5ff, 0.85);
      }
    }
  }

  private applySize(v: TileView): void {
    if (v.special !== 'none') {
      v.base.position.set(0, 0);
      const bs = this.cell * BONUS_RATIO;
      v.badge.width = bs;
      v.badge.height = bs;
      v.badge.position.set(0, 0);
    } else {
      const size = this.cell * 1.06;
      v.base.width = size;
      v.base.height = size;
      v.base.position.set(0, 0);
      v.badge.position.set(0, 0);
    }
    const ks = (this.cell * KEY_RATIO) / KEY_TEXTURE_SIZE;
    v.keySprite.scale.set(ks, ks);
    v.keySprite.position.set(-this.cell * 0.3, -this.cell * 0.3);
  }

  /** Синхронизирует внешний вид фишки с её цветом и бонусом. */
  private applyLook(v: TileView): void {
    const tex = this.textures;
    if (!tex) return;
    const isBonus = v.special !== 'none';
    if (isBonus) v.color = -1;
    v.base.visible = !isBonus;
    if (!isBonus) {
      const idx = Math.max(0, Math.min(tex.base.length - 1, v.color));
      v.base.texture = tex.base[idx] ?? tex.base[0]!;
    }
    const badgeTex = isBonus ? tex.badges[v.special] : null;
    v.badge.visible = !!badgeTex;
    if (badgeTex) v.badge.texture = badgeTex;
    this.applySize(v);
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

  private addView(id: number, color: number, special: Special, r: number, c: number, pop = false, key = false): TileView {
    const textures = this.textures;
    if (!textures) throw new Error('Textures are not ready');
    const pooled = this.pool.pop();
    let container: Container;
    let base: Sprite;
    let badge: Sprite;
    let keySprite: Sprite;
    if (pooled) {
      container = pooled.container;
      base = pooled.base;
      badge = pooled.badge;
      keySprite = pooled.keySprite;
    } else {
      container = new Container();
      base = new Sprite();
      base.anchor.set(0.5);
      badge = new Sprite();
      badge.anchor.set(0.5);
      keySprite = new Sprite();
      keySprite.anchor.set(0.5);
      container.addChild(base, badge, keySprite);
    }
    base.visible = true;
    base.texture = textures.base[Math.max(0, color)] ?? textures.base[0]!;
    const badgeTex = textures.badges[special];
    badge.visible = !!badgeTex;
    if (badgeTex) badge.texture = badgeTex;
    keySprite.texture = textures.key;
    keySprite.visible = key;
    container.visible = true;
    container.alpha = 1;
    container.position.set(this.cx(c), this.cy(r));
    const view: TileView = { id, color, special, r, c, container, base, badge, keySprite };
    this.applyLook(view);
    this.tilesLayer.addChild(container);
    this.views.set(id, view);
    if (pop && !this.reduce) {
      container.scale.set(0.3);
      void this.anim(this.dur(280), (t) => container.scale.set(0.3 + 0.7 * t), easeOutBack);
    }
    return view;
  }

  private releaseView(v: TileView): void {
    if (v.container.parent) v.container.parent.removeChild(v.container);
    v.container.scale.set(1);
    v.container.alpha = 1;
    v.container.visible = true;
    this.pool.push({ container: v.container, base: v.base, badge: v.badge, keySprite: v.keySprite });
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
    if (this.reduce) return 0;
    return ms / (this.callbacks?.fastAnimations() ? 1.6 : 1);
  }

  /** Tween that never touches Pixi objects after the view was destroyed. */
  private anim(duration: number, update: (t: number) => void, ease?: (t: number) => number): Promise<void> {
    return tween(
      duration,
      (t) => {
        if (this.destroyed) return;
        update(t);
      },
      ease,
    );
  }

  // ---------------------------------------------------------------- input

  private bindInput(): void {
    const el = this.app?.canvas;
    if (!el) return;
    let startX = 0;
    let startY = 0;
    let startCell: Pos | null = null;
    let swiped = false;
    let activePointer: number | null = null;

    const pointToPos = (clientX: number, clientY: number): { x: number; y: number } => {
      const rect = el.getBoundingClientRect();
      const app = this.app;
      const scaleX = app ? app.screen.width / Math.max(1, rect.width) : 1;
      const scaleY = app ? app.screen.height / Math.max(1, rect.height) : 1;
      return { x: (clientX - rect.left) * scaleX, y: (clientY - rect.top) * scaleY };
    };

    el.addEventListener('pointerdown', (e) => {
      audio.unlock();
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (activePointer !== null) return;
      activePointer = e.pointerId;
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
      if (e.pointerId !== activePointer || !startCell || swiped || this.pickCallback) return;
      const p = pointToPos(e.clientX, e.clientY);
      const dx = p.x - startX;
      const dy = p.y - startY;
      const threshold = Math.max(14, this.cell * 0.26);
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
      if (e.pointerId !== activePointer) return;
      if (!swiped && startCell) {
        const p = pointToPos(e.clientX, e.clientY);
        const upCell = this.posFromPoint(p.x, p.y);
        this.handleTap(upCell ?? startCell);
      }
      activePointer = null;
      startCell = null;
      swiped = false;
      try {
        el.releasePointerCapture(e.pointerId);
      } catch {
        // already released by the browser
      }
    });

    el.addEventListener('pointercancel', (e) => {
      if (e.pointerId !== activePointer) return;
      activePointer = null;
      startCell = null;
      swiped = false;
    });

    el.addEventListener('lostpointercapture', (e) => {
      if (e.pointerId !== activePointer) return;
      activePointer = null;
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
    if (this.pickCallback) {
      const cb = this.pickCallback;
      this.pickCallback = null;
      this.clearSelection();
      cb(cell);
      return;
    }
    if (!this.board?.get(cell.r, cell.c)) {
      // A blocker or an artifact is not a piece: ignore the tap instead of selecting it.
      this.clearSelection();
      return;
    }
    if (!this.selected) {
      this.setSelection(cell);
      return;
    }
    const prev = this.selected;
    if (prev.r === cell.r && prev.c === cell.c) {
      const tile = this.board?.get(cell.r, cell.c);
      this.clearSelection();
      // Повторное касание по выбранному бонусу запускает его на месте.
      if (tile && tile.special !== 'none') this.callbacks?.onActivateBonus?.(cell);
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
    const tile = this.board?.get(cell.r, cell.c);
    if (tile && tile.special !== 'none') this.callbacks?.onBonusSelected?.(tile.special);
  }

  clearSelection(): void {
    this.selected = null;
    this.drawSelection();
  }

  /** The next tap on the board goes to the callback (hammer booster target pick). */
  pickCellOnce(cb: (pos: Pos) => void): void {
    this.pickCallback = cb;
    this.clearSelection();
  }

  cancelPick(): void {
    this.pickCallback = null;
  }

  /** Shows a bonus created outside a match (starter booster or star rain). */
  applyCreatedSpecial(pos: Pos, special: Special): void {
    if (!this.app) return;
    const v = this.viewAt(pos.r, pos.c);
    if (!v) return;
    v.special = special;
    v.color = -1;
    this.applyBadge(v);
    this.sparkle(this.sx(pos.c), this.sy(pos.r));
    audio.playSpecial(special);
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

  // ---------------------------------------------------------------- reflection

  /** Показывает руны, путь света и существо поверх активного слоя поля. */
  setReflection(info: { def: ReflectionDef; state: ReflectionState; layer: ReflectionLayer } | null): void {
    this.reflectionInfo = info;
    if (!this.app) return;
    this.syncReflectionDrawing();
  }

  private reflectionSignature(info: { def: ReflectionDef; state: ReflectionState; layer: ReflectionLayer }): string {
    return [
      info.layer,
      info.state.rescued ? 1 : 0,
      info.state.lit.map((v) => (v ? '1' : '0')).join(''),
      this.board?.width ?? 0,
      this.board?.height ?? 0,
      Math.round(this.originX),
      Math.round(this.originY),
      Math.round(this.cell),
    ].join('|');
  }

  private syncReflectionDrawing(): void {
    const info = this.reflectionInfo;
    if (!info || !this.board || !this.app) {
      this.clearReflection();
      return;
    }
    const sig = this.reflectionSignature(info);
    if (sig === this.reflectionSig && this.reflectionG) return;
    this.drawReflection();
  }

  private clearReflection(): void {
    this.reflectionSig = '';
    if (this.reflectionG) {
      this.reflectionG.destroy();
      this.reflectionG = null;
    }
  }

  private drawReflection(): void {
    if (this.reflectionG) {
      this.reflectionG.destroy();
      this.reflectionG = null;
    }
    const info = this.reflectionInfo;
    const board = this.board;
    if (!this.app || !info || !board) return;
    const { def, state, layer } = info;
    const W = board.width;
    const cell = this.cell;
    const g = new Graphics();
    const center = (p: Pos): { x: number; y: number } => ({
      x: this.originX + this.cx(p.c),
      y: this.originY + this.cy(p.r),
    });
    const toLayer = (p: Pos): Pos => (layer === 'reflection' ? p : mirrorCell(p, W));
    const pathLit = pathLitCount(state, def);
    const rescued = state.rescued;

    if (layer === 'real') {
      // Обратный слой: только отголоски связи — зеркальные метки пути и рун.
      for (let i = 0; i < def.path.length; i++) {
        const p = toLayer(def.path[i]!);
        const { x, y } = center(p);
        const on = i < pathLit;
        g.circle(x, y, cell * 0.07).fill({ color: on ? 0x7dd3fc : 0xb9a6ff, alpha: on ? 0.35 : 0.18 });
      }
      for (let i = 0; i < def.runes.length; i++) {
        const p = toLayer(def.runes[i]!);
        const { x, y } = center(p);
        const lit = state.lit[i] ?? false;
        g.circle(x, y, cell * 0.22).stroke({
          width: lit ? Math.max(2.5, cell * 0.075) : Math.max(1.5, cell * 0.04),
          color: lit ? 0xffe08a : 0xb9a6ff,
          alpha: lit ? 0.9 : 0.4,
        });
        if (lit) g.circle(x, y, cell * 0.09).fill({ color: 0xfff3b0, alpha: 0.9 });
      }
    } else {
      // Слой Отражения: клетки пути света и горящая линия через зажжённые клетки.
      for (let i = 0; i < def.path.length; i++) {
        const { x, y } = center(def.path[i]!);
        const on = i < pathLit;
        const half = cell * 0.38;
        g.roundRect(x - half, y - half, half * 2, half * 2, cell * 0.24)
          .fill({ color: on ? 0x7dd3fc : 0x5b4bb5, alpha: on ? 0.3 : 0.2 })
          .stroke({ width: on ? 2.5 : 1.5, color: on ? 0xbfe4ff : 0xb9a6ff, alpha: on ? 0.9 : 0.45 });
      }
      const lineColor = rescued ? 0xffe08a : 0x7dd3fc;
      for (let i = 1; i < pathLit; i++) {
        const a = center(def.path[i - 1]!);
        const b = center(def.path[i]!);
        g.moveTo(a.x, a.y)
          .lineTo(b.x, b.y)
          .stroke({ width: Math.max(2.5, cell * 0.1), color: lineColor, alpha: 0.8 });
      }
      // Руны.
      for (let i = 0; i < def.runes.length; i++) {
        const { x, y } = center(def.runes[i]!);
        const lit = state.lit[i] ?? false;
        if (lit) g.circle(x, y, cell * 0.36).fill({ color: 0xffe08a, alpha: 0.28 });
        else g.circle(x, y, cell * 0.33).fill({ color: 0x1b1040, alpha: 0.5 });
        const d = cell * 0.2;
        g.moveTo(x, y - d)
          .lineTo(x + d, y)
          .lineTo(x, y + d)
          .lineTo(x - d, y)
          .fill({ color: lit ? 0xfff3b0 : 0xc4b5fd, alpha: lit ? 0.95 : 0.75 })
          .stroke({ width: lit ? 2.5 : 2, color: lit ? 0xffe08a : 0xe9d5ff, alpha: 0.95 });
        if (lit) g.circle(x, y, cell * 0.42).stroke({ width: 2, color: 0xffe08a, alpha: 0.85 });
      }
      // Существо в конце пути света.
      const c = center(def.creature);
      const bodyColor = rescued ? 0xffd66b : 0xb9a6ff;
      const glowColor = rescued ? 0xffe08a : 0x7dd3fc;
      g.circle(c.x, c.y, cell * 0.46).fill({ color: glowColor, alpha: rescued ? 0.3 : 0.18 });
      g.circle(c.x, c.y, cell * 0.42).stroke({ width: 2, color: glowColor, alpha: rescued ? 0.85 : 0.45 });
      g.moveTo(c.x - cell * 0.2, c.y - cell * 0.12)
        .lineTo(c.x - cell * 0.12, c.y - cell * 0.36)
        .lineTo(c.x - cell * 0.02, c.y - cell * 0.2)
        .fill({ color: bodyColor, alpha: 0.95 });
      g.moveTo(c.x + cell * 0.2, c.y - cell * 0.12)
        .lineTo(c.x + cell * 0.12, c.y - cell * 0.36)
        .lineTo(c.x + cell * 0.02, c.y - cell * 0.2)
        .fill({ color: bodyColor, alpha: 0.95 });
      g.circle(c.x, c.y + cell * 0.02, cell * 0.24)
        .fill({ color: bodyColor, alpha: 0.95 })
        .stroke({ width: 2, color: rescued ? 0xfff3b0 : 0xe9d5ff, alpha: 0.9 });
      g.circle(c.x - cell * 0.09, c.y, cell * 0.035).fill({ color: 0x2a1d5c, alpha: 0.95 });
      g.circle(c.x + cell * 0.09, c.y, cell * 0.035).fill({ color: 0x2a1d5c, alpha: 0.95 });
      if (rescued) {
        const r = cell * 0.1;
        for (const [dx, dy] of [
          [-0.34, -0.3],
          [0.36, -0.24],
          [0.3, 0.34],
        ] as [number, number][]) {
          const sx = c.x + cell * dx;
          const sy = c.y + cell * dy;
          g.moveTo(sx, sy - r)
            .lineTo(sx + r * 0.6, sy)
            .lineTo(sx, sy + r)
            .lineTo(sx - r * 0.6, sy)
            .fill({ color: 0xfff3b0, alpha: 0.9 });
        }
      }
    }
    this.reflectionLayer.addChild(g);
    this.reflectionG = g;
    this.reflectionSig = this.reflectionSignature(info);
  }

  // ---------------------------------------------------------------- fusion preview

  /** Подсвечивает клетки, которые затронет выбранное слияние стихий. */
  showFusionPreview(cells: Pos[], color = 0xffe082): void {
    this.fusionCells = cells;
    this.fusionColor = color;
    this.drawFusionPreview();
  }

  clearFusionPreview(): void {
    this.fusionCells = [];
    if (this.fusionG) {
      this.fusionG.destroy();
      this.fusionG = null;
    }
  }

  private drawFusionPreview(): void {
    if (!this.app) return;
    if (this.fusionG) {
      this.fusionG.destroy();
      this.fusionG = null;
    }
    if (this.fusionCells.length === 0) return;
    const g = new Graphics();
    const color = this.fusionColor;
    for (const p of this.fusionCells) {
      const x = this.originX + p.c * this.cell;
      const y = this.originY + p.r * this.cell;
      g.roundRect(x + 2, y + 2, this.cell - 4, this.cell - 4, this.cell * 0.22)
        .fill({ color, alpha: 0.16 })
        .stroke({ width: 3, color, alpha: 0.9 });
    }
    g.alpha = 0.85;
    this.fxLayer.addChild(g);
    this.fusionG = g;
    if (this.reduce) return;
    const loop = (): void => {
      if (this.fusionG !== g) return;
      g.alpha = 0.5 + 0.5 * Math.abs(Math.sin(performance.now() / 360));
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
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
    await this.anim(d, (t) => {
      va.container.position.set(ax + (bx - ax) * t, ay + (by - ay) * t);
      vb.container.position.set(bx + (ax - bx) * t, by + (ay - by) * t);
    });
    if (valid) {
      va.r = b.r;
      va.c = b.c;
      vb.r = a.r;
      vb.c = a.c;
    } else {
      await this.anim(d, (t) => {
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
      if (step.kind === 'mirror') {
        await this.animateSwap(step.a, step.b, true);
        this.sparkle(this.sx(step.a.c), this.sy(step.a.r));
        audio.playUi();
        continue;
      }
      if (step.kind === 'clear') {
        if (step.cells.length === 0 && step.created.length === 0 && step.hits.length === 0) continue;
        if (step.cells.length > 0) cascade++;
        cascadeLabel(cascade);
        if (step.cells.length > 0) {
          audio.playMatch(cascade);
          if (cascade >= 4) this.shake(Math.min(9, 3 + cascade));
          else if (step.cells.length >= 8) this.shake(5);
          const center = step.cells[Math.floor(step.cells.length / 2)] ?? { r: 3, c: 3 };
          this.matchFeedback(step.cells.length, step.combo !== null, cascade, this.sx(center.c), this.sy(center.r));
        }
        if (step.combo) {
          const mid = step.cells[Math.floor(step.cells.length / 2)] ?? { r: 3, c: 3 };
          this.popText(this.sx(mid.c), this.sy(mid.r), step.combo, 0xffe082, 900);
          audio.playSpecial('bomb');
        } else if (step.cells.length >= 4) {
          const mid = step.cells[Math.floor(step.cells.length / 2)] ?? { r: 3, c: 3 };
          this.popText(this.sx(mid.c), this.sy(mid.r), `+${step.cells.length * 30 * cascade}`, 0xffffff, 600);
        }
        if (step.hits.length > 0) {
          this.applyHits(step.hits);
          this.shake(Math.min(6, 2 + step.hits.length * 0.6));
        }

        const dying: TileView[] = [];
        const liveApp = this.app;
        const canvasRect = liveApp?.canvas.getBoundingClientRect();
        let flying = 0;
        for (const p of step.cells) {
          const v = this.viewAt(p.r, p.c);
          if (v) {
            if (flying < 3 && canvasRect && liveApp && v.special === 'none' && this.callbacks?.onCollectToken) {
              const scaleX = canvasRect.width / Math.max(1, liveApp.screen.width);
              const scaleY = canvasRect.height / Math.max(1, liveApp.screen.height);
              this.callbacks.onCollectToken(
                v.color,
                canvasRect.left + (this.originX + this.sx(p.c)) * scaleX,
                canvasRect.top + (this.originY + this.sy(p.r)) * scaleY,
              );
              flying++;
            }
            dying.push(v);
            this.views.delete(v.id);
          }
        }
        if (dying.length > 0) await this.animateClearTiles(dying, step.combo !== null);
        for (const created of step.created) {
          const existing = this.viewAt(created.pos.r, created.pos.c);
          if (existing) {
            existing.special = created.special;
            existing.color = -1;
            this.applyBadge(existing);
          } else {
            this.addView(created.id, -1, created.special, created.pos.r, created.pos.c, true, false);
          }
          this.sparkle(this.sx(created.pos.c), this.sy(created.pos.r));
          audio.playSpecial(created.special);
        }
      } else if (step.kind === 'fall') {
        await Promise.all([this.animateFallMoves(step), this.animateArtifactMoves(step)]);
        if (step.collected.length > 0) await this.animateCollected(step.collected);
      } else if (step.kind === 'belt') {
        await this.animateBelt(step.moves);
      } else if (step.kind === 'shift') {
        for (const e of step.entries) {
          const v = this.viewAt(e.r, e.c);
          if (!v) continue;
          v.color = e.color;
          v.special = 'none';
          this.applyLook(v);
          this.sparkle(this.sx(e.c), this.sy(e.r));
        }
        audio.playUi();
      } else if (step.kind === 'shuffle') {
        const d = this.dur(300);
        const items: { v: TileView; x: number; y: number; r: number; c: number }[] = [];
        for (const e of step.layout) {
          const v = this.viewById(e.id);
          if (!v) continue;
          if (v.special !== e.special || (e.special === 'none' && v.color !== e.color)) {
            v.special = e.special;
            v.color = e.special !== 'none' ? -1 : e.color;
            this.applyLook(v);
          }
          items.push({ v, x: this.cx(e.c), y: this.cy(e.r), r: e.r, c: e.c });
          v.r = e.r;
          v.c = e.c;
        }
        if (items.length > 0) {
          audio.playShuffle();
          await this.anim(d, (t) => {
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

  /**
   * Matches pop quickly. A bonus or a combo charges briefly, sends a shockwave
   * from the firing cell and wipes its area in a visible outward wave.
   */
  private async animateClearTiles(dying: TileView[], combo: boolean): Promise<void> {
    if (dying.length === 0) return;
    if (this.reduce) {
      for (const v of dying) this.releaseView(v);
      return;
    }
    const origins = dying.filter((v) => v.special !== 'none');
    if (!combo && origins.length === 0) {
      const d = this.dur(160);
      for (const v of dying) this.burst(this.sx(v.c), this.sy(v.r), v.color, false);
      await this.anim(d, (t) => {
        const lift = Math.sin(Math.min(1, t * 2.2) * Math.PI * 0.5);
        const scale = (1 + 0.12 * lift) * (1 - 0.55 * t);
        const alpha = 1 - t * t;
        for (const v of dying) {
          v.container.scale.set(scale);
          v.container.alpha = alpha;
        }
      });
      for (const v of dying) this.releaseView(v);
      return;
    }

    const centers = origins.length > 0 ? origins : [dying[Math.floor(dying.length / 2)]!];
    for (const o of centers.slice(0, 4)) {
      const x = this.sx(o.c);
      const y = this.sy(o.r);
      this.ring(x, y, 0xffe692, this.cell * (combo ? 3.4 : 2.6), this.dur(combo ? 680 : 560), 4.5);
      this.ring(x, y, 0x9ff6ff, this.cell * (combo ? 2.1 : 1.6), this.dur(combo ? 540 : 460), 2.5);
      if (o.special !== 'none' || combo) this.ring(x, y, 0xfff6c5, this.cell * 0.95, this.dur(260), 3.5);
    }
    this.shake(Math.min(10, (combo ? 5 : 3.4) + Math.min(5, dying.length * 0.14)));

    const baseDur = Math.max(1, this.dur(combo ? 460 : 380));
    const maxDelay = this.dur(combo ? 300 : 240);
    const chargePortion = 0.36;
    const items = dying.map((v) => {
      let dist = 99;
      for (const o of centers) dist = Math.min(dist, Math.abs(v.r - o.r) + Math.abs(v.c - o.c));
      return {
        v,
        x: this.sx(v.c),
        y: this.sy(v.r),
        delay: Math.min(maxDelay, dist * (maxDelay / 5)),
        activationOrigin: origins.includes(v) || (combo && centers.includes(v)),
        burst: false,
      };
    });
    const total = baseDur + maxDelay;
    await this.anim(total, (t) => {
      const time = t * total;
      for (const it of items) {
        const local = Math.min(1, Math.max(0, (time - it.delay) / baseDur));
        if (!it.burst && local >= chargePortion) {
          it.burst = true;
          this.burst(it.x, it.y, it.v.color, it.v.special !== 'none' || combo);
        }
        const v = it.v;
        const peakScale = it.activationOrigin ? 1.38 : 1.2;
        if (local < chargePortion) {
          v.container.scale.set(1 + (peakScale - 1) * (local / chargePortion));
          v.container.alpha = 1;
        } else {
          const k = (local - chargePortion) / (1 - chargePortion);
          v.container.scale.set(peakScale * (1 - 0.66 * k * k));
          v.container.alpha = 1 - k * k;
        }
      }
    });
    for (const v of dying) this.releaseView(v);
  }

  private ring(x: number, y: number, color: number, radius: number, durMs: number, width: number): void {
    if (!this.app || this.reduce) return;
    const g = new Graphics();
    g.circle(0, 0, radius).stroke({ width, color, alpha: 0.85 });
    g.position.set(x, y);
    g.scale.set(0.12);
    this.fxLayer.addChild(g);
    void this.anim(durMs, (t) => {
      const k = easeOutCubic(t);
      g.scale.set(0.12 + 0.88 * k);
      g.alpha = 1 - t;
    }).then(() => {
      if (this.destroyed) return;
      this.fxLayer.removeChild(g);
      g.destroy();
    });
  }

  private async animateFallMoves(step: Extract<Step, { kind: 'fall' }>): Promise<void> {
    const spawnPerCol = new Map<number, number>();
    for (const s of step.spawns) {
      if (s.inPlace) continue;
      spawnPerCol.set(s.col, (spawnPerCol.get(s.col) ?? 0) + 1);
    }
    interface FallAnim {
      v: TileView;
      fromX: number;
      fromY: number;
      toX: number;
      toY: number;
      toRow: number;
      toCol: number;
      teleport?: { x: number; y: number };
    }
    const anim: FallAnim[] = [];
    const teleportFx: Pos[] = [];
    let maxDist = 1;
    for (const m of step.moves) {
      const v = this.viewById(m.id);
      if (!v) continue;
      const toX = this.cx(m.col);
      const toY = this.cy(m.toRow);
      if (m.fromCol !== undefined && m.fromCol !== m.col) {
        const fromX = this.cx(m.fromCol);
        const fromY = this.cy(m.fromRow);
        v.container.position.set(fromX, fromY);
        const exit = m.teleport ? { x: this.cx(m.teleport.c), y: this.cy(m.teleport.r) } : { x: toX, y: this.cy(m.fromRow) };
        anim.push({ v, fromX, fromY, toX, toY, toRow: m.toRow, toCol: m.col, teleport: exit });
        if (m.teleport) teleportFx.push(m.teleport);
        continue;
      }
      if (m.teleport) teleportFx.push(m.teleport);
      const fromY = this.cy(m.fromRow);
      v.container.position.set(toX, fromY);
      anim.push({ v, fromX: toX, fromY, toX, toY, toRow: m.toRow, toCol: m.col });
      maxDist = Math.max(maxDist, Math.abs(m.toRow - m.fromRow));
    }
    for (const s of step.spawns) {
      const v = this.addView(s.id, s.color, s.special, s.row, s.col, false, !!s.key);
      if (s.inPlace) {
        v.container.position.set(this.cx(s.col), this.cy(s.row));
        if (!this.reduce) {
          v.container.scale.set(0.4);
          void this.anim(this.dur(220), (t) => v.container.scale.set(0.4 + 0.6 * t), easeOutBack);
        }
        continue;
      }
      const k = spawnPerCol.get(s.col) ?? 1;
      const fromY = this.cy(s.row - k);
      const toY = this.cy(s.row);
      v.container.position.set(this.cx(s.col), fromY);
      anim.push({ v, fromX: this.cx(s.col), fromY, toX: this.cx(s.col), toY, toRow: s.row, toCol: s.col });
      maxDist = Math.max(maxDist, k);
    }
    for (const p of teleportFx) this.sparkle(this.sx(p.c), this.sy(p.r));
    if (anim.length === 0) return;
    const d = this.dur(Math.min(460, 170 + maxDist * 22));
    await this.anim(
      d,
      (t) => {
        for (const a of anim) {
          if (a.teleport) {
            if (t < 0.35) {
              const k = t / 0.35;
              a.v.container.position.set(a.fromX, a.fromY);
              a.v.container.alpha = 1 - k * 0.9;
              a.v.container.scale.set(1 - 0.7 * k);
            } else {
              const k = (t - 0.35) / 0.65;
              const y = a.teleport.y + (a.toY - a.teleport.y) * k;
              a.v.container.position.set(a.toX, y);
              a.v.container.alpha = 0.1 + k * 0.9;
              a.v.container.scale.set(0.3 + 0.7 * k);
            }
            continue;
          }
          const y = a.fromY + (a.toY - a.fromY) * t;
          a.v.container.position.set(a.toX, y);
          const bounce = Math.sin(Math.min(1, Math.max(0, (t - 0.78) / 0.22)) * Math.PI);
          a.v.container.scale.set(1 + 0.12 * bounce, 1 - 0.15 * bounce);
        }
      },
      easeOutBack,
    );
    for (const a of anim) {
      a.v.container.position.set(a.toX, a.toY);
      a.v.container.scale.set(1);
      a.v.container.alpha = 1;
      a.v.r = a.toRow;
      a.v.c = a.toCol;
    }
  }

  private async animateArtifactMoves(step: Extract<Step, { kind: 'fall' }>): Promise<void> {
    if (step.artifactMoves.length === 0) return;
    const anim: { av: ArtifactView; fromY: number; toY: number; col: number; toRow: number }[] = [];
    let maxDist = 1;
    for (const m of step.artifactMoves) {
      const av = this.artifactViews.get(m.id);
      if (!av) continue;
      const fromY = this.cy(m.fromRow);
      const toY = this.cy(m.toRow);
      av.sprite.position.set(this.cx(m.col), fromY);
      anim.push({ av, fromY, toY, col: m.col, toRow: m.toRow });
      maxDist = Math.max(maxDist, Math.abs(m.toRow - m.fromRow));
    }
    if (anim.length === 0) return;
    const d = this.dur(Math.min(460, 170 + maxDist * 22));
    await this.anim(d, (t) => {
      for (const a of anim) a.av.sprite.position.y = a.fromY + (a.toY - a.fromY) * t;
    }, easeOutBack);
    for (const a of anim) {
      a.av.sprite.position.y = a.toY;
      a.av.r = a.toRow;
      a.av.c = a.col;
    }
  }

  private async animateCollected(cells: Pos[]): Promise<void> {
    const sprites: Sprite[] = [];
    for (const p of cells) {
      for (const av of [...this.artifactViews.values()]) {
        if (av.r === p.r && av.c === p.c) {
          sprites.push(av.sprite);
          this.artifactViews.delete(av.id);
          this.sparkle(this.sx(p.c), this.sy(p.r));
          break;
        }
      }
    }
    if (sprites.length === 0) return;
    const base = (this.cell * ARTIFACT_RATIO) / TEXTURE_SIZE;
    await this.anim(this.dur(260), (t) => {
      for (const s of sprites) {
        s.alpha = 1 - t;
        s.scale.set(base * (1 + 0.6 * t), base * (1 + 0.6 * t));
      }
    });
    for (const s of sprites) {
      s.parent?.removeChild(s);
      if (!s.destroyed) s.destroy();
    }
  }

  private async animateBelt(moves: Extract<Step, { kind: 'belt' }>['moves']): Promise<void> {
    const items: { v: TileView; x0: number; y0: number; x1: number; y1: number; toRow: number; toCol: number }[] = [];
    for (const m of moves) {
      const v = this.viewById(m.id);
      if (!v) continue;
      const x0 = this.cx(m.fromCol);
      const y0 = this.cy(m.fromRow);
      const x1 = this.cx(m.toCol);
      const y1 = this.cy(m.toRow);
      v.container.position.set(x0, y0);
      items.push({ v, x0, y0, x1, y1, toRow: m.toRow, toCol: m.toCol });
    }
    if (items.length === 0) return;
    audio.playShuffle();
    await this.anim(this.dur(200), (t) => {
      for (const it of items) {
        it.v.container.position.set(it.x0 + (it.x1 - it.x0) * t, it.y0 + (it.y1 - it.y0) * t);
      }
    });
    for (const it of items) {
      it.v.container.position.set(it.x1, it.y1);
      it.v.r = it.toRow;
      it.v.c = it.toCol;
    }
  }

  /** Plays the hit feedback for obstacles: cracks, fades and update of hit-point pips. */
  private applyHits(hits: ObstacleHit[]): void {
    const tex = this.textures;
    const board = this.board;
    if (!tex || !board) return;
    const W = board.width;
    const k = (this.cell * OVERLAY_RATIO) / TEXTURE_SIZE;
    const pop = (s: Sprite): void => {
      if (this.reduce) return;
      void this.anim(this.dur(210), (t) => s.scale.set(k * (1 + 0.22 * (1 - t)), k * (1 + 0.22 * (1 - t))));
    };
    const fade = (s: Sprite): void => {
      if (this.reduce) {
        s.parent?.removeChild(s);
        s.destroy();
        return;
      }
      void this.anim(this.dur(220), (t) => {
        s.alpha = 1 - t;
        s.scale.set(k * (1 + 0.3 * t), k * (1 + 0.3 * t));
      }).then(() => {
        if (this.destroyed) return;
        s.parent?.removeChild(s);
        if (!s.destroyed) s.destroy();
      });
    };
    const drop = (key: number, field: keyof CellFx): void => {
      const fx = this.cellFx.get(key);
      if (!fx) return;
      const s = fx[field];
      if (s) fade(s);
      delete fx[field];
      if (!fx.blocker && !fx.ice && !fx.chain && !fx.fog && !fx.dark && !fx.heat) this.cellFx.delete(key);
    };
    for (const hit of hits) {
      const key = hit.r * W + hit.c;
      this.obstacleImpact(this.sx(hit.c), this.sy(hit.r), hit.destroyed);
      if (hit.destroyed) {
        if (hit.kind === 'ice') drop(key, 'ice');
        else if (hit.kind === 'chain') drop(key, 'chain');
        else if (hit.kind === 'fog') drop(key, 'fog');
        else if (hit.kind === 'dark') drop(key, 'dark');
        else if (hit.kind === 'heat') drop(key, 'heat');
        else drop(key, 'blocker');
        this.burst(this.sx(hit.c), this.sy(hit.r), hit.kind === 'ice' ? 1 : hit.kind === 'fog' ? 4 : 3, true);
        continue;
      }
      const fx = this.cellFx.get(key);
      if (!fx) continue;
      if (hit.kind === 'ice' && fx.ice) {
        fx.ice.texture = tex.ice[Math.min(1, Math.max(0, hit.hp - 1))] ?? tex.ice[0]!;
        pop(fx.ice);
      } else if (hit.kind === 'chain' && fx.chain) {
        fx.chain.texture = tex.chain[Math.min(1, Math.max(0, hit.hp - 1))] ?? tex.chain[0]!;
        pop(fx.chain);
      } else if (hit.kind === 'heat' && fx.heat) {
        fx.heat.texture = tex.heat[Math.min(1, Math.max(0, hit.hp - 1))] ?? tex.heat[0]!;
        pop(fx.heat);
      } else if (fx.blocker) {
        fx.blocker.texture = this.blockerTexture(hit.kind as BlockerKind, hit.hp);
        pop(fx.blocker);
      }
    }
  }

  private applyBadge(v: TileView): void {
    const textures = this.textures;
    if (!textures) return;
    this.applyLook(v);
    if (v.badge.visible && !this.reduce) {
      v.badge.scale.set(0.2);
      const target = this.cell * BONUS_RATIO;
      void this.anim(this.dur(280), (t) => {
        const s = 0.2 + 0.8 * t;
        v.badge.scale.set((target / Math.max(1, v.badge.texture.width)) * s);
      }, easeOutBack);
    }
  }

  refreshTextures(): void {
    if (!this.callbacks) return;
    this.textures = getTokenTextures(
      this.callbacks.colorblind(),
      islandTheme(this.callbacks.islandId?.() ?? 1).id,
    );
    const tex = this.textures;
    const board = this.board;
    for (const v of this.views.values()) {
      v.keySprite.texture = tex.key;
      this.applyLook(v);
    }
    if (!board) return;
    const W = board.width;
    for (const [i, fx] of this.cellFx) {
      const r = Math.floor(i / W);
      const c = i % W;
      const blocker = board.blockers[i];
      if (fx.blocker) fx.blocker.texture = blocker ? this.blockerTexture(blocker.kind, blocker.hp) : fx.blocker.texture;
      if (fx.ice) fx.ice.texture = tex.ice[Math.min(1, Math.max(0, board.ice[i]! - 1))] ?? tex.ice[0]!;
      if (fx.chain) fx.chain.texture = tex.chain[Math.min(1, Math.max(0, (board.get(r, c)?.chain ?? 1) - 1))] ?? tex.chain[0]!;
      if (fx.fog) fx.fog.texture = tex.fog;
      if (fx.dark) fx.dark.texture = tex.dark;
      if (fx.heat) fx.heat.texture = tex.heat[Math.min(1, Math.max(0, board.heat[i]! - 1))] ?? tex.heat[0]!;
    }
    for (const av of this.artifactViews.values()) av.sprite.texture = tex.artifact;
  }

  // ---------------------------------------------------------------- effects

  /** Небольшие, центрированные импульсы дают матчу собственный «язык», но не закрывают поле. */
  private matchFeedback(size: number, combo: boolean, cascade: number, x: number, y: number): void {
    if (this.reduce) return;
    const tier = matchTier(size, combo);
    const radius = tier === 'triple' ? this.cell * 0.38 : tier === 'quad' ? this.cell * 0.56 : tier === 'line' ? this.cell * 0.74 : this.cell * 0.9;
    const color = tier === 'triple' ? 0x9ff6ff : tier === 'quad' ? 0xffe082 : tier === 'line' ? 0xffb86b : 0xf0c4ff;
    this.ring(x, y, color, radius, this.dur(tier === 'triple' ? 250 : tier === 'quad' ? 340 : 430), tier === 'triple' ? 2.2 : 3.2);
    if (tier === 'quad' || tier === 'line' || tier === 'combo') {
      this.burst(x, y, -1, tier === 'line' || tier === 'combo');
    }
    if (tier === 'line' || tier === 'combo') {
      const label = tier === 'combo' ? `КОМБО ×${Math.max(2, cascade)}` : tier === 'line' ? 'СИЛА ЭФИРА' : '';
      if (label) this.popText(x, y - this.cell * 0.42, label, color, tier === 'combo' ? 520 : 360);
    }
  }

  private obstacleImpact(x: number, y: number, destroyed: boolean): void {
    if (this.reduce) return;
    this.ring(x, y, destroyed ? 0xffe082 : 0xcbd5e1, this.cell * (destroyed ? 0.68 : 0.45), this.dur(destroyed ? 360 : 190), destroyed ? 3.8 : 2.4);
    this.burst(x, y, -1, destroyed);
  }

  private burst(x: number, y: number, colorIndex: number, strong: boolean): void {
    if (!this.textures || this.reduce) return;
    const palette = TOKEN_PALETTE[Math.max(0, colorIndex)] ?? TOKEN_PALETTE[0]!;
    const tint = colorIndex < 0 ? 0xffe082 : parseInt(palette.base.slice(1), 16);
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
      const dur = (300 + Math.random() * 220) / (this.callbacks?.fastAnimations() ? 1.6 : 1);
      void this.anim(dur, (t) => {
        s.position.set(x + Math.cos(angle) * dist * t, y + Math.sin(angle) * dist * t + this.cell * 0.5 * t * t);
        s.alpha = 1 - t;
        s.scale.set(0.55 * (1 - 0.55 * t));
        s.rotation += 0.04;
      }).then(() => {
        if (this.destroyed) return;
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
    void this.anim(this.dur(360), (t) => {
      s.scale.set(0.2 + 0.9 * t);
      s.alpha = 1 - t;
      s.rotation = t * 1.2;
    }).then(() => {
      if (this.destroyed) return;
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
        fontSize: Math.max(14, Math.min(22, Math.round(this.cell * 0.34))),
        fontWeight: '800',
        fill: color,
        stroke: { color: 0x120c33, width: 5 },
      },
    });
    t.anchor.set(0.5);
    t.position.set(x, y);
    this.fxLayer.addChild(t);
    const dur = this.dur(650 + holdMs);
    void this.anim(dur, (k) => {
      t.position.y = y - Math.min(42, this.cell * 0.72) * k;
      t.alpha = k > 0.65 ? Math.max(0, 1 - (k - 0.65) / 0.35) : 1;
    }).then(() => {
      if (this.destroyed) return;
      this.fxLayer.removeChild(t);
      t.destroy();
    });
  }

  private shake(power: number): void {
    if (this.reduce || !(this.callbacks?.shakeEnabled() ?? true)) return;
    this.shakePower = power;
    this.shakeUntil = performance.now() + 180;
    if (this.shaking) return;
    this.shaking = true;
    const loop = (): void => {
      const now = performance.now();
      if (now >= this.shakeUntil || this.reduce || !(this.callbacks?.shakeEnabled() ?? true) || !this.app) {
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
    const width = this.board?.width ?? 8;
    const height = this.board?.height ?? 8;
    const cx = this.originX + (width * this.cell) / 2;
    const cy = this.originY + (height * this.cell) / 2;
    this.ring(cx, cy, 0xffe082, Math.min(width, height) * this.cell * 0.38, this.dur(780), 5);
    this.ring(cx, cy, 0xb9f6ff, Math.min(width, height) * this.cell * 0.25, this.dur(560), 3);
    for (let i = 0; i < 14; i++) {
      const x = this.originX + Math.random() * this.cell * width;
      const y = this.originY + Math.random() * this.cell * height * 0.72;
      this.burst(x, y, Math.floor(Math.random() * 6), true);
    }
  }

  destroy(): void {
    this.destroyed = true;
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    this.hintG?.destroy();
    this.selG?.destroy();
    this.fusionG?.destroy();
    this.fusionG = null;
    this.fusionCells = [];
    this.reflectionG?.destroy();
    this.reflectionG = null;
    this.reflectionInfo = null;
    this.reflectionSig = '';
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
    this.cellFx.clear();
    this.artifactViews.clear();
    this.particlePool = [];
    this.host = null;
    this.board = null;
    this.pickCallback = null;
  }
}
