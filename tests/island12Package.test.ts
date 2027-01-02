import { describe, expect, it } from 'vitest';
import { CHAPTER_LEVELS, CHAPTER_REGIONS } from '../src/core/chapterRegions';
import { ISLAND12_BOSS, ISLAND12_BUILDINGS, ISLAND12_PASSPORT } from '../src/core/island12Package';
import { validateLevel } from '../src/core/levels';

describe('Island 12 package', () => {
  it('includes the complete six-building visual set', () => {
    expect(ISLAND12_BUILDINGS).toHaveLength(6);
    expect(new Set(ISLAND12_BUILDINGS.map((building) => building.id)).size).toBe(6);
    expect(ISLAND12_BUILDINGS.every((building) => building.restoredAsset && building.ruinedAsset)).toBe(true);
    expect(ISLAND12_PASSPORT.buildings).toBe(ISLAND12_BUILDINGS);
  });

  it('connects the resident, boss and offline audio fallback to region 12', () => {
    const region = CHAPTER_REGIONS.find((item) => item.id === 12);
    expect(region?.islandPackage).toBe(ISLAND12_PASSPORT);
    expect(ISLAND12_PASSPORT.resident.name).toBe('Люма');
    expect(ISLAND12_BOSS.phases).toHaveLength(3);
    expect(ISLAND12_PASSPORT.audio.status).toBe('reuse-existing-offline-mix');
  });

  it('keeps all ten storm-bridge levels valid and playable', () => {
    const levels = CHAPTER_LEVELS.filter((level) => level.island === 12);
    expect(levels.map((level) => level.id)).toEqual([311, 312, 313, 314, 315, 316, 317, 318, 319, 320]);
    expect(levels.every((level) => validateLevel(level).length === 0)).toBe(true);
    expect(levels.every((level) => level.layout?.belts?.length === 1 && level.layout.heat?.length === 4)).toBe(true);
    expect(levels.some((level) => (level.layout?.chains?.length ?? 0) > 0)).toBe(true);
  });
});
