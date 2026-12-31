export const MASTERY_GOALS = [
  {
    id: 'combo',
    title: 'Эфирное комбо',
    description: 'Победи, совершив хотя бы одно комбо',
    icon: '⚡',
    medal: 'Медаль комбо',
    eligible: (attempt: MasteryAttempt) => attempt.combos >= 1,
  },
  {
    id: 'no-boosters',
    title: 'Чистая магия',
    description: 'Победи, не расходуя бустеры',
    icon: '✧',
    medal: 'Медаль чистой магии',
    eligible: (attempt: MasteryAttempt) => attempt.boostersUsed === 0,
  },
  {
    id: 'perfect-run',
    title: 'Идеальный маршрут',
    description: 'Получи 3 звезды за прохождение уровня',
    icon: '★',
    medal: 'Медаль идеального маршрута',
    eligible: (attempt: MasteryAttempt) => attempt.perfect === true,
  },
  {
    id: 'relic-hunter',
    title: 'Охотник за реликвиями',
    description: 'Собери артефакт или разбей 3 препятствия за попытку',
    icon: '◆',
    medal: 'Медаль охотника за реликвиями',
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
    if (!Number.isInteger(levelId) || levelId < 1 || levelId > 300 || !Array.isArray(rawIds)) continue;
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
  if (!attempt.won || !Number.isInteger(levelId) || levelId < 1 || levelId > 300) return [];
  const key = String(levelId);
  const existing = new Set(state.byLevel[key] ?? []);
  const earned = MASTERY_GOALS.filter((goal) => goal.eligible(attempt) && !existing.has(goal.id)).map((goal) => goal.id);
  if (earned.length > 0) state.byLevel[key] = [...existing, ...earned];
  return earned;
}

export function countMasteryMedals(state: MasteryState, id: MasteryMedalId): number {
  return Object.values(state.byLevel).reduce((sum, ids) => sum + (ids.includes(id) ? 1 : 0), 0);
}
