import { leagueForRating } from './duel';
import { addReward, type Reward, type Wallet } from './economy';
import type { EventState } from './events';
import { ISLAND_IDS, islandFullyRestored, totalRestored, totalStarsEarned } from './islands';
import type { SparkState } from './spark';

/**
 * Достижения хранителя. Каждое считается по текущему состоянию сохранения
 * (победы, звёзды, Искра, острова, дуэли, боссы, события), а награда за него
 * забирается вручную на экране «Достижения».
 */

export interface AchievementView {
  progress: { stars: Record<string, number> };
  stats: { wins: number };
  streak: { best: number };
  spark: SparkState;
  islands: { restored: Record<string, number> };
  duel: { wins: number; rating: number };
  bosses: { defeated: string[] };
  events: EventState;
}

export interface AchievementHost extends AchievementView {
  achievements: { claimed: string[] };
  wallet: Wallet;
}

export interface AchievementDef {
  id: string;
  name: string;
  icon: string;
  hint: string;
  target: number;
  reward: Reward;
  /** Текущее значение прогресса (может быть больше target). */
  value: (view: AchievementView) => number;
}

function fullIslands(view: AchievementView): number {
  let n = 0;
  for (const island of ISLAND_IDS) {
    if (islandFullyRestored(view, island)) n++;
  }
  return n;
}

function levelCleared(view: AchievementView, levelId: number): number {
  return Number(view.progress.stars[String(levelId)] ?? 0) > 0 ? 1 : 0;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'ach-first-win',
    name: 'Первые шаги',
    icon: '🏁',
    hint: 'Победи в 1 уровне',
    target: 1,
    reward: { coins: 30 },
    value: (v) => v.stats.wins,
  },
  {
    id: 'ach-ten-wins',
    name: 'Десять побед',
    icon: '🏅',
    hint: 'Победи в 10 уровнях',
    target: 10,
    reward: { coins: 60 },
    value: (v) => v.stats.wins,
  },
  {
    id: 'ach-fifty-wins',
    name: 'Полсотни побед',
    icon: '🎖️',
    hint: 'Победи в 50 уровнях',
    target: 50,
    reward: { coins: 150, hammer: 1 },
    value: (v) => v.stats.wins,
  },
  {
    id: 'ach-hundred-wins',
    name: 'Сотня побед',
    icon: '🏆',
    hint: 'Победи в 100 уровнях',
    target: 100,
    reward: { coins: 300, shuffle: 1 },
    value: (v) => v.stats.wins,
  },
  {
    id: 'ach-two-hundred-wins',
    name: 'Двести побед',
    icon: '👑',
    hint: 'Победи в 200 уровнях',
    target: 200,
    reward: { coins: 500, starter: 1 },
    value: (v) => v.stats.wins,
  },
  {
    id: 'ach-stars-50',
    name: 'Звёздный сбор',
    icon: '⭐',
    hint: 'Собери 50 звёзд',
    target: 50,
    reward: { coins: 80 },
    value: (v) => totalStarsEarned(v),
  },
  {
    id: 'ach-stars-200',
    name: 'Сияние созвездий',
    icon: '🌌',
    hint: 'Собери 200 звёзд',
    target: 200,
    reward: { coins: 200, starter: 1 },
    value: (v) => totalStarsEarned(v),
  },
  {
    id: 'ach-stars-450',
    name: 'Полтысячи сияний',
    icon: '💫',
    hint: 'Собери 450 звёзд',
    target: 450,
    reward: { coins: 400, moves: 1 },
    value: (v) => totalStarsEarned(v),
  },
  {
    id: 'ach-streak-5',
    name: 'Серийный герой',
    icon: '⚡',
    hint: 'Победи в 5 уровнях подряд',
    target: 5,
    reward: { coins: 100, hammer: 1 },
    value: (v) => v.streak.best,
  },
  {
    id: 'ach-streak-10',
    name: 'Неудержимый',
    icon: '🔥',
    hint: 'Победи в 10 уровнях подряд',
    target: 10,
    reward: { coins: 250, moves: 1 },
    value: (v) => v.streak.best,
  },
  {
    id: 'ach-spark-180',
    name: 'Крылатик',
    icon: '🐉',
    hint: 'Подними Искру до стадии «Крылатик» (180 опыта)',
    target: 180,
    reward: { coins: 120 },
    value: (v) => v.spark.xp,
  },
  {
    id: 'ach-spark-400',
    name: 'Сияющий',
    icon: '🌠',
    hint: 'Подними Искру до стадии «Сияющий» (400 опыта)',
    target: 400,
    reward: { coins: 250, starter: 1 },
    value: (v) => v.spark.xp,
  },
  {
    id: 'ach-restore-5',
    name: 'Восстановитель',
    icon: '🧱',
    hint: 'Восстанови 5 построек на островах',
    target: 5,
    reward: { coins: 100 },
    value: (v) => totalRestored(v),
  },
  {
    id: 'ach-restore-20',
    name: 'Зодчий островов',
    icon: '🏗️',
    hint: 'Восстанови 20 построек на островах',
    target: 20,
    reward: { coins: 250, hammer: 1 },
    value: (v) => totalRestored(v),
  },
  {
    id: 'ach-island-full',
    name: 'Свет вернулся',
    icon: '🏝️',
    hint: 'Полностью восстанови один остров',
    target: 1,
    reward: { coins: 150, starter: 1 },
    value: (v) => fullIslands(v),
  },
  {
    id: 'ach-islands-5',
    name: 'Пять островов',
    icon: '🗺️',
    hint: 'Полностью восстанови 5 островов',
    target: 5,
    reward: { coins: 300, shuffle: 1 },
    value: (v) => fullIslands(v),
  },
  {
    id: 'ach-duel-5',
    name: 'Дуэлянт',
    icon: '⚔️',
    hint: 'Победи в 5 дуэлях',
    target: 5,
    reward: { coins: 80, shuffle: 1 },
    value: (v) => v.duel.wins,
  },
  {
    id: 'ach-duel-25',
    name: 'Гроза арены',
    icon: '🥇',
    hint: 'Победи в 25 дуэлях',
    target: 25,
    reward: { coins: 250, starter: 1 },
    value: (v) => v.duel.wins,
  },
  {
    id: 'ach-league-3',
    name: 'Лазурная лига',
    icon: '💙',
    hint: 'Дойди до Лазурной лиги',
    target: 3,
    reward: { coins: 120 },
    value: (v) => leagueForRating(v.duel.rating).tier,
  },
  {
    id: 'ach-league-6',
    name: 'Звёздная лига',
    icon: '🌟',
    hint: 'Дойди до Звёздной лиги',
    target: 6,
    reward: { coins: 300, hammer: 1 },
    value: (v) => leagueForRating(v.duel.rating).tier,
  },
  {
    id: 'ach-boss-first',
    name: 'Первый страж',
    icon: '🌳',
    hint: 'Победи первого босса острова',
    target: 1,
    reward: { coins: 100 },
    value: (v) => v.bosses.defeated.length,
  },
  {
    id: 'ach-boss-all',
    name: 'Печать боссов',
    icon: '🛡️',
    hint: 'Победи боссов всех десяти островов',
    target: 10,
    reward: { coins: 500, hammer: 1, shuffle: 1 },
    value: (v) => v.bosses.defeated.length,
  },
  {
    id: 'ach-level-150',
    name: 'Вершина шпилей',
    icon: '🏔️',
    hint: 'Пройди уровень 150 «Вершина шпилей»',
    target: 1,
    reward: { coins: 150, starter: 1 },
    value: (v) => levelCleared(v, 150),
  },
  {
    id: 'ach-level-300',
    name: 'Хранитель Эфира',
    icon: '💖',
    hint: 'Пройди уровень 300 «Сердце Эфира»',
    target: 1,
    reward: { coins: 500, hammer: 1, moves: 1 },
    value: (v) => levelCleared(v, 300),
  },
  {
    id: 'ach-season',
    name: 'Первый сезон',
    icon: '🎉',
    hint: 'Заверши сезонное событие',
    target: 1,
    reward: { coins: 150, starter: 1 },
    value: (v) => v.events.completed.length,
  },
  {
    id: 'ach-seasons-4',
    name: 'Круг времён года',
    icon: '🍃',
    hint: 'Заверши четыре сезонных события',
    target: 4,
    reward: { coins: 400, shuffle: 1 },
    value: (v) => v.events.completed.length,
  },
];

