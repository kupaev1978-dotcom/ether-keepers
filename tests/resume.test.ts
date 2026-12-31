import { describe, expect, it } from 'vitest';
import { Board } from '../src/core/board';
import { emptyFusionCharges } from '../src/core/fusion';
import { emptyObstacleCounts } from '../src/core/goals';
import { LEVELS } from '../src/core/levels';
import { movesWord, normalizeResume, resumeSummaryLabel, type ResumeSnapshot } from '../src/core/resume';
import { defaultSave, exportSaveText, importSaveText, migrateSave } from '../src/save/db';

function makeSnapshot(): { snapshot: ResumeSnapshot; board: Board } {
  const level = LEVELS[0]!;
  const board = Board.fromLevel(level);
  const snapshot: ResumeSnapshot = {
    v: 1,
    mode: 'level',
    levelId: level.id,
    movesLeft: 7,
    movesUsed: 2,
    boostersUsed: 2,
    score: 540,
    progress: {
      collected: new Array<number>(board.colors).fill(0),
      breaks: emptyObstacleCounts(),
      dropped: 0,
      cleared: 0,
      score: 0,
      combos: 0,
      rescued: 0,
    },
    starterUsed: false,
    energy: 30,
    ability: 'fire-breath',
    fusionOn: false,
    fusion: emptyFusionCharges(),
    layer: 'real',
    reflection: null,
    realBoard: board.snapshot(),
    reflectionBoard: null,
    duel: null,
    boss: null,
    savedAt: 123456,
  };
  return { snapshot, board };
}

describe('Resume snapshot', () => {
  it('normalises a valid unfinished level and keeps its board', () => {
    const { snapshot, board } = makeSnapshot();
    const normalized = normalizeResume(snapshot);
    expect(normalized).not.toBeNull();
    expect(normalized!.mode).toBe('level');
    expect(normalized!.levelId).toBe(1);
    expect(normalized!.movesLeft).toBe(7);
    expect(normalized!.boostersUsed).toBe(2);
    expect(normalized!.realBoard).toEqual(snapshot.realBoard);
    expect(normalized!.realBoard.colors).toBe(board.colors);
    expect(resumeSummaryLabel(normalized!)).toBe('Уровень 1 · 7 ходов');
  });

  it('sanitises impossible values instead of discarding the game', () => {
    const { snapshot } = makeSnapshot();
    const normalized = normalizeResume({
      ...snapshot,
      movesLeft: -5,
      boostersUsed: -4,
      score: -100,
      energy: 9999,
      starterUsed: 'yes',
      progress: { collected: [2, -1, 'x'], breaks: { fog: 3 } },
      layer: 'reflection',
      reflection: null,
    });
    expect(normalized).not.toBeNull();
    expect(normalized!.movesLeft).toBe(0);
    expect(normalized!.boostersUsed).toBe(0);
    expect(normalized!.score).toBe(0);
    expect(normalized!.energy).toBe(100);
    expect(normalized!.starterUsed).toBe(false);
    expect(normalized!.layer).toBe('real');
    expect(normalized!.progress.collected[0]).toBe(2);
    expect(normalized!.progress.collected[1]).toBe(0);
    expect(normalized!.progress.breaks.fog).toBe(3);
  });

  it('rejects corrupted snapshots', () => {
    const { snapshot } = makeSnapshot();
    expect(normalizeResume(null)).toBeNull();
    expect(normalizeResume({})).toBeNull();
    expect(normalizeResume({ ...snapshot, v: 2 })).toBeNull();
    expect(normalizeResume({ ...snapshot, mode: 'other' })).toBeNull();
    expect(normalizeResume({ ...snapshot, mode: 'duel', duel: null })).toBeNull();
    expect(normalizeResume({ ...snapshot, mode: 'boss', boss: null })).toBeNull();
    expect(normalizeResume({ ...snapshot, ability: 'meteor' })).toBeNull();
    expect(normalizeResume({ ...snapshot, realBoard: { ...snapshot.realBoard, width: 0 } })).toBeNull();
    expect(normalizeResume({ ...snapshot, realBoard: { ...snapshot.realBoard, rngState: 'x' } })).toBeNull();
  });

  it('restores duel and boss metadata with valid references', () => {
    const { snapshot } = makeSnapshot();
    const duel = normalizeResume({
      ...snapshot,
      mode: 'duel',
      levelId: 0,
      duel: {
        opponentId: 'tihonya',
        matchIndex: 3,
        opponentScore: 1200,
        opponentMovesLeft: 4,
        turn: 'player',
        botRngState: 987654,
      },
      boss: null,
    });
    expect(duel?.duel?.opponentId).toBe('tihonya');
    expect(duel?.duel?.matchIndex).toBe(3);
    const boss = normalizeResume({
      ...snapshot,
      mode: 'boss',
      levelId: 0,
      duel: null,
      boss: { bossId: 'boss-roots', hp: 50, maxHp: 100, damage: 50, attacks: 2, phase: 1 },
    });
    expect(boss?.boss?.bossId).toBe('boss-roots');
    expect(boss?.boss?.hp).toBe(50);
  });

  it('formats move counts for the continue button', () => {
    expect(movesWord(1)).toBe('ход');
    expect(movesWord(2)).toBe('хода');
    expect(movesWord(5)).toBe('ходов');
    expect(movesWord(11)).toBe('ходов');
    expect(movesWord(21)).toBe('ход');
  });

  it('migrates v10 saves with an empty resume and grandfathered building prices', () => {
    const { snapshot } = makeSnapshot();
    const migrated = migrateSave({
      version: 10,
      progress: { unlocked: 3, stars: { '1': 3 }, best: {} },
      islands: { restored: { '1': 2 }, legacyRestored: { '1': 1 } },
      resume: snapshot,
    });
    expect(migrated.resume).toBeNull();
    expect(migrated.islands.restored).toEqual({ '1': 2 });
    expect(migrated.islands.legacyRestored).toEqual({ '1': 1 });
  });

  it('keeps a valid v12 resume through export and import and clears a broken one', () => {
    const save = defaultSave();
    const { snapshot } = makeSnapshot();
    save.resume = snapshot;
    const restored = importSaveText(exportSaveText(save));
    expect(restored.resume).toEqual(snapshot);

    const broken = migrateSave({
      ...(JSON.parse(exportSaveText(save)) as Record<string, unknown>),
      resume: { v: 1, mode: 'level', levelId: 1 },
    });
    expect(broken.resume).toBeNull();
  });

  it('migrates v11 resume snapshots into v15 and defaults old booster counts to zero', () => {
    const { snapshot } = makeSnapshot();
    const { boostersUsed: _ignored, ...v11Snapshot } = snapshot;
    const migrated = migrateSave({ version: 11, resume: v11Snapshot });
    expect(migrated.version).toBe(15);
    expect(migrated.resume?.boostersUsed).toBe(0);
    expect(migrated.mastery).toEqual({ byLevel: {} });
  });
});
