import { describe, expect, it, vi } from 'vitest';
import {
  backupDateKey,
  defaultSave,
  exportSaveText,
  importSaveText,
  loadBackup,
  mergeClaimedOnImport,
  migrateSave,
  persistSave,
  saveBackup,
  SCHEMA_VERSION,
  validateSaveFile,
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
    save.mastery.byLevel['3'] = ['combo', 'no-boosters'];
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

  it('recognises saves strictly by version and required schema fields', () => {
    expect(validateSaveFile({ version: 9 })).not.toEqual([]);
    expect(validateSaveFile({ version: 0 })).not.toEqual([]);
    expect(validateSaveFile([])).not.toEqual([]);
    expect(() => importSaveText('{"version":9}')).toThrow(/сохранени/);
    expect(() => importSaveText('{"version":0}')).toThrow(/сохранени/);
    expect(() => importSaveText('{"version":1,"name":"чужой файл"}')).toThrow(/сохранени/);
    expect(() => importSaveText('{"version":17,"progress":{"unlocked":1,"stars":{},"best":{}}}')).toThrow(/более новой/);
    const current = defaultSave();
    expect(validateSaveFile(current)).toEqual([]);
    expect(validateSaveFile({ ...current, resume: undefined })).toContain('нет поля «resume»');
    expect(() => importSaveText(JSON.stringify({ version: 9, progress: { unlocked: 1, stars: {}, best: {} } }))).toThrow(
      /сохранени/,
    );
  });

  it('accepts old exports only when their own schema fields are present', () => {
    const legacy = importSaveText(JSON.stringify({ version: 0, unlockedLevel: 5, stars: { '1': 3 }, best: { '1': 900 } }));
    expect(legacy.version).toBe(SCHEMA_VERSION);
    expect(legacy.progress.unlocked).toBe(5);
    expect(legacy.progress.stars['1']).toBe(3);

    const v4 = {
      version: 4,
      progress: { unlocked: 31, stars: { '30': 3 }, best: { '30': 5000 } },
      settings: {},
      stats: {},
      wallet: { coins: 120 },
      streak: {},
      daily: {},
      wheel: {},
      quests: {},
      spark: {},
      islands: {},
      collections: {},
      duel: {},
      bosses: { defeated: [] },
    };
    const migrated = importSaveText(JSON.stringify(v4));
    expect(migrated.version).toBe(SCHEMA_VERSION);
    expect(migrated.progress.unlocked).toBe(31);
    expect(migrated.wallet.coins).toBe(120);
    expect(migrated.album).toEqual({ name: 'Лисёнок', photo: 0, memories: [] });
    expect(() => importSaveText(JSON.stringify({ ...v4, bosses: undefined }))).toThrow(/bosses/);
    expect(() =>
      importSaveText(
        JSON.stringify({
          version: 8,
          progress: { unlocked: 2, stars: {}, best: {} },
          settings: {},
          stats: {},
          wallet: {},
          streak: {},
          daily: {},
          wheel: {},
          quests: {},
          spark: {},
          islands: {},
          collections: {},
          duel: {},
          bosses: {},
          events: {},
          achievements: {},
          resonance: {},
        }),
      ),
    ).toThrow(/story/);
  });

  it('reports whether persistence succeeded so a failed save can be retried', async () => {
    vi.stubGlobal('indexedDB', undefined);
    try {
      const save = defaultSave();
      let written = 0;
      let stored = '';
      vi.stubGlobal('localStorage', {
        setItem: (_key: string, value: string) => {
          written++;
          stored = value;
        },
        getItem: () => null,
      });
      const pending = persistSave(save);
      save.progress.unlocked = 42;
      expect(await pending).toBe(true);
      expect(written).toBe(1);
      // The save is cloned before the first await, so later edits never leak into a write.
      expect((JSON.parse(stored) as { progress: { unlocked: number } }).progress.unlocked).toBe(1);
      vi.stubGlobal('localStorage', {
        setItem: () => {
          throw new Error('quota');
        },
        getItem: () => null,
      });
      expect(await persistSave(save)).toBe(false);
    } finally {
      vi.unstubAllGlobals();
    }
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

  it('migrates v2 saves into v3 with spark, islands and collections defaults', () => {
    const migrated = migrateSave({
      version: 2,
      progress: { unlocked: 61, stars: { '60': 3 } },
      wallet: { coins: 120, hammer: 2 },
      streak: { current: 1, best: 4 },
      spark: undefined,
      islands: undefined,
      collections: undefined,
    });
    expect(migrated.version).toBe(SCHEMA_VERSION);
    expect(migrated.progress.unlocked).toBe(61);
    expect(migrated.progress.stars['60']).toBe(3);
    expect(migrated.wallet.coins).toBe(120);
    expect(migrated.wallet.hammer).toBe(2);
    expect(migrated.spark).toEqual({ xp: 0, skin: 'emerald' });
    expect(migrated.islands).toEqual({ restored: {}, legacyRestored: {} });
    expect(migrated.collections).toEqual({ crystals: [], artifacts: [] });
  });

  it('sanitises spark, island and collection data', () => {
    const junk = migrateSave({
      version: 2,
      spark: { xp: -50, skin: 'rainbow' },
      islands: { restored: { '1': 99, '2': -3, '7': 4, '11': 9 } },
      collections: { crystals: ['crystal-emerald', 'crystal-emerald', 'fake'], artifacts: ['artifact-beacon', 42] },
    });
    expect(junk.spark).toEqual({ xp: 0, skin: 'emerald' });
    expect(junk.islands.restored).toEqual({ '1': 6, '7': 4, '11': 6 });
    expect(junk.islands.legacyRestored).toEqual({ '1': 6, '7': 4, '11': 6 });
    expect(junk.collections.crystals).toEqual(['crystal-emerald']);
    expect(junk.collections.artifacts).toEqual(['artifact-beacon']);
    const good = migrateSave({
      version: 3,
      spark: { xp: 210, skin: 'violet' },
      islands: { restored: { '1': 4, '5': 1, '10': 6 } },
      collections: { crystals: ['crystal-azure'], artifacts: ['artifact-star'] },
    });
    expect(good.spark).toEqual({ xp: 210, skin: 'violet' });
    expect(good.islands.restored).toEqual({ '1': 4, '5': 1, '10': 6 });
    expect(good.collections.crystals).toEqual(['crystal-azure']);
    expect(good.collections.artifacts).toEqual(['artifact-star']);
  });

  it('migrates v3 saves into v4 with duel and boss defaults', () => {
    const migrated = migrateSave({
      version: 3,
      progress: { unlocked: 31, stars: { '30': 3 } },
      wallet: { coins: 45, hammer: 1 },
      spark: { xp: 120, skin: 'amber' },
      islands: { restored: { '1': 2 } },
      collections: { crystals: [], artifacts: ['artifact-beacon'] },
    });
    expect(migrated.version).toBe(SCHEMA_VERSION);
    expect(migrated.progress.unlocked).toBe(31);
    expect(migrated.progress.stars['30']).toBe(3);
    expect(migrated.wallet).toEqual({ coins: 45, hammer: 1, shuffle: 0, moves: 0, starter: 0 });
    expect(migrated.spark).toEqual({ xp: 120, skin: 'amber' });
    expect(migrated.islands.restored).toEqual({ '1': 2 });
    expect(migrated.islands.legacyRestored).toEqual({ '1': 2 });
    expect(migrated.collections.artifacts).toEqual(['artifact-beacon']);
    expect(migrated.duel).toEqual({ rating: 0, wins: 0, losses: 0, draws: 0, matches: 0 });
    expect(migrated.bosses).toEqual({ defeated: [] });
  });

  it('sanitises duel and boss data and keeps it through export and import', () => {
    const junk = migrateSave({
      version: 4,
      duel: { rating: -50, wins: 2.7, losses: 'x', draws: -1, matches: -3 },
      bosses: { defeated: ['boss-roots', 'boss-roots', 'fake', 42, 'boss-tides'] },
    });
    expect(junk.duel).toEqual({ rating: 0, wins: 2, losses: 0, draws: 0, matches: 0 });
    expect(junk.bosses.defeated).toEqual(['boss-roots', 'boss-tides']);
    const save = defaultSave();
    save.duel = { rating: 245, wins: 9, losses: 3, draws: 1, matches: 13 };
    save.bosses.defeated = ['boss-roots', 'boss-tides'];
    expect(importSaveText(exportSaveText(save))).toEqual(save);
    expect(migrateSave(JSON.parse(exportSaveText(save))).duel.rating).toBe(245);
  });

  it('migrates v4 saves into v5 with event and achievement defaults', () => {
    const migrated = migrateSave({
      version: 4,
      progress: { unlocked: 181, stars: { '180': 3 } },
      wallet: { coins: 320, hammer: 2 },
      duel: { rating: 245, wins: 9, losses: 3, draws: 1, matches: 13 },
      bosses: { defeated: ['boss-roots', 'boss-wind'] },
      islands: { restored: { '6': 2 } },
    });
    expect(migrated.version).toBe(SCHEMA_VERSION);
    expect(migrated.progress.unlocked).toBe(181);
    expect(migrated.progress.stars['180']).toBe(3);
    expect(migrated.wallet.coins).toBe(320);
    expect(migrated.duel.rating).toBe(245);
    expect(migrated.bosses.defeated).toEqual(['boss-roots', 'boss-wind']);
    expect(migrated.islands.restored).toEqual({ '6': 2 });
    expect(migrated.events).toEqual({ season: '', points: 0, claimed: [], completed: [] });
    expect(migrated.achievements).toEqual({ claimed: [] });
  });

  it('sanitises event and achievement data and keeps it through export and import', () => {
    const junk = migrateSave({
      version: 5,
      events: { season: 'nope', points: -10, claimed: ['m1', 'm1', 'bad', 2], completed: ['winter', 'winter', 'fake'] },
      achievements: { claimed: ['ach-first-win', 'ach-first-win', 'nope', 3] },
    });
    expect(junk.events).toEqual({ season: '', points: 0, claimed: ['m1'], completed: ['winter'] });
    expect(junk.achievements.claimed).toEqual(['ach-first-win']);
    const save = defaultSave();
    save.events = { season: 'winter', points: 200, claimed: ['m1', 'm2'], completed: ['autumn'] };
    save.achievements.claimed = ['ach-first-win', 'ach-ten-wins'];
    expect(importSaveText(exportSaveText(save))).toEqual(save);
    const migrated = migrateSave(JSON.parse(exportSaveText(save)));
    expect(migrated.events).toEqual(save.events);
    expect(migrated.achievements).toEqual(save.achievements);
  });

  it('migrates v5 saves into v6 with the default resonance ability', () => {
    const migrated = migrateSave({
      version: 5,
      progress: { unlocked: 45, stars: { '44': 3 } },
      wallet: { coins: 180, hammer: 1 },
      events: { season: 'winter', points: 70, claimed: ['m1'], completed: [] },
      achievements: { claimed: ['ach-first-win'] },
    });
    expect(migrated.version).toBe(SCHEMA_VERSION);
    expect(migrated.progress.unlocked).toBe(45);
    expect(migrated.progress.stars['44']).toBe(3);
    expect(migrated.events).toEqual({ season: 'winter', points: 70, claimed: ['m1'], completed: [] });
    expect(migrated.achievements.claimed).toEqual(['ach-first-win']);
    expect(migrated.resonance).toEqual({ ability: 'fire-breath' });
  });

  it('sanitises the resonance ability and keeps it through export and import', () => {
    expect(migrateSave({ version: 6, resonance: { ability: 'nope' } }).resonance).toEqual({ ability: 'fire-breath' });
    expect(migrateSave({ version: 6, resonance: { ability: 42 } }).resonance).toEqual({ ability: 'fire-breath' });
    const save = defaultSave();
    save.resonance.ability = 'heart-of-aether';
    expect(importSaveText(exportSaveText(save))).toEqual(save);
    expect(migrateSave(JSON.parse(exportSaveText(save))).resonance.ability).toBe('heart-of-aether');
  });

  it('migrates v6 saves into v7 with fast animations off and shake on', () => {
    const migrated = migrateSave({
      version: 6,
      progress: { unlocked: 18, stars: { '17': 3 } },
      settings: { sound: false, music: false, colorblind: true },
    });
    expect(migrated.version).toBe(SCHEMA_VERSION);
    expect(migrated.progress.unlocked).toBe(18);
    expect(migrated.settings.sound).toBe(false);
    expect(migrated.settings.colorblind).toBe(true);
    expect(migrated.settings.fastAnimations).toBe(false);
    expect(migrated.settings.shake).toBe(true);
    const junk = migrateSave({ version: 7, settings: { fastAnimations: 'yes', shake: 0 } });
    expect(junk.settings.fastAnimations).toBe(false);
    expect(junk.settings.shake).toBe(true);
  });

  it('migrates v7 saves into v8 with empty story progress and sanitises seen scenes', () => {
    const migrated = migrateSave({
      version: 7,
      progress: { unlocked: 11, stars: { '10': 3 } },
      resonance: { ability: 'heart-of-aether' },
    });
    expect(migrated.version).toBe(SCHEMA_VERSION);
    expect(migrated.progress.unlocked).toBe(11);
    expect(migrated.progress.stars['10']).toBe(3);
    expect(migrated.resonance.ability).toBe('heart-of-aether');
    expect(migrated.story).toEqual({ seen: [] });
    const junk = migrateSave({
      version: 8,
      story: { seen: ['story-egg', 'story-egg', 'fake', 42, 'story-fox'] },
    });
    expect(junk.story).toEqual({ seen: ['story-egg', 'story-fox'] });
    const save = defaultSave();
    save.story.seen = ['story-tree'];
    expect(importSaveText(exportSaveText(save))).toEqual(save);
    expect(migrateSave(JSON.parse(exportSaveText(save))).story.seen).toEqual(['story-tree']);
  });

  it('migrates v8 saves into v9 with an empty inhabitant album', () => {
    const migrated = migrateSave({
      version: 8,
      progress: { unlocked: 10, stars: { '10': 3 } },
      story: { seen: ['story-fox'] },
    });
    expect(migrated.version).toBe(SCHEMA_VERSION);
    expect(migrated.progress.stars['10']).toBe(3);
    expect(migrated.story.seen).toEqual(['story-fox']);
    expect(migrated.album).toEqual({ name: 'Лисёнок', photo: 0, memories: [] });
    const junk = migrateSave({
      version: 9,
      album: {
        name: 42,
        photo: 2.9,
        memories: [{ id: 'meet-fox', day: '2026-12-29' }, { id: 'meet-fox' }, { id: 'bad' }, 5],
      },
    });
    expect(junk.album).toEqual({ name: 'Лисёнок', photo: 2, memories: [{ id: 'meet-fox', day: '2026-12-29' }] });
    const save = defaultSave();
    save.album.name = 'Облачко';
    save.album.photo = 1;
    expect(importSaveText(exportSaveText(save))).toEqual(save);
  });

  it('migrates v10 saves into v12 with empty optional mastery and preserves existing progress', () => {
    const migrated = migrateSave({
      version: 10,
      progress: { unlocked: 31, stars: { '30': 3 }, best: { '30': 7200 } },
      story: { seen: ['story-fox', 'story-island-1'] },
      album: { name: 'Облачко', photo: 1, memories: [] },
    });
    expect(migrated.version).toBe(SCHEMA_VERSION);
    expect(migrated.progress.unlocked).toBe(31);
    expect(migrated.progress.stars['30']).toBe(3);
    expect(migrated.story.seen).toEqual(['story-fox', 'story-island-1']);
    expect(migrated.album.name).toBe('Облачко');
    expect(migrated.mastery).toEqual({ byLevel: {} });

    const junk = migrateSave({ version: 11, mastery: { byLevel: { '1': ['combo', 'fake'], '999': ['no-boosters'], '1501': ['combo'] } } });
    expect(junk.mastery).toEqual({ byLevel: { '1': ['combo'], '999': ['no-boosters'] } });
  });

  it('migrates v13 saves with a default world journal', () => {
    const migrated = migrateSave({
      version: 13,
      progress: { unlocked: 30, stars: { '1': 3 }, best: {} },
      collections: { artifacts: ['artifact-beacon'], crystals: [] },
    });
    expect(migrated.version).toBe(SCHEMA_VERSION);
    expect(migrated.journal).toEqual({ keeper: 'lyra', openedKeepers: ['lyra'], readEpisodes: [], readEvents: [], readKeeperStories: [], readChapterScenes: [], keeperTrust: { lyra: 1 } });
  });

  it('sanitises world journal selections and episode ids', () => {
    const migrated = migrateSave({
      version: 14,
      journal: {
        keeper: 'unknown',
        openedKeepers: ['lyra', 'kael', 'lyra', 'fake'],
        readEpisodes: ['island-episode-1', 'island-episode-1', 'island-episode-11', 'bad'],
      },
    });
    expect(migrated.journal).toEqual({ keeper: 'lyra', openedKeepers: ['lyra', 'kael'], readEpisodes: ['island-episode-1'], readEvents: [], readKeeperStories: [], readChapterScenes: [], keeperTrust: { lyra: 1 } });
  });
});


describe('Dated in-game backup and one-shot reward protection', () => {
  it('backupDateKey formats a local date as YYYY-MM-DD', () => {
    expect(backupDateKey(new Date(2027, 0, 5))).toBe('2027-01-05');
    expect(backupDateKey(new Date(2026, 11, 31))).toBe('2026-12-31');
  });

  it('saveBackup/loadBackup round-trips through localStorage fallback', async () => {
    vi.stubGlobal('indexedDB', undefined);
    try {
      const store = new Map<string, string>();
      vi.stubGlobal('localStorage', {
        setItem: (key: string, value: string) => store.set(key, value),
        getItem: (key: string) => store.get(key) ?? null,
      });
      expect(await loadBackup()).toBeNull();
      const save = defaultSave();
      save.progress.unlocked = 17;
      const dateKey = await saveBackup(save);
      expect(dateKey).toBe(backupDateKey());
      // Mutating the source afterwards must not leak into the stored copy.
      save.progress.unlocked = 99;
      const backup = await loadBackup();
      expect(backup?.dateKey).toBe(dateKey);
      expect(backup?.data.progress.unlocked).toBe(17);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('mergeClaimedOnImport keeps one-shot rewards claimed after importing an older copy', () => {
    const current = defaultSave();
    current.achievements.claimed = ['first-win', 'star-10'];
    current.events.season = 'winter-fair';
    current.events.claimed = ['winter-100'];
    current.events.completed = ['autumn'];
    current.quests.items = [
      { id: 'q-win', kind: 'win', target: 3, progress: 3, reward: 50, claimed: true },
    ];
    current.quests.weekly = { weekKey: '2027-W01', progress: 3, claimed: true };
    current.daily.lastClaimDay = '2027-01-01';
    current.wheel.lastSpinDay = '2027-01-01';

    const next = defaultSave();
    next.progress.unlocked = 3;
    next.events.season = 'winter-fair';
    next.quests.items = [
      { id: 'q-win', kind: 'win', target: 3, progress: 0, reward: 50, claimed: false },
    ];
    next.quests.weekly = { weekKey: '2027-W01', progress: 0, claimed: false };

    const merged = mergeClaimedOnImport(current, next);
    expect(merged.progress.unlocked).toBe(3);
    expect(merged.achievements.claimed).toEqual(expect.arrayContaining(['first-win', 'star-10']));
    expect(merged.events.claimed).toContain('winter-100');
    expect(merged.events.completed).toContain('autumn');
    expect(merged.quests.items[0].claimed).toBe(true);
    expect(merged.quests.weekly.claimed).toBe(true);
    expect(merged.daily.lastClaimDay).toBe('2027-01-01');
    expect(merged.wheel.lastSpinDay).toBe('2027-01-01');
  });

  it('mergeClaimedOnImport does not carry event milestones across different seasons', () => {
    const current = defaultSave();
    current.events.season = 'winter-fair';
    current.events.claimed = ['winter-100'];
    const next = defaultSave();
    next.events.season = 'spring-market';
    const merged = mergeClaimedOnImport(current, next);
    expect(merged.events.claimed).toEqual([]);
  });
});

