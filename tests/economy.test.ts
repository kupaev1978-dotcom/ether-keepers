import { describe, expect, it } from 'vitest';
import {
  BOOSTER_DEFS,
  DAILY_REWARDS,
  WEEKLY_CHEST_REWARD,
  WEEKLY_CHEST_TARGET,
  WHEEL_SLICES,
  WHEEL_TOTAL_WEIGHT,
  addQuestProgress,
  addReward,
  applyLevelOutcome,
  buyBooster,
  claimDaily,
  claimQuest,
  claimWeeklyChest,
  claimableCount,
  dailyClaimable,
  dailyRewardIndexOf,
  ensureQuests,
  generateDailyQuests,
  levelCoinReward,
  localDayKey,
  shiftDayKey,
  spinWheel,
  startingSpecialsForStreak,
  streakBonusFor,
  weekKeyFor,
  weeklyChestClaimable,
  wheelSliceChance,
  wheelClaimable,
} from '../src/core/economy';
import { defaultSave, type SaveData } from '../src/save/db';

const fresh = (): SaveData => defaultSave();

describe('Dates keep rewards offline and device-based', () => {
  it('builds local day keys and shifts them correctly', () => {
    const day = new Date(2026, 8, 4, 23, 30);
    expect(localDayKey(day)).toBe('2026-09-04');
    expect(shiftDayKey('2026-09-04', -1)).toBe('2026-09-03');
    expect(shiftDayKey('2026-09-30', 1)).toBe('2026-10-01');
    expect(shiftDayKey('2026-12-31', 1)).toBe('2027-01-01');
  });

  it('groups days into Monday-based weeks', () => {
    // 2026-09-04 is a Friday; the week starts on Monday 2026-08-31.
    expect(weekKeyFor('2026-09-04')).toBe('2026-08-31');
    expect(weekKeyFor('2026-08-31')).toBe('2026-08-31');
    expect(weekKeyFor('2026-09-06')).toBe('2026-08-31');
    expect(weekKeyFor('2026-09-07')).toBe('2026-09-07');
  });
});

describe('Daily gift (7-day cycle)', () => {
  it('walks the 7-day cycle day by day and restarts after the 7th', () => {
    const save = fresh();
    const start = '2026-09-01';
    let day = start;
    for (let i = 0; i < 7; i++) {
      expect(dailyClaimable(save, day)).toBe(true);
      expect(dailyRewardIndexOf(save, day)).toBe(i + 1);
      const reward = claimDaily(save, day);
      expect(reward).toEqual(DAILY_REWARDS[i]);
      expect(dailyClaimable(save, day)).toBe(false);
      expect(claimDaily(save, day)).toBeNull();
      day = shiftDayKey(day, 1);
    }
    // Day 8 starts the cycle again from day 1.
    expect(dailyRewardIndexOf(save, day)).toBe(1);
  });

  it('resets the cycle after a missed day and ignores a clock turned back', () => {
    const save = fresh();
    claimDaily(save, '2026-09-01');
    claimDaily(save, '2026-09-02');
    expect(dailyRewardIndexOf(save, '2026-09-03')).toBe(3);
    // Missed 3rd: on the 4th the cycle starts over.
    expect(dailyRewardIndexOf(save, '2026-09-04')).toBe(1);
    // Clock rolled back: the gift already claimed today is not given twice.
    expect(dailyClaimable(save, '2026-09-01')).toBe(false);
    expect(dailyRewardIndexOf(save, '2026-09-01')).toBe(0);
    expect(claimDaily(save, '2026-09-01')).toBeNull();
  });

  it('adds the reward to the wallet', () => {
    const save = fresh();
    save.daily = { lastClaimDay: '2026-09-02', cycleDay: 2 };
    const reward = claimDaily(save, '2026-09-03');
    expect(reward).toEqual({ hammer: 2, coins: 100 });
    expect(save.wallet.hammer).toBe(2);
    expect(save.wallet.coins).toBe(100);
    expect(save.daily).toEqual({ lastClaimDay: '2026-09-03', cycleDay: 3 });
  });
});

