/** IndexedDB persistence with explicit schema versioning and pure migrations. */

export const SCHEMA_VERSION = 1;
const DB_NAME = 'ether-keepers';
const DB_VERSION = 1;
const STORE = 'kv';
const SAVE_KEY = 'save';
const LS_KEY = 'ether-keepers-save';

export interface Settings {
  sound: boolean;
  music: boolean;
  reduceMotion: boolean;
  colorblind: boolean;
  lives: boolean;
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
}

export function defaultSave(): SaveData {
  return {
    version: SCHEMA_VERSION,
    progress: { unlocked: 1, stars: {}, best: {} },
    settings: { sound: true, music: true, reduceMotion: false, colorblind: false, lives: false },
    stats: { wins: 0, losses: 0, totalScore: 0 },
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

function numberMap(v: unknown): Record<string, number> {
  const out: Record<string, number> = {};
  if (!isRecord(v)) return out;
  for (const [k, val] of Object.entries(v)) {
    if (typeof val === 'number' && Number.isFinite(val)) out[k] = val;
  }
  return out;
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

  const progressSrc = isRecord(data.progress) ? data.progress : {};
  const settingsSrc = isRecord(data.settings) ? data.settings : {};
  const statsSrc = isRecord(data.stats) ? data.stats : {};

  const unlocked = Math.max(1, Math.floor(numberOf(progressSrc.unlocked, base.progress.unlocked)));
  const stars = numberMap(progressSrc.stars);
  for (const [k, v] of Object.entries(stars)) stars[k] = Math.max(0, Math.min(3, Math.round(v)));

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
    },
    stats: {
      wins: Math.max(0, Math.floor(numberOf(statsSrc.wins, 0))),
      losses: Math.max(0, Math.floor(numberOf(statsSrc.losses, 0))),
      totalScore: Math.max(0, Math.floor(numberOf(statsSrc.totalScore, 0))),
    },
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

export async function persistSave(data: SaveData): Promise<void> {
  try {
    const db = await openDb();
    await reqToPromise(db.transaction(STORE, 'readwrite').objectStore(STORE).put(data, SAVE_KEY));
    db.close();
  } catch {
    try {
      if (typeof localStorage !== 'undefined') localStorage.setItem(LS_KEY, JSON.stringify(data));
    } catch {
      // storage unavailable (private mode); the session still works in memory
    }
  }
}

export function exportSaveText(data: SaveData): string {
  return JSON.stringify(data, null, 2);
}

export function importSaveText(text: string): SaveData {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text) as unknown;
  } catch {
    throw new Error('Файл не похож на сохранение: это не JSON.');
  }
  if (!isRecord(parsed) || !('version' in parsed || 'progress' in parsed || 'unlockedLevel' in parsed)) {
    throw new Error('В файле нет данных сохранения «Хранителей Эфира».');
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
