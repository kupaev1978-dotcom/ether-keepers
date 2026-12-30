import { describe, expect, it } from 'vitest';
import { LEVELS } from '../src/core/levels';
import { buildRulePages } from '../src/core/rulesBook';

describe('Keeper rules book', () => {
  it('starts with basic and bonus rules with inline illustrations', () => {
    const pages = buildRulePages(1, LEVELS, false);
    const ids = pages.map((page) => page.id);
    expect(ids).toEqual(expect.arrayContaining(['basics', 'rocket', 'bomb', 'dragon', 'sphere']));
    expect(ids).not.toContain('resonance');
    expect(ids).not.toContain('boss');
    expect(ids).not.toContain('reflection');
    for (const page of pages) {
      expect(page.title.length).toBeGreaterThan(2);
      expect(page.text.length).toBeGreaterThan(20);
      expect(page.art).toContain('<svg');
      expect(page.art).toContain('rule-art-svg');
    }
  });

  it('adds only mechanics the player has already met', () => {
    const early = buildRulePages(4, LEVELS, false).map((page) => page.id);
    expect(early).not.toContain('obstacle-fog');
    expect(early).not.toContain('fusion-steam-burst');
    expect(early).toContain('ability-fire-breath');

    const chapterEnd = buildRulePages(30, LEVELS, true).map((page) => page.id);
    expect(chapterEnd).toContain('obstacle-fog');
    expect(chapterEnd).toContain('obstacle-root');
    expect(chapterEnd).toContain('reflection');
    expect(chapterEnd).toContain('resonance');
    expect(chapterEnd).toContain('fusion-steam-burst');
    expect(chapterEnd).toContain('boss');
  });
});
