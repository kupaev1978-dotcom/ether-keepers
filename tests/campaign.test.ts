import { describe, expect, it } from 'vitest';
import { Board } from '../src/core/board';
import {
  CAMPAIGN,
  INTRO_LEVELS,
  LEVELS_PER_ISLAND,
  MECHANIC_INTRO,
  manualLevelDef,
  tierForLevel,
  type Tier,
} from '../src/core/campaign';
import { ISLANDS, LEVELS, levelArchetypes, levelsOfIsland, validateIsland, validateLevel } from '../src/core/levels';

type MechanicKey = keyof typeof MECHANIC_INTRO;

function usesMechanic(plan: (typeof CAMPAIGN)[number], key: MechanicKey): boolean {
  switch (key) {
    case 'ice':
      return plan.ice > 0;
    case 'crate':
      return plan.crate > 0;
    case 'fog':
      return plan.fog > 0;
    case 'chain':
      return plan.chain > 0;
    case 'vine':
      return plan.vine > 0;
    case 'stone':
      return plan.stone > 0;
    case 'artifacts':
      return plan.artifacts > 0 || plan.drop;
    case 'dark':
      return plan.dark > 0 || plan.light;
    case 'portals':
      return plan.portals > 0;
    case 'belts':
      return plan.belts > 0;
    case 'locks':
      return plan.locks.length > 0;
    case 'heat':
      return plan.heat > 0;
    case 'shift':
      return plan.shift > 0;
    case 'holes':
      return plan.holes > 0;
  }
}

function expectManualLevelPublished(plan: (typeof CAMPAIGN)[number]): void {
  const manual = manualLevelDef(plan);
  const published = LEVELS.find((level) => level.id === plan.id);
  expect(manual, `ручной уровень ${plan.id}`).not.toBeNull();
  expect(published, `опубликованный уровень ${plan.id}`).toBeDefined();
  if (!manual || !published) return;
  expect({ ...published, moves: manual.moves }).toEqual(manual);
  expect(published.moves, `ходы уровня ${plan.id}`).toBeGreaterThanOrEqual(8);
}

