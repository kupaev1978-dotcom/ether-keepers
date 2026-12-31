import { islandStartLevel, ISLANDS, type IslandDef } from './levels';

export type IslandEventKind = 'encounter' | 'discovery' | 'turning-point' | 'celebration';

export interface IslandEvent {
  id: string;
  island: number;
  order: number;
  kind: IslandEventKind;
  title: string;
  text: string;
  unlockLevel: number;
}

const EVENT_KINDS: IslandEventKind[] = ['encounter', 'discovery', 'turning-point', 'celebration'];
const EVENT_TITLES = ['Новая встреча', 'След Эфира', 'Переломный момент', 'Свет возвращается'];
const EVENT_TEMPLATES = [
  (island: IslandDef) => `На ${island.name} появляется местный проводник и просит хранителя прислушаться к острову.`,
  (island: IslandDef) => `В руинах ${island.name} найден знак, связанный с механикой «${island.campaign.mechanic.name}».`,
  (island: IslandDef) => `${island.campaign.conflict} Теперь у команды есть новый маршрут, но времени на ошибку почти не осталось.`,
  (island: IslandDef) => `После восстановления ${island.campaign.restorationReward.name} остров отвечает мягким светом и открывает следующую часть пути.`,
];

export const ISLAND_EVENTS: IslandEvent[] = ISLANDS.flatMap((island) =>
  EVENT_KINDS.map((kind, index) => ({
    id: `island-event-${island.id}-${index + 1}`,
    island: island.id,
    order: index + 1,
    kind,
    title: EVENT_TITLES[index]!,
    text: EVENT_TEMPLATES[index]!(island),
    unlockLevel: islandStartLevel(island.id) + [0, 7, 15, 29][index]!,
  })),
);

export const ISLAND_EVENT_IDS = ISLAND_EVENTS.map((event) => event.id);

export function eventsForIsland(islandId: number): IslandEvent[] {
  return ISLAND_EVENTS.filter((event) => event.island === islandId);
}
