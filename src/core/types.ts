export const COLOR_COUNT = 6;

/** Цвет бонуса: бонус — самостоятельная фишка без стихии. */
export const NO_COLOR = -1;

export const COLOR_NAMES = ['Огненный рубин', 'Капля росы', 'Лист жизни', 'Гроза-молния', 'Снежинка стужи', 'Аметист эфира'] as const;

export type Special = 'none' | 'rocketH' | 'rocketV' | 'dragon' | 'bomb' | 'sphere';

/** Все виды препятствий и клеточных механик, которые считаются в целях. */
export type ObstacleKind = 'ice' | 'fog' | 'dark' | 'chain' | 'crate' | 'stone' | 'vine' | 'lock' | 'heat' | 'root' | 'thorn' | 'mirror';

/** Препятствия, которые занимают клетку целиком (в ней нет фишки). */
export type BlockerKind = 'crate' | 'stone' | 'vine' | 'lock' | 'root' | 'thorn' | 'mirror';

export const OBSTACLE_NAMES: Record<ObstacleKind, string> = {
  ice: 'ледяную печать',
  fog: 'туман забвения',
  dark: 'затмение',
  chain: 'путы',
  crate: 'запечатанные узлы',
  stone: 'руинные блоки',
  vine: 'лианы забвения',
  lock: 'печати замка',
  heat: 'раскалённые печати',
  root: 'корни скверны',
  thorn: 'шипы забвения',
  mirror: 'зеркальные печати',
};

export const BLOCKER_KINDS: BlockerKind[] = ['crate', 'stone', 'vine', 'lock', 'root', 'thorn', 'mirror'];

export type ObstacleCounts = Record<ObstacleKind, number>;

export interface Tile {
  id: number;
  /** Цвет стихии; у бонуса NO_COLOR (-1). */
  color: number;
  special: Special;
  /** Цепи на фишке: пока больше нуля, фишку нельзя двигать. */
  chain?: number;
  /** Ключ на фишке: её сбор снимает один слой замка. */
  key?: boolean;
}

/** Блокер, занимающий клетку: ящик, камень, лианы, замок или корни. */
export interface Blocker {
  kind: BlockerKind;
  hp: number;
}

/** Артефакт: падает вниз, собирается на нижнем ряду. */
export interface Artifact {
  id: number;
}

export interface Pos {
  r: number;
  c: number;
}

/** Контентное описание зеркальной клетки острова 11. */
export interface MirrorCellDef extends Pos {
  /** Сколько успешных ходов по клетке нужно до отражения. */
  charge: number;
}

/**
 * Отражение Эфира: второй слой поля. Игрок переходит туда на несколько
 * ходов, зажигает руны, освещает путь света и освобождает существо.
 */
export interface ReflectionDef {
  /** Сколько ходов длится один переход в Отражение. */
  moves: number;
  /** Сколько обычных ходов нужно пройти до нового открытия Отражения. */
  every: number;
  /** Руны в слое Отражения (по порядку пути света). */
  runes: Pos[];
  /** Клетки пути света от первой руны к существу. */
  path: Pos[];
  /** Клетка существа в слое Отражения. */
  creature: Pos;
  creatureName: string;
  /** Необязательный seed слоя Отражения. */
  seed?: number;
}

export type Cell = Tile | null;

export type LevelGoal =
  | { type: 'collect'; color: number; count: number }
  | { type: 'break'; obstacle: ObstacleKind; count: number }
  | { type: 'drop'; count: number }
  | { type: 'light'; count: number }
  | { type: 'clear'; count: number }
  | { type: 'score'; count: number }
  | { type: 'combo'; count: number }
  | { type: 'rescue'; count: number };

export interface LayoutBlocker {
  r: number;
  c: number;
  kind: BlockerKind;
  hp?: number;
}

export interface LayoutCell {
  r: number;
  c: number;
  hp?: number;
}

export interface LayoutPortal {
  a: Pos;
  b: Pos;
}

export interface LayoutBelt {
  cells: Pos[];
  dir: 1 | -1;
}

export interface CloudRouteEncounter {
  id: string;
  resident: string;
  hint: string;
  afterTurn: number;
}

export interface CloudRouteLayout {
  /** Минимум два независимых воспроизводимых пути победы. */
  paths: Pos[][];
  pathLength: number;
  destroyEvery: number;
  restoreEvery: number;
  encounters?: CloudRouteEncounter[];
}

