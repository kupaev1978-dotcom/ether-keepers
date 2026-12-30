import { describe, expect, it } from 'vitest';
import {
  SPARK_SKINS,
  SPARK_STAGES,
  addSparkXp,
  isSkinUnlocked,
  sparkCoinBonusPct,
  sparkFreeStarter,
  sparkHintDelay,
  movesWithSparkBonus,
  sparkMoveBonus,
  sparkSkinsUnlocked,
  sparkStageForXp,
  sparkStageInfo,
  sparkXpForWin,
} from '../src/core/spark';
import { defaultSave } from '../src/save/db';

describe('Spark growth stages', () => {
  it('has six ordered stages with unique skins and growing experience', () => {
    expect(SPARK_STAGES).toHaveLength(6);
    for (let i = 1; i < SPARK_STAGES.length; i++) {
      expect(SPARK_STAGES[i]!.xp).toBeGreaterThan(SPARK_STAGES[i - 1]!.xp);
      expect(SPARK_STAGES[i]!.stage).toBe(SPARK_STAGES[i - 1]!.stage + 1);
    }
    for (const stage of SPARK_STAGES) {
      expect(SPARK_SKINS.some((skin) => skin.id === stage.skin && skin.stage === stage.stage)).toBe(true);
      expect(stage.name.length).toBeGreaterThan(0);
      expect(stage.perk.length).toBeGreaterThan(0);
    }
    expect(new Set(SPARK_SKINS.map((s) => s.id)).size).toBe(SPARK_SKINS.length);
  });

  it('maps experience to stages at the exact thresholds', () => {
    expect(sparkStageForXp(0).stage).toBe(1);
    expect(sparkStageForXp(39).stage).toBe(1);
    expect(sparkStageForXp(40).stage).toBe(2);
    expect(sparkStageForXp(99).stage).toBe(2);
    expect(sparkStageForXp(100).stage).toBe(3);
    expect(sparkStageForXp(180).stage).toBe(4);
    expect(sparkStageForXp(280).stage).toBe(5);
    expect(sparkStageForXp(400).stage).toBe(6);
    expect(sparkStageForXp(99999).stage).toBe(6);
    expect(sparkStageInfo(0).next?.stage).toBe(2);
    expect(sparkStageInfo(400).next).toBeNull();
  });

  it('adds experience, reports stage ups and never goes negative', () => {
    const host = { spark: { xp: 35, skin: 'emerald' } };
    const first = addSparkXp(host, sparkXpForWin(3));
    expect(first.xp).toBe(65);
    expect(first.stage.stage).toBe(2);
    expect(first.stageUp?.name).toBe('Уголёк');
    const second = addSparkXp(host, 5);
    expect(second.stageUp).toBeNull();
    const maxed = { spark: { xp: 400, skin: 'gold' } };
    expect(addSparkXp(maxed, 50).stageUp).toBeNull();
    host.spark.xp = 2;
    expect(addSparkXp(host, -10).xp).toBe(0);
  });

  it('grants perks only from their stage on', () => {
    expect(sparkMoveBonus(1)).toBe(0);
    expect(sparkMoveBonus(2)).toBe(1);
    expect(sparkMoveBonus(3)).toBe(1);
    expect(sparkMoveBonus(4)).toBe(2);
    expect(sparkMoveBonus(6)).toBe(2);
    expect(movesWithSparkBonus(20, 1)).toBe(20);
    expect(movesWithSparkBonus(20, 2)).toBe(21);
    expect(movesWithSparkBonus(20, 4)).toBe(22);
    expect(sparkCoinBonusPct(2)).toBe(0);
    expect(sparkCoinBonusPct(3)).toBe(10);
    expect(sparkCoinBonusPct(5)).toBe(10);
    expect(sparkCoinBonusPct(6)).toBe(20);
    expect(sparkFreeStarter(4)).toBe(false);
    expect(sparkFreeStarter(5)).toBe(true);
    expect(sparkHintDelay(3)).toBe(6000);
    expect(sparkHintDelay(4)).toBe(3000);
    expect(sparkXpForWin(1)).toBeLessThan(sparkXpForWin(2));
    expect(sparkXpForWin(2)).toBeLessThan(sparkXpForWin(3));
  });

  it('unlocks one more skin with every stage', () => {
    for (let stage = 1; stage <= 6; stage++) {
      expect(sparkSkinsUnlocked(stage)).toHaveLength(stage);
      expect(isSkinUnlocked(SPARK_SKINS[stage - 1]!.id, stage)).toBe(true);
      if (stage < 6) expect(isSkinUnlocked(SPARK_SKINS[stage]!.id, stage)).toBe(false);
    }
  });

  it('starts a fresh save with the first stage and an unlocked skin', () => {
    const save = defaultSave();
    const stage = sparkStageForXp(save.spark.xp).stage;
    expect(stage).toBe(1);
    expect(isSkinUnlocked(save.spark.skin, stage)).toBe(true);
  });
});
