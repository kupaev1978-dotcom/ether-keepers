import { writeFileSync } from 'node:fs';
import { generateIsland14To16Levels } from '../src/core/island14-16';
const levels = generateIsland14To16Levels();
writeFileSync('src/data/island14-16.json', JSON.stringify({ version: 1, levels }, null, 2) + '\n');
console.log(`generated ${levels.length} levels (601–900)`);
