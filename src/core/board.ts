import { emptyObstacleCounts } from './goals';
import { createRng, type Rng } from './rng';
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
  MatchGroup,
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
}

const keyOf = (p: Pos, width: number): number => p.r * width + p.c;

/**
 * Pure, deterministic match-3 board with obstacles. Knows nothing about
 * rendering or the DOM. Every random choice comes from the seeded Rng, so
 * tests, bots and future PvP replay the same level identically.
 *
 * Obstacle rules (short):
 *  - ящик (crate): занимает клетку; его разбивает совпадение с соседней по стороне
 *    фишкой или взрыв в его клетке;
 *  - лианы (vine): занимают клетку; снимаются ТОЛЬКО совпадением рядом (взрыв не берёт);
 *  - камень (stone): занимает клетку; его берёт ТОЛЬКО взрыв (ракеты, бомбы, дракончик, сфера, комбо);
 *  - замок (lock): занимает клетку; снимается ключами с фишек;
 *  - лёд (ice): клетка с фишкой; фишка не двигается; ряд с ней снимает один слой льда;
 *  - цепи (chain): на фишке; фишку нельзя двигать; совпадение рядом или взрыв рвёт слой цепей;
 *  - туман (fog): скрывает фишку; пропадает от совпадения или взрыва в клетке;
 *  - тьма (dark): рассеивается, когда в клетке исчезает фишка (цель «осветить поле»);
 *  - портал (portal): пара клеток; фишка, падающая в портал, выходит из парного портала;
 *  - конвейер (belt): после хода сдвигает фишки по кольцу на одну клетку;
 *  - артефакт (artifact): падает вниз и собирается на нижнем ряду.
 */
