import { writeFileSync } from 'node:fs';
import { LEVELS } from '../src/core/levels';
import { simulateLevel, type SimResult } from '../src/core/bot';

const RUNS = Number(process.env.SIM_RUNS ?? 200);
if (!Number.isInteger(RUNS) || RUNS < 1) throw new Error(`SIM_RUNS должен быть положительным целым числом, получено: ${RUNS}`);

interface BalanceRow extends Pick<SimResult,
  'runs' | 'wins' | 'winRate' | 'avgMovesLeft' | 'avgScore' | 'minimumMoves' | 'medianMoves' | 'minimumWinningRun'
> {
  id: number;
  losses: number;
  moves: number;
}

const rows: BalanceRow[] = [];
for (const [index, level] of LEVELS.entries()) {
  const result = simulateLevel(level, RUNS);
  rows.push({
    id: level.id,
    runs: result.runs,
    wins: result.wins,
    losses: result.runs - result.wins,
    winRate: result.winRate,
    avgMovesLeft: result.avgMovesLeft,
    avgScore: result.avgScore,
    moves: level.moves,
    minimumMoves: result.minimumMoves,
    medianMoves: result.medianMoves,
    minimumWinningRun: result.minimumWinningRun,
  });
  if ((index + 1) % 25 === 0 || index === LEVELS.length - 1) {
    const best = result.minimumWinningRun;
    console.log(
      `[${index + 1}/${LEVELS.length}] #${level.id}: ${result.wins}/${result.runs} wins, ` +
        `min ${result.minimumMoves ?? '—'}, median ${result.medianMoves ?? '—'}, ` +
        `avg left ${result.avgMovesLeft.toFixed(1)}, seed ${best?.seed ?? '—'}, replay ${best?.replay.length ?? 0}`,
    );
  }
}

const report = {
  version: 2,
  updated: new Date().toISOString().slice(0, 10),
  runsPerLevel: RUNS,
  levels: rows,
};
writeFileSync('src/data/balance.json', `${JSON.stringify(report, null, 2)}\n`, 'utf8');
const failed = rows.filter((row) => row.winRate < 0.5);
console.log(`Отчёт сохранён: ${rows.length} уровней × ${RUNS} прогонов = ${rows.length * RUNS} партий.`);
if (failed.length > 0) {
  console.error(`Уровни ниже порога 50%: ${failed.map((row) => `${row.id} (${(row.winRate * 100).toFixed(1)}%)`).join(', ')}`);
  process.exitCode = 2;
}
