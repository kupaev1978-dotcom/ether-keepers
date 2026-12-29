import { describe, expect, it } from 'vitest';
import { Board } from '../src/core/board';
import { NO_COLOR } from '../src/core/types';

const ROWS: number[][] = [
  [0, 0, 2, 0, 1],
  [1, 2, 0, 1, 2],
  [2, 0, 1, 2, 0],
  [0, 1, 2, 0, 1],
  [1, 2, 0, 1, 2],
];

describe('Hammer booster', () => {
  it('removes a tile, collects it and settles the board', () => {
    const b = Board.fromColors(ROWS, 3);
    const tile = b.get(2, 2)!;
    const res = b.applyHammer(2, 2);
    expect(res).not.toBeNull();
    const clear = res!.steps.find((s) => s.kind === 'clear');
    expect(clear).toBeDefined();
    expect(res!.collected[tile.color]).toBe(1);
    expect(b.findMatches()).toHaveLength(0);
    expect(b.grid.every((c) => c !== null)).toBe(true);
    expect(res!.dropped).toBe(0);
  });

  it('breaks a blocker directly: a sturdy crate takes two hits', () => {
    const b = Board.fromColors(ROWS, 3);
    b.applyLayout({ blockers: [{ r: 2, c: 2, kind: 'crate', hp: 2 }] });
    const first = b.applyHammer(2, 2)!;
    expect(first.breaks.crate).toBe(0);
    expect(b.blockers[b.idx(2, 2)]?.hp).toBe(1);
    const second = b.applyHammer(2, 2)!;
    expect(second.breaks.crate).toBe(1);
    expect(b.blockers[b.idx(2, 2)]).toBeNull();
    expect(b.get(2, 2)).not.toBeNull();
  });

  it('cracks a lock, breaks ice, clears fog and lights darkness in one cell', () => {
    const b = Board.fromColors(ROWS, 3);
    b.applyLayout({
      blockers: [{ r: 4, c: 4, kind: 'lock', hp: 2 }],
      ice: [{ r: 1, c: 1, hp: 2 }],
      fog: [{ r: 3, c: 0 }],
      dark: [{ r: 0, c: 4 }],
    });
    const lock = b.applyHammer(4, 4)!;
    expect(lock.breaks.lock).toBe(0);
    expect(b.blockers[b.idx(4, 4)]?.hp).toBe(1);
    b.applyHammer(4, 4);
    expect(b.blockers[b.idx(4, 4)]).toBeNull();
    const icy = b.applyHammer(1, 1)!;
    expect(icy.breaks.ice).toBe(1);
    expect(b.ice[b.idx(1, 1)]).toBe(1);
    expect(b.get(1, 1)).not.toBeNull();
    const foggy = b.applyHammer(3, 0)!;
    expect(foggy.breaks.fog).toBe(1);
    const dark = b.applyHammer(0, 4)!;
    expect(dark.breaks.dark).toBe(1);
  });

  it('cannot hit an artifact or an empty cell', () => {
    const b = Board.fromColors(ROWS, 3);
    b.applyLayout({ artifacts: [{ r: 3, c: 4 }] });
    expect(b.applyHammer(3, 4)).toBeNull();
    expect(b.applyHammer(-1, 0)).toBeNull();
  });

  it('is deterministic for the same board state', () => {
    const run = (): string => {
      const b = Board.fromColors(ROWS, 9);
      const res = b.applyHammer(2, 2)!;
      return JSON.stringify({ points: res.points, breaks: res.breaks, grid: b.grid.map((t) => t?.color ?? -1) });
    };
    expect(run()).toBe(run());
  });
});

describe('Starter bonus and shuffle boosters', () => {
  it('addStartingSpecial replaces a plain tile with a standalone bonus', () => {
    const a = Board.fromColors(ROWS, 5);
    const b = Board.fromColors(ROWS, 5);
    const createdA = a.addStartingSpecial();
    const createdB = b.addStartingSpecial();
    expect(createdA).not.toBeNull();
    expect(createdA).toEqual(createdB);
    expect(['rocketH', 'rocketV', 'bomb', 'dragon']).toContain(createdA!.special);
    const tile = a.get(createdA!.pos.r, createdA!.pos.c);
    expect(tile?.special).toBe(createdA!.special);
    expect(tile?.color).toBe(NO_COLOR);
    expect(a.findMatches()).toHaveLength(0);
  });

  it('reshuffleResult returns one shuffle step and a playable board', () => {
    const b = Board.fromColors(ROWS, 7);
    const res = b.reshuffleResult();
    expect(res.steps).toHaveLength(1);
    expect(res.steps[0]!.kind).toBe('shuffle');
    expect(res.points).toBe(0);
    expect(b.findMatches()).toHaveLength(0);
    expect(b.hasValidMove()).toBe(true);
  });
});
