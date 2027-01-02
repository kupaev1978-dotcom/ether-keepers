import { describe, expect, it } from 'vitest';
import { ISLANDS } from '../src/core/levels';
import { BOSS_DEFS } from '../src/core/bosses';
import { bossForEpisode, episodeForIsland, ISLAND_EPISODES, journalIslandState, unlockedKeeperIds } from '../src/core/worldJournal';
import { ARSENAL_ENTRIES } from '../src/core/arsenal';
import { eventsForIsland, ISLAND_EVENTS } from '../src/core/livingIslands';
import { KEEPER_STORIES, keeperStoriesFor, keeperTrustLevel } from '../src/core/keeperStories';
import { BOSS_CONSEQUENCES, consequenceForBoss, ISLAND_TASKS, taskForIsland, tasksForIsland } from '../src/core/journalCodex';
import { CHAPTER_TWO_SCENES, chapterSceneUnlocked, chapterTwoUnlocked } from '../src/core/chapters';

describe('World journal', () => {
  it('contains one complete five-beat episode for every island', () => {
    expect(ISLAND_EPISODES).toHaveLength(22);
    for (const episode of ISLAND_EPISODES) {
      expect([episode.opening, episode.meeting, episode.conflict, episode.recovery, episode.finale].every(Boolean)).toBe(true);
      expect(episode.localCharacter.name).toBeTruthy();
      expect(episodeForIsland(episode.island)).toEqual(episode);
      expect(bossForEpisode(episode.island)).toBeDefined();
    }
    expect(BOSS_DEFS).toHaveLength(14);
  });

  it('derives island progress from unlocks, restoration and boss defeat', () => {
    const base = { progress: { unlocked: 1, stars: {} }, islands: { restored: {} }, bosses: { defeated: [] }, collections: { artifacts: [] } };
    expect(journalIslandState(base, ISLANDS[0]!)).toBe('discovered');
    expect(journalIslandState(base, ISLANDS[1]!)).toBe('locked');
    expect(journalIslandState({ ...base, islands: { restored: { '1': 2 } } }, ISLANDS[0]!)).toBe('restored');
    const boss = bossForEpisode(1)!;
    expect(journalIslandState({ ...base, islands: { restored: { '1': 6 } }, bosses: { defeated: [boss.id] } }, ISLANDS[0]!)).toBe('complete');
  });

  it('uses the real Island 12 boss in the bestiary instead of a detached summary', () => {
    const boss = bossForEpisode(12);
    expect(boss?.id).toBe('boss-lumis-12');
    expect(boss?.title).toBe('Страж последнего проводника');
    expect(boss?.phases).toHaveLength(3);
  });

  it('exposes keeper unlocks consistently for the journal', () => {
    expect(unlockedKeeperIds({ progress: { unlocked: 1 }, bosses: { defeated: [] }, collections: { artifacts: [] } })).toEqual(['lyra']);
    expect(unlockedKeeperIds({ progress: { unlocked: 30 }, bosses: { defeated: ['boss-1'] }, collections: { artifacts: ['artifact-1'] } })).toEqual(['lyra', 'kael', 'mira', 'oren']);
  });

  it('contains four progressive living-island events for every island', () => {
    expect(ISLAND_EVENTS).toHaveLength(88);
    for (const island of ISLANDS) {
      expect(eventsForIsland(island.id)).toHaveLength(4);
      expect(eventsForIsland(island.id).map((event) => event.order)).toEqual([1, 2, 3, 4]);
    }
  });

  it('contains three personal scenes and four trust levels per keeper', () => {
    expect(KEEPER_STORIES).toHaveLength(12);
    for (const keeper of ['lyra', 'kael', 'mira', 'oren'] as const) {
      expect(keeperStoriesFor(keeper)).toHaveLength(3);
      expect(keeperTrustLevel(keeper, [])).toBe(1);
      expect(keeperTrustLevel(keeper, [`keeper-story-${keeper}-1`, `keeper-story-${keeper}-2`, `keeper-story-${keeper}-3`])).toBe(4);
    }
  });

  it('documents the existing boosters and special pieces in the arsenal', () => {
    expect(ARSENAL_ENTRIES).toHaveLength(9);
    expect(ARSENAL_ENTRIES.filter((entry) => entry.category === 'booster')).toHaveLength(4);
    expect(ARSENAL_ENTRIES.filter((entry) => entry.category === 'special')).toHaveLength(5);
    expect(ARSENAL_ENTRIES.every((entry) => entry.name && entry.description && entry.hint)).toBe(true);
  });

  it('provides one repeatable task and one boss consequence for every island', () => {
    expect(ISLAND_TASKS).toHaveLength(ISLANDS.length * 3);
    expect(BOSS_CONSEQUENCES).toHaveLength(BOSS_DEFS.length);
    for (const island of ISLANDS) {
      const tasks = tasksForIsland(island.id);
      expect(tasks).toHaveLength(3);
      expect(taskForIsland(island.id)?.id).toBe(`island-task-${island.id}-stars`);
      expect(tasks.every((task) => task.target > 0 && task.rewardLabel)).toBe(true);
    }
    for (const boss of BOSS_DEFS) {
      const consequence = consequenceForBoss(boss.id);
      expect(consequence?.island).toBe(boss.island);
      expect(consequence?.text).toBeTruthy();
    }
    expect(taskForIsland(999)).toBeUndefined();
    expect(consequenceForBoss('missing-boss')).toBeUndefined();
  });

  it('opens the second chapter after the final island and unlocks scenes in order', () => {
    expect(CHAPTER_TWO_SCENES).toHaveLength(5);
    expect(chapterTwoUnlocked({ progress: { stars: {} }, bosses: { defeated: [] } })).toBe(false);
    expect(chapterTwoUnlocked({ progress: { stars: { '300': 1 } }, bosses: { defeated: [] } })).toBe(true);
    expect(chapterSceneUnlocked(1, [])).toBe(true);
    expect(chapterSceneUnlocked(2, [])).toBe(false);
    expect(chapterSceneUnlocked(2, ['chapter-two-echoes-1'])).toBe(true);
  });
});
