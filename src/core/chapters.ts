export const CHAPTER_TWO_ID = 'chapter-two-echoes';

export interface ChapterScene {
  id: string;
  order: number;
  title: string;
  location: string;
  speaker: string;
  text: string;
  unlockHint: string;
}

export const CHAPTER_TWO_SCENES: ChapterScene[] = [
  {
    id: 'chapter-two-echoes-1',
    order: 1,
    title: 'После последнего света',
    location: 'Эфирное Сердце',
    speaker: 'Эхо',
    text: 'Когда Сердце вернулось к островам, в его глубине прозвучал второй ритм. Он не был ни угрозой, ни песней — скорее зовом из места, которого нет на карте.',
    unlockHint: 'Заверши первый цикл путешествия и победи Сердце Эфира.',
  },
  {
    id: 'chapter-two-echoes-2',
    order: 2,
    title: 'Карта, которой не было',
    location: 'Архив древних руин',
    speaker: 'Тарн',
    text: 'На каменной карте проступили пять новых маршрутов. Каждый начинался от восстановленного острова и исчезал за краем звёздного неба.',
    unlockHint: 'Прочти первую сцену второй главы.',
  },
  {
    id: 'chapter-two-echoes-3',
    order: 3,
    title: 'Совет хранителей',
    location: 'Дом над облаками',
    speaker: 'Лира, Каэль, Мира и Орен',
    text: 'Хранители впервые спорили не о том, как вернуть прошлое, а о том, каким сделать будущее. Лисёнок сел рядом с Сердцем и первым услышал ответ.',
    unlockHint: 'Прочти вторую сцену второй главы.',
  },
  {
    id: 'chapter-two-echoes-4',
    order: 4,
    title: 'Тропа за горизонтом',
    location: 'Граница карты',
    speaker: 'Лисёнок',
    text: 'За последним островом вспыхнула тонкая дорожка света. Она не требовала платы и не обещала лёгкого пути — только приглашала идти вместе.',
    unlockHint: 'Прочти третью сцену второй главы.',
  },
  {
    id: 'chapter-two-echoes-5',
    order: 5,
    title: 'Новая глава',
    location: 'Неизвестный маршрут',
    speaker: 'Хранители Эфира',
    text: 'Путешествие не закончилось. Десять островов снова светились, а впереди открывалось пространство, где Эфир ещё не успел получить имя.',
    unlockHint: 'Прочти четвёртую сцену второй главы.',
  },
];

export const CHAPTER_TWO_SCENE_IDS = CHAPTER_TWO_SCENES.map((scene) => scene.id);

export function chapterTwoUnlocked(save: { progress: { stars: Record<string, number> }; bosses: { defeated: string[] } }): boolean {
  return Number(save.progress.stars['300'] ?? 0) > 0 || save.bosses.defeated.includes('boss-heart');
}

export function chapterSceneUnlocked(order: number, readScenes: string[]): boolean {
  return order === 1 || readScenes.includes(`chapter-two-echoes-${order - 1}`);
}
