import type { IslandDef } from './levels';
import type { LevelDef, LevelGoal, Pos } from './types';

export const ISLAND_17: IslandDef = { id: 17, name: 'Облачные лабиринты', bg: ['#17365d', '#4e9bc7'], accent: '#c6f1ff', root: 1180, tempo: 0.7, campaign: { opening: 'Облака сложились в лабиринты, где каждый путь ведёт к разным островам.', problem: 'Порывы разрушают мосты между облачными безопасными маршрутами.', mechanic: { id: 'cloud-labyrinths', name: 'Облачные лабиринты', description: 'Два безопасных маршрута можно проходить в разном порядке, пока ветер восстанавливает мосты.' }, conflict: 'Жительница Аэла ищет исчезнувший маяк среди облаков.', finalBoss: 'Облачный Страж', restorationReward: { name: 'Сердце облаков', description: 'Возвращает безопасные воздушные дороги.', icon: '☁️' } } };
export const ISLAND_18: IslandDef = { id: 18, name: 'Дрейфующие мосты', bg: ['#26365b', '#6b78bd'], accent: '#e0ddff', root: 1240, tempo: 0.68, campaign: { opening: 'Дрейфующие мосты меняют направление, но жители оставляют подсказки на облаках.', problem: 'Разрушенные пролёты возвращаются только после правильной последовательности ходов.', mechanic: { id: 'restoring-routes', name: 'Восстановление маршрута', description: 'Разрушенные пролёты временно закрываются и восстанавливаются между ходами.' }, conflict: 'Картограф Орин потерял карту, которая соединяет три высоты.', finalBoss: 'Мостовой Страж', restorationReward: { name: 'Карта высот', description: 'Открывает повторный доступ к маршрутам острова.', icon: '🗺️' } } };
export const ISLAND_19: IslandDef = { id: 19, name: 'Гнёзда ветров', bg: ['#163f3f', '#3e9d8d'], accent: '#b9ffe8', root: 1310, tempo: 0.66, campaign: { opening: 'В гнёздах ветров живут редкие проводники Эфира.', problem: 'Каждый неверный ритм меняет путь к гнезду, но встреча с жителем подсказывает безопасный шаг.', mechanic: { id: 'wind-encounters', name: 'Встречи в пути', description: 'Необязательные жители дают подсказки и не блокируют ни один маршрут победы.' }, conflict: 'Хранительница Нива защищает последнее гнездо от ветрового разлома.', finalBoss: 'Хранительница Гнёзд', restorationReward: { name: 'Крыло попутного ветра', description: 'Сохраняет подсказки жителей в альбоме воспоминаний.', icon: '🪽' } } };

const pos = (r: number, c: number): Pos => ({ r, c });
const islands: Record<17 | 18 | 19, IslandDef> = { 17: ISLAND_17, 18: ISLAND_18, 19: ISLAND_19 };

function paths(index: number): [Pos[], Pos[]] {
  const a = [pos(1, 1 + index % 2), pos(2, 2), pos(3, 3), pos(4, 4), pos(5, 5)];
  const b = [pos(1, 6 - index % 2), pos(2, 5), pos(3, 4), pos(4, 3), pos(5, 2)];
  return [a, b];
}

function level(index: number, island: 17 | 18 | 19): LevelDef {
  const id = island === 17 ? 901 + index : island === 18 ? 1001 + index : 1101 + index;
  const final = index === 99;
  const [pathA, pathB] = paths(index);
  const goals: LevelGoal[] = [{ type: 'collect', color: index % 6, count: 12 + Math.floor(index / 20) }];
  if (index % 3 === 0) goals.push({ type: 'score', count: 1300 + index * 9 });
  if (final) goals.push({ type: 'combo', count: 2 });
  const encounter = island === 17 ? { id: `aela-${index}`, resident: 'Аэла', hint: 'Левый маршрут выдерживает ещё один каскад.', afterTurn: 3 + index % 5 } : island === 18 ? { id: `orin-${index}`, resident: 'Орин', hint: 'После разрушения моста следующий ход восстанавливает нижний пролёт.', afterTurn: 4 + index % 5 } : { id: `niva-${index}`, resident: 'Нива', hint: 'Оба маршрута остаются безопасными: выбирай тот, где есть матч.', afterTurn: 5 + index % 4 };
  return {
    id, island, name: island === 17 ? `Облачный лабиринт ${index + 1}` : island === 18 ? `Дрейфующий мост ${index + 1}` : `Гнездо ветров ${index + 1}`,
    width: 8, height: 8, moves: final ? 30 : Math.max(17, 29 - Math.floor(index / 30)), colors: 6, seed: 17000 + id, goals,
    tip: 'В лабиринте есть два безопасных маршрута. Встречу можно пропустить — победа останется доступной.',
    layout: { cloudRoute: { pathLength: 3 + index % 3, destroyEvery: 3 + index % 2, restoreEvery: 2 + index % 3, paths: [pathA, pathB], encounters: [encounter] }, fog: index % 4 === 0 ? [pos(6, 1 + index % 6)] : undefined, holes: index % 7 === 0 ? [pos(0, 1 + index % 6)] : undefined },
  };
}

export function generateIsland17Levels(): LevelDef[] { return Array.from({ length: 100 }, (_, i) => level(i, 17)); }
export function generateIsland18Levels(): LevelDef[] { return Array.from({ length: 100 }, (_, i) => level(i, 18)); }
export function generateIsland19Levels(): LevelDef[] { return Array.from({ length: 100 }, (_, i) => level(i, 19)); }
export function generateIsland17To19Levels(): LevelDef[] { return [...generateIsland17Levels(), ...generateIsland18Levels(), ...generateIsland19Levels()]; }
export function island17To19(id: number): IslandDef { return islands[id as 17 | 18 | 19] ?? ISLAND_17; }
