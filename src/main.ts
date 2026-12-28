import './style.css';
import roadmapData from '../roadmap.json';
import { audio } from './audio/audio';
import { Board } from './core/board';
import {
  BOOSTER_DEFS,
  DAILY_REWARDS,
  WEEKLY_CHEST_REWARD,
  WEEKLY_CHEST_TARGET,
  WHEEL_SLICES,
  addQuestProgress,
  applyLevelOutcome,
  buyBooster,
  claimDaily,
  claimQuest,
  claimWeeklyChest,
  claimableCount,
  dailyClaimable,
  dailyRewardIndexOf,
  ensureQuests,
  localDayKey,
  obstacleHitsTotal,
  questTitle,
  rewardIcon,
  rewardText,
  spinWheel,
  startingSpecialsForStreak,
  weeklyChestClaimable,
  wheelClaimable,
  type QuestItemState,
  type Reward,
} from './core/economy';
import {
  addResultToProgress,
  emptyProgress,
  goalCurrent,
  goalsComplete,
  type GoalProgress,
} from './core/goals';
import { getIsland, getLevel, LEVELS, LEVELS_PER_ISLAND, levelsOfIsland, playableIslands, validateLevel } from './core/levels';
import {
  COLOR_NAMES,
  OBSTACLE_NAMES,
  SPECIAL_LABELS,
  type LevelGoal,
  type MoveResult,
  type ObstacleKind,
  type Pos,
  type Special,
  type Step,
} from './core/types';
import { BoardView } from './render/boardView';
import {
  defaultSave,
  downloadSaveFile,
  importSaveText,
  loadSave,
  persistSave,
  type SaveData,
} from './save/db';

const VERSION = '0.3.2';
const $ = <T extends HTMLElement>(id: string): T => {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Элемент #${id} не найден`);
  return el as T;
};

type Screen = 'menu' | 'map' | 'game' | 'roadmap' | 'rewards';

interface Session {
  levelId: number;
  board: Board;
  movesLeft: number;
  movesUsed: number;
  score: number;
  progress: GoalProgress;
  busy: boolean;
  paused: boolean;
  finished: boolean;
  starterUsed: boolean;
  pendingStarters: { pos: Pos; special: Special }[];
  lastActionAt: number;
}

interface LevelOutcome {
  coins: number;
  streak: number;
  streakBest: number;
  bonus: Reward | null;
  streakBroken: boolean;
}

let save: SaveData = defaultSave();
let view: BoardView | null = null;
let session: Session | null = null;
let hintTimer: number | null = null;
let hammerPick = false;
let lastOutcome: LevelOutcome | null = null;
let wheelRotation = 0;
let wheelBusy = false;

// ------------------------------------------------------------------ screens

const SCREENS: Screen[] = ['menu', 'map', 'game', 'roadmap', 'rewards'];

function showScreen(name: Screen): void {
  hideToast();
  for (const s of SCREENS) {
    const el = $(`screen-${s}`);
    el.classList.toggle('active', s === name);
  }
  if (name === 'map') renderMap();
  if (name === 'menu') renderMenu();
  if (name === 'roadmap') renderRoadmap();
  if (name === 'rewards') renderRewards();
}

function applySettings(): void {
  audio.setSound(save.settings.sound);
  audio.setMusic(save.settings.music);
  document.documentElement.dataset.reduceMotion = save.settings.reduceMotion ? '1' : '0';
  $<HTMLInputElement>('opt-sound').checked = save.settings.sound;
  $<HTMLInputElement>('opt-music').checked = save.settings.music;
  $<HTMLInputElement>('opt-motion').checked = save.settings.reduceMotion;
  $<HTMLInputElement>('opt-colorblind').checked = save.settings.colorblind;
  $<HTMLInputElement>('opt-lives').checked = save.settings.lives;
  $('menu-version').textContent = `v${VERSION}`;
}

let saveTimer: number | null = null;
function scheduleSave(): void {
  if (saveTimer !== null) clearTimeout(saveTimer);
  saveTimer = window.setTimeout(() => {
    saveTimer = null;
    void persistSave(save);
  }, 250);
}

// ------------------------------------------------------------------ menu

function renderMenu(): void {
  const totalStars = Object.values(save.progress.stars).reduce((a, b) => a + b, 0);
  $('menu-stars').textContent = `★ ${totalStars}`;
  $('menu-rewards-badge').hidden = claimableCount(save, localDayKey()) === 0;
}

function openOverlay(id: string): void {
  $(id).classList.add('open');
}

function closeOverlay(id: string): void {
  $(id).classList.remove('open');
}

let toastTimer: number | null = null;
function toast(text: string): void {
  const el = $('toast');
  el.textContent = text;
  el.classList.add('show');
  if (toastTimer !== null) clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => el.classList.remove('show'), 2200);
}

function hideToast(): void {
  if (toastTimer !== null) {
    clearTimeout(toastTimer);
    toastTimer = null;
  }
  document.getElementById('toast')?.classList.remove('show');
}

// ------------------------------------------------------------------ map

let mapIsland: number | null = null;

function islandUnlocked(islandId: number): boolean {
  return save.progress.unlocked >= (islandId - 1) * LEVELS_PER_ISLAND + 1;
}

