import { describe, expect, it } from 'vitest';
import balanceRaw from '../src/data/balance.json';
import { CAMPAIGN_BY_ID, type Tier } from '../src/core/campaign';
import { LEVELS } from '../src/core/levels';

interface BalanceRow {
  id: number;
  runs: number;
  winRate: number;
  avgMovesLeft: number;
  avgScore: number;
  moves: number;
  minimumMoves: number | null;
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
  it('stores 200-run simulation results for every one of the 1500 levels', () => {
    expect(balance.version).toBe(1);
    expect(balance.runsPerLevel).toBeGreaterThanOrEqual(200);
    expect(balance.levels).toHaveLength(LEVELS.length);
    for (const level of LEVELS) {
      const row = balance.levels.find((r) => r.id === level.id);
      expect(row, `уровень ${level.id}`).toBeDefined();
      expect(row!.runs).toBeGreaterThanOrEqual(200);
      expect(row!.winRate, `побед ${level.id}`).toBeGreaterThanOrEqual(0.5);
      expect(row!.winRate).toBeLessThanOrEqual(1);
      expect(row!.avgMovesLeft).toBeGreaterThanOrEqual(0);
      expect(row!.avgMovesLeft).toBeLessThanOrEqual(level.moves);
      expect(row!.moves).toBe(level.moves);
      if (row!.minimumMoves !== null) {
        const buffer = row!.moves - row!.minimumMoves;
        expect(buffer, `запас от минимума, уровень ${level.id}`).toBeGreaterThanOrEqual(3);
        expect(buffer, `запас от минимума, уровень ${level.id}`).toBeLessThanOrEqual(7);
      }
      expect(Number.isFinite(row!.avgScore)).toBe(true);
    }
  });

  it('records why a level cannot be shortened to the tier target', () => {
    expect(balance.levels.every((row) => row.minimumMoves === null || Number.isInteger(row.minimumMoves))).toBe(true);
    expect(balance.levels.filter((row) => row.minimumMoves === null).length).toBeLessThan(60);
    for (const row of balance.levels.filter((entry) => entry.minimumMoves === null)) {
      const plan = CAMPAIGN_BY_ID.get(row.id);
      expect(row.moves, `fallback ходов уровня ${row.id}`).toBeLessThanOrEqual(plan?.manual?.moves ?? 44);
    }
  });

  it('respects the difficulty wave: peaks are harder than intros and rests', () => {
    const intro = avgWinRate('intro');
    const growth = avgWinRate('growth');
    const rest = avgWinRate('rest');
    const peak = avgWinRate('peak');
    expect(intro).toBeGreaterThanOrEqual(0.88);
    expect(rest).toBeGreaterThanOrEqual(0.85);
    expect(growth).toBeGreaterThanOrEqual(0.75);
    expect(peak).toBeLessThanOrEqual(0.92);
    expect(intro).toBeGreaterThan(peak);
    expect(rest).toBeGreaterThan(peak);
  });
});
