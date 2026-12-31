import type { MoveResult, TimeBonuses } from './types';

export interface TimeTrialState { remaining: number; elapsed: number; paused: boolean; lost: boolean; }

export function timeBonusForMove(result: MoveResult, bonuses: TimeBonuses): number {
  let bonus = 0;
  let hadThree = false;
  let hadRocket = false;
  let hadBomb = false;
  let hadHelper = false;
  let hadSphere = false;
  let clearCount = 0;
  for (const step of result.steps) if (step.kind === 'clear') {
    clearCount += step.cells.length;
    if (step.created.some((x) => x.special === 'rocketH' || x.special === 'rocketV')) hadRocket = true;
    if (step.created.some((x) => x.special === 'bomb')) hadBomb = true;
    if (step.created.some((x) => x.special === 'dragon')) hadHelper = true;
    if (step.created.some((x) => x.special === 'sphere')) hadSphere = true;
    if (step.cells.length >= 3) hadThree = true;
  }
  if (hadThree) bonus += bonuses.triple;
  if (hadRocket) bonus += bonuses.rocket;
  if (hadBomb) bonus += bonuses.bomb;
  if (hadHelper) bonus += bonuses.helper;
  if (hadSphere) bonus += bonuses.sphere;
  if (result.combos >= 1 && (hadRocket || hadBomb || hadHelper || hadSphere)) bonus += bonuses.bundle;
  if (result.cascades >= 2) bonus += Math.min(bonuses.cascade[1], Math.max(bonuses.cascade[0], result.cascades));
  return bonus;
}

export function tickTimeTrial(state: TimeTrialState, seconds: number, capSeconds: number): TimeTrialState {
  if (state.paused || state.lost) return { ...state };
  const remaining = Math.max(0, Math.min(capSeconds, state.remaining - Math.max(0, seconds)));
  return { ...state, remaining, elapsed: state.elapsed + Math.max(0, seconds), lost: remaining <= 0 };
}

export function addTimeTrialBonus(state: TimeTrialState, bonus: number, capSeconds: number): TimeTrialState {
  return { ...state, remaining: Math.min(capSeconds, Math.max(0, state.remaining + Math.max(0, bonus))) };
}
