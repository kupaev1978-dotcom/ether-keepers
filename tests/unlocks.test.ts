import { describe, expect, it } from 'vitest';
import {
  BOOSTER_UNLOCK_LEVEL,
  WHEEL_UNLOCK_LEVEL,
  isBoosterUnlocked,
  isBonusUnlocked,
  isWheelUnlocked,
  unlockHint,
} from '../src/core/unlocks';

describe('Gradual unlocks', () => {
  it('opens bonuses in campaign order', () => {
    expect(isBonusUnlocked('none', 1)).toBe(true);
    expect(isBonusUnlocked('rocketH', 3)).toBe(false);
    expect(isBonusUnlocked('rocketH', 4)).toBe(true);
    expect(isBonusUnlocked('bomb', 4)).toBe(true);
    expect(isBonusUnlocked('sphere', 5)).toBe(false);
    expect(isBonusUnlocked('sphere', 6)).toBe(true);
    expect(isBonusUnlocked('dragon', 7)).toBe(false);
    expect(isBonusUnlocked('dragon', 8)).toBe(true);
  });

  it('opens gifts one by one and the wind wheel at level 31', () => {
    expect(isBoosterUnlocked('hammer', 5)).toBe(false);
    expect(isBoosterUnlocked('hammer', BOOSTER_UNLOCK_LEVEL.hammer)).toBe(true);
    expect(isBoosterUnlocked('starter', 9)).toBe(false);
    expect(isBoosterUnlocked('starter', 10)).toBe(true);
    expect(isWheelUnlocked(30)).toBe(false);
    expect(isWheelUnlocked(WHEEL_UNLOCK_LEVEL)).toBe(true);
    expect(unlockHint(31)).toBe('Откроется после уровня 31');
  });
});
