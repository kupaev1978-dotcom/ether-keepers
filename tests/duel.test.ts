import { describe, expect, it } from 'vitest';
import { Board } from '../src/core/board';
import {
  DUEL_BOARD_SIZE,
  DUEL_MOVES_PER_SIDE,
  DUELISTS,
  LEAGUES,
  applyDuelOutcome,
  botWeightsFor,
  duelCoinReward,
  duelLevel,
  duelOutcomeFor,
  duelRatingDelta,
  leagueByTier,
  leagueForRating,
  leagueProgress,
  leaderboardFor,
  nextLeagueFor,
  opponentUnlocked,
  simulateDuel,
} from '../src/core/duel';
import { defaultSave } from '../src/save/db';

describe('Duelists with character', () => {
  it('defines a roster covering every league with distinct characters', () => {
    expect(DUELISTS.length).toBeGreaterThanOrEqual(5);
    expect(new Set(DUELISTS.map((d) => d.id)).size).toBe(DUELISTS.length);
    expect(new Set(DUELISTS.map((d) => d.skill)).size).toBeGreaterThan(3);
    expect(new Set(DUELISTS.map((d) => d.specialWeight)).size).toBeGreaterThan(2);
    for (const d of DUELISTS) {
      expect(d.name.length).toBeGreaterThan(0);
      expect(d.title.length).toBeGreaterThan(0);
      expect(d.icon.length).toBeGreaterThan(0);
      expect(d.intro.length).toBeGreaterThan(0);
      expect(d.tier).toBeGreaterThanOrEqual(1);
      expect(d.tier).toBeLessThanOrEqual(LEAGUES.length);
      expect(d.skill).toBeGreaterThan(0);
      expect(d.skill).toBeLessThanOrEqual(1);
      expect(d.specialWeight).toBeGreaterThan(0);
      expect(d.obstacleWeight).toBeGreaterThan(0);
      expect(d.scoreMult).toBeGreaterThan(0);
      expect(botWeightsFor(d)).toEqual({ special: d.specialWeight, obstacle: d.obstacleWeight });
    }
    for (const league of LEAGUES) {
      expect(DUELISTS.some((d) => d.tier === league.tier), `соперник лиги ${league.tier}`).toBe(true);
    }
  });
});

