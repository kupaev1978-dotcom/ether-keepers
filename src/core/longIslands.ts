import type { IslandDef } from './levels';
import { createRng, hashSeed } from './rng';
import type { BlockerKind, GravityDirection, LevelDef, LevelGoal, Pos } from './types';
import { CALIBRATED_MOVES } from './calibratedMoves';
import { CALIBRATED_GOALS } from './calibratedGoals';

/**
 * Общий генератор длинных островов 12–22.
 *
 * Раньше каждый остров собирался из 3–19 схем, а бот выигрывал почти
 * всегда с большим запасом ходов. Здесь для каждого уровня детерминированно
 * выбирается своя схема: форма поля, препятствия, цели и лимит ходов.
 * Лимит ходов намеренно близок к медиане сильного бота: уровень проходим,
 * но случайные ходы уже не доводят до победы сами.
 */

export interface LongIslandSpec {
  island: 12 | 13 | 14 | 15 | 16 | 17 | 18 | 19 | 20 | 21 | 22;
  def: IslandDef;
  startId: number;
  seedBase: number;
  names: string[];
  tip: string;
  /** Базовая сложность: сколько ходов нужно сильному игроку в начале острова. */
  baseMoves: number;
}

const p = (r: number, c: number): Pos => ({ r, c });

// Основной пул блокеров намеренно остаётся прежним (пять видов): смена
// длины пула сдвинула бы все последующие выборы RNG и прежнюю калибровку
// ходов. Новые печати этапа 3 (шип и зеркальная) ставятся отдельным
// детерминированным потоком уже после построения схемы — см. generateLongIsland.
const BLOCKERS: BlockerKind[] = ['crate', 'stone', 'vine', 'lock', 'root'];

function pickCells(rng: ReturnType<typeof createRng>, count: number, avoid: Set<string>, width = 8, height = 8): Pos[] {
  const cells: Pos[] = [];
  const used = new Set<string>(avoid);
  let guard = 0;
  while (cells.length < count && guard++ < 200) {
    const cell = p(rng.int(height), rng.int(width));
    const key = `${cell.r}:${cell.c}`;
    if (used.has(key)) continue;
    used.add(key);
    cells.push(cell);
  }
  return cells;
}

function keyOf(cell: Pos): string {
  return `${cell.r}:${cell.c}`;
}

interface Schema {
  width: number;
  height: number;
  holes: Pos[];
  blockers: { r: number; c: number; kind: BlockerKind; hp: number }[];
  ice: Pos[];
  fog: Pos[];
  dark: Pos[];
  chains: Pos[];
  keys: Pos[];
  artifacts: Pos[];
  heat: Pos[];
  shift: Pos[];
  crystal: Pos[];
  forge: Pos[];
  forgeThreshold?: number;
  gravity?: GravityDirection;
  belts: { cells: Pos[]; dir: 1 | -1 }[];
  portals: { a: Pos; b: Pos }[];
  cloudRoute?: NonNullable<LevelDef['layout']>['cloudRoute'];
  research?: LevelDef['research'];
  timeTrial?: LevelDef['timeTrial'];
}

function emptySchema(width = 8, height = 8): Schema {
  return {
    width, height, holes: [], blockers: [], ice: [], fog: [], dark: [], chains: [], keys: [],
    artifacts: [], heat: [], shift: [], crystal: [], forge: [], belts: [], portals: [],
  };
}

