import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CAMPAIGN, manualLevelDef, type LevelPlan, type Tier } from '../src/core/campaign';
import { simulateLevel, type SimResult } from '../src/core/bot';
import { validateLevel } from '../src/core/levels';
import { createRng, hashSeed } from '../src/core/rng';
import type { BlockerKind, LevelDef, LevelGoal, LevelLayout, Pos } from '../src/core/types';

/**
 * Генератор кампании: строит раскладку каждого уровня по плану из
 * src/core/campaign.ts и подбирает число ходов ботом-симулятором так, чтобы
 * процент побед попадал в волну сложности. Результат — src/data/levels.json и
 * src/data/balance.json (200 прогонов на уровень). Запуск: npm run generate-levels
 */

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CAL_RUNS = 80;
const FINAL_RUNS = 200;
const UPDATED = '2027-01-01';
const MIN_MANUAL_MOVES = 8;
const MIN_GENERATED_MOVES = 12;
const BUFFER_MOVES = 5;
const MAX_GENERATED_MOVES = 48;
// If a tier's win-rate floor is unreachable, keep the previously shipped fallback cap.
const FALLBACK_GENERATED_MOVES = 44;

interface Target {
  win: [number, number];
}

const TARGETS: Record<Tier, Target> = {
  intro: { win: [0.96, 1.0] },
  growth: { win: [0.84, 0.98] },
  peak: { win: [0.6, 0.82] },
  rest: { win: [0.93, 1.0] },
};

function scaled(n: number, scale: number): number {
  if (n <= 0) return 0;
  return Math.max(1, Math.round(n * scale));
}

function hpArray(total: number, hp2: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < total; i++) out.push(i < hp2 ? 2 : 1);
  return out;
}

