import { describe, expect, it } from 'vitest';
import { Board } from '../src/core/board';
import { simulateLevel } from '../src/core/bot';
import {
  clearedCellsFromResult,
  createReflectionState,
  enterReflection,
  leaveReflection,
  lightReflectionRunes,
  litPathCells,
  litRuneCount,
  mirrorCell,
  pathLitCount,
  reflectionBoardFor,
  reflectionReady,
  runeIndexAt,
  tickReflectionMove,
} from '../src/core/reflection';
import type { LevelDef, MoveResult, ReflectionDef } from '../src/core/types';

function def(overrides: Partial<ReflectionDef> = {}): ReflectionDef {
  return {
    moves: 3,
    every: 2,
    runes: [
      { r: 6, c: 2 },
      { r: 5, c: 3 },
    ],
    path: [
      { r: 6, c: 2 },
      { r: 5, c: 2 },
      { r: 5, c: 3 },
      { r: 4, c: 4 },
    ],
    creature: { r: 4, c: 4 },
    creatureName: 'Тестовый дух',
    ...overrides,
  };
}

function emptyResult(cells: { r: number; c: number }[]): MoveResult {
  return {
    steps: [
      {
        kind: 'clear',
        cells,
        created: [],
        combo: null,
        hits: [],
      },
    ],
    cascades: 1,
    points: 0,
    collected: [],
    breaks: { ice: 0, fog: 0, dark: 0, chain: 0, crate: 0, stone: 0, vine: 0, lock: 0, heat: 0, root: 0, thorn: 0, mirror: 0 },
    dropped: 0,
    combos: 0,
    shuffled: false,
  };
}

const reflectionLevel = (reflection: ReflectionDef, moves = 80): LevelDef => ({
  id: 901,
  island: 1,
  name: 'Тест Отражения',
  width: 8,
  height: 8,
  moves,
  colors: 5,
  seed: 4321,
  goals: [{ type: 'rescue', count: 1 }],
  reflection,
});

describe('Reflection state', () => {
  it('needs a reflection definition and waits for the cooldown', () => {
    expect(createReflectionState(undefined)).toBeNull();
    const d = def();
    const state = createReflectionState(d)!;
    expect(state.inReflection).toBe(false);
    expect(state.cooldown).toBe(2);
    expect(state.movesLeft).toBe(0);
    expect(state.lit).toEqual([false, false]);
    expect(state.rescued).toBe(false);
    expect(reflectionReady(state)).toBe(false);
    expect(enterReflection(state, d)).toBe(false);
  });

  it('opens after the configured number of ordinary moves', () => {
    const d = def();
    const state = createReflectionState(d)!;
    expect(tickReflectionMove(state, d, 'real')).toEqual({ opened: false, returned: false });
    expect(state.cooldown).toBe(1);
    expect(tickReflectionMove(state, d, 'real')).toEqual({ opened: true, returned: false });
    expect(state.cooldown).toBe(0);
    expect(reflectionReady(state)).toBe(true);
  });

  it('enters for several moves, counts them down and returns automatically', () => {
    const d = def();
    const state = createReflectionState(d)!;
    state.cooldown = 0;
    expect(enterReflection(state, d)).toBe(true);
    expect(state.inReflection).toBe(true);
    expect(state.movesLeft).toBe(3);
    expect(state.visits).toBe(1);
    expect(reflectionReady(state)).toBe(false);
    expect(tickReflectionMove(state, d, 'reflection')).toEqual({ opened: false, returned: false });
    expect(state.movesLeft).toBe(2);
    expect(tickReflectionMove(state, d, 'reflection')).toEqual({ opened: false, returned: false });
    expect(state.movesLeft).toBe(1);
    expect(tickReflectionMove(state, d, 'reflection')).toEqual({ opened: false, returned: true });
    expect(state.inReflection).toBe(false);
    expect(state.movesLeft).toBe(0);
    expect(state.cooldown).toBe(d.every);
  });

  it('returns early without spending moves and resets the cooldown', () => {
    const d = def();
    const state = createReflectionState(d)!;
    state.cooldown = 0;
    enterReflection(state, d);
    state.movesLeft = 2;
    expect(leaveReflection(state, d)).toBe(true);
    expect(state.inReflection).toBe(false);
    expect(state.movesLeft).toBe(0);
    expect(state.cooldown).toBe(d.every);
    expect(leaveReflection(state, d)).toBe(false);
  });
});

