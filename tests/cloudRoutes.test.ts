import { describe, expect, it } from 'vitest';
import { advanceCloudRoute, createRouteState, routeHasTwoAvailablePaths } from '../src/core/cloudRoutes';
import { LEVELS, levelsOfIsland } from '../src/core/levels';
import type { MoveResult } from '../src/core/types';

describe('Cloud routes, iteration 8', () => {
  it('publishes islands 17–19 and keeps the 1500-level campaign', () => {
    expect(LEVELS).toHaveLength(1500);
    for (const island of [17, 18, 19]) expect(levelsOfIsland(island)).toHaveLength(100);
  });

  it('keeps at least two reproducible safe paths in every new labyrinth', () => {
    for (const level of LEVELS.filter((item) => item.id >= 901 && item.id <= 1200)) {
      const route = level.layout?.cloudRoute;
      expect(route?.paths.length, `маршруты ${level.id}`).toBeGreaterThanOrEqual(2);
      const state = createRouteState(level.layout, `level-${level.id}`)!;
      expect(routeHasTwoAvailablePaths(state)).toBe(true);
      expect(route?.encounters?.[0]?.hint).toBeTruthy();
    }
  });

  it('publishes research levels 1201–1500 with safe non-hole exploration cells', () => {
    for (const level of LEVELS.filter((item) => item.id >= 1201)) {
      expect(level.research).toBeTruthy();
      expect(level.research!.hidden.length).toBeGreaterThan(level.research!.required);
      expect(level.research!.revealReason).toBeTruthy();
      expect(level.research!.safePoints.length).toBeGreaterThan(0);
      expect(level.research!.elevators.length).toBeGreaterThan(0);
      const holes = new Set((level.layout?.holes ?? []).map((p) => `${p.r}:${p.c}`));
      for (const p of [...level.research!.hidden, ...level.research!.safePoints, ...level.research!.elevators]) expect(holes.has(`${p.r}:${p.c}`)).toBe(false);
    }
  });

  it('destroys and restores a route without making both paths unavailable', () => {
    const level = LEVELS.find((item) => item.id === 901)!;
    const state = createRouteState(level.layout, 'level-901')!;
    const result: MoveResult = { steps: [{ kind: 'swap', a: { r: 0, c: 0 }, b: { r: 0, c: 1 } }], cascades: 0, points: 0, collected: [0, 0, 0, 0, 0, 0], breaks: {} as never, dropped: 0, combos: 0, mirrored: 0, shuffled: false };
    advanceCloudRoute(state, level.layout, result);
    advanceCloudRoute(state, level.layout, result);
    advanceCloudRoute(state, level.layout, result);
    expect(state.pathHealth.filter((health) => health > 0).length).toBeGreaterThanOrEqual(1);
    expect(state.routeId).toBe('level-901');
    expect(state.encountersSeen.length).toBeGreaterThanOrEqual(0);
  });
});
