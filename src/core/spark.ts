/** Развитие Искры: стадии роста, облики и пассивные умения. */

export interface SparkState {
  xp: number;
  skin: string;
}

export interface SparkStageDef {
  stage: number;
  name: string;
  /** Сколько опыта нужно, чтобы достичь этой стадии. */
  xp: number;
  /** Облик, который открывается вместе со стадией. */
  skin: string;
  perk: string;
}

export const SPARK_STAGES: SparkStageDef[] = [
  { stage: 1, name: 'Искорка', xp: 0, skin: 'emerald', perk: 'Искорка только проснулась и летит рядом с тобой.' },
  { stage: 2, name: 'Уголёк', xp: 40, skin: 'azure', perk: '+1 ход в начале каждого уровня.' },
  { stage: 3, name: 'Пламешко', xp: 100, skin: 'amber', perk: '+10% монет за уровень.' },
  { stage: 4, name: 'Крылатик', xp: 180, skin: 'violet', perk: 'Ещё +1 ход (всего +2) и подсказка появляется вдвое быстрее.' },
  { stage: 5, name: 'Хранитель', xp: 280, skin: 'rose', perk: 'Каждый уровень начинается со стартового бонуса, даже без серии побед.' },
  { stage: 6, name: 'Сияющий', xp: 400, skin: 'gold', perk: 'Ещё +10% монет (всего +20%).' },
];

export interface SparkSkinDef {
  id: string;
  name: string;
  /** Стадия, на которой открывается облик. */
  stage: number;
}

export const SPARK_SKINS: SparkSkinDef[] = [
  { id: 'emerald', name: 'Изумрудный', stage: 1 },
  { id: 'azure', name: 'Лазурный', stage: 2 },
  { id: 'amber', name: 'Янтарный', stage: 3 },
  { id: 'violet', name: 'Аметистовый', stage: 4 },
  { id: 'rose', name: 'Розовый', stage: 5 },
  { id: 'gold', name: 'Золотой', stage: 6 },
];

export function sparkStageForXp(xp: number): SparkStageDef {
  let current = SPARK_STAGES[0]!;
  for (const stage of SPARK_STAGES) {
    if (xp >= stage.xp) current = stage;
  }
  return current;
}

export function sparkStageInfo(xp: number): { stage: SparkStageDef; next: SparkStageDef | null } {
  const stage = sparkStageForXp(xp);
  const next = SPARK_STAGES.find((s) => s.stage === stage.stage + 1) ?? null;
  return { stage, next };
}

export function sparkSkinsUnlocked(stage: number): SparkSkinDef[] {
  return SPARK_SKINS.filter((s) => s.stage <= stage);
}

export function isSkinUnlocked(id: string, stage: number): boolean {
  const skin = SPARK_SKINS.find((s) => s.id === id);
  return !!skin && skin.stage <= stage;
}

/** Сколько дополнительных ходов даёт стадия в начале уровня. */
export function sparkMoveBonus(stage: number): number {
  let bonus = 0;
  if (stage >= 2) bonus += 1;
  if (stage >= 4) bonus += 1;
  return bonus;
}

/** Итоговое число ходов на старте уровня или боя с учётом бонуса стадии Искры. */
export function movesWithSparkBonus(baseMoves: number, stage: number): number {
  return Math.max(0, Math.floor(baseMoves)) + sparkMoveBonus(stage);
}

/** Процент бонусных монет за уровень. */
export function sparkCoinBonusPct(stage: number): number {
  let pct = 0;
  if (stage >= 3) pct += 10;
  if (stage >= 6) pct += 10;
  return pct;
}

/** На высокой стадии Искра сама дарит стартовый бонус на уровень. */
export function sparkFreeStarter(stage: number): boolean {
  return stage >= 5;
}

/** Задержка подсказки поля в миллисекундах. */
export function sparkHintDelay(stage: number): number {
  return stage >= 4 ? 3000 : 6000;
}

/** Сколько опыта даётся за победу на уровне: база и бонус за звёзды. */
export function sparkXpForWin(stars: number): number {
  return 15 + Math.max(1, Math.min(3, stars)) * 5;
}

export function addSparkXp(
  host: { spark: SparkState },
  amount: number,
): { stage: SparkStageDef; stageUp: SparkStageDef | null; xp: number } {
  const before = sparkStageForXp(host.spark.xp);
  host.spark.xp = Math.max(0, Math.floor(host.spark.xp + amount));
  const after = sparkStageForXp(host.spark.xp);
  return { stage: after, stageUp: after.stage > before.stage ? after : null, xp: host.spark.xp };
}
