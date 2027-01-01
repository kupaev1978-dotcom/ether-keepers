import { createRng, hashSeed, type Rng } from './rng';
import type { LevelDef, LevelGoal, LevelLayout, ObstacleKind, Pos, ReflectionDef } from './types';

export type Tier = 'intro' | 'growth' | 'peak' | 'rest';

export const LEVELS_PER_ISLAND = 30;

export interface CollectPlan {
  color: number;
  count: number;
}

/** Ручной уровень: цели, ходы и раскладка заданы вручную и не генерируются. */
export interface ManualLevel {
  moves: number;
  goals: LevelGoal[];
  layout?: LevelLayout;
  reflection?: ReflectionDef;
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
  root: number;
  stone: number;
  stoneHp2: number;
  dark: number;
  artifacts: number;
  portals: number;
  belts: number;
  locks: number[];
  keys: number;
  heat: number;
  heatHp2: number;
  shift: number;
  holes: number;
  scoreGoal: number;
  comboGoal: number;
  clearGoal: boolean;
  /** Ручные уровни 1–10: генератор и калибровка их не меняют. */
  manual?: ManualLevel;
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
  heat: 61,
  shift: 91,
  holes: 121,
} as const;

export const INTRO_LEVELS: number[] = [11, 16, 21, 26, 31, 36, 41, 46, 51, 56];

const TIER_BASE_MOVES: Record<Tier, number> = { intro: 24, growth: 22, peak: 19, rest: 25 };

/** Финалы островов: всегда пик. */
export const ISLAND_FINALES = [30, 60, 90, 120, 150, 180, 210, 240, 270, 300];

/**
 * Кривая сложности волнами: обучение → рост → рост → пик → передышка.
 * Первые 13 уровней — обучение; уровни-знакомства с механикой, финалы
 * островов и первые уровни новых островов переопределяют волну.
 */
export function tierForLevel(id: number): Tier {
  if (id <= 13) return 'intro';
  if (INTRO_LEVELS.includes(id)) return 'intro';
  if (ISLAND_FINALES.includes(id)) return 'peak';
  if (id > 60 && (id - 61) % LEVELS_PER_ISLAND === 0) return 'rest';
  const pos = (((id - 14) % 4) + 4) % 4;
  return pos === 0 || pos === 1 ? 'growth' : pos === 2 ? 'peak' : 'rest';
}

function plan(id: number, name: string, o: Partial<LevelPlan>): LevelPlan {
  const tier = tierForLevel(id);
  const island = Math.min(10, Math.max(1, Math.ceil(id / LEVELS_PER_ISLAND)));
  return {
    id,
    island,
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
    root: o.root ?? 0,
    stone: o.stone ?? 0,
    stoneHp2: o.stoneHp2 ?? 0,
    dark: o.dark ?? 0,
    artifacts: o.artifacts ?? 0,
    portals: o.portals ?? 0,
    belts: o.belts ?? 0,
    locks: o.locks ?? [],
    keys: o.keys ?? 0,
    heat: o.heat ?? 0,
    heatHp2: o.heatHp2 ?? 0,
    shift: o.shift ?? 0,
    holes: o.holes ?? 0,
    scoreGoal: o.scoreGoal ?? 0,
    comboGoal: o.comboGoal ?? 0,
    clearGoal: o.clearGoal ?? false,
    ...(o.manual ? { manual: o.manual } : {}),
    ...(o.tip ? { tip: o.tip } : {}),
  };
}

/**
 * Готовая ручная раскладка уровня 1–10: цели, ходы и раскладка берутся из плана
 * без генерации и калибровки.
 */
export function manualLevelDef(plan: LevelPlan): LevelDef | null {
  const m = plan.manual;
  if (!m) return null;
  const level: LevelDef = {
    id: plan.id,
    island: plan.island,
    name: plan.name,
    width: plan.width,
    height: plan.height,
    moves: m.moves,
    colors: plan.colors,
    seed: plan.seed,
    goals: m.goals.map((g) => ({ ...g })),
  };
  if (plan.tip) level.tip = plan.tip;
  if (m.layout) level.layout = m.layout;
  if (m.reflection) level.reflection = m.reflection;
  return level;
}

/** Путь света: клетки по прямой от первой руны через все руны к существу. */
function lightPath(runes: Pos[], creature: Pos): Pos[] {
  const out: Pos[] = [];
  const seen = new Set<string>();
  const add = (p: Pos): void => {
    const k = `${p.r},${p.c}`;
    if (seen.has(k)) return;
    seen.add(k);
    out.push(p);
  };
  if (runes.length === 0) {
    add(creature);
    return out;
  }
  add(runes[0]!);
  let cur = runes[0]!;
  for (const target of [...runes.slice(1), creature]) {
    let r = cur.r;
    let c = cur.c;
    while (c !== target.c) {
      c += Math.sign(target.c - c);
      add({ r, c });
    }
    while (r !== target.r) {
      r += Math.sign(target.r - r);
      add({ r, c });
    }
    cur = target;
  }
  return out;
}

function reflectionDef(
  moves: number,
  every: number,
  runes: [number, number][],
  creature: [number, number],
  name: string,
): ReflectionDef {
  const runePos = runes.map(([r, c]) => ({ r, c }));
  const target = { r: creature[0], c: creature[1] };
  return { moves, every, runes: runePos, path: lightPath(runePos, target), creature: target, creatureName: name };
}

