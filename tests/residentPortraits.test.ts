import { statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = process.cwd();
const characters = [
  'island2-nero.webp',
  'island3-sola.webp',
  'island4-lun.webp',
  'island5-ellian.webp',
  'island6-veya.webp',
  'island7-bram.webp',
  'island8-iris.webp',
  'island9-tarn.webp',
  'island10-echo.webp',
  'island11-lira.webp',
  'island12-luma.webp',
];

describe('Island resident portraits', () => {
  it('keeps the connected portraits available offline and under the mobile asset budget', () => {
    for (const name of characters) {
      const size = statSync(join(root, 'src/assets/characters', name)).size;
      expect(size).toBeGreaterThan(0);
      expect(size).toBeLessThan(650 * 1024);
    }
  });
});
