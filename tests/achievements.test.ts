import { describe, expect, it } from 'vitest';
import {
  ACHIEVEMENTS,
  ACHIEVEMENT_IDS,
  achievementList,
  achievementStatus,
  claimAchievement,
  claimableAchievements,
} from '../src/core/achievements';
import { BOSS_IDS } from '../src/core/bosses';
import { EVENT_MILESTONES, addEventPoints, claimEventMilestone } from '../src/core/events';
import { defaultSave } from '../src/save/db';

const fresh = () => defaultSave();

describe('Achievements and rewards', () => {
  it('defines a large set of well-formed achievements with unique ids', () => {
    expect(ACHIEVEMENTS.length).toBeGreaterThanOrEqual(20);
    expect(new Set(ACHIEVEMENT_IDS).size).toBe(ACHIEVEMENTS.length);
    for (const achievement of ACHIEVEMENTS) {
      expect(achievement.name.length).toBeGreaterThan(0);
      expect(achievement.icon.length).toBeGreaterThan(0);
      expect(achievement.hint.length).toBeGreaterThan(0);
      expect(achievement.target).toBeGreaterThan(0);
      expect(Object.keys(achievement.reward).length).toBeGreaterThan(0);
    }
  });

  it('shows progress and stays empty on a fresh save', () => {
    const save = fresh();
    const list = achievementList(save);
    expect(list).toHaveLength(ACHIEVEMENTS.length);
    expect(list.every((a) => !a.claimed)).toBe(true);
    expect(list.filter((a) => a.done)).toEqual([]);
    expect(claimableAchievements(save)).toBe(0);
    expect(claimAchievement(save, 'ach-first-win')).toBeNull();
    expect(claimAchievement(save, 'nope')).toBeNull();
  });

  it('unlocks from progress and pays the reward once', () => {
    const save = fresh();
    save.stats.wins = 1;
    const def = ACHIEVEMENTS.find((a) => a.id === 'ach-first-win')!;
    const first = achievementStatus(save, def);
    expect(first.done).toBe(true);
    expect(claimableAchievements(save)).toBe(1);
    const claimed = claimAchievement(save, 'ach-first-win');
    expect(claimed?.id).toBe('ach-first-win');
    expect(save.wallet.coins).toBe(claimed!.reward.coins);
    expect(save.achievements.claimed).toEqual(['ach-first-win']);
    expect(claimAchievement(save, 'ach-first-win')).toBeNull();
    expect(claimableAchievements(save)).toBe(0);
    expect(achievementStatus(save, def).claimed).toBe(true);
  });

  it('tracks wins, stars, streak, spark, islands, duels, bosses, seasons and final levels', () => {
    const save = fresh();
    save.stats.wins = 200;
    save.progress.stars = {};
    for (let i = 1; i <= 150; i++) save.progress.stars[String(i)] = 3;
    save.progress.stars['300'] = 2;
    save.streak.best = 10;
    save.spark.xp = 400;
    save.islands.restored = {};
    for (const island of [1, 2, 3, 4, 5]) save.islands.restored[String(island)] = 6;
    save.duel.wins = 25;
    save.duel.rating = 820;
    save.bosses.defeated = [...BOSS_IDS];
    save.events.completed = ['winter', 'spring', 'summer', 'autumn'];
    const done = achievementList(save)
      .filter((a) => a.done)
      .map((a) => a.def.id);
    for (const id of [
      'ach-first-win',
      'ach-ten-wins',
      'ach-fifty-wins',
      'ach-hundred-wins',
      'ach-two-hundred-wins',
      'ach-stars-50',
      'ach-stars-200',
      'ach-stars-450',
      'ach-streak-5',
      'ach-streak-10',
      'ach-spark-180',
      'ach-spark-400',
      'ach-restore-5',
      'ach-restore-20',
      'ach-island-full',
      'ach-islands-5',
      'ach-duel-5',
      'ach-duel-25',
      'ach-league-3',
      'ach-league-6',
      'ach-boss-first',
      'ach-boss-all',
      'ach-level-150',
      'ach-level-300',
      'ach-season',
      'ach-seasons-4',
    ]) {
      expect(done, id).toContain(id);
    }
    expect(done).toHaveLength(ACHIEVEMENTS.length);
    const before = save.wallet.coins;
    for (const def of ACHIEVEMENTS) claimAchievement(save, def.id);
    expect(save.wallet.coins).toBeGreaterThan(before);
    expect(claimableAchievements(save)).toBe(0);
    expect(save.achievements.claimed).toHaveLength(ACHIEVEMENTS.length);
  });

  it('counts a completed seasonal event toward achievements', () => {
    const save = fresh();
    const day = '2026-12-28';
    addEventPoints(save, day, 1000);
    for (const milestone of EVENT_MILESTONES) {
      expect(claimEventMilestone(save, day, milestone.id)).not.toBeNull();
    }
    expect(save.events.completed).toEqual(['winter']);
    const done = achievementList(save)
      .filter((a) => a.done)
      .map((a) => a.def.id);
    expect(done).toContain('ach-season');
    expect(done).not.toContain('ach-seasons-4');
  });
});
