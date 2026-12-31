import { writeFileSync } from 'node:fs';
import { generateIsland17To19Levels } from '../src/core/island17-19';
const levels = generateIsland17To19Levels();
writeFileSync('src/data/island17-19.json', JSON.stringify({ version: 1, levels }, null, 2) + '\n');
console.log(`generated ${levels.length} levels (901–1200)`);
