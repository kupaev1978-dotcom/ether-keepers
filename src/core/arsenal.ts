import type { BoosterKind } from './economy';
import type { Special } from './types';

export interface ArsenalEntry {
  id: string;
  category: 'booster' | 'special';
  name: string;
  icon: string;
  description: string;
  hint: string;
  boosterKind?: BoosterKind;
  special?: Special;
}

export const ARSENAL_ENTRIES: ArsenalEntry[] = [
  { id: 'arsenal-hammer', category: 'booster', boosterKind: 'hammer', name: 'Молот', icon: '🔨', description: 'Разбивает одну фишку или повреждает препятствие без расхода хода.', hint: 'Используй на клетке, которая мешает выполнить цель.' },
  { id: 'arsenal-shuffle', category: 'booster', boosterKind: 'shuffle', name: 'Вихрь перемешивания', icon: '🔀', description: 'Перемешивает доступные фишки и оставляет препятствия на месте.', hint: 'Помогает, когда на поле не видно хорошего маршрута.' },
  { id: 'arsenal-moves', category: 'booster', boosterKind: 'moves', name: 'Бонус ходов', icon: '➕', description: 'Добавляет пять ходов и не требуется для базового прохождения.', hint: 'Сохраняй для сложных уровней с ограниченным числом ходов.' },
  { id: 'arsenal-starter', category: 'booster', boosterKind: 'starter', name: 'Стартовый бонус', icon: '✨', description: 'Создаёт специальную фишку до первого хода.', hint: 'Лучше всего работает рядом с препятствиями или длинной целью.' },
  { id: 'arsenal-rocket-h', category: 'special', special: 'rocketH', name: 'Горизонтальная ракета', icon: '↔️', description: 'Очищает всю строку при активации.', hint: 'Создаётся совпадением четырёх фишек в строку.' },
  { id: 'arsenal-rocket-v', category: 'special', special: 'rocketV', name: 'Вертикальная ракета', icon: '↕️', description: 'Очищает весь столбец при активации.', hint: 'Создаётся совпадением четырёх фишек в столбец.' },
  { id: 'arsenal-bomb', category: 'special', special: 'bomb', name: 'Эфирная бомба', icon: '💥', description: 'Очищает область вокруг клетки и повреждает соседние препятствия.', hint: 'Создаётся пересечением длинных совпадений.' },
  { id: 'arsenal-dragon', category: 'special', special: 'dragon', name: 'Дракончик', icon: '🐉', description: 'Очищает диагонали и помогает разорвать плотные группы.', hint: 'Создаётся квадратным совпадением.' },
  { id: 'arsenal-sphere', category: 'special', special: 'sphere', name: 'Сфера Эфира', icon: '🌌', description: 'Связывается с цветом и убирает фишки этого цвета.', hint: 'Создаётся совпадением пяти и более фишек.' },
];
