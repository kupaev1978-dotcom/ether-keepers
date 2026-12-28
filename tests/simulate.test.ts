import { describe, expect, it } from 'vitest';
import balanceRaw from '../src/data/balance.json';
import { LEVELS } from '../src/core/levels';

interface BalanceRow {
  id: number;
  winRate: number;
  avgMovesLeft: number;
}

const balance = balanceRaw as unknown as { runsPerLevel: number; levels: BalanceRow[] };

describe('Saved balance report', () => {
  it('matches the shipped levels and contains no impossible level', () => {
    expect(balance.runsPerLevel).toBeGreaterThanOrEqual(200);
    for (const level of LEVELS) {
      const row = balance.levels.find((r) => r.id === level.id);
      expect(row, `уровень ${level.id} есть в balance.json`).toBeDefined();
      expect(row!.winRate).toBeGreaterThanOrEqual(0.5);
      expect(row!.avgMovesLeft).toBeGreaterThanOrEqual(0);
      expect(row!.avgMovesLeft).toBeLessThanOrEqual(level.moves);
    }
  });
});
