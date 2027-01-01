import { describe, expect, it } from 'vitest';
import { STORY_ART_KINDS } from '../src/core/story';
import { storyArtMarkup } from '../src/render/storyArt';

describe('Story raster art', () => {
  it('uses a dedicated raster illustration for every story scene', () => {
    for (const kind of STORY_ART_KINDS) {
      const markup = storyArtMarkup(kind);
      expect(markup).toContain('<img');
      expect(markup).toContain('story-art-img');
      expect(markup).toContain(`story-${kind}.webp`);
    }
  });
});
