import { FUSION_DEFS, FUSION_UNLOCK_LEVEL } from './fusion';
import { abilitiesUnlockedAt, ABILITY_DEFS } from './resonance';
import type { LevelDef } from './types';
import { abilityIcon } from '../ui/abilityIcons';
import { BONUS_UNLOCK_LEVEL, BOOK_FULL_UNLOCK_LEVEL, unlockHint } from './unlocks';
import rulesBasics from '../assets/rules/rules-basics.webp';
import rulesRocket from '../assets/rules/rules-rocket.webp';
import rulesBomb from '../assets/rules/rules-bomb.webp';
import rulesDragon from '../assets/rules/rules-dragon.webp';
import rulesSphere from '../assets/rules/rules-sphere.webp';
import rulesObstacleFog from '../assets/rules/rules-obstacle-fog.webp';
import rulesObstacleDark from '../assets/rules/rules-obstacle-dark.webp';
import rulesObstacleChain from '../assets/rules/rules-obstacle-chain.webp';

/** Страница «Книги хранителя»: правило с локальной иллюстрацией. */
export interface RulePage {
  id: string;
  title: string;
  text: string;
  art: string;
  /** Уровень, после которого страница открывается; undefined — уже открыта. */
  unlockLevel?: number;
  locked?: boolean;
}

const STONE = '#9aa59c';
const STONE_DARK = '#4f5f63';
const GOLD = '#ffd36e';
const TEAL = '#66d9d0';

const RULE_RASTER_ART: Record<string, string> = {
  basics: rulesBasics,
  rocket: rulesRocket,
  bomb: rulesBomb,
  dragon: rulesDragon,
  sphere: rulesSphere,
  'obstacle-fog': rulesObstacleFog,
  'obstacle-dark': rulesObstacleDark,
  'obstacle-chain': rulesObstacleChain,
};

function ruleArt(id: string, fallback: string): string {
  const src = RULE_RASTER_ART[id];
  return src ? `<img class="rule-art-img" src="${src}" alt="" decoding="async" />` : fallback;
}

function frame(inner: string): string {
  return (
    `<svg class="rule-art-svg" viewBox="0 0 120 92" aria-hidden="true">` +
    `<defs><linearGradient id="rbBg" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#221a4d"/><stop offset="1" stop-color="#100c30"/></linearGradient></defs>` +
    `<rect x="2" y="2" width="116" height="88" rx="16" fill="url(#rbBg)" stroke="rgba(255,220,140,.35)"/>` +
    inner +
    `</svg>`
  );
}

function boardArt(): string {
  return frame(
    `<g>` +
      `<rect x="18" y="20" width="24" height="24" rx="6" fill="#ff5d73"/><rect x="48" y="20" width="24" height="24" rx="6" fill="#4cc9f0"/>` +
      `<rect x="78" y="20" width="24" height="24" rx="6" fill="#52d987"/>` +
      `<path d="M30 44Q60 62 90 44" fill="none" stroke="${GOLD}" stroke-width="3" stroke-linecap="round"/>` +
      `<path d="M84 36l8 8l-8 8" fill="none" stroke="${GOLD}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>` +
    `</g>`,
  );
}

