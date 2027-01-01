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

/**
 * Перекалибровка островов 12–22 после правок генератора (остров 16 без
 * блокеров/дыр при направленной гравитации, новые печати thorn/mirror
 * отдельным потоком RNG).
 *
 * Траектория бота не зависит от лимита ходов, поэтому каждый прогон
 * записывает номер хода завершения цели: по этим данным доля побед
 * считается для любого лимита. Стратегия:
 *  - если даже при щедром лимите (26) бот выигрывает <60% — цели смягчаются
 *    (collect/score/clear/light/combo ×0.8, break ×0.75 с полом 1) и замер
 *    повторяется (до двух смягчений);
 *  - если при лимите 8 бот выигрывает >80% — цели ужесточаются
 *    (collect/score ×1.35);
 *  - затем выбирается лимит 8..26 с долей побед, ближайшей к 70%.
 * На выходе переписываются src/core/calibratedMoves.ts и
 * src/core/calibratedGoals.ts (только отличия от формульных целей
 * генератора не хранятся — здесь сохраняются полные цели уровней,
 * у которых они изменились относительно текущих JSON).
 */

const RUNS = Number(process.env.CAL_RUNS ?? 60);
const MAX_MOVES = 40;
const SKILL = 0.85;
const TARGET = 0.7;

const currentLevels = new Map(LEVELS.filter((l) => l.id >= 401).map((l) => [l.id, l]));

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

const winRateAt = (completions: (number | null)[], limit: number): number =>
  completions.filter((c) => c !== null && c <= limit).length / completions.length;

function softenGoals(goals: LevelGoal[]): LevelGoal[] {
  return goals.map((g) => {
    switch (g.type) {
      case 'collect':
      case 'score':
        return { ...g, count: Math.max(1, Math.floor(g.count * 0.8)) };
      case 'clear':
      case 'light':
      case 'combo':
        return { ...g, count: Math.max(1, Math.floor(g.count * 0.8)) };
      case 'break':
        return { ...g, count: Math.max(1, Math.floor(g.count * 0.75)) };
      case 'drop':
        return g;
      default:
        return g;
    }
  });
}

function hardenGoals(goals: LevelGoal[]): LevelGoal[] {
  return goals.map((g) =>
    g.type === 'collect' || g.type === 'score' ? { ...g, count: Math.floor(g.count * 1.35) } : g,
  );
}

function pickLimit(completions: (number | null)[]): { limit: number; rate: number } {
  let best = { limit: 8, rate: winRateAt(completions, 8) };
  for (let limit = 8; limit <= 26; limit++) {
    const rate = winRateAt(completions, limit);
    if (Math.abs(rate - TARGET) < Math.abs(best.rate - TARGET)) best = { limit, rate };
  }
  return best;
}

const ids = [...currentLevels.keys()].sort((a, b) => a - b);
const movesTable: Record<number, number> = {};
const goalsTable: Record<number, LevelGoal[]> = {};
let changed = 0;
let outOfBand = 0;

for (const [pos, id] of ids.entries()) {
  const base = currentLevels.get(id)!;
  let level: LevelDef = base;
  let completions = completionMoves(level, RUNS);

  // Слишком легко даже при минимальном лимите — ужесточить цели один раз.
  if (winRateAt(completions, 8) > 0.8) {
    level = { ...level, goals: hardenGoals(level.goals) };
    completions = completionMoves(level, RUNS);
  }
  // Слишком трудно даже при щедром лимите — смягчить цели (до двух раз).
  for (let attempt = 0; attempt < 2 && winRateAt(completions, 26) < 0.6; attempt++) {
    level = { ...level, goals: softenGoals(level.goals) };
    completions = completionMoves(level, RUNS);
  }

  const { limit, rate } = pickLimit(completions);
  movesTable[id] = limit;
  if (JSON.stringify(level.goals) !== JSON.stringify(base.goals)) {
    goalsTable[id] = level.goals;
    changed++;
  }
  if (rate < 0.6 || rate > 0.8) {
    outOfBand++;
    console.log(`  вне коридора #${id}: ${(rate * 100).toFixed(0)}% при лимите ${limit}, цели ${JSON.stringify(level.goals)}`);
  }
  if ((pos + 1) % 100 === 0) console.log(`...${pos + 1}/${ids.length}`);
}

const fmtGoals = (goals: LevelGoal[]): string => JSON.stringify(goals);

const movesSrc = `/** Лимиты ходов для уровней 401–1500, подобранные симуляцией бота (skill 0.85, ${RUNS} прогонов):
 *  для каждого уровня выбран лимит с долей побед бота, ближайшей к 70% (целевой коридор 65–75%).
 *  Сгенерировано инструментом tools/calibrate-long-islands.ts. */
export const CALIBRATED_MOVES: Record<number, number> = {
${ids.map((id) => `  ${id}: ${movesTable[id]},`).join('\n')}
};
`;

const goalsSrc = `import type { LevelGoal } from "./types";

/** Переопределения целей для уровней 401–1500, подобранные симуляцией бота вместе с CALIBRATED_MOVES:
 *  слишком лёгкие уровни получили повышенные цели сбора/очков, слишком трудные — смягчённые.
 *  Сгенерировано инструментом tools/calibrate-long-islands.ts. */
export const CALIBRATED_GOALS: Record<number, LevelGoal[]> = {
${Object.keys(goalsTable)
  .map(Number)
  .sort((a, b) => a - b)
  .map((id) => `  ${id}: ${fmtGoals(goalsTable[id]!)},`)
  .join('\n')}
};
`;

const { writeFileSync } = await import('node:fs');
writeFileSync('src/core/calibratedMoves.ts', movesSrc, 'utf8');
writeFileSync('src/core/calibratedGoals.ts', goalsSrc, 'utf8');
console.log(`Готово: ${ids.length} уровней, изменено целей: ${changed}, вне коридора 60–80%: ${outOfBand}`);

// Контрольный замер финальных таблиц на тех же прогонах.
let inBand = 0;
for (const id of ids) {
  const base = currentLevels.get(id)!;
  const level: LevelDef = { ...base, goals: goalsTable[id] ?? base.goals, moves: movesTable[id]! };
  const result = simulateLevel(level, 60, SKILL);
  if (result.winRate >= 0.6 && result.winRate <= 0.8) inBand++;
}
console.log(`Контроль (60 прогонов): в коридоре 60–80% — ${inBand}/${ids.length}`);
