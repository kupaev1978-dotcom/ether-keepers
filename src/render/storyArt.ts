import type { StoryArtKind } from '../core/story';
import storyEgg from '../assets/story/story-egg.webp';
import storyTree from '../assets/story/story-tree.webp';
import storyBreath from '../assets/story/story-breath.webp';
import storyFusion from '../assets/story/story-fusion.webp';
import storyFox from '../assets/story/story-fox.webp';
import storyJourney from '../assets/story/story-journey.webp';

/**
 * Растровые иллюстрации сюжетных сцен. Каждая сцена — отдельный WebP 16:9
 * в едином живописном стиле игры; SVG-фигуры остались только в старых
 * механиках и постепенно заменяются по общему плану.
 */
const STORY_ART_ASSETS: Record<StoryArtKind, string> = {
  egg: storyEgg,
  tree: storyTree,
  breath: storyBreath,
  fusion: storyFusion,
  fox: storyFox,
  journey: storyJourney,
};

export function storyArtMarkup(kind: StoryArtKind): string {
  return `<img class="story-art-img" src="${STORY_ART_ASSETS[kind]}" alt="" loading="eager" decoding="async" draggable="false">`;
}
