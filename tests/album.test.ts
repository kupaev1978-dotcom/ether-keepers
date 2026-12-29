import { describe, expect, it } from 'vitest';
import {
  DEFAULT_FOX_NAME,
  FOX_NAME_MAX,
  FOX_PHOTO_COUNT,
  MEMORY_KINDS,
  albumMemoryEntries,
  emptyAlbum,
  foxPhotoVariant,
  foxRescued,
  guardianFreed,
  isKnownMemoryId,
  memoryInfo,
  normalizeAlbum,
  recordMemory,
  sanitizeFoxName,
  setFoxName,
  syncAlbum,
  takeFoxPhoto,
} from '../src/core/album';
import { FUSION_DEFS } from '../src/core/fusion';
import { ISLAND_IDS, buildingsOf } from '../src/core/islands';
import { ABILITY_DEFS } from '../src/core/resonance';
import { foxCapeMarkup, foxHabitatSvg, foxPhotoPlaceholderSvg, foxPhotoSvg } from '../src/render/fox';
import { defaultSave } from '../src/save/db';

describe('Inhabitant album: the cloud fox cub', () => {
  it('gives the fox a clean name with a sensible default', () => {
    expect(emptyAlbum()).toEqual({ name: DEFAULT_FOX_NAME, photo: 0, memories: [] });
    expect(sanitizeFoxName('  Облачко   Луны ')).toBe('Облачко Луны');
    expect(sanitizeFoxName('')).toBe(DEFAULT_FOX_NAME);
    expect(sanitizeFoxName(null)).toBe(DEFAULT_FOX_NAME);
    expect(sanitizeFoxName(42)).toBe(DEFAULT_FOX_NAME);
    expect(sanitizeFoxName('x'.repeat(40))).toHaveLength(FOX_NAME_MAX);
    expect(sanitizeFoxName('а\u0000б')).toBe('а б');
    const album = emptyAlbum();
    expect(setFoxName(album, '  Солнечный Лис  ')).toBe(true);
    expect(album.name).toBe('Солнечный Лис');
    expect(setFoxName(album, 'Солнечный Лис')).toBe(false);
  });

  it('settles the fox on the cape only after the rescue', () => {
    const fresh = defaultSave();
    expect(foxRescued(fresh)).toBe(false);
    fresh.progress.stars['10'] = 1;
    expect(foxRescued(fresh)).toBe(true);
    const viaStory = defaultSave();
    viaStory.story.seen = ['story-fox'];
    expect(foxRescued(viaStory)).toBe(true);
  });

  it('opens the guardian memory after the Root Guardian is freed', () => {
    expect(memoryInfo('meet-guardian')?.kind).toBe('meeting');
    const save = defaultSave();
    expect(guardianFreed(save)).toBe(false);
    save.bosses.defeated = ['boss-roots'];
    expect(guardianFreed(save)).toBe(true);
    const album = emptyAlbum();
    expect(syncAlbum(album, save, '2026-12-29')).toBe(true);
    expect(album.memories.map((m) => m.id)).toContain('meet-guardian');
    expect(recordMemory(album, 'meet-guardian', '2026-12-30')).toBe(false);
    expect(syncAlbum(album, save, '2026-12-30')).toBe(false);
    expect(albumMemoryEntries(album, 'meeting').some((e) => e.id === 'meet-guardian')).toBe(true);
  });

  it('takes photos whose poses cycle deterministically', () => {
    const album = emptyAlbum();
    expect(foxPhotoVariant(album)).toBe(-1);
    for (let i = 0; i < 4; i++) {
      const shot = takeFoxPhoto(album);
      expect(shot.photo).toBe(i + 1);
      expect(shot.variant).toBe(i % FOX_PHOTO_COUNT);
    }
    expect(album.photo).toBe(4);
    expect(foxPhotoVariant(album)).toBe(0);
  });

  it('records meetings, spells and restoration once in the memory book', () => {
    expect(memoryInfo('meet-fox')?.kind).toBe('meeting');
    for (const def of ABILITY_DEFS) {
      const info = memoryInfo(`spell-${def.id}`);
      expect(info?.kind).toBe('spell');
      expect(info?.title).toContain(def.name);
      expect(info?.text).toBe(def.desc);
    }
    for (const def of FUSION_DEFS) {
      const info = memoryInfo(`spell-fusion-${def.id}`);
      expect(info?.kind).toBe('spell');
      expect(info?.title).toContain(def.name);
    }
    for (const islandId of ISLAND_IDS) {
      const first = buildingsOf(islandId)[0]!;
      const info = memoryInfo(`restore-${first.id}`);
      expect(info?.kind).toBe('restore');
      expect(info?.title).toContain(first.name);
    }
    expect(isKnownMemoryId('spell-nope')).toBe(false);
    expect(memoryInfo('nope')).toBeUndefined();

    const album = emptyAlbum();
    expect(recordMemory(album, 'meet-fox', '2026-12-29')).toBe(true);
    expect(recordMemory(album, 'meet-fox', '2026-12-30')).toBe(false);
    expect(recordMemory(album, 'nope', '2026-12-29')).toBe(false);
    expect(album.memories).toEqual([{ id: 'meet-fox', day: '2026-12-29' }]);
    expect(recordMemory(album, 'spell-fire-breath', 'bad-day')).toBe(true);
    expect(album.memories[1]?.day).toBe('');

    const all = albumMemoryEntries(album);
    expect(all.map((e) => e.id)).toEqual(['spell-fire-breath', 'meet-fox']);
    expect(all[0]?.kind).toBe('spell');
    expect(albumMemoryEntries(album, 'meeting').map((e) => e.id)).toEqual(['meet-fox']);
    expect(albumMemoryEntries(album, 'restore')).toEqual([]);
    expect(MEMORY_KINDS).toEqual(['meeting', 'spell', 'restore']);
  });

  it('backfills the rescue meeting and restored buildings without duplicates', () => {
    const album = emptyAlbum();
    const host = defaultSave();
    host.progress.stars = { '1': 3, '2': 3, '3': 3, '10': 2 };
    host.islands.restored = { '1': 2 };
    expect(syncAlbum(album, host, '2026-12-29')).toBe(true);
    const ids = album.memories.map((m) => m.id).sort();
    expect(ids).toEqual(
      ['meet-fox', `restore-${buildingsOf(1)[0]!.id}`, `restore-${buildingsOf(1)[1]!.id}`].sort(),
    );
    expect(syncAlbum(album, host, '2026-12-30')).toBe(false);
    expect(album.memories).toHaveLength(3);
    const byKind = albumMemoryEntries(album).reduce<Record<string, number>>((acc, entry) => {
      acc[entry.kind] = (acc[entry.kind] ?? 0) + 1;
      return acc;
    }, {});
    expect(byKind.meeting).toBe(1);
    expect(byKind.restore).toBe(2);
    expect(byKind.spell).toBeUndefined();
  });

  it('sanitises album data from imports and old saves', () => {
    const junk = normalizeAlbum({
      name: '  ',
      photo: -3,
      memories: [
        { id: 'meet-fox', day: '2026-12-29' },
        { id: 'meet-fox', day: '2026-12-30' },
        { id: 'spell-fire-breath', day: 'bad' },
        { id: 'unknown', day: '2026-12-29' },
        'junk',
      ],
    });
    expect(junk.name).toBe(DEFAULT_FOX_NAME);
    expect(junk.photo).toBe(0);
    expect(junk.memories).toEqual([
      { id: 'meet-fox', day: '2026-12-29' },
      { id: 'spell-fire-breath', day: '' },
    ]);
    const kept = normalizeAlbum({ name: 'Облачко', photo: 2.9, memories: [] });
    expect(kept).toEqual({ name: 'Облачко', photo: 2, memories: [] });
    expect(normalizeAlbum(null)).toEqual(emptyAlbum());
  });

  it('draws local procedural art for the cape, habitat and photos', () => {
    const habitat = foxHabitatSvg();
    expect(habitat).toContain('<svg');
    expect(habitat).not.toMatch(/https?:\/\//);
    expect(foxPhotoPlaceholderSvg()).toContain('<svg');
    const photos = [0, 1, 2].map((v) => foxPhotoSvg(v));
    for (const svg of photos) {
      expect(svg).toContain('<svg');
      expect(svg).toContain('fox-cub');
      expect(svg).not.toMatch(/https?:\/\//);
    }
    expect(new Set(photos).size).toBe(3);
    expect(foxCapeMarkup('ck1')).toContain('cape-fox');
  });
});
