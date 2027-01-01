import { Board } from './board';
import { addResultToProgress, emptyProgress, goalNeeds, goalsComplete } from './goals';
import {
  clearedCellsFromResult,
  createReflectionState,
  enterReflection,
  leaveReflection,
  lightReflectionRunes,
  reflectionBoardFor,
  reflectionReady,
  tickReflectionMove,
  type ReflectionLayer,
} from './reflection';
import { createRng, type Rng } from './rng';
import type { LevelDef, MatchGroup, Pos, Special } from './types';

export interface BotMove {
  a: Pos;
  b: Pos;
}

/** Веса интересов бота: характер дуэлянта меняет, какие ходы он ценит. */
export interface BotWeights {
  /** Множитель интереса к бонусам и комбо. */
  special?: number;
  /** Множитель интереса к препятствиям. */
  obstacle?: number;
  /** Множитель интереса к цветам целей. */
  goal?: number;
}

const NEIGHBOURS: [number, number][] = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
];

const kindOf = (special: Special): string => (special === 'rocketH' || special === 'rocketV' ? 'rocket' : special);

/** Оценка взрыва бонуса в клетке pos: что он снимет и насколько продвинет цели. */
function specialGain(board: Board, special: Special, pos: Pos, sw: number, ow: number, gw: number): number {
  const W = board.width;
  const H = board.height;
  const cells = new Set<number>();
  const add = (r: number, c: number): void => {
    if (r < 0 || r >= H || c < 0 || c >= W) return;
    const i = r * W + c;
    if (!board.hole[i]) cells.add(i);
  };
  if (special === 'rocketH') {
    for (let c = 0; c < W; c++) add(pos.r, c);
  } else if (special === 'rocketV') {
    for (let r = 0; r < H; r++) add(r, pos.c);
  } else if (special === 'bomb' || special === 'dragon') {
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) add(pos.r + dr, pos.c + dc);
  } else if (special === 'sphere') {
    const color = board.sphereTargetColor();
    for (let r = 0; r < H; r++) {
      for (let c = 0; c < W; c++) {
        const t = board.get(r, c);
        if (t && t.special === 'none' && t.color === color) add(r, c);
      }
    }
  }
  let score = 0;
  for (const i of cells) {
    const t = board.grid[i];
    const blocker = board.blockers[i];
    if (t && t.special === 'none') {
      if (board.goalColors.has(t.color)) score += 3 * gw;
      if (t.key) score += 20 * ow;
    }
    if (blocker) {
      if (blocker.kind === 'crate' || blocker.kind === 'stone' || blocker.kind === 'root') score += 8 * ow;
      else if (blocker.kind === 'lock') score += 3 * ow;
    }
    if (board.ice[i]! > 0) score += 10 * ow;
    if (board.dark[i]! > 0) score += 12 * ow;
    if (board.fog[i]! > 0) score += 6 * ow;
    if (board.heat[i]! > 0) score += 8 * ow;
  }
  return score + cells.size * 0.8 * sw;
}

