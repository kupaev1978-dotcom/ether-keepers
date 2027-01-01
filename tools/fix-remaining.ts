import { writeFileSync } from 'node:fs';
import { Board } from '../src/core/board';
import { pickBotMove, simulateLevel } from '../src/core/bot';
import { addResultToProgress, emptyProgress, goalNeeds, goalsComplete } from '../src/core/goals';
import {
  clearedCellsFromResult,
  createReflectionState,
  enterReflection,
  leaveReflection,
  lightReflectionRunes,
  reflectionBoardFor,
  reflectionReady,
  tickReflectionMove,
  type ReflectionLayer,
} from '../src/core/reflection';
import { createRng } from '../src/core/rng';
import type { LevelDef, LevelGoal } from '../src/core/types';
import { LEVELS } from '../src/core/levels';
import { CALIBRATED_GOALS } from '../src/core/calibratedGoals';
import { CALIBRATED_MOVES } from '../src/core/calibratedMoves';
import { CALIBRATED_EARLY_MOVES } from '../src/core/calibratedEarlyMoves';

/**
 * Хирургическая правка оставшихся уровней ниже 50% после пересчёта
 * balance.json. Причины по данным поля:
 *  - цель break требует вид блокера, которого нет на поле (706: vine при
 *    lock+thorn; 1195: stone при mirror) — цель заменяется на break того
 *    вида, что реально стоит, либо на collect;
 *  - drop-артефакт на поле с дырой/порталами бот почти не доводит (546,
 *    873, 1027, 1228, 1449) — drop заменяется на collect;
 *  - ранние уровни 1–10 с тяжёлыми light/lock/drop комбинациями —
 *    счётчики смягчаются (light ×0.6, lock-break ×0.5 с полом 1,
 *    collect ×0.85), лимит подбирается заново в диапазоне до 50.
 * Финальный выбор лимита — по 200 прогонам, цель ~70%.
 * Записывает: правки в levels.json (1–300), таблицы calibrated*.
 */

const SKILL = 0.85;
const TARGET = 0.7;
const RUNS = 60;
const FINAL_RUNS = 200;
const MAX_MOVES = 50;

const levelsById = new Map(LEVELS.map((l) => [l.id, l]));

function completionMoves(level: LevelDef, runs: number): (number | null)[] {
  const out: (number | null)[] = [];
  for (let run = 0; run < runs; run++) {
    const realBoard = Board.fromLevel(level);
    const reflDef = level.reflection;
    const reflBoard = reflectionBoardFor(level);
    const reflState = createReflectionState(reflDef);
    const rng = createRng(level.seed * 7919 + run * 104729 + 17);
    const progress = emptyProgress(realBoard.colors);
    const syncGoals = (): void => {
      const needs = goalNeeds(level.goals, progress);
      realBoard.setGoalNeeds(needs);
      reflBoard?.setGoalNeeds(needs);
    };
    syncGoals();
    let board = realBoard;
    let layer: ReflectionLayer = 'real';
    let completed: number | null = null;
    for (let moveNo = 1; moveNo <= MAX_MOVES; moveNo++) {
      if (reflDef && reflState && reflBoard && reflectionReady(reflState)) {
        enterReflection(reflState, reflDef);
        layer = 'reflection';
        board = reflBoard;
      }
      const move = pickBotMove(board, rng, SKILL);
      if (!move) {
        if (layer === 'reflection' && reflDef && reflState) {
          leaveReflection(reflState, reflDef);
          layer = 'real';
          board = realBoard;
          continue;
        }
        break;
      }
      const res = board.applySwap(move.a, move.b);
      if (!res) break;
      addResultToProgress(progress, res);
      if (reflDef && reflState && reflBoard) {
        const light = lightReflectionRunes(reflState, reflDef, board.width, layer, clearedCellsFromResult(res));
        if (light.rescuedNow) progress.rescued += 1;
        const tick = tickReflectionMove(reflState, reflDef, layer);
        if (tick.returned) {
          layer = 'real';
          board = realBoard;
        }
      }
      syncGoals();
      if (goalsComplete(level.goals, progress)) {
        completed = moveNo;
        break;
      }
    }
    out.push(completed);
  }
  return out;
}