function bonusArt(kind: 'rocket' | 'bomb' | 'dragon' | 'sphere'): string {
  if (kind === 'rocket') {
    return frame(
      `<path d="M18 46H98" stroke="${GOLD}" stroke-width="5" stroke-linecap="round"/>` +
        `<path d="M88 30L106 46L88 62Z" fill="#ff7a7a"/><path d="M22 38L14 46L22 54" fill="none" stroke="#ffd36e" stroke-width="4" stroke-linecap="round"/>` +
        `<circle cx="46" cy="46" r="9" fill="#ff5d73"/><circle cx="68" cy="46" r="9" fill="#4cc9f0"/>`,
    );
  }
  if (kind === 'bomb') {
    return frame(
      `<rect x="24" y="24" width="26" height="26" rx="6" fill="${STONE}"/><rect x="52" y="24" width="26" height="26" rx="6" fill="#70808a"/>` +
        `<rect x="24" y="52" width="26" height="26" rx="6" fill="#70808a"/><circle cx="66" cy="66" r="10" fill="#ffd36e"/>` +
        `<path d="M64 56q8-8 2-14" fill="none" stroke="#ffb347" stroke-width="3" stroke-linecap="round"/>`,
    );
  }
  if (kind === 'dragon') {
    return frame(
      `<rect x="28" y="24" width="28" height="28" rx="6" fill="#52d987"/><rect x="58" y="24" width="28" height="28" rx="6" fill="#4cc9f0"/>` +
        `<rect x="28" y="54" width="28" height="28" rx="6" fill="#a78bfa"/><rect x="58" y="54" width="28" height="28" rx="6" fill="#ffd36e"/>` +
        `<path d="M40 38q10-8 16 0q6-8 16 0" fill="none" stroke="#fff2bd" stroke-width="3" stroke-linecap="round"/>`,
    );
  }
  return frame(
    `<circle cx="60" cy="46" r="30" fill="none" stroke="#c4b5fd" stroke-width="6"/>` +
      `<path d="M60 16a30 30 0 0 1 0 60" fill="none" stroke="${GOLD}" stroke-width="5"/>` +
      `<circle cx="60" cy="46" r="12" fill="#a78bfa"/><circle cx="55" cy="40" r="4" fill="#fff"/>`,
  );
}

function obstacleArt(kind: string): string {
  switch (kind) {
    case 'ice':
      return frame(`<path d="M22 30l18-14l16 10l20-14l22 16l-8 34l-26 14l-22-12l-24 4Z" fill="rgba(147,220,255,.62)" stroke="#d9f6ff" stroke-width="2"/><path d="M40 34l20 14l18-20M60 48l8 22" fill="none" stroke="#fff" stroke-width="2" opacity=".7"/>`);
    case 'fog':
      return frame(`<g fill="rgba(205,225,235,.68)"><ellipse cx="42" cy="38" rx="24" ry="12"/><ellipse cx="78" cy="50" rx="26" ry="13"/><ellipse cx="50" cy="64" rx="26" ry="11"/></g><path d="M30 50q10-5 20 0M64 38q10-5 20 0" fill="none" stroke="#fff" stroke-width="2" opacity=".6"/>`);
    case 'dark':
      return frame(`<circle cx="60" cy="46" r="27" fill="#18142e" stroke="#6e62a8" stroke-width="2"/><path d="M48 32q12 8 0 18M72 44q-10 10 0 18" fill="none" stroke="#8f84c8" stroke-width="2" opacity=".65"/>`);
    case 'chain':
      return frame(`<g fill="none" stroke="#c5ccd4" stroke-width="6"><ellipse cx="34" cy="46" rx="13" ry="8"/><ellipse cx="54" cy="46" rx="13" ry="8"/><ellipse cx="74" cy="46" rx="13" ry="8"/><ellipse cx="92" cy="46" rx="10" ry="7"/></g><path d="M24 64h72" stroke="#535b69" stroke-width="3" stroke-linecap="round"/>`);
    case 'crate':
      return frame(`<rect x="28" y="18" width="64" height="56" rx="5" fill="#b07f4f" stroke="#4f3527" stroke-width="4"/><path d="M32 22L88 70M88 22L32 70" stroke="#7a5333" stroke-width="4"/><path d="M28 38h64M28 54h64" stroke="#d6a66d" stroke-width="2" opacity=".55"/>`);
    case 'stone':
      return frame(`<path d="M28 66L22 40L42 22L78 20L98 40L92 68L60 76Z" fill="${STONE}" stroke="#39434b" stroke-width="4"/><path d="M42 22L50 44L28 66M78 20L74 44L92 68" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="2"/>`);
    case 'vine':
      return frame(`<path d="M26 72Q34 44 54 34Q76 22 94 50M40 76Q52 52 74 58Q88 62 96 38" fill="none" stroke="#4d8a52" stroke-width="6" stroke-linecap="round"/><g fill="#8ecb7b"><ellipse cx="48" cy="38" rx="8" ry="4" transform="rotate(-35 48 38)"/><ellipse cx="80" cy="46" rx="8" ry="4" transform="rotate(30 80 46)"/><ellipse cx="66" cy="62" rx="7" ry="4" transform="rotate(-20 66 62)"/></g>`);
    case 'lock':
      return frame(`<rect x="30" y="38" width="60" height="40" rx="8" fill="#c9a14e" stroke="#62451f" stroke-width="4"/><path d="M42 40V30a18 18 0 0 1 36 0v10" fill="none" stroke="#d9dde3" stroke-width="6"/><circle cx="60" cy="56" r="6" fill="#4f3527"/><path d="M60 60v9" stroke="#4f3527" stroke-width="4" stroke-linecap="round"/>`);
    case 'heat':
      return frame(`<path d="M60 74C32 74 24 54 32 36C38 48 46 48 44 22C60 34 66 48 70 56C76 46 82 40 84 28C98 48 94 74 60 74Z" fill="#ff8a3d" stroke="#a23b1e" stroke-width="3"/><path d="M60 66C47 66 44 56 48 48C52 54 58 50 60 42C66 52 76 54 70 64C68 66 64 66 60 66Z" fill="#ffe37a"/>`);
    case 'root':
      return frame(`<path d="M18 48Q40 32 60 46Q80 60 102 42M24 64Q44 48 60 62Q80 76 98 58M38 28Q58 46 82 26" fill="none" stroke="#7a5539" stroke-width="6" stroke-linecap="round"/><path d="M40 54q6 8 2 16M76 60q-4 8 0 14" fill="none" stroke="#9d7650" stroke-width="3" stroke-linecap="round"/>`);
    case 'thorn':
      return frame(`<g fill="#c9a7ff"><path d="M60 18l6 22 22-8-14 18 22 4-22 10 14 18-22-6-2 24-8-20-16 14 4-22-22 4 16-16-22-8 24-4-10-20 20 8Z"/></g><circle cx="60" cy="52" r="7" fill="#e9dcff"/>`);
    case 'mirror':
      return frame(`<rect x="28" y="18" width="64" height="56" rx="5" fill="#cfe4f5" stroke="#7d94a8" stroke-width="4"/><path d="M44 66L62 30M62 62L78 38" stroke="#5a7890" stroke-width="3" stroke-linecap="round"/>`);
    default:
      return frame(`<circle cx="60" cy="46" r="24" fill="${STONE}" stroke="${STONE_DARK}" stroke-width="4"/>`);
  }
}