function renderMap(): void {
  const totalStars = Object.values(save.progress.stars).reduce((a, b) => a + b, 0);
  $('map-stars').textContent = `★ ${totalStars}`;
  const mapBody = document.querySelector<HTMLElement>('.map-body');
  if (mapBody) mapBody.scrollTop = 0;
  const unlockedMax = Math.min(save.progress.unlocked, LEVELS.length);
  const islands = playableIslands();
  const progressIsland = getLevel(unlockedMax)?.island ?? 1;
  let islandId = mapIsland ?? progressIsland;
  if (!islands.some((i) => i.id === islandId) || !islandUnlocked(islandId)) islandId = progressIsland;
  mapIsland = islandId;

  const island = getIsland(islandId);
  const islandLevels = levelsOfIsland(islandId);
  $('map-title').textContent = island.name;
  $('map-eyebrow').textContent = `Остров ${island.id} · ${islandLevels.length} уровней`;
  $('screen-map').style.background = `radial-gradient(120% 70% at 50% 0%, ${island.accent}2e 0%, transparent 55%), linear-gradient(170deg, ${island.bg[0]} 0%, ${island.bg[1]} 60%, #070517 100%)`;
  const islandEl = $('map-island');
  islandEl.style.background = `radial-gradient(circle at 30% 20%, ${island.accent}66, transparent 60%), linear-gradient(160deg, ${island.bg[0]}, ${island.bg[1]})`;
  $('map-island-caption').textContent = `${island.name} · свет возвращается`;

  const switcher = $('island-switch');
  switcher.innerHTML = '';
  for (const isl of islands) {
    const unlockedIsland = islandUnlocked(isl.id);
    const btn = document.createElement('button');
    btn.className = `island-btn${isl.id === islandId ? ' active' : ''}`;
    btn.disabled = !unlockedIsland;
    btn.setAttribute('aria-label', unlockedIsland ? `Остров ${isl.id}: ${isl.name}` : `Остров ${isl.id} закрыт`);
    btn.innerHTML = unlockedIsland
      ? `<b>Остров ${isl.id}</b><small>${escapeHtml(isl.name)}</small>`
      : `<b>Остров ${isl.id}</b><small>🔒</small>`;
    btn.addEventListener('click', () => {
      audio.unlock();
      audio.playUi();
      mapIsland = isl.id;
      renderMap();
    });
    switcher.appendChild(btn);
  }

  const grid = $('level-grid');
  grid.innerHTML = '';
  for (const level of islandLevels) {
    const unlocked = level.id <= save.progress.unlocked;
    const stars = save.progress.stars[String(level.id)] ?? 0;
    const btn = document.createElement('button');
    btn.className = `level-btn${unlocked ? '' : ' locked'}${level.id === save.progress.unlocked ? ' current' : ''}`;
    btn.disabled = !unlocked;
    btn.dataset.level = String(level.id);
    btn.innerHTML = unlocked
      ? `<span class="level-num">${level.id}</span><span class="level-stars">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</span><span class="level-tag">${level.goals.length > 1 ? 'цель ×' + level.goals.length : 'цель'}</span>`
      : `<span class="level-lock">🔒</span>`;
    btn.setAttribute('aria-label', unlocked ? `Уровень ${level.id}: ${level.name}` : `Уровень ${level.id} закрыт`);
    btn.addEventListener('click', () => {
      audio.unlock();
      audio.playUi();
      startLevel(level.id);
    });
    grid.appendChild(btn);
  }
}

// ------------------------------------------------------------------ game

const TIPS: Record<number, string> = {
  1: 'Собери 3 одинаковые фишки в ряд',
  2: 'Свайпни фишку или тапни две соседние',
  3: '4 в ряд рождают ракету',
  4: 'Квадрат 2×2 призывает дракончика',
  5: 'Форма буквы Г или Т — это бомба',
  6: '5 в ряд — сфера, убирающая целый цвет',
  7: 'Поменяй два бонуса местами — вспыхнет комбо',
  8: 'Дракончик летит к цели и бьёт по площади',
  9: 'Ракета плюс бомба выжигают крест из линий',
  10: 'Искра верит в тебя!',
};

function goalText(levelId: number): string {
  const level = getLevel(levelId);
  if (!level) return '';
  return `Уровень ${level.id} · ${level.name}`;
}

function startLevel(levelId: number): void {
  const level = getLevel(levelId);
  if (!level) {
    toast('Такого уровня пока нет');
    return;
  }
  const issues = validateLevel(level);
  if (issues.length > 0) {
    toast(`Ошибка данных уровня: ${issues.join(', ')}`);
    return;
  }
  closeOverlay('modal-result');
  closeOverlay('modal-pause');
  hammerPick = false;
  lastOutcome = null;
  ensureQuests(save, localDayKey());
  showScreen('game');

  if (!session || session.levelId !== levelId || session.finished) {
    const board = Board.fromLevel(level);
    // Серия побед дарит стартовые бонусы: бонусные фишки появляются на поле сразу.
    const pendingStarters: { pos: Pos; special: Special }[] = [];
    const streakStarters = startingSpecialsForStreak(save.streak.current);
    for (let i = 0; i < streakStarters; i++) {
      const created = board.addStartingSpecial();
      if (created) pendingStarters.push(created);
    }
    session = {
      levelId,
      board,
      movesLeft: level.moves,
      movesUsed: 0,
      score: 0,
      progress: emptyProgress(board.colors),
      busy: false,
      paused: false,
      finished: false,
      starterUsed: false,
      pendingStarters,
      lastActionAt: performance.now(),
    };
  }
  updateHud();
  const tip = $('tip');
  let tipText = TIPS[levelId] ?? level.tip ?? '';
  if (session.pendingStarters.length > 0) tipText = `${tipText} · Стартовый бонус серии побед!`.trim();
  tip.textContent = tipText;
  tip.classList.toggle('visible', !!tipText);

  const theme = getIsland(level.island);
  applyIslandTheme(theme);
  audio.startMusic({ root: theme.root, tempo: theme.tempo, accent: theme.accent });

  const host = $('board');
  const initView = async (): Promise<void> => {
    if (view) view.destroy();
    const current = session!;
    view = new BoardView();
    await view.init(host, current.board, {
      reduceMotion: () => save.settings.reduceMotion,
      colorblind: () => save.settings.colorblind,
      onSwapRequest: (a, b) => {
        void handleSwap(a, b);
      },
    });
    if (current.pendingStarters.length > 0) {
      for (const starter of current.pendingStarters) view.applyCreatedSpecial(starter.pos, starter.special);
      current.pendingStarters = [];
    }
    scheduleHint();
  };
  void initView().catch((err) => {
    console.error(err);
    toast('Не удалось запустить поле. Обнови страницу.');
    if (session) session.busy = false;
  });
}

