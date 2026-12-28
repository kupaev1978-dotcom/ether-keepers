import { Board } from './board';
import { pickBotMove, type BotWeights } from './bot';
import { addReward, weekKeyFor, type Wallet } from './economy';
import { createRng, hashSeed } from './rng';
import type { LevelDef, LevelLayout, Pos } from './types';

/**
 * Дуэли с ботами: общее поле, ходы по очереди, характеры соперников,
 * лиги и рейтинг. Всё детерминировано (seed) и работает офлайн.
 */

export const DUEL_BOARD_SIZE = 8;
export const DUEL_COLORS = 6;
export const DUEL_MOVES_PER_SIDE = 12;
export const DUEL_WIN_SPARK_XP = 10;

export type DuelOutcome = 'win' | 'lose' | 'draw';

export interface DuelistDef {
  id: string;
  name: string;
  /** Характер соперника: «Осторожный», «Азартный», «Хитрый»… */
  title: string;
  icon: string;
  /** Лига (1..6), с которой соперник доступен. */
  tier: number;
  /** Вероятность выбрать лучший ход (остальное — случайный ход). */
  skill: number;
  /** Насколько сильно соперник любит бонусы и комбо. */
  specialWeight: number;
  /** Насколько сильно соперник любит разбивать препятствия. */
  obstacleWeight: number;
  /** Множитель очков соперника за ход. */
  scoreMult: number;
  intro: string;
}

export const DUELISTS: DuelistDef[] = [
  {
    id: 'tihonya',
    name: 'Тихоня',
    title: 'Осторожный',
    icon: '🐢',
    tier: 1,
    skill: 0.55,
    specialWeight: 0.6,
    obstacleWeight: 1.6,
    scoreMult: 0.85,
    intro: 'Играет просто и без риска — отличный первый соперник.',
  },
  {
    id: 'fitil',
    name: 'Фитиль',
    title: 'Азартный',
    icon: '🔥',
    tier: 1,
    skill: 0.72,
    specialWeight: 2.2,
    obstacleWeight: 0.4,
    scoreMult: 0.98,
    intro: 'Обожает бонусы и комбо, но часто рискует впустую.',
  },
  {
    id: 'ten',
    name: 'Тень',
    title: 'Хитрый',
    icon: '🦊',
    tier: 2,
    skill: 0.86,
    specialWeight: 1.0,
    obstacleWeight: 2.0,
    scoreMult: 1.0,
    intro: 'Высматривает лучший ход и не упускает выгоды.',
  },
  {
    id: 'vyuga',
    name: 'Вьюга',
    title: 'Расчётливый',
    icon: '❄️',
    tier: 3,
    skill: 0.9,
    specialWeight: 1.5,
    obstacleWeight: 0.8,
    scoreMult: 1.03,
    intro: 'Холодная голова и точный расчёт — ошибок не прощает.',
  },
  {
    id: 'groza',
    name: 'Гроза',
    title: 'Напористый',
    icon: '⚡',
    tier: 4,
    skill: 0.92,
    specialWeight: 1.6,
    obstacleWeight: 1.2,
    scoreMult: 1.05,
    intro: 'Давит напором и смешивает комбо как хочет.',
  },
  {
    id: 'almaz',
    name: 'Алмаз',
    title: 'Мастер',
    icon: '💎',
    tier: 5,
    skill: 0.94,
    specialWeight: 1.8,
    obstacleWeight: 1.4,
    scoreMult: 1.07,
    intro: 'Мастер клетки: почти всегда находит лучший ход.',
  },
  {
    id: 'vladyka',
    name: 'Владыка Эфира',
    title: 'Легенда',
    icon: '👑',
    tier: 6,
    skill: 0.96,
    specialWeight: 2.0,
    obstacleWeight: 1.5,
    scoreMult: 1.1,
    intro: 'Сильнейший дуэлянт всех островов. Победа над ним — великая честь.',
  },
];

export function botWeightsFor(opponent: DuelistDef): BotWeights {
  return { special: opponent.specialWeight, obstacle: opponent.obstacleWeight };
}

// ─────────────────────────────── лиги и рейтинг

export interface LeagueDef {
  tier: number;
  name: string;
  icon: string;
  /** Минимальный рейтинг для входа в лигу. */
  minRating: number;
}

export const LEAGUES: LeagueDef[] = [
  { tier: 1, name: 'Медная лига', icon: '🥉', minRating: 0 },
  { tier: 2, name: 'Изумрудная лига', icon: '💚', minRating: 90 },
  { tier: 3, name: 'Лазурная лига', icon: '💙', minRating: 220 },
  { tier: 4, name: 'Аметистовая лига', icon: '💜', minRating: 380 },
  { tier: 5, name: 'Золотая лига', icon: '🏆', minRating: 580 },
  { tier: 6, name: 'Звёздная лига', icon: '🌟', minRating: 820 },
];

export interface DuelState {
  rating: number;
  wins: number;
  losses: number;
  draws: number;
  /** Сколько дуэлей было начато — из этого числа берётся seed новой дуэли. */
  matches: number;
}

