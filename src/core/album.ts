import { ROOT_GUARDIAN_BOSS_ID } from './bosses';
import { FUSION_DEFS } from './fusion';
import { ISLAND_IDS, buildingsOf, restoredCount } from './islands';
import { getIsland } from './levels';
import { ABILITY_DEFS } from './resonance';

/**
 * Альбом обитателей: спасённый облачный лисёнок живёт на мысе, получает имя,
 * поглаживание и фотографию. Книга воспоминаний сама записывает встречи,
 * первые заклинания и восстановленные постройки — без обязательного ухода.
 */

export type MemoryKind = 'meeting' | 'spell' | 'restore';
export type MemoryFilter = MemoryKind | 'all';

export interface AlbumMemory {
  id: string;
  /** Локальная дата записи (YYYY-MM-DD) или пустая строка. */
  day: string;
}

export interface AlbumState {
  /** Имя облачного лисёнка. */
  name: string;
  /** Сколько снимков сделано; 0 — фотографии ещё нет. */
  photo: number;
  /** Книга воспоминаний в порядке записи. */
  memories: AlbumMemory[];
}

export interface AlbumMemoryInfo {
  id: string;
  kind: MemoryKind;
  title: string;
  text: string;
  /** Эмодзи-значок для встреч и построек. */
  emoji?: string;
  /** Id монохромной SVG-эмблемы для заклинаний. */
  iconKey?: string;
}

export interface AlbumMemoryEntry extends AlbumMemoryInfo {
  day: string;
}

export interface AlbumHost {
  story: { seen: string[] };
  progress: { stars: Record<string, number> };
  islands: { restored: Record<string, number> };
  bosses: { defeated: string[] };
}

export const DEFAULT_FOX_NAME = 'Лисёнок';
export const FOX_NAME_MAX = 16;
export const FOX_PHOTO_COUNT = 3;
export const MEMORY_KINDS: MemoryKind[] = ['meeting', 'spell', 'restore'];
export const MEMORY_FILTERS: MemoryFilter[] = ['all', 'meeting', 'spell', 'restore'];
export const MEMORY_KIND_TITLES: Record<MemoryKind, string> = {
  meeting: 'Встречи',
  spell: 'Заклинания',
  restore: 'Восстановление',
};
export const MEMORY_FILTER_TITLES: Record<MemoryFilter, string> = {
  all: 'Все',
  meeting: 'Встречи',
  spell: 'Заклинания',
  restore: 'Восстановление',
};

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

export function emptyAlbum(): AlbumState {
  return { name: DEFAULT_FOX_NAME, photo: 0, memories: [] };
}

export function sanitizeFoxName(raw: unknown, fallback: string = DEFAULT_FOX_NAME): string {
  if (typeof raw !== 'string') return fallback;
  const clean = raw.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim();
  const cut = Array.from(clean).slice(0, FOX_NAME_MAX).join('').trim();
  return cut || fallback;
}

export function setFoxName(album: AlbumState, raw: unknown): boolean {
  const next = sanitizeFoxName(raw, album.name || DEFAULT_FOX_NAME);
  if (next === album.name) return false;
  album.name = next;
  return true;
}

/** Лисёнок считается спасённым после сцены на десятом уровне или победы на нём. */
export function foxRescued(host: { story: { seen: string[] }; progress: { stars: Record<string, number> } }): boolean {
  return host.story.seen.includes('story-fox') || Number(host.progress.stars['10'] ?? 0) > 0;
}

/** Защитник свободен после победы над Корнестражем. */
export function guardianFreed(host: { bosses: { defeated: string[] } }): boolean {
  return host.bosses.defeated.includes(ROOT_GUARDIAN_BOSS_ID);
}

export function foxPhotoVariant(album: AlbumState): number {
  if (album.photo <= 0) return -1;
  return (album.photo - 1) % FOX_PHOTO_COUNT;
}

/** Делает детерминированный снимок: каждый следующий меняет pose по кругу. */
export function takeFoxPhoto(album: AlbumState): { photo: number; variant: number } {
  const current = Number.isFinite(album.photo) ? Math.max(0, Math.floor(album.photo)) : 0;
  album.photo = current + 1;
  return { photo: album.photo, variant: foxPhotoVariant(album) };
}

let registry: Map<string, AlbumMemoryInfo> | null = null;

