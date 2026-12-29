import { describe, expect, it } from 'vitest';
import { Board } from '../src/core/board';
import {
  ELEMENT_NAMES,
  FUSION_DEFS,
  FUSION_IDS,
  FUSION_NEED,
  addFusionCharges,
  elementName,
  emptyFusionCharges,
  fusionById,
  fusionReady,
  type FusionId,
} from '../src/core/fusion';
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

describe('Fusion definitions (abilities.json)', () => {
  it('defines the first three element pairs with two charges each', () => {
    expect(FUSION_DEFS).toHaveLength(3);
    expect(FUSION_IDS).toEqual(['steam-burst', 'plasma-storm', 'crystal-thunder']);
    expect(FUSION_NEED).toBeGreaterThanOrEqual(3);
    expect(FUSION_NEED).toBeLessThanOrEqual(30);
    expect(FUSION_DEFS.map((d) => d.colors)).toEqual([
      [0, 1],
      [0, 3],
      [4, 3],
    ]);
    for (const def of FUSION_DEFS) {
      expect(def.name.length).toBeGreaterThan(0);
      expect(def.desc.length).toBeGreaterThan(0);
      expect(def.hint.length).toBeGreaterThan(0);
      expect(def.icon.length).toBeGreaterThan(0);
      expect(def.tint).toMatch(/^#[0-9a-f]{6}$/i);
      expect(fusionById(def.id)).toBe(def);
      expect(elementName(def.colors[0]).length).toBeGreaterThan(0);
      expect(elementName(def.colors[1]).length).toBeGreaterThan(0);
    }
    expect(ELEMENT_NAMES).toHaveLength(6);
    expect(fusionById('nope')).toBeUndefined();
  });
});

describe('Fusion charges', () => {
  it('starts empty and fills only from the matching elements', () => {
    const c = emptyFusionCharges();
    for (const def of FUSION_DEFS) expect(fusionReady(c, def.id)).toBe(false);
    expect(addFusionCharges(c, [3, 2, 0, 4, 5, 1])).toEqual([]);
    expect(c['steam-burst']).toEqual([3, 2]);
    expect(c['plasma-storm']).toEqual([3, 4]);
    expect(c['crystal-thunder']).toEqual([5, 4]);
    // Лист (2) и Аметист (5) заряды слияний не наполняют.
    addFusionCharges(c, [0, 0, 7, 0, 0, 7]);
    expect(c['steam-burst']).toEqual([3, 2]);
    expect(c['plasma-storm']).toEqual([3, 4]);
    expect(c['crystal-thunder']).toEqual([5, 4]);
  });

  it('becomes ready only when both charges are full, capped and reported once', () => {
    const c = emptyFusionCharges();
    expect(addFusionCharges(c, [FUSION_NEED + 5, 0, 0, 0, 0, 0])).toEqual([]);
    expect(c['steam-burst']).toEqual([FUSION_NEED, 0]);
    expect(c['plasma-storm']).toEqual([FUSION_NEED, 0]);
    expect(addFusionCharges(c, [0, 0, 0, FUSION_NEED, 0, 0])).toEqual(['plasma-storm']);
    expect(c['plasma-storm']).toEqual([FUSION_NEED, FUSION_NEED]);
    expect(c['steam-burst']).toEqual([FUSION_NEED, 0]);
    expect(addFusionCharges(c, [0, 0, 0, FUSION_NEED, 0, 0])).toEqual([]);
    expect(addFusionCharges(c, [0, 1, 0, 0, 0, 0])).toEqual([]);
    expect(addFusionCharges(c, [0, FUSION_NEED, 0, 0, 0, 0])).toEqual(['steam-burst']);
    expect(addFusionCharges(c, [0, 0, 0, 0, FUSION_NEED, 0])).toEqual(['crystal-thunder']);
    expect(c['crystal-thunder']).toEqual([FUSION_NEED, FUSION_NEED]);
    expect(addFusionCharges(c, [99, 99, 99, 99, 99, 99])).toEqual([]);
    expect(c['steam-burst']).toEqual([FUSION_NEED, FUSION_NEED]);
    expect(c['plasma-storm']).toEqual([FUSION_NEED, FUSION_NEED]);
    expect(c['crystal-thunder']).toEqual([FUSION_NEED, FUSION_NEED]);
    for (const def of FUSION_DEFS) expect(fusionReady(c, def.id)).toBe(true);
  });
});

describe('Fusion spells on the board', () => {
  it('steam burst removes all fog and clears the tiles under it', () => {
    const b = make();
    b.applyLayout({ fog: [{ r: 0, c: 0 }, { r: 2, c: 3 }, { r: 5, c: 5 }] });
    const targets = b.fusionTargets('steam-burst');
    expect(targets).toEqual([
      { r: 0, c: 0 },
      { r: 2, c: 3 },
      { r: 5, c: 5 },
    ]);
    // Предпросмотр не трогает поле.
    expect(b.fog.filter((n) => n > 0)).toHaveLength(3);
    expect(b.get(0, 0)?.color).toBe(0);
    expect(b.get(2, 3)?.color).toBe(2);
    expect(b.get(5, 5)?.color).toBe(1);

    const res = b.applyFusion('steam-burst');
    expect(res).not.toBeNull();
    expect(b.fog.every((n) => n === 0)).toBe(true);
    expect(res!.breaks.fog).toBe(3);
    const first = res!.steps.find((s): s is ClearStep => s.kind === 'clear');
    expect(first).toBeDefined();
    expect(first!.combo).toBe('Паровой взрыв');
    expect(first!.cells).toEqual(expect.arrayContaining([{ r: 0, c: 0 }, { r: 2, c: 3 }, { r: 5, c: 5 }]));
    expect(res!.collected[0]).toBeGreaterThanOrEqual(1);
    expect(res!.collected[1]).toBeGreaterThanOrEqual(1);
    expect(res!.collected[2]).toBeGreaterThanOrEqual(1);
    expect(res!.cascades).toBeGreaterThanOrEqual(1);
    expect(res!.combos).toBe(0);

    // Без тумана заклинание не тратится впустую.
    expect(b.fusionTargets('steam-burst')).toEqual([]);
    expect(b.applyFusion('steam-burst')).toBeNull();
  });

  it('plasma storm burns the best row and column, blockers included', () => {
    const setup = (): Board => {
      const b = make();
      b.applyLayout({ blockers: [{ r: 4, c: 1, kind: 'crate', hp: 1 }], ice: [{ r: 1, c: 2, hp: 1 }] });
      return b;
    };
    const a = setup();
    const targets = a.fusionTargets('plasma-storm');
    const rowCounts = new Array<number>(6).fill(0);
    const colCounts = new Array<number>(6).fill(0);
    for (const p of targets) {
      rowCounts[p.r] = (rowCounts[p.r] ?? 0) + 1;
      colCounts[p.c] = (colCounts[p.c] ?? 0) + 1;
    }
    expect(rowCounts.filter((n) => n === 6)).toHaveLength(1);
    expect(colCounts.filter((n) => n === 6)).toHaveLength(1);
    expect(targets.some((p) => p.r === 4 && p.c === 1)).toBe(true);
    expect(targets).toHaveLength(11);
    const before = a.grid.map((t) => t?.id ?? 0);
    expect(a.fusionTargets('plasma-storm')).toEqual(targets);
    expect(a.grid.map((t) => t?.id ?? 0)).toEqual(before);

    const res = a.applyFusion('plasma-storm');
    expect(res).not.toBeNull();
    const first = res!.steps.find((s): s is ClearStep => s.kind === 'clear');
    expect(first).toBeDefined();
    expect(first!.combo).toBe('Плазменная буря');
    expect(first!.cells).toHaveLength(10);
    expect(res!.breaks.crate).toBe(1);
    expect(res!.breaks.ice).toBe(1);
    expect(a.blockers[a.idx(4, 1)]).toBeNull();

    // Детерминизм: одинаковые поля дают одинаковый результат.
    const b = setup();
    const resB = b.applyFusion('plasma-storm');
    expect(resB).not.toBeNull();
    expect(resB!.collected).toEqual(res!.collected);
    expect(resB!.breaks).toEqual(res!.breaks);
    expect(resB!.points).toBe(res!.points);
    expect(b.grid.map((t) => (t ? `${t.color}:${t.special}` : '-'))).toEqual(
      a.grid.map((t) => (t ? `${t.color}:${t.special}` : '-')),
    );
  });

  it('crystal thunder hits every protection layer and blocker once', () => {
    const b = make();
    b.applyLayout({
      blockers: [
        { r: 0, c: 0, kind: 'lock', hp: 3 },
        { r: 0, c: 4, kind: 'crate', hp: 1 },
        { r: 4, c: 0, kind: 'stone', hp: 2 },
        { r: 5, c: 5, kind: 'vine', hp: 1 },
      ],
      ice: [{ r: 1, c: 1, hp: 2 }],
      chains: [{ r: 2, c: 2, hp: 2 }],
      heat: [{ r: 3, c: 3, hp: 1 }],
    });
    expect(b.fusionTargets('crystal-thunder')).toEqual([
      { r: 0, c: 0 },
      { r: 0, c: 4 },
      { r: 1, c: 1 },
      { r: 2, c: 2 },
      { r: 3, c: 3 },
      { r: 4, c: 0 },
      { r: 5, c: 5 },
    ]);
    const res = b.applyFusion('crystal-thunder');
    expect(res).not.toBeNull();
    const first = res!.steps.find((s): s is ClearStep => s.kind === 'clear');
    expect(first).toBeDefined();
    expect(first!.combo).toBe('Хрустальный гром');
    for (const kind of ['ice', 'chain', 'heat', 'crate', 'stone', 'vine', 'lock'] as const) {
      expect(first!.hits.some((h) => h.kind === kind), kind).toBe(true);
    }
    // Замок и камень теряют по слою, но с первого удара ещё не разрушаются.
    expect(res!.breaks.lock).toBe(0);
    expect(res!.breaks.stone).toBe(0);
    expect(res!.breaks.crate).toBe(1);
    expect(res!.breaks.vine).toBe(1);
    expect(res!.breaks.heat).toBeGreaterThanOrEqual(1);
    expect(res!.breaks.ice).toBeGreaterThanOrEqual(1);
    expect(b.blockers[b.idx(0, 0)]?.hp).toBe(2);
    expect(b.blockers[b.idx(0, 4)]).toBeNull();
    expect(b.blockers[b.idx(4, 0)]?.hp).toBe(1);
    expect(b.blockers[b.idx(5, 5)]).toBeNull();
    expect(b.heat[b.idx(3, 3)]).toBe(0);
    expect(b.ice[b.idx(1, 1)]).toBeLessThanOrEqual(1);
    // Разрушенные препятствия больше не в целях предпросмотра.
    const left = b.fusionTargets('crystal-thunder');
    expect(left.some((p) => p.r === 0 && p.c === 4)).toBe(false);
    expect(left.some((p) => p.r === 5 && p.c === 5)).toBe(false);
    // На чистом поле защиты нет.
    expect(make().fusionTargets('crystal-thunder')).toEqual([]);
    expect(make().applyFusion('crystal-thunder')).toBeNull();
  });

  it('is deterministic for the same board state in every fusion', () => {
    const run = (id: FusionId): string => {
      const b = make();
      b.applyLayout({
        fog: [{ r: 0, c: 0 }],
        blockers: [{ r: 4, c: 1, kind: 'crate', hp: 1 }],
        ice: [{ r: 1, c: 2, hp: 2 }],
        heat: [{ r: 3, c: 3, hp: 1 }],
      });
      const targets = b.fusionTargets(id);
      const res = b.applyFusion(id);
      return JSON.stringify({
        targets,
        points: res?.points,
        collected: res?.collected,
        breaks: res?.breaks,
        grid: b.grid.map((t) => (t ? `${t.color}:${t.special}` : '-')),
      });
    };
    for (const id of FUSION_IDS) expect(run(id)).toBe(run(id));
  });
});
