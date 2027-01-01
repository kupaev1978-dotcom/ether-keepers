export const MASTERY_GOALS = [
  {
    id: 'combo',
    title: 'Резонанс стихий',
    description: 'Победи, совершив хотя бы одно комбо стихий',
    icon: '⚡',
    medal: 'Печать резонанса',
    eligible: (attempt: MasteryAttempt) => attempt.combos >= 1,
  },
  {
    id: 'no-boosters',
    title: 'Путь без даров',
    description: 'Победи, не расходуя дары Искры',
    icon: '✧',
    medal: 'Печать чистого пути',
    eligible: (attempt: MasteryAttempt) => attempt.boostersUsed === 0,
  },
  {
    id: 'perfect-run',
    title: 'Сияющий маршрут',
    description: 'Пройди уровень на 3 звезды',
    icon: '★',
    medal: 'Печать сияющего маршрута',
    eligible: (attempt: MasteryAttempt) => attempt.perfect === true,
  },
  {
    id: 'relic-hunter',
    title: 'Сниматель печатей',
    description: 'Собери артефакт или сними 3 печати Забвения за попытку',
    icon: '◆',
    medal: 'Печать снимателя',
    eligible: (attempt: MasteryAttempt) => (attempt.artifacts ?? 0) >= 1 || (attempt.obstacles ?? 0) >= 3,
  },
] as const;

export type MasteryMedalId = (typeof MASTERY_GOALS)[number]['id'];

export interface MasteryAttempt {
  won: boolean;
  combos: number;
  boostersUsed: number;
  perfect?: boolean;
  artifacts?: number;
  obstacles?: number;
}

/** Отдельный профиль медалей по уровням; он не влияет на звёзды и доступ к кампании. */
export interface MasteryState {
  byLevel: Record<string, MasteryMedalId[]>;
}

export function emptyMastery(): MasteryState {
  return { byLevel: {} };
}

export function normalizeMastery(value: unknown): MasteryState {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return emptyMastery();
  const rawByLevel = (value as { byLevel?: unknown }).byLevel;
  if (!rawByLevel || typeof rawByLevel !== 'object' || Array.isArray(rawByLevel)) return emptyMastery();

  const byLevel: Record<string, MasteryMedalId[]> = {};
  for (const [key, rawIds] of Object.entries(rawByLevel)) {
    const levelId = Number(key);
    if (!Number.isInteger(levelId) || levelId < 1 || levelId > 1500 || !Array.isArray(rawIds)) continue;
    const ids = [...new Set(rawIds.filter((id): id is MasteryMedalId => MASTERY_GOALS.some((goal) => goal.id === id)))];
    if (ids.length > 0) byLevel[String(levelId)] = ids;
  }
  return { byLevel };
}

export function medalsForLevel(state: MasteryState, levelId: number): MasteryMedalId[] {
  return state.byLevel[String(levelId)] ?? [];
}

export function hasMasteryMedal(state: MasteryState, levelId: number, id: MasteryMedalId): boolean {
  return medalsForLevel(state, levelId).includes(id);
}

/** Записывает только новые медали победы и возвращает их для показа игроку. */
export function recordMasteryResult(state: MasteryState, levelId: number, attempt: MasteryAttempt): MasteryMedalId[] {
  if (!attempt.won || !Number.isInteger(levelId) || levelId < 1 || levelId > 1500) return [];
  const key = String(levelId);
  const existing = new Set(state.byLevel[key] ?? []);
  const earned = MASTERY_GOALS.filter((goal) => goal.eligible(attempt) && !existing.has(goal.id)).map((goal) => goal.id);
  if (earned.length > 0) state.byLevel[key] = [...existing, ...earned];
  return earned;
}

export function countMasteryMedals(state: MasteryState, id: MasteryMedalId): number {
  return Object.values(state.byLevel).reduce((sum, ids) => sum + (ids.includes(id) ? 1 : 0), 0);
}
