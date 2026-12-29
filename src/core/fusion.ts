import abilitiesRaw from '../data/abilities.json';

/**
 * Слияния стихий: три первых сочетания пар цветов. У каждого слияния два
 * видимых заряда — по одному на стихию пары; заряды наполняются собранными
 * фишками этих цветов. Предпросмотр и запуск идут через Искру.
 * Порог заряда и описания лежат в src/data/abilities.json.
 */

export type FusionId = 'steam-burst' | 'plasma-storm' | 'crystal-thunder';

export interface FusionDef {
  id: FusionId;
  name: string;
  icon: string;
  /** Два цвета стихий пары (индексы COLOR_NAMES), наполняющие заряды. */
  colors: [number, number];
  desc: string;
  /** Что показать в предпросмотре, когда на поле нет цели. */
  hint: string;
  /** Цвет подсветки клеток предпросмотра (#RRGGBB). */
  tint: string;
  /** Плазменная буря: сколько рядов и столбцов выжигает. */
  rows?: number;
  cols?: number;
}

interface FusionFile {
  need: number;
  unlockLevel?: number;
  spells: FusionDef[];
}

interface AbilitiesWithFusions {
  fusions?: FusionFile;
}

const raw = abilitiesRaw as unknown as AbilitiesWithFusions;
const file: FusionFile = raw.fusions ?? { need: 10, spells: [] };

export const FUSION_DEFS: FusionDef[] = file.spells;
export const FUSION_NEED: number = Math.max(1, Math.round(file.need));
export const FUSION_UNLOCK_LEVEL: number = Math.max(1, Math.round(file.unlockLevel ?? 5));
export const FUSION_IDS: FusionId[] = FUSION_DEFS.map((f) => f.id);

/** Слияния стихий открываются на пятом уровне — после первых уроков Искры. */
export function fusionUnlockedAt(levelId: number): boolean {
  return levelId >= FUSION_UNLOCK_LEVEL;
}

/** Названия стихий для зарядов и подсказок. */
export const ELEMENT_NAMES = ['Огонь', 'Вода', 'Лист', 'Молния', 'Лёд', 'Аметист'] as const;

/** Два заряда каждого слияния: [первая стихия, вторая стихия]. */
export type FusionCharges = Record<FusionId, [number, number]>;

export function fusionById(id: string): FusionDef | undefined {
  return FUSION_DEFS.find((f) => f.id === id);
}

export function elementName(color: number): string {
  return ELEMENT_NAMES[color] ?? 'Стихия';
}

export function emptyFusionCharges(): FusionCharges {
  const out = {} as FusionCharges;
  for (const def of FUSION_DEFS) out[def.id] = [0, 0];
  return out;
}

export function fusionReady(charges: FusionCharges, id: FusionId): boolean {
  const def = fusionById(id);
  const pair = charges[id];
  return !!def && !!pair && pair[0] >= FUSION_NEED && pair[1] >= FUSION_NEED;
}

/**
 * Добавляет собранные за ход цвета к зарядам подходящих слияний (не выше
 * порога) и возвращает id слияний, которые стали полными именно сейчас.
 */
export function addFusionCharges(charges: FusionCharges, collected: number[]): FusionId[] {
  const wasReady = new Map<FusionId, boolean>();
  for (const def of FUSION_DEFS) wasReady.set(def.id, fusionReady(charges, def.id));
  for (const def of FUSION_DEFS) {
    const pair = charges[def.id];
    if (!pair) continue;
    for (let k = 0; k < 2; k++) {
      const color = def.colors[k];
      if (color === undefined) continue;
      const gain = Math.max(0, collected[color] ?? 0);
      if (gain > 0) pair[k] = Math.min(FUSION_NEED, pair[k] + gain);
    }
  }
  const readyNow: FusionId[] = [];
  for (const def of FUSION_DEFS) {
    if (!wasReady.get(def.id) && fusionReady(charges, def.id)) readyNow.push(def.id);
  }
  return readyNow;
}
