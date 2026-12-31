import type { LevelLayout, MoveResult, Pos } from './types';

export interface RouteState {
  routeId: string;
  turns: number;
  pathHealth: number[];
  restored: boolean[];
  encountersSeen: string[];
}

export interface RouteAdvance {
  destroyedPath: number | null;
  restoredPath: number | null;
  encounterId: string | null;
}

export function createRouteState(layout: LevelLayout | undefined, routeId: string): RouteState | undefined {
  const route = layout?.cloudRoute;
  if (!route || route.paths.length < 2) return undefined;
  return {
    routeId,
    turns: 0,
    pathHealth: route.paths.map(() => route.pathLength),
    restored: route.paths.map(() => false),
    encountersSeen: [],
  };
}

export function cloneRouteState(state: RouteState | undefined): RouteState | undefined {
  return state ? { ...state, pathHealth: [...state.pathHealth], restored: [...state.restored], encountersSeen: [...state.encountersSeen] } : undefined;
}

/** Один ход разрушает ближайший маршрут, а следующий ход восстанавливает его. */
export function advanceCloudRoute(state: RouteState, layout: LevelLayout | undefined, result: MoveResult): RouteAdvance {
  const route = layout?.cloudRoute;
  if (!route || result.steps.length === 0) return { destroyedPath: null, restoredPath: null, encounterId: null };
  state.turns++;
  let destroyedPath: number | null = null;
  let restoredPath: number | null = null;
  if (state.turns % route.destroyEvery === 0) {
    const candidate = state.pathHealth.findIndex((health, index) => health > 0 && !state.restored[index]);
    if (candidate >= 0) {
      state.pathHealth[candidate] = 0;
      state.restored[candidate] = false;
      destroyedPath = candidate;
    }
  }
  if (state.turns % route.restoreEvery === 0) {
    const candidate = state.pathHealth.findIndex((health) => health === 0);
    if (candidate >= 0) {
      state.pathHealth[candidate] = route.pathLength;
      state.restored[candidate] = true;
      restoredPath = candidate;
    }
  }
  const encounter = route.encounters?.find((item) => item.afterTurn <= state.turns && !state.encountersSeen.includes(item.id));
  if (encounter) state.encountersSeen.push(encounter.id);
  return { destroyedPath, restoredPath, encounterId: encounter?.id ?? null };
}

export function routeHasTwoAvailablePaths(state: RouteState): boolean {
  return state.pathHealth.filter((health) => health > 0).length >= 2;
}

export function routeCells(layout: LevelLayout | undefined): Pos[] {
  return layout?.cloudRoute?.paths.flat() ?? [];
}
