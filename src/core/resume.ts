import { Board, type BoardSnapshot } from './board';
import { bossById } from './bosses';
import { DUELISTS } from './duel';
import { FUSION_DEFS, FUSION_NEED, type FusionCharges } from './fusion';
import { OBSTACLE_KINDS, emptyObstacleCounts, type GoalProgress } from './goals';
import type { ReflectionLayer, ReflectionState } from './reflection';
import { RESONANCE_MAX, isAbilityId } from './resonance';
import type { RouteState } from './cloudRoutes';
import type { ResearchState } from './research';

/** Полный снимок незавершённой партии для атомарного сохранения при сворачивании. */
export type ResumeMode = 'level' | 'duel' | 'boss';

export interface ResumeDuel {
  opponentId: string;
  matchIndex: number;
  opponentScore: number;
  opponentMovesLeft: number;
  turn: 'player' | 'opponent' | 'over';
  botRngState: number;
}

export interface ResumeBoss {
  bossId: string;
  hp: number;
  maxHp: number;
  damage: number;
  attacks: number;
  phase: number;
}

export interface ResumeSnapshot {
  v: 1;
  mode: ResumeMode;
  levelId: number;
  movesLeft: number;
  movesUsed: number;
  boostersUsed: number;
  score: number;
  progress: GoalProgress;
  starterUsed: boolean;
  energy: number;
  ability: string | null;
  fusionOn: boolean;
  fusion: FusionCharges;
  layer: ReflectionLayer;
  reflection: ReflectionState | null;
  realBoard: BoardSnapshot;
  reflectionBoard: BoardSnapshot | null;
  duel: ResumeDuel | null;
  boss: ResumeBoss | null;
  timeTrial?: { remaining: number; elapsed: number; paused: boolean; lost: boolean };
  route?: RouteState;
  research?: ResearchState;
  savedAt: number;
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function intOf(v: unknown, fallback = 0): number {
  return typeof v === 'number' && Number.isFinite(v) ? Math.floor(v) : fallback;
}

function sanitizeProgress(raw: unknown, colors: number): GoalProgress {
  const out: GoalProgress = {
    collected: new Array<number>(Math.max(1, colors)).fill(0),
    breaks: emptyObstacleCounts(),
    dropped: 0,
    cleared: 0,
    score: 0,
    combos: 0,
    rescued: 0,
  };
  if (!isRecord(raw)) return out;
  if (Array.isArray(raw.collected)) {
    for (let i = 0; i < out.collected.length; i++) out.collected[i] = Math.max(0, intOf(raw.collected[i]));
  }
  if (isRecord(raw.breaks)) {
    for (const kind of OBSTACLE_KINDS) out.breaks[kind] = Math.max(0, intOf(raw.breaks[kind]));
  }
  out.dropped = Math.max(0, intOf(raw.dropped));
  out.cleared = Math.max(0, intOf(raw.cleared));
  out.score = Math.max(0, intOf(raw.score));
  out.combos = Math.max(0, intOf(raw.combos));
  out.rescued = Math.max(0, intOf(raw.rescued));
  return out;
}

function sanitizeReflection(raw: unknown): ReflectionState | null {
  if (!isRecord(raw)) return null;
  if (!Array.isArray(raw.lit) || !raw.lit.every((v) => typeof v === 'boolean')) return null;
  return {
    inReflection: raw.inReflection === true,
    cooldown: Math.max(0, intOf(raw.cooldown)),
    movesLeft: Math.max(0, intOf(raw.movesLeft)),
    lit: [...(raw.lit as boolean[])],
    rescued: raw.rescued === true,
    visits: Math.max(0, intOf(raw.visits)),
  };
}

function sanitizeFusion(raw: unknown): FusionCharges {
  const out = {} as FusionCharges;
  const src = isRecord(raw) ? raw : {};
  for (const def of FUSION_DEFS) {
    const pair = src[def.id];
    const a = Array.isArray(pair) ? pair : [];
    out[def.id] = [
      Math.min(FUSION_NEED, Math.max(0, intOf(a[0]))),
      Math.min(FUSION_NEED, Math.max(0, intOf(a[1]))),
    ];
  }
  return out;
}

function sanitizeRoute(raw: unknown): RouteState | undefined {
  if (!isRecord(raw) || typeof raw.routeId !== 'string' || !Array.isArray(raw.pathHealth) || !Array.isArray(raw.restored) || !Array.isArray(raw.encountersSeen)) return undefined;
  const pathHealth = raw.pathHealth.map((v) => Math.max(0, intOf(v)));
  const restored = raw.restored.map((v) => v === true);
  if (pathHealth.length < 2 || pathHealth.length !== restored.length || !raw.encountersSeen.every((v) => typeof v === 'string')) return undefined;
  return { routeId: raw.routeId, turns: Math.max(0, intOf(raw.turns)), pathHealth, restored, encountersSeen: [...raw.encountersSeen] as string[] };
}

function sanitizeResearch(raw: unknown): ResearchState | undefined {
  if (!isRecord(raw) || !Array.isArray(raw.discovered) || !Array.isArray(raw.safePointsVisited) || !Array.isArray(raw.elevatorsUsed)) return undefined;
  return {
    turns: Math.max(0, intOf(raw.turns)),
    hits: Math.max(0, intOf(raw.hits)),
    discovered: raw.discovered.map((v) => v === true),
    safePointsVisited: raw.safePointsVisited.map((v) => Math.max(0, intOf(v))).filter((v, i, a) => a.indexOf(v) === i),
    elevatorsUsed: raw.elevatorsUsed.map((v) => Math.max(0, intOf(v))).filter((v, i, a) => a.indexOf(v) === i),
  };
}

/** Проверяет и очищает снимок партии; повреждённый снимок возвращает null. */
export function normalizeResume(raw: unknown): ResumeSnapshot | null {
  if (!isRecord(raw) || raw.v !== 1) return null;
  const mode = raw.mode;
  if (mode !== 'level' && mode !== 'duel' && mode !== 'boss') return null;
  const realBoard = Board.fromSnapshot(raw.realBoard as BoardSnapshot);
  if (!realBoard) return null;
  const reflectionBoard = raw.reflectionBoard === null || raw.reflectionBoard === undefined ? null : Board.fromSnapshot(raw.reflectionBoard as BoardSnapshot);
  if (raw.reflectionBoard !== null && raw.reflectionBoard !== undefined && !reflectionBoard) return null;
  if (reflectionBoard && (reflectionBoard.width !== realBoard.width || reflectionBoard.height !== realBoard.height)) return null;
  const layer: ReflectionLayer = raw.layer === 'reflection' && reflectionBoard ? 'reflection' : 'real';
  const reflection = sanitizeReflection(raw.reflection);
  let duel: ResumeDuel | null = null;
  let boss: ResumeBoss | null = null;
  const levelId = Math.max(0, intOf(raw.levelId));
  if (mode === 'level') {
    if (levelId < 1) return null;
  } else if (mode === 'duel') {
    if (!isRecord(raw.duel)) return null;
    const opponentId = typeof raw.duel.opponentId === 'string' ? raw.duel.opponentId : '';
    if (!DUELISTS.some((d) => d.id === opponentId)) return null;
    const turn = raw.duel.turn === 'opponent' || raw.duel.turn === 'over' ? raw.duel.turn : 'player';
    const botRngState = raw.duel.botRngState;
    if (typeof botRngState !== 'number' || !Number.isFinite(botRngState)) return null;
    duel = {
      opponentId,
      matchIndex: Math.max(0, intOf(raw.duel.matchIndex)),
      opponentScore: Math.max(0, intOf(raw.duel.opponentScore)),
      opponentMovesLeft: Math.max(0, intOf(raw.duel.opponentMovesLeft)),
      turn,
      botRngState: Math.floor(botRngState) >>> 0,
    };
  } else {
    if (!isRecord(raw.boss)) return null;
    const bossId = typeof raw.boss.bossId === 'string' ? raw.boss.bossId : '';
    const def = bossById(bossId);
    if (!def) return null;
    const maxHp = Math.max(1, intOf(raw.boss.maxHp, def.hp));
    boss = {
      bossId,
      maxHp,
      hp: Math.min(maxHp, Math.max(0, intOf(raw.boss.hp, maxHp))),
      damage: Math.max(0, intOf(raw.boss.damage)),
      attacks: Math.max(0, intOf(raw.boss.attacks)),
      phase: Math.max(0, intOf(raw.boss.phase)),
    };
  }
  if (mode !== 'duel' && duel) duel = null;
  if (mode !== 'boss' && boss) boss = null;
  let ability: string | null = null;
  if (raw.ability !== null && raw.ability !== undefined) {
    if (typeof raw.ability !== 'string' || !isAbilityId(raw.ability)) return null;
    ability = raw.ability;
  }
  return {
    v: 1,
    mode,
    levelId,
    movesLeft: Math.max(0, intOf(raw.movesLeft)),
    movesUsed: Math.max(0, intOf(raw.movesUsed)),
    boostersUsed: Math.max(0, intOf(raw.boostersUsed)),
    score: Math.max(0, intOf(raw.score)),
    progress: sanitizeProgress(raw.progress, realBoard.colors),
    starterUsed: raw.starterUsed === true,
    energy: Math.min(RESONANCE_MAX, Math.max(0, intOf(raw.energy))),
    ability,
    fusionOn: raw.fusionOn === true,
    fusion: sanitizeFusion(raw.fusion),
    layer,
    reflection,
    realBoard: realBoard.snapshot(),
    reflectionBoard: reflectionBoard ? reflectionBoard.snapshot() : null,
    duel,
    boss,
    timeTrial: isRecord(raw.timeTrial) ? { remaining: Math.max(0, intOf(raw.timeTrial.remaining)), elapsed: Math.max(0, intOf(raw.timeTrial.elapsed)), paused: raw.timeTrial.paused === true, lost: raw.timeTrial.lost === true } : undefined,
    route: sanitizeRoute(raw.route),
    research: sanitizeResearch(raw.research),
    savedAt: Math.max(0, intOf(raw.savedAt, Date.now())),
  };
}

/** Короткая подпись для кнопки «Продолжить игру» в меню. */
export function resumeSummaryLabel(snapshot: ResumeSnapshot): string {
  const moves = `${snapshot.movesLeft} ${movesWord(snapshot.movesLeft)}`;
  if (snapshot.mode === 'duel' && snapshot.duel) {
    const opponent = DUELISTS.find((d) => d.id === snapshot.duel!.opponentId);
    return `Дуэль с ${opponent?.name ?? 'ботом'} · ${moves}`;
  }
  if (snapshot.mode === 'boss' && snapshot.boss) {
    const boss = bossById(snapshot.boss.bossId);
    return `Бой с ${boss?.name ?? 'стражем'} · ${moves}`;
  }
  return `Уровень ${snapshot.levelId} · ${moves}`;
}

export function movesWord(count: number): string {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return 'ход';
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'хода';
  return 'ходов';
}
