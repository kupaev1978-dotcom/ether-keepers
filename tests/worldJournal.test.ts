import { describe, expect, it } from 'vitest';
import { ISLANDS } from '../src/core/levels';
import { BOSS_DEFS } from '../src/core/bosses';
import { bossForEpisode, episodeForIsland, ISLAND_EPISODES, journalIslandState, unlockedKeeperIds } from '../src/core/worldJournal';

describe('World journal', () => {
  it('contains one complete five-beat episode for every island', () => {
    expect(ISLAND_EPISODES).toHaveLength(10);
    for (const episode of ISLAND_EPISODES) {
      expect([episode.opening, episode.meeting, episode.conflict, episode.recovery, episode.finale].every(Boolean)).toBe(true);
      expect(episode.localCharacter.name).toBeTruthy();
      expect(episodeForIsland(episode.island)).toEqual(episode);
      expect(bossForEpisode(episode.island)).toBeDefined();
    }
    expect(BOSS_DEFS).toHaveLength(10);
  });

  it('derives island progress from unlocks, restoration and boss defeat', () => {
    const base = { progress: { unlocked: 1, stars: {} }, islands: { restored: {} }, bosses: { defeated: [] }, collections: { artifacts: [] } };
    expect(journalIslandState(base, ISLANDS[0]!)).toBe('discovered');
    expect(journalIslandState(base, ISLANDS[1]!)).toBe('locked');
    expect(journalIslandState({ ...base, islands: { restored: { '1': 2 } } }, ISLANDS[0]!)).toBe('restored');
    const boss = bossForEpisode(1)!;
    expect(journalIslandState({ ...base, islands: { restored: { '1': 6 } }, bosses: { defeated: [boss.id] } }, ISLANDS[0]!)).toBe('complete');
  });

  it('exposes keeper unlocks consistently for the journal', () => {
    expect(unlockedKeeperIds({ progress: { unlocked: 1 }, bosses: { defeated: [] }, collections: { artifacts: [] } })).toEqual(['lyra']);
    expect(unlockedKeeperIds({ progress: { unlocked: 30 }, bosses: { defeated: ['boss-1'] }, collections: { artifacts: ['artifact-1'] } })).toEqual(['lyra', 'kael', 'mira', 'oren']);
  });
});