function magicArt(icon: string): string {
  return frame(`<circle cx="60" cy="46" r="30" fill="#2b2463" stroke="${GOLD}" stroke-width="2"/><g transform="translate(36 22)" color="#fff2bd">${abilityIcon(icon, 48)}</g>`);
}

function reflectionArt(): string {
  return frame(
    `<rect x="40" y="16" width="40" height="58" rx="18" fill="rgba(102,217,208,.22)" stroke="${TEAL}" stroke-width="4"/>` +
      `<path d="M60 64v10M46 78h28" stroke="${TEAL}" stroke-width="4" stroke-linecap="round"/>` +
      `<g fill="${GOLD}"><circle cx="26" cy="28" r="4"/><circle cx="94" cy="30" r="4"/><circle cx="90" cy="66" r="4"/></g>`,
  );
}

function bossArt(): string {
  return frame(
    `<path d="M26 70Q32 44 60 46Q88 44 94 70Z" fill="#6b4a36" stroke="#33252a" stroke-width="3"/>` +
      `<ellipse cx="60" cy="36" rx="34" ry="20" fill="#5d8a50" stroke="#2f4d36" stroke-width="3"/>` +
      `<path d="M60 50C48 42 44 30 52 24C56 21 60 25 60 29C60 25 64 21 68 24C76 30 72 42 60 50Z" fill="#7cf0bd" stroke="#2f6b54" stroke-width="2"/>`,
  );
}