function buildSchema(spec: LongIslandSpec, index: number, rng: ReturnType<typeof createRng>): Schema {
  const island = spec.island;
  const tier = Math.min(3, Math.floor(index / 25)); // 0..3 внутри острова
  const schema = emptySchema();
  const avoid = new Set<string>();

  const addBlockers = (count: number, kinds: BlockerKind[]) => {
    const cells = pickCells(rng, count, avoid);
    for (const cell of cells) {
      avoid.add(keyOf(cell));
      schema.blockers.push({ ...cell, kind: kinds[rng.int(kinds.length)]!, hp: rng.next() < 0.3 && tier >= 2 ? 2 : 1 });
    }
  };
  const addCells = (list: Pos[], count: number) => {
    const cells = pickCells(rng, count, avoid);
    for (const cell of cells) { avoid.add(keyOf(cell)); list.push(cell); }
  };

  // Тема острова задаёт обязательный механизм, остальные схемы — разнообразие.
  if (island === 12) {
    // Маршрут света: тёмная цепочка и конвейер по ней, но маршрут каждый раз свой.
    const row = 1 + rng.int(6);
    const col = rng.int(5);
    const dir: 1 | -1 = rng.next() < 0.5 ? 1 : -1;
    const route = [p(row, col), p(row, col + 1), p(row, Math.min(7, col + 2)), p(Math.min(7, row + 1), Math.min(7, col + 2))];
    schema.dark.push(...route);
    for (const cell of route) avoid.add(keyOf(cell));
    schema.belts.push({ cells: route, dir });
    if (tier >= 1) addCells(schema.fog, 1 + rng.int(2));
    if (tier >= 2) addCells(schema.ice, 1);
    if (index % 6 === 5) addCells(schema.artifacts, 1);
  } else if (island === 13) {
    addCells(schema.shift, 2 + tier);
    const r = 1 + rng.int(6);
    const route = [p(r, 1), p(r, 2), p(Math.min(7, r + 1), 2), p(Math.min(7, r + 1), 1)];
    for (const cell of route) avoid.add(keyOf(cell));
    schema.belts.push({ cells: route, dir: rng.next() < 0.5 ? 1 : -1 });
    if (tier >= 1) addCells(schema.holes, 1);
    if (tier >= 2) addCells(schema.ice, 1 + rng.int(2));
    if (index % 7 === 6) addBlockers(1, ['crate', 'stone']);
  } else if (island === 14) {
    addCells(schema.crystal, 2 + tier);
    if (tier >= 1) addCells(schema.heat, 1 + rng.int(2));
    if (tier >= 2) addBlockers(1 + rng.int(2), ['stone', 'crate']);
    if (index % 6 === 5) addCells(schema.artifacts, 1);
  } else if (island === 15) {
    addCells(schema.forge, 2 + tier);
    schema.forgeThreshold = 2 + rng.int(3);
    if (tier >= 1) addCells(schema.heat, 1);
    if (tier >= 2) addBlockers(1 + rng.int(2), ['stone', 'vine', 'root']);
    if (index % 6 === 5) addCells(schema.keys, 1);
  } else if (island === 16) {
    const dirs: GravityDirection[] = ['down', 'left', 'right', 'up'];
    schema.gravity = dirs[rng.int(4)]!;
    // Направленная гравитация поворачивает только сетку фишек: неподвижные
    // блокеры и дыры тематического слоя при повороте «зависли» бы и сломали
    // инвариант доски, поэтому при гравитации не вниз их не ставим.
    const directional = schema.gravity !== 'down';
    if (tier >= 1) addCells(schema.fog, 1 + rng.int(2));
    if (tier >= 2 && !directional) addBlockers(1, ['crate', 'stone', 'vine']);
    if (index % 8 === 7 && !directional) addCells(schema.holes, 2);
  } else if (island >= 17 && island <= 19) {
    const startA = 1 + rng.int(2);
    const pathA = [p(1, startA), p(2, startA + 1), p(3, startA + 2), p(4, startA + 2), p(5, startA + 1)];
    const pathB = [p(1, 7 - startA), p(2, 6 - startA), p(3, 5 - startA), p(4, 5 - startA), p(5, 6 - startA)];
    const resident = island === 17 ? 'Аэла' : island === 18 ? 'Орин' : 'Нива';
    schema.cloudRoute = {
      pathLength: 3 + rng.int(3),
      destroyEvery: 3 + rng.int(3),
      restoreEvery: 2 + rng.int(3),
      paths: [pathA, pathB],
      encounters: [{ id: `${resident}-${index}`, resident, hint: 'Встречу можно пропустить — победа останется доступной.', afterTurn: 3 + rng.int(5) }],
    };
    if (tier >= 1) addCells(schema.fog, 1 + rng.int(2));
    if (tier >= 2) addBlockers(1, ['crate', 'vine', 'stone']);
    if (index % 7 === 6) addCells(schema.holes, 1);
  } else {
    // 20–22: жилы, лифты и безопасные точки в разных местах каждый уровень.
    const hidden = pickCells(rng, 12, avoid);
    for (const cell of hidden) avoid.add(keyOf(cell));
    const mines = pickCells(rng, 2, avoid);
    for (const cell of mines) avoid.add(keyOf(cell));
    const elevators = pickCells(rng, 2, avoid);
    for (const cell of elevators) avoid.add(keyOf(cell));
    const safePoints = pickCells(rng, 2, avoid);
    for (const cell of safePoints) avoid.add(keyOf(cell));
    addCells(schema.crystal, 1);
    addCells(schema.forge, 1);
    schema.forgeThreshold = 3;
    if (tier >= 1) addCells(schema.fog, 1);
    if (tier >= 2) addBlockers(1, ['stone', 'crate', 'root']);
    schema.research = {
      hidden, mines, elevators, safePoints,
      required: 6 + rng.int(4),
      revealEvery: 2 + rng.int(3),
      safePointEvery: 4 + rng.int(3),
      elevatorEvery: 6 + rng.int(4),
      revealReason: 'Кристальный резонанс осветил участок, которого коснулся ваш ход.',
    };
  }

  // Общие слои разнообразия поверх темы острова.
  // Направленная гравитация в Board реализована ротацией сетки: блокеры и
  // дыры при этом не переносятся вместе с фишками, поэтому на уровнях с
  // гравитацией неподвижные препятствия не ставим (проверено тестом board).
  const hasGravity = schema.gravity !== undefined && schema.gravity !== 'down';
  const roll = rng.next();
  if (roll < 0.18) addCells(schema.chains, 1 + rng.int(2));
  else if (roll < 0.34) addCells(schema.ice, 1 + rng.int(2));
  else if (roll < 0.48) addCells(schema.fog, 1 + rng.int(2));
  else if (roll < 0.6 && !hasGravity) addBlockers(1 + rng.int(2), BLOCKERS);
  else if (roll < 0.7 && tier >= 1) addCells(schema.heat, 1 + rng.int(2));
  else if (roll < 0.78 && tier >= 2) addCells(schema.dark, 2 + rng.int(2));
  // Артефакты — тоже неподвижный слой доски: при направленной гравитации
  // сетка поворачивается, а артефакт остался бы под фишкой (ломает инвариант).
  else if (roll < 0.86 && tier >= 1 && !hasGravity) addCells(schema.artifacts, 1);
  else if (roll < 0.92 && tier >= 2) addCells(schema.keys, 1);

  if (index % 9 === 8 && !hasGravity) {
    const a = pickCells(rng, 1, avoid)[0]!;
    avoid.add(keyOf(a));
    const b = pickCells(rng, 1, avoid)[0]!;
    avoid.add(keyOf(b));
    schema.portals.push({ a, b });
  }
  if (index % 11 === 10 && schema.holes.length === 0 && !hasGravity) addCells(schema.holes, 1 + rng.int(2));

  return schema;
}

