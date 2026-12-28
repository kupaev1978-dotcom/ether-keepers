import type { ObstacleKind } from './types';

export type Tier = 'intro' | 'growth' | 'peak' | 'rest';

export const LEVELS_PER_ISLAND = 30;

export interface CollectPlan {
  color: number;
  count: number;
}

/** План уровня для генератора: механики, цели и стартовые числа до калибровки. */
export interface LevelPlan {
  id: number;
  island: number;
  name: string;
  tier: Tier;
  colors: number;
  width: number;
  height: number;
  seed: number;
  baseMoves: number;
  collect: CollectPlan[];
  breaks: ObstacleKind[];
  drop: boolean;
  light: boolean;
  ice: number;
  iceHp2: number;
  fog: number;
  chain: number;
  chainHp2: number;
  crate: number;
  crateHp2: number;
  vine: number;
  vineHp2: number;
  stone: number;
  stoneHp2: number;
  dark: number;
  artifacts: number;
  portals: number;
  belts: number;
  locks: number[];
  keys: number;
  tip?: string;
}

/**
 * График знакомства с механиками: новое появляется каждые 5 уровней после
 * первых десяти обучающих. Тест кампании следит, чтобы механика не появилась
 * раньше своего уровня.
 */
export const MECHANIC_INTRO = {
  ice: 11,
  crate: 16,
  fog: 21,
  chain: 26,
  vine: 31,
  stone: 36,
  artifacts: 41,
  dark: 46,
  portals: 51,
  belts: 51,
  locks: 56,
} as const;

export const INTRO_LEVELS: number[] = [11, 16, 21, 26, 31, 36, 41, 46, 51, 56];

const TIER_BASE_MOVES: Record<Tier, number> = { intro: 24, growth: 22, peak: 19, rest: 25 };

/**
 * Кривая сложности волнами: обучение → рост → рост → пик → передышка.
 * Первые 13 уровней — обучение; уровни-знакомства с механикой и финалы
 * островов (30 и 60) переопределяют волну.
 */
export function tierForLevel(id: number): Tier {
  if (id <= 13) return 'intro';
  if (INTRO_LEVELS.includes(id)) return 'intro';
  if (id === 30 || id === 60) return 'peak';
  const pos = (((id - 14) % 4) + 4) % 4;
  return pos === 0 || pos === 1 ? 'growth' : pos === 2 ? 'peak' : 'rest';
}

function plan(id: number, name: string, o: Partial<LevelPlan>): LevelPlan {
  const tier = tierForLevel(id);
  return {
    id,
    island: id <= LEVELS_PER_ISLAND ? 1 : 2,
    name,
    tier,
    colors: o.colors ?? 6,
    width: 8,
    height: 8,
    seed: id <= 10 ? 1000 + id : 2000 + id,
    baseMoves: o.baseMoves ?? TIER_BASE_MOVES[tier],
    collect: o.collect ?? [],
    breaks: o.breaks ?? [],
    drop: o.drop ?? false,
    light: o.light ?? false,
    ice: o.ice ?? 0,
    iceHp2: o.iceHp2 ?? 0,
    fog: o.fog ?? 0,
    chain: o.chain ?? 0,
    chainHp2: o.chainHp2 ?? 0,
    crate: o.crate ?? 0,
    crateHp2: o.crateHp2 ?? 0,
    vine: o.vine ?? 0,
    vineHp2: o.vineHp2 ?? 0,
    stone: o.stone ?? 0,
    stoneHp2: o.stoneHp2 ?? 0,
    dark: o.dark ?? 0,
    artifacts: o.artifacts ?? 0,
    portals: o.portals ?? 0,
    belts: o.belts ?? 0,
    locks: o.locks ?? [],
    keys: o.keys ?? 0,
    ...(o.tip ? { tip: o.tip } : {}),
  };
}