const CORE_CAMPAIGN: LevelPlan[] = [
  // ───────────── Остров 1 · Изумрудный мыс ─────────────
  // Первые десять уровней — ручная история Искры с обучением через игру.
  plan(1, 'Яйцо на мысе', {
    colors: 5,
    collect: [{ color: 0, count: 8 }],
    manual: { moves: 20, goals: [{ type: 'collect', color: 0, count: 8 }] },
    tip: 'Собери 3 одинаковые фишки в ряд',
  }),
  plan(2, 'Древо Эфира', {
    colors: 5,
    collect: [
      { color: 2, count: 10 },
      { color: 1, count: 8 },
    ],
    manual: {
      moves: 22,
      goals: [
        { type: 'collect', color: 2, count: 10 },
        { type: 'collect', color: 1, count: 8 },
      ],
    },
    tip: 'Свайпни фишку или тапни две соседние',
  }),
  plan(3, 'Первое дыхание', {
    colors: 5,
    collect: [
      { color: 0, count: 10 },
      { color: 3, count: 10 },
    ],
    manual: {
      moves: 24,
      goals: [
        { type: 'collect', color: 0, count: 10 },
        { type: 'collect', color: 3, count: 10 },
      ],
    },
    tip: 'Искра научилась дышать огнём: когда шкала полна, нажми «Искра!»',
  }),
  plan(4, 'Лунная тропа', {
    colors: 6,
    collect: [
      { color: 4, count: 10 },
      { color: 2, count: 8 },
    ],
    manual: {
      moves: 24,
      goals: [
        { type: 'collect', color: 4, count: 10 },
        { type: 'collect', color: 2, count: 8 },
      ],
    },
    tip: '4 в ряд рождают стрелу рассвета, а квадрат 2×2 — вестника Эфира',
  }),
  plan(5, 'Первое слияние', {
    colors: 6,
    collect: [
      { color: 0, count: 10 },
      { color: 1, count: 10 },
    ],
    fog: 3,
    breaks: ['fog'],
    manual: {
      moves: 30,
      goals: [
        { type: 'collect', color: 0, count: 10 },
        { type: 'collect', color: 1, count: 10 },
        { type: 'break', obstacle: 'fog', count: 3 },
      ],
      layout: {
        fog: [
          { r: 2, c: 2 },
          { r: 4, c: 5 },
          { r: 6, c: 1 },
        ],
      },
    },
    tip: 'Собери огонь и воду: когда оба заряда полны, запусти «Паровой взрыв» Искрой',
  }),
  plan(6, 'Эфирный вихрь', {
    colors: 6,
    collect: [
      { color: 3, count: 10 },
      { color: 4, count: 10 },
    ],
    manual: {
      moves: 24,
      goals: [
        { type: 'collect', color: 3, count: 10 },
        { type: 'collect', color: 4, count: 10 },
      ],
    },
    tip: '5 в ряд — сфера, бьющая по невыполненной цели',
  }),
  plan(7, 'Искры в ночи', {
    colors: 6,
    collect: [
      { color: 0, count: 12 },
      { color: 5, count: 12 },
    ],
    manual: {
      moves: 26,
      goals: [
        { type: 'collect', color: 0, count: 12 },
        { type: 'collect', color: 5, count: 12 },
      ],
    },
    tip: 'Нажми по бонусу дважды, чтобы взорвать его на месте',
  }),
  plan(8, 'Танец стихий', {
    colors: 6,
    collect: [
      { color: 1, count: 8 },
      { color: 2, count: 8 },
      { color: 3, count: 8 },
      { color: 4, count: 8 },
    ],
    manual: {
      moves: 26,
      goals: [
        { type: 'collect', color: 1, count: 8 },
        { type: 'collect', color: 2, count: 8 },
        { type: 'collect', color: 3, count: 8 },
        { type: 'collect', color: 4, count: 8 },
      ],
    },
    tip: 'Эфирный помощник летит к цели и бьёт по площади',
  }),
  plan(9, 'Сердце острова', {
    colors: 6,
    collect: [
      { color: 0, count: 12 },
      { color: 2, count: 10 },
      { color: 5, count: 12 },
    ],
    manual: {
      moves: 28,
      goals: [
        { type: 'collect', color: 0, count: 12 },
        { type: 'collect', color: 2, count: 10 },
        { type: 'collect', color: 5, count: 12 },
      ],
    },
    tip: 'Стрела рассвета плюс ядро Эфира выжигают крест из линий',
  }),
  plan(10, 'Облачный лисёнок', {
    colors: 6,
    collect: [
      { color: 5, count: 12 },
      { color: 3, count: 10 },
      { color: 0, count: 8 },
    ],
    manual: {
      moves: 28,
      goals: [
        { type: 'collect', color: 5, count: 12 },
        { type: 'collect', color: 3, count: 10 },
        { type: 'collect', color: 0, count: 8 },
      ],
    },
    tip: 'Освободи облачного лисёнка!',
  }),
  plan(11, 'Ледяной ручей', {
    ice: 5,
    breaks: ['ice'],
    manual: {
      moves: 40,
      goals: [
        { type: 'break', obstacle: 'ice', count: 5 },
        { type: 'rescue', count: 1 },
      ],
      layout: {
        ice: [
          { r: 5, c: 2, hp: 1 },
          { r: 0, c: 3, hp: 1 },
          { r: 6, c: 5, hp: 1 },
          { r: 0, c: 0, hp: 1 },
          { r: 6, c: 3, hp: 1 },
        ],
      },
      reflection: reflectionDef(3, 2, [[6, 3], [5, 3]], [4, 4], 'Лунный дух'),
    },
    tip: 'Лёд держит фишку: собери с ней ряд, чтобы разбить лёд',
  }),
  plan(12, 'Студёные ступени', {
    ice: 6,
    iceHp2: 1,
    breaks: ['ice'],
    collect: [{ color: 0, count: 12 }],
    manual: {
      moves: 35,
      goals: [
        { type: 'collect', color: 0, count: 12 },
        { type: 'break', obstacle: 'ice', count: 7 },
        { type: 'rescue', count: 1 },
      ],
      layout: {
        ice: [
          { r: 2, c: 1, hp: 2 },
          { r: 7, c: 1, hp: 1 },
          { r: 7, c: 4, hp: 1 },
          { r: 0, c: 0, hp: 1 },
          { r: 4, c: 6, hp: 1 },
          { r: 3, c: 0, hp: 1 },
        ],
      },
      reflection: reflectionDef(3, 2, [[6, 2], [5, 3]], [4, 4], 'Зеркальный оленёнок'),
    },
  }),
  plan(13, 'Морозная роса', {
    ice: 5,
    collect: [
      { color: 1, count: 12 },
      { color: 2, count: 10 },
    ],
    manual: {
      moves: 40,
      goals: [
        { type: 'collect', color: 1, count: 12 },
        { type: 'collect', color: 2, count: 10 },
        { type: 'rescue', count: 1 },
      ],
      layout: {
        ice: [
          { r: 5, c: 4, hp: 1 },
          { r: 4, c: 2, hp: 1 },
          { r: 1, c: 7, hp: 1 },
          { r: 1, c: 5, hp: 1 },
          { r: 0, c: 4, hp: 1 },
        ],
      },
      reflection: reflectionDef(3, 3, [[5, 1], [5, 2], [4, 3]], [3, 4], 'Туманный мотылёк'),
    },
  }),
  plan(14, 'Хрустальный мост', {
    ice: 8,
    iceHp2: 2,
    breaks: ['ice'],
    collect: [{ color: 5, count: 10 }],
    manual: {
      moves: 50,
      goals: [
        { type: 'collect', color: 5, count: 10 },
        { type: 'break', obstacle: 'ice', count: 10 },
        { type: 'rescue', count: 1 },
      ],
      layout: {
        ice: [
          { r: 6, c: 2, hp: 2 },
          { r: 0, c: 0, hp: 2 },
          { r: 7, c: 5, hp: 1 },
          { r: 5, c: 4, hp: 1 },
          { r: 6, c: 1, hp: 1 },
          { r: 3, c: 7, hp: 1 },
          { r: 1, c: 3, hp: 1 },
          { r: 1, c: 0, hp: 1 },
        ],
      },
      reflection: reflectionDef(3, 3, [[5, 1], [5, 2], [4, 3]], [3, 4], 'Серебряный зверёк'),
    },
  }),
  plan(15, 'Тихий омут', {
    collect: [
      { color: 2, count: 14 },
      { color: 1, count: 12 },
    ],
    manual: {
      moves: 26,
      goals: [
        { type: 'collect', color: 2, count: 14 },
        { type: 'collect', color: 1, count: 12 },
        { type: 'rescue', count: 1 },
      ],
      reflection: reflectionDef(3, 2, [[6, 2], [5, 3], [4, 3]], [3, 4], 'Светящийся зайчонок'),
    },
  }),
  plan(16, 'Ящики на тропе', {
    crate: 4,
    breaks: ['crate'],
    manual: {
      moves: 36,
      goals: [
        { type: 'break', obstacle: 'crate', count: 4 },
        { type: 'rescue', count: 1 },
      ],
      layout: {
        blockers: [
          { r: 5, c: 1, kind: 'crate', hp: 1 },
          { r: 1, c: 5, kind: 'crate', hp: 1 },
          { r: 7, c: 3, kind: 'crate', hp: 1 },
          { r: 4, c: 6, kind: 'crate', hp: 1 },
        ],
      },
      reflection: reflectionDef(3, 2, [[6, 2], [5, 3]], [4, 4], 'Облачный котёнок'),
    },
    tip: 'Ящик разбивается от совпадения в соседней клетке',
  }),
  plan(17, 'Склад хранителей', {
    crate: 5,
    crateHp2: 1,
    breaks: ['crate'],
    collect: [{ color: 3, count: 12 }],
    manual: {
      moves: 36,
      goals: [
        { type: 'collect', color: 3, count: 12 },
        { type: 'break', obstacle: 'crate', count: 5 },
        { type: 'rescue', count: 1 },
      ],
      layout: {
        blockers: [
          { r: 5, c: 0, kind: 'crate', hp: 2 },
          { r: 7, c: 5, kind: 'crate', hp: 1 },
          { r: 2, c: 2, kind: 'crate', hp: 1 },
          { r: 1, c: 7, kind: 'crate', hp: 1 },
          { r: 2, c: 3, kind: 'crate', hp: 1 },
        ],
      },
      reflection: reflectionDef(3, 3, [[6, 2], [5, 3], [4, 3]], [3, 4], 'Хрустальный совёнок'),
    },
  }),
  plan(18, 'Разбитый причал', {
    crate: 4,
    collect: [
      { color: 0, count: 10 },
      { color: 2, count: 10 },
    ],
    manual: {
      moves: 32,
      goals: [
        { type: 'collect', color: 0, count: 10 },
        { type: 'collect', color: 2, count: 10 },
        { type: 'rescue', count: 1 },
      ],
      layout: {
        blockers: [
          { r: 2, c: 7, kind: 'crate', hp: 1 },
          { r: 1, c: 2, kind: 'crate', hp: 1 },
          { r: 3, c: 7, kind: 'crate', hp: 1 },
          { r: 4, c: 2, kind: 'crate', hp: 1 },
        ],
      },
      reflection: reflectionDef(3, 3, [[6, 2], [5, 3]], [4, 4], 'Лунный лисёнок'),
    },
  }),
  plan(19, 'Тропа громов', {
    crate: 3,
    ice: 4,
    breaks: ['crate'],
    collect: [
      { color: 3, count: 12 },
      { color: 4, count: 10 },
    ],
    manual: {
      moves: 40,
      goals: [
        { type: 'collect', color: 3, count: 12 },
        { type: 'collect', color: 4, count: 10 },
        { type: 'break', obstacle: 'crate', count: 3 },
        { type: 'rescue', count: 1 },
      ],
      layout: {
        blockers: [
          { r: 1, c: 6, kind: 'crate', hp: 1 },
          { r: 7, c: 0, kind: 'crate', hp: 1 },
          { r: 7, c: 4, kind: 'crate', hp: 1 },
        ],
        ice: [
          { r: 7, c: 6, hp: 1 },
          { r: 1, c: 1, hp: 1 },
          { r: 1, c: 0, hp: 1 },
          { r: 4, c: 5, hp: 1 },
        ],
      },
      reflection: reflectionDef(3, 3, [[5, 1], [5, 2], [4, 3]], [3, 4], 'Зеркальный дух'),
    },
  }),
  plan(20, 'Передышка у костра', {
    collect: [
      { color: 0, count: 14 },
      { color: 3, count: 12 },
      { color: 5, count: 10 },
    ],
    manual: {
      moves: 20,
      goals: [
        { type: 'collect', color: 0, count: 14 },
        { type: 'collect', color: 3, count: 12 },
        { type: 'collect', color: 5, count: 10 },
        { type: 'rescue', count: 1 },
      ],
      reflection: reflectionDef(4, 3, [[6, 2], [5, 3], [4, 3]], [3, 4], 'Хранитель Отражения'),
    },
  }),
  plan(21, 'Молочный туман', {
    fog: 6,
    breaks: ['fog'],
    manual: {
      moves: 16,
      goals: [{ type: 'break', obstacle: 'fog', count: 6 }],
      layout: {
        fog: [
          { r: 2, c: 2 },
          { r: 2, c: 5 },
          { r: 4, c: 3 },
          { r: 4, c: 4 },
          { r: 5, c: 1 },
          { r: 5, c: 6 },
        ],
      },
    },
    tip: 'Туман скрывает фишку — совпадение в клетке рассеет его',
  }),
  plan(22, 'Туманный лабиринт', {
    fog: 8,
    ice: 4,
    breaks: ['fog'],
    collect: [{ color: 1, count: 12 }],
    manual: {
      moves: 28,
      goals: [
        { type: 'collect', color: 1, count: 12 },
        { type: 'break', obstacle: 'fog', count: 8 },
      ],
      layout: {
        fog: [
          { r: 1, c: 2 },
          { r: 1, c: 5 },
          { r: 3, c: 1 },
          { r: 3, c: 6 },
          { r: 4, c: 1 },
          { r: 4, c: 6 },
          { r: 6, c: 2 },
          { r: 6, c: 5 },
        ],
        ice: [
          { r: 0, c: 0, hp: 1 },
          { r: 0, c: 7, hp: 1 },
          { r: 7, c: 0, hp: 1 },
          { r: 7, c: 7, hp: 1 },
        ],
      },
    },
  }),
  plan(23, 'Сквозь дымку', {
    fog: 6,
    collect: [
      { color: 2, count: 12 },
      { color: 4, count: 12 },
    ],
    manual: {
      moves: 12,
      goals: [
        { type: 'collect', color: 2, count: 12 },
        { type: 'collect', color: 4, count: 12 },
      ],
      layout: {
        fog: [
          { r: 2, c: 1 },
          { r: 2, c: 6 },
          { r: 3, c: 4 },
          { r: 4, c: 3 },
          { r: 5, c: 2 },
          { r: 5, c: 5 },
        ],
      },
    },
  }),
  plan(24, 'Затерянные огни', {
    fog: 8,
    crate: 2,
    crateHp2: 2,
    breaks: ['fog'],
    collect: [{ color: 0, count: 10 }],
    manual: {
      moves: 28,
      goals: [
        { type: 'collect', color: 0, count: 10 },
        { type: 'break', obstacle: 'fog', count: 8 },
      ],
      layout: {
        fog: [
          { r: 0, c: 2 },
          { r: 0, c: 5 },
          { r: 2, c: 3 },
          { r: 2, c: 4 },
          { r: 5, c: 3 },
          { r: 5, c: 4 },
          { r: 7, c: 2 },
          { r: 7, c: 5 },
        ],
        blockers: [
          { r: 3, c: 1, kind: 'crate', hp: 2 },
          { r: 4, c: 6, kind: 'crate', hp: 2 },
        ],
      },
    },
  }),
  plan(25, 'Ветреный утёс', {
    vine: 4,
    collect: [
      { color: 4, count: 14 },
      { color: 5, count: 12 },
      { color: 2, count: 10 },
    ],
    manual: {
      moves: 20,
      goals: [
        { type: 'collect', color: 4, count: 14 },
        { type: 'collect', color: 5, count: 12 },
        { type: 'collect', color: 2, count: 10 },
      ],
      layout: {
        blockers: [
          { r: 2, c: 2, kind: 'vine', hp: 1 },
          { r: 2, c: 5, kind: 'vine', hp: 1 },
          { r: 5, c: 2, kind: 'vine', hp: 1 },
          { r: 5, c: 5, kind: 'vine', hp: 1 },
        ],
      },
    },
    tip: 'Лианы снимаются только совпадением рядом — взрыв их не берёт',
  }),
  plan(26, 'Цепи старого маяка', {
    chain: 4,
    breaks: ['chain'],
    manual: {
      moves: 26,
      goals: [{ type: 'break', obstacle: 'chain', count: 4 }],
      layout: {
        chains: [
          { r: 1, c: 1, hp: 1 },
          { r: 1, c: 6, hp: 1 },
          { r: 6, c: 1, hp: 1 },
          { r: 6, c: 6, hp: 1 },
        ],
      },
    },
    tip: 'Цепи рвутся от совпадения рядом, фишка остаётся',
  }),
  plan(27, 'Скованный источник', {
    chain: 5,
    chainHp2: 1,
    ice: 4,
    breaks: ['chain'],
    collect: [{ color: 1, count: 10 }],
    manual: {
      moves: 10,
      goals: [
        { type: 'collect', color: 1, count: 10 },
        { type: 'break', obstacle: 'chain', count: 6 },
      ],
      layout: {
        chains: [
          { r: 1, c: 2, hp: 2 },
          { r: 6, c: 5, hp: 1 },
          { r: 3, c: 3, hp: 1 },
          { r: 3, c: 4, hp: 1 },
          { r: 4, c: 3, hp: 1 },
        ],
        ice: [
          { r: 0, c: 0, hp: 1 },
          { r: 0, c: 7, hp: 1 },
          { r: 7, c: 0, hp: 1 },
          { r: 7, c: 7, hp: 1 },
        ],
      },
    },
  }),
  plan(28, 'Звенья и искры', {
    chain: 4,
    vine: 4,
    collect: [
      { color: 5, count: 12 },
      { color: 3, count: 12 },
    ],
    manual: {
      moves: 8,
      goals: [
        { type: 'collect', color: 5, count: 12 },
        { type: 'collect', color: 3, count: 12 },
      ],
      layout: {
        chains: [
          { r: 2, c: 2, hp: 1 },
          { r: 2, c: 5, hp: 1 },
          { r: 5, c: 2, hp: 1 },
          { r: 5, c: 5, hp: 1 },
        ],
        blockers: [
          { r: 3, c: 3, kind: 'vine', hp: 1 },
          { r: 3, c: 4, kind: 'vine', hp: 1 },
          { r: 4, c: 3, kind: 'vine', hp: 1 },
          { r: 4, c: 4, kind: 'vine', hp: 1 },
        ],
      },
    },
  }),
  plan(29, 'Кованые врата', {
    root: 4,
    crate: 3,
    chain: 4,
    collect: [
      { color: 0, count: 10 },
      { color: 2, count: 10 },
    ],
    manual: {
      moves: 20,
      goals: [
        { type: 'collect', color: 0, count: 10 },
        { type: 'collect', color: 2, count: 10 },
        { type: 'break', obstacle: 'root', count: 4 },
      ],
      layout: {
        blockers: [
          { r: 2, c: 3, kind: 'root', hp: 1 },
          { r: 3, c: 3, kind: 'root', hp: 1 },
          { r: 4, c: 3, kind: 'root', hp: 1 },
          { r: 5, c: 3, kind: 'root', hp: 1 },
          { r: 2, c: 4, kind: 'crate', hp: 1 },
          { r: 5, c: 4, kind: 'crate', hp: 1 },
          { r: 7, c: 1, kind: 'crate', hp: 1 },
        ],
        chains: [
          { r: 1, c: 1, hp: 1 },
          { r: 1, c: 6, hp: 1 },
          { r: 6, c: 1, hp: 1 },
          { r: 6, c: 6, hp: 1 },
        ],
      },
    },
    tip: 'Корни не трогаются взрывом — руби их совпадением в соседней клетке',
  }),
  plan(30, 'Сердце мыса', {
    root: 8,
    crate: 2,
    crateHp2: 2,
    fog: 4,
    collect: [
      { color: 5, count: 12 },
      { color: 3, count: 10 },
    ],
    manual: {
      moves: 12,
      goals: [
        { type: 'collect', color: 5, count: 12 },
        { type: 'collect', color: 3, count: 10 },
        { type: 'break', obstacle: 'root', count: 4 },
      ],
      layout: {
        blockers: [
          { r: 0, c: 3, kind: 'root', hp: 1 },
          { r: 1, c: 3, kind: 'root', hp: 1 },
          { r: 2, c: 3, kind: 'root', hp: 1 },
          { r: 3, c: 3, kind: 'root', hp: 1 },
          { r: 4, c: 3, kind: 'root', hp: 1 },
          { r: 5, c: 3, kind: 'root', hp: 1 },
          { r: 6, c: 3, kind: 'root', hp: 1 },
          { r: 7, c: 3, kind: 'root', hp: 1 },
          { r: 2, c: 5, kind: 'crate', hp: 2 },
          { r: 5, c: 1, kind: 'crate', hp: 2 },
        ],
        fog: [
          { r: 1, c: 1 },
          { r: 1, c: 6 },
          { r: 6, c: 1 },
          { r: 6, c: 6 },
        ],
      },
    },
    tip: 'Корни разделили поле — разруби их совпадениями рядом и собери свет сердца',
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
  plan(36, 'Каменный гребень', { stone: 3, breaks: ['stone'], tip: 'Руинный блок снимается только вспышкой: стрелой, ядром или вестником' }),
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

// ───────────── Острова 3–10: уровни 61–300 ─────────────

const LATE_NAMES: Record<number, string[]> = {
  3: [
    'Тёплый ветер', 'Первые террасы', 'Золотые колосья', 'Медовый склон', 'Светлые ступени',
    'Летний зной', 'Солнечный водопад', 'Пыльца на ветру', 'Улей на утёсе', 'Янтарная тропа',
    'Жаркий полдень', 'Искры над террасами', 'Тени у водопада', 'Спелый урожай', 'Стрекозы',
    'Тёплый ливень', 'Зеркальные лужи', 'Закатный склон', 'Золотая мельница', 'Медовый лабиринт',
    'Свет в оранжерее', 'Янтарные врата', 'Солнечные часы', 'Терраса мотыльков', 'Пчёлы-хранители',
    'Засуха', 'Раскалённый камень', 'Пепел и золото', 'Последний луч', 'Сердце террас',
  ],
  4: [
    'Тихий вечер', 'Серебряная роса', 'Тропа светлячков', 'Лунный пруд', 'Сад ночных цветов',
    'Прохлада', 'Звёздная аллея', 'Сонные лилии', 'Туман над садом', 'Серебряный мост',
    'Ночная оранжерея', 'Фонарики', 'Шёпот листьев', 'Лунный водопад', 'Сад теней',
    'Ледяные цветы', 'Светлячковый хоровод', 'Тишина', 'Мерцание', 'Беседка снов',
    'Звёздопад', 'Серебряные пруды', 'Тёмные аллеи', 'Цветок в ночи', 'Мотыльки',
    'Студёная ночь', 'Осколки льда', 'Звёздное зеркало', 'Утро в саду', 'Сердце сада',
  ],
  5: [
    'Вход в шпили', 'Фиолетовые ступени', 'Кристальные стены', 'Эхо в шахтах', 'Новая жила',
    'Гул шпилей', 'Каменные лианы', 'Зал отражений', 'Кристальный дождь', 'Сверкающие грани',
    'Портальный круг', 'Замки гильдии', 'Кузня кристаллов', 'Грани и тени', 'Ледяные шпили',
    'Осколки Эфира', 'Поющие кристаллы', 'Витражный свод', 'Тёмная жила', 'Барьер',
    'Ключ хранителей', 'Отражённый свет', 'Лабиринт граней', 'Пылающий самоцвет', 'Врата Эфира',
    'Эфирный прилив', 'Сердце кристалла', 'Последняя грань', 'Сияние шпилей', 'Вершина шпилей',
  ],
  6: [
    'Первый ветер', 'Травяные волны', 'Тропа пастуха', 'Ветряные качели', 'Клеверный луг',
    'Лёгкое дыхание', 'Шёпот трав', 'Воздушный змей', 'Летящие семена', 'Стан пастухов',
    'Ветер с холмов', 'Полёт шмеля', 'Зелёный прибой', 'Свист в траве', 'Облачная тень',
    'Луговая радуга', 'Тёплый бриз', 'Пыльца в воздухе', 'Пастуший рожок', 'Шумные травы',
    'Сенокос', 'Серебряный ковыль', 'Танцующие метёлки', 'Вихрь над лугом', 'Вечерний бриз',
    'Гроза на горизонте', 'Ураганный фронт', 'Последний порыв', 'Затишье в травах', 'Сердце лугов',
  ],
  7: [
    'Искры у горна', 'Раскалённые меха', 'Наковальня звёзд', 'Металлический гул', 'Кузнечный двор',
    'Жаркие угли', 'Серебряные слитки', 'Звёздная плавка', 'Молот хранителя', 'Огненные брызги',
    'Клинок рассвета', 'Золотая закалка', 'Печь кузнеца', 'Угольная пыль', 'Звон наковален',
    'Пламя и сталь', 'Литейная яма', 'Горн пылает', 'Звёздный сплав', 'Кованые звёзды',
    'Тигель Эфира', 'Искрящийся шлак', 'Молот и пламя', 'Раскалённый вихрь', 'Кузница грёз',
    'Остывшие слитки', 'Тусклый горн', 'Последняя ковка', 'Звёздный закат', 'Сердце кузни',
  ],
  8: [
    'Врата храма', 'Белые колонны', 'Зеркальный зал', 'Хрустальный свод', 'Поющие грани',
    'Алтарь света', 'Тихая молитва', 'Звонкие сферы', 'Ледяная часовня', 'Отблески витражей',
    'Свечи в нишах', 'Каменные статуи', 'Лабиринт колонн', 'Серебряные чаши', 'Хор кристаллов',
    'Прозрачный мост', 'Сияющий алтарь', 'Тайна жреца', 'Гранёный купол', 'Зеркала памяти',
    'Лунные витражи', 'Ледяные ступени', 'Эхо в залах', 'Свет изнутри', 'Кристальный хор',
    'Печать храма', 'Последний обряд', 'Трещина в куполе', 'Пробуждение храма', 'Сердце храма',
  ],
  9: [
    'Осколки неба', 'Первый уступ', 'Висячий мост', 'Каменные стражи', 'Забытые плиты',
    'Ветер в проломах', 'Парящие ступени', 'Тень исполина', 'Древние письмена', 'Разлом',
    'Облачный причал', 'Каменный сад', 'Воронка Эфира', 'Мшистые стены', 'Забытая башня',
    'Небесный архипелаг', 'Гул пустоты', 'Звёздные врата', 'Осколки колонн', 'Пыль веков',
    'Мёртвый город', 'Летучие камни', 'Тропа теней', 'Древний механизм', 'Разбитый купол',
    'Эхо падения', 'Край бездны', 'Последний рывок', 'Тишина руин', 'Сердце руин',
  ],
  10: [
    'Порог Эфира', 'Сияющая тропа', 'Зал творения', 'Первозданный свет', 'Песнь сфер',
    'Источник жизни', 'Венец кристаллов', 'Небесный свод', 'Око Эфира', 'Тропа звёзд',
    'Полёт над бездной', 'Млечный мост', 'Хор светил', 'Золотая спираль', 'Сердце мира',
    'Белый огонь', 'Зеркало судеб', 'Первый хранитель', 'Чертог Эфира', 'Слияние стихий',
    'Звёздная пыль', 'Врата рассвета', 'Свет изначальный', 'Танцующие созвездия', 'Печать творца',
    'Эфирный шторм', 'Грань бытия', 'Последнее испытание', 'Сияние Эфира', 'Сердце Эфира',
  ],
};

type LateFeature =
  | 'ice'
  | 'crate'
  | 'fog'
  | 'chain'
  | 'vine'
  | 'stone'
  | 'dark'
  | 'artifacts'
  | 'portals'
  | 'belts'
  | 'locks'
  | 'heat'
  | 'shift'
  | 'holes';

function applyLateFeature(o: Partial<LevelPlan>, kind: LateFeature, island: number, rng: Rng): void {
  // После пятого острова сложность растёт волной и финалами, а не числом препятствий.
  const bump = Math.min(3, island - 3);
  switch (kind) {
    case 'ice':
      o.ice = (o.ice ?? 0) + 3 + bump + rng.int(2);
      if (island >= 4) o.iceHp2 = (o.iceHp2 ?? 0) + 1;
      break;
    case 'fog':
      o.fog = (o.fog ?? 0) + 4 + bump + rng.int(3);
      break;
    case 'chain':
      o.chain = (o.chain ?? 0) + 3 + bump + rng.int(2);
      if (island >= 4) o.chainHp2 = (o.chainHp2 ?? 0) + 1;
      break;
    case 'crate':
      o.crate = (o.crate ?? 0) + 3 + bump + rng.int(2);
      if (island >= 4) o.crateHp2 = (o.crateHp2 ?? 0) + 1;
      break;
    case 'vine':
      o.vine = (o.vine ?? 0) + 3 + bump + rng.int(2);
      if (island >= 4) o.vineHp2 = (o.vineHp2 ?? 0) + 1;
      break;
    case 'stone':
      o.stone = (o.stone ?? 0) + 2 + (bump > 0 ? 1 : 0) + rng.int(2);
      if (island >= 4) o.stoneHp2 = (o.stoneHp2 ?? 0) + 1;
      break;
    case 'dark':
      o.dark = (o.dark ?? 0) + 5 + bump * 2 + rng.int(3);
      break;
    case 'artifacts':
      o.artifacts = Math.min(3, (o.artifacts ?? 0) + 1 + (island >= 5 ? 1 : 0));
      break;
    case 'portals':
      o.portals = Math.min(2, (o.portals ?? 0) + 1);
      break;
    case 'belts':
      o.belts = Math.min(2, (o.belts ?? 0) + 1);
      break;
    case 'locks':
      o.locks = [...(o.locks ?? []), 2].slice(0, 2);
      o.keys = Math.max(o.keys ?? 0, 2);
      break;
    case 'heat':
      o.heat = (o.heat ?? 0) + 3 + bump + rng.int(2);
      if (island >= 7) o.heatHp2 = (o.heatHp2 ?? 0) + 1;
      break;
    case 'shift':
      o.shift = (o.shift ?? 0) + 2 + Math.min(2, bump) + rng.int(2);
      break;
    case 'holes':
      o.holes = Math.min(10, (o.holes ?? 0) + 4 + rng.int(3));
      break;
  }
}

const COLLECT_COUNTS: Record<Tier, number[]> = {
  intro: [12, 10],
  rest: [14, 12, 10],
  growth: [12, 10],
  peak: [11],
};

const LATE_TIPS: Record<number, string> = {
  61: 'Новый остров — Солнечные террасы! Перегретые клетки остывают только от взрыва',
  91: 'Добро пожаловать в Лунный сад! Изменяющиеся клетки меняют цвет после каждого хода',
  121: 'Аметистовые шпили ждут хранителя. Поле здесь с маской — клетки-дырки не проходимы',
  151: 'Новый остров — Ветряные луга!',
  181: 'Добро пожаловать в Звёздную кузню',
  211: 'Кристальный храм открывает двери',
  241: 'Парящие руины помнят древних хранителей',
  271: 'Впереди — Сердце Эфира',
};

/**
 * Уровни 61–300 синтезируются по правилам волны: передышка — только сбор,
 * рост — один акцент и знакомые механики, пик — связка из двух-трёх механик
 * и двух-трёх целей. Финалы островов заданы вручную ниже.
 */
function synthesizeLate(id: number, name: string): LevelPlan {
  const tier = tierForLevel(id);
  const island = Math.min(10, Math.max(3, Math.floor((id - 1) / LEVELS_PER_ISLAND) + 1));
  const rng = createRng(hashSeed('late-plan', id));
  const colorBag = rng.shuffle([0, 1, 2, 3, 4, 5]);
  const o: Partial<LevelPlan> = { breaks: [] };
  const setCollect = (n: number): void => {
    const counts = COLLECT_COUNTS[tier];
    o.collect = colorBag.slice(0, n).map((color, i) => ({ color, count: counts[i] ?? 10 }));
  };

  if (tier === 'rest') {
    if (rng.next() < 0.45) {
      const kind = rng.pick(['ice', 'fog', 'crate', 'dark', 'chain'] as LateFeature[]);
      applyLateFeature(o, kind, island, rng);
      if (kind === 'dark') {
        o.light = true;
        setCollect(2);
      } else {
        setCollect(3);
      }
    } else {
      setCollect(3);
    }
  } else if (tier === 'growth') {
    const roll = rng.next();
    if (roll < 0.42 || island < 4) {
      const kind = rng.pick(['ice', 'fog', 'crate', 'chain', 'vine', 'stone'] as LateFeature[]);
      applyLateFeature(o, kind, island, rng);
      setCollect(2);
      o.breaks = [kind as ObstacleKind];
    } else if (roll < 0.68) {
      const kind: LateFeature = rng.next() < 0.5 ? 'dark' : 'artifacts';
      applyLateFeature(o, kind, island, rng);
      setCollect(2);
      if (kind === 'dark') o.light = true;
      else o.drop = true;
    } else if (roll < 0.88) {
      applyLateFeature(o, rng.next() < 0.5 ? 'portals' : 'belts', island, rng);
      applyLateFeature(o, rng.pick(['fog', 'crate', 'ice'] as LateFeature[]), island, rng);
      setCollect(2);
    } else {
      applyLateFeature(o, 'locks', island, rng);
      setCollect(2);
      o.breaks = ['lock'];
    }
  } else {
    const roll = rng.next();
    if (roll < 0.3) {
      applyLateFeature(o, 'artifacts', island, rng);
      applyLateFeature(o, 'dark', island, rng);
      if (rng.next() < 0.5) applyLateFeature(o, rng.next() < 0.5 ? 'portals' : 'belts', island, rng);
      setCollect(1);
      o.drop = true;
      o.light = true;
    } else if (roll < 0.62) {
      const first = rng.pick(['crate', 'vine', 'ice', 'chain', 'fog'] as LateFeature[]);
      const second = rng.pick(['stone', 'vine', 'crate', 'ice', 'fog'] as LateFeature[]);
      applyLateFeature(o, first, island, rng);
      if (second !== first) applyLateFeature(o, second, island, rng);
      setCollect(1);
      o.breaks = (second !== first ? [first, second] : [first]) as ObstacleKind[];
    } else if (roll < 0.86) {
      applyLateFeature(o, 'locks', island, rng);
      if (rng.next() < 0.5) {
        applyLateFeature(o, 'artifacts', island, rng);
        o.drop = true;
      } else {
        applyLateFeature(o, 'dark', island, rng);
        o.light = true;
      }
      setCollect(1);
      o.breaks = ['lock'];
    } else {
      const kind = rng.pick(['ice', 'fog', 'crate', 'chain'] as LateFeature[]);
      applyLateFeature(o, kind, island, rng);
      applyLateFeature(o, 'dark', island, rng);
      if (rng.next() < 0.5) applyLateFeature(o, rng.next() < 0.5 ? 'portals' : 'belts', island, rng);
      setCollect(1);
      o.light = true;
      o.breaks = [kind as ObstacleKind];
    }
  }
  // Механики островов и новые цели мастер-промпта: перегрев с 61-го уровня,
  // изменяющиеся клетки с 91-го, маска поля с 121-го.
  if (id === 61) {
    o.heat = 4;
    o.breaks = ['heat' as ObstacleKind];
  } else if (id === 91) {
    o.shift = 4;
  } else if (id === 121) {
    o.holes = 6;
  } else if (tier !== 'rest') {
    if (island >= 3 && rng.next() < 0.3) {
      applyLateFeature(o, 'heat', island, rng);
      if (tier === 'growth' && !(o.breaks ?? []).includes('heat')) o.breaks = [...(o.breaks ?? []), 'heat' as ObstacleKind];
    } else if (island >= 4 && rng.next() < 0.25) {
      applyLateFeature(o, 'shift', island, rng);
    } else if (island >= 5 && rng.next() < 0.25) {
      applyLateFeature(o, 'holes', island, rng);
    }
  }
  // Новые типы целей: очки, комбо и «уничтожить объекты».
  if (id !== 61 && id !== 91 && id !== 121) {
    if (tier === 'rest' && island >= 4 && rng.next() < 0.3) {
      o.scoreGoal = 2000 + rng.int(4) * 400;
      o.collect = [];
    } else if (tier === 'growth' && island >= 3 && rng.next() < 0.25) {
      o.comboGoal = island >= 6 ? 3 : 2;
    } else if (tier === 'peak' && island >= 4 && rng.next() < 0.3) {
      o.clearGoal = true;
      o.breaks = [];
    }
  }
  return plan(id, name, o);
}

const LATE_FINALES: Record<number, LevelPlan> = {
  90: plan(90, 'Сердце террас', {
    ice: 6,
    crate: 4,
    fog: 5,
    vine: 4,
    dark: 8,
    artifacts: 2,
    belts: 1,
    breaks: ['vine'],
    drop: true,
    light: true,
    collect: [{ color: 3, count: 12 }],
    tip: 'Искра гордится тобой!',
  }),
  120: plan(120, 'Сердце сада', {
    ice: 5,
    chain: 5,
    stone: 3,
    fog: 5,
    dark: 8,
    artifacts: 2,
    portals: 1,
    locks: [2, 2],
    keys: 2,
    breaks: ['lock'],
    drop: true,
    light: true,
    collect: [{ color: 4, count: 10 }],
    tip: 'Впереди последний остров!',
  }),
  150: plan(150, 'Вершина шпилей', {
    ice: 6,
    chain: 5,
    stone: 4,
    crate: 4,
    fog: 6,
    dark: 10,
    artifacts: 3,
    portals: 2,
    belts: 1,
    locks: [2, 2],
    keys: 2,
    breaks: ['lock'],
    drop: true,
    light: true,
    collect: [{ color: 5, count: 12 }],
    tip: 'Ты вернул свет всем пяти островам!',
  }),
  180: plan(180, 'Сердце лугов', {
    ice: 5,
    crate: 4,
    fog: 5,
    vine: 4,
    dark: 8,
    artifacts: 2,
    belts: 1,
    breaks: ['vine'],
    drop: true,
    light: true,
    collect: [{ color: 2, count: 12 }],
    tip: 'Впереди Звёздная кузня!',
  }),
  210: plan(210, 'Сердце кузни', {
    chain: 5,
    stone: 3,
    fog: 5,
    dark: 8,
    artifacts: 2,
    locks: [2, 2],
    keys: 2,
    breaks: ['lock'],
    drop: true,
    light: true,
    collect: [{ color: 3, count: 10 }],
    tip: 'Кристальный храм уже близко!',
  }),
  240: plan(240, 'Сердце храма', {
    ice: 6,
    chain: 5,
    stone: 3,
    fog: 5,
    dark: 10,
    artifacts: 2,
    portals: 2,
    belts: 1,
    breaks: ['stone'],
    drop: true,
    light: true,
    collect: [{ color: 4, count: 12 }],
    tip: 'Парящие руины открывают путь.',
  }),
  270: plan(270, 'Сердце руин', {
    ice: 5,
    crate: 4,
    vine: 4,
    fog: 6,
    dark: 10,
    artifacts: 3,
    belts: 1,
    locks: [2, 2],
    keys: 2,
    breaks: ['lock'],
    drop: true,
    light: true,
    collect: [{ color: 5, count: 12 }],
    tip: 'Впереди Сердце Эфира!',
  }),
  300: plan(300, 'Сердце Эфира', {
    ice: 6,
    chain: 5,
    stone: 4,
    crate: 4,
    fog: 6,
    dark: 10,
    artifacts: 3,
    portals: 2,
    belts: 1,
    locks: [2, 2],
    keys: 2,
    breaks: ['lock'],
    drop: true,
    light: true,
    collect: [{ color: 0, count: 12 }],
    tip: 'Ты прошёл все 300 уровней и вернул свет Эфиру!',
  }),
};

function latePlans(): LevelPlan[] {
  const out: LevelPlan[] = [];
  for (const island of [3, 4, 5, 6, 7, 8, 9, 10]) {
    const names = LATE_NAMES[island] ?? [];
    for (let i = 0; i < LEVELS_PER_ISLAND; i++) {
      const id = (island - 1) * LEVELS_PER_ISLAND + i + 1;
      if (LATE_FINALES[id]) continue;
      const name = names[i] ?? `Остров ${island} · уровень ${i + 1}`;
      const p = synthesizeLate(id, name);
      const tip = LATE_TIPS[id];
      if (tip) p.tip = tip;
      out.push(p);
    }
  }
  return out;
}

export const CAMPAIGN: LevelPlan[] = [...CORE_CAMPAIGN, ...latePlans(), ...Object.values(LATE_FINALES)].sort((a, b) => a.id - b.id);

export const CAMPAIGN_BY_ID: Map<number, LevelPlan> = new Map(CAMPAIGN.map((p) => [p.id, p]));
