import { describe, expect, it } from 'vitest';
import { Board, type BoardSnapshot } from '../src/core/board';
import { createRng, createRngFromState, hashSeed } from '../src/core/rng';
import { LEVELS, validateLevel } from '../src/core/levels';
import { NO_COLOR, type Pos, type Special, type Step } from '../src/core/types';

const B = (rows: number[][], seed = 1): Board => Board.fromColors(rows, seed);
type ClearStep = Extract<Step, { kind: 'clear' }>;

function firstClear(b: Board, a: { r: number; c: number }, c: { r: number; c: number }): ClearStep {
  const res = b.applySwap(a, c);
  expect(res).not.toBeNull();
  const clear = res!.steps.find((s): s is ClearStep => s.kind === 'clear');
  expect(clear).toBeDefined();
  return clear!;
}

/** Превращает фишку в самостоятельный бонус без цвета. */
function makeBonus(b: Board, r: number, c: number, special: Special): void {
  const t = b.get(r, c)!;
  t.color = NO_COLOR;
  t.special = special;
}

describe('RNG', () => {
  it('is deterministic for the same seed', () => {
    const a = createRng(12345);
    const b = createRng(12345);
    for (let i = 0; i < 20; i++) expect(a.next()).toBe(b.next());
  });

  it('differs for different seeds', () => {
    expect(createRng(1).next()).not.toBe(createRng(2).next());
    expect(hashSeed('level', 1)).not.toBe(hashSeed('level', 2));
  });

  it('shuffles with the same result for the same seed', () => {
    const a = createRng(7).shuffle([1, 2, 3, 4, 5, 6, 7, 8]);
    const b = createRng(7).shuffle([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(a).toEqual(b);
    expect(a.slice().sort((x, y) => x - y)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  });

  it('continues the same sequence from a saved state', () => {
    const rng = createRng(12345);
    rng.next();
    rng.next();
    const state = rng.getState();
    const expected = [rng.next(), rng.int(1000), rng.next()];
    const copy = createRngFromState(state);
    expect([copy.next(), copy.int(1000), copy.next()]).toEqual(expected);
  });
});

describe('Board generation', () => {
  it('fills every level without starting matches and with a valid move', () => {
    for (const level of LEVELS) {
      const board = Board.fromLevel(level);
      for (let i = 0; i < board.grid.length; i++) {
        const occupiedByObstacle = !!board.blockers[i] || !!board.artifacts[i];
        expect(board.grid[i] === null).toBe(occupiedByObstacle || board.hole[i]);
      }
      expect(board.findMatches()).toHaveLength(0);
      expect(board.hasValidMove()).toBe(true);
    }
  });

  it('is deterministic from a seed', () => {
    const level = LEVELS[0]!;
    const a = Board.fromLevel(level);
    const b = Board.fromLevel(level);
    expect(a.grid.map((c) => c!.color)).toEqual(b.grid.map((c) => c!.color));
  });

  it('uses unique tile ids', () => {
    const b = B([
      [0, 1, 2, 0, 1],
      [1, 0, 1, 2, 0],
      [2, 1, 0, 1, 2],
      [0, 2, 1, 0, 1],
      [1, 0, 2, 1, 0],
    ]);
    const ids = b.grid.map((c) => c!.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('restores a board snapshot exactly, including rng and goal metadata', () => {
    const level = LEVELS[5]!;
    const board = Board.fromLevel(level);
    const snapshot = board.snapshot();
    const restored = Board.fromSnapshot(snapshot);
    expect(restored).not.toBeNull();
    expect(restored!.snapshot()).toEqual(snapshot);
    expect(restored!.rng.next()).toBe(board.rng.next());
    expect(Board.fromSnapshot({ ...snapshot, width: 0 })).toBeNull();
    expect(Board.fromSnapshot(null)).toBeNull();
  });

  it('rejects damaged snapshot colours, ids and layer counters instead of trusting them', () => {
    const board = Board.fromLevel(LEVELS[5]!);
    const snapshot = board.snapshot();
    const firstTile = snapshot.grid.findIndex((tile) => tile !== null);
    expect(firstTile).toBeGreaterThanOrEqual(0);
    const withTile = (patch: Record<string, unknown>): BoardSnapshot =>
      ({
        ...snapshot,
        grid: snapshot.grid.map((tile, i) => (i === firstTile && tile ? { ...tile, ...patch } : tile)),
      }) as unknown as BoardSnapshot;
    expect(Board.fromSnapshot(withTile({ color: 9 }))).toBeNull();
    expect(Board.fromSnapshot(withTile({ color: -2 }))).toBeNull();
    expect(Board.fromSnapshot(withTile({ color: 1.5 }))).toBeNull();
    expect(Board.fromSnapshot(withTile({ id: 0 }))).toBeNull();
    expect(Board.fromSnapshot(withTile({ chain: -1 }))).toBeNull();
    expect(Board.fromSnapshot(withTile({ key: 'yes' }))).toBeNull();
    // Бонус без цвета (NO_COLOR = -1) остаётся допустимым.
    expect(Board.fromSnapshot(withTile({ color: NO_COLOR, special: 'rocketH' }))).not.toBeNull();

    const duplicate = snapshot.grid.find((tile, i) => i !== firstTile && tile !== null);
    expect(duplicate).toBeDefined();
    const secondIndex = snapshot.grid.findIndex((tile, i) => i !== firstTile && tile !== null);
    const duplicateIds = {
      ...snapshot,
      grid: snapshot.grid.map((tile, i) => (i === secondIndex && tile ? { ...tile, id: snapshot.grid[firstTile]!.id } : tile)),
    };
    expect(Board.fromSnapshot(duplicateIds)).toBeNull();
    expect(Board.fromSnapshot({ ...snapshot, nextId: snapshot.grid[firstTile]!.id })).toBeNull();
    expect(Board.fromSnapshot({ ...snapshot, ice: snapshot.ice.map((_, i) => (i === 0 ? -1 : 0)) })).toBeNull();
    expect(Board.fromSnapshot({ ...snapshot, goalColors: [99] })).toBeNull();
    expect(Board.fromSnapshot({ ...snapshot, goalNeeds: [[99, 1]] })).toBeNull();
    expect(Board.fromSnapshot({ ...snapshot, nextPortalId: -1 })).toBeNull();
  });
});

describe('Simple matches', () => {
  it('swap forming 3-in-a-row clears the 3 cells', () => {
    const b = B([
      [0, 0, 2, 0, 1],
      [1, 2, 0, 1, 2],
      [2, 0, 1, 2, 0],
      [0, 1, 2, 0, 1],
      [1, 2, 0, 1, 2],
    ]);
    const clear = firstClear(b, { r: 0, c: 2 }, { r: 0, c: 3 });
    expect(clear.cells).toHaveLength(3);
    expect(clear.created).toHaveLength(0);
  });

  it('returns null and leaves the board untouched for an illegal swap', () => {
    const b = B([
      [0, 1, 0, 1, 0],
      [1, 0, 1, 0, 1],
      [0, 1, 0, 1, 0],
      [1, 0, 1, 0, 1],
      [0, 1, 0, 1, 0],
    ]);
    const before = b.grid.map((c) => c!.id);
    expect(b.applySwap({ r: 0, c: 0 }, { r: 0, c: 1 })).toBeNull();
    expect(b.grid.map((c) => c!.id)).toEqual(before);
  });

  it('rejects non-adjacent and out-of-bounds swaps', () => {
    const b = B([
      [0, 1, 0, 1, 0],
      [1, 0, 1, 0, 1],
      [0, 1, 0, 1, 0],
      [1, 0, 1, 0, 1],
      [0, 1, 0, 1, 0],
    ]);
    expect(b.applySwap({ r: 0, c: 0 }, { r: 2, c: 0 })).toBeNull();
    expect(b.applySwap({ r: 4, c: 4 }, { r: 4, c: 5 })).toBeNull();
  });
});

describe('Special creation', () => {
  it('4-in-a-row creates a horizontal rocket', () => {
    const b = B([
      [0, 0, 2, 0, 1],
      [1, 2, 0, 1, 2],
      [2, 1, 0, 2, 0],
      [0, 2, 1, 0, 1],
      [1, 0, 2, 1, 2],
    ]);
    expect(b.findMatches()).toHaveLength(0);
    // Pull the 0 from (1,2) up into the gap at (0,2): four zeros in a row.
    const res = b.applySwap({ r: 0, c: 2 }, { r: 1, c: 2 });
    expect(res).not.toBeNull();
    const clear = res!.steps.find((s): s is ClearStep => s.kind === 'clear')!;
    expect(clear.created.some((c) => c.special === 'rocketH')).toBe(true);
    // Все четыре фишки линии исчезают и идут в цель, остаётся бонус без цвета.
    expect(clear.cells).toHaveLength(4);
    expect(res!.collected[0]).toBe(4);
    const bonus = b.grid.find((t) => t && t.special === 'rocketH');
    expect(bonus).toBeDefined();
    expect(bonus!.color).toBe(NO_COLOR);
    expect(bonus!.id).toBe(clear.created[0]!.id);
  });

  it('5-in-a-row creates a colour-removing sphere', () => {
    const b = B([
      [0, 0, 2, 0, 0, 1, 2],
      [1, 2, 0, 1, 2, 0, 1],
      [2, 1, 1, 2, 0, 2, 0],
      [1, 0, 2, 0, 1, 0, 2],
      [0, 1, 0, 1, 2, 1, 0],
      [2, 0, 1, 2, 0, 2, 1],
      [1, 2, 0, 1, 2, 0, 2],
    ]);
    expect(b.findMatches()).toHaveLength(0);
    // Pull the 0 from (1,2) up into the gap at (0,2): five zeros in a row.
    const res = b.applySwap({ r: 0, c: 2 }, { r: 1, c: 2 });
    expect(res).not.toBeNull();
    const clear = res!.steps.find((s): s is ClearStep => s.kind === 'clear')!;
    expect(clear.created.some((c) => c.special === 'sphere')).toBe(true);
    expect(clear.cells).toHaveLength(5);
    expect(res!.collected[0]).toBe(5);
    const bonus = b.grid.find((t) => t && t.special === 'sphere');
    expect(bonus?.color).toBe(NO_COLOR);
  });

  it('2x2 square creates a dragon helper', () => {
    const b = B([
      [0, 0, 1, 2, 0],
      [0, 2, 1, 0, 1],
      [1, 0, 2, 1, 2],
      [0, 1, 2, 0, 1],
      [2, 0, 1, 2, 0],
    ]);
    expect(b.findMatches()).toHaveLength(0);
    const clear = firstClear(b, { r: 1, c: 1 }, { r: 2, c: 1 });
    expect(clear.created.some((c) => c.special === 'dragon')).toBe(true);
    expect(clear.created[0]!.color).toBe(NO_COLOR);
    expect(clear.cells).toHaveLength(4);
    // The fast validity check must recognise square moves too.
    const b2 = B([
      [0, 0, 1, 2, 0],
      [0, 2, 1, 0, 1],
      [1, 0, 2, 1, 2],
      [0, 1, 2, 0, 1],
      [2, 0, 1, 2, 0],
    ]);
    expect(b2.isValidSwap({ r: 1, c: 1 }, { r: 2, c: 1 })).toBe(true);
  });

  it('L/T shape creates a bomb', () => {
    const b = B([
      [0, 0, 2, 0, 1],
      [1, 2, 0, 1, 2],
      [0, 1, 0, 2, 0],
      [1, 2, 1, 0, 2],
      [2, 0, 2, 1, 0],
    ]);
    expect(b.findMatches()).toHaveLength(0);
    // Swap the 2 at (0,2) with the 0 at (0,3): row 0 and column 2 both get three zeros.
    const res = b.applySwap({ r: 0, c: 2 }, { r: 0, c: 3 });
    expect(res).not.toBeNull();
    const clear = res!.steps.find((s): s is ClearStep => s.kind === 'clear')!;
    expect(clear.created.some((c) => c.special === 'bomb')).toBe(true);
    expect(res!.collected[0]).toBe(5);
    expect(b.grid.some((t) => t?.special === 'bomb' && t.color === NO_COLOR)).toBe(true);
  });
});

describe('Bonuses on the board', () => {
  it('a rocket fires on double tap and clears the whole row', () => {
    const b = B([
      [2, 0, 1, 2, 0],
      [1, 2, 0, 1, 2],
      [0, 1, 1, 2, 0],
      [2, 0, 2, 1, 2],
      [0, 2, 0, 2, 1],
    ]);
    expect(b.findMatches()).toHaveLength(0);
    makeBonus(b, 2, 2, 'rocketH');
    const res = b.activateBonus(2, 2);
    expect(res).not.toBeNull();
    const clear = res!.steps.find((s): s is ClearStep => s.kind === 'clear')!;
    for (let c = 0; c < 5; c++) {
      expect(clear.cells.some((p) => p.r === 2 && p.c === c)).toBe(true);
    }
    expect(b.grid.every((t) => t !== null)).toBe(true);
    expect(b.findMatches()).toHaveLength(0);
  });

  it('a bomb fires on double tap and clears its 3x3 area', () => {
    const b = B([
      [2, 0, 1, 2, 0],
      [1, 2, 0, 1, 2],
      [0, 1, 1, 2, 0],
      [2, 0, 2, 1, 2],
      [0, 2, 0, 2, 1],
    ]);
    makeBonus(b, 2, 2, 'bomb');
    const res = b.activateBonus(2, 2);
    expect(res).not.toBeNull();
    const clear = res!.steps.find((s): s is ClearStep => s.kind === 'clear')!;
    for (let r = 1; r <= 3; r++) {
      for (let c = 1; c <= 3; c++) {
        expect(clear.cells.some((p) => p.r === r && p.c === c)).toBe(true);
      }
    }
  });

  it('a rocket fires when swapped with a tile of another colour, even without a match', () => {
    const b = B([
      [0, 1, 2, 0, 1],
      [1, 2, 0, 1, 2],
      [2, 0, 1, 2, 0],
      [0, 1, 2, 0, 1],
      [1, 2, 0, 1, 2],
    ]);
    expect(b.findMatches()).toHaveLength(0);
    makeBonus(b, 2, 2, 'rocketH');
    expect(b.isValidSwap({ r: 2, c: 2 }, { r: 2, c: 3 })).toBe(true);
    const res = b.applySwap({ r: 2, c: 2 }, { r: 2, c: 3 });
    expect(res).not.toBeNull();
    const clear = res!.steps.find((s): s is ClearStep => s.kind === 'clear');
    expect(clear).toBeDefined();
    // Бонус сработал из новой клетки (2,3) и очистил всю строку 2.
    for (let c = 0; c < 5; c++) expect(clear!.cells.some((p) => p.r === 2 && p.c === c)).toBe(true);
    expect(res!.cascades).toBeGreaterThanOrEqual(1);
    expect(b.grid.every((c) => c !== null)).toBe(true);
  });

  it('a bomb fires when swapped with a tile of another colour', () => {
    const b = B([
      [0, 1, 2, 0, 1],
      [1, 2, 0, 1, 2],
      [2, 0, 1, 2, 0],
      [0, 1, 2, 0, 1],
      [1, 2, 0, 1, 2],
    ]);
    expect(b.findMatches()).toHaveLength(0);
    makeBonus(b, 2, 2, 'bomb');
    const res = b.applySwap({ r: 2, c: 2 }, { r: 2, c: 3 });
    expect(res).not.toBeNull();
    const clear = res!.steps.find((s): s is ClearStep => s.kind === 'clear');
    expect(clear).toBeDefined();
    for (let r = 1; r <= 3; r++) {
      for (let c = 2; c <= 4; c++) {
        expect(clear!.cells.some((p) => p.r === r && p.c === c)).toBe(true);
      }
    }
  });

  it('a sphere fires with any neighbour and clears the unfinished goal colour', () => {
    const b = B([
      [0, 1, 2, 0, 1],
      [1, 2, 0, 1, 2],
      [2, 0, 1, 2, 0],
      [0, 1, 2, 0, 1],
      [1, 2, 0, 1, 2],
    ]);
    expect(b.findMatches()).toHaveLength(0);
    makeBonus(b, 2, 2, 'sphere');
    b.setGoalNeeds(new Map([
      [0, 1],
      [2, 4],
    ]));
    expect(b.sphereTargetColor()).toBe(2);
    // После обмена сфера стоит в (2,3), а фишка цвета 2 переезжает в (2,2).
    const expected: Pos[] = [
      { r: 2, c: 2 },
      { r: 2, c: 3 },
    ];
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) {
        const t = b.get(r, c)!;
        if (t.special === 'none' && t.color === 2 && !(r === 2 && c === 3)) expected.push({ r, c });
      }
    }
    const res = b.applySwap({ r: 2, c: 2 }, { r: 2, c: 3 });
    expect(res).not.toBeNull();
    const clear = res!.steps.find((s): s is ClearStep => s.kind === 'clear');
    expect(clear).toBeDefined();
    for (const p of expected) expect(clear!.cells.some((q) => q.r === p.r && q.c === p.c)).toBe(true);
  });

  it('bonuses are not matched by colour', () => {
    const b = B([
      [0, 0, 0, 1, 2],
      [1, 2, 1, 2, 0],
      [2, 1, 2, 0, 1],
      [0, 2, 0, 1, 2],
      [1, 0, 1, 2, 0],
    ]);
    makeBonus(b, 0, 1, 'bomb');
    expect(b.findMatches()).toHaveLength(0);
  });

  it('a chain reaction from another blast is free in one action', () => {
    const b = B([
      [0, 1, 2, 0, 1],
      [1, 2, 0, 1, 2],
      [2, 0, 1, 2, 0],
      [0, 1, 2, 0, 1],
      [1, 2, 0, 1, 2],
    ]);
    makeBonus(b, 2, 1, 'rocketH');
    makeBonus(b, 2, 2, 'bomb');
    const res = b.activateBonus(2, 1);
    expect(res).not.toBeNull();
    const cells = res!.steps.filter((s): s is ClearStep => s.kind === 'clear').flatMap((s) => s.cells);
    const has = (r: number, c: number): boolean => cells.some((p) => p.r === r && p.c === c);
    expect(has(2, 4)).toBe(true);
    expect(has(1, 1)).toBe(true);
    expect(has(3, 3)).toBe(true);
  });
});

describe('Special combos', () => {
  const comboBoard = (size: number, colors = 3): Board =>
    B(Array.from({ length: size }, (_, r) => Array.from({ length: size }, (_, c) => (r + c) % colors)));

  it('two rockets give a boosted triple cross through the swap', () => {
    const b = comboBoard(5);
    makeBonus(b, 2, 2, 'rocketH');
    makeBonus(b, 2, 3, 'rocketV');
    const clear = firstClear(b, { r: 2, c: 2 }, { r: 2, c: 3 });
    // pa = (2,3) holds the combined rocket: три ряда и три столбца вокруг него.
    for (let r = 0; r < 5; r++) {
      expect(clear.cells.some((p) => p.r === r && p.c === 3)).toBe(true);
    }
    for (let c = 0; c < 5; c++) {
      expect(clear.cells.some((p) => p.r === 2 && p.c === c)).toBe(true);
    }
    expect(clear.cells.some((p) => p.r === 1 && p.c === 1)).toBe(true);
    expect(clear.cells.some((p) => p.r === 3 && p.c === 4)).toBe(true);
    expect(clear.cells).toHaveLength(21);
    expect(clear.combo).toBe('Крестовой залп');
  });

  it('two bombs clear an expanded area (33 cells)', () => {
    const b = comboBoard(9);
    makeBonus(b, 4, 4, 'bomb');
    makeBonus(b, 4, 5, 'bomb');
    const clear = firstClear(b, { r: 4, c: 4 }, { r: 4, c: 5 });
    expect(clear.cells).toHaveLength(33);
    expect(clear.combo).toBe('Большой взрыв');
  });

  it('rocket + bomb clears a cross of 3 rows and 3 columns', () => {
    const b = comboBoard(9);
    makeBonus(b, 4, 4, 'rocketH');
    makeBonus(b, 4, 5, 'bomb');
    const clear = firstClear(b, { r: 4, c: 4 }, { r: 4, c: 5 });
    expect(clear.cells).toHaveLength(45);
    expect(clear.combo).toBe('Огненный ковёр');
  });

  it('two spheres clear the entire board and hit every obstacle including locks', () => {
    const b = comboBoard(5);
    b.applyLayout({ blockers: [{ r: 0, c: 0, kind: 'lock', hp: 2 }] });
    makeBonus(b, 2, 2, 'sphere');
    makeBonus(b, 2, 3, 'sphere');
    const clear = firstClear(b, { r: 2, c: 2 }, { r: 2, c: 3 });
    expect(clear.cells).toHaveLength(24);
    expect(clear.combo).toBe('Вспышка Эфира');
    expect(b.blockers[b.idx(0, 0)]?.hp).toBe(1);
  });

  it('dragon + dragon calls a squadron and clears several areas', () => {
    const b = comboBoard(8);
    makeBonus(b, 3, 3, 'dragon');
    makeBonus(b, 3, 4, 'dragon');
    const clear = firstClear(b, { r: 3, c: 3 }, { r: 3, c: 4 });
    expect(clear.combo).toBe('Хор помощников');
    expect(clear.cells.length).toBeGreaterThanOrEqual(9);
  });

  it('sphere + rocket clears the sphere goal colour plus the rocket line', () => {
    const b = comboBoard(6, 4);
    b.setGoalNeeds(new Map([[0, 3]]));
    makeBonus(b, 2, 2, 'sphere');
    makeBonus(b, 2, 3, 'rocketH');
    const clear = firstClear(b, { r: 2, c: 2 }, { r: 2, c: 3 });
    expect(clear.combo).toBe('Радужный залп');
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 6; c++) {
        if ((r + c) % 4 === 0) expect(clear.cells.some((p) => p.r === r && p.c === c)).toBe(true);
      }
    }
    expect(clear.cells.length).toBeGreaterThan(12);
  });

  it('helper + sphere turns the goal colour into helpers for a mass attack', () => {
    const b = comboBoard(6, 4);
    b.setGoalNeeds(new Map([[0, 3]]));
    makeBonus(b, 2, 2, 'sphere');
    makeBonus(b, 2, 3, 'dragon');
    const clear = firstClear(b, { r: 2, c: 2 }, { r: 2, c: 3 });
    expect(clear.combo).toBe('Эфирный шторм');
    expect(clear.cells.length).toBeGreaterThan(9);
  });

  it('sphere + bomb clears the sphere goal colour plus a 5x5 area', () => {
    const b = comboBoard(9, 4);
    b.setGoalNeeds(new Map([[0, 3]]));
    makeBonus(b, 4, 4, 'sphere');
    makeBonus(b, 4, 5, 'bomb');
    const clear = firstClear(b, { r: 4, c: 4 }, { r: 4, c: 5 });
    expect(clear.combo).toBe('Радужный взрыв');
    expect(clear.cells.some((p) => p.r === 2 && p.c === 3)).toBe(true);
    expect(clear.cells.some((p) => p.r === 0 && p.c === 0)).toBe(true);
  });
});

describe('Gravity, cascades and shuffle', () => {
  it('after a move every cell is filled and no matches remain', () => {
    const b = Board.fromLevel(LEVELS[0]!);
    for (let i = 0; i < 20; i++) {
      const moves = b.findValidMoves();
      expect(moves.length).toBeGreaterThan(0);
      const move = moves[b.rng.int(moves.length)]!;
      const res = b.applySwap(move.a, move.b);
      expect(res).not.toBeNull();
      expect(b.grid.every((c) => c !== null)).toBe(true);
      expect(b.findMatches()).toHaveLength(0);
      expect(b.hasValidMove()).toBe(true);
    }
  });

  it('same swap on same seed yields identical result', () => {
    const make = (): Board =>
      B(
        [
          [0, 0, 2, 0, 1, 2],
          [1, 2, 0, 1, 2, 0],
          [2, 0, 1, 2, 0, 1],
          [0, 1, 2, 0, 1, 2],
          [1, 2, 0, 1, 2, 0],
          [2, 0, 1, 2, 0, 1],
        ],
        42,
      );
    const a = make();
    const b = make();
    const move = a.findValidMoves()[0]!;
    const ra = a.applySwap(move.a, move.b);
    const rb = b.applySwap(move.a, move.b);
    expect(ra).not.toBeNull();
    expect(rb).not.toBeNull();
    expect(a.grid.map((c) => c!.color)).toEqual(b.grid.map((c) => c!.color));
    expect(ra!.points).toBe(rb!.points);
    expect(ra!.cascades).toBe(rb!.cascades);
  });

  it('hundreds of random moves never hang or leave holes', () => {
    for (const level of LEVELS) {
      const b = Board.fromLevel(level);
      for (let step = 0; step < 25; step++) {
        const moves = b.findValidMoves();
        expect(moves.length).toBeGreaterThan(0);
        const move = moves[b.rng.int(moves.length)]!;
        const res = b.applySwap(move.a, move.b);
        expect(res).not.toBeNull();
        expect(res!.cascades).toBeGreaterThanOrEqual(1);
        for (let i = 0; i < b.grid.length; i++) {
          const occupiedByObstacle = !!b.blockers[i] || !!b.artifacts[i];
          expect(b.grid[i] === null).toBe(occupiedByObstacle || b.hole[i]);
        }
        expect(b.findMatches()).toHaveLength(0);
      }
    }
  });

  it('cascades happen and multiply points', () => {
    let sawCascade = false;
    for (const level of LEVELS) {
      const b = Board.fromLevel(level);
      for (let i = 0; i < 60 && !sawCascade; i++) {
        const moves = b.findValidMoves();
        const move = moves[b.rng.int(moves.length)]!;
        const res = b.applySwap(move.a, move.b)!;
        if (res.cascades >= 2) sawCascade = true;
      }
      if (sawCascade) break;
    }
    expect(sawCascade).toBe(true);
  });

  it('reshuffle keeps the same tile set and yields a playable board', () => {
    const b = Board.fromLevel(LEVELS[0]!);
    const before = b.grid.map((c) => c!.color).sort((x, y) => x - y);
    const layout = b.reshuffle();
    expect(layout).toHaveLength(LEVELS[0]!.width * LEVELS[0]!.height);
    expect(b.findMatches()).toHaveLength(0);
    expect(b.hasValidMove()).toBe(true);
    expect(b.grid.map((c) => c!.color).sort((x, y) => x - y)).toEqual(before);
  });

  it('reshuffle produces a clean playable board and keeps all tiles', () => {
    for (const level of LEVELS) {
      const b = Board.fromLevel(level);
      const idsBefore = b.grid
        .filter((t): t is NonNullable<typeof t> => t !== null)
        .map((t) => t.id)
        .sort((x, y) => x - y);
      const layout = b.reshuffle();
      expect(layout).toHaveLength(idsBefore.length);
      expect(layout.map((e) => e.id).sort((x, y) => x - y)).toEqual(idsBefore);
      expect(b.findMatches()).toHaveLength(0);
      expect(b.hasValidMove()).toBe(true);
    }
  });

  it('findHint returns a valid adjacent move for every level', () => {
    for (const level of LEVELS) {
      const b = Board.fromLevel(level);
      const hint = b.findHint();
      expect(hint).not.toBeNull();
      expect(Math.abs(hint!.a.r - hint!.b.r) + Math.abs(hint!.a.c - hint!.b.c)).toBe(1);
      expect(b.isValidSwap(hint!.a, hint!.b)).toBe(true);
    }
  });
});

describe('Level data', () => {
  it('has 1200 unique valid levels', () => {
    expect(LEVELS).toHaveLength(1200);
    expect(new Set(LEVELS.map((l) => l.id)).size).toBe(1200);
    for (const level of LEVELS) expect(validateLevel(level)).toEqual([]);
  });

  it('goal colours exist within each level palette', () => {
    for (const level of LEVELS) {
      for (const g of level.goals) {
        if (g.type === 'collect') expect(g.color).toBeLessThan(level.colors);
      }
    }
  });

  it('starting boards have no free matches', () => {
    for (const level of LEVELS) expect(Board.fromLevel(level).findMatches()).toHaveLength(0);
  });
});

describe('Mirror cells', () => {
  it('charges a mirror only after a successful swap and persists it in snapshots', () => {
    const b = B([
      [0, 0, 2, 0, 1],
      [1, 2, 0, 1, 2],
      [2, 0, 1, 2, 0],
      [0, 1, 2, 0, 1],
      [1, 2, 0, 1, 2],
    ]);
    b.setMirrorCells([{ r: 0, c: 2, charge: 2 }]);
    expect(b.mirrorChargeAt(0, 2)).toBe(0);
    expect(b.applySwap({ r: 0, c: 0 }, { r: 0, c: 1 })).toBeNull();
    expect(b.mirrorChargeAt(0, 2)).toBe(0);
    const result = b.applySwap({ r: 0, c: 2 }, { r: 0, c: 3 });
    expect(result).not.toBeNull();
    expect(b.mirrorChargeAt(0, 2)).toBe(1);
    const restored = Board.fromSnapshot(b.snapshot());
    expect(restored?.mirrorChargeAt(0, 2)).toBe(1);
  });

  it('executes a charged reflected swap as a separate step', () => {
    const b = B([
      [0, 0, 2, 0, 1],
      [1, 2, 0, 1, 2],
      [2, 0, 1, 2, 0],
      [0, 1, 2, 0, 1],
      [1, 2, 0, 1, 2],
    ]);
    b.setMirrorCells([{ r: 0, c: 2, charge: 1 }]);
    const result = b.applySwap({ r: 0, c: 2 }, { r: 0, c: 3 });
    expect(result?.mirrored).toBe(1);
    expect(result?.steps.some((step) => step.kind === 'mirror')).toBe(true);
    expect(b.mirrorChargeAt(0, 2)).toBe(0);
  });
});