function buildLevel(plan: LevelPlan, scale: number): LevelDef {
  const W = plan.width;
  const H = plan.height;
  const rng = createRng(hashSeed('layout', plan.id, plan.seed));
  const hard = new Set<number>(); // блокеры и артефакты
  const soft = new Set<number>(); // лёд, туман, тьма, цепи, ключи
  const path = new Set<number>(); // порталы и конвейеры
  const artifactCols = new Map<number, number>();
  const idx = (r: number, c: number): number => r * W + c;
  const rc = (i: number): Pos => ({ r: Math.floor(i / W), c: i % W });
  const allCells: number[] = [];
  for (let i = 0; i < W * H; i++) allCells.push(i);
  const shuffled = (): number[] => rng.shuffle([...allCells]);

  const layout: Omit<Required<LevelLayout>, 'cloudRoute'> = {
    holes: [],
    blockers: [],
    ice: [],
    fog: [],
    dark: [],
    chains: [],
    keys: [],
    artifacts: [],
    portals: [],
    belts: [],
    heat: [],
    shift: [],
    crystal: [],
    forge: [],
    forgeThreshold: 3,
    gravity: 'down',
  };

  // 0. Маска поля: дырки по краям, не больше трети поля и не больше двух на линию.
  const holeCols = new Set<number>();
  const holeCount = plan.holes > 0 ? Math.min(10, Math.max(1, Math.floor((W * H) / 3)), scaled(plan.holes, scale)) : 0;
  if (holeCount > 0) {
    const edge: number[] = [];
    for (let r = 0; r < H; r++) {
      for (let c = 0; c < W; c++) {
        if (r === 0 || r === H - 1 || c === 0 || c === W - 1) edge.push(idx(r, c));
      }
    }
    rng.shuffle(edge);
    const rowUse = new Array<number>(H).fill(0);
    const colUse = new Array<number>(W).fill(0);
    for (const i of edge) {
      if (layout.holes.length >= holeCount) break;
      const { r, c } = rc(i);
      if (rowUse[r]! >= 2 || colUse[c]! >= 2) continue;
      rowUse[r] = rowUse[r]! + 1;
      colUse[c] = colUse[c]! + 1;
      layout.holes.push({ r, c });
      hard.add(i);
      holeCols.add(c);
    }
  }

  // 1. Артефакты: разные колонки, предпоследний ряд (до низа — один шаг); путь вниз свободен.
  const artifactCount = scaled(plan.artifacts, scale);
  if (artifactCount > 0) {
    const cols = plan.id === 41
      ? [3]
      : Array.from({ length: W }, (_, i) => i).filter((c) => !holeCols.has(c));
    for (const c of rng.shuffle(cols)) {
      if (layout.artifacts.length >= artifactCount) break;
      const r = plan.id === 41 ? H - 3 : H - 2;
      const i = idx(r, c);
      if (hard.has(i)) continue;
      layout.artifacts.push({ r, c });
      hard.add(i);
      artifactCols.set(c, r);
    }
  }
  const inArtifactPath = (r: number, c: number): boolean => {
    const top = artifactCols.get(c);
    return top !== undefined && r > top;
  };

  // 2. Блокеры: замки, ящики, лианы, камни.
  const placeBlockers = (kind: BlockerKind, count: number, hps: number[]): void => {
    if (count <= 0) return;
    let placed = 0;
    for (const i of shuffled()) {
      if (placed >= count) break;
      const { r, c } = rc(i);
      if (hard.has(i) || soft.has(i) || path.has(i)) continue;
      if (inArtifactPath(r, c)) continue;
      if (kind === 'lock' && artifactCols.has(c)) continue;
      layout.blockers.push({ r, c, kind, hp: hps[placed] ?? 1 });
      hard.add(i);
      placed++;
    }
  };
  placeBlockers('lock', plan.locks.length, plan.locks);
  const crateTotal = scaled(plan.crate, scale);
  placeBlockers('crate', crateTotal, hpArray(crateTotal, Math.min(crateTotal, scaled(plan.crateHp2, scale))));
  const vineTotal = scaled(plan.vine, scale);
  placeBlockers('vine', vineTotal, hpArray(vineTotal, plan.vineHp2 > 0 ? Math.min(vineTotal, scaled(plan.vineHp2, scale)) : 0));
  const stoneTotal = scaled(plan.stone, scale);
  placeBlockers('stone', stoneTotal, hpArray(stoneTotal, plan.stoneHp2 > 0 ? Math.min(stoneTotal, scaled(plan.stoneHp2, scale)) : 0));

  // 3. Порталы: пары свободных клеток подальше друг от друга.
  const portalPairs = scaled(plan.portals, scale);
  if (portalPairs > 0) {
    const candidates = shuffled().filter((i) => {
      const { r, c } = rc(i);
      return !hard.has(i) && !soft.has(i) && !path.has(i) && !inArtifactPath(r, c);
    });
    for (let p = 0; p < portalPairs && candidates.length >= 2; p++) {
      const a = candidates.shift()!;
      const pa = rc(a);
      let partnerAt = -1;
      for (let j = 0; j < candidates.length; j++) {
        const pb = rc(candidates[j]!);
        if (Math.abs(pa.r - pb.r) + Math.abs(pa.c - pb.c) > 2) {
          partnerAt = j;
          break;
        }
      }
      if (partnerAt < 0) break;
      const b = candidates.splice(partnerAt, 1)[0]!;
      layout.portals.push({ a: pa, b: rc(b) });
      path.add(a);
      path.add(b);
    }
  }

  // 4. Конвейеры: кольца 2×2 или по периметру 3×3.
  const beltCount = scaled(plan.belts, scale);
  for (let b = 0; b < beltCount; b++) {
    const options: Pos[][] = [];
    for (let r = 0; r <= H - 2; r++) {
      for (let c = 0; c <= W - 2; c++) {
        options.push([
          { r, c },
          { r, c: c + 1 },
          { r: r + 1, c: c + 1 },
          { r: r + 1, c },
        ]);
        if (r <= H - 3 && c <= W - 3) {
          options.push([
            { r, c },
            { r, c: c + 1 },
            { r, c: c + 2 },
            { r: r + 1, c: c + 2 },
            { r: r + 2, c: c + 2 },
            { r: r + 2, c: c + 1 },
            { r: r + 2, c },
            { r: r + 1, c },
          ]);
        }
      }
    }
    rng.shuffle(options);
    for (const cells of options) {
      const free = cells.every((p) => {
        const i = idx(p.r, p.c);
        return !hard.has(i) && !soft.has(i) && !path.has(i) && !inArtifactPath(p.r, p.c);
      });
      if (!free) continue;
      layout.belts.push({ cells, dir: rng.next() < 0.5 ? 1 : -1 });
      for (const p of cells) path.add(idx(p.r, p.c));
      break;
    }
  }

  // 5. Клеточные механики: лёд, туман, тьма, цепи, ключи.
  const placeSoft = (count: number, apply: (p: Pos, k: number) => void): number => {
    if (count <= 0) return 0;
    let placed = 0;
    for (const i of shuffled()) {
      if (placed >= count) break;
      const { r, c } = rc(i);
      if (hard.has(i) || soft.has(i) || path.has(i) || inArtifactPath(r, c)) continue;
      apply({ r, c }, placed);
      soft.add(i);
      placed++;
    }
    return placed;
  };
  const iceTotal = scaled(plan.ice, scale);
  const iceHp2 = plan.iceHp2 > 0 ? Math.min(iceTotal, scaled(plan.iceHp2, scale)) : 0;
  const icePlaced = placeSoft(iceTotal, (p, k) => layout.ice.push({ ...p, hp: k < iceHp2 ? 2 : 1 }));
  const fogPlaced = placeSoft(scaled(plan.fog, scale), (p) => layout.fog.push({ ...p }));
  const darkPlaced = placeSoft(scaled(plan.dark, scale), (p) => layout.dark.push({ ...p }));
  const chainTotal = scaled(plan.chain, scale);
  const chainHp2 = plan.chainHp2 > 0 ? Math.min(chainTotal, scaled(plan.chainHp2, scale)) : 0;
  const chainPlaced = placeSoft(chainTotal, (p, k) => layout.chains.push({ ...p, hp: k < chainHp2 ? 2 : 1 }));
  placeSoft(scaled(plan.keys, scale), (p) => layout.keys.push({ ...p }));
  const heatTotal = scaled(plan.heat, scale);
  const heatHp2 = plan.heatHp2 > 0 ? Math.min(heatTotal, scaled(plan.heatHp2, scale)) : 0;
  const heatPlaced = placeSoft(heatTotal, (p, k) => layout.heat.push({ ...p, hp: k < heatHp2 ? 2 : 1 }));
  placeSoft(scaled(plan.shift, scale), (p) => layout.shift.push({ ...p }));

  // Цели: препятствия считаются по факту расстановки.
  const goals: LevelGoal[] = [];
  for (const c of plan.collect) {
    if (c.color < 0 || c.color >= plan.colors) continue;
    goals.push({ type: 'collect', color: c.color, count: Math.max(3, Math.round(c.count * scale)) });
  }
  for (const kind of plan.breaks) {
    let count = 0;
    if (kind === 'ice') count = icePlaced + Math.min(icePlaced, iceHp2);
    else if (kind === 'fog') count = fogPlaced;
    else if (kind === 'chain') count = chainPlaced + Math.min(chainPlaced, chainHp2);
    else if (kind === 'dark') count = darkPlaced;
    else if (kind === 'heat') {
      count = heatPlaced + Math.min(heatPlaced, heatHp2);
      if (plan.id === 246) count = Math.max(1, count - 1);
    }
    else count = layout.blockers.filter((bl) => bl.kind === kind).length;
    if (count > 0) goals.push({ type: 'break', obstacle: kind, count });
  }
  if (plan.clearGoal) {
    // Считаем так же, как игра: блокер засчитывается один раз при разрушении,
    // лёд, цепи и перегрев — по слоям. Цель — снять большую часть объектов.
    let objects = layout.blockers.length;
    for (const p of layout.ice) objects += p.hp ?? 1;
    for (const p of layout.heat) objects += p.hp ?? 1;
    for (const p of layout.chains) objects += p.hp ?? 1;
    objects += layout.fog.length + layout.dark.length;
    if (objects > 0) goals.push({ type: 'clear', count: Math.min(objects, Math.max(1, Math.ceil(objects * 0.6))) });
  }
  if (plan.scoreGoal > 0) goals.push({ type: 'score', count: plan.scoreGoal });
  if (plan.comboGoal > 0) goals.push({ type: 'combo', count: plan.comboGoal });
  if (plan.drop && layout.artifacts.length > 0) goals.push({ type: 'drop', count: layout.artifacts.length });
  if (plan.light && darkPlaced > 0) goals.push({ type: 'light', count: darkPlaced });

  const clean: LevelLayout = {};
  if (layout.holes.length) clean.holes = layout.holes;
  if (layout.blockers.length) clean.blockers = layout.blockers;
  if (layout.ice.length) clean.ice = layout.ice;
  if (layout.fog.length) clean.fog = layout.fog;
  if (layout.dark.length) clean.dark = layout.dark;
  if (layout.chains.length) clean.chains = layout.chains;
  if (layout.keys.length) clean.keys = layout.keys;
  if (layout.artifacts.length) clean.artifacts = layout.artifacts;
  if (layout.portals.length) clean.portals = layout.portals;
  if (layout.belts.length) clean.belts = layout.belts;
  if (layout.heat.length) clean.heat = layout.heat;
  if (layout.shift.length) clean.shift = layout.shift;
  const hasLayout = Object.keys(clean).length > 0;

  const level: LevelDef = {
    id: plan.id,
    island: plan.island,
    name: plan.name,
    width: W,
    height: H,
    moves: plan.baseMoves,
    colors: plan.colors,
    seed: plan.seed,
    goals,
  };
  if (plan.tip) level.tip = plan.tip;
  if (hasLayout) level.layout = clean;
  return level;
}