export const ACHIEVEMENT_IDS: string[] = ACHIEVEMENTS.map((a) => a.id);

export interface AchievementStatus {
  def: AchievementDef;
  value: number;
  done: boolean;
  claimed: boolean;
}

export function achievementStatus(host: AchievementHost, def: AchievementDef): AchievementStatus {
  const raw = Math.max(0, Math.floor(def.value(host)));
  return {
    def,
    value: Math.min(def.target, raw),
    done: raw >= def.target,
    claimed: host.achievements.claimed.includes(def.id),
  };
}

export function achievementList(host: AchievementHost): AchievementStatus[] {
  return ACHIEVEMENTS.map((def) => achievementStatus(host, def));
}

export function claimableAchievements(host: AchievementHost): number {
  let n = 0;
  for (const def of ACHIEVEMENTS) {
    const status = achievementStatus(host, def);
    if (status.done && !status.claimed) n++;
  }
  return n;
}

/** Забирает награду достижения, если оно выполнено и ещё не получено. */
export function claimAchievement(host: AchievementHost, id: string): AchievementDef | null {
  const def = ACHIEVEMENTS.find((a) => a.id === id);
  if (!def) return null;
  const status = achievementStatus(host, def);
  if (!status.done || status.claimed) return null;
  host.achievements.claimed.push(def.id);
  addReward(host.wallet, def.reward);
  return def;
}
