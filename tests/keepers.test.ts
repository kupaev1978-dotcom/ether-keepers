import { describe, expect, it } from 'vitest';
import { KEEPERS, keeperReaction, unlockedKeepersFor } from '../src/core/keepers';
import { FOX_PHOTO_COUNT } from '../src/core/album';
import { keeperPortraitSvg } from '../src/render/keeperPortrait';

const host = (overrides: Partial<Parameters<typeof unlockedKeepersFor>[0]> = {}) => ({
  progress: { unlocked: 1 },
  bosses: { defeated: [] as string[] },
  collections: { artifacts: [] as string[] },
  islands: { restored: {} },
  ...overrides,
});

describe('Keepers catalog', () => {
  it('contains four distinct keepers with roles, abilities and reactions', () => {
    expect(KEEPERS).toHaveLength(4);
    expect(new Set(KEEPERS.map((keeper) => keeper.id)).size).toBe(4);
    for (const keeper of KEEPERS) {
      expect(keeper.role).toBeTruthy();
      expect(keeper.personality).toBeTruthy();
      expect(keeper.ability.id).toBeTruthy();
      expect(keeperReaction(keeper, 'win')).toBeTruthy();
      expect(keeperReaction(keeper, 'loss')).toBeTruthy();
      expect(keeperReaction(keeper, 'greet')).toBeTruthy();
    }
  });

  it('opens keepers from campaign achievements without paywalls', () => {
    expect(unlockedKeepersFor(host()).map((keeper) => keeper.id)).toEqual(['lyra']);
    expect(unlockedKeepersFor(host({ progress: { unlocked: 30 } })).map((keeper) => keeper.id)).toContain('kael');
    expect(unlockedKeepersFor(host({ bosses: { defeated: ['boss-roots'] } })).map((keeper) => keeper.id)).toContain('mira');
    expect(unlockedKeepersFor(host({ collections: { artifacts: ['artifact-beacon'] } })).map((keeper) => keeper.id)).toContain('oren');
  });

  it('renders every keeper through the shared portrait system with reaction moods', () => {
    for (const keeper of KEEPERS) {
      const idle = keeperPortraitSvg(keeper.id, 'idle');
      const happy = keeperPortraitSvg(keeper.id, 'happy');
      expect(idle).toContain('keeper-portrait-svg');
      expect(idle).toContain(keeper.color);
      expect(happy).toContain('keeper-portrait-svg');
      expect(happy).not.toEqual(idle);
    }
  });

  it('keeps five deterministic fox photo scenarios', () => {
    expect(FOX_PHOTO_COUNT).toBe(5);
  });
});