function applyIslandTheme(theme: { bg: [string, string]; accent: string }): void {
  const game = $('screen-game');
  game.style.background = `radial-gradient(120% 80% at 50% 0%, ${theme.accent}33 0%, transparent 55%), linear-gradient(170deg, ${theme.bg[0]} 0%, ${theme.bg[1]} 60%, #070617 100%)`;
}

function updateHud(): void {
  const s = session;
  if (!s) return;
  const level = getLevel(s.levelId);
  if (!level) return;
  $('hud-level').textContent = goalText(level.id);
  $('hud-score').textContent = String(s.score);
  const movesEl = $('hud-moves');
  movesEl.querySelector('.moves-num')!.textContent = String(Math.max(0, s.movesLeft));
  movesEl.classList.toggle('low', s.movesLeft <= 3);

  const goals = $('hud-goals');
  goals.innerHTML = '';
  for (const g of level.goals) {
    const done = Math.min(goalCurrent(g, s.progress), g.count);
    const item = document.createElement('div');
    item.className = `goal${done >= g.count ? ' done' : ''}`;
    item.title = goalLabel(g);
    item.setAttribute('aria-label', `${goalLabel(g)}: ${done} из ${g.count}`);
    item.innerHTML = `${goalIcon(g)}<span class="goal-count">${done}/${g.count}</span>`;
    goals.appendChild(item);
  }
  updateBoosterBar();
}

function updateBoosterBar(): void {
  const s = session;
  const active = !!s && !s.busy && !s.paused && !s.finished;
  const w = save.wallet;
  $('booster-hammer-count').textContent = String(w.hammer);
  $('booster-shuffle-count').textContent = String(w.shuffle);
  $('booster-moves-count').textContent = String(w.moves);
  $('booster-starter-count').textContent = String(w.starter);
  const hammer = $<HTMLButtonElement>('booster-hammer');
  hammer.disabled = !active || w.hammer <= 0;
  hammer.classList.toggle('active', hammerPick);
  $<HTMLButtonElement>('booster-shuffle').disabled = !active || w.shuffle <= 0;
  $<HTMLButtonElement>('booster-moves').disabled = !active || w.moves <= 0;
  $<HTMLButtonElement>('booster-starter').disabled =
    !active || w.starter <= 0 || !s || s.starterUsed || s.movesUsed > 0;
}

const OBSTACLE_ICONS: Record<ObstacleKind, string> = {
  ice: '❄️',
  fog: '🌫️',
  dark: '🌑',
  chain: '⛓️',
  crate: '📦',
  stone: '🪨',
  vine: '🌿',
  lock: '🔒',
};

function goalIcon(goal: LevelGoal): string {
  switch (goal.type) {
    case 'collect':
      return `<span class="goal-dot dot-${goal.color}" aria-hidden="true"></span>`;
    case 'break':
      return `<span class="goal-icon" aria-hidden="true">${OBSTACLE_ICONS[goal.obstacle]}</span>`;
    case 'light':
      return '<span class="goal-icon" aria-hidden="true">💡</span>';
    case 'drop':
      return '<span class="goal-icon goal-icon-artifact" aria-hidden="true">✦</span>';
  }
}

function goalLabel(goal: LevelGoal): string {
  switch (goal.type) {
    case 'collect':
      return `Собрать: ${COLOR_NAMES[goal.color] ?? 'фишки'}`;
    case 'break':
      return `Разбить: ${OBSTACLE_NAMES[goal.obstacle]}`;
    case 'light':
      return 'Осветить поле';
    case 'drop':
      return 'Опустить артефакты';
  }
}

function scheduleHint(): void {
  if (hintTimer !== null) clearTimeout(hintTimer);
  hintTimer = window.setTimeout(() => {
    hintTimer = null;
    if (!session || session.busy || session.paused || session.finished || !view) return;
    const hint = session.board.findHint();
    if (hint) view.showHint(hint.a, hint.b);
  }, 6000);
}

function cancelHint(): void {
  if (hintTimer !== null) {
    clearTimeout(hintTimer);
    hintTimer = null;
  }
  view?.clearHint();
}

async function handleSwap(a: Pos, b: Pos): Promise<void> {
  const s = session;
  if (!s || s.busy || s.paused || s.finished || !view) return;
  const board = s.board;
  const ta = board.get(a.r, a.c);
  const tb = board.get(b.r, b.c);
  if (!ta || !tb) {
    audio.playInvalid();
    toast('Здесь нет фишки — её место занято');
    return;
  }
  if (board.isLockedTile(a.r, a.c) || board.isLockedTile(b.r, b.c)) {
    audio.playInvalid();
    toast('Эта фишка скована');
    return;
  }

  s.busy = true;
  cancelHint();
  audio.playSwap();

  const valid = board.isValidSwap(a, b);
  if (!valid) {
    await view.animateSwap(a, b, false);
    audio.playInvalid();
    s.busy = false;
    updateBoosterBar();
    scheduleHint();
    return;
  }

  const result = board.applySwap(a, b);
  if (!result) {
    await view.animateSwap(a, b, false);
    s.busy = false;
    updateBoosterBar();
    scheduleHint();
    return;
  }

  // The board already changed; the view plays swap + clear + fall steps.
  await view.animateSwap(a, b, true);
  await view.animateResult(result, (n) => {
    if (n >= 2) toast(`Каскад ×${n}!`);
  });

  s.movesLeft = Math.max(0, s.movesLeft - 1);
  s.movesUsed++;
  addResultToProgress(s.progress, result);
  s.score += result.points;
  s.lastActionAt = performance.now();
  trackMoveQuests(result);
  updateHud();

  if (checkWin()) {
    await finishLevel(true);
    return;
  }
  if (s.movesLeft <= 0) {
    await finishLevel(false);
    return;
  }
  s.busy = false;
  updateBoosterBar();
  scheduleHint();
}