describe('Leagues and rating', () => {
  it('has six ordered leagues starting from zero rating', () => {
    expect(LEAGUES).toHaveLength(6);
    expect(LEAGUES[0]!.minRating).toBe(0);
    for (let i = 1; i < LEAGUES.length; i++) {
      expect(LEAGUES[i]!.minRating).toBeGreaterThan(LEAGUES[i - 1]!.minRating);
      expect(LEAGUES[i]!.tier).toBe(LEAGUES[i - 1]!.tier + 1);
    }
    expect(new Set(LEAGUES.map((l) => l.name)).size).toBe(LEAGUES.length);
    expect(leagueByTier(3)).toBe(LEAGUES[2]);
    expect(nextLeagueFor(6)).toBeNull();
    expect(nextLeagueFor(1)).toBe(LEAGUES[1]);
  });

  it('maps rating to the right league at exact thresholds', () => {
    expect(leagueForRating(0).tier).toBe(1);
    expect(leagueForRating(89).tier).toBe(1);
    expect(leagueForRating(90).tier).toBe(2);
    expect(leagueForRating(219).tier).toBe(2);
    expect(leagueForRating(220).tier).toBe(3);
    expect(leagueForRating(579).tier).toBe(4);
    expect(leagueForRating(580).tier).toBe(5);
    expect(leagueForRating(820).tier).toBe(6);
    expect(leagueForRating(99999).tier).toBe(6);
    const progress = leagueProgress(155);
    expect(progress.league.tier).toBe(2);
    expect(progress.next?.tier).toBe(3);
    expect(progress.toNext).toBe(65);
    expect(progress.pct).toBeGreaterThan(0);
    expect(progress.pct).toBeLessThan(100);
    const top = leagueProgress(1000);
    expect(top.next).toBeNull();
    expect(top.pct).toBe(100);
  });

  it('unlocks opponents league by league', () => {
    const byTier = (tier: number) => DUELISTS.find((d) => d.tier === tier)!;
    expect(opponentUnlocked(byTier(1), 0)).toBe(true);
    expect(opponentUnlocked(byTier(2), 0)).toBe(false);
    expect(opponentUnlocked(byTier(2), 90)).toBe(true);
    expect(opponentUnlocked(byTier(6), 819)).toBe(false);
    expect(opponentUnlocked(byTier(6), 820)).toBe(true);
  });

  it('pays rating and coins for wins, draws and losses', () => {
    const easy = DUELISTS[0]!;
    const hard = DUELISTS.find((d) => d.tier === 6)!;
    expect(duelOutcomeFor(100, 80)).toBe('win');
    expect(duelOutcomeFor(80, 100)).toBe('lose');
    expect(duelOutcomeFor(100, 100)).toBe('draw');
    expect(duelRatingDelta('win', hard)).toBeGreaterThan(duelRatingDelta('win', easy));
    expect(duelRatingDelta('draw', easy)).toBeGreaterThan(0);
    expect(duelRatingDelta('lose', easy)).toBeLessThan(0);
    expect(duelCoinReward('win', hard)).toBeGreaterThan(duelCoinReward('win', easy));
    expect(duelCoinReward('win', easy)).toBeGreaterThan(duelCoinReward('lose', easy));

    const save = defaultSave();
    const win = applyDuelOutcome(save, easy, 1200, 900);
    expect(win.outcome).toBe('win');
    expect(win.rating).toBe(duelRatingDelta('win', easy));
    expect(win.ratingDelta).toBe(win.rating);
    expect(win.coins).toBe(duelCoinReward('win', easy));
    expect(save.wallet.coins).toBe(win.coins);
    expect(save.duel.wins).toBe(1);
    expect(win.promoted).toBe(false);

    const draw = applyDuelOutcome(save, easy, 500, 500);
    expect(draw.outcome).toBe('draw');
    expect(save.duel.draws).toBe(1);

    save.duel.rating = 5;
    const loss = applyDuelOutcome(save, hard, 100, 300);
    expect(loss.outcome).toBe('lose');
    expect(save.duel.rating).toBe(0);
    expect(loss.ratingDelta).toBe(-5);
    expect(save.duel.losses).toBe(1);
    expect(save.wallet.coins).toBe(win.coins + draw.coins + loss.coins);
  });

  it('reports a promotion when a win crosses the league threshold', () => {
    const save = defaultSave();
    save.duel.rating = 85;
    const tier2 = DUELISTS.find((d) => d.tier === 2)!;
    const result = applyDuelOutcome(save, tier2, 2000, 1500);
    expect(result.outcome).toBe('win');
    expect(result.leagueBefore.tier).toBe(1);
    expect(result.league.tier).toBe(2);
    expect(result.promoted).toBe(true);
    expect(save.duel.rating).toBeGreaterThanOrEqual(90);
  });
});

describe('League leaderboard', () => {
  it('places the player among seven weekly rivals, sorted by rating', () => {
    const board = leaderboardFor(120, '2026-09-04');
    expect(board.league.tier).toBe(2);
    expect(board.entries).toHaveLength(8);
    expect(board.entries.filter((e) => e.isPlayer)).toHaveLength(1);
    for (let i = 1; i < board.entries.length; i++) {
      expect(board.entries[i - 1]!.rating).toBeGreaterThanOrEqual(board.entries[i]!.rating);
    }
    expect(board.entries[board.position - 1]!.isPlayer).toBe(true);
    expect(board.entries[board.position - 1]!.rating).toBe(120);
    const next = nextLeagueFor(board.league.tier)!;
    for (const entry of board.entries) {
      if (entry.isPlayer) continue;
      expect(entry.rating).toBeGreaterThanOrEqual(board.league.minRating);
      expect(entry.rating).toBeLessThan(next.minRating);
    }
  });

  it('is deterministic within a week and refreshes rivals in a new week', () => {
    const a = leaderboardFor(40, '2026-09-04');
    const b = leaderboardFor(40, '2026-09-06');
    expect(a.entries).toEqual(b.entries);
    const c = leaderboardFor(40, '2026-09-14');
    const ratings = (board: typeof a) => board.entries.filter((e) => !e.isPlayer).map((e) => `${e.name}:${e.rating}`);
    expect(ratings(a)).not.toEqual(ratings(c));
  });
});

