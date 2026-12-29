import { describe, expect, it } from 'vitest';
import abilitiesRaw from '../src/data/abilities.json';
import { Board } from '../src/core/board';
import { LEVELS } from '../src/core/levels';
import {
  ABILITY_DEFS,
  ABILITY_IDS,
  RESONANCE_MAX,
  RESONANCE_PARAMS,
  abilityById,
  abilityReady,
  energyAfter,
  energyForResult,
  energyGain,
} from '../src/core/resonance';
import type { Step } from '../src/core/types';

type ClearStep = Extract<Step, { kind: 'clear' }>;

/** 6x6 board with no matches and no obstacles. */
const ROWS: number[][] = [
  [0, 1, 2, 0, 1, 2],
  [1, 2, 0, 1, 2, 0],
  [2, 0, 1, 2, 0, 1],
  [0, 1, 2, 0, 1, 2],
  [1, 2, 0, 1, 2, 0],
  [2, 0, 1, 2, 0, 1],
];

const make = (): Board => Board.fromColors(ROWS, 7);

describe('Resonance parameters (abilities.json)', () => {
  it('loads six abilities with valid costs and descriptions', () => {
    expect(abilitiesRaw.version).toBe(1);
    expect(ABILITY_DEFS).toHaveLength(6);
    expect(new Set(ABILITY_IDS).size).toBe(6);
    expect(ABILITY_IDS).toEqual([
      'fire-breath',
      'chain-lightning',
      'aether-whirl',
      'star-rain',
      'crystal-burst',
      'heart-of-aether',
    ]);
    expect(RESONANCE_MAX).toBe(100);
    for (const def of ABILITY_DEFS) {
      expect(def.name.length).toBeGreaterThan(0);
      expect(def.desc.length).toBeGreaterThan(0);
      expect(def.icon.length).toBeGreaterThan(0);
      expect(def.cost).toBeGreaterThan(0);
      expect(def.cost).toBeLessThanOrEqual(RESONANCE_MAX);
      expect(abilityById(def.id)).toBe(def);
    }
    expect(abilityById('nope')).toBeUndefined();
  });

  it('gains energy from tiles, obstacles, specials, cascades, combos and goals', () => {
    expect(energyGain({ tiles: 0, obstacles: 0, specials: 0, cascades: 0, combos: 0, goalSteps: 0 })).toBe(0);
    const parts = { tiles: 4, obstacles: 2, specials: 1, cascades: 1, combos: 1, goalSteps: 1 };
    expect(energyGain(parts)).toBe(
      4 * RESONANCE_PARAMS.perTile +
        2 * RESONANCE_PARAMS.perObstacle +
        RESONANCE_PARAMS.perSpecial +
        RESONANCE_PARAMS.perCascade +
        RESONANCE_PARAMS.perCombo +
        RESONANCE_PARAMS.perGoalStep,
    );
    expect(energyGain({ tiles: 3, obstacles: 0, specials: 0, cascades: 0, combos: 0, goalSteps: 0 })).toBeGreaterThan(0);
    expect(energyAfter(95, 20)).toBe(RESONANCE_MAX);
    expect(energyAfter(0, 1000)).toBe(RESONANCE_MAX);
    expect(energyAfter(-5, 0)).toBe(0);
    expect(abilityReady(RESONANCE_MAX, ABILITY_DEFS[0]!)).toBe(true);
    expect(abilityReady(0, ABILITY_DEFS[0]!)).toBe(false);
    expect(RESONANCE_PARAMS.perTile).toBeGreaterThan(0);
    expect(RESONANCE_PARAMS.perCombo).toBeGreaterThan(RESONANCE_PARAMS.perTile);
  });

  it('computes energy from a real move result', () => {
    const board = Board.fromLevel(LEVELS[0]!);
    const move = board.findValidMoves()[0]!;
    const res = board.applySwap(move.a, move.b)!;
    expect(res).not.toBeNull();
    const gain = energyForResult(res, 1);
    expect(gain).toBeGreaterThan(0);
    expect(gain).toBeLessThanOrEqual(RESONANCE_MAX);
    expect(energyForResult(res, 0)).toBeLessThan(gain);
  });
});