function goalsMet(): boolean {
  const s = session;
  if (!s) return false;
  const level = getLevel(s.levelId);
  if (!level) return false;
  return goalsComplete(level.goals, s.progress);
}

function checkWin(): boolean {
  return goalsMet();
}

async function finishLevel(won: boolean): Promise<void> {
  const s = session;
  if (!s || s.finished) return;
  s.finished = true;
  s.busy = true;
  cancelHint();

  const level = getLevel(s.levelId);
  if (!level) return;

  // Remaining moves turn into a fireworks of points (and extra stars).
  if (won && s.movesLeft > 0) {
    const bonusMoves = s.movesLeft;
    const bonus = bonusMoves * 120;
    s.score += bonus;
    updateHud();
    toast(`Оставшиеся ходы: +${bonus} очков!`);
    view?.celebrate();
    await new Promise((r) => setTimeout(r, save.settings.reduceMotion ? 0 : 420));
  }

  const stars = computeStars(level.id, s.score, won, s.movesLeft);
  lastOutcome = applyLevelOutcome(save, won, stars);
  if (won) {
    save.stats.wins++;
    save.stats.totalScore += s.score;
    const key = String(level.id);
    save.progress.stars[key] = Math.max(save.progress.stars[key] ?? 0, stars);
    save.progress.best[key] = Math.max(save.progress.best[key] ?? 0, s.score);
    if (level.id >= save.progress.unlocked) {
      save.progress.unlocked = Math.min(LEVELS.length + 1, level.id + 1);
    }
    const completed = addQuestProgress(save, 'win', 1);
    audio.playWin();
    if (completed.length > 0) {
      const q = completed[0]!;
      window.setTimeout(() => toast(`Задание выполнено: ${questTitle(q.kind, q.target)}`), 700);
    }
  } else {
    save.stats.losses++;
    audio.playLose();
  }
  scheduleSave();
  await showResult(won, stars);
}

function computeStars(levelId: number, score: number, won: boolean, movesLeft: number): number {
  if (!won) return 0;
  const level = getLevel(levelId);
  const base = level ? level.moves * 30 : 240;
  let stars = 1;
  if (score >= base * 2.1 || movesLeft >= 5) stars = 3;
  else if (score >= base * 1.3 || movesLeft >= 2) stars = 2;
  return Math.max(1, Math.min(3, stars));
}

async function showResult(won: boolean, stars: number): Promise<void> {
  const s = session;
  const level = s ? getLevel(s.levelId) : undefined;
  if (!s || !level) return;

  $('result-title').textContent = won
    ? level.id === 60
      ? 'Сердце порогов бьётся!'
      : level.id === 30
        ? 'Остров сияет!'
        : 'Победа!'
    : 'Почти получилось';
  $('result-title').classList.toggle('lose', !won);
  $('result-score').textContent = `${s.score} очков`;
  const starsEl = $('result-stars');
  starsEl.innerHTML = '';
  for (let i = 0; i < 3; i++) {
    const span = document.createElement('span');
    span.textContent = '★';
    span.className = i < stars ? 'on' : 'off';
    if (i < stars && won) {
      window.setTimeout(() => {
        audio.playStar(i);
        span.classList.add('pop');
      }, 180 + i * 220);
    }
    starsEl.appendChild(span);
  }

  const goalsEl = $('result-goals');
  goalsEl.innerHTML = '';
  for (const g of level.goals) {
    const done = Math.min(goalCurrent(g, s.progress), g.count);
    const row = document.createElement('div');
    row.className = `result-goal${done >= g.count ? ' done' : ''}`;
    row.innerHTML = `${goalIcon(g)}<span>${goalLabel(g)}</span><span class="result-goal-count">${done}/${g.count}</span>`;
    goalsEl.appendChild(row);
  }

  const rewardsEl = $('result-rewards');
  rewardsEl.innerHTML = '';
  if (lastOutcome) {
    const coins = document.createElement('div');
    coins.className = 'coins';
    coins.textContent = `🪙 +${lastOutcome.coins} монет`;
    rewardsEl.appendChild(coins);
    const note = document.createElement('div');
    if (lastOutcome.bonus) {
      note.className = 'note good';
      note.textContent = `🔥 Серия ${lastOutcome.streak}: ${rewardText(lastOutcome.bonus)}`;
    } else if (lastOutcome.streakBroken) {
      note.className = 'note warn';
      note.textContent = 'Серия побед прервана';
    } else if (lastOutcome.streak > 0) {
      note.className = 'note good';
      note.textContent = `🔥 Серия побед: ${lastOutcome.streak}`;
    } else {
      note.className = 'note';
      note.textContent = 'Есть монеты и за поражение — попробуй ещё раз!';
    }
    if (note.textContent) rewardsEl.appendChild(note);
  }

  const retry = $<HTMLButtonElement>('result-retry');
  retry.textContent = won ? 'Заново' : 'Ещё раз';
  const next = $<HTMLButtonElement>('result-next');
  const hasNext = level.id < LEVELS.length;
  next.style.display = won && hasNext ? '' : 'none';
  next.onclick = () => {
    audio.playUi();
    closeOverlay('modal-result');
    if (hasNext) startLevel(level.id + 1);
  };
  retry.onclick = () => {
    audio.playUi();
    closeOverlay('modal-result');
    session = null;
    startLevel(level.id);
  };
  $('result-map').onclick = () => {
    audio.playUi();
    closeOverlay('modal-result');
    session = null;
    showScreen('map');
  };

  openOverlay('modal-result');
}

function pauseGame(): void {
  if (!session || session.finished) {
    showScreen('map');
    return;
  }
  // Pausing must not look like an animation in progress: «busy» stays reserved
  // for an actually running move so restart/exit work as soon as it finishes.
  session.paused = true;
  if (hammerPick) {
    hammerPick = false;
    view?.cancelPick();
    updateBoosterBar();
  }
  cancelHint();
  openOverlay('modal-pause');
}

