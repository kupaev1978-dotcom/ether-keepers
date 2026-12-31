import { describe, expect, it } from 'vitest';
import { BOSS_IDS } from '../src/core/bosses';
import { ARTIFACTS, ARTIFACT_IDS, CRYSTALS, CRYSTAL_IDS, refreshCollections } from '../src/core/collections';
import { defaultSave, type SaveData } from '../src/save/db';

describe('Collections of crystals and artifacts', () => {
  it('has ten island crystals and twelve artifacts with unique ids', () => {
    expect(CRYSTALS).toHaveLength(10);
    expect(ARTIFACTS).toHaveLength(12);
    expect(new Set(CRYSTAL_IDS).size).toBe(10);
    expect(new Set(ARTIFACT_IDS).size).toBe(12);
    expect(CRYSTALS.map((c) => c.island)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    for (const item of [...CRYSTALS, ...ARTIFACTS]) {
      expect(item.name.length).toBeGreaterThan(0);
      expect(item.hint.length).toBeGreaterThan(0);
    }
  });

  it('unlocks nothing on a fresh save and stays idempotent', () => {
    const save = defaultSave();
    expect(refreshCollections(save).crystals).toEqual([]);
    expect(refreshCollections(save).artifacts).toEqual([]);
    expect(save.collections).toEqual({ crystals: [], artifacts: [] });
  });

  it('grants the island crystal and artifacts when an island is fully restored', () => {
    const save: SaveData = defaultSave();
    save.islands.restored = { '1': 6 };
    const unlocked = refreshCollections(save);
    expect(unlocked.crystals.map((c) => c.id)).toEqual(['crystal-emerald']);
    expect(unlocked.artifacts.map((a) => a.id).sort()).toEqual(['artifact-beacon', 'artifact-star']);
    expect(save.collections.crystals).toEqual(['crystal-emerald']);
    expect(save.collections.artifacts.sort()).toEqual(['artifact-beacon', 'artifact-star']);
    const again = refreshCollections(save);
    expect(again.crystals).toEqual([]);
    expect(again.artifacts).toEqual([]);
  });

  it('unlocks spark artifacts on growth stages', () => {
    const save: SaveData = defaultSave();
    save.spark.xp = 40;
    expect(refreshCollections(save).artifacts.map((a) => a.id)).toEqual(['artifact-wings']);
    save.spark.xp = 180;
    expect(refreshCollections(save).artifacts.map((a) => a.id)).toEqual(['artifact-scale']);
    save.spark.xp = 400;
    expect(refreshCollections(save).artifacts.map((a) => a.id)).toEqual(['artifact-crown']);
  });

  it('unlocks artifacts for the weekly chest, win streak and level 60', () => {
    const save: SaveData = defaultSave();
    save.quests.weekly.claimed = true;
    save.streak.best = 5;
    save.progress.stars = { '60': 2 };
    const unlocked = refreshCollections(save);
    expect(unlocked.artifacts.map((a) => a.id).sort()).toEqual(['artifact-chest', 'artifact-hero', 'artifact-threshold']);
    // Weekly chest resets next week, but the artifact stays forever.
    save.quests.weekly.claimed = false;
    expect(save.collections.artifacts).toContain('artifact-chest');
  });

  it('unlocks the arena cup and the boss seal for duels and bosses', () => {
    const save: SaveData = defaultSave();
    expect(BOSS_IDS).toHaveLength(13);
    save.duel.wins = 9;
    expect(refreshCollections(save).artifacts).toEqual([]);
    save.duel.wins = 10;
    save.bosses.defeated = BOSS_IDS.slice(0, 9);
    expect(refreshCollections(save).artifacts.map((a) => a.id)).toEqual(['artifact-champion']);
    save.bosses.defeated = [...BOSS_IDS];
    expect(refreshCollections(save).artifacts.map((a) => a.id)).toEqual(['artifact-seal']);
    expect(save.collections.artifacts).toEqual(['artifact-champion', 'artifact-seal']);
  });

  it('grants the tenth island crystal for restoring the Heart of Ether', () => {
    const save: SaveData = defaultSave();
    save.islands.restored = { '10': 6 };
    const unlocked = refreshCollections(save);
    expect(unlocked.crystals.map((c) => c.id)).toEqual(['crystal-ether']);
    expect(save.collections.crystals).toEqual(['crystal-ether']);
  });

  it('unlocks collectible artifacts after five optional medals of each type', () => {
    const save: SaveData = defaultSave();
    for (let level = 1; level <= 5; level++) {
      save.mastery.byLevel[String(level)] = ['combo', 'no-boosters'];
    }
    expect(refreshCollections(save).artifacts.map((a) => a.id).sort()).toEqual([
      'artifact-combo-medal',
      'artifact-pure-magic',
    ]);
    expect(save.collections.artifacts).toContain('artifact-combo-medal');
    expect(save.collections.artifacts).toContain('artifact-pure-magic');
    expect(refreshCollections(save).artifacts).toEqual([]);
  });
});
