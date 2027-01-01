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

/**
 * Точечная донастройка уровней 401–1500, оставшихся вне коридора после
 * основной калибровки. Причины: бот почти не выполняет цели break на
 * heat/mirror (heat снимается только каскадами от взрывов, mirror —
 * только прямым совпадением в клетку). Стратегия на уровень:
 *  - winRate(26) < 60%: такие break-цели заменяются на collect того же
 *    «смысла» (цвет 0..5 по кругу от id) с умеренным счётом, затем цели
 *    смягчаются ×0.85 до двух раз;
 *  - winRate(8) > 80%: collect/score ужесточаются ×1.2;
 *  - затем лимит 8..26 ближайший к 70% (200 прогонов для финального выбора).
 * Переписывает calibratedGoals.ts / calibratedMoves.ts целиком.
 */

const RUNS = 60;
const FINAL_RUNS = 200;
const MAX_MOVES = 40;
const SKILL = 0.85;
const TARGET = 0.7;

const levelsById = new Map(LEVELS.filter((l) => l.id >= 401).map((l) => [l.id, l]));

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

const HARD_BREAK = new Set(['heat', 'mirror', 'thorn']);
const soften = (goals: LevelGoal[]): LevelGoal[] =>
  goals.map((g) =>
    g.type === 'collect' || g.type === 'score' || g.type === 'clear' || g.type === 'light' || g.type === 'combo'
      ? { ...g, count: Math.max(1, Math.floor(g.count * 0.85)) }
      : g.type === 'break'
        ? { ...g, count: Math.max(1, Math.floor(g.count * 0.8)) }
        : g,
  );
const harden = (goals: LevelGoal[]): LevelGoal[] =>
  goals.map((g) => (g.type === 'collect' || g.type === 'score' ? { ...g, count: Math.floor(g.count * 1.2) } : g));

function pickLimit(c: (number | null)[], lo = 8, hi = 26): { limit: number; rate: number } {
  let best = { limit: lo, rate: winRateAt(c, lo) };
  for (let limit = lo; limit <= hi; limit++) {
    const rate = winRateAt(c, limit);
    if (Math.abs(rate - TARGET) < Math.abs(best.rate - TARGET)) best = { limit, rate };
  }
  return best;
}

// 1) Находим уровни вне коридора на текущих (уже перегенерированных) JSON.
const ids = [...levelsById.keys()].sort((a, b) => a - b);
const outliers: number[] = [];
for (const id of ids) {
  const level = levelsById.get(id)!;
  const r = simulateLevel(level, RUNS, SKILL);
  if (r.winRate < 0.6 || r.winRate > 0.8) outliers.push(id);
}
console.log(`Вне коридора (60 прогонов): ${outliers.length}: ${outliers.join(', ')}`);

const movesTable: Record<number, number> = { ...CALIBRATED_MOVES };
const goalsTable: Record<number, LevelGoal[]> = { ...CALIBRATED_GOALS };

for (const id of outliers) {
  const base = levelsById.get(id)!;
  let level: LevelDef = base;
  let completions = completionMoves(level, RUNS);

  if (winRateAt(completions, 26) < 0.6) {
    // Трудные break-цели (heat/mirror/thorn) бот почти не выполняет:
    // заменяем их на сбор цвета — цель остаётся тематической, но достижимой.
    let color = id % 6;
    const replaced = level.goals.map((g) => {
      if (g.type === 'break' && HARD_BREAK.has(g.obstacle)) {
        const goal: LevelGoal = { type: 'collect', color, count: 8 };
        color = (color + 2) % 6;
        return goal;
      }
      return g;
    });
    // Дублей collect одного цвета быть не должно.
    const seen = new Set<string>();
    const deduped = replaced.filter((g) => {
      const key = g.type === 'collect' ? `c${g.color}` : JSON.stringify(g);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    level = { ...level, goals: deduped };
    completions = completionMoves(level, RUNS);
    for (let attempt = 0; attempt < 2 && winRateAt(completions, 26) < 0.6; attempt++) {
      level = { ...level, goals: soften(level.goals) };
      completions = completionMoves(level, RUNS);
    }
  } else if (winRateAt(completions, 8) > 0.8) {
    level = { ...level, goals: harden(level.goals) };
    completions = completionMoves(level, RUNS);
  }

  const finalCompletions = completionMoves(level, FINAL_RUNS);
  const { limit, rate } = pickLimit(finalCompletions);
  movesTable[id] = limit;
  goalsTable[id] = level.goals;
  console.log(`#${id}: ${(rate * 100).toFixed(0)}% при лимите ${limit}, цели ${JSON.stringify(level.goals)}`);
}

const { writeFileSync } = await import('node:fs');
const movesSrc = `/** Лимиты ходов для уровней 401–1500, подобранные симуляцией бота (skill 0.85, ${RUNS} прогонов):
 *  для каждого уровня выбран лимит с долей побед бота, ближайшей к 70% (целевой коридор 65–75%).
 *  Сгенерировано инструментами tools/calibrate-long-islands.ts и tools/fix-outliers.ts. */
export const CALIBRATED_MOVES: Record<number, number> = {
${ids.map((id) => `  ${id}: ${movesTable[id]},`).join('\n')}
};
`;
const goalsSrc = `import type { LevelGoal } from "./types";

/** Переопределения целей для уровней 401–1500, подобранные симуляцией бота вместе с CALIBRATED_MOVES:
 *  слишком лёгкие уровни получили повышенные цели сбора/очков, слишком трудные — смягчённые;
 *  цели break на heat/mirror/thorn, которые бот почти не выполняет, заменены целями сбора.
 *  Сгенерировано инструментами tools/calibrate-long-islands.ts и tools/fix-outliers.ts. */
export const CALIBRATED_GOALS: Record<number, LevelGoal[]> = {
${Object.keys(goalsTable)
  .map(Number)
  .sort((a, b) => a - b)
  .map((id) => `  ${id}: ${JSON.stringify(goalsTable[id]!)},`)
  .join('\n')}
};
`;
writeFileSync('src/core/calibratedMoves.ts', movesSrc, 'utf8');
writeFileSync('src/core/calibratedGoals.ts', goalsSrc, 'utf8');
console.log(`Таблицы обновлены. Точечных правок: ${outliers.length}`);