interface BalanceRow {
  id: number;
  runs: number;
  wins: number;
  losses: number;
  winRate: number;
  avgMovesLeft: number;
  avgScore: number;
  moves: number;
  minimumMoves: number | null;
  medianMoves: number | null;
  minimumWinningRun: SimResult['minimumWinningRun'];
}

interface BalanceFile {
  version: number;
  updated: string;
  runsPerLevel: number;
  levels: BalanceRow[];
}

/** Calibration budget that clears the tier's win-rate floor; not a reported move count. */
function minimumBudgetForWinRate(level: LevelDef, minMoves: number, maxMoves: number, winFloor: number): number | null {
  if (simulateLevel({ ...level, moves: maxMoves }, CAL_RUNS).winRate < winFloor) return null;
  let low = minMoves;
  let high = maxMoves;
  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    if (simulateLevel({ ...level, moves: mid }, CAL_RUNS).winRate >= winFloor) high = mid;
    else low = mid + 1;
  }
  return low;
}

function calibrate(plan: LevelPlan): { level: LevelDef; balance: BalanceRow } {
  const manual = manualLevelDef(plan);
  const targets = TARGETS[plan.tier];
  if (manual) {
    const errors = validateLevel(manual);
    if (errors.length > 0) throw new Error(`Ручной уровень ${plan.id} не прошёл проверку: ${errors.join(', ')}`);
    const targetBudget = minimumBudgetForWinRate(manual, MIN_MANUAL_MOVES, 47, targets.win[0]);
    let tuned = targetBudget === null ? manual : { ...manual, moves: Math.min(50, targetBudget + BUFFER_MOVES) };
    let sim = simulateLevel(tuned, FINAL_RUNS);
    for (let buffer = BUFFER_MOVES; targetBudget !== null && sim.winRate < targets.win[0] && buffer < 7 && tuned.moves < 50; buffer++) {
      tuned = { ...tuned, moves: tuned.moves + 1 };
      sim = simulateLevel(tuned, FINAL_RUNS);
    }
    if (sim.winRate < 0.5) throw new Error(`Ручной уровень ${plan.id} слишком сложный: ${sim.winRate}`);
    return {
      level: tuned,
      balance: {
        id: tuned.id,
        runs: sim.runs,
        wins: sim.wins,
        losses: sim.runs - sim.wins,
        winRate: Math.round(sim.winRate * 10000) / 10000,
        avgMovesLeft: Math.round(sim.avgMovesLeft * 100) / 100,
        avgScore: Math.round(sim.avgScore),
        moves: tuned.moves,
        minimumMoves: sim.minimumMoves,
        medianMoves: sim.medianMoves,
        minimumWinningRun: sim.minimumWinningRun,
      },
    };
  }
  const scales = [1, 0.85, 0.7, 0.55, 0.45];
  let chosen: LevelDef | null = null;
  let chosenBudget: number | null = null;
  let chosenSim: SimResult | null = null;
  let fallback: { level: LevelDef; sim: SimResult } | null = null;

  for (const scale of scales) {
    const base = buildLevel(plan, scale);
    if (base.goals.length === 0) continue;
    const targetBudget = minimumBudgetForWinRate(base, MIN_GENERATED_MOVES, MAX_GENERATED_MOVES - 3, targets.win[0]);
    if (targetBudget === null) {
      const candidate = { ...base, moves: FALLBACK_GENERATED_MOVES };
      const sim = simulateLevel(candidate, FINAL_RUNS);
      if (!fallback || sim.winRate > fallback.sim.winRate) fallback = { level: candidate, sim };
      continue;
    }
    let candidate = { ...base, moves: Math.min(MAX_GENERATED_MOVES, targetBudget + BUFFER_MOVES) };
    let sim = simulateLevel(candidate, FINAL_RUNS);
    while (sim.winRate < targets.win[0] && candidate.moves < Math.min(MAX_GENERATED_MOVES, targetBudget + 7)) {
      candidate = { ...candidate, moves: candidate.moves + 1 };
      sim = simulateLevel(candidate, FINAL_RUNS);
    }
    if (sim.winRate >= targets.win[0]) {
      chosen = candidate;
      chosenBudget = targetBudget;
      chosenSim = sim;
      break;
    }
    if (!fallback || sim.winRate > fallback.sim.winRate) fallback = { level: candidate, sim };
  }

  let level = chosen ?? fallback?.level ?? null;
  let sim = chosenSim ?? fallback?.sim ?? null;
  if (!level || !sim) throw new Error(`Не удалось собрать уровень ${plan.id}`);
  // Last-resort safety: a level must never be a wall, even if no tested layout
  // reached its tier target with room for the five-move buffer.
  for (let i = 0; i < 6 && sim.winRate < 0.55 && level.moves < MAX_GENERATED_MOVES; i++) {
    level = { ...level, moves: level.moves + 2 };
    sim = simulateLevel(level, FINAL_RUNS);
  }
  if (sim.winRate < 0.55) {
    const light = buildLevel(plan, 0.3);
    if (light.goals.length > 0) {
      const safety: LevelDef = { ...light, moves: MAX_GENERATED_MOVES };
      const safetySim = simulateLevel(safety, FINAL_RUNS);
      if (safetySim.winRate > sim.winRate) {
        level = safety;
        sim = safetySim;
      }
    }
  }
  const errors = validateLevel(level);
  if (errors.length > 0) throw new Error(`Уровень ${plan.id} не прошёл проверку: ${errors.join(', ')}`);
  return {
    level,
    balance: {
      id: level.id,
      runs: sim.runs,
      wins: sim.wins,
      losses: sim.runs - sim.wins,
      winRate: Math.round(sim.winRate * 10000) / 10000,
      avgMovesLeft: Math.round(sim.avgMovesLeft * 100) / 100,
      avgScore: Math.round(sim.avgScore),
      moves: level.moves,
      minimumMoves: sim.minimumMoves,
      medianMoves: sim.medianMoves,
      minimumWinningRun: sim.minimumWinningRun,
    },
  };
}

