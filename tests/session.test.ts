import { describe, expect, it } from 'vitest';
import {
  canAct,
  createSessionState,
  enterCascade,
  enterMove,
  finishSession,
  isAiming,
  isBusy,
  isFinished,
  isPaused,
  pauseSession,
  resumeSession,
  settleAction,
  startAim,
  stopAim,
} from '../src/core/sessionState';

describe('Session state machine', () => {
  it('starts ready and supports aiming before a move', () => {
    let state = createSessionState();
    expect(canAct(state)).toBe(true);
    expect(isBusy(state)).toBe(false);
    state = startAim(state);
    expect(isAiming(state)).toBe(true);
    expect(canAct(state)).toBe(true);
    state = stopAim(state);
    expect(state.phase).toBe('ready');
  });

  it('moves through move and cascade back to ready without a result', () => {
    let state = enterMove(createSessionState());
    expect(state.phase).toBe('move');
    expect(isBusy(state)).toBe(true);
    expect(canAct(state)).toBe(false);
    state = enterCascade(state);
    expect(state.phase).toBe('cascade');
    expect(isBusy(state)).toBe(true);
    state = settleAction(state);
    expect(state.phase).toBe('ready');
    expect(canAct(state)).toBe(true);
  });

  it('keeps an open pause while a move finishes and restores it on resume', () => {
    let state = pauseSession(enterMove(createSessionState()));
    expect(isPaused(state)).toBe(true);
    expect(isBusy(state)).toBe(true);
    expect(resumeSession(state).phase).toBe('move');
    state = settleAction(state);
    expect(isPaused(state)).toBe(true);
    expect(isBusy(state)).toBe(false);
    expect(resumeSession(state).phase).toBe('ready');
  });

  it('keeps pause across cascade transitions and lets result replace it', () => {
    let state = enterCascade(pauseSession(enterMove(createSessionState())));
    expect(isPaused(state)).toBe(true);
    expect(isBusy(state)).toBe(true);
    state = finishSession(state);
    expect(isFinished(state)).toBe(true);
    expect(isPaused(state)).toBe(false);
    expect(isBusy(state)).toBe(false);
    expect(pauseSession(state)).toEqual(state);
    expect(resumeSession(state)).toEqual(state);
  });

  it('cancels aiming cleanly, including while paused', () => {
    let state = stopAim(pauseSession(startAim(createSessionState())));
    expect(state).toEqual({ phase: 'paused', resumePhase: 'ready' });
    state = resumeSession(state);
    expect(state.phase).toBe('ready');
    expect(canAct(state)).toBe(true);
  });
});
