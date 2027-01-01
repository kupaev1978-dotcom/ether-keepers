import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { isIslandPassportReady, validateIslandPassport } from '../src/core/islandPassport';
import { buildingsOf } from '../src/core/islands';

type IslandPassport = {
  id: number;
  name: string;
  levelRange: [number, number];
  status: string;
  assets: Record<string, unknown>;
  resident: { portraitStatus: string };
  buildings: Array<{ id: string; name: string; assetKey: string; site: string; restoredAsset: string | null; ruinedAsset: string | null }>;
  theme: { mechanic: { id: string; tutorialLevels: number[] } };
  boss: { id: string | null; status: string; portrait?: string | null };
  audio: { musicTheme: string | null; ambientSound: string | null; status: string };
  completeness: Record<string, boolean>;
};

const passportPath = join(process.cwd(), 'src/data/islandPassports/island-12.json');
const island2PassportPath = join(process.cwd(), 'src/data/islandPassports/island-2.json');

function readPassport(): IslandPassport {
  return JSON.parse(readFileSync(passportPath, 'utf8')) as IslandPassport;
}

function asValidatorPassport(value: unknown): Parameters<typeof validateIslandPassport>[0] {
  return value as Parameters<typeof validateIslandPassport>[0];
}

function completePassport(): Parameters<typeof validateIslandPassport>[0] {
  const passport = readPassport();
  return asValidatorPassport({
    ...passport,
    assets: {
      verticalBackground: 'island12-vertical.webp',
      storyPanorama: 'island12-panorama.webp',
      residentPortrait: 'luma.webp',
      mobileBackground: 'island12-mobile.webp',
    },
    resident: { portraitStatus: 'ready' },
    buildings: passport.buildings.map((building) => ({
      ...building,
      name: building.id,
      restoredAsset: `${building.id}-restored.webp`,
      ruinedAsset: `${building.id}-ruined.webp`,
    })),
    boss: { id: 'island12-boss', status: 'ready', portrait: 'boss-lumis-12.webp' },
    audio: { musicTheme: 'island12-theme.ogg', ambientSound: 'island12-wind.ogg', status: 'ready' },
    completeness: {
      hasVerticalBackground: true,
      hasStoryPanorama: true,
      hasResidentPortrait: true,
      hasSixBuildingPairs: true,
      hasMechanic: true,
      hasBoss: true,
      hasBossPortrait: true,
      hasAudio: true,
      readyForRelease: true,
    },
  });
}

