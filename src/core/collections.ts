import { BOSS_IDS } from './bosses';
import type { QuestsState } from './economy';
import { ISLAND_IDS, islandFullyRestored, totalRestored } from './islands';
import { countMasteryMedals, type MasteryState } from './mastery';
import { sparkStageForXp, type SparkState } from './spark';

/** Коллекции кристаллов островов и артефактов-достижений. */

export interface CrystalDef {
  id: string;
  island: number;
  name: string;
  icon: string;
  hint: string;
}

export const CRYSTALS: CrystalDef[] = [
  { id: 'crystal-emerald', island: 1, name: 'Изумрудный кристалл', icon: '💚', hint: 'Восстанови все постройки Изумрудного мыса' },
  { id: 'crystal-azure', island: 2, name: 'Лазурный кристалл', icon: '💙', hint: 'Восстанови все постройки Лазурных порогов' },
  { id: 'crystal-amber', island: 3, name: 'Янтарный кристалл', icon: '💛', hint: 'Восстанови все постройки Солнечных террас' },
  { id: 'crystal-lunar', island: 4, name: 'Лунный кристалл', icon: '🤍', hint: 'Восстанови все постройки Лунного сада' },
  { id: 'crystal-amethyst', island: 5, name: 'Аметистовый кристалл', icon: '💜', hint: 'Восстанови все постройки Аметистовых шпилей' },
  { id: 'crystal-wind', island: 6, name: 'Кристалл ветра', icon: '💨', hint: 'Восстанови все постройки Ветряных лугов' },
  { id: 'crystal-forge', island: 7, name: 'Звёздный кристалл', icon: '🌟', hint: 'Восстанови все постройки Звёздной кузни' },
  { id: 'crystal-temple', island: 8, name: 'Кристалл храма', icon: '💠', hint: 'Восстанови все постройки Кристального храма' },
  { id: 'crystal-ruins', island: 9, name: 'Кристалл руин', icon: '🔮', hint: 'Восстанови все постройки Парящих руин' },
  { id: 'crystal-ether', island: 10, name: 'Кристалл Эфира', icon: '❤️', hint: 'Восстанови все постройки Сердца Эфира' },
];

export interface CollectionView {
  progress: { stars: Record<string, number> };
  islands: { restored: Record<string, number> };
  spark: SparkState;
  quests: QuestsState;
  streak: { best: number };
  duel: { wins: number };
  bosses: { defeated: string[] };
  mastery: MasteryState;
}

export interface ArtifactDef {
  id: string;
  name: string;
  icon: string;
  hint: string;
  achieved: (view: CollectionView) => boolean;
}

export const ARTIFACTS: ArtifactDef[] = [
  {
    id: 'artifact-beacon',
    name: 'Сердце маяка',
    icon: '🏮',
    hint: 'Восстанови первую постройку на любом острове',
    achieved: (v) => totalRestored(v) >= 1,
  },
  {
    id: 'artifact-wings',
    name: 'Крылья ветра',
    icon: '🪶',
    hint: 'Подними Искру до стадии «Уголёк»',
    achieved: (v) => sparkStageForXp(v.spark.xp).stage >= 2,
  },
  {
    id: 'artifact-scale',
    name: 'Пламенная чешуйка',
    icon: '🔥',
    hint: 'Подними Искру до стадии «Крылатик»',
    achieved: (v) => sparkStageForXp(v.spark.xp).stage >= 4,
  },
  {
    id: 'artifact-crown',
    name: 'Корона хранителя',
    icon: '👑',
    hint: 'Подними Искру до стадии «Сияющий»',
    achieved: (v) => sparkStageForXp(v.spark.xp).stage >= 6,
  },
  {
    id: 'artifact-star',
    name: 'Звезда острова',
    icon: '🌟',
    hint: 'Полностью восстанови любой остров',
    achieved: (v) => ISLAND_IDS.some((island) => islandFullyRestored(v, island)),
  },
  {
    id: 'artifact-chest',
    name: 'Сундук недели',
    icon: '🧰',
    hint: 'Открой недельный сундук за задания',
    achieved: (v) => v.quests.weekly.claimed,
  },
  {
    id: 'artifact-hero',
    name: 'Серийный герой',
    icon: '⚡',
    hint: 'Победи в 5 уровнях подряд',
    achieved: (v) => v.streak.best >= 5,
  },
  {
    id: 'artifact-threshold',
    name: 'Хранитель порогов',
    icon: '🏆',
    hint: 'Пройди уровень 60 «Сердце порогов»',
    achieved: (v) => Number(v.progress.stars['60'] ?? 0) >= 1,
  },
  {
    id: 'artifact-champion',
    name: 'Кубок арены',
    icon: '🥇',
    hint: 'Победи в 10 дуэлях',
    achieved: (v) => v.duel.wins >= 10,
  },
  {
    id: 'artifact-seal',
    name: 'Печать боссов',
    icon: '🛡️',
    hint: 'Победи боссов всех десяти островов',
    achieved: (v) => v.bosses.defeated.length >= BOSS_IDS.length,
  },
  {
    id: 'artifact-combo-medal',
    name: 'Знак молниеносной связки',
    icon: '⚡',
    hint: 'Собери пять медалей «Эфирное комбо» на разных уровнях',
    achieved: (v) => countMasteryMedals(v.mastery, 'combo') >= 5,
  },
  {
    id: 'artifact-pure-magic',
    name: 'Печать чистой магии',
    icon: '✧',
    hint: 'Собери пять медалей «Чистая магия» на разных уровнях',
    achieved: (v) => countMasteryMedals(v.mastery, 'no-boosters') >= 5,
  },
];

export const CRYSTAL_IDS: string[] = CRYSTALS.map((c) => c.id);
export const ARTIFACT_IDS: string[] = ARTIFACTS.map((a) => a.id);

export interface CollectionsHost {
  collections: { crystals: string[]; artifacts: string[] };
}

/**
 * Выдаёт все кристаллы и артефакты, условия которых уже выполнены, и
 * возвращает только что открытые — чтобы показать игроку поздравление.
 */
export function refreshCollections(host: CollectionsHost & CollectionView): { crystals: CrystalDef[]; artifacts: ArtifactDef[] } {
  const crystals: CrystalDef[] = [];
  for (const crystal of CRYSTALS) {
    if (!islandFullyRestored(host, crystal.island)) continue;
    if (host.collections.crystals.includes(crystal.id)) continue;
    host.collections.crystals.push(crystal.id);
    crystals.push(crystal);
  }
  const artifacts: ArtifactDef[] = [];
  for (const artifact of ARTIFACTS) {
    if (host.collections.artifacts.includes(artifact.id)) continue;
    if (!artifact.achieved(host)) continue;
    host.collections.artifacts.push(artifact.id);
    artifacts.push(artifact);
  }
  return { crystals, artifacts };
}
