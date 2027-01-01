import { describe, expect, it } from 'vitest';
import { musicPatternFor } from '../src/audio/musicPatterns';

describe('Island music patterns', () => {
  it('defines a four-bar Island 2 motif in D Dorian with a clear tonic landing', () => {
    const pattern = musicPatternFor(2, 0);
    expect(pattern.scale).toEqual([0, 2, 3, 5, 7, 9, 10, 12]);
    expect(pattern.melody).toHaveLength(32);
    expect(pattern.melody.slice(0, 8)).toEqual([0, null, 1, 2, 4, null, 3, 1]);
    expect(pattern.melody.at(-1)).toBe(0);
    expect(pattern.bassRoots).toEqual([0, 3, 4, 2]);
    expect(pattern.waterwheelLayer).toBeNull();
  });

  it('adds the quiet waterwheel counterline after restoration slot 2', () => {
    expect(musicPatternFor(2, 1).waterwheelLayer).toBeNull();
    const pattern = musicPatternFor(2, 2);
    expect(pattern.waterwheelLayer).toHaveLength(pattern.melody.length);
    expect(pattern.waterwheelLayer?.filter((note) => note !== null)).toHaveLength(8);
    expect(musicPatternFor(2, 6).waterwheelLayer).toEqual(pattern.waterwheelLayer);
  });

  it('preserves the existing shared procedural theme for other islands', () => {
    const pattern = musicPatternFor(1, 6);
    expect(pattern.scale).toEqual([0, 2, 4, 7, 9, 12, 14, 16]);
    expect(pattern.melody).toEqual([0, 2, 4, 2, 5, 4, 2, 0, 1, 3, 5, 4, 2, 1, 0, 2, 4, 7, 5, 4, 2, 0, 1, 0]);
    expect(pattern.bassRoots).toBeNull();
    expect(pattern.waterwheelLayer).toBeNull();
  });
});
