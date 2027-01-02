import { describe, expect, it } from 'vitest';
import { LEVELS } from '../src/core/levels';
import { buildRulePages } from '../src/core/rulesBook';

const rasterRulePageIds = new Set([
  'basics', 'rocket', 'bomb', 'dragon', 'sphere',
  'obstacle-fog', 'obstacle-dark', 'obstacle-chain',
]);

describe('Keeper rules book', () => {
  it('starts with basic and bonus rules with local illustrations', () => {
    const pages = buildRulePages(1, LEVELS, false);
    const ids = pages.map((page) => page.id);
    expect(ids).toEqual(expect.arrayContaining(['basics', 'rocket', 'bomb', 'dragon', 'sphere']));
    const dragon = pages.find((page) => page.id === 'dragon');
    expect(dragon?.locked).toBe(true);
    expect(dragon?.text).toContain('Откроется после уровня 8');
    expect(ids).not.toContain('resonance');
    expect(ids).not.toContain('boss');
    expect(ids).not.toContain('reflection');
    for (const page of pages) {
      expect(page.title.length).toBeGreaterThan(2);
      expect(page.text.length).toBeGreaterThan(20);
      if (rasterRulePageIds.has(page.id)) {
        expect(page.art).toContain('class="rule-art-img"');
        expect(page.art).toContain('.webp');
      } else {
        expect(page.art).toContain('<svg');
        expect(page.art).toContain('rule-art-svg');
      }
    }
  });

  it('adds only mechanics the player has already met', () => {
    const earlyPages = buildRulePages(4, LEVELS, false);
    const early = earlyPages.map((page) => page.id);
    expect(early).not.toContain('obstacle-fog');
    const metFog = buildRulePages(10, LEVELS, false);
    expect(metFog.find((page) => page.id === 'obstacle-fog')?.locked).toBe(true);
    expect(metFog.find((page) => page.id === 'obstacle-fog')?.text).toContain('Откроется после уровня 31');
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