export interface ResearchDef {
  hidden: Pos[];
  mines: Pos[];
  elevators: Pos[];
  safePoints: Pos[];
  required: number;
  revealEvery: number;
  safePointEvery: number;
  elevatorEvery: number;
  revealReason: string;
}

/** Необязательное описание препятствий и механизмов уровня. */
export type GravityDirection = 'down' | 'up' | 'left' | 'right';

export interface TimeBonuses {
  triple: number; rocket: number; bomb: number; helper: number; sphere: number; bundle: number; cascade: [number, number];
}
export interface TimeTrialDef { seconds: number; capSeconds: number; timeBonuses: TimeBonuses; }

export interface LevelLayout {
  /** Клетки-дырки: маска нестандартной формы поля. */
  holes?: Pos[];
  blockers?: LayoutBlocker[];
  ice?: LayoutCell[];
  fog?: LayoutCell[];
  dark?: LayoutCell[];
  chains?: LayoutCell[];
  keys?: LayoutCell[];
  artifacts?: LayoutCell[];
  portals?: LayoutPortal[];
  belts?: LayoutBelt[];
  /** Перегретые клетки: фишка не двигается, перегрев снимается взрывом. */
  heat?: LayoutCell[];
  /** Изменяющиеся клетки: после каждого хода цвет фишки в них меняется. */
  shift?: LayoutCell[];
  crystal?: Pos[];
  forge?: Pos[];
  forgeThreshold?: number;
  gravity?: GravityDirection;
  cloudRoute?: CloudRouteLayout;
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
  layout?: LevelLayout;
  /** Слой Отражения Эфира (уровни 11–20). */
  reflection?: ReflectionDef;
  /** Зеркальные клетки острова 11; отсутствие поля означает обычный уровень. */
  mirrorCells?: MirrorCellDef[];
  timeTrial?: TimeTrialDef;
  /** Ограниченная видимость и исследование подземного слоя Эфира. */
  research?: ResearchDef;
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
  /** Заполнено, только если фишка прошла через портал: колонка старта. */
  fromCol?: number;
  /** Клетка выхода из парного портала (если фишка телепортировалась). */
  teleport?: Pos;
}

export interface ArtifactMove {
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
  key?: boolean;
  /** true — фишка появилась прямо в клетке (под ней стена: блокер, лёд или артефакт). */
  inPlace?: boolean;
}

export interface ShuffleEntry {
  id: number;
  r: number;
  c: number;
  color: number;
  special: Special;
}

export interface BeltMove {
  id: number;
  fromRow: number;
  fromCol: number;
  toRow: number;
  toCol: number;
}

/** Одно попадание по препятствию или клеточной механике. */
export interface ObstacleHit {
  r: number;
  c: number;
  kind: ObstacleKind;
  /** Осталось прочности после удара (0 — снято). */
  hp: number;
  destroyed: boolean;
}

export type Step =
  | { kind: 'swap'; a: Pos; b: Pos }
  | { kind: 'mirror'; a: Pos; b: Pos; charge: number }
  | { kind: 'swapBack'; a: Pos; b: Pos }
  | { kind: 'clear'; cells: Pos[]; created: CreatedSpecial[]; combo: string | null; hits: ObstacleHit[] }
  | {
      kind: 'fall';
      moves: FallMove[];
      spawns: SpawnTile[];
      artifactMoves: ArtifactMove[];
      collected: Pos[];
    }
  | { kind: 'belt'; moves: BeltMove[] }
  | { kind: 'shift'; entries: { r: number; c: number; color: number }[] }
  | { kind: 'shuffle'; layout: ShuffleEntry[] };

export interface MoveResult {
  steps: Step[];
  cascades: number;
  points: number;
  collected: number[];
  breaks: ObstacleCounts;
  dropped: number;
  /** Сколько комбо случилось за ход: связки двух бонусов и каскады от 2. */
  combos: number;
  /** Число успешно выполненных отражённых обменов за ход. */
  mirrored?: number;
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
  rocketH: 'Стрела рассвета',
  rocketV: 'Стрела рассвета',
  dragon: 'Вестник Эфира',
  bomb: 'Ядро Эфира',
  sphere: 'Резонансная сфера',
};
