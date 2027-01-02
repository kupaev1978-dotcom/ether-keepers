import { ACHIEVEMENT_IDS } from '../core/achievements';
import { emptyAlbum, normalizeAlbum, type AlbumState } from '../core/album';
import { BOSS_IDS } from '../core/bosses';
import { ARTIFACT_IDS, CRYSTAL_IDS } from '../core/collections';
import { defaultDuelState, type DuelState } from '../core/duel';
import {
  QUEST_KINDS,
  WEEKLY_CHEST_TARGET,
  type DailyState,
  type QuestItemState,
  type QuestKind,
  type QuestsState,
  type ResourceWallet,
  type StreakState,
  type Wallet,
  type WheelState,
} from '../core/economy';
import { EVENT_MILESTONE_IDS, SEASON_IDS, defaultEventState, type EventState } from '../core/events';
import { ISLAND_IDS } from '../core/islands';
import { DEFAULT_ABILITY, isAbilityId } from '../core/resonance';
import { SPARK_SKINS, type SparkState } from '../core/spark';
import { STORY_IDS } from '../core/story';
import { normalizeResume, type ResumeSnapshot } from '../core/resume';
import { emptyMastery, normalizeMastery, type MasteryState } from '../core/mastery';
import { emptyCosmetics, normalizeCosmetics, type CosmeticState } from '../core/cosmetics';
import { KEEPER_IDS, normalizeKeeperId } from '../core/keepers';
import { ISLAND_EVENT_IDS } from '../core/livingIslands';
import { KEEPER_STORY_IDS } from '../core/keeperStories';
import { CHAPTER_TWO_SCENE_IDS } from '../core/chapters';

/** IndexedDB persistence with explicit schema versioning and pure migrations. */

export const SCHEMA_VERSION = 16;
const DB_NAME = 'ether-keepers';
const DB_VERSION = 1;
const STORE = 'kv';
const SAVE_KEY = 'save';
const LS_KEY = 'ether-keepers-save';
const BACKUP_KEY = 'save-backup';
const LS_BACKUP_KEY = 'ether-keepers-save-backup';

export interface Settings {
  sound: boolean;
  music: boolean;
  reduceMotion: boolean;
  colorblind: boolean;
  lives: boolean;
  fastAnimations: boolean;
  shake: boolean;
}

export interface Progress {
  unlocked: number;
  stars: Record<string, number>;
  best: Record<string, number>;
}

export interface Stats {
  wins: number;
  losses: number;
  totalScore: number;
}

export interface SaveData {
  version: number;
  progress: Progress;
  settings: Settings;
  stats: Stats;
  wallet: Wallet;
  resources: ResourceWallet;
  streak: StreakState;
  daily: DailyState;
  wheel: WheelState;
  quests: QuestsState;
  spark: SparkState;
  islands: { restored: Record<string, number>; legacyRestored: Record<string, number> };
  collections: { crystals: string[]; artifacts: string[] };
  cosmetics: CosmeticState;
  duel: DuelState;
  bosses: { defeated: string[] };
  events: EventState;
  achievements: { claimed: string[] };
  /** Выбранная перед уровнем активная способность Искры. */
  resonance: { ability: string };
  /** Просмотренные однократные сюжетные сцены кампании. */
  story: { seen: string[] };
  /** Необязательные мастерские медали по уровням, без влияния на прогресс кампании. */
  mastery: MasteryState;
  /** Альбом обитателей: имя, фото и книга воспоминаний. */
  album: AlbumState;
  /** Журнал мира: хранитель, доверие и открытые сюжетные записи. */
  journal: {
    keeper: string;
    openedKeepers: string[];
    readEpisodes: string[];
    readEvents: string[];
    readKeeperStories: string[];
    readChapterScenes: string[];
    keeperTrust: Record<string, number>;
  };
  /** Незавершённая партия для продолжения после сворачивания. */
  resume: ResumeSnapshot | null;
}

