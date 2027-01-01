import { clearedCellsFromResult } from './reflection';
import type { LevelDef, MoveResult, Pos } from './types';

export interface ResearchState {
  turns: number;
  /** Сколько раз игрок реально задел скрытые/шахтные клетки своими ходами. */
  hits: number;
  discovered: boolean[];
  safePointsVisited: number[];
  elevatorsUsed: number[];
}

export interface ResearchAdvance {
  revealed: number | null;
  safePoint: number | null;
  elevator: number | null;
  reason: string | null;
  /** Сколько исследовательских клеток задел этот ход. */
  hits: number;
}

const NO_ADVANCE: ResearchAdvance = { revealed: null, safePoint: null, elevator: null, reason: null, hits: 0 };

export function createResearchState(level: LevelDef): ResearchState | undefined {
  const research = level.research;
  if (!research) return undefined;
  return { turns: 0, hits: 0, discovered: research.hidden.map((_, index) => index === 0), safePointsVisited: [], elevatorsUsed: [] };
}

export function cloneResearchState(state: ResearchState | undefined): ResearchState | undefined {
  return state ? { turns: state.turns, hits: state.hits ?? 0, discovered: [...state.discovered], safePointsVisited: [...state.safePointsVisited], elevatorsUsed: [...state.elevatorsUsed] } : undefined;
}

export function visibleResearchCells(level: LevelDef, state: ResearchState): Pos[] {
  return (level.research?.hidden ?? []).filter((_, index) => state.discovered[index]);
}

export function researchComplete(level: LevelDef, state: ResearchState | undefined): boolean {
  const research = level.research;
  if (!research || !state) return true;
  return state.discovered.filter(Boolean).length >= research.required;
}

function cellKey(p: Pos): string {
  return `${p.r}:${p.c}`;
}

/**
 * Исследование глубин продвигается только от ходов, которые реально
 * задевают исследовательские клетки: очищенные фишки на скрытых клетках,
 * шахтах, лифтах и безопасных точках. Обычный счётчик ходов ничего не открывает.
 */
export function advanceResearch(level: LevelDef, state: ResearchState, moveMade: boolean): ResearchAdvance;
export function advanceResearch(level: LevelDef, state: ResearchState, result: MoveResult): ResearchAdvance;
export function advanceResearch(level: LevelDef, state: ResearchState, move: boolean | MoveResult): ResearchAdvance {
  const research = level.research;
  if (!research) return NO_ADVANCE;
  if (move === false) return NO_ADVANCE;
  // Старый вызов advanceResearch(level, state, true) намеренно больше не двигает
  // прогресс: ход без результата нельзя честно привязать к клеткам поля.
  if (move === true) return NO_ADVANCE;

  const cleared = clearedCellsFromResult(move);
  if (cleared.length === 0) return NO_ADVANCE;
  const clearedKeys = new Set(cleared.map(cellKey));

  const hiddenKeys = new Set(research.hidden.map(cellKey));
  const mineKeys = new Set(research.mines.map(cellKey));
  const hitHidden = research.hidden.filter((p) => clearedKeys.has(cellKey(p))).length;
  const hitMines = research.mines.filter((p) => clearedKeys.has(cellKey(p))).length;
  const hits = hitHidden + hitMines;
  state.turns++;
  state.hits = (state.hits ?? 0) + hits;

  let revealed: number | null = null;
  if (hits > 0) {
    // Сначала открываем именно задетую скрытую клетку, иначе — следующую по порядку.
    let next = research.hidden.findIndex((p, index) => !state.discovered[index] && clearedKeys.has(cellKey(p)));
    if (next < 0) next = state.discovered.findIndex((value) => !value);
    if (next >= 0 && state.discovered.filter(Boolean).length < research.required) {
      state.discovered[next] = true;
      revealed = next;
    }
  }

  const safePoint = research.safePoints.findIndex(
    (p, index) => !state.safePointsVisited.includes(index) && clearedKeys.has(cellKey(p)),
  );
  if (safePoint >= 0) state.safePointsVisited.push(safePoint);

  const elevator = research.elevators.findIndex(
    (p, index) => !state.elevatorsUsed.includes(index) && clearedKeys.has(cellKey(p)),
  );
  if (elevator >= 0) state.elevatorsUsed.push(elevator);

  return {
    revealed,
    safePoint: safePoint >= 0 ? safePoint : null,
    elevator: elevator >= 0 ? elevator : null,
    reason: revealed !== null ? research.revealReason : null,
    hits,
  };
}
