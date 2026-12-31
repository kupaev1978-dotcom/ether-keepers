import { describe, expect, it } from 'vitest';
import {
  FUSION_UNLOCK_LEVEL,
  fusionUnlockedAt,
} from '../src/core/fusion';
import { ABILITY_DEFS, abilitiesUnlockedAt } from '../src/core/resonance';
import {
  STORY_ART_KINDS,
  STORY_IDS,
  STORY_MAX_MS,
  STORY_MIN_MS,
  STORY_SCENES,
  firstUnseenScene,
  markSceneSeen,
  sceneSeen,
  storyDuration,
  storySceneForLevel,
} from '../src/core/story';
import { LEVELS } from '../src/core/levels';
import { defaultSave, migrateSave, SCHEMA_VERSION } from '../src/save/db';

describe('Story scenes across the campaign', () => {
  it('covers the tutorial beats and every island finale with the right placement', () => {
    expect(STORY_SCENES.map((s) => [s.level, s.at])).toEqual([
      [1, 'before'],
      [2, 'before'],
      [3, 'before'],
      [5, 'before'],
      [10, 'after'],
      [30, 'after'],
      [60, 'after'],
      [90, 'after'],
      [120, 'after'],
      [150, 'after'],
      [180, 'after'],
      [210, 'after'],
      [240, 'after'],
      [270, 'after'],
      [300, 'after'],
    ]);
    expect(new Set(STORY_IDS).size).toBe(STORY_SCENES.length);
    for (const scene of STORY_SCENES) {
      expect(LEVELS.some((l) => l.id === scene.level), `уровень сцены ${scene.id}`).toBe(true);
      expect(scene.title.length).toBeGreaterThan(0);
      expect(STORY_ART_KINDS).toContain(scene.art);
      expect(scene.slides.length).toBeGreaterThanOrEqual(2);
      let total = 0;
      for (const slide of scene.slides) {
        expect(slide.text.length).toBeGreaterThan(10);
        expect(slide.ms).toBeGreaterThanOrEqual(1500);
        total += slide.ms;
      }
      expect(storyDuration(scene)).toBe(total);
      expect(total, `длительность ${scene.id}`).toBeGreaterThanOrEqual(STORY_MIN_MS);
      expect(total, `длительность ${scene.id}`).toBeLessThanOrEqual(STORY_MAX_MS);
    }
  });

  it('shows each scene once: skipping or finishing remembers it', () => {
    const store = { seen: [] as string[] };
    const scene = storySceneForLevel(1, 'before')!;
    expect(sceneSeen(store.seen, scene.id)).toBe(false);
    expect(firstUnseenScene(store.seen, 1, 'before')).toBe(scene);
    expect(markSceneSeen(store, scene.id)).toBe(true);
    expect(markSceneSeen(store, scene.id)).toBe(false);
    expect(store.seen).toEqual([scene.id]);
    expect(sceneSeen(store.seen, scene.id)).toBe(true);
    expect(firstUnseenScene(store.seen, 1, 'before')).toBeNull();
    // Чужая сцена не добавляется, а повтор не дублирует запись.
    expect(markSceneSeen(store, 'nope')).toBe(false);
    expect(store.seen).toEqual([scene.id]);
    expect(firstUnseenScene(store.seen, 10, 'after')?.id).toBe('story-fox');
    expect(firstUnseenScene(store.seen, 30, 'after')?.id).toBe('story-island-1');
    expect(firstUnseenScene(store.seen, 5, 'after')).toBeNull();
  });

  it('remembers seen scenes in the save without resetting progress', () => {
    const save = defaultSave();
    expect(save.story).toEqual({ seen: [] });
    save.progress.unlocked = 12;
    save.progress.stars['10'] = 3;
    markSceneSeen(save.story, 'story-egg');
    markSceneSeen(save.story, 'story-fox');
    const migrated = migrateSave(JSON.parse(JSON.stringify(save)));
    expect(migrated.version).toBe(SCHEMA_VERSION);
    expect(migrated.progress.unlocked).toBe(12);
    expect(migrated.progress.stars['10']).toBe(3);
    expect(migrated.story.seen).toEqual(['story-egg', 'story-fox']);
    // Повторное сохранение и просмотр уже виденной сцены ничего не добавляет.
    expect(markSceneSeen(migrated.story, 'story-fox')).toBe(false);
    expect(migrated.story.seen).toHaveLength(2);
  });
});

describe('Gradual tutorial', () => {
  it('opens abilities one per level from 3 to 8 and fusions at level 5', () => {
    expect(abilitiesUnlockedAt(1)).toHaveLength(0);
    expect(abilitiesUnlockedAt(2)).toHaveLength(0);
    expect(abilitiesUnlockedAt(3).map((a) => a.id)).toEqual(['fire-breath']);
    expect(abilitiesUnlockedAt(4).map((a) => a.id)).toEqual(['fire-breath', 'chain-lightning']);
    expect(abilitiesUnlockedAt(5).map((a) => a.id)).toEqual(['fire-breath', 'chain-lightning', 'aether-whirl']);
    expect(abilitiesUnlockedAt(6)).toHaveLength(4);
    expect(abilitiesUnlockedAt(7)).toHaveLength(5);
    expect(abilitiesUnlockedAt(8).map((a) => a.id)).toEqual(ABILITY_DEFS.map((a) => a.id));
    expect(abilitiesUnlockedAt(300)).toHaveLength(6);
    expect(FUSION_UNLOCK_LEVEL).toBe(5);
    expect(fusionUnlockedAt(4)).toBe(false);
    expect(fusionUnlockedAt(5)).toBe(true);
    expect(fusionUnlockedAt(10)).toBe(true);
  });
});