function resumeGame(): void {
  closeOverlay('modal-pause');
  if (session && !session.finished) {
    session.paused = false;
    scheduleHint();
  }
}

// ------------------------------------------------------------------ boosters & quests

function trackMoveQuests(result: MoveResult): void {
  let tokens = 0;
  for (const n of result.collected) tokens += n;
  let specials = 0;
  for (const step of result.steps) {
    if (step.kind === 'clear') specials += step.created.length;
  }
  const completed: QuestItemState[] = [];
  completed.push(...addQuestProgress(save, 'tokens', tokens));
  completed.push(...addQuestProgress(save, 'obstacles', obstacleHitsTotal(result.breaks)));
  completed.push(...addQuestProgress(save, 'score', result.points));
  completed.push(...addQuestProgress(save, 'specials', specials));
  if (completed.length > 0) {
    const q = completed[0]!;
    toast(`Задание выполнено: ${questTitle(q.kind, q.target)}`);
  }
  if (tokens + result.points > 0) scheduleSave();
}

function useMovesBooster(): void {
  const s = session;
  if (!s || s.busy || s.paused || s.finished || save.wallet.moves <= 0) return;
  save.wallet.moves--;
  s.movesLeft += 5;
  s.lastActionAt = performance.now();
  audio.playSpecial('dragon');
  toast('+5 ходов!');
  addQuestProgress(save, 'boosters', 1);
  updateHud();
  scheduleSave();
}

async function useShuffleBooster(): Promise<void> {
  const s = session;
  const v = view;
  if (!s || !v || s.busy || s.paused || s.finished || save.wallet.shuffle <= 0) return;
  if (hammerPick) {
    hammerPick = false;
    v.cancelPick();
  }
  save.wallet.shuffle--;
  s.busy = true;
  cancelHint();
  audio.playShuffle();
  updateHud();
  const result = s.board.reshuffleResult();
  await v.animateResult(result, () => {});
  addQuestProgress(save, 'boosters', 1);
  s.busy = false;
  updateHud();
  scheduleSave();
  scheduleHint();
}

function useHammerBooster(): void {
  const s = session;
  const v = view;
  if (!s || !v || s.busy || s.paused || s.finished || save.wallet.hammer <= 0) return;
  if (hammerPick) {
    hammerPick = false;
    v.cancelPick();
    updateBoosterBar();
    return;
  }
  hammerPick = true;
  v.pickCellOnce((pos) => {
    void applyHammerAt(pos);
  });
  audio.playUi();
  toast('Выбери клетку для удара молотом');
  updateBoosterBar();
}

async function applyHammerAt(pos: Pos): Promise<void> {
  hammerPick = false;
  const s = session;
  const v = view;
  if (!s || !v || s.paused || s.finished || save.wallet.hammer <= 0) {
    updateBoosterBar();
    return;
  }
  const result = s.board.applyHammer(pos.r, pos.c);
  if (!result) {
    audio.playInvalid();
    toast('Сюда не ударить');
    updateBoosterBar();
    return;
  }
  s.busy = true;
  cancelHint();
  save.wallet.hammer--;
  updateBoosterBar();
  audio.playSpecial('bomb');
  await v.animateResult(result, (n) => {
    if (n >= 2) toast(`Каскад ×${n}!`);
  });
  addResultToProgress(s.progress, result);
  s.score += result.points;
  s.lastActionAt = performance.now();
  addQuestProgress(save, 'boosters', 1);
  trackMoveQuests(result);
  updateHud();
  scheduleSave();
  if (checkWin()) {
    await finishLevel(true);
    return;
  }
  s.busy = false;
  updateBoosterBar();
  scheduleHint();
}

function useStarterBooster(): void {
  const s = session;
  const v = view;
  if (!s || !v || s.busy || s.paused || s.finished || save.wallet.starter <= 0) return;
  if (s.starterUsed || s.movesUsed > 0) {
    toast('Стартовый бонус доступен до первого хода');
    return;
  }
  const created = s.board.addStartingSpecial();
  if (!created) {
    toast('На поле нет свободных фишек');
    return;
  }
  save.wallet.starter--;
  s.starterUsed = true;
  v.applyCreatedSpecial(created.pos, created.special);
  toast(`Стартовый бонус: ${SPECIAL_LABELS[created.special] || 'бонус'}`);
  addQuestProgress(save, 'boosters', 1);
  updateHud();
  scheduleSave();
}

// ------------------------------------------------------------------ rewards

const WHEEL_COLORS = ['#7c3aed', '#db2777', '#f59e0b', '#0ea5e9', '#8b5cf6', '#ec4899', '#10b981', '#f97316'];

function rewardShortText(reward: Reward): string {
  if (reward.coins) return `${reward.coins}`;
  if (reward.hammer) return `×${reward.hammer}`;
  if (reward.shuffle) return `×${reward.shuffle}`;
  if (reward.moves) return `×${reward.moves}`;
  if (reward.starter) return `×${reward.starter}`;
  return '—';
}

function wheelGradient(): string {
  const segment = 360 / WHEEL_SLICES.length;
  const parts = WHEEL_SLICES.map(
    (_, i) => `${WHEEL_COLORS[i % WHEEL_COLORS.length]} ${(i * segment).toFixed(1)}deg ${((i + 1) * segment).toFixed(1)}deg`,
  );
  return `conic-gradient(from 0deg, ${parts.join(', ')})`;
}

function rerenderRewards(): void {
  renderRewards();
  renderMenu();
}

