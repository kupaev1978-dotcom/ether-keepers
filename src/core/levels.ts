import levelsRaw from '../data/levels.json';
import islandsRaw from '../data/islands.json';
import type { LevelDef } from './types';

export interface IslandDef {
  id: number;
  name: string;
  bg: [string, string];
  accent: string;
  root: number;
  tempo: number;
}

export const LEVELS: LevelDef[] = levelsRaw.levels as unknown as LevelDef[];
export const ISLANDS: IslandDef[] = islandsRaw.islands as unknown as IslandDef[];

export function getLevel(id: number): LevelDef | undefined {
  return LEVELS.find((l) => l.id === id);
}

export function getIsland(id: number): IslandDef {
  return ISLANDS.find((i) => i.id === id) ?? (ISLANDS[0] as IslandDef);
}

export function islandOfLevel(levelId: number): IslandDef {
  const level = getLevel(levelId);
  return getIsland(level?.island ?? 1);
}

/** Validates the level JSON so a typo in data fails loudly in tests. */
export function validateLevel(level: LevelDef): string[] {
  const errors: string[] = [];
  if (!Number.isInteger(level.id) || level.id < 1) errors.push('id');
  if (level.width < 5 || level.width > 9) errors.push('width');
  if (level.height < 5 || level.height > 9) errors.push('height');
  if (level.moves < 5) errors.push('moves');
  if (level.colors < 3 || level.colors > 6) errors.push('colors');
  if (!level.goals || level.goals.length === 0) errors.push('goals');
  for (const g of level.goals ?? []) {
    if (g.type !== 'collect') errors.push('goal.type');
    if (g.color < 0 || g.color >= level.colors) errors.push('goal.color');
    if (g.count < 1) errors.push('goal.count');
  }
  return errors;
}