export class Board {
  readonly width: number;
  readonly height: number;
  readonly colors: number;
  readonly rng: Rng;
  readonly goalColors = new Set<number>();
  grid: Cell[];
  blockers: (Blocker | null)[];
  artifacts: (Artifact | null)[];
  ice: number[];
  fog: number[];
  dark: number[];
  portal: number[];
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
    this.fillInitial();
    let guard = 0;
    while (!this.hasValidMove() && guard++ < 50) this.shuffleLayout();
  }

  static fromLevel(level: LevelDef): Board {
    const board = new Board(level.width, level.height, level.colors, level.seed);
    board.setGoalColors(level.goals.filter((g) => g.type === 'collect').map((g) => g.color));
    board.applyLayout(level.layout);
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

  setGoalColors(colors: number[]): void {
    this.goalColors.clear();
    for (const c of colors) this.goalColors.add(c);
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

    for (const b of layout.blockers ?? []) {
      if (!inside(b)) continue;
      const i = b.r * W + b.c;
      if (this.ice[i]! > 0) continue;
      this.blockers[i] = { kind: b.kind, hp: Math.max(1, Math.min(3, Math.round(b.hp ?? 1))) };
      this.grid[i] = null;
      this.artifacts[i] = null;
    }
    for (const a of layout.artifacts ?? []) {
      if (!inside(a)) continue;
      const i = a.r * W + a.c;
      if (this.blockers[i] || this.ice[i]! > 0) continue;
      this.artifacts[i] = { id: this.nextArtifactId++ };
      this.grid[i] = null;
    }
    for (const p of layout.ice ?? []) {
      if (!inside(p)) continue;
      const i = p.r * W + p.c;
      if (this.blockers[i] || this.artifacts[i] || !this.grid[i]) continue;
      this.ice[i] = Math.max(1, Math.min(2, Math.round(p.hp ?? 1)));
    }
    for (const p of layout.fog ?? []) {
      if (!inside(p)) continue;
      const i = p.r * W + p.c;
      if (!this.grid[i] || this.ice[i]! > 0) continue;
      this.fog[i] = 1;
    }
    for (const p of layout.dark ?? []) {
      if (!inside(p)) continue;
      const i = p.r * W + p.c;
      if (!this.grid[i] || this.ice[i]! > 0) continue;
      this.dark[i] = 1;
    }
    for (const p of layout.chains ?? []) {
      if (!inside(p)) continue;
      const i = p.r * W + p.c;
      const t = this.grid[i];
      if (!t || this.ice[i]! > 0) continue;
      t.chain = Math.max(1, Math.min(2, Math.round(p.hp ?? 1)));
    }
    for (const p of layout.keys ?? []) {
      if (!inside(p)) continue;
      const i = p.r * W + p.c;
      const t = this.grid[i];
      if (!t || t.chain || this.ice[i]! > 0) continue;
      t.key = true;
    }
    for (const pair of layout.portals ?? []) {
      if (!inside(pair.a) || !inside(pair.b)) continue;
      const ia = pair.a.r * W + pair.a.c;
      const ib = pair.b.r * W + pair.b.c;
      if (ia === ib) continue;
      if (this.blockers[ia] || this.blockers[ib] || this.artifacts[ia] || this.artifacts[ib]) continue;
      const id = ++this.nextPortalId;
      this.portal[ia] = id;
      this.portal[ib] = id;
    }
    for (const belt of layout.belts ?? []) {
      const cells = (belt.cells ?? []).filter((p) => inside(p) && !this.blockers[p.r * W + p.c] && !this.artifacts[p.r * W + p.c]);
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
    if (this.blockers[i] || this.artifacts[i]) return true;
    const tile = this.grid[i];
    if (!tile) return true;
    if ((tile.chain ?? 0) > 0) return true;
    if (this.ice[i]! > 0) return true;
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
        const same = !!prev && !!cur && prev.color === cur.color;
        if (!same) {
          const len = c - start;
          if (len >= 3 && prev) {
            const cells: Pos[] = [];
            for (let k = start; k < c; k++) cells.push({ r, c: k });
            units.push({ cells, dir: 'h', color: prev.color });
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
        const same = !!prev && !!cur && prev.color === cur.color;
        if (!same) {
          const len = r - start;
          if (len >= 3 && prev) {
            const cells: Pos[] = [];
            for (let k = start; k < r; k++) cells.push({ r: k, c });
            units.push({ cells, dir: 'v', color: prev.color });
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
        if (a && b && d && e && a.color === b.color && a.color === d.color && a.color === e.color) {
          units.push({
            cells: [
              { r, c },
              { r, c: c + 1 },
              { r: r + 1, c },
              { r: r + 1, c: c + 1 },
            ],
            dir: 'sq',
            color: a.color,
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

  /** All adjacent swaps that produce a match or combine two specials. */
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
    if (ta.special !== 'none' && tb.special !== 'none') return true;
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
    if (!tile) return false;
    const color = tile.color;
    let count = 1;
    for (let cc = c - 1; cc >= 0; cc--) {
      const t = this.get(r, cc);
      if (t && t.color === color) count++;
      else break;
    }
    for (let cc = c + 1; cc < this.width; cc++) {
      const t = this.get(r, cc);
      if (t && t.color === color) count++;
      else break;
    }
    if (count >= 3) return true;
    count = 1;
    for (let rr = r - 1; rr >= 0; rr--) {
      const t = this.get(rr, c);
      if (t && t.color === color) count++;
      else break;
    }
    for (let rr = r + 1; rr < this.height; rr++) {
      const t = this.get(rr, c);
      if (t && t.color === color) count++;
      else break;
    }
    return count >= 3;
  }

  /** Fast local check: is (r, c) part of a monochrome 2x2 square? */
  private isSquareAt(r: number, c: number): boolean {
    const tile = this.get(r, c);
    if (!tile) return false;
    const color = tile.color;
    for (const dr of [-1, 0]) {
      for (const dc of [-1, 0]) {
        const r0 = r + dr;
        const c0 = c + dc;
        const a = this.get(r0, c0);
        const b = this.get(r0, c0 + 1);
        const d = this.get(r0 + 1, c0);
        const e = this.get(r0 + 1, c0 + 1);
        if (a && b && d && e && a.color === color && b.color === color && d.color === color && e.color === color) return true;
      }
    }
    return false;
  }

  /**
   * Applies a swap. Returns null (board untouched) when the swap is illegal.
   * The returned result contains every visual step and the final board state
   * is already updated when the call returns.
   */
  applySwap(a: Pos, b: Pos): MoveResult | null {
    if (!this.inBounds(a.r, a.c) || !this.inBounds(b.r, b.c)) return null;
    if (Math.abs(a.r - b.r) + Math.abs(a.c - b.c) !== 1) return null;
    if (this.isLockedTile(a.r, a.c) || this.isLockedTile(b.r, b.c)) return null;
    const ta = this.get(a.r, a.c);
    const tb = this.get(b.r, b.c);
    if (!ta || !tb) return null;

    this.set(a.r, a.c, tb);
    this.set(b.r, b.c, ta);

    const bothSpecial = ta.special !== 'none' && tb.special !== 'none';
    let firstGroups: MatchGroup[] | null = bothSpecial ? null : this.findMatches([b, a]);
    if (!bothSpecial && (!firstGroups || firstGroups.length === 0)) {
      this.set(a.r, a.c, ta);
      this.set(b.r, b.c, tb);
      return null;
    }

    const W = this.width;
    const acc: MoveAcc = {
      steps: [{ kind: 'swap', a, b }],
      collected: new Array<number>(this.colors).fill(0),
      breaks: emptyObstacleCounts(),
      points: 0,
      cascades: 0,
      dropped: 0,
    };
    let comboSource: { pa: Pos; pb: Pos; ta: Tile; tb: Tile } | null = bothSpecial ? { pa: b, pb: a, ta, tb } : null;
    let beltsDone = this.belts.length === 0;

    // Safety valve: a broken cascade must never freeze the board.
    for (let guard = 0; guard < 80; guard++) {
      const clearSet = new Set<number>();
      const blastSet = new Set<number>();
      const matchSet = new Set<number>();
      const protectedKeys = new Set<number>();

      if (comboSource) {
        acc.cascades++;
        const { pa, pb, ta: cta, tb: ctb } = comboSource;
        protectedKeys.add(keyOf(pa, W));
        protectedKeys.add(keyOf(pb, W));
        const area = new Set<number>();
        const comboName = this.applyCombo(pa, pb, cta, ctb, area);
        comboSource = null;
        for (const k of area) {
          blastSet.add(k);
          if (this.grid[k]) clearSet.add(k);
        }
        this.expandSpecials(clearSet, blastSet, protectedKeys);
        this.clearIteration(acc, clearSet, blastSet, matchSet, [], comboName);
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
          break;
        }
        acc.cascades++;
        const created = this.collectGroups(groups, clearSet, matchSet, protectedKeys);
        this.expandSpecials(clearSet, blastSet, protectedKeys);
        this.clearIteration(acc, clearSet, blastSet, matchSet, created, null);
      }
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
      shuffled,
    };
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
    const acc: MoveAcc = {
      steps: [],
      collected: new Array<number>(this.colors).fill(0),
      breaks: emptyObstacleCounts(),
      points: 20,
      cascades: 1,
      dropped: 0,
    };
    const clearSet = new Set<number>();
    const blastSet = new Set<number>();
    const matchSet = new Set<number>();
    const direct = new Set<number>();
    if (blocker) direct.add(i);
    if (tile) clearSet.add(i);
    this.clearIteration(acc, clearSet, blastSet, matchSet, [], null, direct);

    // Cascades caused by tiles that fell in after the strike.
    for (let guard = 0; guard < 40; guard++) {
      const groups = this.findMatches();
      if (groups.length === 0) break;
      acc.cascades++;
      const cs = new Set<number>();
      const bs = new Set<number>();
      const ms = new Set<number>();
      const pk = new Set<number>();
      const created = this.collectGroups(groups, cs, ms, pk);
      this.expandSpecials(cs, bs, pk);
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
      shuffled,
    };
  }

  /** Booster «Стартовый бонус»: случайная обычная фишка получает случайный бонус. */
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
      shuffled: true,
    };
  }

  /** Appends a gravity step to the accumulator when anything moved. */
  private gravityInto(acc: MoveAcc): void {
    const g = this.settleGravity();
    if (g.moves.length === 0 && g.spawns.length === 0 && g.artifactMoves.length === 0 && g.collected.length === 0) return;
    acc.dropped += g.collected.length;
    acc.steps.push({ kind: 'fall', moves: g.moves, spawns: g.spawns, artifactMoves: g.artifactMoves, collected: g.collected });
  }

  /** Marks the specials born from the matched groups and fills the clear/match sets. */
  private collectGroups(
    groups: MatchGroup[],
    clearSet: Set<number>,
    matchSet: Set<number>,
    protectedKeys: Set<number>,
  ): CreatedSpecial[] {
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
      const tile = this.get(g.pivot.r, g.pivot.c);
      if (!tile || pivots.has(key)) continue;
      pivots.add(key);
      protectedKeys.add(key);
      clearSet.delete(key);
      // Upgrading an existing special keeps the placement rule of the new shape.
      tile.special = g.special;
      created.push({ id: tile.id, pos: g.pivot, special: g.special, color: tile.color });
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
        else if (blocker.kind === 'vine') damage = directBlockers?.has(i) || touchesMatch(r, c) ? 1 : 0;
        else if (blocker.kind === 'stone') damage = directBlockers?.has(i) || blastSet.has(i) ? 1 : 0;
        else if (blocker.kind === 'lock') damage = directBlockers?.has(i) ? 1 : 0;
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

    const cells: Pos[] = [];
    for (const key of removedKeys) {
      const tile = this.grid[key]!;
      this.grid[key] = null;
      const r = Math.floor(key / W);
      const c = key % W;
      acc.collected[tile.color] = (acc.collected[tile.color] ?? 0) + 1;
      cells.push({ r, c });
    }
    cells.sort((p, q) => p.r - q.r || p.c - q.c);
    acc.points += cells.length * 30 * acc.cascades;
    acc.points += created.length * 60;
    acc.points += hits.length * 20;
    acc.steps.push({ kind: 'clear', cells, created, combo: comboName, hits });

    this.gravityInto(acc);
  }

  private expandSpecials(clearSet: Set<number>, blastSet: Set<number>, protectedKeys: Set<number>): void {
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
      const extra = this.effectCells(tile, { r, c });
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

  private effectCells(tile: Tile, pos: Pos): Pos[] {
    const out: Pos[] = [];
    const add = (r: number, c: number): void => {
      if (this.inBounds(r, c)) out.push({ r, c });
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
        const target = this.pickDragonTarget();
        for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) add(target.r + dr, target.c + dc);
        break;
      }
      case 'sphere':
        for (let r = 0; r < this.height; r++) {
          for (let c = 0; c < this.width; c++) {
            const t = this.get(r, c);
            if (t && t.color === tile.color) out.push({ r, c });
          }
        }
        break;
      case 'none':
        break;
    }
    return out;
  }

  /** Deterministic target for the flying dragon helper: prefers tiles that help the goals. */
  private pickDragonTarget(): Pos {
    let best: Pos[] = [];
    let bestScore = -1;
    for (let r = 0; r < this.height; r++) {
      for (let c = 0; c < this.width; c++) {
        const t = this.get(r, c);
        if (!t || t.special !== 'none') continue;
        const i = r * this.width + c;
        let score = 0;
        if (this.goalColors.has(t.color)) score += 4;
        if (t.key) score += 5;
        if (this.ice[i]! > 0) score += 2;
        if (this.dark[i]! > 0) score += 2;
        if (this.fog[i]! > 0) score += 1;
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            if (!this.inBounds(r + dr, c + dc)) continue;
            if (this.blockers[(r + dr) * this.width + (c + dc)]) score += 2;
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
    if (best.length === 0) return { r: this.rng.int(this.height), c: this.rng.int(this.width) };
    return this.rng.pick(best);
  }

  /** Adds cells of a special+special combo to the area set and returns its name. */
  private applyCombo(pa: Pos, pb: Pos, ta: Tile, tb: Tile, set: Set<number>): string {
    const add = (r: number, c: number): void => {
      if (this.inBounds(r, c)) set.add(keyOf({ r, c }, this.width));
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
    const addColor = (color: number): void => {
      for (let r = 0; r < this.height; r++) {
        for (let c = 0; c < this.width; c++) {
          const t = this.get(r, c);
          if (t && t.color === color) add(r, c);
        }
      }
    };

    add(pa.r, pa.c);
    add(pb.r, pb.c);

    const kind = (s: Special): string => (s === 'rocketH' || s === 'rocketV' ? 'rocket' : s);
    const pair = [kind(ta.special), kind(tb.special)].sort().join('+');
    const posOf = (s: string): Pos => (kind(ta.special) === s ? pa : pb);

    switch (pair) {
      case 'rocket+rocket':
        // Clean cross through the combined rocket.
        addRow(pa.r);
        addCol(pa.c);
        return 'Крестовой залп';
      case 'bomb+rocket':
        addBox({ r: pa.r, c: pa.c }, 1);
        {
          const bombPos = kind(ta.special) === 'bomb' ? pa : pb;
          for (let dr = -1; dr <= 1; dr++) addRow(bombPos.r + dr);
          for (let dc = -1; dc <= 1; dc++) addCol(bombPos.c + dc);
        }
        return 'Огненный ковёр';
      case 'dragon+rocket': {
        const rocketPos = kind(ta.special) === 'rocket' ? pa : pb;
        const dragonPos = kind(ta.special) === 'dragon' ? pa : pb;
        addRow(rocketPos.r);
        addCol(rocketPos.c);
        addBox(dragonPos, 1);
        addBox(this.pickDragonTarget(), 1);
        return 'Крылатый удар';
      }
      case 'bomb+bomb':
        addBox(pa, 2);
        return 'Большой взрыв';
      case 'bomb+dragon': {
        const bombPos = kind(ta.special) === 'bomb' ? pa : pb;
        addBox(bombPos, 2);
        addBox(this.pickDragonTarget(), 2);
        return 'Драконья бомба';
      }
      case 'dragon+dragon':
        addBox(this.pickDragonTarget(), 1);
        addBox(this.pickDragonTarget(), 1);
        addBox(this.pickDragonTarget(), 1);
        return 'Эскадрилья';
      case 'rocket+sphere': {
        const sphereTile = ta.special === 'sphere' ? ta : tb;
        const rocketPos = posOf('rocket');
        addColor(sphereTile.color);
        addRow(rocketPos.r);
        addCol(rocketPos.c);
        return 'Радужный залп';
      }
      case 'bomb+sphere': {
        const sphereTile = ta.special === 'sphere' ? ta : tb;
        const bombPos = kind(ta.special) === 'bomb' ? pa : pb;
        addColor(sphereTile.color);
        addBox(bombPos, 2);
        return 'Радужный взрыв';
      }
      case 'dragon+sphere': {
        const sphereTile = ta.special === 'sphere' ? ta : tb;
        const dragonPos = kind(ta.special) === 'dragon' ? pa : pb;
        addColor(sphereTile.color);
        addBox(dragonPos, 1);
        addBox(this.pickDragonTarget(), 1);
        return 'Радужные крылья';
      }
      case 'sphere+sphere': {
        for (let r = 0; r < this.height; r++) for (let c = 0; c < this.width; c++) add(r, c);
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
  private settleGravity(): GravityOutcome {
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
            if (this.ice[up]! > 0 || this.blockers[up] || this.artifacts[up]) break;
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
      if (this.blockers[i] || this.artifacts[i] || this.ice[i]! > 0) continue;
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
      for (let attempt = 0; attempt < 400 && !solved; attempt++) {
        for (const t of tiles) t.color = this.rng.int(this.colors);
        if (ok()) solved = true;
      }
    }
    const layout: ShuffleEntry[] = [];
    for (let r = 0; r < H; r++) {
      for (let c = 0; c < W; c++) {
        const t = this.get(r, c);
        if (t) layout.push({ id: t.id, r, c, color: t.color, special: t.special });
      }
    }
    return layout;
  }

  /** Public booster: forces a reshuffle and returns the new layout. */
  reshuffle(): ShuffleEntry[] {
    return this.shuffleLayout();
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