function renderRewards(): void {
  const today = localDayKey();
  ensureQuests(save, today);
  $('rewards-coins').textContent = `🪙 ${save.wallet.coins}`;
  const body = $('rewards-body');
  body.innerHTML = '';

  // Серия побед
  const streakCard = document.createElement('section');
  streakCard.className = 'reward-card';
  streakCard.innerHTML =
    `<div class="reward-head"><h3>🔥 Серия побед</h3><span class="streak-line">${save.streak.current} · рекорд ${save.streak.best}</span></div>` +
    `<p class="reward-sub">Побеждай без поражений: с 3 побед подряд каждый уровень начинается со стартового бонуса, а на 3, 5 и 10 победах ждут награды.</p>`;
  body.appendChild(streakCard);

  // Ежедневный подарок
  const daily = document.createElement('section');
  daily.className = 'reward-card';
  const canClaimDaily = dailyClaimable(save, today);
  const todayIdx = dailyRewardIndexOf(save, today);
  const claimedUpTo = canClaimDaily ? todayIdx - 1 : save.daily.cycleDay;
  const cells = DAILY_REWARDS.map((reward, i) => {
    const day = i + 1;
    const cls = day <= claimedUpTo ? 'claimed' : canClaimDaily && day === todayIdx ? 'today' : '';
    return `<div class="daily-cell ${cls}"><span class="daily-day">День ${day}</span><span class="daily-icon">${rewardIcon(reward)}</span><span class="daily-value">${rewardShortText(reward)}</span></div>`;
  }).join('');
  daily.innerHTML = `<h3>🎁 Ежедневный подарок</h3><p class="reward-sub">Цикл из 7 дней. Заходи каждый день — на седьмой ждёт самый большой подарок.</p><div class="daily-grid">${cells}</div>`;
  const dailyBtn = document.createElement('button');
  dailyBtn.className = 'reward-action';
  dailyBtn.disabled = !canClaimDaily;
  dailyBtn.textContent = canClaimDaily ? `Забрать подарок дня ${todayIdx}` : 'Сегодня уже получено — приходи завтра';
  dailyBtn.addEventListener('click', () => {
    audio.unlock();
    const reward = claimDaily(save, today);
    if (!reward) return;
    audio.playWin();
    toast(`Подарок: ${rewardText(reward)}`);
    scheduleSave();
    rerenderRewards();
  });
  daily.appendChild(dailyBtn);
  body.appendChild(daily);

  // Колесо удачи
  const wheel = document.createElement('section');
  wheel.className = 'reward-card';
  const canSpin = wheelClaimable(save, today) && !wheelBusy;
  const wheelLabels = WHEEL_SLICES.map((slice, i) => {
    const angle = i * (360 / WHEEL_SLICES.length) + 360 / WHEEL_SLICES.length / 2;
    return `<span class="wheel-label" style="transform: rotate(${angle.toFixed(1)}deg) translateY(-62px) rotate(${(-angle).toFixed(1)}deg)">${escapeHtml(slice.short)}</span>`;
  }).join('');
  wheel.innerHTML =
    `<h3>🎡 Колесо удачи</h3><p class="reward-sub">Один бесплатный поворот в день. Призы: монеты, молот, перемешивание и стартовый бонус.</p>` +
    `<div class="wheel-wrap"><div class="wheel-pointer" aria-hidden="true"></div><div class="wheel-disc" id="wheel-disc" style="background:${wheelGradient()}; transform: rotate(${wheelRotation}deg)">${wheelLabels}</div><div class="wheel-result" id="wheel-result">${wheelClaimable(save, today) ? 'Крути колесо!' : 'Сегодня колесо уже крутили — ждём завтра'}</div></div>`;
  const spinBtn = document.createElement('button');
  spinBtn.className = 'reward-action';
  spinBtn.id = 'wheel-spin';
  spinBtn.disabled = !canSpin;
  spinBtn.textContent = canSpin ? 'Крутить колесо' : 'Приходи завтра';
  spinBtn.addEventListener('click', () => spinWheelUi(today));
  wheel.appendChild(spinBtn);
  body.appendChild(wheel);

  // Задания и недельный сундук
  const quests = document.createElement('section');
  quests.className = 'reward-card';
  quests.innerHTML = `<h3>📋 Задания на сегодня</h3><p class="reward-sub">Три задания дня. Прогресс сохраняется, даже если закрыть игру.</p>`;
  for (const q of save.quests.items) {
    const done = q.progress >= q.target;
    const item = document.createElement('div');
    item.className = `quest-item${q.claimed ? ' claimed' : ''}`;
    const ratio = Math.round((Math.min(q.progress, q.target) / q.target) * 100);
    item.innerHTML = `<div class="quest-main"><div class="quest-title">${escapeHtml(questTitle(q.kind, q.target))}</div><div class="quest-meta">${Math.min(q.progress, q.target)}/${q.target} · награда ${q.reward} 🪙</div><div class="quest-bar"><i style="width:${ratio}%"></i></div></div>`;
    const btn = document.createElement('button');
    btn.className = 'quest-claim';
    btn.disabled = q.claimed || !done;
    btn.textContent = q.claimed ? 'Получено' : done ? 'Забрать' : 'В процессе';
    btn.addEventListener('click', () => {
      audio.unlock();
      const claimed = claimQuest(save, q.id);
      if (!claimed) return;
      audio.playStar(1);
      toast(`Задание выполнено: +${claimed.reward} монет`);
      scheduleSave();
      rerenderRewards();
    });
    item.appendChild(btn);
    quests.appendChild(item);
  }
  const weeklyDone = save.quests.weekly.progress;
  const chest = document.createElement('div');
  chest.className = 'weekly';
  const chestReady = weeklyChestClaimable(save);
  const chestDesc = save.quests.weekly.claimed
    ? 'Сундук на этой неделе уже открыт!'
    : `Откроется на ${WEEKLY_CHEST_TARGET} заданиях (сейчас ${weeklyDone}).`;
  chest.innerHTML =
    `<div class="weekly-head"><span aria-hidden="true">🧰</span><span>Недельный сундук</span></div>` +
    `<p class="weekly-desc">Забирай награды за задания — каждое приближает сундук. ${chestDesc}<br>Награда: ${escapeHtml(rewardText(WEEKLY_CHEST_REWARD))}.</p>` +
    `<div class="quest-bar"><i style="width:${Math.round((weeklyDone / WEEKLY_CHEST_TARGET) * 100)}%"></i></div>`;
  const chestBtn = document.createElement('button');
  chestBtn.className = 'reward-action';
  chestBtn.disabled = !chestReady;
  chestBtn.textContent = save.quests.weekly.claimed
    ? 'Сундук уже открыт'
    : chestReady
      ? 'Открыть сундук'
      : `Прогресс ${weeklyDone}/${WEEKLY_CHEST_TARGET}`;
  chestBtn.addEventListener('click', () => {
    audio.unlock();
    if (!claimWeeklyChest(save)) return;
    audio.playWin();
    toast(`Сундук: ${rewardText(WEEKLY_CHEST_REWARD)}`);
    scheduleSave();
    rerenderRewards();
  });
  chest.appendChild(chestBtn);
  quests.appendChild(chest);
  body.appendChild(quests);

  // Лавка бустеров
  const shop = document.createElement('section');
  shop.className = 'reward-card';
  shop.innerHTML = `<h3>🛒 Лавка бустеров</h3><p class="reward-sub">Монеты дают уровни, задания и подарки. Никаких платных стен — всё покупается только за игровые монеты.</p>`;
  for (const def of BOOSTER_DEFS) {
    const owned = save.wallet[def.kind];
    const row = document.createElement('div');
    row.className = 'shop-item';
    row.innerHTML =
      `<div class="shop-icon" aria-hidden="true">${def.icon}</div>` +
      `<div class="shop-main"><div class="shop-name">${escapeHtml(def.name)} · у тебя ${owned}</div><div class="shop-desc">${escapeHtml(def.description)}</div></div>`;
    const buy = document.createElement('button');
    buy.className = 'shop-buy';
    buy.disabled = save.wallet.coins < def.price;
    buy.textContent = `🪙 ${def.price}`;
    buy.setAttribute('aria-label', `Купить ${def.name} за ${def.price} монет`);
    buy.addEventListener('click', () => {
      audio.unlock();
      if (!buyBooster(save, def.kind)) return;
      audio.playUi();
      toast(`Куплено: ${def.name}`);
      scheduleSave();
      rerenderRewards();
    });
    row.appendChild(buy);
    shop.appendChild(row);
  }
  body.appendChild(shop);
}

