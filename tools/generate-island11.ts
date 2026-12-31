import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { generateIsland11Levels, ISLAND_11, validateIsland11Package } from '../src/core/island11';

const levels = generateIsland11Levels();
const errors = validateIsland11Package(levels);
if (errors.length) throw new Error(`Island 11 generation failed: ${errors.join(', ')}`);

const output = { version: 1, island: ISLAND_11, levels };
writeFileSync(resolve('src/data/island11.json'), `${JSON.stringify(output, null, 2)}\n`);
console.log(`Generated ${levels.length} levels for ${ISLAND_11.name} (301–330).`);
