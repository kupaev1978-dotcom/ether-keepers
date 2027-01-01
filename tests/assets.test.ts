import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = process.cwd();
const buildingDir = join(root, 'src/assets/island/buildings');
const backgroundPath = join(root, 'src/assets/island/background.webp');
const characters = ['fox.webp', 'guardian.webp', 'spark.webp'].map((name) => join(root, 'src/assets/characters', name));

describe('Island raster assets', () => {
  it('keeps optimized WebP background, buildings and character sprites within the phone budget', () => {
    const buildings = readdirSync(buildingDir).filter((name) => name.endsWith('.webp'));
    expect(buildings).toHaveLength(27);
    for (const name of buildings) {
      expect(name).toMatch(/-(ruined|restored)\.webp$/);
      expect(statSync(join(buildingDir, name)).size).toBeLessThan(650 * 1024);
    }
    // Island 12 is intentionally pending; its local preview assets are not loaded by the runtime yet.
    const productionBuildings = buildings.filter((name) => !name.startsWith('island12-'));
    const backgroundSize = statSync(backgroundPath).size;
    expect(backgroundSize).toBeLessThan(300 * 1024);
    let total = backgroundSize;
    for (const name of productionBuildings) total += statSync(join(buildingDir, name)).size;
    for (const file of characters) total += statSync(file).size;
    expect(total).toBeLessThan(4 * 1024 * 1024);
  });
});
