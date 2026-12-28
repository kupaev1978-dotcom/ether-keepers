import bossesRaw from '../data/bosses.json';
import { Board } from './board';
import { pickBotMove } from './bot';
import type { Reward } from './economy';
import { createRng, hashSeed } from './rng';
import type { LevelDef, LevelLayout, MoveResult, Pos } from './types';

/** Боссы островов: арены, здоровье, контратаки и награды. */

export type BossAttackKind = 'ice' | 'fog' | 'chain' | 'crate';

export interface BossAttackDef {
  kind: BossAttackKind;
  count: number;
  /** Подпись для тоста: «Корнестраж опутывает фишку льдом!» */
  text: string;
}

export interface BossArenaDef {
  width: number;
  height: number;
  colors: number;
  seed: number;
  layout?: LevelLayout;
}

export interface BossDef {
  id: string;
  island: number;
  name: string;
  title: string;
  icon: string;
  intro: string;
  hp: number;
  moves: number;
  attackEvery: number;
  attack: BossAttackDef;
  reward: Reward;
  arena: BossArenaDef;
}

export const BOSS_DEFS: BossDef[] = (bossesRaw as unknown as { bosses: BossDef[] }).bosses;

export const BOSS_IDS: string[] = BOSS_DEFS.map((b) => b.id);

export const BOSS_SPARK_XP = 25;
export const BOSS_LOSS_COINS = 10;

const BOSS_ATTACK_KINDS: BossAttackKind[] = ['ice', 'fog', 'chain', 'crate'];

export function bossById(id: string): BossDef | undefined {
  return BOSS_DEFS.find((b) => b.id === id);
}

export function bossForIsland(island: number): BossDef | undefined {
  return BOSS_DEFS.find((b) => b.island === island);
}

/** Босс выходит на бой, когда финальный уровень острова пройден хотя бы на звезду. */
export function bossUnlocked(host: { progress: { stars: Record<string, number> } }, boss: BossDef): boolean {
  return Number(host.progress.stars[String(boss.island * 30)] ?? 0) >= 1;
}

export function bossLevel(boss: BossDef): LevelDef {
  const level: LevelDef = {
    id: 0,
    island: Math.min(10, boss.island),
    name: boss.name,
    width: boss.arena.width,
    height: boss.arena.height,
    moves: boss.moves,
    colors: boss.arena.colors,
    seed: boss.arena.seed,
    goals: [],
  };
  if (boss.arena.layout) level.layout = boss.arena.layout;
  return level;
}

/** Награда за повторную победу над уже побеждённым боссом. */
export function bossRepeatCoins(boss: BossDef): number {
  return 20 + boss.island * 10;
}

/** Урон боссу за ход: каждая убранная фишка и каждое попадание по препятствию. */
export function bossDamage(result: MoveResult): number {
  let tiles = 0;
  for (const n of result.collected) tiles += n;
  let hits = 0;
  for (const step of result.steps) {
    if (step.kind === 'clear') hits += step.hits.length;
  }
  return tiles + hits;
}

export interface BossAttackResult {
  kind: BossAttackKind;
  cells: Pos[];
  text: string;
  /** Поле пришлось перемешать: после атаки не осталось ходов. */
  reshuffled: boolean;
}

/**
 * Контратака босса после каждого attackEvery-го хода игрока. Детерминирована:
 * клетки выбираются из rng поля, поэтому одинаковое поле и ходы дают один итог.
 */
export function bossAttack(board: Board, boss: BossDef): BossAttackResult | null {
  const kind = boss.attack.kind;
  const want = Math.max(1, Math.round(boss.attack.count));
  const W = board.width;
  const H = board.height;
  const candidates: number[] = [];
  for (let i = 0; i < W * H; i++) {
    const tile = board.grid[i];
    if (!tile) continue;
    if (board.blockers[i] || board.artifacts[i]) continue;
    if (board.ice[i]! > 0) continue;
    if ((tile.chain ?? 0) > 0) continue;
    if (kind === 'fog' && board.fog[i]! > 0) continue;
    if ((kind === 'ice' || kind === 'chain') && board.fog[i]! > 0) continue;
    if (kind === 'crate' && tile.key) continue;
    candidates.push(i);
  }
  if (candidates.length === 0) return null;
  const picked = board.rng.shuffle(candidates).slice(0, Math.min(want, candidates.length));
  const cells: Pos[] = [];
  for (const i of picked) {
    const r = Math.floor(i / W);
    const c = i % W;
    if (kind === 'ice') {
      board.ice[i] = 1;
    } else if (kind === 'fog') {
      board.fog[i] = 1;
    } else if (kind === 'chain') {
      const tile = board.grid[i];
      if (tile) tile.chain = 1;
    } else {
      board.grid[i] = null;
      board.blockers[i] = { kind: 'crate', hp: 1 };
    }
    cells.push({ r, c });
  }
  let reshuffled = false;
  if (!board.hasValidMove()) {
    board.reshuffle();
    reshuffled = true;
  }
  return { kind, cells, text: boss.attack.text, reshuffled };
}

