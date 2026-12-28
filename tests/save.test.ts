import { describe, expect, it } from 'vitest';
import {
  defaultSave,
  exportSaveText,
  importSaveText,
  migrateSave,
  SCHEMA_VERSION,
} from '../src/save/db';

describe('Save schema and migrations', () => {
  it('returns defaults for junk input', () => {
    expect(migrateSave(null)).toEqual(defaultSave());
    expect(migrateSave('oops')).toEqual(defaultSave());
    expect(migrateSave([])).toEqual(defaultSave());
    expect(migrateSave(42)).toEqual(defaultSave());
  });

  it('keeps valid current-version data', () => {
    const save = defaultSave();
    save.progress.unlocked = 7;
    save.progress.stars['3'] = 2;
    save.progress.best['3'] = 4200;
    save.settings.sound = false;
    save.stats.wins = 12;
    expect(migrateSave(JSON.parse(exportSaveText(save)))).toEqual(save);
  });

  it('migrates a legacy v0 save with flat fields', () => {
    const legacy = {
      version: 0,
      unlockedLevel: 5,
      stars: { '1': 3, '2': 2 },
      best: { '1': 900 },
      settings: { sound: false, colorblind: true },
    };
    const migrated = migrateSave(legacy);
    expect(migrated.version).toBe(SCHEMA_VERSION);
    expect(migrated.progress.unlocked).toBe(5);
    expect(migrated.progress.stars).toEqual({ '1': 3, '2': 2 });
    expect(migrated.settings.sound).toBe(false);
    expect(migrated.settings.colorblind).toBe(true);
    expect(migrated.settings.music).toBe(true);
  });

  it('clamps impossible values and drops garbage fields', () => {
    const migrated = migrateSave({
      version: 1,
      progress: { unlocked: -4, stars: { '1': 99, '2': -3, '3': 'x' }, best: { '1': 'NaN' } },
      settings: { sound: 'yes' },
      stats: { wins: -1, losses: 3.7, totalScore: 'lots' },
    });
    expect(migrated.progress.unlocked).toBe(1);
    expect(migrated.progress.stars).toEqual({ '1': 3, '2': 0 });
    expect(migrated.progress.best).toEqual({});
    expect(migrated.settings.sound).toBe(true);
    expect(migrated.stats).toEqual({ wins: 0, losses: 3, totalScore: 0 });
  });

  it('importSaveText rejects files that are not saves', () => {
    expect(() => importSaveText('not json')).toThrow(/JSON/);
    expect(() => importSaveText('{"hello":"world"}')).toThrow(/сохранени/);
  });

  it('importSaveText accepts an exported save and old v0 files', () => {
    const save = defaultSave();
    save.progress.unlocked = 4;
    const restored = importSaveText(exportSaveText(save));
    expect(restored.progress.unlocked).toBe(4);
    const old = importSaveText(JSON.stringify({ version: 0, unlockedLevel: 2 }));
    expect(old.progress.unlocked).toBe(2);
  });

  it('upgrading the schema keeps the player progress', () => {
    // The screen version is independent from the save version: a newer build
    // reading an older save must keep every unlocked level and star.
    const old = migrateSave({ version: 1, progress: { unlocked: 9, stars: { '9': 3 } } });
    expect(old.progress.unlocked).toBe(9);
    expect(old.progress.stars['9']).toBe(3);
  });

  it('migrates v1 saves into v2 with clean economy defaults', () => {
    const migrated = migrateSave({
      version: 1,
      progress: { unlocked: 9, stars: { '9': 3 }, best: { '9': 100 } },
      settings: { sound: false },
      stats: { wins: 4, losses: 2, totalScore: 10 },
    });
    expect(migrated.version).toBe(SCHEMA_VERSION);
    expect(migrated.progress.unlocked).toBe(9);
    expect(migrated.settings.sound).toBe(false);
    expect(migrated.wallet).toEqual({ coins: 0, hammer: 0, shuffle: 0, moves: 0, starter: 0 });
    expect(migrated.streak).toEqual({ current: 0, best: 0 });
    expect(migrated.daily).toEqual({ lastClaimDay: null, cycleDay: 0 });
    expect(migrated.wheel).toEqual({ lastSpinDay: null });
    expect(migrated.quests).toEqual({ day: null, items: [], weekly: { weekKey: null, progress: 0, claimed: false } });
  });

  it('keeps economy data through export and import', () => {
    const save = defaultSave();
    save.wallet = { coins: 120, hammer: 2, shuffle: 1, moves: 0, starter: 3 };
    save.streak = { current: 3, best: 5 };
    save.daily = { lastClaimDay: '2026-09-04', cycleDay: 4 };
    save.wheel = { lastSpinDay: '2026-09-03' };
    save.quests = {
      day: '2026-09-04',
      items: [{ id: 'q1', kind: 'score', target: 2000, progress: 500, reward: 40, claimed: false }],
      weekly: { weekKey: '2026-08-31', progress: 2, claimed: false },
    };
    expect(importSaveText(exportSaveText(save))).toEqual(save);
  });

  it('sanitises broken economy fields', () => {
    const junk = migrateSave({
      version: 2,
      wallet: { coins: -5, hammer: 'x', moves: 2.9 },
      streak: { current: -2, best: 4 },
      daily: { lastClaimDay: 'nope', cycleDay: 99 },
      wheel: { lastSpinDay: 42 },
      quests: {
        day: 'bad',
        items: [
          { id: 'a', kind: 'unknown', target: 3 },
          { id: 'b', kind: 'win', target: 2, progress: 99, reward: 50, claimed: 'yes' },
        ],
        weekly: { weekKey: null, progress: 99, claimed: true },
      },
    });
    expect(junk.wallet).toEqual({ coins: 0, hammer: 0, shuffle: 0, moves: 2, starter: 0 });
    expect(junk.streak).toEqual({ current: 0, best: 4 });
    expect(junk.daily).toEqual({ lastClaimDay: null, cycleDay: 7 });
    expect(junk.wheel.lastSpinDay).toBeNull();
    expect(junk.quests.day).toBeNull();
    expect(junk.quests.items).toHaveLength(1);
    expect(junk.quests.items[0]).toMatchObject({ id: 'b', kind: 'win', target: 2, progress: 2, reward: 50, claimed: false });
    expect(junk.quests.weekly).toEqual({ weekKey: null, progress: 9, claimed: true });
  });
});
