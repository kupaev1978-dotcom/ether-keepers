export type CosmeticKind = 'guardian-outfit' | 'tile-set' | 'profile-frame' | 'decoration';

export interface CosmeticDef {
  id: string;
  kind: CosmeticKind;
  name: string;
  icon: string;
  description: string;
  price: number;
  /** Первый предмет каждой категории доступен бесплатно. */
  starter?: boolean;
}

export const COSMETICS: CosmeticDef[] = [
  { id: 'outfit-keeper', kind: 'guardian-outfit', name: 'Плащ хранителя', icon: '🧥', description: 'Базовый облик хранителя', price: 0, starter: true },
  { id: 'outfit-aurora', kind: 'guardian-outfit', name: 'Северное сияние', icon: '🌌', description: 'Плащ с холодным эфирным свечением', price: 30 },
  { id: 'outfit-sunforge', kind: 'guardian-outfit', name: 'Солнечная кузня', icon: '🔥', description: 'Золотой наряд для смелых испытаний', price: 45 },
  { id: 'tiles-emerald', kind: 'tile-set', name: 'Изумрудные фишки', icon: '🟢', description: 'Природный набор фишек', price: 0, starter: true },
  { id: 'tiles-crystal', kind: 'tile-set', name: 'Кристальные фишки', icon: '💠', description: 'Гранёный вариант фишек', price: 35 },
  { id: 'tiles-ruins', kind: 'tile-set', name: 'Рунические фишки', icon: '🔷', description: 'Древние знаки на фишках', price: 50 },
  { id: 'frame-first-light', kind: 'profile-frame', name: 'Первый свет', icon: '✨', description: 'Рамка первого пробуждения', price: 0, starter: true },
  { id: 'frame-starlight', kind: 'profile-frame', name: 'Звёздный круг', icon: '🌟', description: 'Рамка за сияющие рекорды', price: 40 },
  { id: 'frame-ether', kind: 'profile-frame', name: 'Печать Эфира', icon: '💎', description: 'Рамка мастера островов', price: 60 },
  { id: 'decor-lantern', kind: 'decoration', name: 'Фонарь причала', icon: '🏮', description: 'Декоративный огонь в профиле', price: 20 },
  { id: 'decor-portal', kind: 'decoration', name: 'Мини-портал', icon: '🌀', description: 'Маленький портал между островами', price: 55 },
  { id: 'decor-heart', kind: 'decoration', name: 'Сердце Эфира', icon: '💖', description: 'Редкая финальная декорация', price: 80 },
];

export const COSMETIC_IDS = COSMETICS.map((item) => item.id);

export interface CosmeticState {
  owned: string[];
  equipped: Partial<Record<CosmeticKind, string>>;
}

export function emptyCosmetics(): CosmeticState {
  return { owned: COSMETICS.filter((item) => item.starter).map((item) => item.id), equipped: {
    'guardian-outfit': 'outfit-keeper',
    'tile-set': 'tiles-emerald',
    'profile-frame': 'frame-first-light',
  } };
}

export function normalizeCosmetics(value: unknown): CosmeticState {
  const base = emptyCosmetics();
  if (!value || typeof value !== 'object' || Array.isArray(value)) return base;
  const raw = value as { owned?: unknown; equipped?: unknown };
  const owned = Array.isArray(raw.owned)
    ? [...new Set(raw.owned.filter((id): id is string => typeof id === 'string' && COSMETIC_IDS.includes(id)))]
    : [];
  for (const id of base.owned) if (!owned.includes(id)) owned.push(id);
  const equipped: CosmeticState['equipped'] = { ...base.equipped };
  if (raw.equipped && typeof raw.equipped === 'object' && !Array.isArray(raw.equipped)) {
    for (const item of COSMETICS) {
      const selected = (raw.equipped as Record<string, unknown>)[item.kind];
      if (selected === item.id && owned.includes(item.id)) equipped[item.kind] = item.id;
    }
  }
  return { owned, equipped };
}

export function cosmeticById(id: string): CosmeticDef | undefined {
  return COSMETICS.find((item) => item.id === id);
}

export function buyCosmetic(state: CosmeticState, crystals: { value: number }, id: string): CosmeticDef | null {
  const item = cosmeticById(id);
  if (!item || state.owned.includes(id) || crystals.value < item.price) return null;
  crystals.value -= item.price;
  state.owned.push(id);
  return item;
}

export function equipCosmetic(state: CosmeticState, id: string): boolean {
  const item = cosmeticById(id);
  if (!item || !state.owned.includes(id)) return false;
  state.equipped[item.kind] = item.id;
  return true;
}
