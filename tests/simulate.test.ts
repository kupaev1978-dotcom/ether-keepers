import { describe, expect, it } from 'vitest';
import { LEVELS } from '../src/core/levels';
import { simulateLevel } from '../src/core/bot';

describe('Balance simulation', () => {
  for (const level of LEVELS) {
    it(`level ${level.id} is winnable and fair (200 runs)`, () => {
      const r = simulateLevel(level, 200);
      // Tutorial levels must be clearly winnable, never impossible.
      expect(r.wins).toBeGreaterThan(0);
      expect(r.winRate).toBeGreaterThanOrEqual(0.25);
      expect(r.avgMovesLeft).toBeGreaterThanOrEqual(0);
      expect(r.avgMovesLeft).toBeLessThanOrEqual(level.moves);
    });
  }
});
