import { Board } from '../src/core/board';
import { createRng, type Rng } from '../src/core/rng';
import type { LevelDef, MatchGroup, Pos } from '../src/core/types';

export interface BotMove {
  a: Pos;
  b: Pos;
}

function scoreMove(board: Board, move: BotMove): number {
  const ta = board.get(move.a.r, move.a.c);
  const tb = board.get(move.b.r, move.b.c);
  if (!ta || !tb) return -1;
  board.set(move.a.r, move.a.c, tb);
  board.set(move.b.r, move.b.c, ta);
  const groups: MatchGroup[] = board.findMatches([move.b, move.a]);
  board.set(move.a.r, move.a.c, ta);
  board.set(move.b.r, move.b.c, tb);

  let score = 0;
  if (ta.special !== 'none' && tb.special !== 'none') score += 60;
  for (const g of groups) {
    score += g.cells.length;
    if (g.special === 'sphere') score += 30;
    else if (g.special !== 'none') score += 14;
    if (board.goalColors.has(g.color)) score += 3;
  }
  return score;
}

/**
 * Greedy bot with a pinch of randomness. Used by the simulator and tests to
 * estimate level difficulty; never part of the shipped game loop.
 */
export function pickBotMove(board: Board, rng: Rng, skill = 1): BotMove | null {
  const moves = board.findValidMoves();
  if (moves.length === 0) return null;
  if (rng.next() > skill) return rng.pick(moves);
  const scored = moves.map((m) => ({ m, s: scoreMove(board, m) }));
  scored.sort((x, y) => y.s - x.s);
  const top = scored.slice(0, Math.min(3, scored.length));
  const pick = top[rng.int(top.length)] ?? top[0]!;
  return pick.m;
}

export interface SimResult {
  wins: number;
  runs: number;
  winRate: number;
  avgMovesLeft: number;
  avgScore: number;
}

/** Plays a level `runs` times with the bot. Same inputs -> same report. */
export function simulateLevel(level: LevelDef, runs = 200, skill = 0.85): SimResult {
  let wins = 0;
  let totalLeft = 0;
  let totalScore = 0;
  for (let run = 0; run < runs; run++) {
    // Each run uses the level's own board seed but a different bot random stream,
    // so the board is exactly the one the player sees.
    const board = Board.fromLevel(level);
    const rng = createRng(level.seed * 7919 + run * 104729 + 17);
    let movesLeft = level.moves;
    let score = 0;
    const collected = new Array<number>(board.colors).fill(0);
    while (movesLeft > 0) {
      const move = pickBotMove(board, rng, skill);
      if (!move) break;
      const res = board.applySwap(move.a, move.b);
      if (!res) break;
      movesLeft--;
      score += res.points;
      for (let i = 0; i < res.collected.length; i++) collected[i] = (collected[i] ?? 0) + (res.collected[i] ?? 0);
      if (level.goals.every((g) => (collected[g.color] ?? 0) >= g.count)) {
        wins++;
        totalLeft += movesLeft;
        score += movesLeft * 120;
        break;
      }
    }
    totalScore += score;
  }
  return {
    wins,
    runs,
    winRate: runs > 0 ? wins / runs : 0,
    avgMovesLeft: wins > 0 ? totalLeft / wins : 0,
    avgScore: runs > 0 ? totalScore / runs : 0,
  };
}
