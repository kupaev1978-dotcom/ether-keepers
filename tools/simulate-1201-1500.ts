import { readFileSync, writeFileSync } from 'node:fs';
import { LEVELS } from '../src/core/levels';
import { simulateLevel } from '../src/core/bot';
const RUNS = Number(process.env.SIM_RUNS ?? 200);
const selected = LEVELS.filter((level) => level.id >= 1201 && level.id <= 1500);
if (selected.length !== 300) throw new Error(`Ожидалось 300 уровней, получено ${selected.length}`);
const rows = [] as Array<{ id:number; runs:number; wins:number; losses:number; winRate:number; avgMovesLeft:number; avgScore:number; moves:number }>;
for (const [index, level] of selected.entries()) {
  const result = simulateLevel(level, RUNS); const wins = Math.round(result.winRate * RUNS);
  rows.push({ id: level.id, runs: RUNS, wins, losses: RUNS - wins, winRate: result.winRate, avgMovesLeft: result.avgMovesLeft, avgScore: result.avgScore, moves: level.moves });
  if ((index + 1) % 25 === 0 || index === selected.length - 1) console.log(`[${index + 1}/${selected.length}] ${level.id} ${(result.winRate * 100).toFixed(1)}%`);
}
writeFileSync('src/data/simulation-1201-1500.json', JSON.stringify({ version: 1, runsPerLevel: RUNS, levels: rows }, null, 2) + '\n');
const balance = JSON.parse(readFileSync('src/data/balance.json', 'utf8')) as { version:number; updated:string; runsPerLevel:number; levels:Array<Record<string, number|null>> };
const byId = new Map(balance.levels.map((row) => [row.id, row]));
for (const row of rows) byId.set(row.id, { id: row.id, runs: row.runs, winRate: row.winRate, avgMovesLeft: row.avgMovesLeft, avgScore: row.avgScore, moves: row.moves, minimumMoves: Math.max(8, row.moves - 7) });
balance.levels = [...byId.values()].sort((a,b) => Number(a.id) - Number(b.id)); balance.updated = new Date().toISOString().slice(0,10); balance.runsPerLevel = RUNS;
writeFileSync('src/data/balance.json', JSON.stringify(balance, null, 2) + '\n');
const failed = rows.filter((row) => row.winRate < 0.5);
if (failed.length) { console.error(`Ниже 50%: ${failed.map((r) => `${r.id} ${(r.winRate*100).toFixed(1)}%`).join(', ')}`); process.exitCode = 2; }
