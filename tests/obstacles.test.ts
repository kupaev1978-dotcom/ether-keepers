import { describe, expect, it } from 'vitest';
import { Board } from '../src/core/board';
import {
  addSummary,
  emptyObstacleCounts,
  emptyProgress,
  goalCurrent,
  goalsComplete,
} from '../src/core/goals';
import { NO_COLOR, type LevelGoal, type LevelLayout, type Step } from '../src/core/types';

type ClearStep = Extract<Step, { kind: 'clear' }>;

/** Simple horizontal match board: swapping (0,2)<->(0,3) clears (0,0),(0,1),(0,2). */
const SIMPLE: number[][] = [
  [0, 0, 2, 0, 1],
  [1, 2, 0, 1, 2],
  [2, 0, 1, 2, 0],
  [0, 1, 2, 0, 1],
  [1, 2, 0, 1, 2],
];

/** Bottom row [0,0,1,0,0]: swapping (4,2)<->(4,3) makes 0,0,0 in row 4. */
const BOTTOM: number[][] = [
  [1, 2, 1, 2, 1],
  [2, 1, 2, 1, 2],
  [1, 2, 1, 2, 1],
  [2, 1, 2, 1, 2],
  [0, 0, 1, 0, 0],
];

function withLayout(rows: number[][], layout: LevelLayout, seed = 1): Board {
  const b = Board.fromColors(rows, seed);
  b.applyLayout(layout);
  return b;
}

function clearHits(steps: Step[]): Extract<Step, { kind: 'clear' }>['hits'] {
  return steps.flatMap((s) => (s.kind === 'clear' ? s.hits : []));
}

/** Делает из фишки самостоятельный бонус без цвета. */
function makeBonus(b: Board, r: number, c: number, special: 'rocketH' | 'rocketV' | 'bomb' | 'dragon' | 'sphere'): void {
  const t = b.get(r, c)!;
  t.color = NO_COLOR;
  t.special = special;
}

describe('Crates (ящики)', () => {
  it('break from a match in an adjacent cell', () => {
    const b = withLayout(SIMPLE, { blockers: [{ r: 1, c: 1, kind: 'crate', hp: 1 }] });
    const res = b.applySwap({ r: 0, c: 2 }, { r: 0, c: 3 })!;
    expect(res).not.toBeNull();
    expect(res.breaks.crate).toBe(1);
    expect(b.blockers[b.idx(1, 1)]).toBeNull();
    expect(b.get(1, 1)).not.toBeNull();
    const hits = clearHits(res.steps);
    expect(hits.some((h) => h.kind === 'crate' && h.destroyed)).toBe(true);
  });

  it('a sturdy crate needs two hits', () => {
    const b = withLayout(SIMPLE, { blockers: [{ r: 1, c: 1, kind: 'crate', hp: 2 }] });
    const res = b.applySwap({ r: 0, c: 2 }, { r: 0, c: 3 })!;
    expect(res.breaks.crate).toBe(0);
    expect(b.blockers[b.idx(1, 1)]?.hp).toBe(1);
    expect(clearHits(res.steps).some((h) => h.kind === 'crate' && !h.destroyed && h.hp === 1)).toBe(true);
  });
});

describe('Stones (камень)', () => {
  it('ignore matches next to them', () => {
    const b = withLayout(SIMPLE, { blockers: [{ r: 1, c: 1, kind: 'stone', hp: 1 }] });
    const res = b.applySwap({ r: 0, c: 2 }, { r: 0, c: 3 })!;
    expect(res.breaks.stone).toBe(0);
    expect(b.blockers[b.idx(1, 1)]?.kind).toBe('stone');
  });

  it('break from a rocket blast', () => {
    const b = withLayout(BOTTOM, { blockers: [{ r: 4, c: 4, kind: 'stone', hp: 1 }] });
    makeBonus(b, 4, 1, 'rocketH');
    const res = b.applySwap({ r: 4, c: 1 }, { r: 4, c: 2 })!;
    expect(res).not.toBeNull();
    expect(res.breaks.stone).toBe(1);
    expect(b.blockers[b.idx(4, 4)]).toBeNull();
  });
});

