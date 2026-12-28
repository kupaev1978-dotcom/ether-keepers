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
});
