import levelsRaw from '../data/levels.json';
import islandsRaw from '../data/islands.json';
import island11Raw from '../data/island11.json';
import island12And13Raw from '../data/island12-13.json';
import { ISLAND_14, ISLAND_15, ISLAND_16 } from './island14-16';
import island14To16Raw from '../data/island14-16.json';
import { ISLAND_17, ISLAND_18, ISLAND_19 } from './island17-19';
import island17To19Raw from '../data/island17-19.json';
import { ISLAND_20, ISLAND_21, ISLAND_22 } from './island20-22';
import island20To22Raw from '../data/island20-22.json';
import { OBSTACLE_KINDS } from './goals';
import { ISLAND_11 } from './island11';
import { ISLAND_12, ISLAND_13 } from './island12-13';
import { BLOCKER_KINDS, type LevelDef, type Pos } from './types';

export interface IslandDef {
  id: number;
  name: string;
  bg: [string, string];
  accent: string;
  root: number;
  tempo: number;
  campaign: IslandCampaign;
}

export interface IslandCampaign {
  opening: string;
  problem: string;
  mechanic: { id: string; name: string; description: string };
  conflict: string;
  finalBoss: string;
  restorationReward: { name: string; description: string; icon: string };
}

export type LevelArchetype = 'normal' | 'limited-moves' | 'obstacles' | 'artifacts' | 'boss';

export const LEVELS: LevelDef[] = [
  ...(levelsRaw.levels as unknown as LevelDef[]),
  ...(island11Raw.levels as unknown as LevelDef[]),
  ...(island12And13Raw.levels as unknown as LevelDef[]),
  ...(island14To16Raw.levels as unknown as LevelDef[]),
  ...(island17To19Raw.levels as unknown as LevelDef[]),
  ...(island20To22Raw.levels as unknown as LevelDef[]),
];
export const ISLANDS: IslandDef[] = [...(islandsRaw.islands as unknown as IslandDef[]), ISLAND_11, ISLAND_12, ISLAND_13, ISLAND_14, ISLAND_15, ISLAND_16, ISLAND_17, ISLAND_18, ISLAND_19, ISLAND_20, ISLAND_21, ISLAND_22];

/** Уровней на острове (остров открывается целиком после предыдущего). */
export const LEVELS_PER_ISLAND = 30;

export function islandStartLevel(islandId: number): number {
  if (islandId <= 10) return (islandId - 1) * LEVELS_PER_ISLAND + 1;
  if (islandId === 11) return 301;
  if (islandId === 12) return 401;
  if (islandId === 13) return 501;
  if (islandId === 14) return 601;
  if (islandId === 15) return 701;
  if (islandId === 16) return 801;
  if (islandId === 17) return 901;
  if (islandId === 18) return 1001;
  if (islandId === 19) return 1101;
  if (islandId === 20) return 1201;
  if (islandId === 21) return 1301;
  if (islandId === 22) return 1401;
  return 1;
}

export function islandEndLevel(islandId: number): number {
  if (islandId <= 10) return islandId * LEVELS_PER_ISLAND;
  if (islandId === 11) return 400;
  if (islandId === 12) return 500;
  if (islandId === 13) return 600;
  if (islandId >= 14 && islandId <= 16) return islandId * 100 - 700;
  if (islandId >= 17 && islandId <= 19) return islandId * 100 - 799;
  if (islandId >= 20 && islandId <= 22) return islandId * 100 - 799;
  return LEVELS_PER_ISLAND;
}

export function getLevel(id: number): LevelDef | undefined {
  return LEVELS.find((l) => l.id === id);
}

export function getIsland(id: number): IslandDef {
  return ISLANDS.find((i) => i.id === id) ?? (ISLANDS[0] as IslandDef);
}

/** Подпись острова для интерфейса: «Остров 2 · Лазурные пороги». */
export function islandLabel(islandId: number): string {
  const island = getIsland(islandId);
  return `Остров ${island.id} · ${island.name}`;
}

