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
  { id: 'arsenal-hammer', category: 'booster', boosterKind: 'hammer', name: 'Световой резец', icon: '⚒', description: 'Режет одну фишку или повреждает печать без расхода хода.', hint: 'Используй на клетке, которая мешает выполнить цель.' },
  { id: 'arsenal-shuffle', category: 'booster', boosterKind: 'shuffle', name: 'Ветер перемен', icon: '🌀', description: 'Вихрь Искры перемешивает доступные фишки и оставляет печати на месте.', hint: 'Помогает, когда на поле не видно хорошего маршрута.' },
  { id: 'arsenal-moves', category: 'booster', boosterKind: 'moves', name: 'Часы Эфира', icon: '⏳', description: 'Добавляет пять ходов к уровню.', hint: 'Сохраняй для сложных уровней с ограниченным числом ходов.' },
  { id: 'arsenal-starter', category: 'booster', boosterKind: 'starter', name: 'Семя звезды', icon: '✦', description: 'Создаёт готовый бонус Эфира на поле до первого хода.', hint: 'Лучше всего работает рядом с печатями или длинной целью.' },
  { id: 'arsenal-rocket-h', category: 'special', special: 'rocketH', name: 'Стрела рассвета', icon: '➡', description: 'Горизонтальный луч очищает всю строку при активации.', hint: 'Создаётся совпадением четырёх фишек в строку.' },
  { id: 'arsenal-rocket-v', category: 'special', special: 'rocketV', name: 'Стрела рассвета', icon: '⬇', description: 'Вертикальный луч очищает весь столбец при активации.', hint: 'Создаётся совпадением четырёх фишек в столбец.' },
  { id: 'arsenal-bomb', category: 'special', special: 'bomb', name: 'Ядро Эфира', icon: '✸', description: 'Вспыхивает и очищает область вокруг клетки, повреждая соседние печати.', hint: 'Создаётся пересечением длинных совпадений.' },
  { id: 'arsenal-dragon', category: 'special', special: 'dragon', name: 'Вестник Эфира', icon: '✧', description: 'Сам находит самую тяжёлую клетку и бьёт по области 3×3 вокруг неё.', hint: 'Создаётся квадратным совпадением 2×2.' },
  { id: 'arsenal-sphere', category: 'special', special: 'sphere', name: 'Резонансная сфера', icon: '◎', description: 'Резонирует с выбранным цветом и убирает все фишки этого цвета.', hint: 'Создаётся совпадением пяти и более фишек.' },
];
