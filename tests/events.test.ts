import { describe, expect, it } from 'vitest';
import {
  EVENT_MILESTONES,
  EVENT_MILESTONE_IDS,
  EVENT_POINTS_BOSS_REPEAT,
  EVENT_POINTS_BOSS_WIN,
  EVENT_POINTS_DUEL_DRAW,
  EVENT_POINTS_DUEL_WIN,
  SEASONS,
  SEASON_IDS,
  activeSeason,
  addEventPoints,
  claimEventMilestone,
  defaultEventState,
  ensureSeason,
  eventClaimableCount,
  eventPointsForLevel,
  eventView,
} from '../src/core/events';
import { defaultSave } from '../src/save/db';

const fresh = () => defaultSave();

describe('Seasonal offline events', () => {
  it('maps every month of the year to exactly one season', () => {
    expect(SEASONS).toHaveLength(4);
    expect(new Set(SEASON_IDS).size).toBe(4);
    for (const season of SEASONS) {
      expect(season.name.length).toBeGreaterThan(0);
      expect(season.icon.length).toBeGreaterThan(0);
      expect(season.description.length).toBeGreaterThan(0);
      expect(season.months.length).toBeGreaterThan(0);
    }
    const months: number[] = [];
    for (const season of SEASONS) months.push(...season.months);
    expect(months.sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    expect(activeSeason('2026-01-15').id).toBe('winter');
    expect(activeSeason('2026-12-31').id).toBe('winter');
    expect(activeSeason('2026-04-01').id).toBe('spring');
    expect(activeSeason('2026-07-10').id).toBe('summer');
    expect(activeSeason('2026-10-05').id).toBe('autumn');
  });

  it('keeps points in the current season and resets them when the season changes', () => {
    const save = fresh();
    expect(save.events).toEqual(defaultEventState());
    ensureSeason(save, '2026-12-28');
    expect(save.events.season).toBe('winter');
    expect(addEventPoints(save, '2026-12-28', 80)).toBe(80);
    expect(save.events.points).toBe(80);
    expect(addEventPoints(save, '2026-12-28', -5)).toBe(0);
    expect(addEventPoints(save, '2026-12-28', 20.9)).toBe(20);
    expect(save.events.points).toBe(100);
    ensureSeason(save, '2026-12-29');
    expect(save.events.points).toBe(100);
    ensureSeason(save, '2027-04-02');
    expect(save.events.season).toBe('spring');
    expect(save.events.points).toBe(0);
    expect(save.events.claimed).toEqual([]);
  });

  it('pays milestone rewards only when enough points are earned', () => {
    const save = fresh();
    const day = '2026-12-28';
    expect(EVENT_MILESTONES.length).toBeGreaterThanOrEqual(3);
    for (const milestone of EVENT_MILESTONES) {
      expect(milestone.points).toBeGreaterThan(0);
      expect(Object.keys(milestone.reward).length).toBeGreaterThan(0);
    }
    addEventPoints(save, day, EVENT_MILESTONES[0]!.points - 1);
    expect(eventClaimableCount(save, day)).toBe(0);
    expect(claimEventMilestone(save, day, EVENT_MILESTONES[0]!.id)).toBeNull();
    addEventPoints(save, day, 1);
    expect(eventClaimableCount(save, day)).toBe(1);
    const first = claimEventMilestone(save, day, EVENT_MILESTONES[0]!.id);
    expect(first).not.toBeNull();
    expect(first!.reward).toEqual(EVENT_MILESTONES[0]!.reward);
    expect(save.wallet.coins).toBe(EVENT_MILESTONES[0]!.reward.coins ?? 0);
    expect(save.events.claimed).toEqual([EVENT_MILESTONES[0]!.id]);
    expect(claimEventMilestone(save, day, EVENT_MILESTONES[0]!.id)).toBeNull();
    expect(claimEventMilestone(save, day, 'nope')).toBeNull();
    addEventPoints(save, day, 1000);
    let completed = false;
    for (const milestone of EVENT_MILESTONES.slice(1)) {
      const res = claimEventMilestone(save, day, milestone.id);
      expect(res).not.toBeNull();
      if (res!.newlyCompleted) completed = true;
    }
    expect(completed).toBe(true);
    expect(save.events.completed).toEqual(['winter']);
    const view = eventView(save, day);
    expect(view.milestones.every((m) => m.claimed)).toBe(true);
    expect(view.completed.map((s) => s.id)).toEqual(['winter']);
    ensureSeason(save, '2027-04-02');
    expect(save.events.completed).toEqual(['winter']);
    expect(save.events.points).toBe(0);
    expect(save.events.claimed).toEqual([]);
  });

  it('awards event points for actions and keeps thresholds sane', () => {
    expect(eventPointsForLevel(1)).toBe(15);
    expect(eventPointsForLevel(2)).toBe(20);
    expect(eventPointsForLevel(3)).toBe(25);
    expect(eventPointsForLevel(3)).toBeGreaterThan(eventPointsForLevel(1));
    for (const value of [EVENT_POINTS_DUEL_WIN, EVENT_POINTS_DUEL_DRAW, EVENT_POINTS_BOSS_WIN, EVENT_POINTS_BOSS_REPEAT]) {
      expect(value).toBeGreaterThan(0);
    }
    expect(EVENT_POINTS_BOSS_WIN).toBeGreaterThan(EVENT_POINTS_BOSS_REPEAT);
    expect(EVENT_MILESTONE_IDS).toEqual(EVENT_MILESTONES.map((m) => m.id));
    expect(new Set(EVENT_MILESTONE_IDS).size).toBe(EVENT_MILESTONE_IDS.length);
  });
});