export function buildRulePages(unlockedLevel: number, levels: readonly LevelDef[], bossAvailable: boolean): RulePage[] {
  const pages: RulePage[] = [];
  const add = (id: string, title: string, text: string, art: string, unlockLevel?: number): void => {
    if (unlockLevel !== undefined && unlockedLevel < unlockLevel) {
      pages.push({ id, title: `${title} 🔒`, text: `${unlockHint(unlockLevel)}. Пройди дальше по маршруту — и страница станет доступной.`, art, unlockLevel, locked: true });
      return;
    }
    pages.push({ id, title, text, art });
  };
  add('basics', 'Как играть', 'Меняй местами две соседние фишки свайпом или двумя касаниями. Три одинаковые фишки в ряд исчезают и приносят очки. Цели уровня показаны сверху, а ходы — справа. Оставшиеся ходы превращаются в бонусные очки.', ruleArt('basics', boardArt()));
  add('rocket', 'Стрела рассвета', 'Собери четыре фишки в линию — на их месте вспыхнет стрела рассвета. Она очищает выбранный ряд или столбец. Свайп с любой соседней фишкой запускает стрелу.', ruleArt('rocket', bonusArt('rocket')), BONUS_UNLOCK_LEVEL.rocketH);
  add('bomb', 'Ядро Эфира', 'Сложи фишки уголком или буквой Т — вспыхнет ядро Эфира. Вспышка задевает клетки вокруг и снимает печати.', ruleArt('bomb', bonusArt('bomb')), BONUS_UNLOCK_LEVEL.bomb);
  add('dragon', 'Вестник Эфира', 'Квадрат 2×2 из одинаковых фишек пробуждает вестника Эфира. Он сам находит самую тяжёлую клетку и бьёт по области 3×3 вокруг неё.', ruleArt('dragon', bonusArt('dragon')), BONUS_UNLOCK_LEVEL.dragon);
  add('sphere', 'Резонансная сфера', 'Пять фишек в ряд дают резонансную сферу. Она убирает все фишки выбранного цвета с поля. Сфера + сфера очищает всё поле.', ruleArt('sphere', bonusArt('sphere')), BONUS_UNLOCK_LEVEL.sphere);

  const seen = new Set<string>();
  const unlockedLevels = levels.filter((level) => level.id <= unlockedLevel);
  for (const level of unlockedLevels) {
    const layout = level.layout;
    if (!layout) continue;
    for (const b of layout.blockers ?? []) seen.add(b.kind);
    if (layout.ice?.length) seen.add('ice');
    if (layout.fog?.length) seen.add('fog');
    if (layout.dark?.length) seen.add('dark');
    if (layout.chains?.length) seen.add('chain');
    if (layout.heat?.length) seen.add('heat');
    for (const g of level.goals) if (g.type === 'break') seen.add(g.obstacle);
  }
  const obstaclePages: [string, string, string][] = [
    ['ice', 'Ледяная печать', 'Ледяная печать держит фишку на месте. Совпадение с ней снимает один слой льда.'],
    ['fog', 'Туман забвения', 'Туман забвения скрывает фишку. Совпадение в клетке или вспышка рассеивает его.'],
    ['dark', 'Затмение', 'Затмение гасит клетку. Нужно зажечь свет: фишка, исчезнувшая в клетке, разгоняет тьму.'],
    ['chain', 'Путы', 'Путы сковывают фишку. Совпадение рядом или вспышка рвёт их, а фишка остаётся.'],
    ['crate', 'Запечатанный узел', 'Запечатанный узел занимает клетку и снимается совпадением рядом или вспышкой.'],
    ['stone', 'Руинный блок', 'Руинный блок снимается только вспышкой: стрелой рассвета, ядром, вестником, сферой или способностью.'],
    ['vine', 'Лианы забвения', 'Лианы забвения снимаются только совпадением рядом — вспышка их не берёт.'],
    ['lock', 'Печать замка', 'Собери фишку с ключом-светлячком, чтобы снять слой печати замка. После этого появится новый ключ.'],
    ['heat', 'Раскалённая печать', 'Раскалённая печать не даёт фишке двигаться. Снять её можно только вспышкой в клетке.'],
    ['root', 'Корни скверны', 'Корни скверны не боятся вспышки: рубите их совпадением рядом, световым резцом или прямым ударом способности.'],
    ['thorn', 'Шипы забвения', 'Шипы забвения снимаются только вспышкой: стрелой рассвета, ядром, вестником или сферой. Обычное совпадение рядом их не берёт.'],
    ['mirror', 'Зеркальная печать', 'Зеркальная печать снимается только прямым совпадением в её клетку — вспышка отражается и не вредит ей.'],
  ];
  for (const [kind, title, text] of obstaclePages) {
    if (seen.has(kind)) add(`obstacle-${kind}`, title, text, ruleArt(`obstacle-${kind}`, obstacleArt(kind)), BOOK_FULL_UNLOCK_LEVEL);
  }
  if (unlockedLevels.some((level) => level.reflection)) {
    add('reflection', 'Отражение Эфира', 'После нескольких ходов открывается вход в Отражение — второй слой поля. Зажигай руны совпадениями на них или на зеркальных клетках, освещай путь света и спасай существо. Ходы Отражения видны на панели.', reflectionArt());
  }
  const abilityLevel = unlockedLevels.reduce((max, level) => Math.max(max, level.id), 1);
  const unlockedAbilities = unlockedLevels.length > 0 ? abilitiesUnlockedAt(abilityLevel) : [];
  if (unlockedLevel >= 3 && unlockedAbilities.length > 0) {
    add('resonance', 'Резонанс Эфира', 'Шкала энергии заполняется за фишки, препятствия, бонусы, каскады, комбо и продвижение целей. Когда шкала полна, нажми кнопку Искры: способность бесплатна и не тратит ход. Перед уровнем выбирается одна способность.', magicArt(ABILITY_DEFS[0]?.icon ?? 'star'));
    for (const def of unlockedAbilities) {
      add(`ability-${def.id}`, def.name, def.desc, magicArt(def.icon));
    }
  }
  if (unlockedLevel >= FUSION_UNLOCK_LEVEL && unlockedLevels.length > 0) {
    for (const def of FUSION_DEFS) {
      add(
        `fusion-${def.id}`,
        def.name,
        `${def.desc} Заряды копятся из собранных фишек двух стихий. Нажми на значок, чтобы увидеть клетки, и запусти кнопкой Искры.`,
        magicArt(def.icon),
      );
    }
  }
  if (unlockedLevels.some((level) => level.layout?.crystal?.length)) add('crystal-veins', 'Кристаллические жилы', 'Когда жила очищается, четыре соседние клетки меняют состояние: переключается поток и остывает раскалённая печать. Планируй цепочку до очистки следующей жилы.', boardArt());
  if (unlockedLevels.some((level) => level.layout?.forge?.length)) add('forge-cells', 'Кузнечные клетки', 'Каждый каскад заряжает кузнечную клетку. На пороге заряд сбрасывается и освобождает соседние клетки. Заряд сохраняется в снимке поля.', bonusArt('bomb'), BONUS_UNLOCK_LEVEL.bomb);
  if (unlockedLevels.some((level) => level.layout?.gravity)) add('temporal-gravity', 'Временная гравитация', 'На отдельных уровнях фишки падают вверх или вбок. После каждого хода смотри на направление в подсказке и оставляй место для каскада.', reflectionArt());
  if (unlockedLevels.some((level) => level.timeTrial)) add('time-trial', 'Испытание на время', 'Таймер тратится только во время активной игры. Пауза и сворачивание его останавливают. Тройки дают +1 секунду, стрелы +3, ядра +4, вестники +3, сферы +5, связки +5, большие каскады +2–4.', boardArt());
  if (unlockedLevels.some((level) => level.layout?.cloudRoute)) add('cloud-routes', 'Облачные маршруты', 'В каждом облачном лабиринте есть минимум два безопасных пути. Ветер может временно разрушить пролёт, но маршрут восстанавливается между ходами. Встречи с жителями необязательны: их подсказки помогают выбрать путь, но не блокируют победу.', reflectionArt());
  if (unlockedLevels.some((level) => level.research)) add('deep-research', 'Исследование глубин', 'На подземных островах карта открывается постепенно после успешных ходов. На панели всегда видна отдельная исследовательская цель, а причина открытия сообщается текстом. Шахты, кристальные лифты и безопасные точки не заменяют обычные цели поля; открытые участки и прогресс исследования сохраняются между сессиями.', reflectionArt());
  if (bossAvailable) {
    add('boss', 'Страж острова', 'После победы на финальном уровне острова открывается бой со стражем. У него полоса здоровья и контратаки каждые несколько ходов. Урон наносят убранные фишки и попадания по препятствиям. Корнестраж проходит три фазы: лианы, корни и сердце.', bossArt());
  }
  return pages;
}