function goalsFor(spec: LongIslandSpec, index: number, rng: ReturnType<typeof createRng>, schema: Schema): LevelGoal[] {
  const island = spec.island;
  const tier = Math.floor(index / 25);
  const goals: LevelGoal[] = [];
  const primaryColor = rng.int(6);
  const collectCount = 12 + tier * 2 + rng.int(5) + Math.floor(index / 25);
  goals.push({ type: 'collect', color: primaryColor, count: collectCount });
  if (rng.next() < 0.55) goals.push({ type: 'collect', color: (primaryColor + 1 + rng.int(5)) % 6, count: 6 + tier + rng.int(4) });

  const extras: LevelGoal[] = [];
  if (schema.ice.length) extras.push({ type: 'break', obstacle: 'ice', count: Math.min(schema.ice.length, 1 + rng.int(2)) });
  if (schema.fog.length) extras.push({ type: 'break', obstacle: 'fog', count: Math.min(schema.fog.length, 1 + rng.int(2)) });
  if (schema.dark.length) extras.push({ type: 'light', count: Math.min(schema.dark.length, 2 + rng.int(2)) });
  if (schema.chains.length) extras.push({ type: 'break', obstacle: 'chain', count: Math.min(schema.chains.length, 1 + rng.int(2)) });
  if (schema.heat.length) extras.push({ type: 'break', obstacle: 'heat', count: Math.min(schema.heat.length, 1 + rng.int(2)) });
  for (const b of schema.blockers) extras.push({ type: 'break', obstacle: b.kind, count: 1 });
  if (schema.artifacts.length) extras.push({ type: 'drop', count: schema.artifacts.length });
  extras.push({ type: 'score', count: 1400 + index * 16 + rng.int(500) });
  if (index % 4 === 3) extras.push({ type: 'combo', count: 1 + (index % 8 === 7 ? 1 : 0) });
  // «Уничтожить объекты» считает только разбитые препятствия (не фишки),
  // поэтому цель обязана помещаться в фактическое число препятствий на поле.
  const obstacleTotal =
    schema.blockers.reduce((s, b) => s + b.hp, 0) + schema.ice.length + schema.fog.length +
    schema.dark.length + schema.chains.length + schema.heat.length;
  if (index % 5 === 4 && obstacleTotal >= 4) {
    // Тест кампании требует clear <= ceil(objects * 0.6): цель обязана
    // помещаться в 60% фактических препятствий, а не в их полное число.
    const clearLimit = Math.max(1, Math.ceil(obstacleTotal * 0.6));
    extras.push({ type: 'clear', count: Math.max(1, Math.min(clearLimit, 3 + rng.int(3) + tier)) });
  }

  // Не больше двух целей в начале острова и трёх позже: иначе уровень
  // превращается в проверку терпения, а не маршрута. Остров 12 держит
  // цель света (свой тематический минимум), даже если это четвёртая цель.
  const wanted = index < 20 ? 2 : 3;
  while (goals.length < wanted && extras.length) {
    const pick = extras.splice(rng.int(extras.length), 1)[0]!;
    if (!goals.some((g) => JSON.stringify(g) === JSON.stringify(pick))) goals.push(pick);
  }
  if (island === 12 && !goals.some((g) => g.type === 'light')) {
    const lightGoal: LevelGoal = { type: 'light', count: Math.min(schema.dark.length, 3) };
    if (goals.length >= 3) goals[goals.length - 1] = lightGoal;
    else goals.push(lightGoal);
  }
  return goals;
}

