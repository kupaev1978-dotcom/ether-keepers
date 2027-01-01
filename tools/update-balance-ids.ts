import { readFileSync, writeFileSync } from 'node:fs';
import { LEVELS } from '../src/core/levels';
import { simulateLevel, type SimResult } from '../src/core/bot';

/**
 * Точечный пересчёт строк balance.json для уровней, исправленных
 * tools/fix-remaining.ts (цели и/или лимиты изменились после прошлого
 * пересчёта). Использование: IDS=88,120,... npx vite-node tools/update-balance-ids.ts
 */

const RUNS = 200;
const ids = (process.env.IDS ?? '')
  .split(',')
  .map((s) => Number(s.trim()))
  .filter((n) => Number.isInteger(n) && n > 0);
if (!ids.length) throw new Error('Нужен IDS=88,120,...');

const report = JSON.parse(readFileSync('src/data/balance.json', 'utf8')) as {
  version: number;
  updated: string;
  runsPerLevel: number;
  levels: Record<string, unknown>[];
};

interface BalanceRow extends Pick<
  SimResult,
  'runs' | 'wins' | 'winRate' | 'avgMovesLeft' | 'avgScore' | 'minimumMoves' | 'medianMoves' | 'minimumWinningRun'
> {
  id: number;
  losses: number;
  moves: number;
}

const rowsById = new Map(report.levels.map((r) => [r.id as number, r]));
for (const id of ids) {
  const level = LEVELS.find((l) => l.id === id);
  if (!level) throw new Error(`Уровень ${id} не найден`);
  const result = simulateLevel(level, RUNS);
  const fresh: BalanceRow = {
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
  };
  rowsById.set(id, fresh as unknown as Record<string, unknown>);
  console.log(`#${id}: ${result.wins}/${result.runs} (${(result.winRate * 100).toFixed(1)}%), moves ${level.moves}`);
}

report.levels = [...rowsById.values()].sort((a, b) => (a.id as number) - (b.id as number));
report.updated = new Date().toISOString().slice(0, 10);
report.runsPerLevel = RUNS;
writeFileSync('src/data/balance.json', `${JSON.stringify(report, null, 2)}\n`, 'utf8');
const rows = report.levels as unknown as BalanceRow[];
const failed = rows.filter((r) => r.winRate < 0.5);
console.log(`Ниже 50% всего: ${failed.length}${failed.length ? ' — ' + failed.map((r) => `${r.id} (${(r.winRate * 100).toFixed(1)}%)`).join(', ') : ''}`);