export function defaultDuelState(): DuelState {
  return { rating: 0, wins: 0, losses: 0, draws: 0, matches: 0 };
}

export function leagueByTier(tier: number): LeagueDef {
  return LEAGUES.find((l) => l.tier === tier) ?? (LEAGUES[0] as LeagueDef);
}

export function leagueForRating(rating: number): LeagueDef {
  let current = LEAGUES[0] as LeagueDef;
  for (const league of LEAGUES) {
    if (rating >= league.minRating) current = league;
  }
  return current;
}

export function nextLeagueFor(tier: number): LeagueDef | null {
  return LEAGUES.find((l) => l.tier === tier + 1) ?? null;
}

export interface LeagueProgress {
  league: LeagueDef;
  next: LeagueDef | null;
  /** Сколько очков рейтинга осталось до следующей лиги. */
  toNext: number;
  /** Заполнение полосы прогресса внутри лиги, 0..100. */
  pct: number;
}

export function leagueProgress(rating: number): LeagueProgress {
  const league = leagueForRating(rating);
  const next = nextLeagueFor(league.tier);
  if (!next) return { league, next: null, toNext: 0, pct: 100 };
  const span = Math.max(1, next.minRating - league.minRating);
  const pct = Math.max(0, Math.min(100, Math.round(((rating - league.minRating) / span) * 100)));
  return { league, next, toNext: Math.max(0, next.minRating - rating), pct };
}

export function opponentUnlocked(opponent: DuelistDef, rating: number): boolean {
  return leagueForRating(rating).tier >= opponent.tier;
}

export function duelOutcomeFor(playerScore: number, opponentScore: number): DuelOutcome {
  if (playerScore > opponentScore) return 'win';
  if (playerScore < opponentScore) return 'lose';
  return 'draw';
}

export function duelRatingDelta(outcome: DuelOutcome, opponent: DuelistDef): number {
  if (outcome === 'win') return 20 + opponent.tier * 2;
  if (outcome === 'draw') return 5;
  return -10;
}

export function duelCoinReward(outcome: DuelOutcome, opponent: DuelistDef): number {
  if (outcome === 'win') return 25 + opponent.tier * 15;
  if (outcome === 'draw') return 10 + opponent.tier * 5;
  return 8;
}

export interface DuelHost {
  duel: DuelState;
  wallet: Wallet;
}

export interface DuelOutcomeResult {
  outcome: DuelOutcome;
  /** Фактическое изменение рейтинга (с учётом нижней границы 0). */
  ratingDelta: number;
  rating: number;
  leagueBefore: LeagueDef;
  league: LeagueDef;
  promoted: boolean;
  coins: number;
}

/** Начисляет итог дуэли: рейтинг, статистику и монеты. Ничего не сохраняет на диск. */
export function applyDuelOutcome(
  host: DuelHost,
  opponent: DuelistDef,
  playerScore: number,
  opponentScore: number,
): DuelOutcomeResult {
  const outcome = duelOutcomeFor(playerScore, opponentScore);
  const leagueBefore = leagueForRating(host.duel.rating);
  const before = host.duel.rating;
  const delta = duelRatingDelta(outcome, opponent);
  host.duel.rating = Math.max(0, before + delta);
  if (outcome === 'win') host.duel.wins++;
  else if (outcome === 'lose') host.duel.losses++;
  else host.duel.draws++;
  const coins = duelCoinReward(outcome, opponent);
  addReward(host.wallet, { coins });
  const league = leagueForRating(host.duel.rating);
  return {
    outcome,
    ratingDelta: host.duel.rating - before,
    rating: host.duel.rating,
    leagueBefore,
    league,
    promoted: league.tier > leagueBefore.tier,
    coins,
  };
}

// ─────────────────────────────── таблица рейтинга лиги

export interface LeaderboardEntry {
  id: string;
  name: string;
  icon: string;
  rating: number;
  isPlayer: boolean;
}

export interface Leaderboard {
  league: LeagueDef;
  entries: LeaderboardEntry[];
  /** Место игрока в таблице (1 — первое). */
  position: number;
}

const RANK_NAMES: { name: string; icon: string }[] = [
  { name: 'Ветер', icon: '🌬️' },
  { name: 'Искринка', icon: '✨' },
  { name: 'Сумрак', icon: '🌑' },
  { name: 'Кристаллик', icon: '💠' },
  { name: 'Пепел', icon: '🔥' },
  { name: 'Заря', icon: '🌅' },
  { name: 'Мотылёк', icon: '🦋' },
];

/**
 * Рейтинг лиги: игрок и семь соперников. Очки соперников детерминированно
 * зависят от лиги и недели устройства, поэтому таблица «живая», но офлайн.
 */
