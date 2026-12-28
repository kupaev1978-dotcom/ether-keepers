import type { LevelGoal, MoveResult, ObstacleCounts, ObstacleKind } from './types';

export const OBSTACLE_KINDS: ObstacleKind[] = ['ice', 'fog', 'dark', 'chain', 'crate', 'stone', 'vine', 'lock'];

export function emptyObstacleCounts(): ObstacleCounts {
  return { ice: 0, fog: 0, dark: 0, chain: 0, crate: 0, stone: 0, vine: 0, lock: 0 };
}

/** Накопленный прогресс по целям уровня. */
export interface GoalProgress {
  collected: number[];
  breaks: ObstacleCounts;
  dropped: number;
}

export interface GoalSummary {
  collected: number[];
  breaks: ObstacleCounts;
  dropped: number;
}

export function emptyProgress(colors: number): GoalProgress {
  return {
    collected: new Array<number>(Math.max(1, colors)).fill(0),
    breaks: emptyObstacleCounts(),
    dropped: 0,
  };
}

export function addSummary(progress: GoalProgress, summary: GoalSummary): void {
  for (let i = 0; i < summary.collected.length; i++) {
    progress.collected[i] = (progress.collected[i] ?? 0) + (summary.collected[i] ?? 0);
  }
  for (const kind of OBSTACLE_KINDS) {
    progress.breaks[kind] += summary.breaks[kind] ?? 0;
  }
  progress.dropped += summary.dropped;
}

export function addResultToProgress(progress: GoalProgress, result: MoveResult): void {
  addSummary(progress, result);
}

export function goalCurrent(goal: LevelGoal, progress: GoalProgress): number {
  switch (goal.type) {
    case 'collect':
      return progress.collected[goal.color] ?? 0;
    case 'break':
      return progress.breaks[goal.obstacle] ?? 0;
    case 'light':
      return progress.breaks.dark;
    case 'drop':
      return progress.dropped;
  }
}

export function goalsComplete(goals: LevelGoal[], progress: GoalProgress): boolean {
  return goals.every((g) => goalCurrent(g, progress) >= g.count);
}

/** Число целей, которые уже выполнены (для экрана результата). */
export function goalsDoneCount(goals: LevelGoal[], progress: GoalProgress): number {
  return goals.filter((g) => goalCurrent(g, progress) >= g.count).length;
}
