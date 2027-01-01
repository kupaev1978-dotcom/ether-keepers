import { writeFileSync } from 'node:fs';
import { LEVELS } from '../src/core/levels';
import { addResultToProgress, emptyProgress, goalNeeds, goalsComplete } from '../src/core/goals';
import { createRng } from '../src/core/rng';
import { pickBotMove, type BotMove } from '../src/core/bot';
import { Board } from '../src/core/board';

const RUNS = Number(process.env.SIM_RUNS ?? 200);
const SKILL = Number(process.env.SIM_SKILL ?? 0.85);
const levels = LEVELS.filter((level) => level.id >= 301 && level.id <= 330);

interface WinningRun {
  runIndex: number;
  seed: number;
  movesSpent: number;
  movesLeft: number;
  replay: BotMove[];
}

interface Row {
  id: number;
  runs: number;
  wins: number;
  winRate: number;
  minimumMoves: number | null;
  medianMoves: number | null;
  minimumWinningRun: WinningRun | null;
  avgMovesLeft: number;
  avgScore: number;
  avgMirrorsPerRun: number;
  runsWithMirror: number;
  maxMirrorsInRun: number;
  noMoveRuns: number;
  maxSteps: number;
}

function simulate(level: (typeof levels)[number]): Row {
  let wins = 0;
  let totalLeft = 0;
  let totalScore = 0;
  let totalMirrors = 0;
  let runsWithMirror = 0;
  let maxMirrorsInRun = 0;
  let noMoveRuns = 0;
  let maxSteps = 0;
  const winningMovesSpent: number[] = [];
  let minimumWinningRun: WinningRun | null = null;

  for (let run = 0; run < RUNS; run++) {
    const board = Board.fromLevel(level);
    const progress = emptyProgress(board.colors);
    const runSeed = level.seed * 7919 + run * 104729 + 17;
    const rng = createRng(runSeed);
    board.setGoalNeeds(goalNeeds(level.goals, progress));
    let movesLeft = level.moves;
    let score = 0;
    let mirrors = 0;
    let steps = 0;
    let stoppedByNoMove = false;
    const replay: BotMove[] = [];

    while (movesLeft > 0) {
      const move = pickBotMove(board, rng, SKILL);
      if (!move) {
        stoppedByNoMove = true;
        break;
      }
      const result = board.applySwap(move.a, move.b);
      if (!result) {
        stoppedByNoMove = true;
        break;
      }
      replay.push({
        a: { r: move.a.r, c: move.a.c },
        b: { r: move.b.r, c: move.b.c },
      });
      movesLeft--;
      steps++;
      score += result.points;
      mirrors += result.mirrored ?? 0;
      addResultToProgress(progress, result);
      board.setGoalNeeds(goalNeeds(level.goals, progress));
      if (goalsComplete(level.goals, progress)) {
        wins++;
        totalLeft += movesLeft;
        winningMovesSpent.push(steps);
        if (!minimumWinningRun || steps < minimumWinningRun.movesSpent) {
          minimumWinningRun = { runIndex: run, seed: runSeed, movesSpent: steps, movesLeft, replay };
        }
        score += movesLeft * 120;
        break;
      }
    }

    if (stoppedByNoMove) noMoveRuns++;
    if (mirrors > 0) runsWithMirror++;
    totalMirrors += mirrors;
    maxMirrorsInRun = Math.max(maxMirrorsInRun, mirrors);
    maxSteps = Math.max(maxSteps, steps);
    totalScore += score;
  }

  const sortedWinningMoves = [...winningMovesSpent].sort((a, b) => a - b);
  const middle = Math.floor(sortedWinningMoves.length / 2);
  const medianMoves = sortedWinningMoves.length === 0
    ? null
    : sortedWinningMoves.length % 2 === 1
      ? sortedWinningMoves[middle]!
      : (sortedWinningMoves[middle - 1]! + sortedWinningMoves[middle]!) / 2;

  return {
    id: level.id,
    runs: RUNS,
    wins,
    winRate: wins / RUNS,
    minimumMoves: sortedWinningMoves[0] ?? null,
    medianMoves,
    minimumWinningRun,
    avgMovesLeft: wins ? totalLeft / wins : 0,
    avgScore: totalScore / RUNS,
    avgMirrorsPerRun: totalMirrors / RUNS,
    runsWithMirror,
    maxMirrorsInRun,
    noMoveRuns,
    maxSteps,
  };
}

const rows = levels.map(simulate);
const report = {
  version: 2,
  generatedAt: new Date().toISOString(),
  runs: RUNS,
  skill: SKILL,
  levels: rows,
};
writeFileSync('src/data/simulation-301-330.json', `${JSON.stringify(report, null, 2)}\n`);

console.log(`Симуляция уровней 301–330: ${RUNS} прогонов, skill=${SKILL}`);
for (const row of rows) {
  console.log(
    `#${row.id} победы ${row.wins}/${row.runs} (${(row.winRate * 100).toFixed(1)}%) | ` +
      `min/median ${row.minimumMoves ?? '—'}/${row.medianMoves ?? '—'} | ` +
      `seed ${row.minimumWinningRun?.seed ?? '—'} | запас ${row.avgMovesLeft.toFixed(1)} | ` +
      `зеркала ${row.avgMirrorsPerRun.toFixed(2)} (${row.runsWithMirror}/${row.runs}) | no-move ${row.noMoveRuns}`,
  );
}
const avgWin = rows.reduce((sum, row) => sum + row.winRate, 0) / Math.max(1, rows.length);
const avgMirror = rows.reduce((sum, row) => sum + row.avgMirrorsPerRun, 0) / Math.max(1, rows.length);
console.log(`Средняя победа: ${(avgWin * 100).toFixed(1)}%; средние отражения на прогон: ${avgMirror.toFixed(2)}`);
