import { Board } from './board';
import { addResultToProgress, emptyProgress, goalsComplete } from './goals';
import { createRng, type Rng } from './rng';
import type { LevelDef, MatchGroup, Pos } from './types';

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

function scoreMove(board: Board, move: BotMove, weights: BotWeights = {}): number {
  const sw = weights.special ?? 1;
  const ow = weights.obstacle ?? 1;
  const gw = weights.goal ?? 1;
  const ta = board.get(move.a.r, move.a.c);
  const tb = board.get(move.b.r, move.b.c);
  if (!ta || !tb) return -1;
  const W = board.width;
  const H = board.height;
  let score = 0;
  // Activating specials is almost always good, especially with blockers around.
  if (ta.special !== 'none' && tb.special !== 'none') score += 60 * sw;
  if (ta.special !== 'none') score += 8 * sw;
  if (tb.special !== 'none') score += 8 * sw;

  board.set(move.a.r, move.a.c, tb);
  board.set(move.b.r, move.b.c, ta);
  const groups: MatchGroup[] = board.findMatches([move.b, move.a]);
  const matched = new Set<number>();
  let createsSpecial = false;
  let usesSpecial = ta.special !== 'none' || tb.special !== 'none';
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
        else if (blocker.kind === 'vine') score += 9 * ow;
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
    const progress = emptyProgress(board.colors);
    let movesLeft = level.moves;
    let score = 0;
    while (movesLeft > 0) {
      const move = pickBotMove(board, rng, skill);
      if (!move) break;
      const res = board.applySwap(move.a, move.b);
      if (!res) break;
      movesLeft--;
      score += res.points;
      addResultToProgress(progress, res);
      if (goalsComplete(level.goals, progress)) {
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