function spinWheelUi(today: string): void {
  if (wheelBusy) return;
  const disc = document.getElementById('wheel-disc');
  const resultEl = $('wheel-result');
  if (!disc) return;
  const result = spinWheel(save, today, Math.random);
  if (!result) return;
  wheelBusy = true;
  const btn = document.getElementById('wheel-spin') as HTMLButtonElement | null;
  if (btn) btn.disabled = true;
  audio.unlock();
  audio.playUi();
  const segment = 360 / WHEEL_SLICES.length;
  const target = (360 - (result.index * segment + segment / 2)) % 360;
  wheelRotation = Math.ceil(wheelRotation / 360) * 360 + 360 * 4 + target;
  disc.style.transform = `rotate(${wheelRotation}deg)`;
  resultEl.textContent = 'Крутится…';
  window.setTimeout(
    () => {
      wheelBusy = false;
      audio.playSpecial('sphere');
      toast(`Колесо: ${result.slice.title}!`);
      scheduleSave();
      rerenderRewards();
    },
    save.settings.reduceMotion ? 200 : 2700,
  );
}

// ------------------------------------------------------------------ roadmap

interface RoadmapStageItem {
  title: string;
  done: boolean;
}

interface RoadmapStage {
  id: number;
  title: string;
  status: string;
  summary: string;
  items: RoadmapStageItem[];
}

function renderRoadmap(): void {
  const list = $('roadmap-list');
  list.innerHTML = '';
  const stages = (roadmapData as { stages: RoadmapStage[] }).stages;
  for (const stage of stages) {
    const card = document.createElement('article');
    card.className = `roadmap-card status-${stage.status === 'готово' ? 'done' : stage.status === 'в работе' ? 'progress' : 'plan'}`;
    const doneCount = stage.items.filter((i) => i.done).length;
    const items = stage.items
      .map((i) => `<li class="${i.done ? 'done' : ''}">${i.done ? '✓' : '○'} ${escapeHtml(i.title)}</li>`)
      .join('');
    card.innerHTML = `
      <div class="roadmap-head">
        <span class="roadmap-num">${stage.id}</span>
        <h3>${escapeHtml(stage.title)}</h3>
        <span class="roadmap-status">${escapeHtml(stage.status)}</span>
      </div>
      <p>${escapeHtml(stage.summary)}</p>
      <div class="roadmap-progress"><i style="width:${Math.round((doneCount / Math.max(1, stage.items.length)) * 100)}%"></i></div>
      <ul>${items}</ul>`;
    list.appendChild(card);
  }
}

const HTML_ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (ch) => HTML_ESCAPES[ch] ?? ch);
}

// ------------------------------------------------------------------ boot

