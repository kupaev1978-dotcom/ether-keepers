import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = process.cwd();
const buildingDir = join(root, 'src/assets/island/buildings');
const backgroundPath = join(root, 'src/assets/island/background.webp');
const characters = ['fox.webp', 'guardian.webp', 'spark.webp'].map((name) => join(root, 'src/assets/characters', name));

describe('Island raster assets', () => {
  it('keeps the core WebP background, buildings and character sprites within the phone budget', () => {
    const buildings = readdirSync(buildingDir).filter((name) => name.endsWith('.webp'));
    expect(buildings).toHaveLength(27);
    for (const name of buildings) {
      expect(name).toMatch(/-(ruined|restored)\.webp$/);
      expect(statSync(join(buildingDir, name)).size).toBeLessThan(650 * 1024);
    }
    // Island 12 art is registered in the runtime and fetched only on its map, journal, or restoration preview.
    const coreBuildings = buildings.filter((name) => !name.startsWith('island12-'));
    const backgroundSize = statSync(backgroundPath).size;
    expect(backgroundSize).toBeLessThan(300 * 1024);
    let total = backgroundSize;
    for (const name of coreBuildings) total += statSync(join(buildingDir, name)).size;
    for (const file of characters) total += statSync(file).size;
    expect(total).toBeLessThan(4 * 1024 * 1024);
  });

  it('keeps the generated Island 12 group complete and separately budgeted', () => {
    const island12Buildings = readdirSync(buildingDir).filter((name) => name.startsWith('island12-') && name.endsWith('.webp'));
    expect(island12Buildings).toHaveLength(5);
    const island12Assets = [
      ...island12Buildings.map((name) => join(buildingDir, name)),
      join(root, 'src/assets/island/island12-mobile-background.webp'),
      join(root, 'src/assets/island/island12-vertical-background.webp'),
      join(root, 'src/assets/island/island12-story-panorama.webp'),
      join(root, 'src/assets/characters/island12-luma.webp'),
    ];
    const total = island12Assets.reduce((sum, path) => sum + statSync(path).size, 0);
    expect(total).toBeLessThan(2.1 * 1024 * 1024);
  });
});