export function defaultSave(): SaveData {
  return {
    version: SCHEMA_VERSION,
    progress: { unlocked: 1, stars: {}, best: {} },
    settings: {
      sound: true,
      music: true,
      reduceMotion: false,
      colorblind: false,
      lives: false,
      fastAnimations: false,
      shake: true,
    },
    stats: { wins: 0, losses: 0, totalScore: 0 },
    wallet: { coins: 0, hammer: 0, shuffle: 0, moves: 0, starter: 0 },
    resources: { crystals: 0, tickets: 0 },
    streak: { current: 0, best: 0 },
    daily: { lastClaimDay: null, cycleDay: 0 },
    wheel: { lastSpinDay: null },
    quests: { day: null, items: [], weekly: { weekKey: null, progress: 0, claimed: false } },
    spark: { xp: 0, skin: 'emerald' },
    islands: { restored: {}, legacyRestored: {} },
    collections: { crystals: [], artifacts: [] },
    cosmetics: emptyCosmetics(),
    duel: defaultDuelState(),
    bosses: { defeated: [] },
    events: defaultEventState(),
    achievements: { claimed: [] },
    resonance: { ability: DEFAULT_ABILITY },
    story: { seen: [] },
    mastery: emptyMastery(),
    album: emptyAlbum(),
    journal: { keeper: 'lyra', openedKeepers: ['lyra'], readEpisodes: [], readEvents: [], readKeeperStories: [], readChapterScenes: [], keeperTrust: { lyra: 1 } },
    resume: null,
  };
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function numberOf(v: unknown, fallback: number): number {
  return typeof v === 'number' && Number.isFinite(v) ? v : fallback;
}

function booleanOf(v: unknown, fallback: boolean): boolean {
  return typeof v === 'boolean' ? v : fallback;
}

function nonNegInt(v: unknown, fallback = 0): number {
  return Math.max(0, Math.floor(numberOf(v, fallback)));
}

function dayKeyOf(v: unknown): string | null {
  return typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null;
}

function seasonIdOf(v: unknown): string {
  return typeof v === 'string' && SEASON_IDS.includes(v) ? v : '';
}

function numberMap(v: unknown): Record<string, number> {
  const out: Record<string, number> = {};
  if (!isRecord(v)) return out;
  for (const [k, val] of Object.entries(v)) {
    if (typeof val === 'number' && Number.isFinite(val)) out[k] = val;
  }
  return out;
}

function questItemsOf(v: unknown): QuestItemState[] {
  if (!Array.isArray(v)) return [];
  const items: QuestItemState[] = [];
  for (const raw of v) {
    if (!isRecord(raw)) continue;
    const kind = raw.kind;
    if (typeof kind !== 'string' || !QUEST_KINDS.includes(kind as QuestKind)) continue;
    const id = typeof raw.id === 'string' ? raw.id : null;
    const target = nonNegInt(raw.target);
    if (!id || target < 1) continue;
    items.push({
      id,
      kind: kind as QuestKind,
      target,
      progress: Math.min(target, nonNegInt(raw.progress)),
      reward: nonNegInt(raw.reward, 30),
      claimed: booleanOf(raw.claimed, false),
    });
  }
  return items.slice(0, 3);
}

/**
 * Pure migration entry point. Accepts any historical or partially corrupted
 * save and always returns a valid, complete SaveData for SCHEMA_VERSION.
 */
export function migrateSave(raw: unknown): SaveData {
  const base = defaultSave();
  if (!isRecord(raw)) return base;
  let data: Record<string, unknown> = { ...raw };
  let version = numberOf(data.version, 0);

  // v0 -> v1: flat legacy shape { unlockedLevel, stars, best } moved into progress.
  if (version < 1) {
    const legacyProgress = isRecord(data.progress) ? data.progress : {};
    data = {
      ...data,
      version: 1,
      progress: {
        unlocked: legacyProgress.unlocked ?? data.unlockedLevel ?? 1,
        stars: legacyProgress.stars ?? data.stars ?? {},
        best: legacyProgress.best ?? data.best ?? {},
      },
    };
    version = 1;
  }

  // v1 -> v2: economy fields (wallet, streak, daily, wheel, quests) are added
  // with defaults below; old saves keep all of their progress and stars.
  // v2 -> v3: spark growth, island restoration and collections are added below.
  // v3 -> v4: duels (rating, league stats) and defeated island bosses are added below.
  // v4 -> v5: seasonal events and claimed achievements are added below.
  // v5 -> v6: the chosen resonance ability is added below.
  // v6 -> v7: animation speed and board shake preferences are added below.
  // v7 -> v8: seen story scenes are added below.
  // v8 -> v9: the inhabitant album with memories is added below.
  // v9 -> v10: record which restored buildings retain their old star prices.
  // v10 -> v11: the unfinished session snapshot for resuming after backgrounding.
  // v11 -> v12: optional mastery medals are added without changing level progress.
  // v12 -> v13: cosmetic resources and the cosmetic collection are added.
  // v13 -> v14: the world journal and keeper roster are added.
  // v14 -> v15: living island events, keeper stories and trust levels are added.
  // v15 -> v16: the second story chapter is added to the world journal.
  const sourceVersion = version;

  const progressSrc = isRecord(data.progress) ? data.progress : {};
  const settingsSrc = isRecord(data.settings) ? data.settings : {};
  const statsSrc = isRecord(data.stats) ? data.stats : {};
  const walletSrc = isRecord(data.wallet) ? data.wallet : {};
  const resourcesSrc = isRecord(data.resources) ? data.resources : {};
  const streakSrc = isRecord(data.streak) ? data.streak : {};
  const dailySrc = isRecord(data.daily) ? data.daily : {};
  const wheelSrc = isRecord(data.wheel) ? data.wheel : {};
  const questsSrc = isRecord(data.quests) ? data.quests : {};
  const weeklySrc = isRecord(questsSrc.weekly) ? questsSrc.weekly : {};
  const sparkSrc = isRecord(data.spark) ? data.spark : {};
  const islandsSrc = isRecord(data.islands) ? data.islands : {};
  const restoredSrc = isRecord(islandsSrc.restored) ? islandsSrc.restored : {};
  const legacyRestoredSrc = isRecord(islandsSrc.legacyRestored) ? islandsSrc.legacyRestored : {};
  const collectionsSrc = isRecord(data.collections) ? data.collections : {};
  const duelSrc = isRecord(data.duel) ? data.duel : {};
  const bossesSrc = isRecord(data.bosses) ? data.bosses : {};
  const eventsSrc = isRecord(data.events) ? data.events : {};
  const achievementsSrc = isRecord(data.achievements) ? data.achievements : {};
  const resonanceSrc = isRecord(data.resonance) ? data.resonance : {};
  const storySrc = isRecord(data.story) ? data.story : {};
  const journalSrc = isRecord(data.journal) ? data.journal : {};

  const unlocked = Math.max(1, Math.floor(numberOf(progressSrc.unlocked, base.progress.unlocked)));
  const stars = numberMap(progressSrc.stars);
  for (const [k, v] of Object.entries(stars)) stars[k] = Math.max(0, Math.min(3, Math.round(v)));

  const streakCurrent = nonNegInt(streakSrc.current);

  const restored: Record<string, number> = {};
  for (const islandId of ISLAND_IDS) {
    const count = Math.min(6, nonNegInt(restoredSrc[String(islandId)]));
    if (count > 0) restored[String(islandId)] = count;
  }
  const legacyRestored: Record<string, number> = {};
  for (const islandId of ISLAND_IDS) {
    const count = sourceVersion < 10 ? restored[String(islandId)] ?? 0 : Math.min(restored[String(islandId)] ?? 0, nonNegInt(legacyRestoredSrc[String(islandId)]));
    if (count > 0) legacyRestored[String(islandId)] = count;
  }
  // Previous saves paid the former [2, 3, 4, 5, 6, 7] price list. Keep those
  // restored buildings grandfathered; newly restored ones use current prices.
  const skin = typeof sparkSrc.skin === 'string' && SPARK_SKINS.some((s) => s.id === sparkSrc.skin) ? sparkSrc.skin : 'emerald';
  const collectionIds = (value: unknown, allowed: string[]): string[] =>
    Array.isArray(value) ? [...new Set(value.filter((id): id is string => typeof id === 'string' && allowed.includes(id)))] : [];
  const keeperTrust: Record<string, number> = {};
  const trustSrc = isRecord(journalSrc.keeperTrust) ? journalSrc.keeperTrust : {};
  for (const keeperId of KEEPER_IDS) {
    const value = nonNegInt(trustSrc[keeperId], base.journal.keeperTrust[keeperId] ?? 0);
    if (value > 0) keeperTrust[keeperId] = Math.min(4, Math.max(1, value));
  }

  return {
    version: SCHEMA_VERSION,
    progress: {
      unlocked,
      stars,
      best: numberMap(progressSrc.best),
    },
    settings: {
      sound: booleanOf(settingsSrc.sound, base.settings.sound),
      music: booleanOf(settingsSrc.music, base.settings.music),
      reduceMotion: booleanOf(settingsSrc.reduceMotion, base.settings.reduceMotion),
      colorblind: booleanOf(settingsSrc.colorblind, base.settings.colorblind),
      lives: booleanOf(settingsSrc.lives, base.settings.lives),
      fastAnimations: booleanOf(settingsSrc.fastAnimations, base.settings.fastAnimations),
      shake: booleanOf(settingsSrc.shake, base.settings.shake),
    },
    stats: {
      wins: Math.max(0, Math.floor(numberOf(statsSrc.wins, 0))),
      losses: Math.max(0, Math.floor(numberOf(statsSrc.losses, 0))),
      totalScore: Math.max(0, Math.floor(numberOf(statsSrc.totalScore, 0))),
    },
    wallet: {
      coins: nonNegInt(walletSrc.coins),
      hammer: nonNegInt(walletSrc.hammer),
      shuffle: nonNegInt(walletSrc.shuffle),
      moves: nonNegInt(walletSrc.moves),
      starter: nonNegInt(walletSrc.starter),
    },
    resources: {
      crystals: nonNegInt(resourcesSrc.crystals),
      tickets: nonNegInt(resourcesSrc.tickets),
    },
    streak: {
      current: streakCurrent,
      best: Math.max(nonNegInt(streakSrc.best), streakCurrent),
    },
    daily: {
      lastClaimDay: dayKeyOf(dailySrc.lastClaimDay),
      cycleDay: Math.min(7, nonNegInt(dailySrc.cycleDay)) % 8,
    },
    wheel: {
      lastSpinDay: dayKeyOf(wheelSrc.lastSpinDay),
    },
    quests: {
      day: dayKeyOf(questsSrc.day),
      items: questItemsOf(questsSrc.items),
      weekly: {
        weekKey: dayKeyOf(weeklySrc.weekKey),
        progress: Math.min(WEEKLY_CHEST_TARGET, nonNegInt(weeklySrc.progress)),
        claimed: booleanOf(weeklySrc.claimed, false),
      },
    },
    spark: {
      xp: nonNegInt(sparkSrc.xp),
      skin,
    },
    islands: { restored, legacyRestored },
    collections: {
      crystals: collectionIds(collectionsSrc.crystals, CRYSTAL_IDS),
      artifacts: collectionIds(collectionsSrc.artifacts, ARTIFACT_IDS),
    },
    cosmetics: normalizeCosmetics(data.cosmetics),
    duel: {
      rating: Math.min(999999, nonNegInt(duelSrc.rating)),
      wins: nonNegInt(duelSrc.wins),
      losses: nonNegInt(duelSrc.losses),
      draws: nonNegInt(duelSrc.draws),
      matches: nonNegInt(duelSrc.matches),
    },
    bosses: {
      defeated: collectionIds(bossesSrc.defeated, BOSS_IDS),
    },
    events: {
      season: seasonIdOf(eventsSrc.season),
      points: Math.min(999999, nonNegInt(eventsSrc.points)),
      claimed: collectionIds(eventsSrc.claimed, EVENT_MILESTONE_IDS),
      completed: collectionIds(eventsSrc.completed, SEASON_IDS),
    },
    achievements: {
      claimed: collectionIds(achievementsSrc.claimed, ACHIEVEMENT_IDS),
    },
    resonance: {
      ability: isAbilityId(resonanceSrc.ability) ? resonanceSrc.ability : DEFAULT_ABILITY,
    },
    story: {
      seen: collectionIds(storySrc.seen, STORY_IDS),
    },
    mastery: normalizeMastery(data.mastery),
    album: normalizeAlbum(data.album),
    journal: {
      keeper: normalizeKeeperId(journalSrc.keeper),
      openedKeepers: Array.isArray(journalSrc.openedKeepers)
        ? collectionIds(journalSrc.openedKeepers, KEEPER_IDS)
        : base.journal.openedKeepers,
      readEpisodes: Array.isArray(journalSrc.readEpisodes)
        ? [...new Set(journalSrc.readEpisodes.filter((id): id is string => typeof id === 'string' && /^island-episode-([1-9]|10)$/.test(id)).slice(0, 10))]
        : [],
      readEvents: collectionIds(journalSrc.readEvents, ISLAND_EVENT_IDS),
      readKeeperStories: collectionIds(journalSrc.readKeeperStories, KEEPER_STORY_IDS),
      readChapterScenes: collectionIds(journalSrc.readChapterScenes, CHAPTER_TWO_SCENE_IDS),
      keeperTrust,
    },
    resume: sourceVersion >= 11 ? normalizeResume(data.resume) : null,
  };
}

function reqToPromise<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('IndexedDB request failed'));
  });
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not available'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Не удалось открыть базу данных'));
  });
}

