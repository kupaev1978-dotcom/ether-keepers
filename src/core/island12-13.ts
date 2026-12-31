import type { IslandDef } from './levels';
import type { LevelDef, LevelGoal, Pos } from './types';

export const ISLAND_12_ID = 12;
export const ISLAND_13_ID = 13;
export const ISLAND_12_LEVEL_START = 401;
export const ISLAND_12_LEVEL_END = 500;
export const ISLAND_13_LEVEL_START = 501;
export const ISLAND_13_LEVEL_END = 600;
export const ISLAND_12_13_LEVEL_COUNT = 200;

export const ISLAND_12: IslandDef = {
  id: 12,
  name: 'Маршруты света',
  bg: ['#102847', '#265f85'],
  accent: '#8be9fd',
  root: 740,
  tempo: 0.9,
  campaign: {
    opening: 'Световые проводники разошлись по небу и больше не помнят путь к маяку.',
    problem: 'Разорванные маршруты гаснут после каждого неверного сдвига.',
    mechanic: { id: 'light-routes', name: 'Маршруты света', description: 'Проводники света нужно зажигать по последовательному маршруту через тёмные клетки и потоки.' },
    conflict: 'Страж Люмис удерживает последний проводник и меняет порядок света.',
    finalBoss: 'Небесный Люмис',
    restorationReward: { name: 'Маяк последовательного света', description: 'Возвращает маршрутам единое направление и открывает воздушные луга.', icon: '☼' },
  },
};

export const ISLAND_13: IslandDef = {
  id: 13,
  name: 'Небесные луга',
  bg: ['#143b36', '#3b8b78'],
  accent: '#b8f2d8',
  root: 830,
  tempo: 0.86,
  campaign: {
    opening: 'Небесные луга дрейфуют над островами, а воздушные клетки забыли направление падения.',
    problem: 'Порывы ветра меняют направление потоков и разрывают безопасные комбинации.',
    mechanic: { id: 'air-cells', name: 'Воздушные клетки', description: 'Сдвигающиеся клетки и направленные конвейеры меняют путь падения после каждого хода.' },
    conflict: 'Владыка Веяния собирает все потоки в одну бурю и закрывает путь к облачному сердцу.',
    finalBoss: 'Владыка Веяния',
    restorationReward: { name: 'Сердце небесных лугов', description: 'Стабилизирует воздушные клетки и возвращает островам попутный ветер.', icon: '☁' },
  },
};

const pos = (r: number, c: number): Pos => ({ r, c });

function routeCells(index: number): Pos[] {
  return [pos(1 + (index % 3), 1), pos(1 + ((index + 1) % 3), 2), pos(1 + ((index + 2) % 3), 3), pos(1 + (index % 3), 4)];
}

function airCells(index: number): Pos[] {
  return [pos((index * 2 + 1) % 6, 1 + (index % 6)), pos((index * 3 + 2) % 6, 2 + ((index + 2) % 5)), pos((index + 4) % 6, 1 + ((index + 4) % 6))];
}

function goals(index: number, island: 12 | 13): LevelGoal[] {
  const out: LevelGoal[] = [{ type: 'collect', color: index % 6, count: 8 + Math.floor(index / 24) }];
  if (index % 3 === 0) out.push({ type: 'score', count: 850 + index * 14 });
  if (island === 12) out.push({ type: 'light', count: 2 + (index % 3) });
  else if (index % 4 === 0) out.push({ type: 'combo', count: 1 });
  return out;
}

function makeLevel(index: number, island: 12 | 13): LevelDef {
  const id = island === 12 ? ISLAND_12_LEVEL_START + index : ISLAND_13_LEVEL_START + index;
  const final = index === 99;
  const level: LevelDef = {
    id,
    island,
    name: island === 12 ? `Маршрут света ${index + 1}` : `Небесная трава ${index + 1}`,
    width: 8,
    height: 8,
    moves: final ? 28 : Math.max(18, 30 - Math.floor(index / 25)),
    colors: 6,
    seed: 12000 + id,
    goals: goals(index, island),
    tip: island === 12 ? 'Зажигай проводники по порядку, не разрывая маршрут.' : 'Следи за направлением воздушных клеток после каждого каскада.',
  };
  if (island === 12) {
    const route = routeCells(index);
    level.layout = {
      // Every route cell is a valid light target. Keep the dark-cell budget
      // at four so the 2–4 light goals remain reachable on every level.
      dark: route,
      belts: [{ cells: route, dir: index % 2 === 0 ? 1 : -1 }],
      fog: index % 5 === 0 ? [pos(5, (index + 1) % 6)] : undefined,
    };
    if (final) level.goals = [...level.goals.filter((goal) => goal.type !== 'light'), { type: 'light', count: 3 }];
  } else {
    const cells = airCells(index);
    level.layout = {
      shift: cells,
      belts: [{ cells: [pos(2, 1), pos(2, 2), pos(3, 2), pos(3, 1)], dir: index % 2 === 0 ? 1 : -1 }],
      holes: index % 5 === 0 ? [pos(0, (index + 2) % 7)] : undefined,
      ice: index % 4 === 0 ? [pos(6, (index + 3) % 7)] : undefined,
    };
    if (final) level.goals = [...level.goals, { type: 'score', count: 2400 }];
  }
  return level;
}

export function generateIsland12Levels(): LevelDef[] {
  return Array.from({ length: 100 }, (_, index) => makeLevel(index, 12));
}

export function generateIsland13Levels(): LevelDef[] {
  return Array.from({ length: 100 }, (_, index) => makeLevel(index, 13));
}

export function generateIsland12And13Levels(): LevelDef[] {
  return [...generateIsland12Levels(), ...generateIsland13Levels()];
}

export function validateIsland12And13Package(levels: LevelDef[]): string[] {
  const errors: string[] = [];
  if (levels.length !== ISLAND_12_13_LEVEL_COUNT) errors.push('count');
  for (let index = 0; index < 100; index++) {
    if (levels[index]?.id !== ISLAND_12_LEVEL_START + index || levels[index]?.island !== 12) errors.push(`12:${index}`);
    if (levels[100 + index]?.id !== ISLAND_13_LEVEL_START + index || levels[100 + index]?.island !== 13) errors.push(`13:${index}`);
  }
  return errors;
}