/** Подпись острова, к которому относится уровень. */
export function levelIslandLabel(levelId: number): string {
  return islandLabel(islandOfLevel(levelId).id);
}

/** Остров текущего открытого уровня — его показывает карта при входе. */
export function progressIslandId(unlockedLevel: number): number {
  const levelId = Math.min(Math.max(1, Math.floor(unlockedLevel)), LEVELS.length);
  return getLevel(levelId)?.island ?? 1;
}

export function islandOfLevel(levelId: number): IslandDef {
  const level = getLevel(levelId);
  return getIsland(level?.island ?? 1);
}

export function levelsOfIsland(islandId: number): LevelDef[] {
  return LEVELS.filter((l) => l.island === islandId);
}

/** Игровой профиль уровня для карты, аналитики и повторного прохождения. */
export function levelArchetypes(level: LevelDef): LevelArchetype[] {
  const kinds = new Set<LevelArchetype>();
  const hasObstacles = level.goals.some((g) => g.type === 'break') || Boolean(level.layout?.blockers?.length || level.layout?.ice?.length || level.layout?.fog?.length);
  const hasArtifacts = level.goals.some((g) => g.type === 'drop') || Boolean(level.layout?.artifacts?.length);
  if (level.id === islandEndLevel(level.island)) kinds.add('boss');
  if (level.moves <= 20) kinds.add('limited-moves');
  if (level.timeTrial) kinds.add('limited-moves');
  if (hasObstacles) kinds.add('obstacles');
  if (hasArtifacts) kinds.add('artifacts');
  if (kinds.size === 0) kinds.add('normal');
  return [...kinds];
}

