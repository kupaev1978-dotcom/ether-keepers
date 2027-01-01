/**
 * Расширенный пакетный отчёт по балансу (пункт 21): все уровни × все
 * профили ботов, 200 независимых seed на уровень. Пишет JSON и CSV с
 * версиями, победами, средним и медианным числом ходов, каскадами,
 * бонусами, перемешиваниями, причинами поражений и проблемными seed.
 *
 * Запуск: npx vite-node tools/balance-report.ts [outDir] [runs]
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { BOT_PROFILES, simulateLevel } from '../src/core/bot';
import { LEVELS } from '../src/core/levels';
import pkg from '../package.json';

const outDir = process.argv[2] ?? 'balance-report';
const runs = Number(process.argv[3] ?? 200);

interface ReportRow {
  levelId: number;
  levelName: string;
  island: number;
  botProfile: string;
  botSkill: number;
  runs: number;
  wins: number;
  winRate: number;
  avgMovesLeft: number;
  avgScore: number;
  avgCascades: number;
  avgSpecialsCreated: number;
  avgShuffles: number;
  minimumMoves: number | null;
  medianMoves: number | null;
  lossMovesOut: number;
  lossNoMoves: number;
  lossStalled: number;
  problemSeeds: { runIndex: number; seed: number; reason: string }[];
}

const rows: ReportRow[] = [];
const started = Date.now();
for (const profile of BOT_PROFILES) {
  for (const level of LEVELS) {
    const r = simulateLevel(level, runs, profile.skill);
    rows.push({
      levelId: level.id,
      levelName: level.name,
      island: level.island,
      botProfile: profile.id,
      botSkill: profile.skill,
      runs: r.runs,
      wins: r.wins,
      winRate: Math.round(r.winRate * 10000) / 10000,
      avgMovesLeft: Math.round(r.avgMovesLeft * 100) / 100,
      avgScore: Math.round(r.avgScore * 100) / 100,
      avgCascades: Math.round(r.avgCascades * 100) / 100,
      avgSpecialsCreated: Math.round(r.avgSpecialsCreated * 100) / 100,
      avgShuffles: Math.round(r.avgShuffles * 100) / 100,
      minimumMoves: r.minimumMoves,
      medianMoves: r.medianMoves,
      lossMovesOut: r.lossReasons['moves-out'],
      lossNoMoves: r.lossReasons['no-moves'],
      lossStalled: r.lossReasons.stalled,
      problemSeeds: r.problemSeeds,
    });
  }
  console.log(`profile ${profile.id}: ${rows.length} rows, ${((Date.now() - started) / 1000).toFixed(0)}s`);
}

const header = {
  game: 'Ether Keepers',
  version: (pkg as { version?: string }).version ?? 'unknown',
  generatedAt: new Date().toISOString(),
  runsPerLevel: runs,
  profiles: BOT_PROFILES.map((p) => ({ id: p.id, name: p.name, skill: p.skill })),
  levels: LEVELS.length,
};
writeFileSync(join(outDir, 'balance-report.json'), JSON.stringify({ ...header, rows }, null, 2));

const cols = [
  'levelId', 'levelName', 'island', 'botProfile', 'botSkill', 'runs', 'wins', 'winRate',
  'avgMovesLeft', 'avgScore', 'avgCascades', 'avgSpecialsCreated', 'avgShuffles',
  'minimumMoves', 'medianMoves', 'lossMovesOut', 'lossNoMoves', 'lossStalled',
] as const;
const csvCell = (v: unknown): string => {
  const text = v === null || v === undefined ? '' : String(v);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};
const csv = [cols.join(','), ...rows.map((r) => cols.map((c) => csvCell(r[c])).join(','))].join('\n');
writeFileSync(join(outDir, 'balance-report.csv'), csv + '\n');

console.log(`done: ${rows.length} rows -> ${outDir}/balance-report.json + .csv in ${((Date.now() - started) / 1000).toFixed(0)}s`);