function scoreMove(board: Board, move: BotMove, weights: BotWeights = {}): number {
  const sw = weights.special ?? 1;
  const ow = weights.obstacle ?? 1;
  const gw = weights.goal ?? 1;
  const ta = board.get(move.a.r, move.a.c);
  const tb = board.get(move.b.r, move.b.c);
  if (!ta || !tb) return -1;
  const W = board.width;
  const H = board.height;
  const taBonus = ta.special !== 'none';
  const tbBonus = tb.special !== 'none';
  const sameBonus = taBonus && tbBonus && kindOf(ta.special) === kindOf(tb.special);
  let score = 0;
  // Activating bonuses is good; identical pairs are stronger by about a third.
  if (taBonus && tbBonus) score += (sameBonus ? 86 : 60) * sw;
  if (taBonus) score += 8 * sw;
  if (tbBonus) score += 8 * sw;
  if (taBonus !== tbBonus) {
    score += specialGain(board, taBonus ? ta.special : tb.special, taBonus ? move.b : move.a, sw, ow, gw);
  } else if (taBonus && tbBonus) {
    score += specialGain(board, ta.special, move.b, sw, ow, gw);
    score += specialGain(board, tb.special, move.a, sw, ow, gw);
  }

  board.set(move.a.r, move.a.c, tb);
  board.set(move.b.r, move.b.c, ta);
  const groups: MatchGroup[] = board.findMatches([move.b, move.a]);
  const matched = new Set<number>();
  let createsSpecial = false;
  let usesSpecial = taBonus || tbBonus;
  for (const g of groups) {
    score += g.cells.length;
    if (g.special === 'sphere') score += 30 * sw;
    else if (g.special !== 'none') score += 14 * sw;
    if (g.special !== 'none') createsSpecial = true;
    if (board.goalColors.has(g.color)) score += 3 * gw;
    for (const p of g.cells) {
      const key = p.r * W + p.c;
      matched.add(key);
      const t = board.grid[key];
      if (t && t.special !== 'none') {
        usesSpecial = true;
        score += 28 * sw;
      }
    }
  }

  const hasLocks = board.blockers.some((b) => !!b && b.kind === 'lock' && b.hp > 0);
  for (const key of matched) {
    const r = Math.floor(key / W);
    const c = key % W;
    const tile = board.grid[key];
    if (!tile) continue;
    if (board.ice[key]! > 0) score += 10 * ow;
    if (board.dark[key]! > 0) score += 12 * ow;
    if (board.fog[key]! > 0) score += 6 * ow;
    if (tile.key) score += (hasLocks ? 30 : 6) * ow;
    for (const [dr, dc] of NEIGHBOURS) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nr >= H || nc < 0 || nc >= W) continue;
      const ni = nr * W + nc;
      const blocker = board.blockers[ni];
      if (blocker) {
        if (blocker.kind === 'crate') score += 8 * ow;
        else if (blocker.kind === 'vine' || blocker.kind === 'root') score += 9 * ow;
        else if (blocker.kind === 'stone' && (usesSpecial || createsSpecial)) score += 12 * ow;
        else if (blocker.kind === 'lock') score += 3 * ow;
      }
      const nbTile = board.grid[ni];
      if (nbTile && nbTile.chain) score += 8 * ow;
    }
  }

  // Artifacts: clearing the cell right under an artifact drops it one row.
  let hasArtifacts = false;
  for (let r = 0; r < H; r++) {
    for (let c = 0; c < W; c++) {
      if (!board.artifacts[r * W + c]) continue;
      hasArtifacts = true;
      for (let rr = r + 1; rr < H; rr++) {
        if (matched.has(rr * W + c)) score += (rr === r + 1 ? 45 : 12) * ow;
        else if (board.blockers[rr * W + c]) score += 6 * ow;
      }
    }
  }
  if (hasArtifacts && (usesSpecial || createsSpecial)) score += 12 * sw;
  if (hasLocks && (usesSpecial || createsSpecial)) score += 4 * sw;

  board.set(move.a.r, move.a.c, ta);
  board.set(move.b.r, move.b.c, tb);
  return score;
}

/**
 * Greedy bot with a pinch of randomness. Used by the simulator, duel rivals
 * and tests; the shipped single-player game never makes moves for the player.
 */
export function pickBotMove(board: Board, rng: Rng, skill = 1, weights: BotWeights = {}): BotMove | null {
  const moves = board.findValidMoves();
  if (moves.length === 0) return null;
  if (rng.next() > skill) return rng.pick(moves);
  const scored = moves.map((m) => ({ m, s: scoreMove(board, m, weights) }));
  scored.sort((x, y) => y.s - x.s);
  // Almost always take the best move; occasionally the second best for variety.
  if (scored.length > 1 && rng.next() < 0.12) return scored[1]!.m;
  return scored[0]!.m;
}

