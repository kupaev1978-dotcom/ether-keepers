export type KeeperId = 'lyra' | 'kael' | 'mira' | 'oren';
export type KeeperReactionKind = 'win' | 'loss' | 'greet';

export interface KeeperAbility {
  id: string;
  name: string;
  description: string;
  icon: string;
}

export interface KeeperDef {
  id: KeeperId;
  name: string;
  title: string;
  role: string;
  personality: string;
  color: string;
  emoji: string;
  ability: KeeperAbility;
  reactions: Record<KeeperReactionKind, string[]>;
  unlockHint: string;
}

export const KEEPERS: KeeperDef[] = [
  {
    id: 'lyra',
    name: 'Лира',
    title: 'Хранительница рассвета',
    role: 'Поддержка и очищение',
    personality: 'Тёплая, внимательная и первой замечает, когда острову нужна помощь.',
    color: '#ffd166',
    emoji: '🌅',
    ability: { id: 'dawn-pulse', name: 'Импульс рассвета', description: 'Мягко очищает одну клетку препятствия и даёт Искре заряд.', icon: '☀️' },
    reactions: {
      win: ['Свет вернулся. Ты сделал это бережно и точно.', 'Каждая очищенная клетка стала маленьким рассветом.'],
      loss: ['Остров ещё ждёт нас. Давай попробуем услышать его ритм.', 'Неудача — не конец пути, а подсказка для следующего хода.'],
      greet: ['Я рядом. Начнём с того, что уже светится.'],
    },
    unlockHint: 'Открывается после первой победы в кампании.',
  },
  {
    id: 'kael',
    name: 'Каэль',
    title: 'Страж прилива',
    role: 'Тактика и цепные реакции',
    personality: 'Спокойный наблюдатель, который видит маршрут даже в самом сложном потоке.',
    color: '#67d9ff',
    emoji: '🌊',
    ability: { id: 'tide-turn', name: 'Поворот прилива', description: 'Меняет местами две соседние фишки без расхода хода один раз за уровень.', icon: '↝' },
    reactions: {
      win: ['Поток изменился в нужный момент. Отличная тактика.', 'Ты не спорил с волной — ты направил её.'],
      loss: ['Поток отступает, чтобы вернуться сильнее. Ищи следующий маршрут.', 'Пауза тоже часть тактики. Посмотри, куда ведут порталы.'],
      greet: ['Не торопись. Вода сама покажет безопасный путь.'],
    },
    unlockHint: 'Открывается после восстановления Лазурных порогов.',
  },
  {
    id: 'mira',
    name: 'Мира',
    title: 'Кузнец искр',
    role: 'Комбо и специальные фишки',
    personality: 'Смелая, азартная и любит превращать один хороший ход в целую цепь событий.',
    color: '#ff8aa0',
    emoji: '🔥',
    ability: { id: 'spark-forge', name: 'Искровая ковка', description: 'Усиливает следующую созданную специальную фишку.', icon: '⚒️' },
    reactions: {
      win: ['Вот это цепь! Так и куют настоящую победу.', 'Искры разлетелись по всему полю — красиво!'],
      loss: ['Не страшно. Следующая комбинация будет горячее.', 'Разбить поле можно и одним точным ударом.'],
      greet: ['Покажи мне ход, от которого поле зазвенит.'],
    },
    unlockHint: 'Открывается после победы над первым боссом.',
  },
  {
    id: 'oren',
    name: 'Орен',
    title: 'Картограф руин',
    role: 'Исследование и артефакты',
    personality: 'Молчаливый, любознательный и хранит карту мест, которых ещё нет на обычной карте.',
    color: '#c4b5fd',
    emoji: '🗺️',
    ability: { id: 'echo-map', name: 'Эхо карты', description: 'Подсвечивает ближайшую цель уровня и один безопасный маршрут.', icon: '✧' },
    reactions: {
      win: ['Ещё один фрагмент карты на месте. Мир становится понятнее.', 'Артефакт найден, а вместе с ним — новая нить истории.'],
      loss: ['Руины не исчезают за один день. Запишем, что узнали, и вернёмся.', 'Карта стала сложнее, но не потерялась.'],
      greet: ['У каждой руины есть имя. Давай найдём его вместе.'],
    },
    unlockHint: 'Открывается после первого собранного артефакта.',
  },
];

export const KEEPER_IDS = KEEPERS.map((keeper) => keeper.id);
export const DEFAULT_KEEPER: KeeperId = 'lyra';

export function keeperById(id: string): KeeperDef | undefined {
  return KEEPERS.find((keeper) => keeper.id === id);
}

export function keeperReaction(keeper: KeeperDef, kind: KeeperReactionKind, index = 0): string {
  const lines = keeper.reactions[kind];
  return lines[Math.abs(index) % lines.length] ?? lines[0] ?? '';
}

export function unlockedKeepersFor(host: { progress: { unlocked: number }; bosses: { defeated: string[] }; collections: { artifacts: string[] }; islands: { restored: Record<string, number> } }): KeeperDef[] {
  const unlocked = new Set<KeeperId>(['lyra']);
  if (host.progress.unlocked >= 30) unlocked.add('kael');
  if (host.bosses.defeated.length > 0) unlocked.add('mira');
  if (host.collections.artifacts.length > 0) unlocked.add('oren');
  return KEEPERS.filter((keeper) => unlocked.has(keeper.id));
}

export function normalizeKeeperId(value: unknown): KeeperId {
  return typeof value === 'string' && KEEPER_IDS.includes(value as KeeperId) ? value as KeeperId : DEFAULT_KEEPER;
}
