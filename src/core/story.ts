import storyRaw from '../data/story.json';

/**
 * Сюжетные открытия кампании: короткие сцены с пропуском. Каждая сцена
 * показывается один раз (её id запоминается в сохранении), а повтор уровня
 * не сбрасывает профиль и не повторяет сцену.
 */

export type StoryPlacement = 'before' | 'after';
export type StoryArtKind = 'egg' | 'tree' | 'breath' | 'fusion' | 'fox' | 'journey';

export interface StorySlide {
  text: string;
  /** Сколько миллисекунд кадр держится на экране до автоперехода. */
  ms: number;
}

export interface StorySceneDef {
  id: string;
  level: number;
  at: StoryPlacement;
  title: string;
  art: StoryArtKind;
  slides: StorySlide[];
}

interface StoryFile {
  version: number;
  scenes: StorySceneDef[];
}

const raw = storyRaw as unknown as StoryFile;

export const STORY_SCENES: StorySceneDef[] = raw.scenes;
export const STORY_IDS: string[] = STORY_SCENES.map((s) => s.id);
export const STORY_ART_KINDS: StoryArtKind[] = ['egg', 'tree', 'breath', 'fusion', 'fox', 'journey'];
export const STORY_MIN_MS = 5000;
export const STORY_MAX_MS = 15000;

export function storyDuration(scene: StorySceneDef): number {
  return scene.slides.reduce((sum, slide) => sum + slide.ms, 0);
}

export function storySceneForLevel(levelId: number, at: StoryPlacement): StorySceneDef | undefined {
  return STORY_SCENES.find((s) => s.level === levelId && s.at === at);
}

export function sceneSeen(seen: readonly string[], id: string): boolean {
  return seen.includes(id);
}

/** Первая непросмотренная сцена уровня в нужный момент (до или после боя). */
export function firstUnseenScene(
  seen: readonly string[],
  levelId: number,
  at: StoryPlacement,
): StorySceneDef | null {
  const scene = storySceneForLevel(levelId, at);
  return scene && !sceneSeen(seen, scene.id) ? scene : null;
}

/** Отмечает сцену просмотренной; повторно возвращает false и не дублирует запись. */
export function markSceneSeen(store: { seen: string[] }, id: string): boolean {
  if (!STORY_IDS.includes(id)) return false;
  if (store.seen.includes(id)) return false;
  store.seen.push(id);
  return true;
}