function bindButtons(): void {
  $('btn-play').addEventListener('click', () => {
    audio.unlock();
    audio.playUi();
    showScreen('map');
  });
  $('btn-roadmap').addEventListener('click', () => {
    audio.unlock();
    audio.playUi();
    showScreen('roadmap');
  });
  $('btn-rewards').addEventListener('click', () => {
    audio.unlock();
    audio.playUi();
    showScreen('rewards');
  });
  $('rewards-back').addEventListener('click', () => {
    audio.playUi();
    renderMenu();
    showScreen('menu');
  });
  $('btn-settings').addEventListener('click', () => {
    audio.unlock();
    audio.playUi();
    applySettings();
    openOverlay('modal-settings');
  });
  $('btn-install').addEventListener('click', () => {
    audio.unlock();
    openOverlay('modal-install');
  });
  $('install-close').addEventListener('click', () => closeOverlay('modal-install'));
  $('settings-close').addEventListener('click', () => {
    closeOverlay('modal-settings');
    scheduleSave();
  });

  $('opt-sound').addEventListener('change', (e) => {
    save.settings.sound = (e.target as HTMLInputElement).checked;
    audio.unlock();
    audio.setSound(save.settings.sound);
    scheduleSave();
  });
  $('opt-music').addEventListener('change', (e) => {
    save.settings.music = (e.target as HTMLInputElement).checked;
    audio.unlock();
    audio.setMusic(save.settings.music);
    if (save.settings.music && session) {
      const theme = getIsland(getLevel(session.levelId)?.island ?? 1);
      audio.startMusic({ root: theme.root, tempo: theme.tempo, accent: theme.accent });
    }
    scheduleSave();
  });
  $('opt-motion').addEventListener('change', (e) => {
    save.settings.reduceMotion = (e.target as HTMLInputElement).checked;
    document.documentElement.dataset.reduceMotion = save.settings.reduceMotion ? '1' : '0';
    view?.refreshTextures();
    scheduleSave();
  });
  $('opt-colorblind').addEventListener('change', (e) => {
    save.settings.colorblind = (e.target as HTMLInputElement).checked;
    view?.refreshTextures();
    scheduleSave();
  });
  $('opt-lives').addEventListener('change', (e) => {
    save.settings.lives = (e.target as HTMLInputElement).checked;
    scheduleSave();
  });

  $('btn-export').addEventListener('click', () => {
    downloadSaveFile(save);
    toast('Сохранение выгружено в файл');
  });
  $('btn-import').addEventListener('click', () => $('file-import').click());
  $<HTMLInputElement>('file-import').addEventListener('change', (e) => {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    void file.text().then((text) => {
      try {
        save = importSaveText(text);
        ensureQuests(save, localDayKey());
        void persistSave(save);
        applySettings();
        renderMenu();
        toast('Сохранение загружено');
      } catch (err) {
        toast(err instanceof Error ? err.message : 'Не удалось загрузить сохранение');
      }
      input.value = '';
    });
  });

  $('map-back').addEventListener('click', () => {
    audio.playUi();
    showScreen('menu');
  });
  $('game-back').addEventListener('click', () => {
    audio.playUi();
    pauseGame();
  });
  $('roadmap-back').addEventListener('click', () => {
    audio.playUi();
    showScreen('menu');
  });
  $('pause-resume').addEventListener('click', () => {
    audio.playUi();
    resumeGame();
  });
  $('pause-restart').addEventListener('click', () => {
    if (session?.busy) {
      toast('Дождись окончания хода');
      return;
    }
    audio.playUi();
    closeOverlay('modal-pause');
    if (session) {
      const id = session.levelId;
      session = null;
      startLevel(id);
    }
  });
  $('pause-map').addEventListener('click', () => {
    if (session?.busy) {
      toast('Дождись окончания хода');
      return;
    }
    audio.playUi();
    closeOverlay('modal-pause');
    session = null;
    showScreen('map');
  });

  $('booster-hammer').addEventListener('click', () => {
    audio.unlock();
    useHammerBooster();
  });
  $('booster-shuffle').addEventListener('click', () => {
    audio.unlock();
    void useShuffleBooster();
  });
  $('booster-moves').addEventListener('click', () => {
    audio.unlock();
    useMovesBooster();
  });
  $('booster-starter').addEventListener('click', () => {
    audio.unlock();
    useStarterBooster();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      audio.suspend();
      cancelHint();
      if (saveTimer !== null) {
        clearTimeout(saveTimer);
        saveTimer = null;
      }
      void persistSave(save);
    } else {
      audio.resume();
      // День мог смениться, пока игра была свёрнута: обновляем задания и награды.
      ensureQuests(save, localDayKey());
      if (screenIsGame()) scheduleHint();
      if ($('screen-rewards').classList.contains('active')) renderRewards();
      renderMenu();
    }
  });

  window.addEventListener('pagehide', () => {
    void persistSave(save);
  });
}

function screenIsGame(): boolean {
  return $('screen-game').classList.contains('active');
}

async function boot(): Promise<void> {
  save = await loadSave();
  ensureQuests(save, localDayKey());
  applySettings();
  bindButtons();
  renderMenu();
  showScreen('menu');

  // Global first-gesture audio unlock (iOS requires a user gesture).
  const unlock = (): void => {
    audio.unlock();
    window.removeEventListener('pointerdown', unlock);
    window.removeEventListener('keydown', unlock);
  };
  window.addEventListener('pointerdown', unlock, { passive: true });
  window.addEventListener('keydown', unlock);

  // Prevent iOS rubber-band scrolling and pinch zoom outside scrollable areas.
  document.addEventListener('gesturestart', (e) => e.preventDefault());
  document.addEventListener('touchmove', (e) => {
    const target = e.target as HTMLElement | null;
    if (target && target.closest('.roadmap-body, .rewards-body, .sheet, .level-grid')) return;
    e.preventDefault();
  }, { passive: false });

  if ('serviceWorker' in navigator && import.meta.env.PROD) {
    window.addEventListener('load', () => {
      const base = new URL('./', window.location.href);
      navigator.serviceWorker
        .register(new URL('sw.js', base), { scope: base.pathname })
        .catch(() => {
          // PWA still works online if registration fails
        });
    });
  }
}

void boot().catch((err) => {
  console.error(err);
  const el = document.getElementById('toast');
  if (el) {
    el.textContent = 'Не удалось запустить игру. Попробуй перезагрузить страницу.';
    el.classList.add('show');
  }
});

// Exposed for debugging in Safari Web Inspector.
declare global {
  interface Window {
    __ether?: { save: () => SaveData; session: () => Session | null };
  }
}
window.__ether = { save: () => save, session: () => session };

// Keep types referenced that are used only in signatures.
export type { MoveResult, Step };
