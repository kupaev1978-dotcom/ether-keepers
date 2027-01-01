import type { IslandDef } from './levels';
import { generateLongIsland, type LongIslandSpec } from './longIslands';
import type { LevelDef } from './types';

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


const SPEC_12: LongIslandSpec = {
  island: 12, def: ISLAND_12, startId: ISLAND_12_LEVEL_START, seedBase: 12000,
  names: ['Маршрут света', 'Проводник рассвета', 'Башня маршрутов', 'Призма света', 'Узел потоков', 'Обсерватория пути', 'Маяк последовательного света'],
  tip: 'Зажигай проводники по порядку, не разрывая маршрут.', baseMoves: 13,
};
const SPEC_13: LongIslandSpec = {
  island: 13, def: ISLAND_13, startId: ISLAND_13_LEVEL_START, seedBase: 13000,
  names: ['Небесная трава', 'Облачный причал', 'Ветряной сад', 'Башня потоков', 'Небесные террасы', 'Сердце небесных лугов'],
  tip: 'Следи за направлением воздушных клеток после каждого каскада.', baseMoves: 13,
};
export function generateIsland12Levels(): LevelDef[] { return generateLongIsland(SPEC_12); }
export function generateIsland13Levels(): LevelDef[] { return generateLongIsland(SPEC_13); }
export function generateIsland12And13Levels(): LevelDef[] { return [...generateIsland12Levels(), ...generateIsland13Levels()]; }
export function validateIsland12And13Package(levels: LevelDef[]): string[] {
  const errors: string[] = [];
  if (levels.length !== ISLAND_12_13_LEVEL_COUNT) errors.push('count');
  for (let index = 0; index < 100; index++) {
    if (levels[index]?.id !== ISLAND_12_LEVEL_START + index || levels[index]?.island !== 12) errors.push(`12:${index}`);
    if (levels[100 + index]?.id !== ISLAND_13_LEVEL_START + index || levels[100 + index]?.island !== 13) errors.push(`13:${index}`);
  }
  return errors;
}