const started = Date.now();
const levels: LevelDef[] = [];
const balance: BalanceRow[] = [];
for (const plan of CAMPAIGN) {
  const { level, balance: row } = calibrate(plan);
  levels.push(level);
  balance.push(row);
  console.log(
    `#${String(plan.id).padStart(2, ' ')} ${plan.name.padEnd(26, ' ')} ${plan.tier.padEnd(6)} ` +
      `мин ${String(row.minimumMoves ?? '—').padStart(2, ' ')} медиана ${String(row.medianMoves ?? '—').padStart(4, ' ')}  ` +
      `ходов ${String(level.moves).padStart(2, ' ')}  побед ${String(row.wins).padStart(3, ' ')}/${row.runs} (${(row.winRate * 100).toFixed(1).padStart(5, ' ')}%)  ` +
      `запас ${row.avgMovesLeft.toFixed(1).padStart(4, ' ')}`,
  );
}

// The campaign generator owns levels 1–300. Preserve balance rows belonging
// to separately generated islands so CI calibration cannot delete them.
const existingBalance = JSON.parse(readFileSync(join(ROOT, 'src/data/balance.json'), 'utf8')) as BalanceFile;
const generatedIds = new Set(balance.map((row) => row.id));
const preservedBalance = existingBalance.levels.filter((row) => !generatedIds.has(row.id));
balance.push(...preservedBalance);
balance.sort((a, b) => a.id - b.id);

writeFileSync(join(ROOT, 'src/data/levels.json'), `${JSON.stringify({ version: 2, levels }, null, 2)}\n`, 'utf8');
writeFileSync(
  join(ROOT, 'src/data/balance.json'),
  `${JSON.stringify({ version: 2, updated: UPDATED, runsPerLevel: FINAL_RUNS, levels: balance }, null, 2)}\n`,
  'utf8',
);
console.log(`Готово: ${levels.length} уровней, ${FINAL_RUNS} прогонов на уровень, ${((Date.now() - started) / 1000).toFixed(1)} с`);
