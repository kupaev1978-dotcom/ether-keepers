import abilitiesRaw from '../data/abilities.json';
import { OBSTACLE_KINDS } from './goals';
import type { MoveResult } from './types';

/**
 * Резонанс Эфира: шкала энергии и шесть активных способностей Искры.
 * Все числа — стоимость, урон, размеры эффектов и начисления энергии — лежат
 * в src/data/abilities.json, чтобы баланс правился без изменения кода.
 */

export type AbilityId =
  | 'fire-breath'
  | 'chain-lightning'
  | 'aether-whirl'
  | 'star-rain'
  | 'crystal-burst'
  | 'heart-of-aether';

export interface AbilityDef {
  id: AbilityId;
  name: string;
  icon: string;
  desc: string;
  cost: number;
  /** Уровень, с которого способность открыта игроку. */
  unlockLevel: number;
  /** Огненное дыхание: число выжигаемых рядов в центре. */
  rows?: number;
  /** Сердце Эфира: число столбцов в кресте. */
  cols?: number;
  /** Цепная молния: сколько целей поражает. */
  targets?: number;
  /** Эфирный вихрь: сколько попыток перемешать обычные фишки. */
  attempts?: number;
  /** Звёздный дождь: сколько бонусов создаёт. */
  stars?: number;
  /** Кристальный взрыв: радиус области вокруг центра. */
  radius?: number;
}

export interface ResonanceParams {
  max: number;
  perTile: number;
  perObstacle: number;
  perSpecial: number;
  perCascade: number;
  perCombo: number;
  perGoalStep: number;
}

interface AbilitiesFile {
  version: number;
  energy: ResonanceParams;
  abilities: AbilityDef[];
}

const raw = abilitiesRaw as unknown as AbilitiesFile;

export const ABILITY_DEFS: AbilityDef[] = raw.abilities;
export const ABILITY_IDS: AbilityId[] = ABILITY_DEFS.map((a) => a.id);
export const RESONANCE_PARAMS: ResonanceParams = raw.energy;
export const RESONANCE_MAX: number = Math.max(1, Math.round(RESONANCE_PARAMS.max));
export const DEFAULT_ABILITY: AbilityId = ABILITY_IDS[0] ?? 'fire-breath';

export function isAbilityId(value: unknown): value is AbilityId {
  return typeof value === 'string' && (ABILITY_IDS as string[]).includes(value);
}

export function abilityById(id: string): AbilityDef | undefined {
  return ABILITY_DEFS.find((a) => a.id === id);
}

/** Открытые способности на уровне: на первых уровнях их меньше шести. */
export function abilitiesUnlockedAt(levelId: number): AbilityDef[] {
  return ABILITY_DEFS.filter((a) => levelId >= a.unlockLevel);
}

export function abilityUnlockedAt(id: string, levelId: number): boolean {
  const def = abilityById(id);
  return !!def && levelId >= def.unlockLevel;
}

/** Сколько энергии даёт одно событие хода. */
export interface EnergyParts {
  tiles: number;
  obstacles: number;
  specials: number;
  cascades: number;
  combos: number;
  goalSteps: number;
}

export function energyGain(parts: EnergyParts): number {
  const p = RESONANCE_PARAMS;
  const total =
    parts.tiles * p.perTile +
    parts.obstacles * p.perObstacle +
    parts.specials * p.perSpecial +
    parts.cascades * p.perCascade +
    parts.combos * p.perCombo +
    parts.goalSteps * p.perGoalStep;
  return Math.max(0, Math.round(total));
}

/**
 * Энергия за результат хода: фишки, снятые препятствия, созданные бонусы,
 * дополнительные каскады, комбо и продвижение целей уровня.
 */
export function energyForResult(result: MoveResult, goalSteps = 0): number {
  let tiles = 0;
  for (const n of result.collected) tiles += n;
  let obstacles = 0;
  for (const kind of OBSTACLE_KINDS) obstacles += result.breaks[kind] ?? 0;
  let specials = 0;
  for (const step of result.steps) {
    if (step.kind === 'clear') specials += step.created.length;
  }
  return energyGain({
    tiles,
    obstacles,
    specials,
    cascades: Math.max(0, result.cascades - 1),
    combos: result.combos,
    goalSteps,
  });
}

export function energyAfter(current: number, gain: number): number {
  return Math.max(0, Math.min(RESONANCE_MAX, Math.round(current + gain)));
}

export function abilityReady(energy: number, def: AbilityDef): boolean {
  return energy >= def.cost;
}
