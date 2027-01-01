import { addReward, type Reward, type Wallet } from './economy';

/** Восстановление островов за звёзды: постройки, цены и награды. */

export interface BuildingDef {
  id: string;
  name: string;
  icon: string;
  /** Сколько звёзд нужно, чтобы восстановить постройку. */
  cost: number;
  reward: Reward;
}

export interface RestoreHost {
  progress: { stars: Record<string, number> };
  islands: { restored: Record<string, number> };
  wallet: Wallet;
}

/** Опыт Искры за каждую восстановленную постройку. */
export const RESTORE_SPARK_XP = 12;

export const LEGACY_BUILDING_COSTS = [2, 3, 4, 5, 6, 7];
const BUILDING_COSTS = [2, 3, 4, 5, 6, 8];

const BUILDING_REWARDS: Reward[] = [
  { coins: 40 },
  { hammer: 1 },
  { coins: 60 },
  { shuffle: 1 },
  { starter: 1 },
  { coins: 150, moves: 1 },
];

const ISLAND_PLACES: Record<number, { icon: string; name: string }[]> = {
  1: [
    { icon: '🌉', name: 'Мостик' },
    { icon: '🏮', name: 'Фонарь у причала' },
    { icon: '🗼', name: 'Маяк' },
    { icon: '🏚️', name: 'Хижина хранителя' },
    { icon: '⛲', name: 'Каменный сад' },
    { icon: '💚', name: 'Сердце острова' },
  ],
  2: [
    { icon: '⛵', name: 'Причал лодок' },
    { icon: '⚙️', name: 'Водяное колесо' },
    { icon: '🌊', name: 'Шлюз прилива' },
    { icon: '🗼', name: 'Сторожевая башня порогов' },
    { icon: '🌉', name: 'Подвесной мост' },
    { icon: '💠', name: 'Кристалл лазурного потока' },
  ],
  3: [
    { icon: '🌾', name: 'Террасы' },
    { icon: '🌱', name: 'Оранжерея' },
    { icon: '🐝', name: 'Пасека' },
    { icon: '🎡', name: 'Ветряная мельница' },
    { icon: '🏺', name: 'Амбар' },
    { icon: '💛', name: 'Сердце террас' },
  ],
  4: [
    { icon: '⛩️', name: 'Беседка' },
    { icon: '⛲', name: 'Фонтан' },
    { icon: '🌉', name: 'Серебряный мост' },
    { icon: '✨', name: 'Сад светлячков' },
    { icon: '🔭', name: 'Обсерватория' },
    { icon: '🤍', name: 'Сердце сада' },
  ],
  5: [
    { icon: '⛏️', name: 'Кристальная шахта' },
    { icon: '🔥', name: 'Плавильня' },
    { icon: '🏛️', name: 'Ворота шпилей' },
    { icon: '🏰', name: 'Зал кристаллов' },
    { icon: '🔮', name: 'Мастерская' },
    { icon: '💜', name: 'Сердце шпилей' },
  ],
  6: [
    { icon: '🌬️', name: 'Ветряные качели' },
    { icon: '🏕️', name: 'Стан пастухов' },
    { icon: '🪁', name: 'Воздушный змей' },
    { icon: '🌾', name: 'Луговой амбар' },
    { icon: '🌳', name: 'Древо ветров' },
    { icon: '💨', name: 'Сердце лугов' },
  ],
  7: [
    { icon: '🔥', name: 'Горн' },
    { icon: '⚒️', name: 'Наковальня' },
    { icon: '💫', name: 'Звёздный плавильник' },
    { icon: '⛓️', name: 'Кузнечные меха' },
    { icon: '🗼', name: 'Башня кузнеца' },
    { icon: '🌟', name: 'Сердце кузни' },
  ],
  8: [
    { icon: '🏛️', name: 'Колоннада' },
    { icon: '🪞', name: 'Зеркальный зал' },
    { icon: '🧊', name: 'Ледяная часовня' },
    { icon: '🕯️', name: 'Алтарь света' },
    { icon: '🎐', name: 'Звонница' },
    { icon: '💠', name: 'Сердце храма' },
  ],
  9: [
    { icon: '🌉', name: 'Древний мост' },
    { icon: '🗿', name: 'Каменные стражи' },
    { icon: '🌀', name: 'Воронка Эфира' },
    { icon: '🏚️', name: 'Забытая башня' },
    { icon: '🌌', name: 'Звёздные врата' },
    { icon: '🔮', name: 'Сердце руин' },
  ],
  10: [
    { icon: '✨', name: 'Источник Эфира' },
    { icon: '💎', name: 'Венец кристаллов' },
    { icon: '🌠', name: 'Небесный свод' },
    { icon: '🏯', name: 'Цитадель' },
    { icon: '👁️', name: 'Око Эфира' },
    { icon: '💖', name: 'Сердце Эфира' },
  ],
  11: [
    { icon: '🪞', name: 'Зеркальная пристань' },
    { icon: '🌊', name: 'Часовня прилива' },
    { icon: '🔆', name: 'Маячная линза' },
    { icon: '🫧', name: 'Сад пузырьков' },
    { icon: '🧭', name: 'Комната хранителя' },
    { icon: '💠', name: 'Маяк Отражённого света' },
  ],
  12: [
    { icon: '🔆', name: 'Проводник рассвета' },
    { icon: '🧭', name: 'Башня маршрутов' },
    { icon: '🌈', name: 'Призма света' },
    { icon: '🪢', name: 'Узел потоков' },
    { icon: '🗺️', name: 'Обсерватория пути' },
    { icon: '☼', name: 'Маяк последовательного света' },
  ],
  13: [
    { icon: '☁️', name: 'Облачный причал' },
    { icon: '🍃', name: 'Ветряной сад' },
    { icon: '🪁', name: 'Башня потоков' },
    { icon: '🌾', name: 'Небесные террасы' },
    { icon: '🪽', name: 'Гнездо воздушных духов' },
    { icon: '☁', name: 'Сердце небесных лугов' },
  ],
};

