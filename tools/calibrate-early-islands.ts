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
import type { LevelDef } from '../src/core/types';
import { LEVELS } from '../src/core/levels';

/**
 * Калибровка лимитов ходов островов 1–10 (уровни 1–300) под коридор
 * 65–75% побед бота. Цели НЕ трогаем: первые главы — обучение и сюжет,
 * там мягкость уместна; меняем только число ходов. Траектория бота не
 * зависит от лимита, поэтому каждый прогон записывает номер хода
 * завершения цели, и доля побед считается для любого лимита.
 * Результат: src/core/calibratedEarlyMoves.ts.
 */

const RUNS = Number(process.env.CAL_RUNS ?? 60);
const MAX_MOVES = 45;
const SKILL = 0.85;
const TARGET = 0.7;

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

const levels = LEVELS.filter((l) => l.id >= 1 && l.id <= 300).sort((a, b) => a.id - b.id);
const table: Record<number, number> = {};
let changed = 0;
let outOfBand = 0;

for (const [pos, level] of levels.entries()) {
  const completions = completionMoves(level, RUNS);
  let best = { limit: 5, rate: winRateAt(completions, 5) };
  for (let limit = 5; limit <= 35; limit++) {
    const rate = winRateAt(completions, limit);
    if (Math.abs(rate - TARGET) < Math.abs(best.rate - TARGET)) best = { limit, rate };
  }
  table[level.id] = best.limit;
  if (best.limit !== level.moves) changed++;
  if (best.rate < 0.6 || best.rate > 0.8) {
    outOfBand++;
    console.log(`  вне коридора #${level.id}: ${(best.rate * 100).toFixed(0)}% при лимите ${best.limit} (было ${level.moves})`);
  }
  if ((pos + 1) % 50 === 0) console.log(`...${pos + 1}/${levels.length}`);
}

const src = `/** Лимиты ходов для уровней 1–300 (острова 1–10), подобранные симуляцией бота (skill 0.85, ${RUNS} прогонов):
 *  выбран лимит с долей побед бота, ближайшей к 70%. Цели уровней не менялись.
 *  Сгенерировано инструментом tools/calibrate-early-islands.ts. */
export const CALIBRATED_EARLY_MOVES: Record<number, number> = {
${levels.map((l) => `  ${l.id}: ${table[l.id]},`).join('\n')}
};
`;

const { writeFileSync } = await import('node:fs');
writeFileSync('src/core/calibratedEarlyMoves.ts', src, 'utf8');
console.log(`Готово: ${levels.length} уровней, изменено лимитов: ${changed}, вне коридора 60–80%: ${outOfBand}`);

let inBand = 0;
for (const level of levels) {
  const tuned: LevelDef = { ...level, moves: table[level.id]! };
  const result = simulateLevel(tuned, 60, SKILL);
  if (result.winRate >= 0.6 && result.winRate <= 0.8) inBand++;
}
console.log(`Контроль (60 прогонов): в коридоре 60–80% — ${inBand}/${levels.length}`);