export async function loadSave(): Promise<SaveData> {
  try {
    const db = await openDb();
    const raw = await reqToPromise(db.transaction(STORE, 'readonly').objectStore(STORE).get(SAVE_KEY));
    db.close();
    if (raw !== undefined) return migrateSave(raw);
  } catch {
    // fall through to localStorage
  }
  try {
    const text = typeof localStorage !== 'undefined' ? localStorage.getItem(LS_KEY) : null;
    if (text) return migrateSave(JSON.parse(text) as unknown);
  } catch {
    // ignore broken storage
  }
  return defaultSave();
}

export async function persistSave(data: SaveData): Promise<boolean> {
  const payload =
    typeof structuredClone === 'function' ? structuredClone(data) : (JSON.parse(JSON.stringify(data)) as SaveData);
  try {
    const db = await openDb();
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE, 'readwrite');
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error ?? new Error('IndexedDB transaction failed'));
        tx.onabort = () => reject(tx.error ?? new Error('IndexedDB transaction aborted'));
        tx.objectStore(STORE).put(payload, SAVE_KEY);
      });
      return true;
    } finally {
      db.close();
    }
  } catch {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(LS_KEY, JSON.stringify(payload));
        return true;
      }
    } catch {
      // storage unavailable (private mode); the session still works in memory
    }
    return false;
  }
}