ISLAND_PLACES[14] = [{icon:'💎',name:'Кристальная шахта'},{icon:'🔷',name:'Зал жил'},{icon:'🪞',name:'Призма'},{icon:'🗿',name:'Свод мастера'},{icon:'✨',name:'Кристальный мост'},{icon:'💠',name:'Сердце жил'}];
ISLAND_PLACES[15] = [{icon:'🔥',name:'Горн'},{icon:'⚒️',name:'Наковальня'},{icon:'🧱',name:'Кузнечные клетки'},{icon:'⛓️',name:'Меха'},{icon:'🌟',name:'Звёздный плавильник'},{icon:'❤️‍🔥',name:'Сердце кузни'}];
ISLAND_PLACES[16] = [{icon:'⏳',name:'Часовая башня'},{icon:'🌀',name:'Временной шлюз'},{icon:'🧭',name:'Зал направлений'},{icon:'🌌',name:'Обсерватория падения'},{icon:'🪽',name:'Путь проводницы'},{icon:'💠',name:'Сердце времени'}];
ISLAND_PLACES[17] = [{icon:'☁️',name:'Облачный причал'},{icon:'🗺️',name:'Карта лабиринтов'},{icon:'🌉',name:'Безопасный мост'},{icon:'🔭',name:'Маяк высоты'},{icon:'🪽',name:'Дом Аэлы'},{icon:'💠',name:'Сердце облаков'}];
ISLAND_PLACES[18] = [{icon:'🌉',name:'Дрейфующий пролёт'},{icon:'🪢',name:'Узел мостов'},{icon:'🗺️',name:'Зал картографа'},{icon:'🧭',name:'Компас высот'},{icon:'✨',name:'Архив Орина'},{icon:'💠',name:'Карта высот'}];
ISLAND_PLACES[19] = [{icon:'🪶',name:'Нижнее гнездо'},{icon:'🌬️',name:'Башня ветров'},{icon:'🪽',name:'Гнездо Нивы'},{icon:'🥚',name:'Хранилище перьев'},{icon:'☁️',name:'Сад потоков'},{icon:'💠',name:'Сердце гнёзд'}];
ISLAND_PLACES[20] = [{icon:'⛏️',name:'Вход в жилу'},{icon:'💎',name:'Кристальный склад'},{icon:'🕯️',name:'Фонари шахты'},{icon:'🧭',name:'Пункт разведки'},{icon:'🛗',name:'Первый лифт'},{icon:'💠',name:'Сердце жил'}];
ISLAND_PLACES[21] = [{icon:'🔷',name:'Лифтовая башня'},{icon:'⛏️',name:'Глубокая шахта'},{icon:'🛡️',name:'Безопасный пост'},{icon:'🧪',name:'Лаборатория жил'},{icon:'🗺️',name:'Карта подъёмников'},{icon:'💠',name:'Ключ глубины'}];
ISLAND_PLACES[22] = [{icon:'🌌',name:'Врата бездны'},{icon:'🧭',name:'Архив глубин'},{icon:'🕳️',name:'Смотровой колодец'},{icon:'🔦',name:'Маяк Эфира'},{icon:'🛗',name:'Последний лифт'},{icon:'💠',name:'Компас глубин'}];

