import { LEVELS } from '../src/core/levels';
import { simulateLevel } from '../src/core/bot';

/** Runs every level 200 times and prints a balance report. Usage: npm run simulate */
const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env;
const RUNS = Number(env?.SIM_RUNS ?? 200);

const rows: string[] = [];
let failed = false;
for (const level of LEVELS) {
  const r = simulateLevel(level, RUNS);
  rows.push(
    `#${String(level.id).padStart(3, ' ')}  побед ${(r.winRate * 100).toFixed(1).padStart(5, ' ')}%  ` +
      `ср. ходов в запасе ${r.avgMovesLeft.toFixed(1).padStart(4, ' ')}  ср. счёт ${Math.round(r.avgScore)}`,
  );
  if (r.wins === 0) failed = true;
}
console.log(`Симулятор: ${RUNS} прогонов на уровень`);
console.log(rows.join('\n'));
if (failed) {
  throw new Error('Есть уровни без единой победы — их нужно перебалансировать.');
}
