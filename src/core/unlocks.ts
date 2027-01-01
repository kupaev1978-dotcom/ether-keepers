import type { BoosterKind } from './economy';
import type { Special } from './types';

/**
 * Постепенные открытия: новые системы появляются по мере прохождения уровней,
 * а до этого показываются как закрытые с указанием нужного уровня.
 * Пороги привязаны к моментам, когда механика впервые встречается в кампании:
 * стрела — уровень 4, ядро — пересечения со 2-го уровня, вестник — 8, сфера — 6;
 * дары Искры выдаются по одному: резец — 6, вихрь — 7, часы — 9, семя — 10.
 */
export const BONUS_UNLOCK_LEVEL: Record<Exclude<Special, 'none'>, number> = {
  rocketH: 4,
  rocketV: 4,
  bomb: 4,
  dragon: 8,
  sphere: 6,
};

export const BOOSTER_UNLOCK_LEVEL: Record<BoosterKind, number> = {
  hammer: 6,
  shuffle: 7,
  moves: 9,
  starter: 10,
};

/** Колесо ветров открывается после прохождения первого острова. */
export const WHEEL_UNLOCK_LEVEL = 31;

/** Дары рассвета и поручения хранителя — со второго острова. */
export const DAILY_UNLOCK_LEVEL = 31;
export const QUESTS_UNLOCK_LEVEL = 31;

/** Книга хранителя целиком (страницы ещё не встреченных механик) — со второго острова. */
export const BOOK_FULL_UNLOCK_LEVEL = 31;

export function isBonusUnlocked(special: Special, unlockedLevel: number): boolean {
  if (special === 'none') return true;
  return unlockedLevel >= BONUS_UNLOCK_LEVEL[special];
}

export function isBoosterUnlocked(kind: BoosterKind, unlockedLevel: number): boolean {
  return unlockedLevel >= BOOSTER_UNLOCK_LEVEL[kind];
}

export function isWheelUnlocked(unlockedLevel: number): boolean {
  return unlockedLevel >= WHEEL_UNLOCK_LEVEL;
}

export function isDailyUnlocked(unlockedLevel: number): boolean {
  return unlockedLevel >= DAILY_UNLOCK_LEVEL;
}

export function isQuestsUnlocked(unlockedLevel: number): boolean {
  return unlockedLevel >= QUESTS_UNLOCK_LEVEL;
}

/** Подпись для закрытой системы: «Откроется после уровня N». */
export function unlockHint(level: number): string {
  return `Откроется после уровня ${level}`;
}