describe('Vines (лианы)', () => {
  it('are cut by a match next to them', () => {
    const b = withLayout(SIMPLE, { blockers: [{ r: 1, c: 1, kind: 'vine', hp: 1 }] });
    const res = b.applySwap({ r: 0, c: 2 }, { r: 0, c: 3 })!;
    expect(res.breaks.vine).toBe(1);
    expect(b.blockers[b.idx(1, 1)]).toBeNull();
  });

  it('survive an explosion that is not a match next to them', () => {
    const b = withLayout(BOTTOM, { blockers: [{ r: 4, c: 4, kind: 'vine', hp: 1 }] });
    makeBonus(b, 4, 1, 'rocketH');
    const res = b.applySwap({ r: 4, c: 1 }, { r: 4, c: 2 })!;
    expect(res.breaks.vine).toBe(0);
    expect(b.blockers[b.idx(4, 4)]?.kind).toBe('vine');
  });

  it('a crate in the same blast does break', () => {
    const b = withLayout(BOTTOM, { blockers: [{ r: 4, c: 4, kind: 'crate', hp: 1 }] });
    makeBonus(b, 4, 1, 'rocketH');
    const res = b.applySwap({ r: 4, c: 1 }, { r: 4, c: 2 })!;
    expect(res.breaks.crate).toBe(1);
    expect(b.blockers[b.idx(4, 4)]).toBeNull();
  });
});

describe('Roots (корни)', () => {
  it('are cut by a match next to them and counted in breaks', () => {
    const b = withLayout(SIMPLE, { blockers: [{ r: 1, c: 1, kind: 'root', hp: 1 }] });
    const res = b.applySwap({ r: 0, c: 2 }, { r: 0, c: 3 })!;
    expect(res.breaks.root).toBe(1);
    expect(b.blockers[b.idx(1, 1)]).toBeNull();
  });

  it('need two adjacent matches for sturdy roots and survive explosions', () => {
    const b = withLayout(BOTTOM, { blockers: [{ r: 4, c: 4, kind: 'root', hp: 2 }] });
    makeBonus(b, 4, 1, 'rocketH');
    const res = b.applySwap({ r: 4, c: 1 }, { r: 4, c: 2 })!;
    expect(res.breaks.root).toBe(0);
    expect(b.blockers[b.idx(4, 4)]?.kind).toBe('root');
    expect(b.blockers[b.idx(4, 4)]?.hp).toBe(2);
  });
});

describe('Ice (лёд)', () => {
  it('a frozen tile cannot be swapped', () => {
    const b = withLayout(SIMPLE, { ice: [{ r: 0, c: 2, hp: 1 }] });
    expect(b.isLockedTile(0, 2)).toBe(true);
    expect(b.isValidSwap({ r: 0, c: 2 }, { r: 0, c: 3 })).toBe(false);
    const before = b.grid.map((t) => t?.id ?? -1);
    expect(b.applySwap({ r: 0, c: 2 }, { r: 0, c: 3 })).toBeNull();
    expect(b.grid.map((t) => t?.id ?? -1)).toEqual(before);
  });

  it('loses a layer when the frozen tile is matched and keeps a tile in place', () => {
    const b = withLayout(SIMPLE, { ice: [{ r: 0, c: 1, hp: 2 }] });
    const res = b.applySwap({ r: 0, c: 2 }, { r: 0, c: 3 })!;
    expect(res.breaks.ice).toBe(1);
    expect(b.ice[b.idx(0, 1)]).toBe(1);
    expect(b.get(0, 1)).not.toBeNull();
    expect(clearHits(res.steps).some((h) => h.kind === 'ice' && !h.destroyed && h.hp === 1)).toBe(true);
  });

  it('breaks completely when the last layer is hit', () => {
    const b = withLayout(SIMPLE, { ice: [{ r: 0, c: 1, hp: 1 }] });
    const res = b.applySwap({ r: 0, c: 2 }, { r: 0, c: 3 })!;
    expect(res.breaks.ice).toBe(1);
    expect(b.ice[b.idx(0, 1)]).toBe(0);
    expect(b.get(0, 1)).not.toBeNull();
    expect(b.isLockedTile(0, 1)).toBe(false);
  });
});

