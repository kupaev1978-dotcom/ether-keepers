import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { LEVELS, islandLabel, islandOfLevel, levelIslandLabel, progressIslandId } from '../src/core/levels';
import { movesWord } from '../src/core/resume';
import { movesWithSparkBonus, sparkStageForXp } from '../src/core/spark';

const root = process.cwd();

describe('Audit fixes: moves and island before start', () => {
  it('shows final moves with the Spark bonus before a level opens', () => {
    const level = LEVELS.find((entry) => entry.id === 31)!;
    // Лимит хода уровня 31 откалиброван симуляцией бота (коридор 65–75%):
    // тест проверяет именно бонус Искры поверх фактического лимита, а не само число.
    expect(movesWithSparkBonus(level.moves, sparkStageForXp(0).stage)).toBe(level.moves);
    expect(movesWithSparkBonus(level.moves, sparkStageForXp(40).stage)).toBe(level.moves + 1);
    expect(movesWithSparkBonus(level.moves, sparkStageForXp(180).stage)).toBe(level.moves + 2);
    const finalMoves = movesWithSparkBonus(level.moves, sparkStageForXp(180).stage);
    expect(`${finalMoves} ${movesWord(finalMoves)}`).toBe(`${level.moves + 2} ${movesWord(level.moves + 2)}`);
  });

  it('declines the word «ход» for every move count', () => {
    expect(movesWord(0)).toBe('ходов');
    expect(movesWord(1)).toBe('ход');
    expect(movesWord(2)).toBe('хода');
    expect(movesWord(4)).toBe('хода');
    expect(movesWord(5)).toBe('ходов');
    expect(movesWord(11)).toBe('ходов');
    expect(movesWord(12)).toBe('ходов');
    expect(movesWord(21)).toBe('ход');
    expect(movesWord(22)).toBe('хода');
    expect(movesWord(24)).toBe('хода');
    expect(movesWord(25)).toBe('ходов');
    expect(movesWord(101)).toBe('ход');
    for (let n = 0; n <= 60; n++) expect(['ход', 'хода', 'ходов']).toContain(movesWord(n));
  });

  it('removes the non-working lives switch from settings', () => {
    const html = readFileSync(join(root, 'index.html'), 'utf8');
    const main = readFileSync(join(root, 'src/main.ts'), 'utf8');
    expect(html).not.toContain('opt-lives');
    expect(html).not.toMatch(/<span>\s*Жизни\s*<\/span>/);
    expect(main).not.toContain('opt-lives');
  });

  it('shows the second island for level 31 and keeps it distinct from the home cape', () => {
    const level = LEVELS.find((entry) => entry.id === 31)!;
    expect(level.island).toBe(2);
    expect(islandOfLevel(31)).toMatchObject({ id: 2, name: 'Лазурные пороги' });
    expect(levelIslandLabel(31)).toBe('Остров 2 · Лазурные пороги');
    expect(islandLabel(2)).toBe('Остров 2 · Лазурные пороги');
    expect(levelIslandLabel(1)).toBe('Остров 1 · Изумрудный мыс');
    expect(levelIslandLabel(31)).not.toBe(levelIslandLabel(1));
    expect(progressIslandId(30)).toBe(1);
    expect(progressIslandId(31)).toBe(2);
    expect(progressIslandId(61)).toBe(3);
    expect(progressIslandId(300)).toBe(10);
    expect(progressIslandId(999)).toBe(17);

    const main = readFileSync(join(root, 'src/main.ts'), 'utf8');
    expect(main).toContain('menu-island-num');
    expect(main).toContain('Домашний мыс');
    expect(main).toContain('movesWithSparkBonus');
  });

  it('keeps the wallet, result map and small-screen mastery layout honest', () => {
    const main = readFileSync(join(root, 'src/main.ts'), 'utf8');
    const css = readFileSync(join(root, 'src/style.css'), 'utf8');
    // Панель ресурсов показывает свободные звёзды, а не все заработанные.
    expect(main).toContain("$('menu-stars').innerHTML = `${gameIcon('star', 16)} ${availableStars(save)}`;");
    // Возврат с результата открывает карту пройденного острова, а не следующего по прогрессу.
    const resultMap = main.slice(main.indexOf('restoreButton.onclick = () => {'));
    expect(resultMap.indexOf("showScreen('map');")).toBeGreaterThan(-1);
    expect(resultMap.indexOf('mapIsland = level.island;')).toBeGreaterThan(resultMap.indexOf("showScreen('map');"));
    expect(resultMap.indexOf('renderMap();')).toBeGreaterThan(resultMap.indexOf('mapIsland = level.island;'));
    // Веки и сердечко портрета Искры скрыты вне живого питомца, иначе они рисуются поверх открытых глаз.
    expect(css).toContain('.spark-character .lids, .spark-character .heart { display: none; }');
    // Компактные правила мастерских строк идут после базовых и потому применяются на узком экране.
    expect(css.lastIndexOf('@media(max-width:375px){.mastery-row')).toBeGreaterThan(css.indexOf('.mastery-row { display: grid'));
  });
});
