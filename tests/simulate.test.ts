import { describe, expect, it } from 'vitest';
import balanceRaw from '../src/data/balance.json';
import { LEVELS } from '../src/core/levels';
import { simulateLevel } from '../src/core/bot';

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

  it('reports a null minimum when a run sample has no successful plays', () => {
    const impossible = {
      ...LEVELS[0]!,
      moves: 1,
      goals: [{ type: 'score' as const, count: Number.MAX_SAFE_INTEGER }],
    };
    const result = simulateLevel(impossible, 4);

    expect(result.wins).toBe(0);
    expect(result.minimumMoves).toBeNull();
    expect(result.medianMoves).toBeNull();
    expect(result.minimumWinningRun).toBeNull();
  });

  it('records actual winning moves and a deterministic replay', () => {
    const easy = { ...LEVELS[0]!, goals: [{ type: 'score' as const, count: 0 }] };
    const result = simulateLevel(easy, 8);
    const again = simulateLevel(easy, 8);

    expect(result.wins).toBe(8);
    expect(result.minimumMoves).toBe(1);
    expect(result.medianMoves).toBe(1);
    expect(result.minimumWinningRun).not.toBeNull();
    expect(result.minimumWinningRun!.movesSpent).toBe(result.minimumMoves);
    expect(result.minimumWinningRun!.replay).toHaveLength(result.minimumMoves!);
    expect(again).toEqual(result);
  });
});