export interface SimResult {
  wins: number;
  runs: number;
  winRate: number;
  avgMovesLeft: number;
  avgScore: number;
  /** Minimum and median moves actually spent by successful runs; null if none won. */
  minimumMoves: number | null;
  medianMoves: number | null;
  minimumWinningRun: {
    runIndex: number;
    seed: number;
    movesSpent: number;
    movesLeft: number;
    replay: BotMove[];
  } | null;
}

/** Plays a level `runs` times with the bot. Same inputs -> same report. */
export function simulateLevel(level: LevelDef, runs = 200, skill = 0.85): SimResult {
  let wins = 0;
  let totalLeft = 0;
  let totalScore = 0;
  const winningMovesSpent: number[] = [];
  let minimumWinningRun: SimResult['minimumWinningRun'] = null;
  for (let run = 0; run < runs; run++) {
    // Each run uses the level's own board seed but a different bot random stream,
    // so the board is exactly the one the player sees.
    const realBoard = Board.fromLevel(level);
    const reflDef = level.reflection;
    const reflBoard = reflectionBoardFor(level);
    const reflState = createReflectionState(reflDef);
    const runSeed = level.seed * 7919 + run * 104729 + 17;
    const rng = createRng(runSeed);
    const replay: BotMove[] = [];
    const progress = emptyProgress(realBoard.colors);
    const syncGoals = (): void => {
      const needs = goalNeeds(level.goals, progress);
      realBoard.setGoalNeeds(needs);
      reflBoard?.setGoalNeeds(needs);
    };
    syncGoals();
    let board = realBoard;
    let layer: ReflectionLayer = 'real';
    let movesLeft = level.moves;
    let score = 0;
    while (movesLeft > 0) {
      if (reflDef && reflState && reflBoard && reflectionReady(reflState)) {
        enterReflection(reflState, reflDef);
        layer = 'reflection';
        board = reflBoard;
      }
      const move = pickBotMove(board, rng, skill);
      if (!move) {
        if (layer === 'reflection' && reflDef && reflState) {
          leaveReflection(reflState, reflDef);
          layer = 'real';
          board = realBoard;
          continue;
        }
        break;
      }
      const res = board.applySwap(move.a, move.b);
      if (!res) break;
      replay.push({
        a: { r: move.a.r, c: move.a.c },
        b: { r: move.b.r, c: move.b.c },
      });
      movesLeft--;
      score += res.points;
      addResultToProgress(progress, res);
      if (reflDef && reflState && reflBoard) {
        const light = lightReflectionRunes(reflState, reflDef, board.width, layer, clearedCellsFromResult(res));
        if (light.rescuedNow) progress.rescued += 1;
        const tick = tickReflectionMove(reflState, reflDef, layer);
        if (tick.returned) {
          layer = 'real';
          board = realBoard;
        }
      }
      syncGoals();
      if (goalsComplete(level.goals, progress)) {
        wins++;
        totalLeft += movesLeft;
        const movesSpent = level.moves - movesLeft;
        winningMovesSpent.push(movesSpent);
        if (!minimumWinningRun || movesSpent < minimumWinningRun.movesSpent) {
          minimumWinningRun = { runIndex: run, seed: runSeed, movesSpent, movesLeft, replay };
        }
        score += movesLeft * 120;
        break;
      }
    }
    totalScore += score;
  }
  const sortedWinningMoves = [...winningMovesSpent].sort((a, b) => a - b);
  const middle = Math.floor(sortedWinningMoves.length / 2);
  const medianMoves = sortedWinningMoves.length === 0
    ? null
    : sortedWinningMoves.length % 2 === 1
      ? sortedWinningMoves[middle]!
      : (sortedWinningMoves[middle - 1]! + sortedWinningMoves[middle]!) / 2;
  return {
    wins,
    runs,
    winRate: runs > 0 ? wins / runs : 0,
    avgMovesLeft: wins > 0 ? totalLeft / wins : 0,
    avgScore: runs > 0 ? totalScore / runs : 0,
    minimumMoves: sortedWinningMoves[0] ?? null,
    medianMoves,
    minimumWinningRun,
  };
}
