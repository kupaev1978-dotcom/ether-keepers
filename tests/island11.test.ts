import { describe, expect, it } from 'vitest';
import { Board } from '../src/core/board';
import { validateIsland } from '../src/core/levels';
import {
  generateIsland11Levels,
  ISLAND_11,
  ISLAND_11_LEVEL_END,
  ISLAND_11_LEVEL_START,
  validateIsland11Package,
} from '../src/core/island11';
import island11Raw from '../src/data/island11.json';

const levels = generateIsland11Levels();

describe('остров 11 — Зеркальные отмели', () => {
  it('имеет валидную структуру и уникальную механику', () => {
    expect(validateIsland(ISLAND_11)).toEqual([]);
    expect(ISLAND_11.id).toBe(11);
    expect(ISLAND_11.campaign.mechanic.id).toBe('mirror-cell');
    expect(ISLAND_11.campaign.finalBoss).toBe('Нерешённый Прилив');
  });

  it('генерирует ровно уровни 301–400 по этапам сложности', () => {
    expect(validateIsland11Package(levels)).toEqual([]);
    expect(levels).toHaveLength(100);
    expect(levels[0].id).toBe(ISLAND_11_LEVEL_START);
    expect(levels.at(-1)?.id).toBe(ISLAND_11_LEVEL_END);
    expect(levels.slice(0, 4).every((level) => level.mirrorCells.length === 0)).toBe(true);
    expect(levels.slice(4, 9).every((level) => level.mirrorCells.length === 2)).toBe(true);
    expect(levels.at(-1)?.stage).toBe('finale');
    expect(levels.at(-1)?.mirrorCells).toHaveLength(6);
  });

  it('сохраняет проходимую финальную цель сброса артефакта', () => {
    const finalLevel = levels.at(-1)!;
    const dropGoal = finalLevel.goals.find((goal) => goal.type === 'drop');
    expect(finalLevel.moves).toBe(26);
    expect(finalLevel.layout?.artifacts).toHaveLength(2);
    expect(dropGoal).toEqual({ type: 'drop', count: 1 });
    expect(finalLevel.layout?.blockers).not.toContainEqual({ r: 2, c: 6, kind: 'vine', hp: 1 });
  });

  it('остаётся детерминированным и совпадает с опубликованным пакетом', () => {
    expect(generateIsland11Levels()).toEqual(levels);
    expect(island11Raw.levels).toEqual(levels);
    expect(island11Raw.island.id).toBe(ISLAND_11.id);
  });

  it('не содержит повторяющихся зеркальных клеток и использует фиксированные seed', () => {
    for (const level of levels) {
      const keys = level.mirrorCells.map((cell) => `${cell.r}:${cell.c}`);
      expect(new Set(keys).size).toBe(keys.length);
      expect(level.seed).toBe(11000 + level.id);
      expect(level.island).toBe(11);
    }
  });

  it('создаёт чистую стартовую доску с доступным ходом для каждого уровня', () => {
    for (const level of levels) {
      const board = Board.fromLevel(level);
      expect(board.findMatches(), `уровень ${level.id}`).toHaveLength(0);
      expect(board.hasValidMove(), `уровень ${level.id}`).toBe(true);
      for (const cell of level.mirrorCells) {
        expect(board.mirrorLimitAt(cell.r, cell.c)).toBe(cell.charge);
      }
    }
  });
});
