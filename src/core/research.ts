import type { LevelDef, Pos } from './types';

export interface ResearchState {
  turns: number;
  discovered: boolean[];
  safePointsVisited: number[];
  elevatorsUsed: number[];
}

export interface ResearchAdvance {
  revealed: number | null;
  safePoint: number | null;
  elevator: number | null;
  reason: string | null;
}

export function createResearchState(level: LevelDef): ResearchState | undefined {
  const research = level.research;
  if (!research) return undefined;
  return { turns: 0, discovered: research.hidden.map((_, index) => index === 0), safePointsVisited: [], elevatorsUsed: [] };
}

export function cloneResearchState(state: ResearchState | undefined): ResearchState | undefined {
  return state ? { turns: state.turns, discovered: [...state.discovered], safePointsVisited: [...state.safePointsVisited], elevatorsUsed: [...state.elevatorsUsed] } : undefined;
}

export function visibleResearchCells(level: LevelDef, state: ResearchState): Pos[] {
  return (level.research?.hidden ?? []).filter((_, index) => state.discovered[index]);
}

export function researchComplete(level: LevelDef, state: ResearchState | undefined): boolean {
  const research = level.research;
  if (!research || !state) return true;
  return state.discovered.filter(Boolean).length >= research.required;
}

export function advanceResearch(level: LevelDef, state: ResearchState, moveMade: boolean): ResearchAdvance {
  const research = level.research;
  if (!research || !moveMade) return { revealed: null, safePoint: null, elevator: null, reason: null };
  state.turns++;
  let revealed: number | null = null;
  if (state.turns % research.revealEvery === 0) {
    const next = state.discovered.findIndex((value) => !value);
    if (next >= 0) { state.discovered[next] = true; revealed = next; }
  }
  const safePoint = research.safePoints.findIndex((_, index) => !state.safePointsVisited.includes(index) && state.turns >= (index + 1) * research.safePointEvery);
  if (safePoint >= 0) state.safePointsVisited.push(safePoint);
  const elevator = research.elevators.findIndex((_, index) => !state.elevatorsUsed.includes(index) && state.turns >= (index + 1) * research.elevatorEvery);
  if (elevator >= 0) state.elevatorsUsed.push(elevator);
  return { revealed, safePoint: safePoint >= 0 ? safePoint : null, elevator: elevator >= 0 ? elevator : null, reason: revealed !== null ? research.revealReason : null };
}
