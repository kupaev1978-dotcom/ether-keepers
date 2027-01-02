import type { LevelDef, LevelLayout, Pos } from './types';
import { ISLAND12_PASSPORT } from './island12Package';

export interface ChapterRegion {
  id: number;
  chapter: 2;
  name: string;
  subtitle: string;
  bg: [string, string];
  accent: string;
  mechanic: string;
  description: string;
  firstLevel: number;
  lastLevel: number;
  islandPackage?: typeof ISLAND12_PASSPORT;
}

export const CHAPTER_REGIONS: ChapterRegion[] = [
  {
    id: 11,
    chapter: 2,
    name: 'Сады Отражений',
    subtitle: 'Там, где путь отвечает сам себе',
    bg: ['#263064', '#101a42'],
    accent: '#b5a2ff',
    mechanic: 'порталы и зеркальные маршруты',
    description: 'Порталы связывают дальние клетки, а каждый удачный ход открывает новый маршрут через отражённый сад.',
    firstLevel: 301,
    lastLevel: 310,
  },
  {
    id: 12,
    chapter: 2,
    name: 'Грозовые мосты',
    subtitle: 'Острова между молнией и ветром',
    bg: ['#164e67', '#071c35'],
    accent: '#67d9ff',
    mechanic: 'конвейеры и перегретые клетки',
    description: 'Потоки перемещают фишки по мостам, а перегретые клетки требуют точных взрывов и спокойного темпа.',
    firstLevel: 311,
    lastLevel: 320,
    islandPackage: ISLAND12_PASSPORT,
  },
  {
    id: 13,
    chapter: 2,
    name: 'Хранилище Времени',
    subtitle: 'Место, где каждый ход оставляет след',
    bg: ['#4a285f', '#1a102f'],
    accent: '#ffcf7a',
    mechanic: 'сдвигающиеся клетки и эфирные артефакты',
    description: 'Поле меняет форму после хода, а артефакты нужно провести через нестабильный временной слой.',
    firstLevel: 321,
    lastLevel: 330,
  },
];

const pos = (r: number, c: number): Pos => ({ r, c });
const line = (row: number, start: number, end: number): Pos[] => Array.from({ length: end - start + 1 }, (_, i) => pos(row, start + i));

function regionLevel(id: number, region: ChapterRegion, name: string, goals: LevelDef['goals'], layout: LevelLayout, tip: string): LevelDef {
  return { id, island: region.id, name, width: 8, height: 8, moves: id % 10 === 0 ? 20 : 23 - ((id - region.firstLevel) % 3), colors: 6, seed: 41000 + id, goals, layout, tip };
}

function buildRegion11(): LevelDef[] {
  const region = CHAPTER_REGIONS[0]!;
  return Array.from({ length: 10 }, (_, i) => {
    const id = region.firstLevel + i;
    const portals = [{ a: pos(1, 1), b: pos(6, 6) }, { a: pos(1, 6), b: pos(6, 1) }];
    const layout: LevelLayout = { portals, dark: [pos(3, 3), pos(3, 4), pos(4, 3), pos(4, 4)] };
    const goals: LevelDef['goals'] = i === 9 ? [{ type: 'combo', count: 2 }] : [{ type: 'collect', color: i % 6, count: 14 + i }];
    return regionLevel(id, region, `Зеркальная тропа ${i + 1}`, goals, layout, 'Используй порталы, чтобы соединить дальние части сада.');
  });
}

function buildRegion12(): LevelDef[] {
  const region = CHAPTER_REGIONS[1]!;
  return Array.from({ length: 10 }, (_, i) => {
    const id = region.firstLevel + i;
    const layout: LevelLayout = {
      belts: [{ cells: [pos(3, 1), pos(3, 2), pos(3, 3), pos(3, 4), pos(3, 5), pos(3, 6)], dir: i % 2 === 0 ? 1 : -1 }],
      heat: [pos(2, 2), pos(2, 5), pos(5, 2), pos(5, 5)],
      chains: i > 3 ? [pos(1, 3), pos(6, 4)] : undefined,
    };
    const goals: LevelDef['goals'] = i === 9 ? [{ type: 'break', obstacle: 'heat', count: 4 }] : [{ type: 'break', obstacle: 'heat', count: 2 + (i % 3) }, { type: 'collect', color: (i + 2) % 6, count: 10 + i }];
    return regionLevel(id, region, `Мост грома ${i + 1}`, goals, layout, 'Наблюдай за направлением потока и гаси перегрев специальными фишками.');
  });
}

function buildRegion13(): LevelDef[] {
  const region = CHAPTER_REGIONS[2]!;
  return Array.from({ length: 10 }, (_, i) => {
    const id = region.firstLevel + i;
    const artifacts = [pos(1, 1), pos(1, 6), pos(6, 1)];
    const layout: LevelLayout = {
      artifacts,
      shift: [pos(2, 2), pos(2, 5), pos(5, 2), pos(5, 5)],
      holes: i > 4 ? [pos(3, 3), pos(3, 4)] : undefined,
    };
    const goals: LevelDef['goals'] = i === 9 ? [{ type: 'drop', count: 3 }, { type: 'score', count: 2500 }] : [{ type: 'drop', count: 2 + (i % 2) }];
    return regionLevel(id, region, `Часовой архив ${i + 1}`, goals, layout, 'Планируй падение артефактов до того, как клетки времени изменят поле.');
  });
}

export const CHAPTER_LEVELS: LevelDef[] = [...buildRegion11(), ...buildRegion12(), ...buildRegion13()];

export function chapterRegionForId(id: number): ChapterRegion | undefined {
  return CHAPTER_REGIONS.find((region) => region.id === id);
}

export function chapterRegionForLevel(levelId: number): ChapterRegion | undefined {
  return CHAPTER_REGIONS.find((region) => levelId >= region.firstLevel && levelId <= region.lastLevel);
}