describe('Campaign plan', () => {
  it('keeps 300 campaign plans and exposes 1500 playable levels on twenty-two islands', () => {
    expect(CAMPAIGN).toHaveLength(300);
    expect(LEVELS).toHaveLength(1500);
    for (const island of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) expect(levelsOfIsland(island)).toHaveLength(LEVELS_PER_ISLAND);
    expect(levelsOfIsland(11)).toHaveLength(100);
    expect(levelsOfIsland(12)).toHaveLength(100);
    expect(levelsOfIsland(13)).toHaveLength(100);
    expect(levelsOfIsland(14)).toHaveLength(100);
    expect(levelsOfIsland(15)).toHaveLength(100);
    expect(levelsOfIsland(16)).toHaveLength(100);
    expect(levelsOfIsland(17)).toHaveLength(100);
    expect(levelsOfIsland(18)).toHaveLength(100);
    expect(levelsOfIsland(19)).toHaveLength(100);
    for (const island of [20, 21, 22]) expect(levelsOfIsland(island)).toHaveLength(100);
    expect(new Set(LEVELS.map((l) => l.id)).size).toBe(1500);
    expect(new Set(LEVELS.map((l) => l.island))).toEqual(new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22]));
    expect(new Set(LEVELS.map((l) => l.name)).size).toBe(1500);
    for (const level of LEVELS) expect(validateLevel(level), `уровень ${level.id}`).toEqual([]);
  });

  it('gives every island a complete, unique campaign identity', () => {
    expect(ISLANDS).toHaveLength(22);
    expect(new Set(ISLANDS.map((island) => island.campaign.mechanic.id)).size).toBe(22);
    expect(new Set(ISLANDS.map((island) => island.campaign.finalBoss)).size).toBe(22);
    for (const island of ISLANDS) {
      expect(validateIsland(island), `остров ${island.id}`).toEqual([]);
      expect(island.campaign.restorationReward.icon).toBeTruthy();
      expect(island.campaign.mechanic.description.length).toBeGreaterThan(20);
    }
  });

  it('covers ordinary, limited-move, obstacle, artifact and boss challenges', () => {
    const covered = new Set(LEVELS.flatMap((level) => levelArchetypes(level)));
    expect(covered).toEqual(new Set(['normal', 'limited-moves', 'obstacles', 'artifacts', 'boss']));
    for (const island of ISLANDS) {
      const local = new Set(levelsOfIsland(island.id).flatMap((level) => levelArchetypes(level)));
      expect(local.has('boss'), `финал острова ${island.id}`).toBe(true);
    }
  });

  it('introduces a new mechanic every 5–8 levels after the first ten', () => {
    expect(INTRO_LEVELS).toEqual([11, 16, 21, 26, 31, 36, 41, 46, 51, 56]);
    for (let i = 1; i < INTRO_LEVELS.length; i++) {
      const gap = INTRO_LEVELS[i]! - INTRO_LEVELS[i - 1]!;
      expect(gap).toBeGreaterThanOrEqual(5);
      expect(gap).toBeLessThanOrEqual(8);
    }
  });

  it('never shows a mechanic before its introduction level and introduces it there', () => {
    const keys = Object.keys(MECHANIC_INTRO) as MechanicKey[];
    for (const plan of CAMPAIGN) {
      // Ручные обучающие уровни 1–10 заданы вручную: на пятом туман объясняет первое слияние.
      if (plan.manual) continue;
      for (const key of keys) {
        if (usesMechanic(plan, key)) {
          expect(plan.id, `${key} в уровне ${plan.id}`).toBeGreaterThanOrEqual(MECHANIC_INTRO[key]);
        }
      }
      if (INTRO_LEVELS.includes(plan.id)) {
        const introducedHere = keys.filter((k) => MECHANIC_INTRO[k] === plan.id);
        expect(introducedHere.some((k) => usesMechanic(plan, k)), `уровень-знакомство ${plan.id}`).toBe(true);
      }
    }
  });

  it('preserves authored first-ten level design with calibrated move counts', () => {
    for (const plan of CAMPAIGN.filter((p) => p.id <= 10)) {
      const manual = manualLevelDef(plan);
      expect(manual, `ручной уровень ${plan.id}`).not.toBeNull();
      expect(manual!.moves).toBe(plan.manual!.moves);
      expect(manual!.goals).toEqual(plan.manual!.goals);
      expect(plan.tip).toBeTruthy();
      expect(plan.colors === 5 || plan.colors === 6).toBe(true);
      expect(plan.collect.length).toBeGreaterThan(0);
      expectManualLevelPublished(plan);
      const board = Board.fromLevel(manual!);
      expect(board.findMatches(), `стартовые совпадения ${plan.id}`).toHaveLength(0);
      expect(board.hasValidMove(), `нет ходов ${plan.id}`).toBe(true);
    }
    const level5 = CAMPAIGN.find((p) => p.id === 5)!;
    expect(level5.manual?.layout?.fog).toHaveLength(3);
    expect(level5.manual?.goals.some((g) => g.type === 'break' && g.obstacle === 'fog')).toBe(true);
    for (const plan of CAMPAIGN.filter((p) => p.id <= 10 && p.id !== 5)) {
      expect(plan.manual?.layout, `раскладка ${plan.id}`).toBeUndefined();
    }
  });

  it('follows waves: intro, growth, peak, rest', () => {
    const tiers = CAMPAIGN.map((p) => tierForLevel(p.id));
    const count = (t: Tier): number => tiers.filter((x) => x === t).length;
    expect(count('intro')).toBeGreaterThan(0);
    expect(count('growth')).toBeGreaterThan(0);
    expect(count('peak')).toBeGreaterThanOrEqual(6);
    expect(count('rest')).toBeGreaterThanOrEqual(6);
    for (const plan of CAMPAIGN) {
      if (tierForLevel(plan.id) === 'peak' && plan.id < 300) {
        const next = tierForLevel(plan.id + 1);
        expect(['rest', 'intro'], `после пика ${plan.id}`).toContain(next);
      }
    }
    // Нет длинных серий пиков — после напряжения всегда передышка.
    let streak = 0;
    for (const t of tiers) {
      streak = t === 'peak' ? streak + 1 : 0;
      expect(streak).toBeLessThanOrEqual(2);
    }
  });

  it('every island starts with a breather after the previous island finale', () => {
    for (const id of [61, 91, 121, 151, 181, 211, 241, 271]) expect(tierForLevel(id)).toBe('rest');
    for (const id of [30, 60, 90, 120, 150, 180, 210, 240, 270, 300]) expect(tierForLevel(id)).toBe('peak');
    expect(tierForLevel(1)).toBe('intro');
  });

  it('generated levels contain the mechanics their plans ask for', () => {
    for (const plan of CAMPAIGN) {
      const level = LEVELS.find((l) => l.id === plan.id)!;
      const board = Board.fromLevel(level);
      expect(board.findMatches(), `матчи на старте ${plan.id}`).toHaveLength(0);
      expect(board.hasValidMove(), `нет ходов ${plan.id}`).toBe(true);
      const layout = level.layout;
      if (plan.ice > 0) expect((layout?.ice ?? []).length, `лёд ${plan.id}`).toBeGreaterThan(0);
      if (plan.fog > 0) expect((layout?.fog ?? []).length, `туман ${plan.id}`).toBeGreaterThan(0);
      if (plan.dark > 0) expect((layout?.dark ?? []).length, `тьма ${plan.id}`).toBeGreaterThan(0);
      if (plan.chain > 0) expect((layout?.chains ?? []).length, `цепи ${plan.id}`).toBeGreaterThan(0);
      if (plan.keys > 0) expect((layout?.keys ?? []).length, `ключи ${plan.id}`).toBeGreaterThan(0);
      if (plan.artifacts > 0) expect((layout?.artifacts ?? []).length, `артефакты ${plan.id}`).toBeGreaterThan(0);
      if (plan.portals > 0) expect((layout?.portals ?? []).length, `порталы ${plan.id}`).toBeGreaterThan(0);
      if (plan.belts > 0) expect((layout?.belts ?? []).length, `конвейеры ${plan.id}`).toBeGreaterThan(0);
      if (plan.crate > 0) expect((layout?.blockers ?? []).filter((b) => b.kind === 'crate').length, `ящики ${plan.id}`).toBeGreaterThan(0);
      if (plan.stone > 0) expect((layout?.blockers ?? []).filter((b) => b.kind === 'stone').length, `камни ${plan.id}`).toBeGreaterThan(0);
      if (plan.vine > 0) expect((layout?.blockers ?? []).filter((b) => b.kind === 'vine').length, `лианы ${plan.id}`).toBeGreaterThan(0);
      if (plan.root > 0) expect((layout?.blockers ?? []).filter((b) => b.kind === 'root').length, `корни ${plan.id}`).toBeGreaterThan(0);
      if (plan.locks.length > 0) expect((layout?.blockers ?? []).filter((b) => b.kind === 'lock').length, `замки ${plan.id}`).toBeGreaterThan(0);
      if (plan.heat > 0) expect((layout?.heat ?? []).length, `перегрев ${plan.id}`).toBeGreaterThan(0);
      if (plan.shift > 0) expect((layout?.shift ?? []).length, `изменяющиеся клетки ${plan.id}`).toBeGreaterThan(0);
      if (plan.holes > 0) expect((layout?.holes ?? []).length, `маска ${plan.id}`).toBeGreaterThan(0);
    }
  });

  it('every level goal can actually be reached with the layout', () => {
    for (const level of LEVELS) {
      const layout = level.layout;
      const board = Board.fromLevel(level);
      for (const g of level.goals) {
        if (g.type === 'break') {
          if (g.obstacle === 'ice') {
            const layers = (layout?.ice ?? []).reduce((sum, c) => sum + (c.hp ?? 1), 0);
            expect(g.count, `лёд ${level.id}`).toBeLessThanOrEqual(layers);
          } else if (g.obstacle === 'chain') {
            const layers = (layout?.chains ?? []).reduce((sum, c) => sum + (c.hp ?? 1), 0);
            expect(g.count, `цепи ${level.id}`).toBeLessThanOrEqual(layers);
          } else if (g.obstacle === 'heat') {
            const layers = (layout?.heat ?? []).reduce((sum, c) => sum + (c.hp ?? 1), 0);
            expect(g.count, `перегрев ${level.id}`).toBeLessThanOrEqual(layers);
          } else if (g.obstacle === 'fog') {
            expect(g.count, `туман ${level.id}`).toBeLessThanOrEqual((layout?.fog ?? []).length);
          } else if (g.obstacle === 'dark') {
            expect(g.count, `тьма ${level.id}`).toBeLessThanOrEqual((layout?.dark ?? []).length);
          } else {
            const blockers = (layout?.blockers ?? []).filter((b) => b.kind === g.obstacle).length;
            expect(g.count, `${g.obstacle} ${level.id}`).toBeLessThanOrEqual(blockers);
          }
        } else if (g.type === 'drop') {
          expect(g.count, `артефакты ${level.id}`).toBeLessThanOrEqual((layout?.artifacts ?? []).length);
        } else if (g.type === 'light') {
          expect(g.count, `свет ${level.id}`).toBeLessThanOrEqual((layout?.dark ?? []).length);
        } else if (g.type === 'collect') {
          expect(g.color).toBeLessThan(level.colors);
        } else if (g.type === 'clear') {
          // Игра засчитывает каждый уровень прочности блокера (board.ts:
          // breaks[kind]++ при снятии каждого hp), поэтому считаем hp, а не клетки.
          const objects =
            (layout?.blockers ?? []).reduce((sum, b) => sum + (b.hp ?? 1), 0) +
            (layout?.ice ?? []).reduce((sum, c) => sum + (c.hp ?? 1), 0) +
            (layout?.heat ?? []).reduce((sum, c) => sum + (c.hp ?? 1), 0) +
            (layout?.chains ?? []).reduce((sum, c) => sum + (c.hp ?? 1), 0) +
            (layout?.fog ?? []).length +
            (layout?.dark ?? []).length;
          expect(g.count, `объекты ${level.id}`).toBeGreaterThan(0);
          expect(g.count, `объекты ${level.id}`).toBeLessThanOrEqual(objects);
          expect(g.count, `объекты ${level.id}`).toBeLessThanOrEqual(Math.max(1, Math.ceil(objects * 0.6)));
        } else if (g.type === 'rescue') {
          expect(g.count, `спасение ${level.id}`).toBe(1);
          expect(level.reflection, `Отражение ${level.id}`).toBeDefined();
        } else if (g.type === 'score' || g.type === 'combo') {
          expect(g.count, `${g.type} ${level.id}`).toBeGreaterThan(0);
        }
      }
      expect(board.grid.length).toBeGreaterThan(0);
    }
  });

  it('hand-authors reflection levels 11–20 with runes, light path and a rescue goal', () => {
    for (const plan of CAMPAIGN.filter((p) => p.id >= 11 && p.id <= 20)) {
      const manual = manualLevelDef(plan);
      expect(manual, `ручной уровень ${plan.id}`).not.toBeNull();
      expectManualLevelPublished(plan);
      const refl = manual!.reflection;
      expect(refl, `Отражение ${plan.id}`).toBeDefined();
      expect(refl!.moves).toBeGreaterThanOrEqual(1);
      expect(refl!.every).toBeGreaterThanOrEqual(1);
      expect(refl!.runes.length).toBeGreaterThan(0);
      expect(refl!.path.length).toBeGreaterThan(0);
      expect(refl!.creatureName.trim().length).toBeGreaterThan(0);
      expect(refl!.runes.some((p) => p.r === refl!.creature.r && p.c === refl!.creature.c)).toBe(false);
      expect(manual!.goals.some((g) => g.type === 'rescue' && g.count === 1)).toBe(true);
      expect(manual!.goals.length).toBeGreaterThanOrEqual(2);
      const board = Board.fromLevel(manual!);
      expect(board.findMatches(), `стартовые совпадения ${plan.id}`).toHaveLength(0);
      expect(board.hasValidMove(), `нет ходов ${plan.id}`).toBe(true);
    }
    for (const plan of CAMPAIGN.filter((p) => p.id < 11 || p.id > 20)) {
      expect(LEVELS.find((l) => l.id === plan.id)!.reflection, `без Отражения ${plan.id}`).toBeUndefined();
    }
    // Знакомство с механиками острова сохранено: лёд на 11, ящики на 16.
    expect((LEVELS.find((l) => l.id === 11)!.layout?.ice ?? []).length).toBeGreaterThan(0);
    expect(
      (LEVELS.find((l) => l.id === 16)!.layout?.blockers ?? []).filter((b) => b.kind === 'crate').length,
    ).toBeGreaterThan(0);
  });

  it('hand-authors chapter finale levels 21–30 with lianas, roots and fog', () => {
    for (const plan of CAMPAIGN.filter((p) => p.id >= 21 && p.id <= 30)) {
      const manual = manualLevelDef(plan);
      expect(manual, `ручной уровень ${plan.id}`).not.toBeNull();
      expectManualLevelPublished(plan);
      if (plan.tip) expect(manual!.tip, `подсказка ${plan.id}`).toBe(plan.tip);
      const board = Board.fromLevel(manual!);
      expect(board.findMatches(), `стартовые совпадения ${plan.id}`).toHaveLength(0);
      expect(board.hasValidMove(), `нет ходов ${plan.id}`).toBe(true);
    }
    const level = (id: number) => LEVELS.find((l) => l.id === id)!;
    expect((level(25).layout?.blockers ?? []).some((b) => b.kind === 'vine')).toBe(true);
    expect((level(29).layout?.blockers ?? []).some((b) => b.kind === 'root')).toBe(true);
    expect((level(30).layout?.blockers ?? []).filter((b) => b.kind === 'root')).toHaveLength(8);
    for (const plan of CAMPAIGN.filter((p) => p.id > 30)) {
      expect(LEVELS.find((l) => l.id === plan.id)!.reflection, `без Отражения ${plan.id}`).toBeUndefined();
    }
  });

  it('introduces the new island mechanics and goals in the late campaign', () => {
    const allGoals = LEVELS.flatMap((l) => l.goals.map((g) => g.type));
    expect(allGoals).toContain('score');
    expect(allGoals).toContain('combo');
    expect(allGoals).toContain('clear');
    expect(LEVELS.find((l) => l.id === 61)?.layout?.heat?.length ?? 0).toBeGreaterThan(0);
    expect(LEVELS.find((l) => l.id === 91)?.layout?.shift?.length ?? 0).toBeGreaterThan(0);
    expect(LEVELS.find((l) => l.id === 121)?.layout?.holes?.length ?? 0).toBeGreaterThan(0);
  });
});
