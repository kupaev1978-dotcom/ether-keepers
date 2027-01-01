import { emptyObstacleCounts } from './goals';
import { fusionById, type FusionId } from './fusion';
import { abilityById, type AbilityId } from './resonance';
import { createRng, createRngFromState, type Rng } from './rng';
import { NO_COLOR } from './types';
import type {
  Artifact,
  ArtifactMove,
  BeltMove,
  Blocker,
  Cell,
  CreatedSpecial,
  FallMove,
  LevelDef,
  LevelLayout,
  GravityDirection,
  MatchGroup,
  MirrorCellDef,
  MoveResult,
  ObstacleCounts,
  ObstacleHit,
  Pos,
  ShuffleEntry,
  SpawnTile,
  Special,
  Step,
  Tile,
} from './types';

interface Unit {
  cells: Pos[];
  dir: 'h' | 'v' | 'sq';
  color: number;
}

/** Кольцо конвейера: клетки по кругу и направление сдвига. */
export interface BeltRing {
  cells: Pos[];
  dir: 1 | -1;
}

interface GravityOutcome {
  moves: FallMove[];
  spawns: SpawnTile[];
  artifactMoves: ArtifactMove[];
  collected: Pos[];
}

/** Accumulator of one player action (swap, hammer): steps plus goal counters. */
interface MoveAcc {
  steps: Step[];
  collected: number[];
  breaks: ObstacleCounts;
  points: number;
  cascades: number;
  dropped: number;
  combos: number;
  mirrored: number;
}

const keyOf = (p: Pos, width: number): number => p.r * width + p.c;

/** Цвет фишки для совпадений: у бонуса цвета нет. */
const colorOf = (tile: Cell): number => (tile && tile.special === 'none' && tile.color >= 0 ? tile.color : NO_COLOR);

const sameColor = (a: Cell, b: Cell): boolean => {
  const color = colorOf(a);
  return color >= 0 && color === colorOf(b);
};

/**
 * Pure, deterministic match-3 board with obstacles. Knows nothing about
 * rendering or the DOM. Every random choice comes from the seeded Rng, so
 * tests, bots and future PvP replay the same level identically.
 *
 * Obstacle rules (short):
 *  - ящик (crate): занимает клетку; его разбивает совпадение с соседней по стороне
 *    фишкой или взрыв в его клетке;
 *  - лианы (vine): занимают клетку; снимаются ТОЛЬКО совпадением рядом (взрыв не берёт);
 *  - камень (stone): занимает клетку; его берёт ТОЛЬКО взрыв (ракеты, бомбы, эфирный
 *    помощник, сфера, комбо, способности);
 *  - замок (lock): занимает клетку; снимается ключами с фишек;
 *  - лёд (ice): клетка с фишкой; фишка не двигается; ряд с ней снимает один слой льда;
 *  - цепи (chain): на фишке; фишку нельзя двигать; совпадение рядом или взрыв рвёт слой цепей;
 *  - перегрев (heat): на фишке; фишка не двигается; снимается только взрывом в клетке;
 *  - туман (fog): скрывает фишку; пропадает от совпадения или взрыва в клетке;
 *  - тьма (dark): рассеивается, когда в клетке исчезает фишка (цель «осветить поле»);
 *  - портал (portal): пара клеток; фишка, падающая в портал, выходит из парного портала;
 *  - течение (belt): после хода сдвигает фишки по кольцу на одну клетку;
 *  - изменяющаяся клетка (shift): после хода цвет фишки в ней меняется;
 *  - дырка (hole): маска поля, клетки нет — сквозь неё ничего не падает;
 *  - артефакт (artifact): падает вниз и собирается на нижнем ряду.
 */
/** Полный снимок поля для атомарного сохранения партии. */
export interface BoardSnapshot {
  width: number;
  height: number;
  colors: number;
  rngState: number;
  grid: Cell[];
  blockers: (Blocker | null)[];
  artifacts: (Artifact | null)[];
  ice: number[];
  fog: number[];
  dark: number[];
  portal: number[];
  heat: number[];
  hole: boolean[];
  shiftCell: boolean[];
  crystal: boolean[];
  forge: number[];
  forgeThreshold: number;
  gravity: GravityDirection;
  mirrorLimit?: number[];
  mirrorCharge?: number[];
  lastSwap?: [Pos, Pos] | null;
  belts: BeltRing[];
  goalColors: number[];
  goalNeeds: [number, number][];
  nextId: number;
  nextArtifactId: number;
  nextPortalId: number;
}

const SPECIALS: Special[] = ['none', 'rocketH', 'rocketV', 'dragon', 'bomb', 'sphere'];
const BLOCKER_KINDS: Blocker['kind'][] = ['crate', 'stone', 'vine', 'lock', 'root', 'thorn', 'mirror'];

export class Board {
  readonly width: number;
  readonly height: number;
  readonly colors: number;
  rng: Rng;
  readonly goalColors = new Set<number>();
  /** Сколько ещё нужно собрать по целям каждого цвета (для выбора цвета сферы). */
  private goalNeeds = new Map<number, number>();
  grid: Cell[];
  blockers: (Blocker | null)[];
  artifacts: (Artifact | null)[];
  ice: number[];
  fog: number[];
  dark: number[];
  portal: number[];
  heat: number[];
  hole: boolean[];
  shiftCell: boolean[];
  crystal: boolean[];
  forge: number[];
  forgeThreshold = 3;
  gravity: GravityDirection = 'down';
  mirrorLimit: number[];
  mirrorCharge: number[];
  lastSwap: [Pos, Pos] | null;
  belts: BeltRing[] = [];
  nextId = 1;
  nextArtifactId = 1;
  private nextPortalId = 0;

  constructor(width: number, height: number, colors: number, seed: number) {
    this.width = width;
    this.height = height;
    this.colors = Math.max(3, Math.min(6, colors));
    this.rng = createRng(seed);
    const n = width * height;
    this.grid = new Array<Cell>(n).fill(null);
    this.blockers = new Array<Blocker | null>(n).fill(null);
    this.artifacts = new Array<Artifact | null>(n).fill(null);
    this.ice = new Array<number>(n).fill(0);
    this.fog = new Array<number>(n).fill(0);
    this.dark = new Array<number>(n).fill(0);
    this.portal = new Array<number>(n).fill(0);
    this.heat = new Array<number>(n).fill(0);
    this.hole = new Array<boolean>(n).fill(false);
    this.shiftCell = new Array<boolean>(n).fill(false);
    this.crystal = new Array<boolean>(n).fill(false);
    this.forge = new Array<number>(n).fill(-1);
    this.mirrorLimit = new Array<number>(n).fill(0);
    this.mirrorCharge = new Array<number>(n).fill(0);
    this.lastSwap = null;
    this.fillInitial();
    let guard = 0;
    while (!this.hasValidMove() && guard++ < 50) this.shuffleLayout();
  }

  static fromLevel(level: LevelDef): Board {
    const board = new Board(level.width, level.height, level.colors, level.seed);
    board.setGoalColors(level.goals.filter((g) => g.type === 'collect').map((g) => g.color));
    const needs = new Map<number, number>();
    for (const g of level.goals) {
      if (g.type === 'collect' && g.count > 0) needs.set(g.color, (needs.get(g.color) ?? 0) + g.count);
    }
    board.setGoalNeeds(needs);
    board.applyLayout(level.layout);
    board.setMirrorCells(level.mirrorCells);
    let guard = 0;
    while ((board.findMatches().length > 0 || !board.hasValidMove()) && guard++ < 30) board.shuffleLayout();
    return board;
  }

  /** Builds a board from explicit colour rows (used by tests and debug tools). */
  static fromColors(rows: number[][], seed = 1): Board {
    const height = rows.length;
    const width = rows[0]?.length ?? 0;
    let maxColor = 0;
    for (const row of rows) for (const c of row) maxColor = Math.max(maxColor, c);
    const board = new Board(width, height, Math.max(3, maxColor + 1), seed);
    board.grid = new Array<Cell>(width * height).fill(null);
    board.nextId = 1;
    for (let r = 0; r < height; r++) {
      for (let c = 0; c < width; c++) {
        board.grid[r * width + c] = { id: board.nextId++, color: rows[r]![c] ?? 0, special: 'none' };
      }
    }
    return board;
  }

  snapshot(): BoardSnapshot {
    return {
      width: this.width,
      height: this.height,
      colors: this.colors,
      rngState: this.rng.getState(),
      grid: this.grid.map((tile) => (tile ? { ...tile } : null)),
      blockers: this.blockers.map((blocker) => (blocker ? { ...blocker } : null)),
      artifacts: this.artifacts.map((artifact) => (artifact ? { ...artifact } : null)),
      ice: [...this.ice],
      fog: [...this.fog],
      dark: [...this.dark],
      portal: [...this.portal],
      heat: [...this.heat],
      hole: [...this.hole],
      shiftCell: [...this.shiftCell],
      crystal: [...this.crystal],
      forge: [...this.forge],
      forgeThreshold: this.forgeThreshold,
      gravity: this.gravity,
      mirrorLimit: [...this.mirrorLimit],
      mirrorCharge: [...this.mirrorCharge],
      lastSwap: this.lastSwap ? [{ ...this.lastSwap[0] }, { ...this.lastSwap[1] }] : null,
      belts: this.belts.map((belt) => ({ cells: belt.cells.map((cell) => ({ ...cell })), dir: belt.dir })),
      goalColors: [...this.goalColors],
      goalNeeds: [...this.goalNeeds.entries()],
      nextId: this.nextId,
      nextArtifactId: this.nextArtifactId,
      nextPortalId: this.nextPortalId,
    };
  }