const winRateAt = (c: (number | null)[], limit: number): number =>
  c.filter((x) => x !== null && x <= limit).length / c.length;

function pickLimit(c: (number | null)[], lo: number, hi: number): { limit: number; rate: number } {
  let best = { limit: lo, rate: winRateAt(c, lo) };
  for (let limit = lo; limit <= hi; limit++) {
    const rate = winRateAt(c, limit);
    if (Math.abs(rate - TARGET) < Math.abs(best.rate - TARGET)) best = { limit, rate };
  }
  return best;
}

function availableBlockerKinds(level: LevelDef): Set<string> {
  const kinds = new Set<string>();
  for (const b of level.layout?.blockers ?? []) kinds.add(b.kind);
  if (level.layout?.ice?.length) kinds.add('ice');
  if (level.layout?.fog?.length) kinds.add('fog');
  if (level.layout?.chains?.length) kinds.add('chain');
  if (level.layout?.heat?.length) kinds.add('heat');
  return kinds;
}

function fixGoals(level: LevelDef): LevelGoal[] {
  const avail = availableBlockerKinds(level);
  const early = level.id <= 300;
  let color = (level.id + 1) % 6;
  const out: LevelGoal[] = [];
  for (const g of level.goals) {
    if (g.type === 'break' && !avail.has(g.obstacle)) {
      // Вид отсутствует на поле: берём реально стоящий блокер, иначе collect.
      const real = [...avail].find((k) => (level.layout?.blockers ?? []).some((b) => b.kind === k));
      if (real) out.push({ type: 'break', obstacle: real as LevelGoal extends never ? never : never, count: 1 } as LevelGoal);
      else {
        out.push({ type: 'collect', color, count: 8 });
        color = (color + 2) % 6;
      }
      continue;
    }
    if (g.type === 'drop' && level.id >= 401) {
      out.push({ type: 'collect', color, count: 8 });
      color = (color + 2) % 6;
      continue;
    }
    if (early && g.type === 'light') {
      out.push({ ...g, count: Math.max(1, Math.floor(g.count * 0.6)) });
      continue;
    }
    if (early && g.type === 'break' && g.obstacle === 'lock') {
      out.push({ ...g, count: Math.max(1, Math.floor(g.count * 0.5)) });
      continue;
    }
    if (early && g.type === 'collect') {
      out.push({ ...g, count: Math.max(1, Math.floor(g.count * 0.85)) });
      continue;
    }
    out.push(g);
  }
  // Дублей collect одного цвета быть не должно.
  const seen = new Set<string>();
  return out.filter((g) => {
    const key = g.type === 'collect' ? `c${g.color}` : JSON.stringify(g);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

const TARGET_IDS = [88, 120, 128, 148, 220, 270, 276, 300, 546, 706, 873, 943, 1027, 1195, 1228, 1449, 1496];
const movesTable: Record<number, number> = { ...CALIBRATED_MOVES };
const earlyTable: Record<number, number> = { ...CALIBRATED_EARLY_MOVES };
const goalsTable: Record<number, LevelGoal[]> = { ...CALIBRATED_GOALS };
const earlyLevelFixes = new Map<number, { moves: number; goals: LevelGoal[] }>();

for (const id of TARGET_IDS) {
  const base = levelsById.get(id)!;
  const lo = id <= 300 ? 8 : 8;
  const hi = id <= 300 ? 50 : 26;
  let level: LevelDef = { ...base, goals: fixGoals(base) };
  let completions = completionMoves(level, RUNS);
  // До двух дополнительных смягчений, если даже щедрый лимит ниже 60%.
  for (let attempt = 0; attempt < 2 && winRateAt(completions, hi) < 0.6; attempt++) {
    level = {
      ...level,
      goals: level.goals.map((g) =>
        g.type === 'collect' || g.type === 'score' || g.type === 'clear' || g.type === 'light' || g.type === 'combo'
          ? { ...g, count: Math.max(1, Math.floor(g.count * 0.8)) }
          : g.type === 'break'
            ? { ...g, count: Math.max(1, Math.floor(g.count * 0.75)) }
            : g,
      ),
    };
    completions = completionMoves(level, RUNS);
  }
  const final = completionMoves(level, FINAL_RUNS);
  const { limit, rate } = pickLimit(final, lo, hi);
  console.log(`#${id}: ${(rate * 100).toFixed(0)}% при лимите ${limit}, цели ${JSON.stringify(level.goals)}`);
  if (id <= 300) {
    earlyTable[id] = limit;
    earlyLevelFixes.set(id, { moves: limit, goals: level.goals });
  } else {
    movesTable[id] = limit;
    goalsTable[id] = level.goals;
  }
}

const { readFileSync } = await import('node:fs');
// levels.json: применяем правки ранних уровней напрямую.
const raw = JSON.parse(readFileSync('src/data/levels.json', 'utf8')) as { levels: LevelDef[] };
for (const lv of raw.levels) {
  const fix = earlyLevelFixes.get(lv.id);
  if (fix) {
    lv.moves = fix.moves;
    lv.goals = fix.goals;
  }
}
writeFileSync('src/data/levels.json', `${JSON.stringify(raw, null, 2)}\n`, 'utf8');

const allIds = [...levelsById.keys()].filter((i) => i >= 401).sort((a, b) => a - b);
writeFileSync(
  'src/core/calibratedMoves.ts',
  `/** Лимиты ходов для уровней 401–1500, подобранные симуляцией бота (skill 0.85, ${RUNS} прогонов):
 *  для каждого уровня выбран лимит с долей побед бота, ближайшей к 70% (целевой коридор 65–75%).
 *  Сгенерировано инструментами tools/calibrate-long-islands.ts, tools/fix-outliers.ts и tools/fix-remaining.ts. */
export const CALIBRATED_MOVES: Record<number, number> = {
${allIds.map((id) => `  ${id}: ${movesTable[id]},`).join('\n')}
};
`,
  'utf8',
);
writeFileSync(
  'src/core/calibratedGoals.ts',
  `import type { LevelGoal } from "./types";

/** Переопределения целей для уровней 401–1500, подобранные симуляцией бота вместе с CALIBRATED_MOVES:
 *  слишком лёгкие уровни получили повышенные цели сбора/очков, слишком трудные — смягчённые;
 *  цели break на отсутствующие на поле виды и недостижимые drop заменены достижимыми целями.
 *  Сгенерировано инструментами tools/calibrate-long-islands.ts, tools/fix-outliers.ts и tools/fix-remaining.ts. */
export const CALIBRATED_GOALS: Record<number, LevelGoal[]> = {
${Object.keys(goalsTable)
  .map(Number)
  .sort((a, b) => a - b)
  .map((id) => `  ${id}: ${JSON.stringify(goalsTable[id]!)},`)
  .join('\n')}
};
`,
  'utf8',
);
const earlyIds = [...levelsById.keys()].filter((i) => i >= 1 && i <= 300).sort((a, b) => a - b);
writeFileSync(
  'src/core/calibratedEarlyMoves.ts',
  `/** Лимиты ходов для уровней 1–300 (острова 1–10), подобранные симуляцией бота (skill 0.85, ${RUNS} прогонов):
 *  выбран лимит с долей побед бота, ближайшей к 70%. Цели уровней не менялись, кроме точечных
 *  смягчений уровней ниже 50% (см. tools/fix-remaining.ts).
 *  Сгенерировано инструментами tools/calibrate-early-islands.ts и tools/fix-remaining.ts. */
export const CALIBRATED_EARLY_MOVES: Record<number, number> = {
${earlyIds.map((id) => `  ${id}: ${earlyTable[id]},`).join('\n')}
};
`,
  'utf8',
);
console.log('Таблицы и levels.json обновлены.');