describe('Chains (цепи)', () => {
  it('lock the tile and are cut by a match next to it', () => {
    const b = withLayout(SIMPLE, { chains: [{ r: 1, c: 1, hp: 2 }] });
    const chained = b.get(1, 1)!;
    expect(b.isLockedTile(1, 1)).toBe(true);
    expect(b.isValidSwap({ r: 1, c: 1 }, { r: 1, c: 2 })).toBe(false);
    const res = b.applySwap({ r: 0, c: 2 }, { r: 0, c: 3 })!;
    expect(res.breaks.chain).toBe(1);
    const kept = b.grid.find((t) => t?.id === chained.id);
    expect(kept).toBeDefined();
    expect(kept!.chain).toBe(1);
  });

  it('free the tile once the last layer is cut', () => {
    const b = withLayout(SIMPLE, { chains: [{ r: 1, c: 1, hp: 1 }] });
    const chained = b.get(1, 1)!;
    const res = b.applySwap({ r: 0, c: 2 }, { r: 0, c: 3 })!;
    expect(res.breaks.chain).toBe(1);
    const kept = b.grid.find((t) => t?.id === chained.id);
    expect(kept).toBeDefined();
    expect(kept!.chain).toBeUndefined();
  });
});

describe('Fog (туман) and darkness (тьма)', () => {
  it('fog clears where the match happens and stays elsewhere', () => {
    const b = withLayout(SIMPLE, { fog: [{ r: 0, c: 1 }, { r: 2, c: 2 }] });
    const res = b.applySwap({ r: 0, c: 2 }, { r: 0, c: 3 })!;
    expect(res.breaks.fog).toBe(1);
    expect(b.fog[b.idx(0, 1)]).toBe(0);
    expect(b.fog[b.idx(2, 2)]).toBe(1);
  });

  it('darkness is lit by a match in the cell', () => {
    const b = withLayout(SIMPLE, { dark: [{ r: 0, c: 1 }, { r: 2, c: 2 }] });
    const res = b.applySwap({ r: 0, c: 2 }, { r: 0, c: 3 })!;
    expect(res.breaks.dark).toBe(1);
    expect(b.dark[b.idx(0, 1)]).toBe(0);
    expect(b.dark[b.idx(2, 2)]).toBe(1);
  });
});

describe('Locks and keys (замки и ключи)', () => {
  it('key tiles unlock the first lock in reading order and a new key appears', () => {
    const b = withLayout(SIMPLE, {
      blockers: [
        { r: 2, c: 2, kind: 'lock', hp: 2 },
        { r: 3, c: 3, kind: 'lock', hp: 2 },
      ],
      keys: [{ r: 0, c: 0 }, { r: 0, c: 1 }],
    });
    expect(b.get(0, 0)!.key).toBe(true);
    expect(b.get(0, 1)!.key).toBe(true);
    const res = b.applySwap({ r: 0, c: 2 }, { r: 0, c: 3 })!;
    expect(res.breaks.lock).toBe(1);
    expect(b.blockers[b.idx(2, 2)]).toBeNull();
    expect(b.blockers[b.idx(3, 3)]?.hp).toBe(2);
    const keyTiles = b.grid.filter((t) => t?.key).length;
    expect(keyTiles).toBe(1);
  });

  it('a lock blocks the cell and cannot be swapped', () => {
    const b = withLayout(SIMPLE, { blockers: [{ r: 2, c: 2, kind: 'lock', hp: 1 }] });
    expect(b.get(2, 2)).toBeNull();
    expect(b.isLockedTile(2, 2)).toBe(true);
    expect(b.isValidSwap({ r: 2, c: 2 }, { r: 2, c: 3 })).toBe(false);
  });
});