export function exportSaveText(data: SaveData): string {
  return JSON.stringify(data, null, 2);
}

/**
 * Checks that a parsed JSON really is an Ether Keepers save of a known schema
 * version before any migration touches it. Old exports are recognised by the
 * fields their schema version actually had.
 */
export function validateSaveFile(raw: unknown): string[] {
  if (!isRecord(raw)) return ['ожидался объект сохранения'];
  const versionRaw = raw.version;
  if (versionRaw !== undefined) {
    if (typeof versionRaw !== 'number' || !Number.isInteger(versionRaw) || versionRaw < 0) {
      return ['некорректная версия сохранения'];
    }
    if (versionRaw > SCHEMA_VERSION) return ['сохранение из более новой версии игры'];
  }
  const version = versionRaw === undefined ? 0 : (versionRaw as number);
  if (version === 0) {
    const progress = raw.progress;
    if (isRecord(progress)) {
      if (typeof progress.unlocked !== 'number' || !Number.isFinite(progress.unlocked) || progress.unlocked < 1) {
        return ['нет данных прогресса'];
      }
      if (progress.stars !== undefined && !isRecord(progress.stars)) return ['повреждены звёзды прогресса'];
      if (progress.best !== undefined && !isRecord(progress.best)) return ['повреждены рекорды прогресса'];
      if (raw.settings !== undefined && !isRecord(raw.settings)) return ['повреждены настройки'];
      return [];
    }
    if (typeof raw.unlockedLevel !== 'number' || !Number.isFinite(raw.unlockedLevel) || raw.unlockedLevel < 1) {
      return ['нет данных прогресса'];
    }
    if (raw.stars !== undefined && !isRecord(raw.stars)) return ['повреждены звёзды прогресса'];
    if (raw.best !== undefined && !isRecord(raw.best)) return ['повреждены рекорды прогресса'];
    if (raw.settings !== undefined && !isRecord(raw.settings)) return ['повреждены настройки'];
    return [];
  }
  const progress = raw.progress;
  if (!isRecord(progress)) return ['нет данных прогресса'];
  if (typeof progress.unlocked !== 'number' || !Number.isInteger(progress.unlocked) || progress.unlocked < 1) {
    return ['повреждён уровень прогресса'];
  }
  if (!isRecord(progress.stars)) return ['нет звёзд прогресса'];
  if (!isRecord(progress.best)) return ['нет рекордов прогресса'];
  const required: [string, number][] = [
    ['settings', 1],
    ['stats', 1],
    ['wallet', 2],
    ['resources', 13],
    ['streak', 2],
    ['daily', 2],
    ['wheel', 2],
    ['quests', 2],
    ['spark', 3],
    ['islands', 3],
    ['collections', 3],
    ['cosmetics', 13],
    ['duel', 4],
    ['bosses', 4],
    ['events', 5],
    ['achievements', 5],
    ['resonance', 6],
    ['story', 8],
    ['album', 9],
    ['resume', 11],
    ['mastery', 12],
    ['journal', 14],
  ];
  for (const [field, since] of required) {
    if (version >= since) {
      const value = raw[field];
      const missingOrInvalid = field === 'resume' ? value === undefined || (value !== null && !isRecord(value)) : !isRecord(value);
      if (missingOrInvalid) return [`нет поля «${field}»`];
    }
  }
  return [];
}