/** Проверка данных боссов: ловит опечатки в bosses.json. */
export function validateBoss(boss: BossDef): string[] {
  const errors: string[] = [];
  if (!boss.id) errors.push('id');
  if (!Number.isInteger(boss.island) || boss.island < 1 || boss.island > 10) errors.push('island');
  if (!boss.name) errors.push('name');
  if (!boss.icon) errors.push('icon');
  if (!boss.intro) errors.push('intro');
  if (!Number.isFinite(boss.hp) || boss.hp < 10) errors.push('hp');
  if (!Number.isInteger(boss.moves) || boss.moves < 8) errors.push('moves');
  if (!Number.isInteger(boss.attackEvery) || boss.attackEvery < 2) errors.push('attackEvery');
  const attack = boss.attack;
  if (!attack || !BOSS_ATTACK_KINDS.includes(attack.kind)) errors.push('attack.kind');
  if (!attack || !Number.isInteger(attack.count) || attack.count < 1) errors.push('attack.count');
  if (!attack || !attack.text) errors.push('attack.text');
  if (typeof boss.reward?.coins !== 'number' || boss.reward.coins <= 0) errors.push('reward');
  const arena = boss.arena;
  if (!arena) {
    errors.push('arena');
    return errors;
  }
  if (!Number.isInteger(arena.width) || arena.width < 5 || arena.width > 9) errors.push('arena.width');
  if (!Number.isInteger(arena.height) || arena.height < 5 || arena.height > 9) errors.push('arena.height');
  if (!Number.isInteger(arena.colors) || arena.colors < 3 || arena.colors > 6) errors.push('arena.colors');
  const inside = (p: Pos | undefined, w: number, h: number): boolean =>
    !!p && Number.isInteger(p.r) && Number.isInteger(p.c) && p.r >= 0 && p.r < h && p.c >= 0 && p.c < w;
  const layout = arena.layout;
  if (layout) {
    for (const b of layout.blockers ?? []) {
      if (!inside(b, arena.width, arena.height)) errors.push('layout.blocker');
    }
    for (const p of [...(layout.ice ?? []), ...(layout.fog ?? []), ...(layout.chains ?? []), ...(layout.keys ?? [])]) {
      if (!inside(p, arena.width, arena.height)) errors.push('layout.cell');
    }
    for (const pair of layout.portals ?? []) {
      if (!inside(pair.a, arena.width, arena.height) || !inside(pair.b, arena.width, arena.height)) errors.push('layout.portal');
    }
    for (const belt of layout.belts ?? []) {
      if (!Array.isArray(belt.cells) || belt.cells.length < 3 || belt.cells.some((c) => !inside(c, arena.width, arena.height))) {
        errors.push('layout.belt');
      }
    }
  }
  return errors;
}

export interface BossSimResult {
  runs: number;
  wins: number;
  winRate: number;
  avgMovesLeft: number;
  avgMovesUsed: number;
}

/**
 * Проверка проходимости боя с боссом: бот (skill 0.85) бьёт по HP, босс
 * контратакует по расписанию. Детерминированно, без бустеров и умений Искры.
 */
export function simulateBoss(boss: BossDef, runs = 60, skill = 0.85): BossSimResult {
  let wins = 0;
  let totalLeftOnWin = 0;
  let totalMovesUsed = 0;
  for (let run = 0; run < runs; run++) {
    const board = Board.fromLevel(bossLevel(boss));
    const rng = createRng(hashSeed('boss-sim', boss.id, run));
    let movesLeft = boss.moves;
    let movesUsed = 0;
    let hp = boss.hp;
    while (movesLeft > 0 && hp > 0) {
      const move = pickBotMove(board, rng, skill);
      if (!move) break;
      const result = board.applySwap(move.a, move.b);
      if (!result) break;
      movesLeft--;
      movesUsed++;
      hp -= bossDamage(result);
      if (hp <= 0) {
        wins++;
        totalLeftOnWin += movesLeft;
        break;
      }
      if (movesUsed % boss.attackEvery === 0 && movesLeft > 0) {
        bossAttack(board, boss);
      }
    }
    totalMovesUsed += movesUsed;
  }
  return {
    runs,
    wins,
    winRate: runs > 0 ? wins / runs : 0,
    avgMovesLeft: wins > 0 ? totalLeftOnWin / wins : 0,
    avgMovesUsed: runs > 0 ? totalMovesUsed / runs : 0,
  };
}
