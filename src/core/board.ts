import { createRng, type Rng } from './rng';
import type {
  Cell,
  CreatedSpecial,
  FallMove,
  LevelDef,
  MatchGroup,
  MoveResult,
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

const keyOf = (p: Pos, width: number): number => p.r * width + p.c;

/**
 * Pure, deterministic match-3 board. Knows nothing about rendering or the DOM.
 * Every random choice comes from the seeded Rng, so tests, bots and future PvP
 * can replay the same level identically.
 */
export class Board {
  readonly width: number;
  readonly height: number;
  readonly colors: number;
  readonly rng: Rng;
  readonly goalColors = new Set<number>();
  grid: Cell[];
  nextId = 1;

  constructor(width: number, height: number, colors: number, seed: number) {
    this.width = width;
    this.height = height;
    this.colors = Math.max(3, Math.min(6, colors));
    this.rng = createRng(seed);
    this.grid = new Array<Cell>(width * height).fill(null);
    this.fillInitial();
    let guard = 0;
    while (!this.hasValidMove() && guard++ < 50) this.shuffleLayout();
  }

  static fromLevel(level: LevelDef): Board {
    const board = new Board(level.width, level.height, level.colors, level.seed);
    board.setGoalColors(level.goals.map((g) => g.color));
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

    const steps: Step[] = [{ kind: 'swap', a, b }];
    const collected = new Array<number>(this.colors).fill(0);
    let cascades = 0;
    let points = 0;
    let comboSource: { pa: Pos; pb: Pos; ta: Tile; tb: Tile } | null = bothSpecial
      ? { pa: b, pb: a, ta, tb }
      : null;

    // Safety valve: a broken cascade must never freeze the board.
    for (let guard = 0; guard < 60; guard++) {
      const clearSet = new Set<number>();
      const protectedKeys = new Set<number>();
      const created: CreatedSpecial[] = [];
      let comboName: string | null = null;
      let groups: MatchGroup[];

      if (comboSource) {
        cascades++;
        const { pa, pb, ta: cta, tb: ctb } = comboSource;
        protectedKeys.add(keyOf(pa, this.width));
        protectedKeys.add(keyOf(pb, this.width));
        comboName = this.applyCombo(pa, pb, cta, ctb, clearSet);
        comboSource = null;
        groups = [];
      } else {
        groups = firstGroups ?? this.findMatches();
        firstGroups = null;
        if (groups.length === 0) break;
        cascades++;
        const pivots = new Set<number>();
        for (const g of groups) {
          for (const p of g.cells) clearSet.add(keyOf(p, this.width));
        }
        for (const g of groups) {
          if (g.special === 'none') continue;
          const key = keyOf(g.pivot, this.width);
          const tile = this.get(g.pivot.r, g.pivot.c);
          if (!tile || pivots.has(key)) continue;
          pivots.add(key);
          protectedKeys.add(key);
          clearSet.delete(key);
          // Upgrading an existing special keeps the placement rule of the new shape.
          tile.special = g.special;
          created.push({ id: tile.id, pos: g.pivot, special: g.special, color: tile.color });
        }
      }

      this.expandSpecials(clearSet, protectedKeys);

      const cells: Pos[] = [];
      let cleared = 0;
      for (const key of clearSet) {
        const r = Math.floor(key / this.width);
        const c = key % this.width;
        const tile = this.grid[key];
        if (!tile) continue;
        this.grid[key] = null;
        collected[tile.color] = (collected[tile.color] ?? 0) + 1;
        cells.push({ r, c });
        cleared++;
      }
      cells.sort((p, q) => p.r - q.r || p.c - q.c);
      points += cleared * 30 * cascades;
      points += created.length * 60;
      steps.push({ kind: 'clear', cells, created, combo: comboName });

      const { moves, spawns } = this.applyGravity();
      steps.push({ kind: 'fall', moves, spawns });
    }

    let shuffled = false;
    if (!this.hasValidMove()) {
      const layout = this.shuffleLayout();
      steps.push({ kind: 'shuffle', layout });
      shuffled = true;
    }

    return { steps, cascades, points, collected, shuffled };
  }

  private expandSpecials(clearSet: Set<number>, protectedKeys: Set<number>): void {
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

  /** Deterministic target for the flying dragon helper: prefers a goal colour. */
  private pickDragonTarget(): Pos {
    const preferred: Pos[] = [];
    for (let r = 0; r < this.height; r++) {
      for (let c = 0; c < this.width; c++) {
        const t = this.get(r, c);
        if (t && t.special === 'none' && this.goalColors.has(t.color)) preferred.push({ r, c });
      }
    }
    if (preferred.length > 0) return this.rng.pick(preferred);
    return { r: this.rng.int(this.height), c: this.rng.int(this.width) };
  }

  /** Adds cells of a special+special combo to clearSet and returns its name. */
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

  private applyGravity(): { moves: FallMove[]; spawns: SpawnTile[] } {
    const moves: FallMove[] = [];
    const spawns: SpawnTile[] = [];
    for (let c = 0; c < this.width; c++) {
      let write = this.height - 1;
      for (let r = this.height - 1; r >= 0; r--) {
        const tile = this.get(r, c);
        if (!tile) continue;
        if (r !== write) {
          this.set(write, c, tile);
          this.set(r, c, null);
          moves.push({ id: tile.id, col: c, fromRow: r, toRow: write });
        }
        write--;
      }
      for (let r = write; r >= 0; r--) {
        const color = this.rng.int(this.colors);
        const tile: Tile = { id: this.nextId++, color, special: 'none' };
        this.set(r, c, tile);
        spawns.push({ id: tile.id, col: c, row: r, color, special: 'none' });
      }
    }
    return { moves, spawns };
  }

  /** Rearranges existing tiles until there are no matches and a move exists. */
  private shuffleLayout(): ShuffleEntry[] {
    const W = this.width;
    for (let attempt = 0; attempt < 120; attempt++) {
      const tiles: Tile[] = [];
      for (let i = 0; i < this.grid.length; i++) {
        const t = this.grid[i];
        if (t) tiles.push(t);
      }
      this.rng.shuffle(tiles);
      this.grid = new Array<Cell>(W * this.height).fill(null);
      let k = 0;
      for (let i = 0; i < this.grid.length; i++) {
        // Keep null holes if any (not expected on a full board).
        if (tiles[k] && k < tiles.length) {
          this.grid[i] = tiles[k++] ?? null;
        }
      }
      if (this.findMatches().length === 0 && this.hasValidMove()) break;
    }
    const layout: ShuffleEntry[] = [];
    for (let r = 0; r < this.height; r++) {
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
    let best = moves[0] as { a: Pos; b: Pos };
    let bestScore = -1;
    for (const m of moves) {
      const ta = this.get(m.a.r, m.a.c);
      const tb = this.get(m.b.r, m.b.c);
      if (!ta || !tb) continue;
      let score = 0;
      if (ta.special !== 'none' && tb.special !== 'none') score += 30;
      this.set(m.a.r, m.a.c, tb);
      this.set(m.b.r, m.b.c, ta);
      const groups = this.findMatches([m.b, m.a]);
      for (const g of groups) {
        score += g.special === 'sphere' ? 40 : g.special !== 'none' ? 20 : 6;
        if (this.goalColors.has(g.color)) score += 4;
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
