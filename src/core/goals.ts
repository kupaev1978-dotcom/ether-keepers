import type { LevelGoal, MoveResult, ObstacleCounts, ObstacleKind } from './types';

export const OBSTACLE_KINDS: ObstacleKind[] = ['ice', 'fog', 'dark', 'chain', 'crate', 'stone', 'vine', 'lock', 'heat', 'root', 'thorn', 'mirror'];

export function emptyObstacleCounts(): ObstacleCounts {
  return { ice: 0, fog: 0, dark: 0, chain: 0, crate: 0, stone: 0, vine: 0, lock: 0, heat: 0, root: 0, thorn: 0, mirror: 0 };
}

/** Накопленный прогресс по целям уровня. */
export interface GoalProgress {
  collected: number[];
  breaks: ObstacleCounts;
  dropped: number;
  /** Сколько препятствий и объектов разбито всего (цель «уничтожить объекты»). */
  cleared: number;
  /** Набранные за уровень очки (цель «набрать очки»). */
  score: number;
  /** Комбо за уровень: связки бонусов и каскады от двух (цель «комбо»). */
  combos: number;
  /** Спасённые существа из Отражения Эфира (цель «спасти существо»). */
  rescued: number;
}

export interface GoalSummary {
  collected: number[];
  breaks: ObstacleCounts;
  dropped: number;
  points?: number;
  combos?: number;
  rescued?: number;
}

export function emptyProgress(colors: number): GoalProgress {
  return {
    collected: new Array<number>(Math.max(1, colors)).fill(0),
    breaks: emptyObstacleCounts(),
    dropped: 0,
    cleared: 0,
    score: 0,
    combos: 0,
    rescued: 0,
  };
}

export function addSummary(progress: GoalProgress, summary: GoalSummary): void {
  for (let i = 0; i < summary.collected.length; i++) {
    progress.collected[i] = (progress.collected[i] ?? 0) + (summary.collected[i] ?? 0);
  }
  for (const kind of OBSTACLE_KINDS) {
    const n = summary.breaks[kind] ?? 0;
    progress.breaks[kind] += n;
    progress.cleared += n;
  }
  progress.dropped += summary.dropped;
  progress.score += summary.points ?? 0;
  progress.combos += summary.combos ?? 0;
  progress.rescued += summary.rescued ?? 0;
}

export function addResultToProgress(progress: GoalProgress, result: MoveResult): void {
  addSummary(progress, result);
}

/** Сколько ещё собрать каждого цвета по невыполненным целям сбора. */
export function goalNeeds(goals: LevelGoal[], progress: GoalProgress): Map<number, number> {
  const needs = new Map<number, number>();
  for (const g of goals) {
    if (g.type !== 'collect') continue;
    const left = Math.max(0, g.count - goalCurrent(g, progress));
    if (left <= 0) continue;
    needs.set(g.color, (needs.get(g.color) ?? 0) + left);
  }
  return needs;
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
    case 'clear':
      return progress.cleared;
    case 'score':
      return progress.score;
    case 'combo':
      return progress.combos;
    case 'rescue':
      return progress.rescued;
  }
}

export function goalsComplete(goals: LevelGoal[], progress: GoalProgress): boolean {
  return goals.every((g) => goalCurrent(g, progress) >= g.count);
}

/** Число целей, которые уже выполнены (для экрана результата). */
export function goalsDoneCount(goals: LevelGoal[], progress: GoalProgress): number {
  return goals.filter((g) => goalCurrent(g, progress) >= g.count).length;
}