function movesFor(spec: LongIslandSpec, index: number, rng: ReturnType<typeof createRng>, goals: LevelGoal[]): number {
  // Калибровка под бота (skill 0.85): лимит должен быть близок к медиане
  // победных ходов сильного бота, а не к потолку 30. Целевая доля побед
  // бота — 65–75%: запас над медианой даёт выигрыш примерно в 2/3–3/4 партий.
  let moves = spec.baseMoves + Math.floor(index / 18) + rng.int(3);
  for (const g of goals) {
    if (g.type === 'collect') moves += Math.ceil(g.count / 12);
    else if (g.type === 'score') moves += 1;
    else if (g.type === 'break' || g.type === 'light' || g.type === 'drop') moves += 1;
    else if (g.type === 'combo') moves += 2;
    else if (g.type === 'clear') moves += 1;
  }
  if (index === 99) moves += 4;
  // Замер бота: медиана побед на щедрых лимитах — 7–15 ходов, поэтому
  // прежняя база 13–16 давала почти 100% побед. Срезаем базу на 6:
  // лимит оказывается на 1–3 хода выше медианы, что и даёт целевые 65–75%.
  return Math.max(10, Math.min(26, moves - 6));
}

/** Лимит ходов уровня: калибровочная таблица бота (65–75% побед), иначе формульный запасной вариант. */
function movesForLevel(spec: LongIslandSpec, index: number, rng: ReturnType<typeof createRng>, goals: LevelGoal[]): number {
  const calibrated = CALIBRATED_MOVES[spec.startId + index];
  if (calibrated !== undefined) return calibrated;
  return movesFor(spec, index, rng, goals);
}

