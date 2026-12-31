import { describe, expect, it } from 'vitest';
import { COSMETICS, buyCosmetic, emptyCosmetics, equipCosmetic, normalizeCosmetics } from '../src/core/cosmetics';
import { boostEventWithTicket, EVENT_TICKET_POINTS } from '../src/core/events';
import { defaultSave, migrateSave } from '../src/save/db';

describe('Cosmetic economy and event tickets', () => {
  it('has four cosmetic categories and free starter items', () => {
    expect(new Set(COSMETICS.map((item) => item.kind))).toEqual(
      new Set(['guardian-outfit', 'tile-set', 'profile-frame', 'decoration']),
    );
    expect(COSMETICS.filter((item) => item.starter)).toHaveLength(3);
    expect(emptyCosmetics().owned).toContain('outfit-keeper');
  });

  it('spends only crystals on cosmetics and equips owned items', () => {
    const state = emptyCosmetics();
    const crystals = { value: 100 };
    expect(buyCosmetic(state, crystals, 'outfit-aurora')?.id).toBe('outfit-aurora');
    expect(crystals.value).toBe(70);
    expect(equipCosmetic(state, 'outfit-aurora')).toBe(true);
    expect(state.equipped['guardian-outfit']).toBe('outfit-aurora');
    expect(buyCosmetic(state, crystals, 'outfit-aurora')).toBeNull();
  });

  it('normalises cosmetic state and preserves offline resources through migration', () => {
    expect(normalizeCosmetics({ owned: ['outfit-aurora', 'outfit-aurora', 'fake'], equipped: { 'guardian-outfit': 'outfit-aurora' } })).toEqual({
      owned: ['outfit-aurora', 'outfit-keeper', 'tiles-emerald', 'frame-first-light'],
      equipped: { 'guardian-outfit': 'outfit-aurora', 'tile-set': 'tiles-emerald', 'profile-frame': 'frame-first-light' },
    });
    const migrated = migrateSave({ version: 12, resources: { crystals: 17, tickets: 2 } });
    expect(migrated.resources).toEqual({ crystals: 17, tickets: 2 });
    expect(migrated.cosmetics.owned).toContain('outfit-keeper');
  });

  it('uses tickets only as an optional event boost, never for level entry', () => {
    const save = defaultSave();
    save.resources.tickets = 1;
    save.events.season = 'winter';
    expect(boostEventWithTicket(save, '2026-12-31')).toBe(true);
    expect(save.resources.tickets).toBe(0);
    expect(save.events.points).toBe(EVENT_TICKET_POINTS);
    expect(boostEventWithTicket(save, '2026-12-31')).toBe(false);
  });
});