export const ISLAND_BUILDINGS: Record<number, BuildingDef[]> = Object.fromEntries(
  Object.entries(ISLAND_PLACES).map(([islandId, places]) => {
    const island = Number(islandId);
    return [
      island,
      places.map((place, i) => ({
        id: `island${island}-building${i + 1}`,
        name: place.name,
        icon: place.icon,
        cost: (BUILDING_COSTS[i] ?? 8) + Math.floor((island - 1) / 3),
        reward: BUILDING_REWARDS[i] ?? { coins: 40 },
      })),
    ];
  }),
);

export const ISLAND_IDS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22];

export function buildingsOf(islandId: number): BuildingDef[] {
  return ISLAND_BUILDINGS[islandId] ?? [];
}

export function restoredCount(host: { islands: { restored: Record<string, number> } }, islandId: number): number {
  const list = buildingsOf(islandId);
  const raw = Math.floor(host.islands.restored[String(islandId)] ?? 0);
  return Math.min(list.length, Math.max(0, raw));
}

export function islandFullyRestored(host: { islands: { restored: Record<string, number> } }, islandId: number): boolean {
  const list = buildingsOf(islandId);
  return list.length > 0 && restoredCount(host, islandId) >= list.length;
}

export function totalRestored(host: { islands: { restored: Record<string, number> } }): number {
  let total = 0;
  for (const islandId of ISLAND_IDS) total += restoredCount(host, islandId);
  return total;
}

export function totalStarsEarned(host: { progress: { stars: Record<string, number> } }): number {
  let total = 0;
  for (const value of Object.values(host.progress.stars)) total += Math.max(0, Math.floor(value || 0));
  return total;
}

export function spentStars(host: {
  islands: { restored: Record<string, number>; legacyRestored?: Record<string, number> };
}): number {
  let total = 0;
  for (const islandId of ISLAND_IDS) {
    const list = buildingsOf(islandId);
    const count = restoredCount(host, islandId);
    const legacyCount = Math.min(count, Math.max(0, Math.floor(host.islands.legacyRestored?.[String(islandId)] ?? 0)));
    for (let i = 0; i < count; i++) {
      total += i < legacyCount ? (LEGACY_BUILDING_COSTS[i] ?? 0) : (list[i]?.cost ?? 0);
    }
  }
  return total;
}

/** Сколько звёзд ещё не потрачено на восстановление. */
export function availableStars(host: RestoreHost): number {
  return Math.max(0, totalStarsEarned(host) - spentStars(host));
}

/** Следующая постройка острова, которую можно восстанавливать (или null). */
export function nextBuilding(host: { islands: { restored: Record<string, number> } }, islandId: number): BuildingDef | null {
  const list = buildingsOf(islandId);
  return list[restoredCount(host, islandId)] ?? null;
}

export interface RestoreResult {
  building: BuildingDef;
  reward: Reward;
  restored: number;
  islandComplete: boolean;
}

/** Восстанавливает следующую постройку, если хватает звёзд. */
export function restoreNextBuilding(host: RestoreHost, islandId: number): RestoreResult | null {
  const list = buildingsOf(islandId);
  const count = restoredCount(host, islandId);
  if (count >= list.length) return null;
  const building = list[count]!;
  if (availableStars(host) < building.cost) return null;
  host.islands.restored[String(islandId)] = count + 1;
  addReward(host.wallet, building.reward);
  return { building, reward: building.reward, restored: count + 1, islandComplete: count + 1 >= list.length };
}
