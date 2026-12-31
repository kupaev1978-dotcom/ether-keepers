import type { KeeperId } from './keepers';

export interface KeeperStoryScene {
  id: string;
  keeper: KeeperId;
  order: number;
  title: string;
  text: string;
  unlockHint: string;
}

const STORY_LINES: Record<KeeperId, { titles: string[]; texts: string[]; hints: string[] }> = {
  lyra: {
    titles: ['Первый свет', 'Голос корней', 'Рассвет для двоих'],
    texts: ['Лира признаётся, что боится снова увидеть Эфир погасшим.', 'Она учится просить помощи у команды, а не нести весь свет одна.', 'Лира доверяет тебе последний луч и называет тебя своим со-хранителем.'],
    hints: ['Открой Лиру.', 'Прочти 1 сюжетный эпизод.', 'Прочти 3 сюжетных эпизода.'],
  },
  kael: {
    titles: ['Карта прилива', 'Пауза между волнами', 'Маршрут домой'],
    texts: ['Каэль показывает карту, на которой отмечены острова, исчезнувшие до начала кампании.', 'Он впервые признаёт, что даже идеальный маршрут иногда требует остановки.', 'Каэль оставляет тебе копию карты и обещает всегда находить путь обратно.'],
    hints: ['Открой Каэля.', 'Достигни 30-го уровня кампании.', 'Восстанови 2 острова.'],
  },
  mira: {
    titles: ['Искра в ладони', 'Цена идеального комбо', 'Кузница друзей'],
    texts: ['Мира смеётся громче обычного, чтобы никто не заметил её страха перед боссом.', 'Она понимает, что сильный ход — это не всегда самый разрушительный ход.', 'Мира кует знак команды и называет каждую победу общей работой.'],
    hints: ['Победи первого босса.', 'Создай 5 специальных фишек.', 'Победи 3 боссов.'],
  },
  oren: {
    titles: ['Пустая страница', 'Имена руин', 'Последняя отметка'],
    texts: ['Орен хранит карту без единой подписи, потому что боится ошибиться в именах.', 'Он возвращает руинам названия и впервые читает карту вслух.', 'Орен вписывает твоё имя рядом с первым хранителем Эфира.'],
    hints: ['Собери первый артефакт.', 'Собери 3 артефакта.', 'Собери 6 артефактов.'],
  },
};

export const KEEPER_STORIES: KeeperStoryScene[] = (Object.keys(STORY_LINES) as KeeperId[]).flatMap((keeper) => {
  const line = STORY_LINES[keeper];
  return line.titles.map((title, index) => ({
    id: `keeper-story-${keeper}-${index + 1}`,
    keeper,
    order: index + 1,
    title,
    text: line.texts[index]!,
    unlockHint: line.hints[index]!,
  }));
});

export const KEEPER_STORY_IDS = KEEPER_STORIES.map((scene) => scene.id);

export function keeperStoriesFor(keeper: KeeperId): KeeperStoryScene[] {
  return KEEPER_STORIES.filter((scene) => scene.keeper === keeper);
}

export function keeperTrustLevel(keeper: KeeperId, readScenes: readonly string[]): number {
  return Math.min(4, 1 + readScenes.filter((id) => id.startsWith(`keeper-story-${keeper}-`)).length);
}
