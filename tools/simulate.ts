import { LEVELS } from '../src/core/levels';
import { simulateLevel } from '../src/core/bot';
import { CAMPAIGN_BY_ID } from '../src/core/campaign';

/**
 * Runs every level 200 times (or SIM_RUNS) and prints a balance report.
 * Usage: npm run simulate
 * Fails when any level is a wall (win rate below 50%) — the game must stay fair.
 */
const RUNS = Number(process.env.SIM_RUNS ?? 200);
const MIN_WIN_RATE = 0.5;

const rows: string[] = [];
let failed = false;
let totalWin = 0;
for (const level of LEVELS) {
  const r = simulateLevel(level, RUNS);
  const plan = CAMPAIGN_BY_ID.get(level.id);
  totalWin += r.winRate;
  rows.push(
    `#${String(level.id).padStart(3, ' ')}  ${(plan?.tier ?? '?').padEnd(6)}  ` +
      `побед ${String(r.wins).padStart(3, ' ')}/${r.runs} (${(r.winRate * 100).toFixed(1).padStart(5, ' ')}%)  ` +
      `мин/мед ${String(r.minimumMoves ?? '—')}/${String(r.medianMoves ?? '—')}  ` +
      `запас ${r.avgMovesLeft.toFixed(1).padStart(4, ' ')}  seed ${r.minimumWinningRun?.seed ?? '—'}  ` +
      `(${level.moves} ходов, целей ${level.goals.length})`,
  );
  if (r.winRate < MIN_WIN_RATE) failed = true;
}
console.log(`Симулятор: ${RUNS} прогонов на уровень, ${LEVELS.length} уровней`);
console.log(rows.join('\n'));
console.log(`Средний процент побед: ${((totalWin / Math.max(1, LEVELS.length)) * 100).toFixed(1)}%`);
if (failed) {
  throw new Error(`Есть уровни с процентом побед ниже ${Math.round(MIN_WIN_RATE * 100)}% — их нужно перебалансировать.`);
}
