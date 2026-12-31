import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { generateIsland12And13Levels, ISLAND_12, ISLAND_13, validateIsland12And13Package } from '../src/core/island12-13';

const levels = generateIsland12And13Levels();
const errors = validateIsland12And13Package(levels);
if (errors.length) throw new Error(`Island 12–13 generation failed: ${errors.join(', ')}`);
writeFileSync(resolve('src/data/island12-13.json'), `${JSON.stringify({ version: 1, islands: [ISLAND_12, ISLAND_13], levels }, null, 2)}\n`);
console.log(`Generated ${levels.length} levels for islands 12–13 (401–600).`);
