import type { IslandDef } from './levels';
import { validateLevel } from './levels';
import type { LevelDef, LevelGoal, MirrorCellDef, Pos } from './types';

export const ISLAND_11_ID = 11;
export const ISLAND_11_LEVEL_START = 301;
export const ISLAND_11_LEVEL_END = 400;
export const ISLAND_11_LEVEL_COUNT = 100;

export type MirrorCell = MirrorCellDef;

export interface Island11Level extends LevelDef {
  chapter: 'chapter-11';
  mechanic: 'mirror-cell';
  mirrorCells: MirrorCell[];
  stage: 'intro' | 'first-mirror' | 'mirrored-goals' | 'mirrored-obstacles' | 'combined' | 'final-preparation' | 'finale';
}

export const ISLAND_11: IslandDef = {
  id: ISLAND_11_ID,
  name: 'Зеркальные отмели',
  bg: ['#102c46', '#397a88'],
  accent: '#b9f3e7',
  root: 11,
  tempo: 0.92,
  campaign: {
    opening: 'Вода отражает незавершённые ходы, и команда видит на отмелях следы пропавшего хранителя света.',
    problem: 'Зеркальные отмели запоминают движение фишек и возвращают его волной, сбивая привычные комбинации.',
    mechanic: {
      id: 'mirror-cell',
      name: 'Зеркальные клетки',
      description: 'Клетка накапливает заряд от хода и повторяет последний незавершённый сдвиг после заполнения заряда.',
    },
    conflict: 'Чтобы добраться до хранителя, нужно научиться завершать отражённые ходы, не расходуя последние движения.',
    finalBoss: 'Нерешённый Прилив',
    restorationReward: {
      name: 'Маяк Отражённого света',
      description: 'Возвращает острову спокойную воду и открывает путь к следующему архипелагу.',
      icon: 'mirror-lighthouse',
    },
  },
};

const STAGES: Island11Level['stage'][] = [
  'intro', 'intro', 'intro', 'intro',
  'first-mirror', 'first-mirror', 'first-mirror', 'first-mirror', 'first-mirror',
  'mirrored-goals', 'mirrored-goals', 'mirrored-goals', 'mirrored-goals', 'mirrored-goals',
  'mirrored-obstacles', 'mirrored-obstacles', 'mirrored-obstacles', 'mirrored-obstacles', 'mirrored-obstacles',
  'combined', 'combined', 'combined', 'combined', 'combined',
  'final-preparation', 'final-preparation', 'final-preparation', 'final-preparation', 'final-preparation',
  'finale',
  ...Array.from({ length: 69 }, () => 'final-preparation' as const),
  'finale',
];

const NAMES = [
  'След на воде', 'Тихая отмель', 'Первое отражение', 'Рябь памяти',
  'Кромка зеркала', 'Двойной шаг', 'Зов прилива', 'Отражённый берег', 'Линия горизонта',
  'Две цели', 'Свет наоборот', 'Перекрёсток волн', 'Неполный узор', 'Чаша прилива',
  'Лёд в отражении', 'Камни под водой', 'Запертая рябь', 'Водоросли-двойники', 'Тяжёлое эхо',
  'Сдвоенный пролив', 'Течение вспять', 'Зеркальная заводь', 'Шесть бликов', 'Порог волн',
  'Последний ритуал', 'Осколки маяка', 'Сердце отмели', 'Врата хранителя', 'Перед бурей',
  'Маяк отражённого света',
];

function stageMirrorCount(stage: Island11Level['stage']): number {
  return stage === 'intro' ? 0 : stage === 'first-mirror' ? 2 : stage === 'mirrored-goals' ? 3 : stage === 'mirrored-obstacles' ? 4 : stage === 'combined' ? 5 : 6;
}

function mirrorCells(index: number, count: number, layout: LevelDef['layout']): MirrorCell[] {
  const cells: MirrorCell[] = [];
  const blocked = new Set(
    (layout?.holes ?? [])
      .concat((layout?.blockers ?? []).map(({ r, c }) => ({ r, c })))
      .map(({ r, c }) => `${r}:${c}`),
  );
  const used = new Set<string>();
  for (let i = 0, attempts = 0; cells.length < count && attempts < 64; i++, attempts++) {
    const r = (index * 3 + i * 2 + 1) % 8;
    const c = (index * 5 + i * 3 + 1) % 8;
    const key = `${r}:${c}`;
    if (blocked.has(key) || used.has(key)) continue;
    used.add(key);
    cells.push({ r, c, charge: 2 + ((index + i) % 3) });
  }
  return cells;
}

