import { describe, expect, it } from 'vitest';
import {
  countMasteryMedals,
  emptyMastery,
  hasMasteryMedal,
  MASTERY_GOALS,
  normalizeMastery,
  recordMasteryResult,
} from '../src/core/mastery';

describe('Optional mastery medals', () => {
  it('keeps mastery independent from mandatory victory goals and awards medals only for wins', () => {
    const mastery = emptyMastery();
    expect(recordMasteryResult(mastery, 1, { won: false, combos: 9, boostersUsed: 0 })).toEqual([]);
    expect(mastery.byLevel).toEqual({});
    expect(recordMasteryResult(mastery, 1, { won: true, combos: 1, boostersUsed: 0 })).toEqual(['combo', 'no-boosters']);
    expect(hasMasteryMedal(mastery, 1, 'combo')).toBe(true);
    expect(hasMasteryMedal(mastery, 1, 'no-boosters')).toBe(true);
  });

  it('records combo and no-booster conditions independently and does not duplicate repeat medals', () => {
    const mastery = emptyMastery();
    expect(recordMasteryResult(mastery, 4, { won: true, combos: 2, boostersUsed: 1 })).toEqual(['combo']);
    expect(recordMasteryResult(mastery, 4, { won: true, combos: 0, boostersUsed: 0 })).toEqual(['no-boosters']);
    expect(recordMasteryResult(mastery, 4, { won: true, combos: 7, boostersUsed: 0 })).toEqual([]);
    expect(mastery.byLevel['4']).toEqual(['combo', 'no-boosters']);
    expect(countMasteryMedals(mastery, 'combo')).toBe(1);
    expect(countMasteryMedals(mastery, 'no-boosters')).toBe(1);
  });

  it('awards perfect and relic-hunter medals from a strong repeat attempt', () => {
    const mastery = emptyMastery();
    expect(recordMasteryResult(mastery, 30, {
      won: true,
      combos: 0,
      boostersUsed: 0,
      perfect: true,
      artifacts: 1,
      obstacles: 0,
    })).toEqual(['no-boosters', 'perfect-run', 'relic-hunter']);
    expect(hasMasteryMedal(mastery, 30, 'perfect-run')).toBe(true);
    expect(hasMasteryMedal(mastery, 30, 'relic-hunter')).toBe(true);
  });

  it('sanitises unknown medals, duplicate ids, and invalid campaign levels', () => {
    expect(normalizeMastery({
      byLevel: {
        '1': ['combo', 'combo', 'fake', 'no-boosters'],
        '0': ['combo'],
        '301': ['combo'],
        bad: ['combo'],
        '2': 'combo',
      },
    })).toEqual({ byLevel: { '1': ['combo', 'no-boosters'], '301': ['combo'] } });
    expect(normalizeMastery(null)).toEqual({ byLevel: {} });
    expect(MASTERY_GOALS).toHaveLength(4);
  });

  it('records medals beyond level 300, including island 12', () => {
    const mastery = emptyMastery();
    expect(recordMasteryResult(mastery, 450, { won: true, combos: 1, boostersUsed: 0 })).toEqual(['combo', 'no-boosters']);
    expect(hasMasteryMedal(mastery, 450, 'combo')).toBe(true);
    expect(normalizeMastery({ byLevel: { '450': ['combo'] } })).toEqual({ byLevel: { '450': ['combo'] } });
    expect(recordMasteryResult(mastery, 1501, { won: true, combos: 1, boostersUsed: 0 })).toEqual([]);
  });
});