describe('Wheel of fortune', () => {
  it('can be spun once per day and grants a slice reward', () => {
    const save = fresh();
    expect(wheelClaimable(save, '2026-09-04')).toBe(true);
    // Взвешенные шансы: roll=0.35*86=30.1 попадает в интервал сектора 3
    // (веса 10+8+8=26 накапливаются до сектора 2, далее сектор 3 — 150 монет, вес 9: интервал [26,35)).
    const spin = spinWheel(save, '2026-09-04', () => 0.35);
    expect(spin).not.toBeNull();
    expect(WHEEL_SLICES).toHaveLength(16);
    expect(spin!.index).toBe(3);
    expect(spin!.slice).toBe(WHEEL_SLICES[3]);
    const before = { ...save.wallet };
    expect(spinWheel(save, '2026-09-04', () => 0.1)).toBeNull();
    expect(save.wallet).toEqual(before);
    expect(wheelClaimable(save, '2026-09-05')).toBe(true);
  });

  it('weights make common prizes frequent and the jackpot rare', () => {
    expect(WHEEL_TOTAL_WEIGHT).toBe(86);
    expect(WHEEL_SLICES.every((s) => s.weight >= 1)).toBe(true);
    // Джекпот «Сердце рассвета» — самый редкий сектор.
    const jackpot = WHEEL_SLICES[15]!;
    expect(jackpot.short).toBe('★');
    expect(wheelSliceChance(15)).toBeLessThan(2);
    expect(wheelSliceChance(0)).toBeGreaterThan(10);
    const total = WHEEL_SLICES.reduce((sum, _s, i) => sum + wheelSliceChance(i), 0);
    expect(total).toBeCloseTo(100, 5);
  });

  it('always lands on a valid slice and adds its reward', () => {
    const save = fresh();
    const result = spinWheel(save, '2026-09-04', () => 0.999999);
    expect(result!.index).toBe(WHEEL_SLICES.length - 1);
    const slice = result!.slice;
    const expected = fresh().wallet;
    addReward(expected, slice.reward);
    expect(save.wallet).toEqual(expected);
  });
});

describe('Daily quests and the weekly chest', () => {
  it('generates three deterministic quests for a day', () => {
    const a = generateDailyQuests('2026-09-04');
    const b = generateDailyQuests('2026-09-04');
    const c = generateDailyQuests('2026-09-05');
    expect(a).toHaveLength(3);
    expect(a).toEqual(b);
    expect(c).toHaveLength(3);
    expect(new Set(a.map((q) => q.kind)).size).toBe(3);
    expect(new Set(c.map((q) => q.kind)).size).toBe(3);
    expect(a.every((q) => q.target > 0 && q.reward > 0 && !q.claimed && q.progress === 0)).toBe(true);
  });

  it('tracks progress, completes and pays out on claim', () => {
    const save = fresh();
    ensureQuests(save, '2026-09-04');
    const quest = save.quests.items[0]!;
    const first = addQuestProgress(save, quest.kind, 1);
    if (quest.progress < quest.target) {
      expect(first).toEqual([]);
      const done = addQuestProgress(save, quest.kind, quest.target);
      expect(done).toContain(quest);
    } else {
      expect(first).toContain(quest);
    }
    expect(quest.progress).toBe(quest.target);
    const coinsBefore = save.wallet.coins;
    expect(claimQuest(save, quest.id)).toBe(quest);
    expect(save.wallet.coins).toBe(coinsBefore + quest.reward);
    expect(claimQuest(save, quest.id)).toBeNull();
    expect(save.quests.weekly.progress).toBe(1);
    // A second claim of an unfinished quest is refused.
    const other = save.quests.items.find((q) => q.id !== quest.id)!;
    expect(claimQuest(save, other.id)).toBeNull();
  });

  it('renews quests on a new day and resets the weekly chest on a new week', () => {
    const save = fresh();
    ensureQuests(save, '2026-09-04');
    const ids = save.quests.items.map((q) => q.id);
    save.quests.items[0]!.progress = save.quests.items[0]!.target;
    claimQuest(save, save.quests.items[0]!.id);
    expect(save.quests.weekly.progress).toBe(1);
    ensureQuests(save, '2026-09-04');
    expect(save.quests.items.map((q) => q.id)).toEqual(ids);
    ensureQuests(save, '2026-09-05');
    expect(save.quests.day).toBe('2026-09-05');
    expect(save.quests.items.every((q) => q.progress === 0 && !q.claimed)).toBe(true);
    expect(save.quests.weekly.progress).toBe(1);
    ensureQuests(save, '2026-09-07');
    expect(save.quests.weekly).toEqual({ weekKey: '2026-09-07', progress: 0, claimed: false });
  });

  it('opens the weekly chest after enough claimed quests', () => {
    const save = fresh();
    ensureQuests(save, '2026-09-04');
    expect(weeklyChestClaimable(save)).toBe(false);
    save.quests.weekly.progress = WEEKLY_CHEST_TARGET;
    expect(weeklyChestClaimable(save)).toBe(true);
    const coinsBefore = save.wallet.coins;
    expect(claimWeeklyChest(save)).toBe(true);
    expect(claimWeeklyChest(save)).toBe(false);
    expect(save.wallet.coins).toBe(coinsBefore + (WEEKLY_CHEST_REWARD.coins ?? 0));
    expect(save.wallet.hammer).toBe(WEEKLY_CHEST_REWARD.hammer);
  });

  it('counts every reward that can be collected right now', () => {
    const save = fresh();
    ensureQuests(save, '2026-09-04');
    expect(claimableCount(save, '2026-09-04')).toBe(2); // подарок дня + колесо
    save.daily.lastClaimDay = '2026-09-04';
    save.daily.cycleDay = 1;
    save.wheel.lastSpinDay = '2026-09-04';
    expect(claimableCount(save, '2026-09-04')).toBe(0);
    const q = save.quests.items[0]!;
    q.progress = q.target;
    expect(claimableCount(save, '2026-09-04')).toBe(1);
  });
});