describe('Island passport schema', () => {
  it('records the closed island 12 package: assets, boss, audio and release-ready status', () => {
    const passport = readPassport();
    expect(passport.id).toBe(12);
    expect(passport.name).toBe('Маршруты последовательного света');
    expect(passport.levelRange).toEqual([401, 500]);
    expect(passport.theme.mechanic.id).toBe('light-routes');
    expect(passport.theme.mechanic.tutorialLevels).toHaveLength(5);
    expect(passport.buildings).toHaveLength(6);
    expect(new Set(passport.buildings.map((building) => building.id)).size).toBe(6);
    expect(new Set(passport.buildings.map((building) => building.site)).size).toBe(6);
    expect(passport.assets.verticalBackground).toBe('src/assets/island/island12-vertical-background.webp');
    expect(passport.assets.storyPanorama).toBe('src/assets/island/island12-story-panorama.webp');
    expect(passport.assets.mobileBackground).toBe('src/assets/island/island12-mobile-background.webp');
    expect(passport.assets.residentPortrait).toBe('src/assets/characters/island12-luma.webp');
    expect(passport.resident.portraitStatus).toBe('ready');
    expect(passport.buildings.every((building) => building.restoredAsset !== null)).toBe(true);
    expect(passport.buildings[5]?.restoredAsset).toBe('src/assets/island/buildings/island12-sequential-light-beacon-restored.webp');
    expect(passport.buildings.every((building) => building.ruinedAsset !== null)).toBe(true);
    expect(passport.status).toBe('ready');
    expect(passport.boss.id).toBe('boss-lumis-12');
    expect(passport.boss.status).toBe('ready');
    expect(passport.boss.portrait).toBe('src/assets/bosses/boss-lumis-12.webp');
    expect(passport.audio.status).toBe('ready');
    expect(passport.audio.musicTheme).toBeTruthy();
    expect(passport.audio.ambientSound).toBeTruthy();
    expect(passport.completeness.hasBoss).toBe(true);
    expect(passport.completeness.hasBossPortrait).toBe(true);
    expect(passport.completeness.hasAudio).toBe(true);
    expect(passport.completeness.readyForRelease).toBe(true);
    expect(passport.completeness.hasSixBuildingPairs).toBe(true);
    expect(passport.completeness.hasVerticalBackground).toBe(true);
    expect(passport.completeness.hasStoryPanorama).toBe(true);
    expect(passport.completeness.hasResidentPortrait).toBe(true);
    const typedPassport = asValidatorPassport(passport);
    expect(isIslandPassportReady(typedPassport)).toBe(true);
    expect(validateIslandPassport(typedPassport)).not.toContain('incomplete building pair: island12-building1');
    expect(validateIslandPassport(typedPassport)).not.toContain('missing boss');
  });

  it('accepts a complete passport with six unique building pairs and sites', () => {
    const passport = completePassport();
    expect(validateIslandPassport(passport)).toEqual([]);
    expect(isIslandPassportReady(passport)).toBe(true);
  });

  it('keeps the Island 2 passport aligned with game IDs and its actual pending art', () => {
    const passport = JSON.parse(readFileSync(island2PassportPath, 'utf8')) as IslandPassport;
    expect(passport.buildings.map((building) => building.id)).toEqual(buildingsOf(2).map((building) => building.id));
    expect(passport.buildings.map((building) => building.name)).toEqual(buildingsOf(2).map((building) => building.name));
    expect(passport.buildings.map((building) => building.assetKey)).toEqual([
      'island2-pier',
      'island2-waterwheel',
      'island2-tide-lock',
      'island2-watchtower',
      'island2-suspension-bridge',
      'island2-azure-heart',
    ]);
    expect(passport.buildings[1]?.restoredAsset).toBe('src/assets/island/buildings/island02-waterwheel-restored.webp');
    expect(passport.buildings[1]?.ruinedAsset).toBeNull();
    expect(passport.status).toBe('assets-pending');
    expect(passport.completeness.hasSixBuildingPairs).toBe(false);
    expect(passport.boss.id).toBe('boss-tides');
    expect(passport.boss.portrait).toBeNull();
    expect(passport.completeness.hasBossPortrait).toBe(false);
    expect(isIslandPassportReady(asValidatorPassport(passport))).toBe(false);
  });

  it('rejects duplicate building ids and restoration sites', () => {
    const passport = completePassport();
    passport.buildings[1].id = passport.buildings[0].id;
    passport.buildings[2].site = passport.buildings[0].site;
    expect(validateIslandPassport(passport)).toContain('duplicate building id');
    expect(validateIslandPassport(passport)).toContain('duplicate restoration site');
    expect(isIslandPassportReady(passport)).toBe(false);
  });

  it('rejects readyForRelease when a required feature is missing', () => {
    const passport = completePassport();
    passport.completeness.hasAudio = false;
    expect(validateIslandPassport(passport)).toContain('incomplete island feature set');
    expect(isIslandPassportReady(passport)).toBe(false);
  });

  it('rejects a release-ready island without a boss portrait', () => {
    const passport = completePassport();
    passport.boss.portrait = null;
    passport.completeness.hasBossPortrait = false;
    expect(validateIslandPassport(passport)).toContain('missing boss portrait');
    expect(validateIslandPassport(passport)).toContain('incomplete island feature set');
    expect(isIslandPassportReady(passport)).toBe(false);
  });
});