export function importSaveText(text: string): SaveData {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text) as unknown;
  } catch {
    throw new Error('Файл не похож на сохранение: это не JSON.');
  }
  const issues = validateSaveFile(parsed);
  if (issues.length > 0) {
    throw new Error(`Файл не похож на сохранение «Хранителей Эфира»: ${issues[0]}.`);
  }
  return migrateSave(parsed);
}

export function downloadSaveFile(data: SaveData): void {
  const blob = new Blob([exportSaveText(data)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `ether-keepers-save-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export interface SaveBackup {
  /** Датированный ключ копии в формате YYYY-MM-DD (локальная дата). */
  dateKey: string;
  /** ISO-метка момента создания копии. */
  savedAt: string;
  data: SaveData;
}

/** Датированный ключ резервной копии по локальной дате (YYYY-MM-DD). */
export function backupDateKey(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function cloneSave(data: SaveData): SaveData {
  return typeof structuredClone === 'function'
    ? structuredClone(data)
    : (JSON.parse(JSON.stringify(data)) as SaveData);
}

/**
 * Сохраняет датированную резервную копию текущего профиля (IndexedDB,
 * запасной путь — localStorage). Возвращает ключ даты или null, если
 * хранилище недоступно.
 */
export async function saveBackup(data: SaveData): Promise<string | null> {
  const dateKey = backupDateKey();
  const payload: SaveBackup = { dateKey, savedAt: new Date().toISOString(), data: cloneSave(data) };
  try {
    const db = await openDb();
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE, 'readwrite');
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error ?? new Error('IndexedDB transaction failed'));
        tx.onabort = () => reject(tx.error ?? new Error('IndexedDB transaction aborted'));
        tx.objectStore(STORE).put(payload, BACKUP_KEY);
      });
      return dateKey;
    } finally {
      db.close();
    }
  } catch {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(LS_BACKUP_KEY, JSON.stringify(payload));
        return dateKey;
      }
    } catch {
      // storage unavailable
    }
    return null;
  }
}

/** Читает резервную копию; возвращает null, если её нет или она повреждена. */
export async function loadBackup(): Promise<SaveBackup | null> {
  const parseBackup = (raw: unknown): SaveBackup | null => {
    if (!isRecord(raw) || !isRecord(raw.data)) return null;
    if (validateSaveFile(raw.data).length > 0) return null;
    return {
      dateKey: typeof raw.dateKey === 'string' ? raw.dateKey : '',
      savedAt: typeof raw.savedAt === 'string' ? raw.savedAt : '',
      data: migrateSave(raw.data),
    };
  };
  try {
    const db = await openDb();
    try {
      const raw = await reqToPromise(db.transaction(STORE, 'readonly').objectStore(STORE).get(BACKUP_KEY));
      if (raw !== undefined) return parseBackup(raw);
    } finally {
      db.close();
    }
  } catch {
    // fall through to localStorage
  }
  try {
    const text = typeof localStorage !== 'undefined' ? localStorage.getItem(LS_BACKUP_KEY) : null;
    if (text) return parseBackup(JSON.parse(text) as unknown);
  } catch {
    // ignore broken storage
  }
  return null;
}

/**
 * Защита однократных наград при импорте: импортируемый профиль заменяет
 * текущий целиком, но уже полученные награды нельзя получить второй раз
 * повторным импортом старой копии. Объединяет claimed-флаги текущего и
 * импортируемого профилей в импортируемом: достижения, вехи события
 * (только внутри одного сезона; завершённые сезоны объединяются всегда),
 * выполненные задания дня и недели, а также даты ежедневных наград
 * (ежедневный вход и колесо удачи берётся самая поздняя дата).
 */
export function mergeClaimedOnImport(current: SaveData, next: SaveData): SaveData {
  const union = (a: string[], b: string[]): string[] => [...new Set([...a, ...b])];
  next.achievements.claimed = union(next.achievements.claimed, current.achievements.claimed);
  if (next.events.season !== '' && next.events.season === current.events.season) {
    next.events.claimed = union(next.events.claimed, current.events.claimed);
  }
  next.events.completed = union(next.events.completed, current.events.completed);
  const claimedQuestIds = new Set(
    current.quests.items.filter((item) => item.claimed).map((item) => item.id),
  );
  for (const item of next.quests.items) {
    if (claimedQuestIds.has(item.id)) item.claimed = true;
  }
  if (
    current.quests.weekly.claimed &&
    current.quests.weekly.weekKey !== null &&
    current.quests.weekly.weekKey === next.quests.weekly.weekKey
  ) {
    next.quests.weekly.claimed = true;
  }
  const laterDay = (a: string | null, b: string | null): string | null =>
    a === null ? b : b === null ? a : a > b ? a : b;
  next.daily.lastClaimDay = laterDay(next.daily.lastClaimDay, current.daily.lastClaimDay);
  next.wheel.lastSpinDay = laterDay(next.wheel.lastSpinDay, current.wheel.lastSpinDay);
  return next;
}