export function leaderboardFor(rating: number, today: string): Leaderboard {
  const league = leagueForRating(rating);
  const next = nextLeagueFor(league.tier);
  const low = league.minRating;
  const high = next ? next.minRating : low + 400;
  const rng = createRng(hashSeed('rank', league.tier, weekKeyFor(today)));
  const entries: LeaderboardEntry[] = RANK_NAMES.map((def, i) => {
    const base = low + ((i + 0.5) / RANK_NAMES.length) * (high - low);
    const jitter = (rng.next() - 0.5) * (high - low) * 0.05;
    const value = Math.round(Math.min(high - 1, Math.max(low, base + jitter)));
    return { id: `rank-${i}`, name: def.name, icon: def.icon, rating: value, isPlayer: false };
  });
  entries.push({ id: 'player', name: 'Ты', icon: '🐉', rating, isPlayer: true });
  entries.sort((a, b) => b.rating - a.rating || (a.isPlayer ? -1 : b.isPlayer ? 1 : a.id.localeCompare(b.id)));
  return { league, entries, position: entries.findIndex((e) => e.isPlayer) + 1 };
}

// ─────────────────────────────── поле дуэли и симулятор

/**
 * Одно и то же поле для игрока и соперника. Раскладка (ящики, лёд, туман,
 * цепи) детерминированно строится из id соперника и номера встречи.
 */
export function duelLevel(opponent: DuelistDef, matchIndex: number): LevelDef {
  const seed = hashSeed('duel', opponent.id, matchIndex);
  const rng = createRng(hashSeed('duel-layout', opponent.id, matchIndex));
  const W = DUEL_BOARD_SIZE;
  const H = DUEL_BOARD_SIZE;
  const cells = Array.from({ length: W * H }, (_, i) => i);
  const used = new Set<number>();
  const rc = (i: number): Pos => ({ r: Math.floor(i / W), c: i % W });
  const take = (count: number): Pos[] => {
    const out: Pos[] = [];
    if (count <= 0) return out;
    for (const i of rng.shuffle([...cells])) {
      if (out.length >= count) break;
      if (used.has(i)) continue;
      used.add(i);
      out.push(rc(i));
    }
    return out;
  };
  const crates = take(Math.min(6, 1 + opponent.tier));
  const ice = take(Math.min(6, 1 + opponent.tier));
  const fog = take(Math.floor(opponent.tier / 2));
  const chains = take(opponent.tier >= 3 ? 1 : 0);
  const layout: LevelLayout = {};
  if (crates.length > 0) layout.blockers = crates.map((p) => ({ r: p.r, c: p.c, kind: 'crate' as const, hp: 1 }));
  if (ice.length > 0) layout.ice = ice.map((p) => ({ r: p.r, c: p.c, hp: 1 }));
  if (fog.length > 0) layout.fog = fog.map((p) => ({ r: p.r, c: p.c }));
  if (chains.length > 0) layout.chains = chains.map((p) => ({ r: p.r, c: p.c, hp: 1 }));
  return {
    id: 0,
    island: Math.min(10, opponent.tier),
    name: `Дуэль · ${opponent.name}`,
    width: W,
    height: H,
    moves: DUEL_MOVES_PER_SIDE,
    colors: DUEL_COLORS,
    seed,
    goals: [],
    layout,
  };
}

export interface DuelSimResult {
  runs: number;
  wins: number;
  draws: number;
  losses: number;
  winRate: number;
  avgPlayerScore: number;
  avgOpponentScore: number;
}

/**
 * Проверка баланса дуэлей: бот-игрок (skill 0.85) встречается с соперником на
 * его поле. Одинаковые входы дают одинаковый отчёт.
 */
export function simulateDuel(
  opponent: DuelistDef,
  matchIndex: number,
  playerSkill = 0.85,
  runs = 60,
): DuelSimResult {
  const level = duelLevel(opponent, matchIndex);
  const weights = botWeightsFor(opponent);
  let wins = 0;
  let draws = 0;
  let losses = 0;
  let totalPlayer = 0;
  let totalOpponent = 0;
  for (let run = 0; run < runs; run++) {
    const board = Board.fromLevel(level);
    const playerRng = createRng(hashSeed('duel-sim-p', opponent.id, matchIndex, run));
    const opponentRng = createRng(hashSeed('duel-sim-o', opponent.id, matchIndex, run));
    let playerScore = 0;
    let opponentScore = 0;
    for (let turn = 0; turn < DUEL_MOVES_PER_SIDE; turn++) {
      const playerMove = pickBotMove(board, playerRng, playerSkill);
      if (!playerMove) break;
      const playerResult = board.applySwap(playerMove.a, playerMove.b);
      if (!playerResult) break;
      playerScore += playerResult.points;
      const opponentMove = pickBotMove(board, opponentRng, opponent.skill, weights);
      if (!opponentMove) break;
      const opponentResult = board.applySwap(opponentMove.a, opponentMove.b);
      if (!opponentResult) break;
      opponentScore += Math.max(0, Math.round(opponentResult.points * opponent.scoreMult));
    }
    totalPlayer += playerScore;
    totalOpponent += opponentScore;
    const outcome = duelOutcomeFor(playerScore, opponentScore);
    if (outcome === 'win') wins++;
    else if (outcome === 'draw') draws++;
    else losses++;
  }
  return {
    runs,
    wins,
    draws,
    losses,
    winRate: runs > 0 ? wins / runs : 0,
    avgPlayerScore: runs > 0 ? totalPlayer / runs : 0,
    avgOpponentScore: runs > 0 ? totalOpponent / runs : 0,
  };
}
