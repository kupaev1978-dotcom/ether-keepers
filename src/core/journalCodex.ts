import { BOSS_DEFS } from './bosses';
import { ISLANDS } from './levels';

export type IslandTaskKind = 'stars' | 'restore' | 'boss';

export interface IslandTask {
  id: string;
  island: number;
  kind: IslandTaskKind;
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

const TASK_TEMPLATES: Array<Pick<IslandTask, 'kind' | 'title' | 'description' | 'target'>> = [
  { kind: 'stars', title: 'Зажечь маяки', description: 'Заработай звёзды на уровнях острова.', target: 6 },
  { kind: 'restore', title: 'Вернуть острову голос', description: 'Восстанови ключевые места острова за звёзды.', target: 6 },
  { kind: 'boss', title: 'Открыть безопасный маршрут', description: 'Победи стража острова и закрепи восстановление.', target: 1 },
];

export const ISLAND_TASKS: IslandTask[] = ISLANDS.flatMap((island) =>
  TASK_TEMPLATES.map((template) => ({
    ...template,
    id: `island-task-${island.id}-${template.kind}`,
    island: island.id,
    rewardLabel: island.campaign.restorationReward.name,
  })),
);

export const BOSS_CONSEQUENCES: BossConsequence[] = BOSS_DEFS.map((boss) => ({
  bossId: boss.id,
  island: boss.island,
  title: `След после победы: ${boss.name}`,
  text: `После победы над стражем на острове открывается новый безопасный маршрут, а его история получает финальную запись.`,
}));

export function tasksForIsland(island: number): IslandTask[] {
  return ISLAND_TASKS.filter((task) => task.island === island);
}

export function taskForIsland(island: number): IslandTask | undefined {
  return tasksForIsland(island)[0];
}

export function consequenceForBoss(bossId: string): BossConsequence | undefined {
  return BOSS_CONSEQUENCES.find((item) => item.bossId === bossId);
}