describe('Active abilities on the board', () => {
  it('fire breath clears the three middle rows', () => {
    const b = make();
    const res = b.applyAbility('fire-breath');
    expect(res).not.toBeNull();
    const first = res!.steps.find((s): s is ClearStep => s.kind === 'clear');
    expect(first).toBeDefined();
    for (let r = 1; r <= 3; r++) {
      for (let c = 0; c < 6; c++) {
        expect(first!.cells.some((p) => p.r === r && p.c === c), `клетка ${r},${c}`).toBe(true);
      }
    }
  });

  it('chain lightning strikes several targets at once', () => {
    const b = make();
    b.applyLayout({ ice: [{ r: 0, c: 0, hp: 2 }], blockers: [{ r: 5, c: 5, kind: 'crate', hp: 1 }] });
    const res = b.applyAbility('chain-lightning');
    expect(res).not.toBeNull();
    const first = res!.steps.find((s): s is ClearStep => s.kind === 'clear');
    expect(first).toBeDefined();
    expect(first!.cells.length).toBeLessThanOrEqual(5);
    expect(first!.cells.length).toBeGreaterThanOrEqual(1);
    expect(res!.breaks.ice + res!.breaks.crate).toBeGreaterThan(0);
  });

  it('aether whirl shuffles plain tiles and keeps bonuses in place', () => {
    const a = make();
    const b = make();
    a.get(0, 0)!.special = 'bomb';
    b.get(0, 0)!.special = 'bomb';
    const res = a.applyAbility('aether-whirl');
    expect(res).not.toBeNull();
    expect(res!.steps[0]!.kind).toBe('shuffle');
    expect(a.get(0, 0)!.special).toBe('bomb');
    expect(a.get(0, 0)!.id).toBe(b.get(0, 0)!.id);
    expect(a.findMatches()).toHaveLength(0);
    expect(a.hasValidMove()).toBe(true);
    const resB = b.applyAbility('aether-whirl');
    expect(resB).not.toBeNull();
    expect(a.grid.map((t) => t?.color ?? -1)).toEqual(b.grid.map((t) => t?.color ?? -1));
  });

  it('star rain turns four tiles into bonuses', () => {
    const b = make();
    const res = b.applyAbility('star-rain');
    expect(res).not.toBeNull();
    const first = res!.steps.find((s): s is ClearStep => s.kind === 'clear');
    expect(first).toBeDefined();
    expect(first!.cells).toHaveLength(0);
    expect(first!.created).toHaveLength(4);
    const bonuses = b.grid.filter((t) => t && t.special !== 'none').length;
    expect(bonuses).toBeGreaterThanOrEqual(4);
  });

  it('crystal burst hits ice, chains and overheated cells', () => {
    const b = make();
    b.applyLayout({
      ice: [{ r: 2, c: 2, hp: 2 }],
      chains: [{ r: 0, c: 0, hp: 2 }],
      heat: [{ r: 5, c: 5, hp: 1 }],
    });
    const res = b.applyAbility('crystal-burst');
    expect(res).not.toBeNull();
    expect(res!.breaks.ice).toBeGreaterThan(0);
    expect(res!.breaks.chain).toBeGreaterThan(0);
    expect(res!.breaks.heat).toBe(1);
    expect(b.heat[b.idx(5, 5)]).toBe(0);
    expect(b.ice[b.idx(2, 2)]).toBeLessThan(2);
  });

  it('heart of aether clears a cross and hits every blocker', () => {
    const b = make();
    b.applyLayout({
      blockers: [
        { r: 0, c: 0, kind: 'lock', hp: 1 },
        { r: 5, c: 5, kind: 'stone', hp: 2 },
        { r: 0, c: 5, kind: 'vine', hp: 1 },
      ],
      heat: [{ r: 5, c: 0, hp: 1 }],
    });
    const res = b.applyAbility('heart-of-aether');
    expect(res).not.toBeNull();
    expect(res!.breaks.lock).toBe(1);
    expect(res!.breaks.vine).toBe(1);
    expect(b.blockers[b.idx(0, 0)]).toBeNull();
    expect(b.blockers[b.idx(0, 5)]).toBeNull();
    expect(b.blockers[b.idx(5, 5)]?.hp).toBe(1);
    expect(res!.breaks.heat).toBe(1);
  });

  it('is deterministic for the same board state', () => {
    const run = (id: 'fire-breath' | 'chain-lightning' | 'star-rain'): string => {
      const b = make();
      const res = b.applyAbility(id)!;
      return JSON.stringify({
        points: res.points,
        collected: res.collected,
        grid: b.grid.map((t) => (t ? `${t.color}:${t.special}` : '-')),
      });
    };
    expect(run('fire-breath')).toBe(run('fire-breath'));
    expect(run('chain-lightning')).toBe(run('chain-lightning'));
    expect(run('star-rain')).toBe(run('star-rain'));
  });
});
