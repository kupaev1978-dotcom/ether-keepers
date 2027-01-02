import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = process.cwd();
const buildingDir = join(root, 'src/assets/island/buildings');
const backgroundPath = join(root, 'src/assets/island/background.webp');
const characters = ['fox.webp', 'guardian.webp', 'spark.webp'].map((name) => join(root, 'src/assets/characters', name));
const storyDir = join(root, 'src/assets/story');
const rulesDir = join(root, 'src/assets/rules');
const bossLumisPortrait = join(root, 'src/assets/bosses/boss-lumis-12.webp');
const bossLumisAvatar = join(root, 'src/assets/bosses/boss-lumis-12-avatar.webp');

/** Размеры WebP без внешних зависимостей: VP8X, VP8L и обычный lossy VP8. */
function webpSize(path: string): { width: number; height: number } {
  const buffer = readFileSync(path);
  const chunk = buffer.toString('ascii', 12, 16);
  if (chunk === 'VP8X') {
    return { width: 1 + buffer.readUIntLE(24, 3), height: 1 + buffer.readUIntLE(27, 3) };
  }
  if (chunk === 'VP8L') {
    const bits = buffer.readUInt32LE(21);
    return { width: 1 + (bits & 0x3fff), height: 1 + ((bits >> 14) & 0x3fff) };
  }
  if (chunk === 'VP8 ') {
    return { width: buffer.readUInt16LE(26) & 0x3fff, height: buffer.readUInt16LE(28) & 0x3fff };
  }
  throw new Error(`unsupported WebP chunk ${chunk}`);
}

describe('Island raster assets', () => {
  it('keeps the core WebP background, buildings and character sprites within the phone budget', () => {
    const buildings = readdirSync(buildingDir).filter((name) => name.endsWith('.webp'));
    expect(buildings).toHaveLength(34);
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
    expect(island12Buildings).toHaveLength(12);
    const island12Assets = [
      ...island12Buildings.map((name) => join(buildingDir, name)),
      join(root, 'src/assets/island/island12-mobile-background.webp'),
      join(root, 'src/assets/island/island12-vertical-background.webp'),
      join(root, 'src/assets/island/island12-story-panorama.webp'),
      join(root, 'src/assets/characters/island12-luma.webp'),
      bossLumisPortrait,
      bossLumisAvatar,
    ];
    const total = island12Assets.reduce((sum, path) => sum + statSync(path).size, 0);
    expect(total).toBeLessThan(4 * 1024 * 1024);
  });

  it('keeps the Lumis boss portrait at 2:3, within the mobile height and weight budget', () => {
    expect(statSync(bossLumisPortrait).size).toBeLessThan(400 * 1024);
    const size = webpSize(bossLumisPortrait);
    expect(size.height).toBeLessThanOrEqual(1536);
    expect(size.width / size.height).toBeCloseTo(2 / 3, 3);
  });

  it('keeps the Lumis avatar square and light enough for 20–44 px interface slots', () => {
    expect(statSync(bossLumisAvatar).size).toBeLessThan(60 * 1024);
    const size = webpSize(bossLumisAvatar);
    expect(size.width).toBe(size.height);
    expect(size.width).toBeGreaterThanOrEqual(256);
  });

  it('keeps the accepted rules-book WebP set complete, 4:3 and phone-sized', () => {
    const rules = readdirSync(rulesDir).filter((name) => name.endsWith('.webp')).sort();
    expect(rules).toEqual([
      'rules-basics.webp',
      'rules-bomb.webp',
      'rules-dragon.webp',
      'rules-obstacle-chain.webp',
      'rules-obstacle-dark.webp',
      'rules-obstacle-fog.webp',
      'rules-rocket.webp',
      'rules-sphere.webp',
    ]);
    for (const name of rules) {
      const path = join(rulesDir, name);
      expect(statSync(path).size).toBeLessThan(600 * 1024);
      const size = webpSize(path);
      expect(Math.max(size.width, size.height)).toBeLessThanOrEqual(1200);
      expect(size.width / size.height).toBeCloseTo(4 / 3, 3);
    }
  });

  it('keeps all six story illustrations at 16:9 and within the mobile weight budget', () => {
    const stories = readdirSync(storyDir).filter((name) => name.endsWith('.webp')).sort();
    expect(stories).toEqual([
      'story-breath.webp',
      'story-egg.webp',
      'story-fox.webp',
      'story-fusion.webp',
      'story-journey.webp',
      'story-tree.webp',
    ]);
    for (const name of stories) {
      const path = join(storyDir, name);
      expect(statSync(path).size).toBeLessThan(600 * 1024);
      const size = webpSize(path);
      expect(size.width / size.height).toBeCloseTo(16 / 9, 3);
    }
  });
});