function memoryRegistry(): Map<string, AlbumMemoryInfo> {
  if (registry) return registry;
  const map = new Map<string, AlbumMemoryInfo>();
  map.set('meet-fox', {
    id: 'meet-fox',
    kind: 'meeting',
    title: 'Встреча с облачным лисёнком',
    text: 'Искра спасла лисёнка на десятом уровне, и он остался жить на Изумрудном мысе.',
    emoji: '🦊',
  });
  map.set('meet-guardian', {
    id: 'meet-guardian',
    kind: 'meeting',
    title: 'Освобождение Корнестража',
    text: 'Искра очистила сердце древнего стража, и Корнестраж снова охраняет Изумрудный мыс.',
    emoji: '🌳',
  });
  for (const def of ABILITY_DEFS) {
    map.set(`spell-${def.id}`, {
      id: `spell-${def.id}`,
      kind: 'spell',
      title: `Заклинание «${def.name}»`,
      text: def.desc,
      iconKey: def.icon,
    });
  }
  for (const def of FUSION_DEFS) {
    map.set(`spell-fusion-${def.id}`, {
      id: `spell-fusion-${def.id}`,
      kind: 'spell',
      title: `Слияние «${def.name}»`,
      text: def.desc,
      iconKey: def.icon,
    });
  }
  for (const islandId of ISLAND_IDS) {
    const islandName = getIsland(islandId).name;
    for (const building of buildingsOf(islandId)) {
      map.set(`restore-${building.id}`, {
        id: `restore-${building.id}`,
        kind: 'restore',
        title: `«${building.name}» восстановлено`,
        text: `${islandName} снова светится.`,
        emoji: building.icon,
      });
    }
  }
  registry = map;
  return map;
}

export function memoryInfo(id: string): AlbumMemoryInfo | undefined {
  return memoryRegistry().get(id);
}

export function isKnownMemoryId(id: string): boolean {
  return memoryRegistry().has(id);
}

/** Записывает воспоминание один раз; повтор и неизвестный id возвращают false. */
export function recordMemory(album: AlbumState, id: string, day: string): boolean {
  if (!isKnownMemoryId(id)) return false;
  if (album.memories.some((m) => m.id === id)) return false;
  album.memories.push({ id, day: DAY_RE.test(day) ? day : '' });
  return true;
}

/** Записи книги воспоминаний (новые сверху) с фильтром по виду. */
export function albumMemoryEntries(album: AlbumState, filter: MemoryFilter = 'all'): AlbumMemoryEntry[] {
  const out: AlbumMemoryEntry[] = [];
  for (let i = album.memories.length - 1; i >= 0; i--) {
    const memory = album.memories[i]!;
    const info = memoryInfo(memory.id);
    if (!info) continue;
    if (filter !== 'all' && info.kind !== filter) continue;
    out.push({ ...info, day: memory.day });
  }
  return out;
}

/**
 * Дозаполняет книгу воспоминаний по сохранению: встреча с лисёнком и уже
 * восстановленные постройки. Повторный вызов ничего не дублирует.
 */
export function syncAlbum(album: AlbumState, host: AlbumHost, day: string): boolean {
  let changed = false;
  if (foxRescued(host) && recordMemory(album, 'meet-fox', day)) changed = true;
  if (guardianFreed(host) && recordMemory(album, 'meet-guardian', day)) changed = true;
  for (const islandId of ISLAND_IDS) {
    const count = restoredCount(host, islandId);
    const buildings = buildingsOf(islandId);
    for (let i = 0; i < count; i++) {
      const building = buildings[i];
      if (building && recordMemory(album, `restore-${building.id}`, day)) changed = true;
    }
  }
  return changed;
}

/** Чистая нормализация альбома из сохранения или импорта. */
export function normalizeAlbum(raw: unknown): AlbumState {
  const base = emptyAlbum();
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return base;
  const rec = raw as Record<string, unknown>;
  base.name = sanitizeFoxName(rec.name);
  const photo = typeof rec.photo === 'number' && Number.isFinite(rec.photo) ? Math.floor(rec.photo) : 0;
  base.photo = Math.max(0, Math.min(9999, photo));
  if (Array.isArray(rec.memories)) {
    const seen = new Set<string>();
    for (const item of rec.memories) {
      if (typeof item !== 'object' || item === null || Array.isArray(item)) continue;
      const row = item as Record<string, unknown>;
      const id = row.id;
      if (typeof id !== 'string' || !isKnownMemoryId(id) || seen.has(id)) continue;
      seen.add(id);
      const day = typeof row.day === 'string' && DAY_RE.test(row.day) ? row.day : '';
      base.memories.push({ id, day });
    }
  }
  return base;
}
