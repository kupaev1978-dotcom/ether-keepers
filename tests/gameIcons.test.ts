import { describe, expect, it } from 'vitest';
import { gameIcon, iconForEmoji, leagueIcon } from '../src/ui/gameIcons';

describe('Unified SVG game icons (17.5)', () => {
  it('renders an inline svg for known keys', () => {
    const svg = gameIcon('coin', 18);
    expect(svg).toContain('<svg');
    expect(svg).toContain('width="18"');
    expect(svg).toContain('viewBox="0 0 24 24"');
  });

  it('falls back to a neutral star for unknown keys', () => {
    expect(gameIcon('no-such-icon')).toContain('<svg');
  });

  it('maps building, boss and league emoji to drawn icons', () => {
    expect(iconForEmoji('🌉')).toContain('<svg');
    expect(iconForEmoji('🌳')).toContain('<svg');
    expect(iconForEmoji('🏆')).toContain('<svg');
    expect(iconForEmoji('🔒')).toContain('<svg');
  });

  it('keeps unknown emoji as escaped text instead of breaking markup', () => {
    expect(iconForEmoji('<b>x</b>')).toBe('&lt;b&gt;x&lt;/b&gt;');
  });

  it('leagueIcon clamps the tier to 1..6', () => {
    expect(leagueIcon(0)).toContain('<svg');
    expect(leagueIcon(99)).toContain('<svg');
    expect(leagueIcon(3)).toContain('<svg');
  });
});
