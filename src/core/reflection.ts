import { Board } from './board';
import { hashSeed } from './rng';
import type { LevelDef, MoveResult, Pos, ReflectionDef } from './types';

/**
 * Отражение Эфира: второй слой поля на несколько ходов. В нём есть руны,
 * путь света и существо, которое освобождают, зажигая все руны. Слои связаны
 * зеркалом: клетка обычного слоя (r, c) отвечает клетке Отражения (r, W-1-c),
 * поэтому исчезновение фишки в одном мире зажигает руну в другом.
 */

export type ReflectionLayer = 'real' | 'reflection';

export interface ReflectionState {
  inReflection: boolean;
  /** Сколько обычных ходов осталось до открытия перехода. */
  cooldown: number;
  /** Сколько ходов осталось в текущем переходе. */
  movesLeft: number;
  /** Зажжённые руны по порядку пути света. */
  lit: boolean[];
  rescued: boolean;
  /** Сколько раз игрок переходил в Отражение. */
  visits: number;
}

export interface ReflectionLightResult {
  /** Индексы рун, зажжённых этим ходом. */
  litNow: number[];
  /** Существо освобождено именно этим ходом. */
  rescuedNow: boolean;
}

export interface ReflectionTickResult {
  /** Отражение только что открылось после обычного хода. */
  opened: boolean;
  /** Ходы в Отражении кончились (или существо спасено) — пора вернуться. */
  returned: boolean;
}

export function createReflectionState(def: ReflectionDef | undefined): ReflectionState | null {
  if (!def) return null;
  return {
    inReflection: false,
    cooldown: Math.max(1, Math.round(def.every)),
    movesLeft: 0,
    lit: def.runes.map(() => false),
    rescued: false,
    visits: 0,
  };
}

export function reflectionReady(state: ReflectionState): boolean {
  return !state.rescued && !state.inReflection && state.cooldown <= 0;
}

export function enterReflection(state: ReflectionState, def: ReflectionDef): boolean {
  if (!reflectionReady(state)) return false;
  state.inReflection = true;
  state.movesLeft = Math.max(1, Math.round(def.moves));
  state.visits++;
  return true;
}

export function leaveReflection(state: ReflectionState, def: ReflectionDef): boolean {
  if (!state.inReflection) return false;
  state.inReflection = false;
  state.movesLeft = 0;
  if (!state.rescued) state.cooldown = Math.max(1, Math.round(def.every));
  return true;
}

export function litRuneCount(state: ReflectionState): number {
  let n = 0;
  for (const lit of state.lit) if (lit) n++;
  return n;
}

/** Зеркальная клетка слоя Отражения для клетки обычного слоя. */
export function mirrorCell(p: Pos, width: number): Pos {
  return { r: p.r, c: width - 1 - p.c };
}

/** Индекс руны, которой отвечает клетка в указанном слое, или -1. */
export function runeIndexAt(
  def: ReflectionDef,
  width: number,
  layer: ReflectionLayer,
  r: number,
  c: number,
): number {
  for (let i = 0; i < def.runes.length; i++) {
    const rune = def.runes[i]!;
    const cell = layer === 'reflection' ? rune : mirrorCell(rune, width);
    if (cell.r === r && cell.c === c) return i;
  }
  return -1;
}

/** Зажигает руны на очищенных клетках (в любом слое через зеркало). */
export function lightReflectionRunes(
  state: ReflectionState,
  def: ReflectionDef,
  width: number,
  layer: ReflectionLayer,
  cells: readonly Pos[],
): ReflectionLightResult {
  const litNow: number[] = [];
  if (state.rescued) return { litNow, rescuedNow: false };
  for (const p of cells) {
    const idx = runeIndexAt(def, width, layer, p.r, p.c);
    if (idx >= 0 && !state.lit[idx]) {
      state.lit[idx] = true;
      litNow.push(idx);
    }
  }
  litNow.sort((a, b) => a - b);
  if (litNow.length > 0 && state.lit.length > 0 && state.lit.every(Boolean) && !state.rescued) {
    state.rescued = true;
    return { litNow, rescuedNow: true };
  }
  return { litNow, rescuedNow: false };
}

/**
 * Проводит один потраченный ход. В Отражении уменьшает остаток ходов и
 * возвращает в обычный слой, когда они кончились; в обычном слое приближает
 * открытие следующего перехода.
 */
export function tickReflectionMove(
  state: ReflectionState,
  def: ReflectionDef,
  layer: ReflectionLayer,
): ReflectionTickResult {
  const result: ReflectionTickResult = { opened: false, returned: false };
  if (state.rescued) {
    if (state.inReflection) {
      state.inReflection = false;
      state.movesLeft = 0;
      result.returned = true;
    }
    return result;
  }
  if (state.inReflection || layer === 'reflection') {
    state.movesLeft = Math.max(0, state.movesLeft - 1);
    if (state.movesLeft <= 0) {
      state.inReflection = false;
      state.movesLeft = 0;
      state.cooldown = Math.max(1, Math.round(def.every));
      result.returned = true;
    }
    return result;
  }
  if (state.cooldown > 0) {
    state.cooldown -= 1;
    if (state.cooldown === 0) result.opened = true;
  }
  return result;
}

/** Сколько клеток пути света уже освещено. */
export function pathLitCount(state: ReflectionState, def: ReflectionDef): number {
  if (def.path.length === 0) return 0;
  if (state.rescued) return def.path.length;
  if (def.runes.length === 0) return 0;
  return Math.min(def.path.length, Math.floor((litRuneCount(state) / def.runes.length) * def.path.length));
}

/** Клетки пути света, которые уже горят. */
export function litPathCells(state: ReflectionState, def: ReflectionDef): Pos[] {
  return def.path.slice(0, pathLitCount(state, def));
}

/** Все клетки, где за этот ход исчезла фишка. */
export function clearedCellsFromResult(result: MoveResult): Pos[] {
  const cells: Pos[] = [];
  for (const step of result.steps) {
    if (step.kind === 'clear') cells.push(...step.cells);
  }
  return cells;
}

/** Чистое поле Отражения для уровня: те же размеры и цвета, свой seed. */
export function reflectionBoardFor(level: LevelDef): Board | null {
  if (!level.reflection) return null;
  const seed = level.reflection.seed ?? hashSeed('reflection', level.id, level.seed);
  const board = new Board(level.width, level.height, level.colors, seed);
  board.setGoalColors(level.goals.filter((g) => g.type === 'collect').map((g) => g.color));
  return board;
}