describe('Shop and wallet', () => {
  it('buys boosters only when there are enough coins', () => {
    const save = fresh();
    const hammer = BOOSTER_DEFS.find((b) => b.kind === 'hammer')!;
    expect(buyBooster(save, 'hammer')).toBe(false);
    save.wallet.coins = hammer.price;
    expect(buyBooster(save, 'hammer')).toBe(true);
    expect(save.wallet.coins).toBe(0);
    expect(save.wallet.hammer).toBe(1);
    expect(buyBooster(save, 'hammer')).toBe(false);
  });

  it('every booster in the shop is reachable and priced', () => {
    expect(BOOSTER_DEFS.map((b) => b.kind)).toEqual(['hammer', 'shuffle', 'moves', 'starter']);
    for (const def of BOOSTER_DEFS) {
      expect(def.price).toBeGreaterThan(0);
      expect(def.name.length).toBeGreaterThan(0);
    }
  });
});

describe('Win streak and level rewards', () => {
  it('grows on wins, pays milestone bonuses and resets on a loss', () => {
    const save = fresh();
    expect(applyLevelOutcome(save, true, 2)).toMatchObject({ coins: levelCoinReward(2, true), streak: 1 });
    applyLevelOutcome(save, true, 3);
    const third = applyLevelOutcome(save, true, 3);
    expect(third.streak).toBe(3);
    expect(third.bonus).toEqual(streakBonusFor(3));
    expect(save.wallet.coins).toBeGreaterThan(0);
    expect(save.streak.best).toBe(3);
    expect(startingSpecialsForStreak(3)).toBe(1);
    const loss = applyLevelOutcome(save, false, 0);
    expect(loss.streak).toBe(0);
    expect(loss.streakBroken).toBe(true);
    expect(loss.coins).toBe(levelCoinReward(0, false));
    expect(save.streak).toEqual({ current: 0, best: 3 });
    expect(startingSpecialsForStreak(0)).toBe(0);
    expect(startingSpecialsForStreak(10)).toBe(2);
  });

  it('pays more coins for better stars and always something for trying', () => {
    expect(levelCoinReward(3, true)).toBeGreaterThan(levelCoinReward(2, true));
    expect(levelCoinReward(2, true)).toBeGreaterThan(levelCoinReward(1, true));
    expect(levelCoinReward(1, true)).toBeGreaterThan(levelCoinReward(0, false));
    expect(levelCoinReward(0, false)).toBeGreaterThan(0);
  });

  it('keeps milestone bonuses at 3, 5 and 10 wins', () => {
    expect(streakBonusFor(1)).toBeNull();
    expect(streakBonusFor(3)).not.toBeNull();
    expect(streakBonusFor(5)).not.toBeNull();
    expect(streakBonusFor(10)).not.toBeNull();
    expect(streakBonusFor(7)).toBeNull();
  });

  it('keeps wheel, daily gift and quests locked until level 31', () => {
    const save = fresh();
    expect(spinWheel(save, '2026-09-04', () => 0.1, 10)).toBeNull();
    expect(claimDaily(save, '2026-09-04', 10)).toBeNull();
    ensureQuests(save, '2026-09-04');
    const q = save.quests.items[0]!;
    q.progress = q.target;
    expect(claimQuest(save, q.id, 10)).toBeNull();
    expect(claimableCount(save, '2026-09-04', 10)).toBe(0);
    // После открытия всё работает как раньше.
    expect(claimDaily(save, '2026-09-04', 31)).not.toBeNull();
    expect(claimQuest(save, q.id, 31)).toBe(q);
    expect(spinWheel(save, '2026-09-04', () => 0.1, 31)).not.toBeNull();
  });
});