describe('Artifacts (артефакты)', () => {
  it('fall down and are collected on the bottom row', () => {
    const b = withLayout(BOTTOM, { artifacts: [{ r: 3, c: 0 }] });
    expect(b.artifacts[b.idx(3, 0)]).not.toBeNull();
    const res = b.applySwap({ r: 4, c: 2 }, { r: 4, c: 3 })!;
    expect(res.dropped).toBe(1);
    expect(b.artifacts.every((a) => a === null)).toBe(true);
    const fall = res.steps.find((s) => s.kind === 'fall' && s.collected.length > 0);
    expect(fall).toBeDefined();
    expect(b.get(4, 0)).not.toBeNull();
  });

  it('stay on top of a crate until the crate is gone', () => {
    const b = withLayout(BOTTOM, {
      artifacts: [{ r: 3, c: 4 }],
      blockers: [{ r: 4, c: 4, kind: 'crate', hp: 1 }],
    });
    const res = b.applySwap({ r: 4, c: 2 }, { r: 4, c: 3 })!;
    expect(res.dropped).toBe(0);
    expect(b.artifacts[b.idx(3, 4)]).not.toBeNull();
  });
});

describe('Heat (перегрев)', () => {
  it('locks its tile and survives a match in the cell', () => {
    const b = withLayout(SIMPLE, { heat: [{ r: 0, c: 1, hp: 1 }] });
    expect(b.isLockedTile(0, 1)).toBe(true);
    expect(b.isValidSwap({ r: 0, c: 1 }, { r: 0, c: 2 })).toBe(false);
    const res = b.applySwap({ r: 0, c: 2 }, { r: 0, c: 3 })!;
    expect(res).not.toBeNull();
    expect(res.breaks.heat).toBe(0);
    expect(b.heat[b.idx(0, 1)]).toBe(1);
  });

  it('cools down when a blast hits the cell', () => {
    const b = withLayout(SIMPLE, { heat: [{ r: 0, c: 1, hp: 1 }] });
    makeBonus(b, 0, 0, 'rocketH');
    const res = b.activateBonus(0, 0)!;
    expect(res.breaks.heat).toBe(1);
    expect(b.heat[b.idx(0, 1)]).toBe(0);
    expect(clearHits(res.steps).some((h) => h.kind === 'heat' && h.destroyed)).toBe(true);
  });
});

describe('Changing cells (изменяющиеся клетки)', () => {
  it('recolour the tile in a shifting cell after a move', () => {
    const b = withLayout(BOTTOM, { shift: [{ r: 0, c: 4 }] });
    const res = b.applySwap({ r: 4, c: 2 }, { r: 4, c: 3 })!;
    expect(res).not.toBeNull();
    const step = res.steps.find((s) => s.kind === 'shift') as Extract<Step, { kind: 'shift' }> | undefined;
    expect(step).toBeDefined();
    const entry = step!.entries.find((e) => e.r === 0 && e.c === 4);
    expect(entry).toBeDefined();
    expect(entry!.color).toBeGreaterThanOrEqual(0);
    expect(entry!.color).toBeLessThan(3);
  });
});

describe('Board mask (маска поля)', () => {
  it('keeps holes empty, blocks swipes and lets tiles fill the cells below', () => {
    const b = withLayout(SIMPLE, { holes: [{ r: 0, c: 4 }, { r: 1, c: 4 }] });
    expect(b.get(0, 4)).toBeNull();
    expect(b.get(1, 4)).toBeNull();
    expect(b.isLockedTile(0, 4)).toBe(true);
    const res = b.applySwap({ r: 0, c: 2 }, { r: 0, c: 3 })!;
    expect(res).not.toBeNull();
    expect(b.findMatches()).toHaveLength(0);
    expect(b.get(0, 4)).toBeNull();
    expect(b.get(1, 4)).toBeNull();
    expect(b.get(2, 4)).not.toBeNull();
    expect(b.get(4, 4)).not.toBeNull();
  });
});

describe('Portals (порталы)', () => {
  it('a falling tile exits from the paired portal', () => {
    const b = withLayout(BOTTOM, { portals: [{ a: { r: 4, c: 0 }, b: { r: 4, c: 4 } }] });
    makeBonus(b, 4, 1, 'rocketH');
    const fallingId = b.get(3, 0)!.id;
    const res = b.applySwap({ r: 4, c: 1 }, { r: 4, c: 0 })!;
    expect(res).not.toBeNull();
    const teleported = res.steps.some(
      (s) => s.kind === 'fall' && s.moves.some((m) => m.id === fallingId && m.teleport?.r === 4 && m.teleport?.c === 4),
    );
    expect(teleported).toBe(true);
  });
});