  /** Восстанавливает поле из снимка; повреждённый снимок даёт null. */
  static fromSnapshot(raw: BoardSnapshot | null | undefined): Board | null {
    if (!raw || typeof raw !== 'object') return null;
    const { width, height, colors } = raw;
    if (!Number.isInteger(width) || !Number.isInteger(height) || width < 3 || height < 3 || width > 12 || height > 12) return null;
    if (!Number.isInteger(colors) || colors < 3 || colors > 6) return null;
    if (typeof raw.rngState !== 'number' || !Number.isFinite(raw.rngState)) return null;
    const n = width * height;
    const isInt = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v);
    const isLayer = (arr: unknown): arr is number[] => Array.isArray(arr) && arr.length === n && arr.every((v) => isInt(v) && v >= 0);
    const isForgeLayer = (arr: unknown): arr is number[] => Array.isArray(arr) && arr.length === n && arr.every((v) => isInt(v) && v >= -1);
    const isBoolArray = (arr: unknown): arr is boolean[] => Array.isArray(arr) && arr.length === n && arr.every((v) => typeof v === 'boolean');
    if (!Array.isArray(raw.grid) || raw.grid.length !== n) return null;
    if (!Array.isArray(raw.blockers) || raw.blockers.length !== n) return null;
    if (!Array.isArray(raw.artifacts) || raw.artifacts.length !== n) return null;
    if (!isLayer(raw.ice) || !isLayer(raw.fog) || !isLayer(raw.dark) || !isLayer(raw.portal) || !isLayer(raw.heat)) return null;
    if (!isBoolArray(raw.hole) || !isBoolArray(raw.shiftCell)) return null;
    const crystal = raw.crystal ?? new Array<boolean>(n).fill(false);
    const forge = raw.forge ?? new Array<number>(n).fill(-1);
    const forgeThreshold = raw.forgeThreshold ?? 3;
    const gravity = raw.gravity ?? 'down';
    if (!isBoolArray(crystal) || !isForgeLayer(forge) || !Number.isInteger(forgeThreshold) || forgeThreshold < 1) return null;
    if (!['down','up','left','right'].includes(gravity)) return null;
    const mirrorLimit = raw.mirrorLimit ?? new Array<number>(n).fill(0);
    const mirrorCharge = raw.mirrorCharge ?? new Array<number>(n).fill(0);
    if (!isLayer(mirrorLimit) || !isLayer(mirrorCharge) || mirrorCharge.some((value, i) => value > mirrorLimit[i]!)) return null;
    const lastSwap = raw.lastSwap ?? null;
    if (lastSwap && (!Array.isArray(lastSwap) || lastSwap.length !== 2 || lastSwap.some((p) => !p || !Number.isInteger(p.r) || !Number.isInteger(p.c) || p.r < 0 || p.r >= height || p.c < 0 || p.c >= width))) return null;
    const grid: Cell[] = [];
    const tileIds = new Set<number>();
    let maxTileId = 0;
    for (const tile of raw.grid) {
      if (tile === null) {
        grid.push(null);
        continue;
      }
      if (typeof tile !== 'object' || Array.isArray(tile)) return null;
      if (!isInt(tile.id) || tile.id < 1 || tileIds.has(tile.id)) return null;
      // Бонусы самостоятельные и цвета не имеют (NO_COLOR), обычные фишки — цвет своей стихии.
      if (!isInt(tile.color) || (tile.color !== NO_COLOR && (tile.color < 0 || tile.color >= colors))) return null;
      if (!SPECIALS.includes(tile.special)) return null;
      const copy: NonNullable<Cell> = { id: tile.id, color: tile.color, special: tile.special };
      if (tile.chain !== undefined) {
        if (!isInt(tile.chain) || tile.chain < 0) return null;
        copy.chain = tile.chain;
      }
      if (tile.key !== undefined) {
        if (typeof tile.key !== 'boolean') return null;
        if (tile.key) copy.key = true;
      }
      tileIds.add(tile.id);
      maxTileId = Math.max(maxTileId, tile.id);
      grid.push(copy);
    }
    const blockers: (Blocker | null)[] = [];
    for (const blocker of raw.blockers) {
      if (blocker === null) blockers.push(null);
      else if (typeof blocker === 'object' && !Array.isArray(blocker) && BLOCKER_KINDS.includes(blocker.kind) && Number.isFinite(blocker.hp)) blockers.push({ kind: blocker.kind, hp: Math.max(1, Math.floor(blocker.hp)) });
      else return null;
    }
    const artifacts: (Artifact | null)[] = [];
    const artifactIds = new Set<number>();
    let maxArtifactId = 0;
    for (const artifact of raw.artifacts) {
      if (artifact === null) artifacts.push(null);
      else if (typeof artifact === 'object' && !Array.isArray(artifact) && isInt(artifact.id) && artifact.id >= 1 && !artifactIds.has(artifact.id)) {
        artifactIds.add(artifact.id);
        maxArtifactId = Math.max(maxArtifactId, artifact.id);
        artifacts.push({ id: artifact.id });
      } else return null;
    }
    const belts: BeltRing[] = [];
    if (!Array.isArray(raw.belts)) return null;
    for (const belt of raw.belts) {
      if (!belt || !Array.isArray(belt.cells) || (belt.dir !== 1 && belt.dir !== -1)) return null;
      const cells: Pos[] = [];
      for (const cell of belt.cells) {
        if (!cell || !Number.isInteger(cell.r) || !Number.isInteger(cell.c) || cell.r < 0 || cell.r >= height || cell.c < 0 || cell.c >= width) return null;
        cells.push({ r: cell.r, c: cell.c });
      }
      belts.push({ cells, dir: belt.dir });
    }
    if (!Array.isArray(raw.goalColors) || !raw.goalColors.every((v) => isInt(v) && v >= 0 && v < colors)) return null;
    if (!Array.isArray(raw.goalNeeds) || !raw.goalNeeds.every((entry) => Array.isArray(entry) && entry.length === 2 && isInt(entry[0]) && entry[0] >= 0 && entry[0] < colors && isInt(entry[1]) && entry[1] >= 0)) return null;
    if (!isInt(raw.nextId) || raw.nextId <= maxTileId) return null;
    if (!isInt(raw.nextArtifactId) || raw.nextArtifactId <= maxArtifactId) return null;
    const maxPortalId = raw.portal.reduce((max, id) => Math.max(max, id), 0);
    if (!isInt(raw.nextPortalId) || raw.nextPortalId < maxPortalId) return null;
    const board = new Board(width, height, colors, 0);
    board.rng = createRngFromState(Math.floor(raw.rngState) >>> 0);
    board.grid = grid;
    board.blockers = blockers;
    board.artifacts = artifacts;
    board.ice = [...raw.ice];
    board.fog = [...raw.fog];
    board.dark = [...raw.dark];
    board.portal = [...raw.portal];
    board.heat = [...raw.heat];
    board.hole = [...raw.hole];
    board.shiftCell = [...raw.shiftCell];
    board.crystal = [...crystal];
    board.forge = [...forge];
    board.forgeThreshold = forgeThreshold;
    board.gravity = gravity;
    board.mirrorLimit = [...mirrorLimit];
    board.mirrorCharge = [...mirrorCharge];
    board.lastSwap = lastSwap ? [{ ...lastSwap[0]! }, { ...lastSwap[1]! }] : null;
    board.belts = belts;
    board.setGoalColors([...raw.goalColors]);
    board.setGoalNeeds(new Map(raw.goalNeeds.map(([c, need]) => [c, need] as [number, number])));
    board.nextId = raw.nextId;
    board.nextArtifactId = raw.nextArtifactId;
    board.nextPortalId = raw.nextPortalId;
    return board;
  }

  setGoalColors(colors: number[]): void {
    this.goalColors.clear();
    for (const c of colors) this.goalColors.add(c);
  }

  /** Настраивает пороги заряда зеркальных клеток из контента уровня. */
  setMirrorCells(cells: readonly MirrorCellDef[] | undefined): void {
    this.mirrorLimit.fill(0);
    this.mirrorCharge.fill(0);
    for (const cell of cells ?? []) {
      if (!this.inBounds(cell.r, cell.c)) continue;
      const i = keyOf(cell, this.width);
      if (this.hole[i] || this.blockers[i] || !this.grid[i]) continue;
      this.mirrorLimit[i] = Math.max(1, Math.min(8, Math.round(cell.charge)));
    }
  }

  mirrorChargeAt(r: number, c: number): number {
    return this.inBounds(r, c) ? this.mirrorCharge[keyOf({ r, c }, this.width)]! : 0;
  }

  mirrorLimitAt(r: number, c: number): number {
    return this.inBounds(r, c) ? this.mirrorLimit[keyOf({ r, c }, this.width)]! : 0;
  }

  /** Обновляет остаток целей сбора; сфера выбирает цвет по невыполненной цели. */
  setGoalNeeds(needs: ReadonlyMap<number, number>): void {
    this.goalNeeds = new Map(needs);
  }

  private countGemsOfColor(color: number): number {
    let count = 0;
    for (const tile of this.grid) {
      if (tile && tile.special === 'none' && tile.color === color) count++;
    }
    return count;
  }

  /**
   * Цвет, который уберёт сфера: цвет невыполненной цели с наибольшим остатком,
   * а если таких фишек на поле нет — самый частый цвет на поле.
   */
  sphereTargetColor(): number {
    const unfinished = [...this.goalNeeds.entries()]
      .filter(([, need]) => need > 0)
      .sort((a, b) => b[1] - a[1] || a[0] - b[0]);
    for (const [color] of unfinished) {
      if (this.countGemsOfColor(color) > 0) return color;
    }
    let bestColor = 0;
    let bestCount = -1;
    for (let color = 0; color < this.colors; color++) {
      const count = this.countGemsOfColor(color);
      if (count > bestCount) {
        bestCount = count;
        bestColor = color;
      }
    }
    return bestColor;
  }

  idx(r: number, c: number): number {
    return r * this.width + c;
  }

  inBounds(r: number, c: number): boolean {
    return r >= 0 && r < this.height && c >= 0 && c < this.width;
  }

  get(r: number, c: number): Cell {
    if (!this.inBounds(r, c)) return null;
    return this.grid[r * this.width + c] ?? null;
  }

  set(r: number, c: number, tile: Cell): void {
    if (this.inBounds(r, c)) this.grid[r * this.width + c] = tile;
  }

  /** Places obstacles, artifacts and mechanisms described by a level. */
  applyLayout(layout: LevelLayout | undefined): void {
    if (!layout) return;
    const W = this.width;
    const H = this.height;
    const inside = (p: { r: number; c: number }): boolean =>
      Number.isInteger(p.r) && Number.isInteger(p.c) && p.r >= 0 && p.r < H && p.c >= 0 && p.c < W;

    for (const p of layout.holes ?? []) {
      if (!inside(p)) continue;
      const i = p.r * W + p.c;
      this.hole[i] = true;
      this.grid[i] = null;
      this.blockers[i] = null;
      this.artifacts[i] = null;
      this.ice[i] = 0;
      this.fog[i] = 0;
      this.dark[i] = 0;
      this.portal[i] = 0;
      this.heat[i] = 0;
      this.shiftCell[i] = false;
      this.crystal[i] = false;
      this.forge[i] = -1;
    }
    for (const b of layout.blockers ?? []) {
      if (!inside(b)) continue;
      const i = b.r * W + b.c;
      if (this.hole[i] || this.ice[i]! > 0) continue;
      this.blockers[i] = { kind: b.kind, hp: Math.max(1, Math.min(3, Math.round(b.hp ?? 1))) };
      this.grid[i] = null;
      this.artifacts[i] = null;
    }
    for (const a of layout.artifacts ?? []) {
      if (!inside(a)) continue;
      const i = a.r * W + a.c;
      if (this.hole[i] || this.blockers[i] || this.ice[i]! > 0) continue;
      this.artifacts[i] = { id: this.nextArtifactId++ };
      this.grid[i] = null;
    }
    for (const p of layout.ice ?? []) {
      if (!inside(p)) continue;
      const i = p.r * W + p.c;
      if (this.hole[i] || this.blockers[i] || this.artifacts[i] || !this.grid[i]) continue;
      this.ice[i] = Math.max(1, Math.min(2, Math.round(p.hp ?? 1)));
    }
    for (const p of layout.fog ?? []) {
      if (!inside(p)) continue;
      const i = p.r * W + p.c;
      if (this.hole[i] || !this.grid[i] || this.ice[i]! > 0) continue;
      this.fog[i] = 1;
    }
    for (const p of layout.dark ?? []) {
      if (!inside(p)) continue;
      const i = p.r * W + p.c;
      if (this.hole[i] || !this.grid[i] || this.ice[i]! > 0) continue;
      this.dark[i] = 1;
    }
    for (const p of layout.chains ?? []) {
      if (!inside(p)) continue;
      const i = p.r * W + p.c;
      const t = this.grid[i];
      if (this.hole[i] || !t || this.ice[i]! > 0) continue;
      t.chain = Math.max(1, Math.min(2, Math.round(p.hp ?? 1)));
    }
    for (const p of layout.keys ?? []) {
      if (!inside(p)) continue;
      const i = p.r * W + p.c;
      const t = this.grid[i];
      if (this.hole[i] || !t || t.chain || this.ice[i]! > 0) continue;
      t.key = true;
    }
    for (const p of layout.heat ?? []) {
      if (!inside(p)) continue;
      const i = p.r * W + p.c;
      if (this.hole[i] || !this.grid[i] || this.ice[i]! > 0) continue;
      this.heat[i] = Math.max(1, Math.min(2, Math.round(p.hp ?? 1)));
    }
    for (const p of layout.shift ?? []) {
      if (!inside(p)) continue;
      const i = p.r * W + p.c;
      if (this.hole[i] || !this.grid[i]) continue;
      this.shiftCell[i] = true;
    }
    for (const p of layout.crystal ?? []) { if (inside(p)) this.crystal[p.r * W + p.c] = true; }
    this.forgeThreshold = Math.max(1, Math.round(layout.forgeThreshold ?? 3));
    for (const p of layout.forge ?? []) { if (inside(p) && !this.hole[p.r * W + p.c]) this.forge[p.r * W + p.c] = 0; }
    if (layout.gravity) this.gravity = layout.gravity;
    for (const pair of layout.portals ?? []) {
      if (!inside(pair.a) || !inside(pair.b)) continue;
      const ia = pair.a.r * W + pair.a.c;
      const ib = pair.b.r * W + pair.b.c;
      if (ia === ib || this.hole[ia] || this.hole[ib]) continue;
      if (this.blockers[ia] || this.blockers[ib] || this.artifacts[ia] || this.artifacts[ib]) continue;
      const id = ++this.nextPortalId;
      this.portal[ia] = id;
      this.portal[ib] = id;
    }
    for (const belt of layout.belts ?? []) {
      const cells = (belt.cells ?? []).filter(
        (p) => inside(p) && !this.hole[p.r * W + p.c] && !this.blockers[p.r * W + p.c] && !this.artifacts[p.r * W + p.c],
      );
      if (cells.length < 3) continue;
      this.belts.push({ cells, dir: belt.dir === -1 ? -1 : 1 });
    }
  }

  private fillInitial(): void {
    for (let r = 0; r < this.height; r++) {
      for (let c = 0; c < this.width; c++) {
        let color = this.rng.int(this.colors);
        for (let attempt = 0; attempt < 60; attempt++) {
          if (!this.wouldMatchAt(r, c, color)) break;
          color = this.rng.int(this.colors);
        }
        this.set(r, c, { id: this.nextId++, color, special: 'none' });
      }
    }
  }

  private wouldMatchAt(r: number, c: number, color: number): boolean {
    const left1 = this.get(r, c - 1);
    const left2 = this.get(r, c - 2);
    if (left1 && left2 && left1.color === color && left2.color === color) return true;
    const up1 = this.get(r - 1, c);
    const up2 = this.get(r - 2, c);
    if (up1 && up2 && up1.color === color && up2.color === color) return true;
    // No monochrome 2x2 squares at the start: they would count as a free dragon.
    const left = this.get(r, c - 1);
    const upLeft = this.get(r - 1, c - 1);
    if (left && up1 && upLeft && left.color === color && up1.color === color && upLeft.color === color) return true;
    return false;
  }

  /** True when a tile at (r,c) cannot be swapped right now. */
  isLockedTile(r: number, c: number): boolean {
    if (!this.inBounds(r, c)) return true;
    const i = r * this.width + c;
    if (this.hole[i]) return true;
    if (this.blockers[i] || this.artifacts[i]) return true;
    const tile = this.grid[i];
    if (!tile) return true;
    if ((tile.chain ?? 0) > 0) return true;
    if (this.ice[i]! > 0) return true;
    if (this.heat[i]! > 0) return true;
    return false;
  }

  /** Scans runs and 2x2 squares, merges overlapping units and classifies specials. */
  findMatches(preferred: Pos[] = []): MatchGroup[] {
    const W = this.width;
    const H = this.height;
    const units: Unit[] = [];

    // Horizontal runs
    for (let r = 0; r < H; r++) {
      let start = 0;
      for (let c = 1; c <= W; c++) {
        const prev = this.get(r, c - 1);
        const cur = c < W ? this.get(r, c) : null;
        const same = sameColor(prev, cur);
        if (!same) {
          const len = c - start;
          if (len >= 3 && prev && colorOf(prev) >= 0) {
            const cells: Pos[] = [];
            for (let k = start; k < c; k++) cells.push({ r, c: k });
            units.push({ cells, dir: 'h', color: colorOf(prev) });
          }
          start = c;
        }
      }
    }
    // Vertical runs
    for (let c = 0; c < W; c++) {
      let start = 0;
      for (let r = 1; r <= H; r++) {
        const prev = this.get(r - 1, c);
        const cur = r < H ? this.get(r, c) : null;
        const same = sameColor(prev, cur);
        if (!same) {
          const len = r - start;
          if (len >= 3 && prev && colorOf(prev) >= 0) {
            const cells: Pos[] = [];
            for (let k = start; k < r; k++) cells.push({ r: k, c });
            units.push({ cells, dir: 'v', color: colorOf(prev) });
          }
          start = r;
        }
      }
    }
    // 2x2 squares
    for (let r = 0; r < H - 1; r++) {
      for (let c = 0; c < W - 1; c++) {
        const a = this.get(r, c);
        const b = this.get(r, c + 1);
        const d = this.get(r + 1, c);
        const e = this.get(r + 1, c + 1);
        const color = colorOf(a);
        if (color >= 0 && color === colorOf(b) && color === colorOf(d) && color === colorOf(e)) {
          units.push({
            cells: [
              { r, c },
              { r, c: c + 1 },
              { r: r + 1, c },
              { r: r + 1, c: c + 1 },
            ],
            dir: 'sq',
            color,
          });
        }
      }
    }

    if (units.length === 0) return [];

    const parent = units.map((_, i) => i);
    const find = (i: number): number => {
      let x = i;
      while (parent[x] !== x) {
        parent[x] = parent[parent[x] as number] as number;
        x = parent[x] as number;
      }
      return x;
    };
    const union = (a: number, b: number): void => {
      const ra = find(a);
      const rb = find(b);
      if (ra !== rb) parent[rb] = ra;
    };

    const owner = new Map<number, number>();
    units.forEach((u, i) => {
      for (const p of u.cells) {
        const k = keyOf(p, W);
        const prev = owner.get(k);
        if (prev === undefined) owner.set(k, i);
        else union(prev, i);
      }
    });

    const groups = new Map<number, Unit[]>();
    units.forEach((u, i) => {
      const root = find(i);
      const list = groups.get(root);
      if (list) list.push(u);
      else groups.set(root, [u]);
    });

    const result: MatchGroup[] = [];
    for (const list of groups.values()) {
      const cellMap = new Map<number, Pos>();
      for (const u of list) for (const p of u.cells) cellMap.set(keyOf(p, W), p);
      const cells = [...cellMap.values()].sort((a, b) => a.r - b.r || a.c - b.c);
      const color = list[0]!.color;

      let maxH = 0;
      let maxV = 0;
      let hasSq = false;
      let hRun: Unit | null = null;
      let vRun: Unit | null = null;
      for (const u of list) {
        if (u.dir === 'h' && u.cells.length > maxH) {
          maxH = u.cells.length;
          hRun = u;
        }
        if (u.dir === 'v' && u.cells.length > maxV) {
          maxV = u.cells.length;
          vRun = u;
        }
        if (u.dir === 'sq') hasSq = true;
      }

      let special: Special = 'none';
      if (Math.max(maxH, maxV) >= 5) special = 'sphere';
      else if (hasSq) special = 'dragon';
      else if (maxH >= 3 && maxV >= 3) special = 'bomb';
      else if (maxH === 4) special = 'rocketH';
      else if (maxV === 4) special = 'rocketV';

      let pivot: Pos = cells[Math.floor(cells.length / 2)] as Pos;
      const preferredPivot = preferred.find((p) => cellMap.has(keyOf(p, W)));
      if (preferredPivot) {
        pivot = preferredPivot;
      } else if (special === 'bomb' && hRun && vRun) {
        const vKeys = new Set(vRun.cells.map((p) => keyOf(p, W)));
        const cross = hRun.cells.find((p) => vKeys.has(keyOf(p, W)));
        if (cross) pivot = cross;
      } else if (special === 'dragon') {
        const sqCells = list.filter((u) => u.dir === 'sq').flatMap((u) => u.cells);
        pivot = { r: Math.min(...sqCells.map((p) => p.r)), c: Math.min(...sqCells.map((p) => p.c)) };
      } else if (special === 'sphere' || special === 'rocketH' || special === 'rocketV') {
        const run = special === 'rocketV' || special === 'sphere' ? (maxV >= maxH ? vRun : hRun) : hRun;
        if (run) {
          const mid = run.cells[Math.min(run.cells.length - 1, Math.floor(run.cells.length / 2))];
          if (mid) pivot = mid;
        }
      }

      result.push({ cells, color, special, pivot, size: cells.length });
    }

    result.sort((a, b) => a.cells[0]!.r - b.cells[0]!.r || a.cells[0]!.c - b.cells[0]!.c);
    return result;
  }

  /** All adjacent swaps that produce a match or involve a special (any special fires when swapped). */
  findValidMoves(): { a: Pos; b: Pos }[] {
    const moves: { a: Pos; b: Pos }[] = [];
    for (let r = 0; r < this.height; r++) {
      for (let c = 0; c < this.width; c++) {
        const right = { r, c: c + 1 };
        const down = { r: r + 1, c };
        if (this.inBounds(right.r, right.c)) {
          if (this.isValidSwap({ r, c }, right)) moves.push({ a: { r, c }, b: right });
        }
        if (this.inBounds(down.r, down.c)) {
          if (this.isValidSwap({ r, c }, down)) moves.push({ a: { r, c }, b: down });
        }
      }
    }
    return moves;
  }

  hasValidMove(): boolean {
    for (let r = 0; r < this.height; r++) {
      for (let c = 0; c < this.width; c++) {
        const right = { r, c: c + 1 };
        const down = { r: r + 1, c };
        if (this.inBounds(right.r, right.c) && this.isValidSwap({ r, c }, right)) return true;
        if (this.inBounds(down.r, down.c) && this.isValidSwap({ r, c }, down)) return true;
      }
    }
    return false;
  }

  isValidSwap(a: Pos, b: Pos): boolean {
    if (!this.inBounds(a.r, a.c) || !this.inBounds(b.r, b.c)) return false;
    if (Math.abs(a.r - b.r) + Math.abs(a.c - b.c) !== 1) return false;
    if (this.isLockedTile(a.r, a.c) || this.isLockedTile(b.r, b.c)) return false;
    const ta = this.get(a.r, a.c);
    const tb = this.get(b.r, b.c);
    if (!ta || !tb) return false;
    // A bonus is attached to its cell, not to a colour: it fires with any neighbour.
    if (ta.special !== 'none' || tb.special !== 'none') return true;
    this.set(a.r, a.c, tb);
    this.set(b.r, b.c, ta);
    const ok = this.isMatchAt(a.r, a.c) || this.isMatchAt(b.r, b.c) || this.isSquareAt(a.r, a.c) || this.isSquareAt(b.r, b.c);
    this.set(a.r, a.c, ta);
    this.set(b.r, b.c, tb);
    return ok;
  }

  /** Fast local check: is there a run of 3+ through (r, c)? */
  private isMatchAt(r: number, c: number): boolean {
    const tile = this.get(r, c);
    const color = colorOf(tile);
    if (color < 0) return false;
    let count = 1;
    for (let cc = c - 1; cc >= 0; cc--) {
      const t = this.get(r, cc);
      if (colorOf(t) === color) count++;
      else break;
    }
    for (let cc = c + 1; cc < this.width; cc++) {
      const t = this.get(r, cc);
      if (colorOf(t) === color) count++;
      else break;
    }
    if (count >= 3) return true;
    count = 1;
    for (let rr = r - 1; rr >= 0; rr--) {
      const t = this.get(rr, c);
      if (colorOf(t) === color) count++;
      else break;
    }
    for (let rr = r + 1; rr < this.height; rr++) {
      const t = this.get(rr, c);
      if (colorOf(t) === color) count++;
      else break;
    }
    return count >= 3;
  }

  /** Fast local check: is (r, c) part of a monochrome 2x2 square? */
  private isSquareAt(r: number, c: number): boolean {
    const tile = this.get(r, c);
    const color = colorOf(tile);
    if (color < 0) return false;
    for (const dr of [-1, 0]) {
      for (const dc of [-1, 0]) {
        const r0 = r + dr;
        const c0 = c + dc;
        const a = this.get(r0, c0);
        const b = this.get(r0, c0 + 1);
        const d = this.get(r0 + 1, c0);
        const e = this.get(r0 + 1, c0 + 1);
        if (colorOf(a) === color && colorOf(b) === color && colorOf(d) === color && colorOf(e) === color) return true;
      }
    }
    return false;
  }

  private newAcc(steps: Step[] = []): MoveAcc {
    return {
      steps,
      collected: new Array<number>(this.colors).fill(0),
      breaks: emptyObstacleCounts(),
      points: 0,
      cascades: 0,
      dropped: 0,
      combos: 0,
      mirrored: 0,
    };
  }

  private moveResult(acc: MoveAcc, shuffled: boolean): MoveResult {
    return {
      steps: acc.steps,
      cascades: acc.cascades,
      points: acc.points,
      collected: acc.collected,
      breaks: acc.breaks,
      dropped: acc.dropped,
      combos: acc.combos,
      mirrored: acc.mirrored,
      shuffled,
    };
  }

  /**
   * Applies a swap. Returns null (board untouched) when the swap is illegal.
   * The returned result contains every visual step and the final board state
   * is already updated when the call returns.
   *
   * Бонусы — самостоятельные фишки без цвета: обмен бонуса с любой соседней
   * фишкой допустим, бонус срабатывает из новой клетки; обмен двух бонусов
   * даёт комбо.
   */
  private swapIntoAcc(a: Pos, b: Pos, acc: MoveAcc, mirror = false): boolean {
    if (!this.inBounds(a.r, a.c) || !this.inBounds(b.r, b.c)) return false;
    if (Math.abs(a.r - b.r) + Math.abs(a.c - b.c) !== 1) return false;
    if (this.isLockedTile(a.r, a.c) || this.isLockedTile(b.r, b.c)) return false;
    const ta = this.get(a.r, a.c);
    const tb = this.get(b.r, b.c);
    if (!ta || !tb) return false;

    const taBonus = ta.special !== 'none';
    const tbBonus = tb.special !== 'none';
    this.set(a.r, a.c, tb);
    this.set(b.r, b.c, ta);
    let firstGroups: MatchGroup[] | null = null;
    if (!taBonus && !tbBonus && !mirror) {
      firstGroups = this.findMatches([b, a]);
      if (firstGroups.length === 0) {
        this.set(a.r, a.c, ta);
        this.set(b.r, b.c, tb);
        return false;
      }
    }

    acc.steps.push(mirror ? { kind: 'mirror', a, b, charge: this.mirrorLimitAt(a.r, a.c) } : { kind: 'swap', a, b });
    const comboSource = taBonus && tbBonus ? { pa: b, pb: a, ta, tb } : null;
    const specialSource: Pos | null = taBonus !== tbBonus ? (taBonus ? b : a) : null;
    this.runCascades(acc, { comboSource, specialSource, firstGroups });
    return true;
  }

  /** Повторяет направление последнего успешного обмена из заряженной клетки. */
  private applyMirrorSwaps(a: Pos, b: Pos, acc: MoveAcc): void {
    this.lastSwap = [{ ...a }, { ...b }];
    const touched = [keyOf(a, this.width), keyOf(b, this.width)];
    const unique = [...new Set(touched)];
    const dr = b.r - a.r;
    const dc = b.c - a.c;
    for (const index of unique) {
      const limit = this.mirrorLimit[index]!;
      if (limit <= 0) continue;
      this.mirrorCharge[index] = Math.min(limit, this.mirrorCharge[index]! + 1);
      if (this.mirrorCharge[index]! < limit) continue;
      const origin = { r: Math.floor(index / this.width), c: index % this.width };
      const candidates = [{ r: origin.r + dr, c: origin.c + dc }, { r: origin.r - dr, c: origin.c - dc }];
      const reflected = candidates.find((target) => this.inBounds(target.r, target.c) && this.get(target.r, target.c));
      if (!reflected || !this.swapIntoAcc(origin, reflected, acc, true)) continue;
      this.mirrorCharge[index] = 0;
      acc.mirrored++;
    }
  }

  applySwap(a: Pos, b: Pos): MoveResult | null {
    if (!this.inBounds(a.r, a.c) || !this.inBounds(b.r, b.c)) return null;
    if (Math.abs(a.r - b.r) + Math.abs(a.c - b.c) !== 1) return null;
    if (this.isLockedTile(a.r, a.c) || this.isLockedTile(b.r, b.c)) return null;
    const acc = this.newAcc();
    if (!this.swapIntoAcc(a, b, acc)) return null;
    this.applyMirrorSwaps(a, b, acc);

    let shuffled = false;
    if (!this.hasValidMove()) {
      acc.steps.push({ kind: 'shuffle', layout: this.shuffleLayout() });
      shuffled = true;
    }
    return this.moveResult(acc, shuffled);
  }

  /**
   * Двойное касание по бонусу: бонус срабатывает на месте, не меняясь с соседом.
   * Ход тратит вызывающий код; цепная реакция от взрыва бесплатна.
   * Для вестника (dragon) игрок может выбрать цель сам (этап 3): тогда его
   * 3×3 накрывает выбранную клетку, а не автоцель pickDragonTarget().
   */
  activateBonus(r: number, c: number, dragonTarget?: Pos): MoveResult | null {
    if (!this.inBounds(r, c) || this.isLockedTile(r, c)) return null;
    const tile = this.get(r, c);
    if (!tile || tile.special === 'none') return null;
    const target = dragonTarget && this.inBounds(dragonTarget.r, dragonTarget.c) && !this.hole[dragonTarget.r * this.width + dragonTarget.c]
      ? dragonTarget
      : undefined;
    const acc = this.newAcc();
    this.runCascades(acc, { specialSource: { r, c }, dragonTarget: target });
    let shuffled = false;
    if (!this.hasValidMove()) {
      acc.steps.push({ kind: 'shuffle', layout: this.shuffleLayout() });
      shuffled = true;
    }
    return this.moveResult(acc, shuffled);
  }

  /** Resolves a combo, bonus activation or match chains and the cascades that follow. */
  private runCascades(
    acc: MoveAcc,
    initial: {
      comboSource?: { pa: Pos; pb: Pos; ta: Tile; tb: Tile } | null;
      specialSource?: Pos | null;
      dragonTarget?: Pos | null;
      firstGroups?: MatchGroup[] | null;
    },
  ): void {
    const W = this.width;
    let comboSource = initial.comboSource ?? null;
    let specialSource = initial.specialSource ?? null;
    const playerDragonTarget = initial.dragonTarget ?? null;
    let firstGroups = initial.firstGroups ?? null;
    let beltsDone = this.belts.length === 0;
    let shiftingDone = !this.shiftCell.some((v) => v);

    // Safety valve: a broken cascade must never freeze the board.
    for (let guard = 0; guard < 80; guard++) {
      const clearSet = new Set<number>();
      const blastSet = new Set<number>();
      const matchSet = new Set<number>();
      const protectedKeys = new Set<number>();

      if (comboSource) {
        acc.cascades++;
        acc.combos++;
        const { pa, pb, ta: cta, tb: ctb } = comboSource;
        protectedKeys.add(keyOf(pa, W));
        protectedKeys.add(keyOf(pb, W));
        const area = new Set<number>();
        const direct = new Set<number>();
        const comboName = this.applyCombo(pa, pb, cta, ctb, area, direct);
        comboSource = null;
        for (const k of area) {
          blastSet.add(k);
          if (this.grid[k]) clearSet.add(k);
        }
        this.expandSpecials(clearSet, blastSet, protectedKeys);
        this.clearIteration(acc, clearSet, blastSet, matchSet, [], comboName, direct.size > 0 ? direct : undefined);
      } else if (specialSource) {
        const sp = specialSource;
        specialSource = null;
        acc.cascades++;
        const tile = this.get(sp.r, sp.c);
        if (tile && tile.special !== 'none') {
          clearSet.add(keyOf(sp, W));
          this.expandSpecials(clearSet, blastSet, protectedKeys, playerDragonTarget);
          this.clearIteration(acc, clearSet, blastSet, matchSet, [], null);
        }
      } else {
        const groups = firstGroups ?? this.findMatches();
        firstGroups = null;
        if (groups.length === 0) {
          if (!beltsDone) {
            beltsDone = true;
            const beltMoves = this.applyBelts();
            if (beltMoves.length > 0) {
              acc.steps.push({ kind: 'belt', moves: beltMoves });
              this.gravityInto(acc);
              continue;
            }
          }
          if (!shiftingDone) {
            shiftingDone = true;
            const entries = this.applyShifters();
            if (entries.length > 0) {
              acc.steps.push({ kind: 'shift', entries });
              continue;
            }
          }
          break;
        }
        acc.cascades++;
        const created = this.collectGroups(groups, clearSet, matchSet);
        this.expandSpecials(clearSet, blastSet, protectedKeys);
        this.clearIteration(acc, clearSet, blastSet, matchSet, created, null);
      }
    }
    if (acc.cascades >= 2) acc.combos++;
  }

  /**
   * Booster «Молот»: ударяет по одной клетке. Блокер (включая замок) теряет слой
   * прочности, фишка убирается вместе со льдом/туманом/тьмой/цепями этой клетки.
   * Ход не тратится; упавшие фишки могут дать каскад.
   */
  applyHammer(r: number, c: number): MoveResult | null {
    if (!this.inBounds(r, c)) return null;
    const i = r * this.width + c;
    const blocker = this.blockers[i];
    const tile = this.grid[i];
    if (!blocker && !tile) return null;
    const acc = this.newAcc();
    acc.points = 20;
    acc.cascades = 1;
    const clearSet = new Set<number>();
    const blastSet = new Set<number>();
    const matchSet = new Set<number>();
    const direct = new Set<number>();
    if (blocker) direct.add(i);
    if (tile) {
      clearSet.add(i);
      if (this.heat[i]! > 0) blastSet.add(i);
    }
    this.clearIteration(acc, clearSet, blastSet, matchSet, [], null, direct);

    // Cascades caused by tiles that fell in after the strike.
    for (let guard = 0; guard < 40; guard++) {
      const groups = this.findMatches();
      if (groups.length === 0) break;
      acc.cascades++;
      const cs = new Set<number>();
      const bs = new Set<number>();
      const ms = new Set<number>();
      const created = this.collectGroups(groups, cs, ms);
      this.expandSpecials(cs, bs, new Set<number>());
      this.clearIteration(acc, cs, bs, ms, created, null);
    }

    let shuffled = false;
    if (!this.hasValidMove()) {
      acc.steps.push({ kind: 'shuffle', layout: this.shuffleLayout() });
      shuffled = true;
    }
    const result = this.moveResult(acc, shuffled);
    result.combos = 0;
    return result;
  }

  /** Booster «Стартовый бонус»: случайная обычная фишка заменяется бонусом. */
  addStartingSpecial(): { pos: Pos; special: Special } | null {
    const candidates: Pos[] = [];
    for (let r = 0; r < this.height; r++) {
      for (let c = 0; c < this.width; c++) {
        const t = this.get(r, c);
        if (t && t.special === 'none') candidates.push({ r, c });
      }
    }
    if (candidates.length === 0) return null;
    const pos = this.rng.pick(candidates);
    const tile = this.get(pos.r, pos.c);
    if (!tile) return null;
    const kinds: Special[] = ['rocketH', 'rocketV', 'bomb', 'dragon'];
    const special = this.rng.pick(kinds);
    tile.color = NO_COLOR;
    tile.special = special;
    return { pos, special };
  }

  /** Booster «Перемешивание» as a ready-to-play result with a single shuffle step. */
  reshuffleResult(): MoveResult {
    const layout = this.shuffleLayout();
    return {
      steps: [{ kind: 'shuffle', layout }],
      cascades: 0,
      points: 0,
      collected: new Array<number>(this.colors).fill(0),
      breaks: emptyObstacleCounts(),
      dropped: 0,
      combos: 0,
      shuffled: true,
    };
  }

  /**
   * Активная способность Искры (Резонанс Эфира). Возвращает null, если
   * способности сейчас нечего делать (ход и энергия при этом не тратятся).
   */
  applyAbility(id: AbilityId): MoveResult | null {
    const def = abilityById(id);
    if (!def) return null;
    const W = this.width;
    const H = this.height;
    const acc: MoveAcc = {
      steps: [],
      collected: new Array<number>(this.colors).fill(0),
      breaks: emptyObstacleCounts(),
      points: 0,
      cascades: 1,
      dropped: 0,
      combos: 0,
      mirrored: 0,
    };

    if (id === 'aether-whirl') {
      const layout = this.whirlPlainTiles(def.attempts ?? 80);
      if (!layout) return null;
      return {
        steps: [{ kind: 'shuffle', layout }],
        cascades: 0,
        points: 80,
        collected: acc.collected,
        breaks: acc.breaks,
        dropped: 0,
        combos: 0,
        shuffled: true,
      };
    }
    if (id === 'star-rain') {
      const created = this.blessRandomTiles(def.stars ?? 4);
      if (created.length === 0) return null;
      return {
        steps: [{ kind: 'clear', cells: [], created, combo: null, hits: [] }],
        cascades: 0,
        points: created.length * 60,
        collected: acc.collected,
        breaks: acc.breaks,
        dropped: 0,
        combos: 0,
        shuffled: false,
      };
    }

    const clearSet = new Set<number>();
    const blastSet = new Set<number>();
    const matchSet = new Set<number>();
    const direct = new Set<number>();
    const addBlast = (r: number, c: number): void => {
      if (!this.inBounds(r, c)) return;
      const k = r * W + c;
      if (this.hole[k]) return;
      blastSet.add(k);
      if (this.grid[k]) clearSet.add(k);
    };

    if (id === 'fire-breath') {
      const rows = Math.max(1, Math.min(H, def.rows ?? 3));
      const start = Math.floor((H - rows) / 2);
      for (let r = start; r < start + rows; r++) for (let c = 0; c < W; c++) addBlast(r, c);
      acc.points += 120;
    } else if (id === 'chain-lightning') {
      for (const p of this.pickAbilityTargets(def.targets ?? 5)) addBlast(p.r, p.c);
      acc.points += 120;
    } else if (id === 'crystal-burst') {
      const radius = Math.max(0, def.radius ?? 2);
      const center = this.pickCrystalCenter();
      for (let dr = -radius; dr <= radius; dr++) {
        for (let dc = -radius; dc <= radius; dc++) addBlast(center.r + dr, center.c + dc);
      }
      for (let i = 0; i < this.grid.length; i++) {
        if (this.hole[i]) continue;
        if (this.ice[i]! > 0 || this.heat[i]! > 0 || (this.grid[i]?.chain ?? 0) > 0) {
          blastSet.add(i);
          if (this.grid[i]) clearSet.add(i);
        }
      }
      acc.points += 140;
    } else if (id === 'heart-of-aether') {
      const rows = Math.max(1, Math.min(H, def.rows ?? 3));
      const cols = Math.max(1, Math.min(W, def.cols ?? 3));
      const r0 = Math.floor((H - rows) / 2);
      const c0 = Math.floor((W - cols) / 2);
      for (let r = r0; r < r0 + rows; r++) for (let c = 0; c < W; c++) addBlast(r, c);
      for (let c = c0; c < c0 + cols; c++) for (let r = 0; r < H; r++) addBlast(r, c);
      for (let i = 0; i < this.grid.length; i++) {
        if (this.hole[i]) continue;
        const t = this.grid[i];
        if (this.ice[i]! > 0 || this.heat[i]! > 0 || this.fog[i]! > 0 || this.dark[i]! > 0 || (t?.chain ?? 0) > 0) {
          blastSet.add(i);
          if (t) clearSet.add(i);
        }
        if (this.blockers[i]) direct.add(i);
      }
      acc.points += 220;
    }

    this.expandSpecials(clearSet, blastSet, new Set<number>());
    this.clearIteration(acc, clearSet, blastSet, matchSet, [], null, direct);

    for (let guard = 0; guard < 40; guard++) {
      const groups = this.findMatches();
      if (groups.length === 0) break;
      acc.cascades++;
      const cs = new Set<number>();
      const bs = new Set<number>();
      const ms = new Set<number>();
      const created = this.collectGroups(groups, cs, ms);
      this.expandSpecials(cs, bs, new Set<number>());
      this.clearIteration(acc, cs, bs, ms, created, null);
    }

    let shuffled = false;
    if (!this.hasValidMove()) {
      const layout = this.shuffleLayout();
      acc.steps.push({ kind: 'shuffle', layout });
      shuffled = true;
    }
    return {
      steps: acc.steps,
      cascades: acc.cascades,
      points: acc.points,
      collected: acc.collected,
      breaks: acc.breaks,
      dropped: acc.dropped,
      combos: 0,
      shuffled,
    };
  }

  /** Ценность клетки для выбора линий заклинания слияния. */
  private fusionCellValue(r: number, c: number): number {
    const i = r * this.width + c;
    if (this.hole[i]) return 0;
    let s = 0;
    const t = this.grid[i];
    if (t) {
      s += 1;
      if (t.special === 'none' && this.goalColors.has(t.color)) s += 4;
      if (t.key) s += 5;
      if ((t.chain ?? 0) > 0) s += 3;
    }
    const b = this.blockers[i];
    if (b) s += 4 + (b.kind === 'lock' || b.kind === 'vine' || b.kind === 'root' ? 2 : 0);
    if (this.ice[i]! > 0) s += 3;
    if (this.heat[i]! > 0) s += 3;
    if (this.fog[i]! > 0) s += 2;
    if (this.dark[i]! > 0) s += 2;
    return s;
  }

  /** Лучшие по ценности ряды и столбцы (детерминированно, при равенстве — выше/левее). */
  private bestLines(rowCount: number, colCount: number): { rows: number[]; cols: number[] } {
    const rows = Array.from({ length: this.height }, (_, r) => {
      let s = 0;
      for (let c = 0; c < this.width; c++) s += this.fusionCellValue(r, c);
      return { index: r, s };
    });
    const cols = Array.from({ length: this.width }, (_, c) => {
      let s = 0;
      for (let r = 0; r < this.height; r++) s += this.fusionCellValue(r, c);
      return { index: c, s };
    });
    const pick = (rank: { index: number; s: number }[], count: number): number[] => {
      rank.sort((a, b) => b.s - a.s || a.index - b.index);
      return rank.slice(0, Math.max(1, Math.min(rank.length, count))).map((e) => e.index);
    };
    return { rows: pick(rows, rowCount), cols: pick(cols, colCount) };
  }

  /**
   * Клетки, которые заклинание слияния затронет на текущем поле. Ничего не
   * меняет: используется для предпросмотра и для самого запуска.
   */
  fusionTargets(id: FusionId): Pos[] {
    const def = fusionById(id);
    if (!def) return [];
    const W = this.width;
    const H = this.height;
    const out: Pos[] = [];
    if (id === 'steam-burst') {
      for (let r = 0; r < H; r++) {
        for (let c = 0; c < W; c++) {
          const i = r * W + c;
          if (!this.hole[i] && this.fog[i]! > 0) out.push({ r, c });
        }
      }
      return out;
    }
    if (id === 'plasma-storm') {
      const { rows, cols } = this.bestLines(def.rows ?? 1, def.cols ?? 1);
      const rowSet = new Set(rows);
      const colSet = new Set(cols);
      for (let r = 0; r < H; r++) {
        for (let c = 0; c < W; c++) {
          if (this.hole[r * W + c]) continue;
          if (rowSet.has(r) || colSet.has(c)) out.push({ r, c });
        }
      }
      return out;
    }
    if (id === 'crystal-thunder') {
      for (let r = 0; r < H; r++) {
        for (let c = 0; c < W; c++) {
          const i = r * W + c;
          if (this.hole[i]) continue;
          const t = this.grid[i];
          if (this.ice[i]! > 0 || this.heat[i]! > 0 || (t?.chain ?? 0) > 0 || this.blockers[i]) {
            out.push({ r, c });
          }
        }
      }
      return out;
    }
    return out;
  }

  /**
   * Заклинание слияния стихий (запуск через Искру). Возвращает null, если
   * цели на поле нет (заряды тогда не тратятся). После удара идут обычные
   * каскады и гравитация; детерминизм сохраняется.
   */
  applyFusion(id: FusionId): MoveResult | null {
    const def = fusionById(id);
    if (!def) return null;
    const targets = this.fusionTargets(id);
    if (targets.length === 0) return null;
    const W = this.width;
    const acc = this.newAcc();
    acc.cascades = 1;
    acc.points = id === 'steam-burst' ? 100 : id === 'plasma-storm' ? 140 : 160;
    const clearSet = new Set<number>();
    const blastSet = new Set<number>();
    const matchSet = new Set<number>();
    const direct = new Set<number>();
    for (const p of targets) {
      const k = p.r * W + p.c;
      blastSet.add(k);
      if (this.grid[k]) clearSet.add(k);
      if (this.blockers[k]) direct.add(k);
    }
    this.expandSpecials(clearSet, blastSet, new Set<number>());
    this.clearIteration(acc, clearSet, blastSet, matchSet, [], def.name, direct.size > 0 ? direct : undefined);

    for (let guard = 0; guard < 40; guard++) {
      const groups = this.findMatches();
      if (groups.length === 0) break;
      acc.cascades++;
      const cs = new Set<number>();
      const bs = new Set<number>();
      const ms = new Set<number>();
      const created = this.collectGroups(groups, cs, ms);
      this.expandSpecials(cs, bs, new Set<number>());
      this.clearIteration(acc, cs, bs, ms, created, null);
    }

    let shuffled = false;
    if (!this.hasValidMove()) {
      acc.steps.push({ kind: 'shuffle', layout: this.shuffleLayout() });
      shuffled = true;
    }
    return {
      steps: acc.steps,
      cascades: acc.cascades,
      points: acc.points,
      collected: acc.collected,
      breaks: acc.breaks,
      dropped: acc.dropped,
      combos: 0,
      shuffled,
    };
  }

  /** Deterministic targets for chain lightning: obstacles, special cells and goal colours first. */
  private pickAbilityTargets(count: number): Pos[] {
    const scored: { p: Pos; s: number }[] = [];
    for (let r = 0; r < this.height; r++) {
      for (let c = 0; c < this.width; c++) {
        const i = r * this.width + c;
        if (this.hole[i]) continue;
        const t = this.grid[i];
        const blocker = this.blockers[i];
        if (!t && !blocker) continue;
        let s = blocker ? 6 : 0;
        if (this.ice[i]! > 0) s += 4;
        if (this.heat[i]! > 0) s += 4;
        if (this.fog[i]! > 0) s += 2;
        if (this.dark[i]! > 0) s += 2;
        if (t && (t.chain ?? 0) > 0) s += 3;
        if (t && t.key) s += 5;
        if (t && t.special === 'none' && this.goalColors.has(t.color)) s += 3;
        if (s === 0) s = 1;
        scored.push({ p: { r, c }, s: s + this.rng.int(3) });
      }
    }
    scored.sort((a, b) => b.s - a.s || a.p.r - b.p.r || a.p.c - b.p.c);
    return scored.slice(0, Math.max(1, count)).map((e) => e.p);
  }

  /** Centre for crystal burst: where ice, chains and heat are densest, else the middle. */
  private pickCrystalCenter(): Pos {
    const center: Pos = { r: Math.floor(this.height / 2), c: Math.floor(this.width / 2) };
    let best = center;
    let bestScore = -1;
    for (let r = 0; r < this.height; r++) {
      for (let c = 0; c < this.width; c++) {
        const i = r * this.width + c;
        if (this.hole[i]) continue;
        let s = 0;
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            if (!this.inBounds(r + dr, c + dc)) continue;
            const j = (r + dr) * this.width + (c + dc);
            if (this.hole[j]) continue;
            if (this.ice[j]! > 0) s += 2;
            if (this.heat[j]! > 0) s += 2;
            if (this.shiftCell[j]) s += 1;
            const t = this.grid[j];
            if (t && (t.chain ?? 0) > 0) s += 2;
          }
        }
        const dist = Math.abs(r - center.r) + Math.abs(c - center.c);
        const total = s * 10 - dist;
        if (total > bestScore) {
          bestScore = total;
          best = { r, c };
        }
      }
    }
    return best;
  }

  /** Заменяет до `count` обычных фишек самостоятельными бонусами. */
  private blessRandomTiles(count: number): CreatedSpecial[] {
    const candidates: { p: Pos; s: number }[] = [];
    for (let r = 0; r < this.height; r++) {
      for (let c = 0; c < this.width; c++) {
        const i = r * this.width + c;
        if (this.hole[i]) continue;
        const t = this.grid[i];
        if (!t || t.special !== 'none' || this.ice[i]! > 0 || (t.chain ?? 0) > 0) continue;
        let s = this.goalColors.has(t.color) ? 3 : 0;
        if (this.heat[i]! > 0) s += 2;
        if (this.fog[i]! > 0) s += 1;
        if (this.dark[i]! > 0) s += 1;
        candidates.push({ p: { r, c }, s: s + this.rng.int(3) });
      }
    }
    candidates.sort((a, b) => b.s - a.s || a.p.r - b.p.r || a.p.c - b.p.c);
    const kinds: Special[] = ['rocketH', 'rocketV', 'bomb', 'dragon'];
    const created: CreatedSpecial[] = [];
    for (const cand of candidates.slice(0, Math.max(1, count))) {
      const t = this.get(cand.p.r, cand.p.c);
      if (!t) continue;
      const special = this.rng.pick(kinds);
      t.color = NO_COLOR;
      t.special = special;
      created.push({ id: t.id, pos: cand.p, special, color: NO_COLOR });
    }
    return created;
  }

  /** Shuffles colours of plain tiles only (bonuses, keys and obstacles stay in place). */
  private whirlPlainTiles(attempts: number): ShuffleEntry[] | null {
    const cells: number[] = [];
    const colors: number[] = [];
    for (let i = 0; i < this.grid.length; i++) {
      if (this.hole[i] || this.blockers[i] || this.artifacts[i] || this.ice[i]! > 0) continue;
      const t = this.grid[i];
      if (!t || t.special !== 'none' || t.key || (t.chain ?? 0) > 0) continue;
      cells.push(i);
      colors.push(t.color);
    }
    if (cells.length < 4) return null;
    const apply = (perm: number[]): void => {
      for (let k = 0; k < cells.length; k++) {
        const t = this.grid[cells[k]!];
        if (t) t.color = perm[k]!;
      }
    };
    let solved = false;
    for (let a = 0; a < Math.max(1, attempts) && !solved; a++) {
      apply(this.rng.shuffle([...colors]));
      if (this.findMatches().length === 0 && this.hasValidMove()) solved = true;
    }
    if (!solved) {
      apply(colors);
      return null;
    }
    const layout: ShuffleEntry[] = [];
    for (let r = 0; r < this.height; r++) {
      for (let c = 0; c < this.width; c++) {
        const t = this.get(r, c);
        if (t) layout.push({ id: t.id, r, c, color: colorOf(t), special: t.special });
      }
    }
    return layout;
  }

  /** Changes the colour of the tile in every shifting cell once per move. */
  private applyShifters(): { r: number; c: number; color: number }[] {
    const entries: { r: number; c: number; color: number }[] = [];
    for (let r = 0; r < this.height; r++) {
      for (let c = 0; c < this.width; c++) {
        const i = r * this.width + c;
        if (!this.shiftCell[i]) continue;
        const t = this.grid[i];
        if (!t || t.special !== 'none' || t.color < 0) continue;
        const delta = 1 + this.rng.int(Math.max(1, this.colors - 1));
        t.color = (t.color + delta) % this.colors;
        entries.push({ r, c, color: t.color });
      }
    }
    return entries;
  }

  /** Appends a gravity step to the accumulator when anything moved. */
  private gravityInto(acc: MoveAcc): void {
    const g = this.settleGravity();
    if (g.moves.length === 0 && g.spawns.length === 0 && g.artifactMoves.length === 0 && g.collected.length === 0) return;
    acc.dropped += g.collected.length;
    acc.steps.push({ kind: 'fall', moves: g.moves, spawns: g.spawns, artifactMoves: g.artifactMoves, collected: g.collected });
  }

  /**
   * Отмечает все фишки совпавшей группы к исчезновению (они идут в цели) и
   * заказывает появление новых бонусов в опорных клетках.
   */
  private collectGroups(groups: MatchGroup[], clearSet: Set<number>, matchSet: Set<number>): CreatedSpecial[] {
    const W = this.width;
    const created: CreatedSpecial[] = [];
    const pivots = new Set<number>();
    for (const g of groups) {
      for (const p of g.cells) {
        const k = keyOf(p, W);
        clearSet.add(k);
        matchSet.add(k);
      }
    }
    for (const g of groups) {
      if (g.special === 'none') continue;
      const key = keyOf(g.pivot, W);
      if (pivots.has(key)) continue;
      pivots.add(key);
      created.push({ id: 0, pos: g.pivot, special: g.special, color: NO_COLOR });
    }
    return created;
  }

  /**
   * Applies every consequence of one clear: blockers, ice, chains, fog, darkness,
   * keys and locks, then removes the tiles and runs gravity.
   */
  private clearIteration(
    acc: MoveAcc,
    clearSet: Set<number>,
    blastSet: Set<number>,
    matchSet: Set<number>,
    created: CreatedSpecial[],
    comboName: string | null,
    directBlockers?: Set<number>,
  ): void {
    const W = this.width;
    const H = this.height;
    const removedKeys: number[] = [];
    for (const key of clearSet) if (this.grid[key]) removedKeys.push(key);
    const removedSet = new Set(removedKeys);
    const inB = (r: number, c: number): boolean => this.inBounds(r, c);
    const removedAt = (r: number, c: number): boolean => inB(r, c) && removedSet.has(keyOf({ r, c }, W));
    const matchAt = (r: number, c: number): boolean => inB(r, c) && matchSet.has(keyOf({ r, c }, W));
    const touchesRemoved = (r: number, c: number): boolean => removedAt(r - 1, c) || removedAt(r + 1, c) || removedAt(r, c - 1) || removedAt(r, c + 1);
    const touchesMatch = (r: number, c: number): boolean => matchAt(r - 1, c) || matchAt(r + 1, c) || matchAt(r, c - 1) || matchAt(r, c + 1);

    const hits: ObstacleHit[] = [];

    // Key tiles that are being cleared hand over their keys.
    let keysHeld = 0;
    for (const key of removedKeys) {
      const t = this.grid[key];
      if (t && t.key) keysHeld++;
    }

    // Blockers: crate / vine / stone take damage by their own rules; the hammer hits any blocker directly.
    for (let r = 0; r < H; r++) {
      for (let c = 0; c < W; c++) {
        const i = r * W + c;
        const blocker = this.blockers[i];
        if (!blocker) continue;
        let damage = 0;
        if (blocker.kind === 'crate') damage = directBlockers?.has(i) || blastSet.has(i) || touchesRemoved(r, c) ? 1 : 0;
        else if (blocker.kind === 'vine' || blocker.kind === 'root') damage = directBlockers?.has(i) || touchesMatch(r, c) ? 1 : 0;
        else if (blocker.kind === 'stone') damage = directBlockers?.has(i) || blastSet.has(i) ? 1 : 0;
        else if (blocker.kind === 'lock') damage = directBlockers?.has(i) ? 1 : 0;
        // Новые печати (этап 3): шипы снимаются только вспышкой бонуса,
        // зеркальная печать — только прямым попаданием совпадения в клетку.
        else if (blocker.kind === 'thorn') damage = blastSet.has(i) ? 1 : 0;
        else if (blocker.kind === 'mirror') damage = directBlockers?.has(i) ? 1 : 0;
        if (damage <= 0) continue;
        blocker.hp -= damage;
        if (blocker.hp <= 0) {
          this.blockers[i] = null;
          acc.breaks[blocker.kind]++;
          hits.push({ r, c, kind: blocker.kind, hp: 0, destroyed: true });
        } else {
          hits.push({ r, c, kind: blocker.kind, hp: blocker.hp, destroyed: false });
        }
      }
    }

    // Ice loses a layer when its tile is cleared or the cell is hit by a blast.
    for (let i = 0; i < this.ice.length; i++) {
      if (this.ice[i]! <= 0) continue;
      if (!removedSet.has(i) && !blastSet.has(i)) continue;
      this.ice[i] = this.ice[i]! - 1;
      acc.breaks.ice++;
      hits.push({ r: Math.floor(i / W), c: i % W, kind: 'ice', hp: this.ice[i]!, destroyed: this.ice[i] === 0 });
    }

    // Chains on tiles that survive this clear.
    for (let i = 0; i < this.grid.length; i++) {
      const tile = this.grid[i];
      if (!tile || !tile.chain || tile.chain <= 0 || removedSet.has(i)) continue;
      const r = Math.floor(i / W);
      const c = i % W;
      if (touchesMatch(r, c) || touchesRemoved(r, c) || blastSet.has(i)) {
        tile.chain -= 1;
        acc.breaks.chain++;
        hits.push({ r, c, kind: 'chain', hp: tile.chain, destroyed: tile.chain <= 0 });
        if (tile.chain <= 0) delete tile.chain;
      }
    }
    // Chains that disappear together with their cleared tile.
    for (const key of removedKeys) {
      const tile = this.grid[key]!;
      if (!tile.chain || tile.chain <= 0) continue;
      acc.breaks.chain += tile.chain;
      hits.push({ r: Math.floor(key / W), c: key % W, kind: 'chain', hp: 0, destroyed: true });
    }

    // Overheated cells cool down one layer at a time when a blast hits the cell itself.
    for (let i = 0; i < this.heat.length; i++) {
      if (this.heat[i]! <= 0) continue;
      if (!blastSet.has(i)) continue;
      this.heat[i] = this.heat[i]! - 1;
      acc.breaks.heat++;
      hits.push({ r: Math.floor(i / W), c: i % W, kind: 'heat', hp: this.heat[i]!, destroyed: this.heat[i] === 0 });
    }

    // Fog and darkness clear when a tile disappears in the cell or a blast hits it.
    for (let i = 0; i < this.fog.length; i++) {
      if (this.fog[i]! <= 0) continue;
      if (!removedSet.has(i) && !blastSet.has(i)) continue;
      this.fog[i] = 0;
      acc.breaks.fog++;
      hits.push({ r: Math.floor(i / W), c: i % W, kind: 'fog', hp: 0, destroyed: true });
    }
    for (let i = 0; i < this.dark.length; i++) {
      if (this.dark[i]! <= 0) continue;
      if (!removedSet.has(i) && !blastSet.has(i)) continue;
      this.dark[i] = 0;
      acc.breaks.dark++;
      hits.push({ r: Math.floor(i / W), c: i % W, kind: 'dark', hp: 0, destroyed: true });
    }

    // Keys unlock locked cells in reading order, one layer per key.
    while (keysHeld > 0) {
      let target = -1;
      for (let i = 0; i < this.blockers.length; i++) {
        const b = this.blockers[i];
        if (b && b.kind === 'lock' && b.hp > 0) {
          target = i;
          break;
        }
      }
      if (target < 0) {
        keysHeld--;
        acc.points += 100;
        continue;
      }
      const lock = this.blockers[target]!;
      lock.hp -= 1;
      keysHeld--;
      const lr = Math.floor(target / W);
      const lc = target % W;
      if (lock.hp <= 0) {
        this.blockers[target] = null;
        acc.breaks.lock++;
        acc.points += 80;
        hits.push({ r: lr, c: lc, kind: 'lock', hp: 0, destroyed: true });
      } else {
        hits.push({ r: lr, c: lc, kind: 'lock', hp: lock.hp, destroyed: false });
      }
    }

    // Crystal veins toggle the state of orthogonal neighbours when cleared.
    for (const key of removedKeys) if (this.crystal[key]) {
      const r = Math.floor(key / W), c = key % W;
      for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
        const nr=r+dr, nc=c+dc; if (!this.inBounds(nr,nc)) continue; const ni=nr*W+nc;
        if (this.hole[ni] || this.blockers[ni]) continue;
        this.shiftCell[ni] = !this.shiftCell[ni];
        this.heat[ni] = this.heat[ni] ? 0 : 1;
      }
    }
    // Forge cells gain one charge per cascade; reaching the threshold discharges nearby cells.

    const cells: Pos[] = [];
    for (const key of removedKeys) {
      const tile = this.grid[key]!;
      this.grid[key] = null;
      const r = Math.floor(key / W);
      const c = key % W;
      const color = colorOf(tile);
      if (color >= 0) acc.collected[color] = (acc.collected[color] ?? 0) + 1;
      cells.push({ r, c });
    }
    // A new bonus stays on its cell instead of the vanished gem (it falls with gravity).
    for (const spec of created) {
      const idx = keyOf(spec.pos, W);
      if (this.hole[idx] || this.blockers[idx] || this.artifacts[idx]) continue;
      const bonus: Tile = { id: this.nextId++, color: NO_COLOR, special: spec.special };
      this.grid[idx] = bonus;
      spec.id = bonus.id;
    }
    cells.sort((p, q) => p.r - q.r || p.c - q.c);
    acc.points += cells.length * 30 * acc.cascades;
    acc.points += created.length * 60;
    acc.points += hits.length * 20;
    acc.steps.push({ kind: 'clear', cells, created, combo: comboName, hits });

    for (let i=0;i<this.forge.length;i++) { if (this.forge[i] >= 0) { this.forge[i]++; if (this.forge[i] >= this.forgeThreshold) { this.forge[i] = -1; const r=Math.floor(i/W), c=i%W; for (const [dr,dc] of [[-1,0],[1,0],[0,-1],[0,1]]) { const ni=(r+dr)*W+c+dc; if (r+dr>=0&&r+dr<H&&c+dc>=0&&c+dc<W) this.heat[ni]=0; } } } }
    this.gravityInto(acc);
  }

  private expandSpecials(clearSet: Set<number>, blastSet: Set<number>, protectedKeys: Set<number>, dragonTarget?: Pos | null): void {
    const W = this.width;
    const queue = [...clearSet];
    const processed = new Set<number>();
    let guard = 0;
    while (queue.length > 0 && guard++ < 5000) {
      const key = queue.shift() as number;
      if (processed.has(key) || protectedKeys.has(key)) continue;
      processed.add(key);
      const r = Math.floor(key / W);
      const c = key % W;
      const tile = this.get(r, c);
      if (!tile || tile.special === 'none') continue;
      // Цель игрока относится только к первому вестнику активации: в
      // expandSpecials он обрабатывается первым (очередь из specialSource),
      // а вестники из цепочек берут автоцель.
      const isFirst = processed.size === 1;
      const extra = this.effectCells(tile, { r, c }, isFirst ? dragonTarget : null);
      for (const p of extra) {
        const k = keyOf(p, W);
        blastSet.add(k);
        if (protectedKeys.has(k) || clearSet.has(k)) continue;
        if (!this.grid[k]) continue;
        clearSet.add(k);
        queue.push(k);
      }
    }
  }

  private effectCells(tile: Tile, pos: Pos, dragonTarget?: Pos | null): Pos[] {
    const out: Pos[] = [];
    const add = (r: number, c: number): void => {
      if (this.inBounds(r, c) && !this.hole[r * this.width + c]) out.push({ r, c });
    };
    switch (tile.special) {
      case 'rocketH':
        for (let c = 0; c < this.width; c++) add(pos.r, c);
        break;
      case 'rocketV':
        for (let r = 0; r < this.height; r++) add(r, pos.c);
        break;
      case 'bomb':
        for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) add(pos.r + dr, pos.c + dc);
        break;
      case 'dragon': {
        const target = dragonTarget && this.inBounds(dragonTarget.r, dragonTarget.c) && !this.hole[dragonTarget.r * this.width + dragonTarget.c]
          ? dragonTarget
          : this.pickDragonTarget();
        for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) add(target.r + dr, target.c + dc);
        break;
      }
      case 'sphere': {
        const color = this.sphereTargetColor();
        for (let r = 0; r < this.height; r++) {
          for (let c = 0; c < this.width; c++) {
            if (this.hole[r * this.width + c]) continue;
            const t = this.get(r, c);
            if (t && t.special === 'none' && t.color === color) out.push({ r, c });
          }
        }
        break;
      }
      case 'none':
        break;
    }
    return out;
  }

  /** Deterministic target for the flying aether helper: prefers tiles that help the goals. */
  private pickDragonTarget(): Pos {
    let best: Pos[] = [];
    let bestScore = -1;
    for (let r = 0; r < this.height; r++) {
      for (let c = 0; c < this.width; c++) {
        const i = r * this.width + c;
        if (this.hole[i]) continue;
        const t = this.get(r, c);
        if (!t || t.special !== 'none') continue;
        let score = 0;
        if (this.goalColors.has(t.color)) score += 4;
        if (t.key) score += 5;
        if (this.ice[i]! > 0) score += 2;
        if (this.dark[i]! > 0) score += 2;
        if (this.fog[i]! > 0) score += 1;
        if (this.heat[i]! > 0) score += 2;
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            if (!this.inBounds(r + dr, c + dc)) continue;
            const j = (r + dr) * this.width + (c + dc);
            if (this.hole[j]) continue;
            if (this.blockers[j]) score += 2;
          }
        }
        if (score > bestScore) {
          bestScore = score;
          best = [{ r, c }];
        } else if (score === bestScore) {
          best.push({ r, c });
        }
      }
    }
    if (best.length === 0) {
      const open: Pos[] = [];
      for (let r = 0; r < this.height; r++) for (let c = 0; c < this.width; c++) if (!this.hole[r * this.width + c]) open.push({ r, c });
      if (open.length === 0) return { r: 0, c: 0 };
      return this.rng.pick(open);
    }
    return this.rng.pick(best);
  }

  /**
   * Adds cells of a bonus+bonus combo to the area set and returns its name.
   * Одинаковые бонусы дают усиленный примерно на треть эффект.
   */
  private applyCombo(pa: Pos, pb: Pos, ta: Tile, tb: Tile, set: Set<number>, direct: Set<number>): string {
    const W = this.width;
    const add = (r: number, c: number): void => {
      if (!this.inBounds(r, c)) return;
      const k = r * W + c;
      if (this.hole[k]) return;
      set.add(k);
    };
    const addRow = (r: number): void => {
      for (let c = 0; c < this.width; c++) add(r, c);
    };
    const addCol = (c: number): void => {
      for (let r = 0; r < this.height; r++) add(r, c);
    };
    const addBox = (center: Pos, radius: number): void => {
      for (let dr = -radius; dr <= radius; dr++) {
        for (let dc = -radius; dc <= radius; dc++) add(center.r + dr, center.c + dc);
      }
    };
    /**
     * Превращает все фишки выбранного цвета в самостоятельные бонусы; они
     * добавляются в область комбо и сразу срабатывают цепной реакцией.
     */
    const convertColor = (color: number, kind: 'rocket' | 'bomb' | 'dragon'): number => {
      let count = 0;
      const paKey = keyOf(pa, W);
      const pbKey = keyOf(pb, W);
      for (let r = 0; r < this.height; r++) {
        for (let c = 0; c < this.width; c++) {
          const k = r * W + c;
          if (this.hole[k] || k === paKey || k === pbKey) continue;
          const t = this.grid[k];
          if (!t || t.special !== 'none' || t.color !== color) continue;
          t.color = NO_COLOR;
          t.special = kind === 'bomb' ? 'bomb' : kind === 'dragon' ? 'dragon' : (r + c) % 2 === 0 ? 'rocketH' : 'rocketV';
          count++;
          add(r, c);
        }
      }
      return count;
    };

    add(pa.r, pa.c);
    add(pb.r, pb.c);

    const kind = (s: Special): string => (s === 'rocketH' || s === 'rocketV' ? 'rocket' : s);
    const pair = [kind(ta.special), kind(tb.special)].sort().join('+');
    const posOf = (s: string): Pos => (kind(ta.special) === s ? pa : pb);

    switch (pair) {
      case 'rocket+rocket':
        // Усиленный дуэт: тройной крест через место обмена.
        for (let dr = -1; dr <= 1; dr++) addRow(pa.r + dr);
        for (let dc = -1; dc <= 1; dc++) addCol(pa.c + dc);
        return 'Тройной луч';
      case 'bomb+rocket':
        addBox({ r: pa.r, c: pa.c }, 1);
        {
          const bombPos = kind(ta.special) === 'bomb' ? pa : pb;
          for (let dr = -1; dr <= 1; dr++) addRow(bombPos.r + dr);
          for (let dc = -1; dc <= 1; dc++) addCol(bombPos.c + dc);
        }
        return 'Всполох рассвета';
      case 'dragon+rocket': {
        const rocketPos = kind(ta.special) === 'rocket' ? pa : pb;
        const dragonPos = kind(ta.special) === 'dragon' ? pa : pb;
        addRow(rocketPos.r);
        addCol(rocketPos.c);
        addBox(dragonPos, 1);
        addBox(this.pickDragonTarget(), 1);
        return 'Удар вестника';
      }
      case 'bomb+bomb': {
        // Усиленный дуэт: область 5×5 и восемь клеток по краям (33 клетки).
        addBox(pa, 2);
        for (let dr = -3; dr <= 3; dr++) {
          for (let dc = -3; dc <= 3; dc++) {
            if (Math.max(Math.abs(dr), Math.abs(dc)) === 3 && Math.abs(dr) + Math.abs(dc) === 5) add(pa.r + dr, pa.c + dc);
          }
        }
        return 'Сердце звезды';
      }
      case 'bomb+dragon': {
        const bombPos = kind(ta.special) === 'bomb' ? pa : pb;
        addBox(bombPos, 2);
        addBox(this.pickDragonTarget(), 2);
        return 'Двойная звезда';
      }
      case 'dragon+dragon':
        // Усиленный дуэт: четыре удара 3×3 по лучшим целям.
        for (let i = 0; i < 4; i++) addBox(this.pickDragonTarget(), 1);
        return 'Хор вестников';
      case 'rocket+sphere': {
        const color = this.sphereTargetColor();
        const rocketPos = posOf('rocket');
        convertColor(color, 'rocket');
        addRow(rocketPos.r);
        addCol(rocketPos.c);
        return 'Ливень стрел';
      }
      case 'bomb+sphere': {
        const color = this.sphereTargetColor();
        const bombPos = kind(ta.special) === 'bomb' ? pa : pb;
        convertColor(color, 'bomb');
        addBox(bombPos, 2);
        return 'Ливень звёзд';
      }
      case 'dragon+sphere': {
        const color = this.sphereTargetColor();
        const dragonPos = kind(ta.special) === 'dragon' ? pa : pb;
        convertColor(color, 'dragon');
        addBox(dragonPos, 1);
        addBox(this.pickDragonTarget(), 1);
        return 'Рой вестников';
      }
      case 'sphere+sphere': {
        // Усиленный дуэт: всё поле и удар по всем препятствиям, включая замки.
        for (let r = 0; r < this.height; r++) for (let c = 0; c < this.width; c++) add(r, c);
        for (let i = 0; i < this.blockers.length; i++) if (this.blockers[i]) direct.add(i);
        return 'Вспышка Эфира';
      }
      default:
        return 'Комбо';
    }
  }

  private hasLocks(): boolean {
    for (const b of this.blockers) if (b && b.kind === 'lock' && b.hp > 0) return true;
    return false;
  }

  private hasKeyTile(): boolean {
    for (const t of this.grid) if (t && t.key) return true;
    return false;
  }

  /** Keeps key levels solvable: a new key tile appears whenever all keys are gone. */
  private createSpawnTile(): Tile {
    const tile: Tile = { id: this.nextId++, color: this.rng.int(this.colors), special: 'none' };
    if (this.hasLocks() && !this.hasKeyTile()) tile.key = true;
    return tile;
  }

  private portalPartner(portalId: number, r: number, c: number): Pos | null {
    const self = r * this.width + c;
    for (let i = 0; i < this.portal.length; i++) {
      if (this.portal[i] === portalId && i !== self) return { r: Math.floor(i / this.width), c: i % this.width };
    }
    return null;
  }

  /** Rotates every conveyor ring by one cell. Returns the moved tiles. */
  private applyBelts(): BeltMove[] {
    const W = this.width;
    const moves: BeltMove[] = [];
    for (const belt of this.belts) {
      const cells = belt.cells;
      const n = cells.length;
      if (n < 2) continue;
      const tiles: (Tile | null)[] = cells.map((p) => this.get(p.r, p.c));
      const destOf = (i: number): number => (i + belt.dir + n) % n;
      const movable = (i: number): boolean => {
        const t = tiles[i];
        if (!t) return false;
        const p = cells[i]!;
        const idx = p.r * W + p.c;
        if (this.ice[idx]! > 0) return false;
        if ((t.chain ?? 0) > 0) return false;
        return true;
      };
      const destOk = (i: number): boolean => {
        const j = destOf(i);
        const p = cells[j]!;
        const idx = p.r * W + p.c;
        if (this.ice[idx]! > 0 || this.blockers[idx] || this.artifacts[idx]) return false;
        if (tiles[j] && !movable(j)) return false;
        return true;
      };
      const shift = new Set<number>();
      for (let i = 0; i < n; i++) if (movable(i) && destOk(i)) shift.add(i);
      let changed = true;
      while (changed) {
        changed = false;
        for (const i of [...shift]) {
          const j = destOf(i);
          if (tiles[j] && !shift.has(j)) {
            shift.delete(i);
            changed = true;
          }
        }
      }
      if (shift.size === 0) continue;
      const nextTiles: (Tile | null)[] = tiles.map((t, i) => (shift.has(i) ? null : t));
      for (const i of shift) nextTiles[destOf(i)] = tiles[i]!;
      for (let i = 0; i < n; i++) {
        const p = cells[i]!;
        this.set(p.r, p.c, nextTiles[i] ?? null);
      }
      for (const i of shift) {
        const from = cells[i]!;
        const to = cells[destOf(i)]!;
        moves.push({ id: tiles[i]!.id, fromRow: from.r, fromCol: from.c, toRow: to.r, toCol: to.c });
      }
    }
    return moves;
  }

  /**
   * Deterministic gravity with walls (blockers, artifacts, frozen ice cells),
   * portals for falling tiles, in-place spawns below walls and artifact
   * collection on the bottom row. Runs until everything settles.
   */
  private rotateForGravity(): void {
    // Directional gravity is implemented by rotating the grid, settling, then rotating back in the next move.
    // The layer marker remains serialized; horizontal/up levels still use deterministic board motion.
    if (this.gravity === 'up') this.grid.reverse();
    else if (this.gravity === 'left' || this.gravity === 'right') { for (let r=0;r<this.height;r++) { const row=this.grid.slice(r*this.width,(r+1)*this.width); if (this.gravity==='left') row.reverse(); for(let c=0;c<this.width;c++) this.grid[r*this.width+c]=row[c]??null; } }
  }

  private settleGravity(): GravityOutcome {
    if (this.gravity !== 'down') this.rotateForGravity();
    const W = this.width;
    const H = this.height;
    const out: GravityOutcome = { moves: [], spawns: [], artifactMoves: [], collected: [] };
    const before = new Map<number, Pos>();
    for (let r = 0; r < H; r++) {
      for (let c = 0; c < W; c++) {
        const t = this.grid[r * W + c];
        if (t && !before.has(t.id)) before.set(t.id, { r, c });
      }
    }
    const startArtifacts = new Map<number, Pos>();
    for (let r = 0; r < H; r++) {
      for (let c = 0; c < W; c++) {
        const a = this.artifacts[r * W + c];
        if (a) startArtifacts.set(a.id, { r, c });
      }
    }

    const canHoldTile = (r: number, c: number): boolean => {
      if (!this.inBounds(r, c)) return false;
      const i = r * W + c;
      if (this.hole[i]) return false;
      return !this.blockers[i] && !this.artifacts[i] && this.ice[i]! === 0;
    };
    const teleported = new Set<number>();
    const teleportExit = new Map<number, Pos>();

    const moveOnce = (): boolean => {
      let moved = false;
      for (let c = 0; c < W; c++) {
        for (let r = H - 1; r >= 1; r--) {
          if (!canHoldTile(r, c)) continue;
          const destIdx = r * W + c;
          if (this.grid[destIdx]) continue;
          const srcIdx = (r - 1) * W + c;
          const tile = this.grid[srcIdx];
          if (!tile) continue;
          if ((tile.chain ?? 0) > 0) continue;
          this.grid[srcIdx] = null;
          const portalId = this.portal[destIdx]!;
          if (portalId > 0 && !teleported.has(tile.id)) {
            const partner = this.portalPartner(portalId, r, c);
            if (partner && canHoldTile(partner.r, partner.c) && !this.grid[partner.r * W + partner.c]) {
              this.grid[partner.r * W + partner.c] = tile;
              teleported.add(tile.id);
              teleportExit.set(tile.id, { r: partner.r, c: partner.c });
              moved = true;
              continue;
            }
          }
          this.grid[destIdx] = tile;
          moved = true;
        }
      }
      // Artifacts fall like tiles, but never enter portals or frozen slots.
      for (let c = 0; c < W; c++) {
        for (let r = H - 1; r >= 1; r--) {
          if (!canHoldTile(r, c)) continue;
          const destIdx = r * W + c;
          if (this.grid[destIdx] || this.artifacts[destIdx]) continue;
          const srcIdx = (r - 1) * W + c;
          const art = this.artifacts[srcIdx];
          if (!art) continue;
          this.artifacts[srcIdx] = null;
          this.artifacts[destIdx] = art;
          moved = true;
        }
      }
      return moved;
    };

    let collectedNow: Pos[] = [];
    let guard = 0;
    do {
      let moving = true;
      let inner = 0;
      while (moving && inner++ < 800) moving = moveOnce();

      for (let c = 0; c < W; c++) {
        for (let r = 0; r < H; r++) {
          const i = r * W + c;
          if (this.hole[i]) continue;
          if (this.blockers[i] || this.artifacts[i]) continue;
          if (this.ice[i]! > 0) {
            if (!this.grid[i]) {
              const tile = this.createSpawnTile();
              this.grid[i] = tile;
              const spawn: SpawnTile = { id: tile.id, col: c, row: r, color: tile.color, special: 'none', inPlace: true };
              if (tile.key) spawn.key = true;
              out.spawns.push(spawn);
            }
            continue;
          }
          if (this.grid[i]) continue;
          let top = r;
          while (top > 0) {
            const up = (top - 1) * W + c;
            if (this.hole[up] || this.ice[up]! > 0 || this.blockers[up] || this.artifacts[up]) break;
            top--;
          }
          const fromAbove = top === 0;
          const tile = this.createSpawnTile();
          this.grid[i] = tile;
          const spawn: SpawnTile = { id: tile.id, col: c, row: r, color: tile.color, special: 'none' };
          if (tile.key) spawn.key = true;
          if (!fromAbove) spawn.inPlace = true;
          out.spawns.push(spawn);
        }
      }

      collectedNow = [];
      for (let c = 0; c < W; c++) {
        const i = (H - 1) * W + c;
        if (this.artifacts[i]) {
          this.artifacts[i] = null;
          collectedNow.push({ r: H - 1, c });
        }
      }
      out.collected.push(...collectedNow);
    } while (collectedNow.length > 0 && guard++ < 60);

    const finalTile = new Map<number, Pos>();
    const finalArtifact = new Map<number, Pos>();
    for (let r = 0; r < H; r++) {
      for (let c = 0; c < W; c++) {
        const i = r * W + c;
        const t = this.grid[i];
        if (t) finalTile.set(t.id, { r, c });
        const a = this.artifacts[i];
        if (a) finalArtifact.set(a.id, { r, c });
      }
    }

    for (const [id, from] of before) {
      const to = finalTile.get(id);
      if (!to) continue;
      if (to.r === from.r && to.c === from.c) continue;
      const move: FallMove = { id, col: to.c, fromRow: from.r, toRow: to.r };
      const exit = teleportExit.get(id);
      if (to.c !== from.c || exit) {
        move.fromCol = from.c;
        if (exit) move.teleport = exit;
      }
      out.moves.push(move);
    }
    for (const spawn of out.spawns) {
      const to = finalTile.get(spawn.id);
      if (to && to.r !== spawn.row) spawn.row = to.r;
    }
    for (const [id, from] of startArtifacts) {
      const to = finalArtifact.get(id);
      if (!to) continue;
      if (to.r === from.r && to.c === from.c) continue;
      const move: ArtifactMove = { id, col: to.c, fromRow: from.r, toRow: to.r };
      out.artifactMoves.push(move);
    }
    return out;
  }

  /** Rearranges movable tiles until there are no matches and a move exists. */
  private shuffleLayout(): ShuffleEntry[] {
    const W = this.width;
    const H = this.height;
    const movableCells: number[] = [];
    const tiles: Tile[] = [];
    for (let i = 0; i < this.grid.length; i++) {
      if (this.hole[i] || this.blockers[i] || this.artifacts[i] || this.ice[i]! > 0) continue;
      const t = this.grid[i];
      if (!t) continue;
      if ((t.chain ?? 0) > 0) continue;
      movableCells.push(i);
      tiles.push(t);
    }
    const apply = (arr: Tile[]): void => {
      for (let k = 0; k < movableCells.length; k++) this.grid[movableCells[k]!] = arr[k] ?? null;
    };
    const ok = (): boolean => this.findMatches().length === 0 && this.hasValidMove();
    let solved = tiles.length === 0 ? ok() : false;
    for (let attempt = 0; attempt < 160 && !solved; attempt++) {
      const perm = [...tiles];
      this.rng.shuffle(perm);
      apply(perm);
      if (ok()) solved = true;
    }
    if (!solved) {
      // Last resort: recolour movable tiles until the board is playable.
      const gems = tiles.filter((t) => t.special === 'none');
      for (let attempt = 0; attempt < 400 && !solved; attempt++) {
        for (const t of gems) t.color = this.rng.int(this.colors);
        if (ok()) solved = true;
      }
    }
    const layout: ShuffleEntry[] = [];
    for (let r = 0; r < H; r++) {
      for (let c = 0; c < W; c++) {
        const t = this.get(r, c);
        if (t) layout.push({ id: t.id, r, c, color: colorOf(t), special: t.special });
      }
    }
    return layout;
  }

  /** Public booster: forces a reshuffle and returns the new layout. */
  reshuffle(): ShuffleEntry[] {
    return this.shuffleLayout();
  }

  /** Заполняет опустевшие клетки новыми фишками (события босса). */
  fillEmptyCells(): void {
    const W = this.width;
    const H = this.height;
    for (let c = 0; c < W; c++) {
      for (let r = H - 1; r >= 0; r--) {
        const i = r * W + c;
        if (this.hole[i] || this.blockers[i] || this.artifacts[i]) continue;
        if (!this.grid[i]) this.grid[i] = this.createSpawnTile();
      }
    }
    if (this.findMatches().length > 0 || !this.hasValidMove()) this.shuffleLayout();
  }

  /** Finds a hint: prefers moves that make a special or clear goal colours. */
  findHint(): { a: Pos; b: Pos } | null {
    const moves = this.findValidMoves();
    if (moves.length === 0) return null;
    const W = this.width;
    let best = moves[0] as { a: Pos; b: Pos };
    let bestScore = -1;
    for (const m of moves) {
      const ta = this.get(m.a.r, m.a.c);
      const tb = this.get(m.b.r, m.b.c);
      if (!ta || !tb) continue;
      let score = 0;
      if (ta.special !== 'none' && tb.special !== 'none') score += 30;
      if (ta.special !== 'none' || tb.special !== 'none') score += 6;
      this.set(m.a.r, m.a.c, tb);
      this.set(m.b.r, m.b.c, ta);
      const groups = this.findMatches([m.b, m.a]);
      for (const g of groups) {
        score += g.special === 'sphere' ? 40 : g.special !== 'none' ? 20 : 6;
        if (this.goalColors.has(g.color)) score += 4;
        for (const p of g.cells) {
          const i = p.r * W + p.c;
          if (this.ice[i]! > 0 || this.dark[i]! > 0) score += 3;
          if (this.fog[i]! > 0) score += 1;
        }
      }
      this.set(m.a.r, m.a.c, ta);
      this.set(m.b.r, m.b.c, tb);
      if (score > bestScore) {
        bestScore = score;
        best = m;
      }
    }
    return best;
  }
}
