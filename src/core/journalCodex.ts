import { BOSS_DEFS } from './bosses';
import { ISLANDS } from './levels';

export interface IslandTask {
  id: string;
  island: number;
  title: string;
  description: string;
  target: number;
  rewardLabel: string;
}

export interface BossConsequence {
  bossId: string;
  island: number;
  title: string;
  text: string;
}

export const ISLAND_TASKS: IslandTask[] = ISLANDS.map((island) => ({
  id: `island-task-${island.id}`,
  island: island.id,
  title: `Вернуть голос ${island.name}`,
  description: `Заработай звёзды на острове и восстанови его ключевые места.`,
  target: 6,
  rewardLabel: island.campaign.restorationReward.name,
}));

export const BOSS_CONSEQUENCES: BossConsequence[] = BOSS_DEFS.map((boss) => ({
  bossId: boss.id,
  island: boss.island,
  title: `След после победы: ${boss.name}`,
  text: `После победы над стражем на острове открывается новый безопасный маршрут, а его история получает финальную запись.`,
}));

export function taskForIsland(island: number): IslandTask | undefined {
  return ISLAND_TASKS.find((task) => task.island === island);
}

export function consequenceForBoss(bossId: string): BossConsequence | undefined {
  return BOSS_CONSEQUENCES.find((item) => item.bossId === bossId);
}
