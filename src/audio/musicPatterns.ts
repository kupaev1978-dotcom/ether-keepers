export interface MusicPattern {
  /** Semitone offsets from the island root, indexed by melody degree. */
  scale: readonly number[];
  /** One note degree or rest per sequencer step. */
  melody: readonly (number | null)[];
  /** Optional bass roots, one per 4/4 bar. */
  bassRoots: readonly number[] | null;
  /** Optional quiet building layer, aligned to the main melody steps. */
  waterwheelLayer: readonly (number | null)[] | null;
}

const DEFAULT_SCALE = [0, 2, 4, 7, 9, 12, 14, 16] as const;
const DEFAULT_MELODY = [0, 2, 4, 2, 5, 4, 2, 0, 1, 3, 5, 4, 2, 1, 0, 2, 4, 7, 5, 4, 2, 0, 1, 0] as const;

const AZURE_SCALE = [0, 2, 3, 5, 7, 9, 10, 12] as const;

/** Four bars in D Dorian: a rising water-call, a falling answer, then a tonic landing. */
const AZURE_MELODY = [
  0, null, 1, 2, 4, null, 3, 1,
  0, null, 1, 2, 3, null, 2, 1,
  6, null, 2, 3, 4, null, 3, 2,
  1, null, 3, 4, 6, null, 4, 0,
] as const;

/** D minor → G major → A minor → F major; degrees are indices into AZURE_SCALE. */
const AZURE_BASS_ROOTS = [0, 3, 4, 2] as const;

/** A quiet two-note-per-bar water-bell answer, unlocked with the restored waterwheel (slot 2). */
const WATERWHEEL_LAYER = [
  null, null, 7, null, null, 4, null, null,
  null, null, 5, null, null, 3, null, null,
  null, null, 4, null, null, 2, null, null,
  null, null, 7, null, null, 4, null, null,
] as const;

const DEFAULT_PATTERN: MusicPattern = {
  scale: DEFAULT_SCALE,
  melody: DEFAULT_MELODY,
  bassRoots: null,
  waterwheelLayer: null,
};

const AZURE_BASE_PATTERN: MusicPattern = {
  scale: AZURE_SCALE,
  melody: AZURE_MELODY,
  bassRoots: AZURE_BASS_ROOTS,
  waterwheelLayer: null,
};

const AZURE_WATERWHEEL_PATTERN: MusicPattern = {
  ...AZURE_BASE_PATTERN,
  waterwheelLayer: WATERWHEEL_LAYER,
};

export function musicPatternFor(islandId: number, restoredBuildings = 0): MusicPattern {
  if (islandId !== 2) return DEFAULT_PATTERN;
  // The second restoration slot is the waterwheel; later slots keep the same gentle layer.
  return restoredBuildings >= 2 ? AZURE_WATERWHEEL_PATTERN : AZURE_BASE_PATTERN;
}
