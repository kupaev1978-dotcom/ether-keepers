import { describe, expect, it } from 'vitest';
import balanceRaw from '../src/data/balance.json';
import { CAMPAIGN_BY_ID, type Tier } from '../src/core/campaign';
import { LEVELS } from '../src/core/levels';

interface WinningRun {
  runIndex: number;
  seed: number;
  movesSpent: number;
  movesLeft: number;
  replay: Array<{ a: { r: number; c: number }; b: { r: number; c: number } }>;
}

interface BalanceRow {
  id: number;
  runs: number;
  wins: number;
  losses: number;
  winRate: number;
  avgMovesLeft: number;
  avgScore: number;
  moves: number;
  minimumMoves: number | null;
  medianMoves: number | null;
  minimumWinningRun: WinningRun | null;
}

const balance = balanceRaw as unknown as {
  version: number;
  runsPerLevel: number;
  updated: string;
  levels: BalanceRow[];
};

function avgWinRate(tier: Tier): number {
  let sum = 0;
  let n = 0;
  for (const row of balance.levels) {
    const plan = CAMPAIGN_BY_ID.get(row.id);
    if (!plan || plan.tier !== tier) continue;
    sum += row.winRate;
    n++;
  }
  return n > 0 ? sum / n : 0;
}

describe('Balance data', () => {
  it('stores actual simulation results for every one of the 1500 levels', () => {
    expect(balance.version).toBe(2);
    expect(balance.runsPerLevel).toBeGreaterThanOrEqual(200);
    expect(balance.levels).toHaveLength(LEVELS.length);
    for (const level of LEVELS) {
      const row = balance.levels.find((r) => r.id === level.id);
      expect(row, `уровень ${level.id}`).toBeDefined();
      const result = row!;
      expect(result.runs).toBeGreaterThanOrEqual(200);
      expect(result.wins + result.losses).toBe(result.runs);
      expect(result.winRate).toBeCloseTo(result.wins / result.runs, 4);
      expect(result.winRate, `побед ${level.id}`).toBeGreaterThanOrEqual(0.5);
      expect(result.winRate).toBeLessThanOrEqual(1);
      expect(result.avgMovesLeft).toBeGreaterThanOrEqual(0);
      expect(result.avgMovesLeft).toBeLessThanOrEqual(level.moves);
      expect(result.moves).toBe(level.moves);
      expect(Number.isFinite(result.avgScore)).toBe(true);

      if (result.wins === 0) {
        expect(result.minimumMoves, `минимум без побед, уровень ${level.id}`).toBeNull();
        expect(result.medianMoves, `медиана без побед, уровень ${level.id}`).toBeNull();
        expect(result.minimumWinningRun, `replay без побед, уровень ${level.id}`).toBeNull();
        expect(result.avgMovesLeft).toBe(0);
      } else {
        expect(result.minimumMoves).not.toBeNull();
        expect(result.medianMoves).not.toBeNull();
        expect(result.minimumMoves!).toBeLessThanOrEqual(result.medianMoves!);
        expect(result.medianMoves!).toBeLessThanOrEqual(level.moves);
        expect(result.minimumWinningRun).not.toBeNull();
        expect(result.minimumWinningRun!.movesSpent).toBe(result.minimumMoves);
        expect(result.minimumWinningRun!.movesLeft + result.minimumWinningRun!.movesSpent).toBe(level.moves);
        expect(result.minimumWinningRun!.runIndex).toBeLessThan(result.runs);
        expect(result.minimumWinningRun!.seed).toBe(level.seed * 7919 + result.minimumWinningRun!.runIndex * 104729 + 17);
        expect(result.minimumWinningRun!.replay).toHaveLength(result.minimumMoves!);
      }
    }
  });

  it('sets minimumMoves to null exactly when a report has no successful runs', () => {
    for (const row of balance.levels) {
      if (row.wins === 0) expect(row.minimumMoves, `уровень ${row.id} без побед`).toBeNull();
      else expect(row.minimumMoves, `уровень ${row.id} с победами`).not.toBeNull();
    }
  });

  it('respects the difficulty wave: peaks are harder than intros and rests', () => {
    const intro = avgWinRate('intro');
    const growth = avgWinRate('growth');
    const rest = avgWinRate('rest');
    const peak = avgWinRate('peak');
    // После калибровки 2027-01-01 все уровни островов 1–10 приведены к
    // единому коридору 65–75% побед бота, поэтому волна сглажена: пики
    // всё ещё труднее вводных и передышек, но без прежних 88–100%.
    expect(intro).toBeGreaterThanOrEqual(0.72);
    expect(rest).toBeGreaterThanOrEqual(0.68);
    expect(growth).toBeGreaterThanOrEqual(0.65);
    expect(peak).toBeLessThanOrEqual(0.78);
    expect(intro).toBeGreaterThan(peak);
    expect(rest).toBeGreaterThan(peak);
  });
});