export const CAMPAIGN: LevelPlan[] = [
  // ───────────── Остров 1 · Изумрудный мыс ─────────────
  plan(1, 'Первый луч', { colors: 5, collect: [{ color: 0, count: 8 }], tip: 'Собери 3 одинаковые фишки в ряд' }),
  plan(2, 'Роса на листьях', {
    colors: 5,
    collect: [
      { color: 2, count: 10 },
      { color: 1, count: 8 },
    ],
    tip: 'Свайпни фишку или тапни две соседние',
  }),
  plan(3, 'Солнечная поляна', {
    collect: [
      { color: 3, count: 10 },
      { color: 0, count: 10 },
    ],
    tip: '4 в ряд рождают ракету',
  }),
  plan(4, 'Лунная тропа', {
    collect: [
      { color: 4, count: 12 },
      { color: 2, count: 8 },
    ],
    tip: 'Квадрат 2×2 призывает дракончика',
  }),
  plan(5, 'Аметистовая жила', {
    collect: [
      { color: 5, count: 12 },
      { color: 1, count: 10 },
    ],
    tip: 'Форма буквы Г или Т — это бомба',
  }),
  plan(6, 'Эфирный вихрь', {
    collect: [
      { color: 0, count: 12 },
      { color: 3, count: 10 },
      { color: 4, count: 8 },
    ],
    tip: '5 в ряд — сфера, убирающая целый цвет',
  }),
  plan(7, 'Искры в ночи', {
    collect: [
      { color: 0, count: 12 },
      { color: 5, count: 12 },
    ],
    tip: 'Поменяй два бонуса местами — вспыхнет комбо',
  }),
  plan(8, 'Танец стихий', {
    collect: [
      { color: 1, count: 8 },
      { color: 2, count: 8 },
      { color: 3, count: 8 },
      { color: 4, count: 8 },
    ],
    tip: 'Дракончик летит к цели и бьёт по площади',
  }),
  plan(9, 'Сердце острова', {
    collect: [
      { color: 0, count: 12 },
      { color: 2, count: 10 },
      { color: 5, count: 12 },
    ],
    tip: 'Ракета плюс бомба выжигают крест из линий',
  }),
  plan(10, 'Пробуждение Искры', {
    collect: [
      { color: 5, count: 12 },
      { color: 3, count: 10 },
      { color: 0, count: 8 },
    ],
    tip: 'Искра верит в тебя!',
  }),
  plan(11, 'Ледяной ручей', { ice: 5, breaks: ['ice'], tip: 'Лёд держит фишку: собери с ней ряд, чтобы разбить лёд' }),
  plan(12, 'Студёные ступени', { ice: 6, iceHp2: 1, breaks: ['ice'], collect: [{ color: 0, count: 12 }] }),
  plan(13, 'Морозная роса', {
    ice: 5,
    collect: [
      { color: 1, count: 12 },
      { color: 2, count: 10 },
    ],
  }),
  plan(14, 'Хрустальный мост', { ice: 8, iceHp2: 2, breaks: ['ice'], collect: [{ color: 5, count: 10 }] }),
  plan(15, 'Тихий омут', {
    collect: [
      { color: 2, count: 14 },
      { color: 1, count: 12 },
    ],
  }),
  plan(16, 'Ящики на тропе', { crate: 4, breaks: ['crate'], tip: 'Ящик разбивается от совпадения в соседней клетке' }),
  plan(17, 'Склад хранителей', { crate: 5, crateHp2: 1, breaks: ['crate'], collect: [{ color: 3, count: 12 }] }),
  plan(18, 'Разбитый причал', {
    crate: 4,
    collect: [
      { color: 0, count: 10 },
      { color: 2, count: 10 },
    ],
  }),
  plan(19, 'Тропа громов', { crate: 3, ice: 4, breaks: ['crate'], collect: [{ color: 3, count: 12 }, { color: 4, count: 10 }] }),
  plan(20, 'Передышка у костра', {
    collect: [
      { color: 0, count: 14 },
      { color: 3, count: 12 },
      { color: 5, count: 10 },
    ],
  }),
  plan(21, 'Молочный туман', { fog: 6, breaks: ['fog'], tip: 'Туман скрывает фишку — совпадение в клетке рассеет его' }),
  plan(22, 'Туманный лабиринт', { fog: 10, ice: 4, breaks: ['fog'], collect: [{ color: 1, count: 12 }] }),
  plan(23, 'Сквозь дымку', {
    fog: 6,
    collect: [
      { color: 2, count: 12 },
      { color: 4, count: 12 },
    ],
  }),
  plan(24, 'Затерянные огни', { fog: 8, crate: 2, breaks: ['fog'], collect: [{ color: 0, count: 10 }] }),
  plan(25, 'Ветреный утёс', {
    collect: [
      { color: 4, count: 14 },
      { color: 5, count: 12 },
      { color: 2, count: 10 },
    ],
  }),
  plan(26, 'Цепи старого маяка', { chain: 4, breaks: ['chain'], tip: 'Цепи рвутся от совпадения рядом, фишка остаётся' }),
  plan(27, 'Скованный источник', { chain: 5, chainHp2: 1, ice: 4, breaks: ['chain'], collect: [{ color: 1, count: 10 }] }),
  plan(28, 'Звенья и искры', {
    chain: 4,
    collect: [
      { color: 5, count: 12 },
      { color: 3, count: 12 },
    ],
  }),
  plan(29, 'Кованые врата', {
    chain: 6,
    crate: 3,
    breaks: ['chain'],
    collect: [
      { color: 0, count: 10 },
      { color: 2, count: 10 },
    ],
  }),
  plan(30, 'Сердце мыса', {
    ice: 5,
    fog: 4,
    chain: 4,
    crate: 3,
    breaks: ['ice', 'chain'],
    collect: [
      { color: 5, count: 12 },
      { color: 3, count: 10 },
    ],
  }),

  // ───────────── Остров 2 · Лазурные пороги ─────────────
  plan(31, 'Шторы водопада', { vine: 4, breaks: ['vine'], tip: 'Лианы снимаются только совпадением рядом — взрыв их не берёт' }),
  plan(32, 'Заросли у реки', {
    vine: 6,
    breaks: ['vine'],
    collect: [
      { color: 2, count: 12 },
      { color: 1, count: 10 },
    ],
  }),
  plan(33, 'Зелёный плен', { vine: 6, ice: 4, breaks: ['vine'] }),
  plan(34, 'Тропа сквозь лианы', { vine: 8, crate: 3, breaks: ['vine'], collect: [{ color: 2, count: 10 }] }),
  plan(35, 'Гладь порогов', {
    collect: [
      { color: 1, count: 14 },
      { color: 4, count: 12 },
      { color: 5, count: 10 },
    ],
  }),
  plan(36, 'Каменный гребень', { stone: 3, breaks: ['stone'], tip: 'Камень бьётся только взрывом: ракетой, бомбой или дракончиком' }),
  plan(37, 'Утёс молчания', { stone: 3, crate: 4, breaks: ['stone'], collect: [{ color: 0, count: 10 }] }),
  plan(38, 'Серые исполины', {
    stone: 4,
    vine: 4,
    breaks: ['stone'],
    collect: [
      { color: 3, count: 10 },
      { color: 2, count: 10 },
    ],
  }),
  plan(39, 'Осколки скал', { stone: 5, crate: 3, breaks: ['stone'], collect: [{ color: 5, count: 10 }] }),
  plan(40, 'Затишье перед бурей', {
    collect: [
      { color: 0, count: 12 },
      { color: 1, count: 12 },
      { color: 3, count: 10 },
    ],
  }),
  plan(41, 'Золотые артефакты', { artifacts: 2, drop: true, tip: 'Опусти артефакт до нижнего ряда — освободи ему путь' }),
  plan(42, 'Падающие звёзды', { artifacts: 3, drop: true, collect: [{ color: 4, count: 10 }] }),
  plan(43, 'Река несёт свет', { artifacts: 3, vine: 3, drop: true, breaks: ['vine'] }),
  plan(44, 'Сокровища порогов', { artifacts: 4, stone: 2, drop: true, collect: [{ color: 5, count: 10 }] }),
  plan(45, 'Омут желаний', {
    collect: [
      { color: 1, count: 12 },
      { color: 2, count: 12 },
      { color: 5, count: 10 },
    ],
  }),
  plan(46, 'Ночь на порогах', { dark: 8, light: true, tip: 'Тьма рассеивается, когда в клетке исчезает фишка' }),
  plan(47, 'Зажжённые огни', { dark: 12, light: true, collect: [{ color: 3, count: 10 }] }),
  plan(48, 'Свет против стужи', { dark: 10, ice: 5, light: true, breaks: ['ice'] }),
  plan(49, 'Факельная тропа', { dark: 12, crate: 3, fog: 4, light: true, collect: [{ color: 0, count: 10 }] }),
  plan(50, 'Рассвет над рекой', {
    collect: [
      { color: 0, count: 14 },
      { color: 4, count: 12 },
      { color: 2, count: 10 },
    ],
  }),
  plan(51, 'Магические пути', {
    portals: 1,
    belts: 1,
    collect: [
      { color: 1, count: 14 },
      { color: 3, count: 12 },
    ],
    tip: 'Портал переносит падающие фишки, конвейер сдвигает их по кругу',
  }),
  plan(52, 'Водовороты', {
    belts: 1,
    portals: 1,
    crate: 3,
    breaks: ['crate'],
    collect: [{ color: 2, count: 12 }],
  }),
  plan(53, 'Портал у водопада', { portals: 2, ice: 4, breaks: ['ice'], collect: [{ color: 5, count: 12 }] }),
  plan(54, 'Круговорот', {
    belts: 2,
    chain: 4,
    breaks: ['chain'],
    collect: [
      { color: 0, count: 12 },
      { color: 4, count: 10 },
    ],
  }),
  plan(55, 'Тихая заводь', {
    collect: [
      { color: 3, count: 14 },
      { color: 1, count: 12 },
      { color: 5, count: 10 },
    ],
  }),
  plan(56, 'Замки хранителей', {
    locks: [2, 2],
    keys: 2,
    breaks: ['lock'],
    tip: 'Собери фишку с ключом — ключ отпирает один замок',
  }),
  plan(57, 'Ключи у порогов', { locks: [3], keys: 2, breaks: ['lock'], collect: [{ color: 2, count: 12 }] }),
  plan(58, 'Запертая сокровищница', { locks: [2, 2], keys: 2, artifacts: 2, drop: true, breaks: ['lock'] }),
  plan(59, 'Последний оплот', {
    stone: 3,
    vine: 4,
    crate: 3,
    fog: 6,
    breaks: ['stone', 'vine'],
    collect: [{ color: 0, count: 10 }],
  }),
  plan(60, 'Сердце порогов', {
    locks: [2],
    keys: 2,
    artifacts: 3,
    dark: 8,
    ice: 4,
    stone: 2,
    chain: 4,
    drop: true,
    light: true,
    breaks: ['lock'],
    tip: 'Вперёд, Искра верит в тебя!',
  }),
];

export const CAMPAIGN_BY_ID: Map<number, LevelPlan> = new Map(CAMPAIGN.map((p) => [p.id, p]));
