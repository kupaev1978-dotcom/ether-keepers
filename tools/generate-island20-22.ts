import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { generateIsland20To22Levels } from '../src/core/island20-22';
writeFileSync(resolve('src/data/island20-22.json'), JSON.stringify({ levels: generateIsland20To22Levels() }, null, 2) + '\n');
console.log('Generated island20-22.json: 300 levels');
