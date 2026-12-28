#!/usr/bin/env node
// Generates ROADMAP.md from roadmap.json so both always match.
// Usage: node tools/render-roadmap.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const data = JSON.parse(readFileSync(join(root, 'roadmap.json'), 'utf8'));

const icon = (status) => (status === 'готово' ? '✅' : status === 'в работе' ? '🚧' : '⬜');
const lines = [
  '# Дорожная карта «Хранителей Эфира»',
  '',
  `_Обновлено: ${data.updated}. Файл создан из \`roadmap.json\` командой \`node tools/render-roadmap.mjs\` — правьте JSON, а не этот файл._`,
  '',
  'Та же дорожная карта доступна в игре: главное меню → «Дорожная карта».',
  '',
];

for (const stage of data.stages) {
  lines.push(`## ${stage.id}. ${stage.title} — ${icon(stage.status)} ${stage.status}`);
  lines.push('');
  lines.push(stage.summary);
  lines.push('');
  for (const item of stage.items) {
    lines.push(`- [${item.done ? 'x' : ' '}] ${item.title}`);
  }
  lines.push('');
}

lines.push('## Легенда статусов');
lines.push('');
lines.push('- **готово** — реализовано и проверено в текущей версии.');
lines.push('- **в работе** — следующий этап.');
lines.push('- **запланировано** — будет сделано позже.');
lines.push('');

writeFileSync(join(root, 'ROADMAP.md'), lines.join('\n'), 'utf8');
console.log('ROADMAP.md обновлён из roadmap.json');