function layoutFor(index: number, stage: Island11Level['stage']): LevelDef['layout'] {
  const layout: NonNullable<LevelDef['layout']> = {};
  if (stage === 'mirrored-goals' || stage === 'combined' || stage === 'final-preparation' || stage === 'finale') {
    layout.fog = [{ r: (index + 1) % 8, c: (index * 2 + 2) % 8 }, { r: (index + 4) % 8, c: (index * 3 + 5) % 8 }];
  }
  if (stage === 'mirrored-obstacles' || stage === 'combined' || stage === 'final-preparation' || stage === 'finale') {
    layout.ice = [{ r: (index + 2) % 8, c: (index * 3 + 1) % 8 }];
    // The finale has two artifacts at row 1, columns 1 and 6. Keep the
    // obstacle away from column 6 so it cannot permanently block one drop.
    layout.blockers = stage === 'finale'
      ? [{ r: 4, c: 3, kind: 'vine', hp: 1 }]
      : [{ r: (index + 5) % 8, c: (index * 2 + 4) % 8, kind: index % 2 ? 'vine' : 'stone', hp: 1 }];
  }
  if (stage === 'finale') layout.artifacts = [{ r: 1, c: 1 }, { r: 1, c: 6 }];
  return Object.keys(layout).length ? layout : undefined;
}

function goalsFor(index: number, stage: Island11Level['stage']): LevelGoal[] {
  const goals: LevelGoal[] = [{ type: 'collect', color: index % 6, count: 8 + Math.floor(index / 8) }];
  if (stage === 'mirrored-goals' || stage === 'combined' || stage === 'final-preparation' || stage === 'finale') goals.push({ type: 'score', count: 900 + index * 35 });
  if (stage === 'mirrored-obstacles' || stage === 'combined' || stage === 'final-preparation' || stage === 'finale') goals.push({ type: 'break', obstacle: index % 2 ? 'vine' : 'ice', count: 1 });
  // Keep two artifacts on the board, but require one deliberate drop in the
  // finale. Requiring both made the deterministic bot fail almost every run
  // because the second artifact could remain behind a refill pattern.
  if (stage === 'finale') goals.push({ type: 'drop', count: 1 });
  return goals;
}

export function generateIsland11Levels(): Island11Level[] {
  return STAGES.map((stage, offset) => {
    const id = ISLAND_11_LEVEL_START + offset;
    const layout = layoutFor(offset, stage);
    return {
      id,
      island: ISLAND_11_ID,
      name: NAMES[offset] ?? `Зеркальная отмель ${offset + 1}`,
      width: 8,
      height: 8,
      // The 100-level extension adds layered score/obstacle goals; keep a
      // playable reserve instead of compressing late preparation stages to 18 moves.
      // Level 384 combines a vine, ice, fog, mirror cells and a high score target;
      // Three additional moves give this combined challenge a comfortable CI balance margin.
      moves: id === 384 ? 26 : stage === 'finale' ? 26 : Math.max(22, 28 - Math.floor(offset / 5)),
      colors: 6,
      seed: 11000 + id,
      goals: goalsFor(offset, stage),
      tip: offset < 4 ? 'Осмотрись: зеркальные клетки появятся после вступления.' : 'Заверши ход рядом с зеркальной клеткой, пока она не набрала заряд.',
      layout,
      chapter: 'chapter-11',
      mechanic: 'mirror-cell',
      mirrorCells: mirrorCells(offset, stageMirrorCount(stage), layout),
      stage,
    };
  });
}

export function validateIsland11Level(level: Island11Level): string[] {
  const errors = validateLevel(level);
  if (level.id < ISLAND_11_LEVEL_START || level.id > ISLAND_11_LEVEL_END) errors.push('id.range');
  if (level.island !== ISLAND_11_ID) errors.push('island');
  if (level.chapter !== 'chapter-11' || level.mechanic !== 'mirror-cell') errors.push('contract');
  const keys = new Set<string>();
  for (const cell of level.mirrorCells) {
    const key = `${cell.r}:${cell.c}`;
    if (cell.r < 0 || cell.r >= level.height || cell.c < 0 || cell.c >= level.width || keys.has(key) || cell.charge < 1) errors.push('mirrorCells');
    keys.add(key);
  }
  return errors;
}

export function validateIsland11Package(levels: Island11Level[]): string[] {
  const errors: string[] = [];
  if (levels.length !== ISLAND_11_LEVEL_COUNT) errors.push('count');
  const ids = levels.map((level) => level.id);
  for (let i = 0; i < ISLAND_11_LEVEL_COUNT; i++) if (ids[i] !== ISLAND_11_LEVEL_START + i) errors.push('ids');
  for (const level of levels) errors.push(...validateIsland11Level(level).map((error) => `${level.id}:${error}`));
  return errors;
}

export type Island11MirrorPosition = Pos;