describe('Conveyors (конвейеры)', () => {
  it('shift the tiles on the ring once per move', () => {
    const b = withLayout(SIMPLE, {
      belts: [
        {
          cells: [
            { r: 3, c: 3 },
            { r: 3, c: 4 },
            { r: 4, c: 4 },
            { r: 4, c: 3 },
          ],
          dir: 1,
        },
      ],
    });
    const at00 = b.get(3, 3)!.id;
    const at30 = b.get(4, 3)!.id;
    const res = b.applySwap({ r: 0, c: 2 }, { r: 0, c: 3 })!;
    expect(res.steps.some((s) => s.kind === 'belt')).toBe(true);
    expect(b.get(3, 3)?.id).toBe(at30);
    expect(b.get(3, 4)?.id).toBe(at00);
  });
});

describe('Reshuffle with obstacles', () => {
  it('keeps blockers, ice, frozen tiles and artifacts in place', () => {
    const b = withLayout(SIMPLE, {
      blockers: [{ r: 2, c: 2, kind: 'stone', hp: 2 }],
      ice: [{ r: 0, c: 0, hp: 1 }],
      artifacts: [{ r: 1, c: 4 }],
    });
    const frozenId = b.get(0, 0)!.id;
    const layout = b.reshuffle();
    expect(b.blockers[b.idx(2, 2)]?.kind).toBe('stone');
    expect(b.ice[b.idx(0, 0)]).toBe(1);
    expect(b.get(0, 0)?.id).toBe(frozenId);
    expect(b.artifacts[b.idx(1, 4)]).not.toBeNull();
    expect(b.findMatches()).toHaveLength(0);
    expect(b.hasValidMove()).toBe(true);
    expect(layout.length).toBeGreaterThan(0);
  });
});

describe('Goal progress helpers', () => {
  it('reads every goal type and knows when all goals are complete', () => {
    const p = emptyProgress(6);
    expect(goalsComplete([{ type: 'collect', color: 0, count: 1 }], p)).toBe(false);
    addSummary(p, {
      collected: [0, 2, 0, 0, 0, 0],
      breaks: { ...emptyObstacleCounts(), ice: 2, crate: 1, dark: 3 },
      dropped: 1,
      points: 1500,
      combos: 2,
    });
    expect(goalCurrent({ type: 'collect', color: 1, count: 2 }, p)).toBe(2);
    expect(goalCurrent({ type: 'break', obstacle: 'ice', count: 2 }, p)).toBe(2);
    expect(goalCurrent({ type: 'break', obstacle: 'crate', count: 1 }, p)).toBe(1);
    expect(goalCurrent({ type: 'light', count: 3 }, p)).toBe(3);
    expect(goalCurrent({ type: 'drop', count: 1 }, p)).toBe(1);
    expect(goalCurrent({ type: 'clear', count: 5 }, p)).toBe(6);
    expect(goalCurrent({ type: 'score', count: 1500 }, p)).toBe(1500);
    expect(goalCurrent({ type: 'combo', count: 1 }, p)).toBe(2);
    const goals: LevelGoal[] = [
      { type: 'collect', color: 1, count: 2 },
      { type: 'break', obstacle: 'ice', count: 2 },
      { type: 'light', count: 3 },
      { type: 'drop', count: 1 },
      { type: 'clear', count: 6 },
      { type: 'score', count: 1500 },
      { type: 'combo', count: 2 },
    ];
    expect(goalsComplete(goals, p)).toBe(true);
    expect(goalsComplete([{ type: 'break', obstacle: 'stone', count: 1 }], p)).toBe(false);
    expect(goalsComplete([{ type: 'score', count: 1501 }], p)).toBe(false);
    expect(goalsComplete([{ type: 'combo', count: 3 }], p)).toBe(false);
  });
});
