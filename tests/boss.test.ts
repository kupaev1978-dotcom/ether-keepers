import { describe, expect, it } from 'vitest';
import { Board } from '../src/core/board';
import {
  BOSS_DEFS,
  BOSS_IDS,
  BOSS_LOSS_COINS,
  BOSS_SPARK_XP,
  bossAttack,
  bossById,
  bossDamage,
  bossForIsland,
  bossLevel,
  bossRepeatCoins,
  bossUnlocked,
  simulateBoss,
  validateBoss,
} from '../src/core/bosses';
import { defaultSave } from '../src/save/db';

describe('Island bosses', () => {
  it('defines one guardian for each of the ten islands with valid data', () => {
    expect(BOSS_DEFS).toHaveLength(10);
    expect(new Set(BOSS_IDS).size).toBe(10);
    expect(BOSS_DEFS.map((b) => b.island).sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(new Set(BOSS_DEFS.map((b) => b.name)).size).toBe(10);
    for (const boss of BOSS_DEFS) {
      expect(validateBoss(boss), boss.id).toEqual([]);
      expect(boss.hp).toBeGreaterThan(0);
      expect(boss.reward.coins).toBeGreaterThan(0);
      expect(bossRepeatCoins(boss)).toBeGreaterThan(0);
      expect(bossForIsland(boss.island)?.id).toBe(boss.id);
      expect(bossById(boss.id)?.id).toBe(boss.id);
      expect(bossAttack.length).toBeGreaterThan(0);
    }
    expect(bossById('nope')).toBeUndefined();
    expect(bossForIsland(11)).toBeUndefined();
    expect(BOSS_SPARK_XP).toBeGreaterThan(0);
    expect(BOSS_LOSS_COINS).toBeGreaterThan(0);
  });

  it('unlocks a boss only after its island finale has been beaten', () => {
    for (const boss of BOSS_DEFS) {
      const save = defaultSave();
      expect(bossUnlocked(save, boss)).toBe(false);
      save.progress.stars[String(boss.island * 30)] = 1;
      expect(bossUnlocked(save, boss)).toBe(true);
    }
    const save = defaultSave();
    save.progress.stars['30'] = 3;
    expect(bossUnlocked(save, bossForIsland(1)!)).toBe(true);
    expect(bossUnlocked(save, bossForIsland(2)!)).toBe(false);
  });

  it('builds a playable arena with unique, in-bounds layout cells', () => {
    for (const boss of BOSS_DEFS) {
      const level = bossLevel(boss);
      expect(level.goals).toEqual([]);
      expect(level.moves).toBe(boss.moves);
      expect(level.width).toBe(boss.arena.width);
      expect(level.height).toBe(boss.arena.height);
      const board = Board.fromLevel(level);
      expect(board.findMatches(), boss.name).toHaveLength(0);
      expect(board.hasValidMove(), boss.name).toBe(true);

      const layout = boss.arena.layout;
      const seen = new Set<string>();
      const add = (r: number, c: number, label: string): void => {
        expect(r, label).toBeGreaterThanOrEqual(0);
        expect(r, label).toBeLessThan(boss.arena.height);
        expect(c, label).toBeGreaterThanOrEqual(0);
        expect(c, label).toBeLessThan(boss.arena.width);
        const key = `${r},${c}`;
        expect(seen.has(key), `${boss.name}: клетка ${key} занята дважды (${label})`).toBe(false);
        seen.add(key);
      };
      for (const b of layout?.blockers ?? []) add(b.r, b.c, 'blocker');
      for (const p of layout?.ice ?? []) add(p.r, p.c, 'ice');
      for (const p of layout?.fog ?? []) add(p.r, p.c, 'fog');
      for (const p of layout?.chains ?? []) add(p.r, p.c, 'chain');
      for (const pair of layout?.portals ?? []) {
        add(pair.a.r, pair.a.c, 'portal');
        add(pair.b.r, pair.b.c, 'portal');
      }
      for (const belt of layout?.belts ?? []) {
        for (const p of belt.cells) add(p.r, p.c, 'belt');
      }
    }
  });
});

describe('Boss attacks and damage', () => {
  it('counts cleared tiles and obstacle hits as damage', () => {
    const boss = bossForIsland(1)!;
    const board = Board.fromLevel(bossLevel(boss));
    const hammer = board.applyHammer(2, 2); // прочный ящик на арене первого босса
    expect(hammer).not.toBeNull();
    expect(bossDamage(hammer!)).toBe(1);
    const tile = board.applyHammer(4, 4);
    expect(tile).not.toBeNull();
    let tiles = 0;
    for (const n of tile!.collected) tiles += n;
    let hits = 0;
    for (const step of tile!.steps) if (step.kind === 'clear') hits += step.hits.length;
    expect(bossDamage(tile!)).toBe(tiles + hits);
    expect(bossDamage(tile!)).toBeGreaterThanOrEqual(1);
  });

  it('attacks deterministically and changes the board by its kind', () => {
    for (const boss of BOSS_DEFS) {
      const boardA = Board.fromLevel(bossLevel(boss));
      const boardB = Board.fromLevel(bossLevel(boss));
      const attackA = bossAttack(boardA, boss);
      const attackB = bossAttack(boardB, boss);
      expect(attackA, boss.name).not.toBeNull();
      expect(attackB).toEqual(attackA);
      expect(attackA!.cells).toHaveLength(boss.attack.count);
      expect(attackA!.text).toBe(boss.attack.text);
      expect(boardA.hasValidMove(), boss.name).toBe(true);
      const W = boardA.width;
      for (const cell of attackA!.cells) {
        const i = cell.r * W + cell.c;
        if (boss.attack.kind === 'ice') expect(boardA.ice[i]).toBe(1);
        else if (boss.attack.kind === 'fog') expect(boardA.fog[i]).toBe(1);
        else if (boss.attack.kind === 'chain') expect(boardA.get(cell.r, cell.c)?.chain).toBe(1);
        else {
          expect(boardA.blockers[i]?.kind).toBe('crate');
          expect(boardA.get(cell.r, cell.c)).toBeNull();
        }
        expect(boardB.ice[i]).toBe(boardA.ice[i]);
        expect(boardB.fog[i]).toBe(boardA.fog[i]);
        expect(boardB.blockers[i]?.kind ?? null).toBe(boardA.blockers[i]?.kind ?? null);
      }
    }
  });
});

describe('Boss balance simulation', () => {
  it('reports the same outcome for the same boss and seeds', () => {
    const boss = bossForIsland(1)!;
    const a = simulateBoss(boss, 5);
    const b = simulateBoss(boss, 5);
    expect(a).toEqual(b);
    expect(a.runs).toBe(5);
    expect(a.wins).toBeLessThanOrEqual(5);
  });

  it('makes every boss beatable by a competent bot', () => {
    for (const boss of BOSS_DEFS) {
      const res = simulateBoss(boss, 60);
      expect(res.runs).toBe(60);
      expect(res.winRate, `${boss.name} (${boss.hp} HP, ${boss.moves} ходов)`).toBeGreaterThanOrEqual(0.5);
      expect(res.avgMovesLeft).toBeGreaterThanOrEqual(0);
      expect(res.avgMovesLeft).toBeLessThanOrEqual(boss.moves);
      expect(res.avgMovesUsed).toBeGreaterThan(0);
      expect(res.avgMovesUsed).toBeLessThanOrEqual(boss.moves);
    }
  });
});
