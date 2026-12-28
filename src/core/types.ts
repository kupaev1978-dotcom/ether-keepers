export const COLOR_COUNT = 6;

export const COLOR_NAMES = ['Рубин', 'Капля', 'Лист', 'Молния', 'Снежинка', 'Аметист'] as const;

export type Special = 'none' | 'rocketH' | 'rocketV' | 'dragon' | 'bomb' | 'sphere';

export interface Tile {
  id: number;
  color: number;
  special: Special;
}

export interface Pos {
  r: number;
  c: number;
}

export type Cell = Tile | null;

export interface LevelGoal {
  type: 'collect';
  color: number;
  count: number;
}

export interface LevelDef {
  id: number;
  island: number;
  name: string;
  width: number;
  height: number;
  moves: number;
  colors: number;
  seed: number;
  goals: LevelGoal[];
  tip?: string;
}

export interface CreatedSpecial {
  id: number;
  pos: Pos;
  special: Special;
  color: number;
}

export interface FallMove {
  id: number;
  col: number;
  fromRow: number;
  toRow: number;
}

export interface SpawnTile {
  id: number;
  col: number;
  row: number;
  color: number;
  special: Special;
}

export interface ShuffleEntry {
  id: number;
  r: number;
  c: number;
  color: number;
  special: Special;
}

export type Step =
  | { kind: 'swap'; a: Pos; b: Pos }
  | { kind: 'swapBack'; a: Pos; b: Pos }
  | { kind: 'clear'; cells: Pos[]; created: CreatedSpecial[]; combo: string | null }
  | { kind: 'fall'; moves: FallMove[]; spawns: SpawnTile[] }
  | { kind: 'shuffle'; layout: ShuffleEntry[] };

export interface MoveResult {
  steps: Step[];
  cascades: number;
  points: number;
  collected: number[];
  shuffled: boolean;
}

export interface MatchGroup {
  cells: Pos[];
  color: number;
  special: Special;
  pivot: Pos;
  size: number;
}

export const SPECIAL_LABELS: Record<Special, string> = {
  none: '',
  rocketH: 'Ракета',
  rocketV: 'Ракета',
  dragon: 'Дракончик',
  bomb: 'Бомба',
  sphere: 'Сфера',
};
