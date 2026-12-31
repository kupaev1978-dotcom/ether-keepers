import type { IslandDef } from './levels';
import type { LevelDef, LevelGoal, Pos } from './types';

export const ISLAND_14: IslandDef = { id: 14, name: 'Кристаллические жилы', bg: ['#21134a', '#6845a5'], accent: '#d9b7ff', root: 910, tempo: 0.8, campaign: { opening: 'Жилы кристаллов поют под островом.', problem: 'Каждая очищенная жила меняет соседние клетки.', mechanic: { id: 'crystal-veins', name: 'Кристаллические жилы', description: 'Очистка жилы переключает состояние соседних клеток.' }, conflict: 'Мастер Эллиан ищет безопасный узор в живом кристалле.', finalBoss: 'Аметистовый Дракон', restorationReward: { name: 'Сердце жил', description: 'Стабилизирует кристаллические потоки.', icon: '💎' } } };
export const ISLAND_15: IslandDef = { id: 15, name: 'Кузнечные клетки', bg: ['#35151a', '#a44d35'], accent: '#ffbd78', root: 1010, tempo: 0.76, campaign: { opening: 'Старый горн снова ждёт искру.', problem: 'Кузнечные клетки накапливают заряд каскадов.', mechanic: { id: 'forge-cells', name: 'Кузнечные клетки', description: 'Каскады заряжают горн, а порог выпускает волну.' }, conflict: 'Мастер Брам спорит с пламенем, которое не знает меры.', finalBoss: 'Звездоков', restorationReward: { name: 'Звёздный горн', description: 'Возвращает островам ритм кузни.', icon: '⚒️' } } };
export const ISLAND_16: IslandDef = { id: 16, name: 'Временная гравитация', bg: ['#102a46', '#277e91'], accent: '#9af4f0', root: 1110, tempo: 0.72, campaign: { opening: 'Время на острове течёт боком.', problem: 'На отдельных уровнях падение меняет направление.', mechanic: { id: 'temporal-gravity', name: 'Временная гравитация', description: 'После хода фишки падают в указанном направлении.' }, conflict: 'Проводница Люма и соперник Вейра спорят за последний маршрут.', finalBoss: 'Хранитель Времени', restorationReward: { name: 'Часы Эфира', description: 'Синхронизируют падение всех островов.', icon: '⏳' } } };

const p = (r: number, c: number): Pos => ({ r, c });
export const TIME_TRIAL_BONUSES = { triple: 1, rocket: 3, bomb: 4, helper: 3, sphere: 5, bundle: 5, cascade: [2, 4] as [number, number] };
function level(index: number, island: 14 | 15 | 16): LevelDef {
  const id = (island - 8) * 100 + index + 1;
  const final = index === 99;
  const goals: LevelGoal[] = [{ type: 'collect', color: index % 6, count: 12 + Math.floor(index / 25) }];
  if (index % 4 === 0) goals.push({ type: 'score', count: 1100 + index * 8 });
  const out: LevelDef = { id, island, name: island === 14 ? `Жила ${index + 1}` : island === 15 ? `Горн ${index + 1}` : `Поворот времени ${index + 1}`, width: 8, height: 8, moves: final ? 30 : Math.max(16, 28 - Math.floor(index / 35)), colors: 6, seed: 14000 + id, goals, tip: island === 14 ? 'Очистка жилы переключает соседние клетки.' : island === 15 ? 'Каскады заряжают кузнечные клетки.' : 'Следи за направлением временной гравитации.' };
  if (island === 14) out.layout = { crystal: [p(2 + index % 3, 2), p(4, 4 + index % 2)] };
  if (island === 15) out.layout = { forge: [p(2, 2 + index % 3), p(5, 4)], forgeThreshold: 3 + index % 3 };
  if (island === 16 && index % 2 === 0) out.layout = { gravity: (['down', 'left', 'right', 'up'] as const)[index % 4] };
  if (index < 10) out.timeTrial = { seconds: 45 - Math.floor(index / 4) * 3, capSeconds: 60, timeBonuses: TIME_TRIAL_BONUSES };
  return out;
}
export function generateIsland14Levels(): LevelDef[] { return Array.from({ length: 100 }, (_, i) => level(i, 14)); }
export function generateIsland15Levels(): LevelDef[] { return Array.from({ length: 100 }, (_, i) => level(i, 15)); }
export function generateIsland16Levels(): LevelDef[] { return Array.from({ length: 100 }, (_, i) => level(i, 16)); }
export function generateIsland14To16Levels(): LevelDef[] { return [...generateIsland14Levels(), ...generateIsland15Levels(), ...generateIsland16Levels()]; }
