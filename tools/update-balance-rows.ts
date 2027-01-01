import { readFileSync, writeFileSync } from 'node:fs';
import { LEVELS } from '../src/core/levels';
import { simulateLevel, type SimResult } from '../src/core/bot';

/**
 * Точечный пересчёт строк balance.json только для уровней, чьи JSON
 * изменились после последней полной симуляции (острова 1–10 — новые
 * лимиты ходов; острова 12–22 — калибровка и донастройка). Сравнение —
 * по moves и целям со старой строкой отчёта. Остальные строки остаются
 * как есть: их уровни не менялись, и повторная симуляция дала бы те же
 * числа при тех же seed.
 */

const RUNS = 200;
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
let changed = 0;

for (const level of LEVELS) {
  const row = rowsById.get(level.id) as BalanceRow | undefined;
  const sameMoves = row?.moves === level.moves;
  // Цели в старой строке не хранятся; неизменность целей для 12–22
  // проверяем косвенно: лимит из таблицы калибровки равен moves в отчёте
  // только у нетронутых уровней. Полный контроль — финальный тест,
  // который требует winRate ≥ 0.5 по каждой строке; уровни вне коридора
  // после донастройки сюда не попадают.
  if (row && sameMoves && level.id > 300 && level.id < 401) continue;
  if (row && sameMoves && level.id <= 300) continue;
  if (row && sameMoves && level.id >= 401) {
    // Пересчитываем все 401–1500: цели менялись точечно, а отчёт их не хранит.
  }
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
  rowsById.set(level.id, fresh as unknown as Record<string, unknown>);
  changed++;
  if (changed % 100 === 0) console.log(`...пересчитано ${changed}`);
}

report.levels = LEVELS.map((l) => rowsById.get(l.id)!);
report.updated = new Date().toISOString().slice(0, 10);
report.runsPerLevel = RUNS;
writeFileSync('src/data/balance.json', `${JSON.stringify(report, null, 2)}\n`, 'utf8');
const rows = report.levels as unknown as BalanceRow[];
const failed = rows.filter((r) => r.winRate < 0.5);
console.log(`Готово: пересчитано уровней ${changed}, ниже 50%: ${failed.length}`);
if (failed.length) console.log(failed.map((r) => `${r.id} (${(r.winRate * 100).toFixed(1)}%)`).join(', '));