describe('Reflection link between layers', () => {
  it('mirrors cells horizontally', () => {
    expect(mirrorCell({ r: 2, c: 1 }, 8)).toEqual({ r: 2, c: 6 });
    expect(mirrorCell({ r: 2, c: 7 }, 8)).toEqual({ r: 2, c: 0 });
  });

  it('finds runes in the reflection layer and their mirror cells in the real layer', () => {
    const d = def();
    expect(runeIndexAt(d, 8, 'reflection', 6, 2)).toBe(0);
    expect(runeIndexAt(d, 8, 'reflection', 5, 3)).toBe(1);
    expect(runeIndexAt(d, 8, 'reflection', 6, 5)).toBe(-1);
    expect(runeIndexAt(d, 8, 'real', 6, 5)).toBe(0);
    expect(runeIndexAt(d, 8, 'real', 5, 4)).toBe(1);
    expect(runeIndexAt(d, 8, 'real', 6, 2)).toBe(-1);
  });

  it('lights only runes whose cells were cleared, from either layer', () => {
    const d = def();
    const state = createReflectionState(d)!;
    expect(lightReflectionRunes(state, d, 8, 'reflection', [{ r: 0, c: 0 }])).toEqual({ litNow: [], rescuedNow: false });
    expect(lightReflectionRunes(state, d, 8, 'reflection', [{ r: 6, c: 2 }])).toEqual({ litNow: [0], rescuedNow: false });
    expect(state.lit).toEqual([true, false]);
    // Same rune again does not count twice.
    expect(lightReflectionRunes(state, d, 8, 'real', [{ r: 6, c: 5 }])).toEqual({ litNow: [], rescuedNow: false });
    // The second rune lights from the ordinary layer through the mirror.
    expect(lightReflectionRunes(state, d, 8, 'real', [{ r: 5, c: 4 }])).toEqual({ litNow: [1], rescuedNow: true });
    expect(state.rescued).toBe(true);
    expect(lightReflectionRunes(state, d, 8, 'real', [{ r: 5, c: 4 }])).toEqual({ litNow: [], rescuedNow: false });
  });

  it('raises the light path as runes are lit and closes it when the creature is free', () => {
    const d = def();
    const state = createReflectionState(d)!;
    expect(pathLitCount(state, d)).toBe(0);
    expect(litPathCells(state, d)).toEqual([]);
    state.lit[0] = true;
    expect(litRuneCount(state)).toBe(1);
    expect(pathLitCount(state, d)).toBe(2);
    expect(litPathCells(state, d)).toEqual(d.path.slice(0, 2));
    state.lit[1] = true;
    state.rescued = true;
    expect(pathLitCount(state, d)).toBe(d.path.length);
    expect(litPathCells(state, d)).toEqual(d.path);
  });

  it('keeps the portal closed once the creature is rescued', () => {
    const d = def();
    const state = createReflectionState(d)!;
    state.cooldown = 0;
    enterReflection(state, d);
    state.lit = [true, true];
    state.rescued = true;
    expect(reflectionReady(state)).toBe(false);
    expect(tickReflectionMove(state, d, 'reflection')).toEqual({ opened: false, returned: true });
    expect(state.inReflection).toBe(false);
    expect(leaveReflection(state, d)).toBe(false);
  });

  it('collects cleared cells from a move result', () => {
    const cells = clearedCellsFromResult(emptyResult([{ r: 1, c: 2 }, { r: 3, c: 4 }]));
    expect(cells).toEqual([{ r: 1, c: 2 }, { r: 3, c: 4 }]);
  });
});

describe('Reflection board', () => {
  it('builds a clean deterministic board only when the level has a reflection', () => {
    const level = reflectionLevel(def());
    expect(reflectionBoardFor({ ...level, reflection: undefined })).toBeNull();
    const a = reflectionBoardFor(level)!;
    const b = reflectionBoardFor(level)!;
    expect(a).not.toBeNull();
    expect(a.width).toBe(8);
    expect(a.height).toBe(8);
    expect(a.colors).toBe(5);
    expect(a.grid.map((t) => t?.color)).toEqual(b.grid.map((t) => t?.color));
    expect(a.grid.map((t) => t?.id)).toEqual(b.grid.map((t) => t?.id));
    expect(a.blockers.every((bl) => !bl)).toBe(true);
    expect(a.artifacts.every((ar) => !ar)).toBe(true);
    expect(a.ice.every((v) => v === 0)).toBe(true);
    expect(a.dark.every((v) => v === 0)).toBe(true);
    expect(a.findMatches()).toHaveLength(0);
    expect(a.hasValidMove()).toBe(true);
  });

  it('supports a custom seed and does not alter the real board', () => {
    const level = reflectionLevel(def({ seed: 777 }));
    const refl = reflectionBoardFor(level)!;
    const other = reflectionBoardFor(reflectionLevel(def({ seed: 778 })))!;
    const real = Board.fromLevel(level);
    expect(refl.grid.map((t) => t?.color)).not.toEqual(real.grid.map((t) => t?.color));
    expect(refl.grid.map((t) => t?.color)).not.toEqual(other.grid.map((t) => t?.color));
    expect(Board.fromLevel(level).grid.map((t) => t?.color)).toEqual(real.grid.map((t) => t?.color));
  });

  it('plays deterministically in the simulator with reflection rules', () => {
    const level = reflectionLevel(def());
    const first = simulateLevel(level, 5);
    const second = simulateLevel(level, 5);
    expect(first).toEqual(second);
    expect(first.runs).toBe(5);
    expect(first.avgScore).toBeGreaterThan(0);
  });
});