describe('Shared duel board', () => {
  it('builds a deterministic shared board for each opponent and match', () => {
    const opp = DUELISTS[1]!;
    const a = duelLevel(opp, 3);
    const b = duelLevel(opp, 3);
    expect(a).toEqual(b);
    expect(a.seed).toBe(b.seed);
    expect(a.goals).toEqual([]);
    expect(a.width).toBe(DUEL_BOARD_SIZE);
    expect(a.height).toBe(DUEL_BOARD_SIZE);
    expect(a.moves).toBe(DUEL_MOVES_PER_SIDE);
    const c = duelLevel(opp, 4);
    expect(c.seed).not.toBe(a.seed);
  });

  it('creates a playable board with obstacles that grow with the opponent tier', () => {
    const counts: number[] = [];
    for (const opp of DUELISTS) {
      const level = duelLevel(opp, 0);
      const board = Board.fromLevel(level);
      expect(board.findMatches(), opp.name).toHaveLength(0);
      expect(board.hasValidMove(), opp.name).toBe(true);
      const layout = level.layout;
      for (const p of layout?.blockers ?? []) {
        expect(p.r).toBeGreaterThanOrEqual(0);
        expect(p.r).toBeLessThan(DUEL_BOARD_SIZE);
        expect(p.c).toBeGreaterThanOrEqual(0);
        expect(p.c).toBeLessThan(DUEL_BOARD_SIZE);
      }
      const obstacles =
        (layout?.blockers?.length ?? 0) + (layout?.ice?.length ?? 0) + (layout?.fog?.length ?? 0) + (layout?.chains?.length ?? 0);
      expect(obstacles).toBeGreaterThan(0);
      counts.push(obstacles);
    }
    const easiest = Math.min(...DUELISTS.map((d, i) => (d.tier === 1 ? counts[i]! : 99)));
    const hardest = Math.max(...DUELISTS.map((d, i) => (d.tier === 6 ? counts[i]! : 0)));
    expect(hardest).toBeGreaterThan(easiest);
  });
});

describe('Duel balance simulation', () => {
  it('gives the same report for the same inputs', () => {
    const opp = DUELISTS[0]!;
    const a = simulateDuel(opp, 7, 0.85, 5);
    const b = simulateDuel(opp, 7, 0.85, 5);
    expect(a).toEqual(b);
    expect(a.runs).toBe(5);
    expect(a.wins + a.draws + a.losses).toBe(5);
  });

  it('keeps every rival beatable and makes higher leagues harder', () => {
    const results = DUELISTS.map((opp) => ({ opp, res: simulateDuel(opp, 0, 0.85, 60) }));
    for (const { opp, res } of results) {
      expect(res.runs).toBe(60);
      expect(res.wins + res.draws + res.losses).toBe(60);
      expect(res.winRate, `${opp.name} должен быть побеждаем`).toBeGreaterThanOrEqual(0.1);
      expect(res.avgPlayerScore).toBeGreaterThan(0);
      expect(res.avgOpponentScore).toBeGreaterThan(0);
    }
    const easy = results.find((r) => r.opp.id === 'tihonya')!;
    const legend = results.find((r) => r.opp.tier === 6)!;
    expect(easy.res.winRate).toBeGreaterThanOrEqual(0.55);
    expect(easy.res.winRate).toBeGreaterThan(legend.res.winRate);
  });
});
