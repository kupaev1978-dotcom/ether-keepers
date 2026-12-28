import levelsRaw from '../data/levels.json';
import islandsRaw from '../data/islands.json';
import { OBSTACLE_KINDS } from './goals';
import { BLOCKER_KINDS, type LevelDef, type Pos } from './types';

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

/** Уровней на острове (остров открывается целиком после предыдущего). */
export const LEVELS_PER_ISLAND = 30;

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

export function levelsOfIsland(islandId: number): LevelDef[] {
  return LEVELS.filter((l) => l.island === islandId);
}

/** Список островов, на которых есть уровни, в порядке прохождения. */
export function playableIslands(): IslandDef[] {
  const ids = [...new Set(LEVELS.map((l) => l.island))].sort((a, b) => a - b);
  return ids.map((id) => getIsland(id));
}

/** Validates the level JSON so a typo in data fails loudly in tests. */
export function validateLevel(level: LevelDef): string[] {
  const errors: string[] = [];
  if (!Number.isInteger(level.id) || level.id < 1) errors.push('id');
  if (!Number.isInteger(level.island) || level.island < 1) errors.push('island');
  if (level.width < 5 || level.width > 9) errors.push('width');
  if (level.height < 5 || level.height > 9) errors.push('height');
  if (level.moves < 8) errors.push('moves');
  if (level.colors < 3 || level.colors > 6) errors.push('colors');
  if (!level.goals || level.goals.length === 0) errors.push('goals');
  for (const g of level.goals ?? []) {
    if (!Number.isInteger(g.count) || g.count < 1) errors.push('goal.count');
    if (g.type === 'collect') {
      if (!Number.isInteger(g.color) || g.color < 0 || g.color >= level.colors) errors.push('goal.color');
    } else if (g.type === 'break') {
      if (!OBSTACLE_KINDS.includes(g.obstacle)) errors.push('goal.obstacle');
    } else if (g.type !== 'drop' && g.type !== 'light' && g.type !== 'clear' && g.type !== 'score' && g.type !== 'combo') {
      errors.push('goal.type');
    }
  }
  const layout = level.layout;
  if (layout) {
    const inside = (p: Pos | undefined): boolean =>
      !!p && Number.isInteger(p.r) && Number.isInteger(p.c) && p.r >= 0 && p.r < level.height && p.c >= 0 && p.c < level.width;
    const holeKeys = new Set<number>();
    for (const p of layout.holes ?? []) {
      if (!inside(p)) {
        errors.push('layout.hole');
        continue;
      }
      const key = p.r * level.width + p.c;
      if (holeKeys.has(key)) errors.push('layout.hole');
      holeKeys.add(key);
    }
    if ((layout.holes ?? []).length > Math.floor((level.width * level.height) / 3)) errors.push('layout.hole');
    for (const b of layout.blockers ?? []) {
      if (!inside(b) || !BLOCKER_KINDS.includes(b.kind)) errors.push('layout.blocker');
    }
    const cellLists = [layout.ice, layout.fog, layout.dark, layout.chains, layout.keys, layout.artifacts, layout.heat, layout.shift];
    for (const list of cellLists) {
      for (const p of list ?? []) if (!inside(p)) errors.push('layout.cell');
    }
    for (const p of layout.portals ?? []) {
      if (!inside(p.a) || !inside(p.b)) errors.push('layout.portal');
    }
    for (const b of layout.belts ?? []) {
      if (!Array.isArray(b.cells) || b.cells.length < 3 || b.cells.some((c) => !inside(c)) || (b.dir !== 1 && b.dir !== -1)) {
        errors.push('layout.belt');
      }
    }
  }
  return errors;
}
