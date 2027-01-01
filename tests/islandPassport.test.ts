import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

type IslandPassport = {
  id: number;
  name: string;
  levelRange: [number, number];
  status: string;
  assets: Record<string, unknown>;
  buildings: Array<{ id: string; site: string; restoredAsset: string | null; ruinedAsset: string | null }>;
  theme: { mechanic: { id: string; tutorialLevels: number[] } };
  completeness: Record<string, boolean>;
};

const passportPath = join(process.cwd(), 'src/data/islandPassports/island-12.json');

function readPassport(): IslandPassport {
  return JSON.parse(readFileSync(passportPath, 'utf8')) as IslandPassport;
}

describe('Island passport schema', () => {
  it('describes island 12 without pretending unfinished assets are ready', () => {
    const passport = readPassport();
    expect(passport.id).toBe(12);
    expect(passport.name).toBe('Маршруты последовательного света');
    expect(passport.levelRange).toEqual([401, 500]);
    expect(passport.theme.mechanic.id).toBe('light-routes');
    expect(passport.theme.mechanic.tutorialLevels).toHaveLength(5);
    expect(passport.buildings).toHaveLength(6);
    expect(new Set(passport.buildings.map((building) => building.id)).size).toBe(6);
    expect(new Set(passport.buildings.map((building) => building.site)).size).toBe(6);
    expect(passport.buildings.every((building) => building.restoredAsset === null)).toBe(true);
    expect(passport.buildings.every((building) => building.ruinedAsset === null)).toBe(true);
    expect(passport.status).toBe('assets-pending');
    expect(passport.completeness.readyForRelease).toBe(false);
    expect(passport.completeness.hasSixBuildingPairs).toBe(false);
  });
});
