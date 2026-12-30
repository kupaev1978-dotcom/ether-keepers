/**
 * Единое состояние партии: ход, каскад, прицеливание, пауза и результат
 * переключаются только через эти переходы, поэтому несовместимые фазы
 * (например, пауза поверх результата) невозможны.
 */

export type ActivePhase = 'ready' | 'aiming' | 'move' | 'cascade';
export type SessionPhase = ActivePhase | 'paused' | 'result';

export interface SessionState {
  phase: SessionPhase;
  /** С какой фазы партия ушла на паузу; null во всех остальных фазах. */
  resumePhase: ActivePhase | null;
}

export function createSessionState(): SessionState {
  return { phase: 'ready', resumePhase: null };
}

export function canAct(state: SessionState): boolean {
  return state.phase === 'ready' || state.phase === 'aiming';
}

export function isAiming(state: SessionState): boolean {
  return state.phase === 'aiming';
}

export function isPaused(state: SessionState): boolean {
  return state.phase === 'paused';
}

export function isFinished(state: SessionState): boolean {
  return state.phase === 'result';
}

/** Идёт ли ещё анимация хода или каскада, в том числе под открытой паузой. */
export function isBusy(state: SessionState): boolean {
  const active = state.phase === 'paused' ? state.resumePhase : state.phase;
  return active === 'move' || active === 'cascade';
}

export function startAim(state: SessionState): SessionState {
  if (!canAct(state)) return state;
  return { phase: 'aiming', resumePhase: null };
}

export function stopAim(state: SessionState): SessionState {
  if (state.phase === 'aiming') return { phase: 'ready', resumePhase: null };
  if (state.phase === 'paused' && state.resumePhase === 'aiming') {
    return { phase: 'paused', resumePhase: 'ready' };
  }
  return state;
}

export function enterMove(state: SessionState): SessionState {
  if (state.phase === 'result') return state;
  if (state.phase === 'paused') return state.resumePhase === null ? state : { phase: 'paused', resumePhase: 'move' };
  return { phase: 'move', resumePhase: null };
}

export function enterCascade(state: SessionState): SessionState {
  if (state.phase === 'result') return state;
  if (state.phase === 'paused') return state.resumePhase === null ? state : { phase: 'paused', resumePhase: 'cascade' };
  return { phase: 'cascade', resumePhase: null };
}

/** Действие завершилось без результата партии; открытая пауза остаётся. */
export function settleAction(state: SessionState): SessionState {
  if (state.phase === 'paused' && (state.resumePhase === 'move' || state.resumePhase === 'cascade')) {
    return { phase: 'paused', resumePhase: 'ready' };
  }
  if (state.phase === 'move' || state.phase === 'cascade') return { phase: 'ready', resumePhase: null };
  return state;
}

export function pauseSession(state: SessionState): SessionState {
  if (state.phase === 'ready' || state.phase === 'aiming' || state.phase === 'move' || state.phase === 'cascade') {
    return { phase: 'paused', resumePhase: state.phase };
  }
  return state;
}

export function resumeSession(state: SessionState): SessionState {
  if (state.phase !== 'paused') return state;
  return { phase: state.resumePhase ?? 'ready', resumePhase: null };
}

/** Партия окончена: результат важнее паузы и не может быть ею перекрыт. */
export function finishSession(state: SessionState): SessionState {
  return { phase: 'result', resumePhase: null };
}
