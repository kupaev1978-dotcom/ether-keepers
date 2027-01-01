import { describe, expect, it } from 'vitest';
import {
  ISLAND_BUILDINGS,
  ISLAND_IDS,
  availableStars,
  buildingsOf,
  islandFullyRestored,
  nextBuilding,
  restoreNextBuilding,
  restoredCount,
  spentStars,
  totalRestored,
  totalStarsEarned,
} from '../src/core/islands';
import { defaultSave, migrateSave } from '../src/save/db';

describe('Island restoration for stars', () => {
  it('defines six buildings for every playable island', () => {
    expect(ISLAND_IDS).toHaveLength(22);
    for (const island of ISLAND_IDS) {
      const buildings = buildingsOf(island);
      expect(buildings).toHaveLength(6);
      expect(new Set(buildings.map((b) => b.id)).size).toBe(6);
      for (const b of buildings) {
        expect(b.cost).toBeGreaterThan(0);
        expect(b.name.length).toBeGreaterThan(0);
        expect(Object.keys(b.reward).length).toBeGreaterThan(0);
      }
    }
    expect(Object.keys(ISLAND_BUILDINGS)).toHaveLength(ISLAND_IDS.length);
  });

  it('keeps the Island 2 restoration order stable and thematic', () => {
    expect(buildingsOf(2).map((building) => building.id)).toEqual([
      'island2-building1',
      'island2-building2',
      'island2-building3',
      'island2-building4',
      'island2-building5',
      'island2-building6',
    ]);
    expect(buildingsOf(2).map((building) => building.name)).toEqual([
      'Причал лодок',
      'Водяное колесо',
      'Шлюз прилива',
      'Сторожевая башня порогов',
      'Подвесной мост',
      'Кристалл лазурного потока',
    ]);
  });

  it('spends earned stars and grants the building reward', () => {
    const save = defaultSave();
    save.progress.stars = { '1': 2, '2': 1 };
    expect(totalStarsEarned(save)).toBe(3);
    expect(availableStars(save)).toBe(3);
    const first = restoreNextBuilding(save, 1);
    expect(first).not.toBeNull();
    expect(first!.building).toBe(buildingsOf(1)[0]);
    expect(first!.restored).toBe(1);
    expect(first!.islandComplete).toBe(false);
    expect(restoredCount(save, 1)).toBe(1);
    expect(availableStars(save)).toBe(1);
    expect(spentStars(save)).toBe(2);
    expect(save.wallet.coins).toBe(40);
    // New prices start at 2 stars; the next building costs 3.
    expect(nextBuilding(save, 1)?.cost).toBe(3);
    expect(restoreNextBuilding(save, 1)).toBeNull();
  });

  it('restores a whole island in order and reports completion', () => {
    const save = defaultSave();
    for (let i = 1; i <= 15; i++) save.progress.stars[String(i)] = 3;
    expect(totalStarsEarned(save)).toBe(45);
    let last: ReturnType<typeof restoreNextBuilding> = null;
    let completions = 0;
    for (let i = 0; i < 6; i++) {
      last = restoreNextBuilding(save, 1);
      expect(last).not.toBeNull();
      if (last!.islandComplete) completions++;
    }
    expect(completions).toBe(1);
    expect(last!.restored).toBe(6);
    expect(islandFullyRestored(save, 1)).toBe(true);
    expect(totalRestored(save)).toBe(6);
    expect(restoreNextBuilding(save, 1)).toBeNull();
    expect(spentStars(save)).toBe(28);
    expect(availableStars(save)).toBe(17);
    // Rewards went to the wallet: coins from the coin buildings and boosters.
    expect(save.wallet.coins).toBe(40 + 60 + 150);
    expect(save.wallet.hammer).toBe(1);
    expect(save.wallet.shuffle).toBe(1);
    expect(save.wallet.starter).toBe(1);
    expect(save.wallet.moves).toBe(1);
  });

  it('restores the Emerald Cape view from old saves without charging again', () => {
    const save = migrateSave({ version: 9, progress: { unlocked: 4, stars: { '1': 3, '2': 3, '3': 3 }, best: {} }, islands: { restored: { '1': 3 } } });
    expect(restoredCount(save, 1)).toBe(3);
    expect(spentStars(save)).toBe(2 + 3 + 4);
    expect(availableStars(save)).toBe(9 - 9);
    expect(buildingsOf(1).slice(0, 3).map((b) => b.name)).toEqual(['Мостик', 'Фонарь у причала', 'Маяк']);
    // Reading the restored scene does not modify the save or charge stars.
    const snapshot = JSON.stringify(save);
    expect(restoredCount(save, 1)).toBe(3);
    expect(availableStars(save)).toBe(0);
    expect(JSON.stringify(save)).toBe(snapshot);
    expect(restoreNextBuilding(save, 1)).toBeNull();
    save.progress.stars['4'] = 8;
    expect(restoreNextBuilding(save, 1)?.building.name).toBe('Хижина хранителя');
    expect(restoredCount(save, 1)).toBe(4);
    expect(spentStars(save)).toBe(2 + 3 + 4 + 5);
    expect(availableStars(save)).toBe(3);
  });

  it('keeps star price growth moderate across islands', () => {
    const base = buildingsOf(1).map((b) => b.cost);
    expect(base).toEqual([2, 3, 4, 5, 6, 8]);
    expect(buildingsOf(2).map((b) => b.cost)).toEqual(base);
    expect(buildingsOf(3).map((b) => b.cost)).toEqual(base);
    expect(buildingsOf(4).map((b) => b.cost)).toEqual(base.map((cost) => cost + 1));
    expect(buildingsOf(10).map((b) => b.cost)).toEqual(base.map((cost) => cost + 3));
    expect(buildingsOf(10).reduce((sum, b) => sum + b.cost, 0)).toBe(46);
  });

  it('islands restore independently and corrupted counts are clamped', () => {
    const save = defaultSave();
    save.islands.restored = { '1': 99, '2': 2 };
    expect(restoredCount(save, 1)).toBe(6);
    expect(restoredCount(save, 2)).toBe(2);
    expect(restoredCount(save, 3)).toBe(0);
    expect(restoredCount(save, 5)).toBe(0);
    expect(islandFullyRestored(save, 1)).toBe(true);
    expect(islandFullyRestored(save, 2)).toBe(false);
  });
});