export function validateIsland(island: IslandDef): string[] {
  const errors: string[] = [];
  if (!Number.isInteger(island.id) || island.id < 1 || island.id > 22) errors.push('id');
  if (!island.name.trim()) errors.push('name');
  const campaign = island.campaign;
  if (!campaign || !campaign.opening.trim() || !campaign.problem.trim() || !campaign.conflict.trim()) errors.push('story');
  if (!campaign?.mechanic?.id || !campaign.mechanic.name.trim() || !campaign.mechanic.description.trim()) errors.push('mechanic');
  if (!campaign?.finalBoss || !campaign?.restorationReward?.name || !campaign?.restorationReward?.description) errors.push('reward');
  return errors;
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
  const inside = (p: Pos | undefined): boolean =>
    !!p && Number.isInteger(p.r) && Number.isInteger(p.c) && p.r >= 0 && p.r < level.height && p.c >= 0 && p.c < level.width;
  for (const g of level.goals ?? []) {
    if (!Number.isInteger(g.count) || g.count < 1) errors.push('goal.count');
    if (g.type === 'collect') {
      if (!Number.isInteger(g.color) || g.color < 0 || g.color >= level.colors) errors.push('goal.color');
    } else if (g.type === 'break') {
      if (!OBSTACLE_KINDS.includes(g.obstacle)) errors.push('goal.obstacle');
    } else if (
      g.type !== 'drop' &&
      g.type !== 'light' &&
      g.type !== 'clear' &&
      g.type !== 'score' &&
      g.type !== 'combo' &&
      g.type !== 'rescue'
    ) {
      errors.push('goal.type');
    } else if (g.type === 'rescue' && !level.reflection) {
      errors.push('goal.rescue');
    }
  }
  const layout = level.layout;
  if (layout) {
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
    const cellLists = [layout.ice, layout.fog, layout.dark, layout.chains, layout.keys, layout.artifacts, layout.heat, layout.shift, layout.crystal, layout.forge];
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
    const route = layout.cloudRoute;
    if (route) {
      if (!Array.isArray(route.paths) || route.paths.length < 2 || route.paths.some((path) => !Array.isArray(path) || path.length < 2 || path.some((p) => !inside(p)))) errors.push('layout.cloudRoute.paths');
      if (!Number.isInteger(route.pathLength) || route.pathLength < 1) errors.push('layout.cloudRoute.pathLength');
      if (!Number.isInteger(route.destroyEvery) || route.destroyEvery < 1 || !Number.isInteger(route.restoreEvery) || route.restoreEvery < 1) errors.push('layout.cloudRoute.timing');
      for (const encounter of route.encounters ?? []) if (!encounter.id || !encounter.resident || !encounter.hint || !Number.isInteger(encounter.afterTurn) || encounter.afterTurn < 1) errors.push('layout.cloudRoute.encounter');
    }
  }
  if (layout?.forgeThreshold !== undefined && (!Number.isInteger(layout.forgeThreshold) || layout.forgeThreshold < 1)) errors.push('layout.forgeThreshold');
  if (layout?.gravity && !['down','up','left','right'].includes(layout.gravity)) errors.push('layout.gravity');
  if (level.timeTrial && (!Number.isFinite(level.timeTrial.seconds) || level.timeTrial.seconds <= 0 || level.timeTrial.capSeconds < level.timeTrial.seconds)) errors.push('timeTrial.seconds');
  if (level.research) {
    const r = level.research;
    if (!Array.isArray(r.hidden) || !Array.isArray(r.mines) || !Array.isArray(r.elevators) || !Array.isArray(r.safePoints)) errors.push('research.shape');
    if (!Number.isInteger(r.required) || r.required < 1 || r.required > r.hidden.length) errors.push('research.required');
    if (![r.revealEvery, r.safePointEvery, r.elevatorEvery].every((n) => Number.isInteger(n) && n > 0)) errors.push('research.timing');
    const holeKeys = new Set((layout?.holes ?? []).map((p) => p.r * level.width + p.c));
    for (const p of [...r.hidden, ...r.mines, ...r.elevators, ...r.safePoints]) if (!inside(p) || holeKeys.has(p.r * level.width + p.c)) errors.push('research.blocked');
    if (!r.safePoints.length || !r.elevators.length || !r.revealReason.trim()) errors.push('research.access');
  }
  const mirrorKeys = new Set<number>();
  for (const cell of level.mirrorCells ?? []) {
    if (!inside(cell) || !Number.isInteger(cell.charge) || cell.charge < 1 || cell.charge > 8) errors.push('mirror.cell');
    else {
      const key = cell.r * level.width + cell.c;
      if (mirrorKeys.has(key)) errors.push('mirror.cell');
      mirrorKeys.add(key);
    }
  }
  const reflection = level.reflection;
  if (reflection) {
    if (!Number.isInteger(reflection.moves) || reflection.moves < 1 || reflection.moves > 12) errors.push('reflection.moves');
    if (!Number.isInteger(reflection.every) || reflection.every < 1 || reflection.every > 12) errors.push('reflection.every');
    if (!Array.isArray(reflection.runes) || reflection.runes.length < 1 || reflection.runes.length > 6) {
      errors.push('reflection.runes');
    } else {
      const seen = new Set<number>();
      for (const p of reflection.runes) {
        if (!inside(p)) errors.push('reflection.rune');
        else {
          const key = p.r * level.width + p.c;
          if (seen.has(key)) errors.push('reflection.rune');
          seen.add(key);
        }
      }
    }
    if (!inside(reflection.creature)) errors.push('reflection.creature');
    else if (reflection.runes?.some((p) => p.r === reflection.creature.r && p.c === reflection.creature.c)) {
      errors.push('reflection.creature');
    }
    if (!Array.isArray(reflection.path) || reflection.path.length === 0 || reflection.path.some((p) => !inside(p))) {
      errors.push('reflection.path');
    }
    if (typeof reflection.creatureName !== 'string' || reflection.creatureName.trim().length === 0) {
      errors.push('reflection.name');
    }
  }
  return errors;
}