export function generateLongIsland(spec: LongIslandSpec): LevelDef[] {
  return Array.from({ length: 100 }, (_, index) => {
    const id = spec.startId + index;
    const rng = createRng(hashSeed(`long-island-${spec.island}`, id, spec.seedBase));
    const schema = buildSchema(spec, index, rng);
    // Этап 3: новые печати шипа и зеркальной печати. Ставятся отдельным
    // потоком RNG (не трогая основной), заменяя вид существующего блокера
    // на части поздних уровней (острова 14+), поэтому прежняя калибровка
    // ходов и целей остальных уровней не сдвигается. Уровни с направленной
    // гравитацией блокеров не получают в принципе — там заменять нечего.
    if (spec.island >= 14 && schema.blockers.length > 0) {
      const sealRng = createRng(hashSeed('stage3-seals', spec.island, id));
      const targetCount = sealRng.next() < 0.4 ? 1 : 0;
      for (let i = 0; i < targetCount; i++) {
        const blocker = schema.blockers[sealRng.int(schema.blockers.length)]!;
        blocker.kind = sealRng.next() < 0.5 ? 'thorn' : 'mirror';
        blocker.hp = 1;
      }
    }
    const goals = CALIBRATED_GOALS[id] ?? goalsFor(spec, index, rng, schema);
    const level: LevelDef = {
      id,
      island: spec.island,
      // Уникальное имя на каждый уровень (тест кампании требует 1500 разных):
      // тематическое название из списка острова + порядковый номер.
      name: `${spec.names[index % spec.names.length]!} ${index + 1}`,
      width: schema.width,
      height: schema.height,
      moves: movesForLevel(spec, index, rng, goals),
      colors: 6,
      seed: spec.seedBase + id,
      goals,
      tip: spec.tip,
    };
    const layout: NonNullable<LevelDef['layout']> = {};
    if (schema.holes.length) layout.holes = schema.holes;
    if (schema.blockers.length) layout.blockers = schema.blockers;
    if (schema.ice.length) layout.ice = schema.ice.map((cell) => ({ ...cell, hp: rng.next() < 0.25 ? 2 : 1 }));
    if (schema.fog.length) layout.fog = schema.fog;
    if (schema.dark.length) layout.dark = schema.dark;
    if (schema.chains.length) layout.chains = schema.chains;
    if (schema.keys.length) layout.keys = schema.keys;
    if (schema.artifacts.length) layout.artifacts = schema.artifacts;
    if (schema.heat.length) layout.heat = schema.heat;
    if (schema.shift.length) layout.shift = schema.shift;
    if (schema.crystal.length) layout.crystal = schema.crystal;
    if (schema.forge.length) layout.forge = schema.forge;
    if (schema.forgeThreshold) layout.forgeThreshold = schema.forgeThreshold;
    if (schema.gravity) layout.gravity = schema.gravity;
    if (schema.belts.length) layout.belts = schema.belts;
    if (schema.portals.length) layout.portals = schema.portals;
    if (schema.cloudRoute) layout.cloudRoute = schema.cloudRoute;
    if (Object.keys(layout).length) level.layout = layout;
    if (schema.research) level.research = schema.research;
    if (spec.island === 16 && index < 10) {
      level.timeTrial = {
        seconds: 45 - Math.floor(index / 4) * 3,
        capSeconds: 60,
        timeBonuses: { triple: 1, rocket: 3, bomb: 4, helper: 3, sphere: 5, bundle: 5, cascade: [2, 4] },
      };
    }
    return level;
  });
}
