import './style.css';
import roadmapData from '../roadmap.json';
import { achievementList, claimAchievement, claimableAchievements } from './core/achievements';
import { audio } from './audio/audio';
import { Board } from './core/board';
import {
  BOSS_LOSS_COINS,
  BOSS_SPARK_XP,
  bossAttack,
  bossById,
  bossDamage,
  bossForIsland,
  bossLevel,
  bossRepeatCoins,
  bossUnlocked,
  type BossDef,
} from './core/bosses';
import { pickBotMove } from './core/bot';
import { ARTIFACTS, CRYSTALS, refreshCollections } from './core/collections';
import {
  DUELISTS,
  DUEL_MOVES_PER_SIDE,
  DUEL_WIN_SPARK_XP,
  LEAGUES,
  applyDuelOutcome,
  botWeightsFor,
  duelCoinReward,
  duelLevel,
  leagueByTier,
  leagueProgress,
  leaderboardFor,
  opponentUnlocked,
  type DuelOutcomeResult,
  type DuelistDef,
} from './core/duel';
import {
  BOOSTER_DEFS,
  DAILY_REWARDS,
  WEEKLY_CHEST_REWARD,
  WEEKLY_CHEST_TARGET,
  WHEEL_SLICES,
  addQuestProgress,
  addReward,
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
  EVENT_POINTS_BOSS_REPEAT,
  EVENT_POINTS_BOSS_WIN,
  EVENT_POINTS_DUEL_DRAW,
  EVENT_POINTS_DUEL_WIN,
  activeSeason,
  addEventPoints,
  claimEventMilestone,
  ensureSeason,
  eventClaimableCount,
  eventPointsForLevel,
  eventView,
} from './core/events';
import {
  addResultToProgress,
  emptyProgress,
  goalCurrent,
  goalsComplete,
  type GoalProgress,
} from './core/goals';
import {
  RESTORE_SPARK_XP,
  availableStars,
  buildingsOf,
  islandFullyRestored,
  restoredCount,
  restoreNextBuilding,
  totalStarsEarned,
} from './core/islands';
import { getIsland, getLevel, ISLANDS, LEVELS, LEVELS_PER_ISLAND, levelsOfIsland, validateLevel } from './core/levels';
import {
  ABILITY_DEFS,
  RESONANCE_MAX,
  abilityById,
  energyAfter,
  energyForResult,
  type AbilityDef,
  type AbilityId,
} from './core/resonance';
import { createRng, hashSeed, type Rng } from './core/rng';
import {
  SPARK_SKINS,
  SPARK_STAGES,
  addSparkXp,
  isSkinUnlocked,
  sparkCoinBonusPct,
  sparkFreeStarter,
  sparkHintDelay,
  sparkMoveBonus,
  sparkStageForXp,
  sparkStageInfo,
  sparkXpForWin,
} from './core/spark';
import {
  COLOR_NAMES,
  OBSTACLE_NAMES,
  SPECIAL_LABELS,
  type LevelDef,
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
import { abilityIcon } from './ui/abilityIcons';

const VERSION = '0.7.0';
const $ = <T extends HTMLElement>(id: string): T => {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Элемент #${id} не найден`);
  return el as T;
};
const delay = (ms: number): Promise<void> => new Promise((resolve) => window.setTimeout(resolve, ms));

type Screen = 'menu' | 'map' | 'game' | 'roadmap' | 'rewards' | 'spark' | 'duel' | 'achievements';

interface DuelRuntime {
  opponent: DuelistDef;
  opponentScore: number;
  opponentMovesLeft: number;
  turn: 'player' | 'opponent' | 'over';
  botRng: Rng;
}

interface BossRuntime {
  def: BossDef;
  hp: number;
  maxHp: number;
  damage: number;
  attacks: number;
}

interface Session {
  levelId: number;
  level: LevelDef;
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
  /** Энергия Резонанса Эфира (0..RESONANCE_MAX). */
  energy: number;
  /** Выбранная перед уровнем активная способность Искры. */
  ability: AbilityId;
  duel?: DuelRuntime;
  boss?: BossRuntime;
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
let lastWinNotes: string[] = [];
let lastDuelInfo: {
  opponent: DuelistDef;
  playerScore: number;
  opponentScore: number;
  result: DuelOutcomeResult;
  notes: string[];
} | null = null;
let lastBossInfo: {
  boss: BossDef;
  won: boolean;
  first: boolean;
  damage: number;
  rewardLine: string;
  notes: string[];
} | null = null;
let wheelRotation = 0;
let wheelBusy = false;
let mapIslandId = 1;
let restoreIsland = 1;
let sparkTimer: number | null = null;
let pendingLevel: { kind: 'level'; id: number } | { kind: 'boss'; id: string } | null = null;

// ------------------------------------------------------------------ screens

const SCREENS: Screen[] = ['menu', 'map', 'game', 'roadmap', 'rewards', 'spark', 'duel', 'achievements'];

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
  if (name === 'spark') renderSparkScreen();
  if (name === 'duel') renderDuelScreen();
  if (name === 'achievements') renderAchievements();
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
  applySparkCosmetics();
}

// ------------------------------------------------------------------ spark & collections

function currentSparkStage(): number {
  return sparkStageForXp(save.spark.xp).stage;
}

/** Красит Искру выбранным обликом (CSS-фильтр по атрибуту на <html>). */
function applySparkCosmetics(): void {
  const stage = currentSparkStage();
  const stageSkin = sparkStageForXp(save.spark.xp).skin;
  const skin = isSkinUnlocked(save.spark.skin, stage) ? save.spark.skin : stageSkin;
  document.documentElement.dataset.sparkSkin = skin;
}

/** Выдаёт новые кристаллы и артефакты и возвращает строки для показа игроку. */
function collectUnlocks(): string[] {
  const unlocked = refreshCollections(save);
  const notes: string[] = [];
  for (const crystal of unlocked.crystals) notes.push(`💎 Новый кристалл: ${crystal.name}`);
  for (const artifact of unlocked.artifacts) notes.push(`🏺 Новый артефакт: ${artifact.name}`);
  return notes;
}

/** Искорка радуется удачному ходу в углу поля. */
function sparkReact(kind: 'move' | 'cheer' | 'win'): void {
  const el = document.getElementById('spark');
  if (!el) return;
  el.classList.remove('react-move', 'react-cheer', 'react-win');
  void el.offsetWidth;
  el.classList.add(kind === 'move' ? 'react-move' : kind === 'cheer' ? 'react-cheer' : 'react-win');
  if (sparkTimer !== null) clearTimeout(sparkTimer);
  sparkTimer = window.setTimeout(
    () => {
      el.classList.remove('react-move', 'react-cheer', 'react-win');
      sparkTimer = null;
    },
    kind === 'win' ? 1400 : 520,
  );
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
  const today = localDayKey();
  ensureSeason(save, today);
  $('menu-rewards-badge').hidden = claimableCount(save, today) + eventClaimableCount(save, today) === 0;
  $('menu-ach-badge').hidden = claimableAchievements(save) === 0;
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

function islandHasLevels(islandId: number): boolean {
  return levelsOfIsland(islandId).length > 0;
}

function islandUnlocked(islandId: number): boolean {
  return save.progress.unlocked >= (islandId - 1) * LEVELS_PER_ISLAND + 1;
}

function renderMap(): void {
  $('map-stars').textContent = `★ ${availableStars(save)}`;
  const mapBody = document.querySelector<HTMLElement>('.map-body');
  if (mapBody) mapBody.scrollTop = 0;
  const unlockedMax = Math.min(save.progress.unlocked, LEVELS.length);
  const progressIsland = getLevel(unlockedMax)?.island ?? 1;
  let islandId = mapIsland ?? progressIsland;
  if (!ISLANDS.some((i) => i.id === islandId && islandHasLevels(i.id)) || !islandUnlocked(islandId)) islandId = progressIsland;
  mapIsland = islandId;
  mapIslandId = islandId;

  const island = getIsland(islandId);
  const islandLevels = levelsOfIsland(islandId);
  const buildings = buildingsOf(islandId);
  const restored = restoredCount(save, islandId);
  const complete = islandFullyRestored(save, islandId);
  $('map-title').textContent = island.name;
  $('map-eyebrow').textContent = `Остров ${island.id} · ${islandLevels.length} уровней`;
  $('screen-map').style.background = `radial-gradient(120% 70% at 50% 0%, ${island.accent}2e 0%, transparent 55%), linear-gradient(170deg, ${island.bg[0]} 0%, ${island.bg[1]} 60%, #070517 100%)`;
  const islandEl = $('map-island');
  islandEl.style.background = `radial-gradient(circle at 30% 20%, ${island.accent}66, transparent 60%), linear-gradient(160deg, ${island.bg[0]}, ${island.bg[1]})`;
  $('map-island-caption').textContent = complete
    ? `${island.name} · остров восстановлен!`
    : `${island.name} · построек ${restored} из ${buildings.length}`;
  const restoreBtn = $<HTMLButtonElement>('btn-restore');
  restoreBtn.disabled = complete || buildings.length === 0;
  restoreBtn.textContent = complete ? 'Всё восстановлено' : 'Восстановить';
  $('map-hint').textContent =
    islandLevels.length > 0
      ? 'Звёзды за уровни трать на восстановление построек острова — они возвращают ему свет.'
      : 'Уровни этого острова откроются в следующем большом обновлении.';

  const switcher = $('island-switch');
  switcher.innerHTML = '';
  for (const isl of ISLANDS) {
    const hasLevels = islandHasLevels(isl.id);
    const unlockedIsland = hasLevels && islandUnlocked(isl.id);
    const btn = document.createElement('button');
    btn.className = `island-btn${isl.id === islandId ? ' active' : ''}`;
    btn.disabled = !unlockedIsland && isl.id !== islandId;
    btn.setAttribute(
      'aria-label',
      !hasLevels ? `Остров ${isl.id}: ${isl.name} — скоро` : unlockedIsland ? `Остров ${isl.id}: ${isl.name}` : `Остров ${isl.id} закрыт`,
    );
    if (unlockedIsland) {
      btn.innerHTML = `<b>Остров ${isl.id}</b><small>${escapeHtml(isl.name)}</small>`;
    } else if (hasLevels) {
      btn.innerHTML = `<b>Остров ${isl.id}</b><small>🔒</small>`;
    } else {
      btn.innerHTML = `<b>Остров ${isl.id}</b><small>скоро</small>`;
    }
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
      openAbilityPick({ kind: 'level', id: level.id });
    });
    grid.appendChild(btn);
  }
  renderMapBoss(islandId);
}

function renderMapBoss(islandId: number): void {
  const card = $('map-boss');
  const boss = bossForIsland(islandId);
  if (!boss) {
    card.hidden = true;
    return;
  }
  card.hidden = false;
  const unlocked = bossUnlocked(save, boss);
  const defeated = save.bosses.defeated.includes(boss.id);
  card.classList.toggle('locked', !unlocked);
  card.classList.toggle('done', defeated);
  $('map-boss-icon').textContent = boss.icon;
  $('map-boss-name').textContent = `${boss.name} · ${boss.title}`;
  $('map-boss-desc').textContent = !unlocked
    ? `Победи уровень ${boss.island * LEVELS_PER_ISLAND} — и босс острова выйдет на бой.`
    : defeated
      ? 'Босс побеждён! Можно сразиться снова.'
      : `Босс острова · Награда: ${rewardText(boss.reward)}`;
  const btn = $<HTMLButtonElement>('map-boss-btn');
  btn.disabled = !unlocked;
  btn.textContent = !unlocked ? '🔒 Закрыто' : defeated ? 'Ещё раз' : 'Сразиться';
  btn.onclick = () => {
    audio.unlock();
    audio.playUi();
    openAbilityPick({ kind: 'boss', id: boss.id });
  };
}

// ------------------------------------------------------------------ island restoration

function openRestore(islandId: number): void {
  restoreIsland = islandId;
  renderRestoreModal();
  openOverlay('modal-restore');
}

function renderRestoreModal(): void {
  const island = getIsland(restoreIsland);
  const buildings = buildingsOf(restoreIsland);
  const restored = restoredCount(save, restoreIsland);
  const available = availableStars(save);
  $('restore-title').textContent = island.name;
  $('restore-sub').textContent = `Восстановлено ${restored} из ${buildings.length} · свободных звёзд ⭐ ${available} (всего заработано ${totalStarsEarned(save)}, потрачено ${totalStarsEarned(save) - available}).`;
  const list = $('restore-list');
  list.innerHTML = '';
  buildings.forEach((building, index) => {
    const isDone = index < restored;
    const isNext = index === restored;
    const row = document.createElement('div');
    row.className = `restore-item${isDone ? ' done' : isNext ? ' next' : ' locked'}`;
    const desc = isDone ? 'Восстановлено' : `Награда: ${rewardText(building.reward)}`;
    row.innerHTML =
      `<div class="restore-icon" aria-hidden="true">${building.icon}</div>` +
      `<div class="restore-main"><div class="restore-name">${escapeHtml(building.name)}</div><div class="restore-desc">${escapeHtml(desc)}</div></div>`;
    if (isDone) {
      const mark = document.createElement('span');
      mark.className = 'restore-done';
      mark.textContent = '✓';
      row.appendChild(mark);
    } else if (isNext) {
      const btn = document.createElement('button');
      btn.className = 'restore-btn';
      btn.disabled = available < building.cost;
      btn.textContent = available >= building.cost ? `⭐ ${building.cost}` : `⭐ ${building.cost} (−${building.cost - available})`;
      btn.setAttribute('aria-label', `Восстановить «${building.name}» за ${building.cost} звёзд`);
      btn.addEventListener('click', () => doRestore());
      row.appendChild(btn);
    } else {
      const lock = document.createElement('span');
      lock.className = 'restore-lock';
      lock.textContent = `🔒 ⭐ ${building.cost}`;
      row.appendChild(lock);
    }
    list.appendChild(row);
  });
}

function doRestore(): void {
  audio.unlock();
  const result = restoreNextBuilding(save, restoreIsland);
  if (!result) {
    audio.playInvalid();
    return;
  }
  const sparkResult = addSparkXp(save, RESTORE_SPARK_XP);
  const notes = collectUnlocks();
  applySparkCosmetics();
  const parts = [`«${result.building.name}» восстановлено: ${rewardText(result.reward)}`];
  if (result.islandComplete) parts.push('остров восстановлен полностью!');
  if (sparkResult.stageUp) parts.push(`Искра выросла: ${sparkResult.stageUp.name}!`);
  parts.push(...notes);
  if (result.islandComplete || sparkResult.stageUp) audio.playWin();
  else audio.playStar(2);
  toast(parts.join(' · '));
  scheduleSave();
  renderMap();
  renderRestoreModal();
}

// ------------------------------------------------------------------ spark screen

function renderSparkScreen(): void {
  const body = $('spark-body');
  body.innerHTML = '';
  const info = sparkStageInfo(save.spark.xp);
  const stage = info.stage;
  const skinId = isSkinUnlocked(save.spark.skin, stage.stage) ? save.spark.skin : stage.skin;
  $('spark-stage-pill').textContent = `Стадия ${stage.stage}`;

  const hero = document.createElement('section');
  hero.className = 'reward-card spark-hero';
  const xpPct = info.next ? Math.min(100, Math.round(((save.spark.xp - stage.xp) / Math.max(1, info.next.xp - stage.xp)) * 100)) : 100;
  hero.innerHTML =
    `<div class="spark-preview" data-skin="${skinId}" aria-hidden="true">🐉</div>` +
    `<div class="spark-hero-main"><h3>${escapeHtml(stage.name)} <small>стадия ${stage.stage} из ${SPARK_STAGES.length}</small></h3>` +
    `<p class="reward-sub">${escapeHtml(stage.perk)}</p>` +
    `<div class="quest-bar"><i style="width:${xpPct}%"></i></div>` +
    `<p class="reward-sub">${info.next ? `Опыт: ${save.spark.xp} / ${info.next.xp} · до стадии «${escapeHtml(info.next.name)}»` : `Максимальная стадия · опыт ${save.spark.xp}`}</p></div>`;
  body.appendChild(hero);

  const perks = document.createElement('section');
  perks.className = 'reward-card';
  perks.innerHTML = `<h3>✨ Умения Искры</h3><p class="reward-sub">Искра растёт от побед и восстановленных построек и помогает на поле.</p>`;
  for (const st of SPARK_STAGES) {
    const unlocked = st.stage <= stage.stage;
    const item = document.createElement('div');
    item.className = `spark-perk${unlocked ? ' unlocked' : ''}`;
    item.innerHTML =
      `<span class="spark-perk-mark" aria-hidden="true">${unlocked ? '✓' : st.stage}</span>` +
      `<div><div class="quest-title">${escapeHtml(st.name)} · опыт ${st.xp}</div><div class="quest-meta">${escapeHtml(st.perk)}</div></div>`;
    perks.appendChild(item);
  }
  body.appendChild(perks);

  const resonance = document.createElement('section');
  resonance.className = 'reward-card';
  resonance.innerHTML =
    `<h3>⚡ Резонанс Эфира</h3>` +
    `<p class="reward-sub">Перед каждым уровнем выбирается одна активная способность Искры. Шкала энергии заполняется за фишки, препятствия, бонусы, каскады, комбо и продвижение целей. Способность не тратит ход, а в дуэлях резонанс отключён.</p>`;
  for (const def of ABILITY_DEFS) {
    const item = document.createElement('div');
    item.className = 'spark-perk unlocked';
    item.innerHTML =
      `<span class="spark-perk-mark ability-mark" aria-hidden="true">${abilityIcon(def.icon, 16)}</span>` +
      `<div><div class="quest-title">${escapeHtml(def.name)}</div><div class="quest-meta">${escapeHtml(def.desc)}</div></div>`;
    resonance.appendChild(item);
  }
  body.appendChild(resonance);

  const skins = document.createElement('section');
  skins.className = 'reward-card';
  skins.innerHTML = `<h3>🎨 Облики Искры</h3><p class="reward-sub">Новый облик открывается с каждой стадией роста. Выбери любимый — он останется с тобой в меню и на поле.</p>`;
  const skinGrid = document.createElement('div');
  skinGrid.className = 'skin-grid';
  for (const skin of SPARK_SKINS) {
    const unlocked = isSkinUnlocked(skin.id, stage.stage);
    const selected = unlocked && skinId === skin.id;
    const card = document.createElement('button');
    card.type = 'button';
    card.className = `skin-card${selected ? ' selected' : ''}${unlocked ? '' : ' locked'}`;
    card.disabled = !unlocked;
    card.innerHTML =
      `<span class="skin-preview" data-skin="${skin.id}" aria-hidden="true">🐉</span>` +
      `<span class="skin-name">${escapeHtml(skin.name)}</span>` +
      `<span class="skin-hint">${unlocked ? (selected ? 'Выбран' : 'Выбрать') : `Стадия ${skin.stage}`}</span>`;
    card.addEventListener('click', () => {
      if (!isSkinUnlocked(skin.id, stage.stage)) return;
      audio.unlock();
      audio.playUi();
      save.spark.skin = skin.id;
      applySparkCosmetics();
      scheduleSave();
      renderSparkScreen();
      toast(`Облик: ${skin.name}`);
    });
    skinGrid.appendChild(card);
  }
  skins.appendChild(skinGrid);
  body.appendChild(skins);

  const crystals = document.createElement('section');
  crystals.className = 'reward-card';
  crystals.innerHTML = `<h3>💎 Кристаллы островов</h3><p class="reward-sub">Кристалл острова загорается, когда все его постройки восстановлены. Сейчас открыто ${save.collections.crystals.length} из ${CRYSTALS.length}.</p>`;
  const cGrid = document.createElement('div');
  cGrid.className = 'collection-grid';
  for (const crystal of CRYSTALS) {
    const has = save.collections.crystals.includes(crystal.id);
    const cell = document.createElement('div');
    cell.className = `collection-item${has ? ' unlocked' : ''}`;
    cell.innerHTML =
      `<span class="collection-icon" aria-hidden="true">${has ? crystal.icon : '❔'}</span>` +
      `<span class="collection-name">${has ? escapeHtml(crystal.name) : '???'}</span>` +
      `<span class="collection-hint">${escapeHtml(crystal.hint)}</span>`;
    cGrid.appendChild(cell);
  }
  crystals.appendChild(cGrid);
  body.appendChild(crystals);

  const artifacts = document.createElement('section');
  artifacts.className = 'reward-card';
  artifacts.innerHTML = `<h3>🏺 Артефакты</h3><p class="reward-sub">Открываются за особые дела хранителя: ${save.collections.artifacts.length} из ${ARTIFACTS.length}.</p>`;
  const aGrid = document.createElement('div');
  aGrid.className = 'collection-grid';
  for (const artifact of ARTIFACTS) {
    const has = save.collections.artifacts.includes(artifact.id);
    const cell = document.createElement('div');
    cell.className = `collection-item${has ? ' unlocked' : ''}`;
    cell.innerHTML =
      `<span class="collection-icon" aria-hidden="true">${has ? artifact.icon : '❔'}</span>` +
      `<span class="collection-name">${has ? escapeHtml(artifact.name) : '???'}</span>` +
      `<span class="collection-hint">${escapeHtml(artifact.hint)}</span>`;
    aGrid.appendChild(cell);
  }
  artifacts.appendChild(aGrid);
  body.appendChild(artifacts);
}

// ------------------------------------------------------------------ resonance

function currentAbility(): AbilityDef {
  return abilityById(save.resonance.ability) ?? ABILITY_DEFS[0]!;
}

function openAbilityPick(target: { kind: 'level'; id: number } | { kind: 'boss'; id: string }): void {
  if (!abilityById(save.resonance.ability)) save.resonance.ability = ABILITY_DEFS[0]!.id;
  pendingLevel = target;
  renderAbilityPick();
  openOverlay('modal-ability');
}

function renderAbilityPick(): void {
  const list = $('ability-list');
  list.innerHTML = '';
  const chosen = currentAbility().id;
  for (const def of ABILITY_DEFS) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = `ability-card${def.id === chosen ? ' selected' : ''}`;
    card.setAttribute('aria-label', `${def.name}: ${def.desc}`);
    card.innerHTML =
      `<span class="ability-icon" aria-hidden="true">${abilityIcon(def.icon, 22)}</span>` +
      `<span class="ability-main"><span class="ability-name">${escapeHtml(def.name)}</span>` +
      `<span class="ability-desc">${escapeHtml(def.desc)}</span></span>`;
    card.addEventListener('click', () => {
      audio.unlock();
      audio.playUi();
      save.resonance.ability = def.id;
      scheduleSave();
      renderAbilityPick();
    });
    list.appendChild(card);
  }
}

function updateResonanceBar(): void {
  const s = session;
  if (!s) return;
  const bar = $('resonance-bar');
  bar.hidden = !!s.duel;
  const def = abilityById(s.ability) ?? ABILITY_DEFS[0]!;
  const ready = s.energy >= def.cost;
  $('resonance-icon').innerHTML = abilityIcon(def.icon, 18);
  $('resonance-name').textContent = def.name;
  const pct = Math.max(0, Math.min(100, Math.round((s.energy / RESONANCE_MAX) * 100)));
  const fill = $('resonance-fill');
  fill.style.width = `${pct}%`;
  fill.classList.toggle('ready', ready);
  bar.classList.toggle('ready', ready);
  const btn = $<HTMLButtonElement>('resonance-btn');
  btn.disabled = !ready || s.busy || s.paused || s.finished || !!s.duel;
  btn.textContent = ready ? 'Искра!' : `${Math.floor(s.energy)}/${def.cost}`;
  btn.setAttribute(
    'aria-label',
    ready ? `Применить способность «${def.name}»` : `Энергия резонанса ${Math.floor(s.energy)} из ${def.cost}`,
  );
}

function snapshotProgress(p: GoalProgress): GoalProgress {
  return { collected: [...p.collected], breaks: { ...p.breaks }, dropped: p.dropped, cleared: p.cleared, score: p.score, combos: p.combos };
}

/** Сколько целей продвинулось за ход — это тоже подпитывает резонанс. */
function goalStepsFor(s: Session, before: GoalProgress): number {
  let steps = 0;
  for (const g of s.level.goals) {
    if (goalCurrent(g, s.progress) > goalCurrent(g, before)) steps++;
  }
  return steps;
}

function addEnergy(s: Session, result: MoveResult, goalSteps: number): void {
  if (s.duel) return;
  const def = abilityById(s.ability) ?? ABILITY_DEFS[0]!;
  const before = s.energy;
  s.energy = energyAfter(s.energy, energyForResult(result, goalSteps));
  if (before < def.cost && s.energy >= def.cost) {
    toast(`Резонанс готов: ${def.name}!`);
    audio.playStar(1);
  }
}

async function useAbility(): Promise<void> {
  const s = session;
  const v = view;
  if (!s || !v || s.busy || s.paused || s.finished || s.duel) return;
  const def = abilityById(s.ability) ?? ABILITY_DEFS[0]!;
  if (s.energy < def.cost) {
    audio.playInvalid();
    return;
  }
  const result = s.board.applyAbility(def.id);
  if (!result) {
    audio.playInvalid();
    toast('Способности сейчас нечего делать');
    return;
  }
  s.energy = Math.max(0, s.energy - def.cost);
  s.busy = true;
  cancelHint();
  audio.playAbility(def.id);
  sparkReact('cheer');
  updateHud();
  await v.animateResult(result, (n) => {
    if (n >= 2) toast(`Каскад ×${n}!`);
  });
  if (session !== s) return;
  addResultToProgress(s.progress, result);
  s.score += result.points;
  s.lastActionAt = performance.now();
  trackMoveQuests(result);
  if (s.boss) applyBossDamage(result);
  updateHud();
  scheduleSave();
  if (s.boss) {
    if (s.boss.hp <= 0) {
      await finishBoss(true);
      return;
    }
    s.busy = false;
    updateBoosterBar();
    scheduleHint();
    return;
  }
  if (checkWin()) {
    await finishLevel(true);
    return;
  }
  s.busy = false;
  updateBoosterBar();
  scheduleHint();
}

// ------------------------------------------------------------------ game

const TIPS: Record<number, string> = {
  1: 'Собери 3 одинаковые фишки в ряд',
  2: 'Свайпни фишку или тапни две соседние',
  3: '4 в ряд рождают ракету',
  4: 'Квадрат 2×2 призывает эфирного помощника',
  5: 'Форма буквы Г или Т — это бомба',
  6: '5 в ряд — сфера, убирающая целый цвет',
  7: 'Поменяй два бонуса местами — вспыхнет комбо',
  8: 'Эфирный помощник летит к цели и бьёт по площади',
  9: 'Ракета плюс бомба выжигают крест из линий',
  10: 'Искра верит в тебя!',
};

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
  closeOverlay('modal-duel-result');
  closeOverlay('modal-boss-result');
  hammerPick = false;
  lastOutcome = null;
  lastWinNotes = [];
  ensureQuests(save, localDayKey());
  showScreen('game');

  let starterNote = '';
  if (!session || session.levelId !== levelId || session.finished || session.duel || session.boss) {
    const board = Board.fromLevel(level);
    const sparkStage = currentSparkStage();
    // Серия побед и стадия Искры дарят стартовые бонусы: бонусные фишки появляются на поле сразу.
    const streakStarters = startingSpecialsForStreak(save.streak.current);
    const sparkStarter = sparkFreeStarter(sparkStage) ? 1 : 0;
    const bonusStarters = Math.max(streakStarters, sparkStarter);
    const pendingStarters: { pos: Pos; special: Special }[] = [];
    for (let i = 0; i < bonusStarters; i++) {
      const created = board.addStartingSpecial();
      if (created) pendingStarters.push(created);
    }
    if (bonusStarters > 0) {
      starterNote = streakStarters > 0 ? 'Стартовый бонус серии побед!' : 'Стартовый бонус Искры!';
    }
    session = {
      levelId,
      level,
      board,
      movesLeft: level.moves + sparkMoveBonus(sparkStage),
      movesUsed: 0,
      score: 0,
      progress: emptyProgress(board.colors),
      busy: false,
      paused: false,
      finished: false,
      starterUsed: false,
      pendingStarters,
      lastActionAt: performance.now(),
      energy: 0,
      ability: currentAbility().id,
    };
  }
  applyGameMode();
  updateHud();
  const tip = $('tip');
  let tipText = TIPS[levelId] ?? level.tip ?? '';
  if (starterNote) tipText = `${tipText} · ${starterNote}`.trim();
  tip.textContent = tipText;
  tip.classList.toggle('visible', !!tipText);

  const theme = getIsland(level.island);
  applyIslandTheme(theme);
  audio.startMusic({ root: theme.root, tempo: theme.tempo, accent: theme.accent });
  launchGameView();
}

function startDuel(opponent: DuelistDef): void {
  if (!opponentUnlocked(opponent, save.duel.rating)) {
    toast(`Соперник откроется в лиге «${leagueByTier(opponent.tier).name}»`);
    return;
  }
  closeOverlay('modal-result');
  closeOverlay('modal-pause');
  closeOverlay('modal-duel-result');
  closeOverlay('modal-boss-result');
  hammerPick = false;
  lastOutcome = null;
  lastWinNotes = [];
  ensureQuests(save, localDayKey());

  // Новая встреча — новый детерминированный seed; номер встречи хранится в сохранении.
  const matchIndex = save.duel.matches;
  save.duel.matches = matchIndex + 1;
  scheduleSave();

  const level = duelLevel(opponent, matchIndex);
  const board = Board.fromLevel(level);
  session = {
    levelId: 0,
    level,
    board,
    movesLeft: DUEL_MOVES_PER_SIDE,
    movesUsed: 0,
    score: 0,
    progress: emptyProgress(board.colors),
    busy: false,
    paused: false,
    finished: false,
    starterUsed: true,
    pendingStarters: [],
    lastActionAt: performance.now(),
    energy: 0,
    ability: currentAbility().id,
    duel: {
      opponent,
      opponentScore: 0,
      opponentMovesLeft: DUEL_MOVES_PER_SIDE,
      turn: 'player',
      botRng: createRng(hashSeed('duel-bot', opponent.id, matchIndex)),
    },
  };
  showScreen('game');
  applyGameMode();
  updateHud();
  const tip = $('tip');
  tip.textContent = opponent.intro;
  tip.classList.add('visible');
  const theme = getIsland(level.island);
  applyIslandTheme(theme);
  audio.startMusic({ root: theme.root, tempo: theme.tempo, accent: theme.accent });
  launchGameView();
}

function startBoss(bossId: string): void {
  const boss = bossById(bossId);
  if (!boss) return;
  if (!bossUnlocked(save, boss)) {
    toast(`Сначала победи уровень ${boss.island * LEVELS_PER_ISLAND}`);
    return;
  }
  closeOverlay('modal-result');
  closeOverlay('modal-pause');
  closeOverlay('modal-duel-result');
  closeOverlay('modal-boss-result');
  hammerPick = false;
  lastOutcome = null;
  lastWinNotes = [];
  ensureQuests(save, localDayKey());

  const level = bossLevel(boss);
  const board = Board.fromLevel(level);
  session = {
    levelId: 0,
    level,
    board,
    movesLeft: level.moves + sparkMoveBonus(currentSparkStage()),
    movesUsed: 0,
    score: 0,
    progress: emptyProgress(board.colors),
    busy: false,
    paused: false,
    finished: false,
    starterUsed: false,
    pendingStarters: [],
    lastActionAt: performance.now(),
    energy: 0,
    ability: currentAbility().id,
    boss: { def: boss, hp: boss.hp, maxHp: boss.hp, damage: 0, attacks: 0 },
  };
  showScreen('game');
  applyGameMode();
  updateHud();
  const tip = $('tip');
  tip.textContent = boss.intro;
  tip.classList.add('visible');
  const theme = getIsland(boss.island);
  applyIslandTheme(theme);
  audio.startMusic({ root: theme.root, tempo: theme.tempo, accent: theme.accent });
  launchGameView();
}

/** Показывает нужные панели игрового экрана под текущий режим. */
function applyGameMode(): void {
  const s = session;
  const duel = !!s?.duel;
  const boss = !!s?.boss;
  $('duel-bar').hidden = !duel;
  $('boss-bar').hidden = !boss;
  $('resonance-bar').hidden = duel;
  $('booster-bar').hidden = duel;
  $('game-sub').hidden = duel;
  $('screen-game').classList.toggle('mode-duel', duel);
  $('screen-game').classList.toggle('mode-boss', boss);
}

function updateDuelBar(): void {
  const s = session;
  if (!s || !s.duel) return;
  const d = s.duel;
  $('duel-player-score').textContent = String(s.score);
  $('duel-opp-name').textContent = d.opponent.name;
  $('duel-opp-icon').textContent = d.opponent.icon;
  $('duel-opp-score').textContent = String(d.opponentScore);
  const turn = $('duel-turn');
  turn.classList.toggle('foe', d.turn === 'opponent');
  if (d.turn === 'player') turn.textContent = 'Твой ход';
  else if (d.turn === 'opponent') turn.textContent = `${d.opponent.name} ходит…`;
  else turn.textContent = 'Дуэль окончена';
}

function updateBossBar(): void {
  const s = session;
  if (!s || !s.boss) return;
  const b = s.boss;
  $('boss-icon').textContent = b.def.icon;
  $('boss-name').textContent = `${b.def.name} · ${b.def.title}`;
  $('boss-hp-text').textContent = `${b.hp} / ${b.maxHp}`;
  $('boss-hp-fill').style.width = `${Math.max(0, Math.min(100, (b.hp / Math.max(1, b.maxHp)) * 100))}%`;
}

async function initGameView(): Promise<void> {
  const current = session;
  if (!current) return;
  const host = $('board');
  if (view) view.destroy();
  const v = new BoardView();
  view = v;
  await v.init(host, current.board, {
    reduceMotion: () => save.settings.reduceMotion,
    colorblind: () => save.settings.colorblind,
    onSwapRequest: (a, b) => {
      void handleSwap(a, b);
    },
  });
  if (current.pendingStarters.length > 0) {
    for (const starter of current.pendingStarters) v.applyCreatedSpecial(starter.pos, starter.special);
    current.pendingStarters = [];
  }
  if (session === current) scheduleHint();
}

function launchGameView(): void {
  void initGameView().catch((err) => {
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
  const level = s.level;
  $('hud-level').textContent = s.duel
    ? `Дуэль · ${s.duel.opponent.name}`
    : s.boss
      ? `Босс · ${s.boss.def.name}`
      : `Уровень ${level.id} · ${level.name}`;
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
  if (s.duel) updateDuelBar();
  if (s.boss) updateBossBar();
  updateResonanceBar();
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
  heat: '🔥',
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
    case 'clear':
      return '<span class="goal-icon goal-icon-clear" aria-hidden="true">✸</span>';
    case 'score':
      return '<span class="goal-icon goal-icon-score" aria-hidden="true">★</span>';
    case 'combo':
      return '<span class="goal-icon goal-icon-combo" aria-hidden="true">⚡</span>';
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
    case 'clear':
      return 'Уничтожить объекты';
    case 'score':
      return 'Набрать очки';
    case 'combo':
      return 'Сделать комбо';
  }
}

function scheduleHint(): void {
  if (hintTimer !== null) clearTimeout(hintTimer);
  hintTimer = window.setTimeout(() => {
    hintTimer = null;
    if (!session || session.busy || session.paused || session.finished || !view) return;
    const hint = session.board.findHint();
    if (hint) view.showHint(hint.a, hint.b);
  }, sparkHintDelay(currentSparkStage()));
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
  if (s.duel && s.duel.turn !== 'player') return;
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
  sparkReact(result.cascades >= 2 ? 'cheer' : 'move');

  s.movesLeft = Math.max(0, s.movesLeft - 1);
  s.movesUsed++;
  const progressBefore = snapshotProgress(s.progress);
  addResultToProgress(s.progress, result);
  s.score += result.points;
  s.lastActionAt = performance.now();
  addEnergy(s, result, goalStepsFor(s, progressBefore));
  trackMoveQuests(result);

  if (s.duel) {
    updateHud();
    if (s.duel.opponentMovesLeft <= 0) {
      await finishDuel();
      return;
    }
    await botTurn(s);
    return;
  }

  if (s.boss) {
    applyBossDamage(result);
    updateHud();
    if (s.boss.hp <= 0) {
      await finishBoss(true);
      return;
    }
    if (s.movesLeft <= 0) {
      await finishBoss(false);
      return;
    }
    await bossCounterAttack(s);
    s.busy = false;
    updateBoosterBar();
    scheduleHint();
    return;
  }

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

/** Ход соперника в дуэли: тот же жадный бот, но со своим характером и весами. */
async function botTurn(s: Session): Promise<void> {
  const d = s.duel;
  const v = view;
  if (!d || !v) {
    s.busy = false;
    return;
  }
  d.turn = 'opponent';
  updateDuelBar();
  await delay(save.settings.reduceMotion ? 140 : 620);
  if (session !== s || s.finished) return;

  const move = pickBotMove(s.board, d.botRng, d.opponent.skill, botWeightsFor(d.opponent));
  if (move) {
    const result = s.board.applySwap(move.a, move.b);
    if (result) {
      await v.animateSwap(move.a, move.b, true);
      if (session !== s || s.finished) return;
      await v.animateResult(result, (n) => {
        if (n >= 2) toast(`Соперник собрал каскад ×${n}`);
      });
      if (session !== s || s.finished) return;
      d.opponentScore += Math.max(0, Math.round(result.points * d.opponent.scoreMult));
    }
  }
  d.opponentMovesLeft = Math.max(0, d.opponentMovesLeft - 1);
  updateHud();
  d.turn = d.opponentMovesLeft <= 0 || s.movesLeft <= 0 ? 'over' : 'player';
  updateDuelBar();
  if (d.opponentMovesLeft <= 0 || s.movesLeft <= 0) {
    await finishDuel();
    return;
  }
  s.busy = false;
  updateBoosterBar();
  scheduleHint();
}

function applyBossDamage(result: MoveResult): void {
  const s = session;
  if (!s || !s.boss) return;
  const dmg = bossDamage(result);
  if (dmg <= 0) return;
  s.boss.hp = Math.max(0, s.boss.hp - dmg);
  s.boss.damage += dmg;
  const bar = $('boss-bar');
  bar.classList.remove('hit');
  void bar.offsetWidth;
  bar.classList.add('hit');
}

async function bossCounterAttack(s: Session): Promise<void> {
  const b = s.boss;
  if (!b || b.hp <= 0 || s.movesLeft <= 0) return;
  if (s.movesUsed % b.def.attackEvery !== 0) return;
  const attack = bossAttack(s.board, b.def);
  if (!attack) return;
  b.attacks++;
  toast(`${b.def.name} ${attack.text}!`);
  audio.playSpecial('bomb');
  view?.refreshBoard();
  await delay(save.settings.reduceMotion ? 80 : 460);
}

async function finishDuel(): Promise<void> {
  const s = session;
  if (!s || !s.duel || s.finished) return;
  s.finished = true;
  s.busy = true;
  cancelHint();
  closeOverlay('modal-pause');
  const d = s.duel;
  d.turn = 'over';
  updateDuelBar();

  const result = applyDuelOutcome(save, d.opponent, s.score, d.opponentScore);
  const notes: string[] = [];
  if (result.promoted) notes.push(`🏅 Новая лига: ${result.league.name}!`);
  const duelDay = localDayKey();
  const duelEventPts = addEventPoints(
    save,
    duelDay,
    result.outcome === 'win' ? EVENT_POINTS_DUEL_WIN : result.outcome === 'draw' ? EVENT_POINTS_DUEL_DRAW : 0,
  );
  if (duelEventPts > 0) notes.push(`🎉 Событие «${activeSeason(duelDay).name}»: +${duelEventPts} очков`);
  if (result.outcome === 'win') {
    const spark = addSparkXp(save, DUEL_WIN_SPARK_XP);
    if (spark.stageUp) notes.push(`🐉 Искра выросла: ${spark.stageUp.name}!`);
    notes.push(...collectUnlocks());
    applySparkCosmetics();
    audio.playWin();
    sparkReact('win');
  } else if (result.outcome === 'lose') {
    audio.playLose();
  } else {
    audio.playUi();
  }
  scheduleSave();
  lastDuelInfo = {
    opponent: d.opponent,
    playerScore: s.score,
    opponentScore: d.opponentScore,
    result,
    notes,
  };
  showDuelResult();
}

function showDuelResult(): void {
  const info = lastDuelInfo;
  if (!info) return;
  const title = $('duel-result-title');
  title.textContent = info.result.outcome === 'win' ? 'Победа в дуэли!' : info.result.outcome === 'draw' ? 'Ничья' : 'Поражение';
  title.classList.toggle('lose', info.result.outcome === 'lose');
  $('duel-result-icon').textContent = info.opponent.icon;
  $('duel-result-score').textContent = `${info.playerScore} : ${info.opponentScore} · ${info.opponent.name}`;
  const ratingEl = $('duel-result-rating');
  const sign = info.result.ratingDelta > 0 ? '+' : '';
  ratingEl.textContent = `Рейтинг ${sign}${info.result.ratingDelta} → ${info.result.rating} · ${info.result.league.icon} ${info.result.league.name}`;
  ratingEl.classList.toggle('down', info.result.ratingDelta < 0);
  const rewards = $('duel-result-rewards');
  rewards.innerHTML = '';
  const coins = document.createElement('div');
  coins.className = 'coins';
  coins.textContent = `🪙 +${info.result.coins} монет`;
  rewards.appendChild(coins);
  for (const note of info.notes) {
    const line = document.createElement('div');
    line.className = 'note good';
    line.textContent = note;
    rewards.appendChild(line);
  }
  openOverlay('modal-duel-result');
}

async function finishBoss(won: boolean): Promise<void> {
  const s = session;
  if (!s || !s.boss || s.finished) return;
  s.finished = true;
  s.busy = true;
  cancelHint();
  closeOverlay('modal-pause');
  const b = s.boss;
  const def = b.def;
  const first = won && !save.bosses.defeated.includes(def.id);
  const notes: string[] = [];
  let rewardLine: string;
  if (won) {
    if (first) {
      save.bosses.defeated.push(def.id);
      addReward(save.wallet, def.reward);
      rewardLine = `🎁 ${rewardText(def.reward)}`;
      const spark = addSparkXp(save, BOSS_SPARK_XP);
      if (spark.stageUp) notes.push(`🐉 Искра выросла: ${spark.stageUp.name}!`);
      notes.push(...collectUnlocks());
      notes.push('Босс острова побеждён!');
      applySparkCosmetics();
    } else {
      const coins = bossRepeatCoins(def);
      save.wallet.coins += coins;
      rewardLine = `🪙 +${coins} монет`;
      notes.push('Босс снова повержен!');
    }
    const bossDay = localDayKey();
    const bossEventPts = addEventPoints(save, bossDay, first ? EVENT_POINTS_BOSS_WIN : EVENT_POINTS_BOSS_REPEAT);
    if (bossEventPts > 0) notes.push(`🎉 Событие «${activeSeason(bossDay).name}»: +${bossEventPts} очков`);
    audio.playWin();
    sparkReact('win');
    view?.celebrate();
  } else {
    save.wallet.coins += BOSS_LOSS_COINS;
    rewardLine = `🪙 +${BOSS_LOSS_COINS} монет`;
    notes.push('Нанеси ещё урона — попробуй снова!');
    audio.playLose();
  }
  scheduleSave();
  lastBossInfo = { boss: def, won, first, damage: b.damage, rewardLine, notes };
  showBossResult();
}

function showBossResult(): void {
  const info = lastBossInfo;
  if (!info) return;
  const title = $('boss-result-title');
  title.textContent = info.won ? 'Босс повержен!' : 'Босс устоял';
  title.classList.toggle('lose', !info.won);
  $('boss-result-icon').textContent = info.boss.icon;
  $('boss-result-score').textContent = `${info.boss.name} · урон ${Math.min(info.damage, info.boss.hp)} из ${info.boss.hp}`;
  const rewards = $('boss-result-rewards');
  rewards.innerHTML = '';
  const line = document.createElement('div');
  line.className = 'coins';
  line.textContent = info.rewardLine;
  rewards.appendChild(line);
  for (const note of info.notes) {
    const extra = document.createElement('div');
    extra.className = 'note good';
    extra.textContent = note;
    rewards.appendChild(extra);
  }
  openOverlay('modal-boss-result');
}

function goalsMet(): boolean {
  const s = session;
  if (!s) return false;
  return goalsComplete(s.level.goals, s.progress);
}

function checkWin(): boolean {
  const s = session;
  if (!s) return false;
  if (s.duel) return false;
  if (s.boss) return s.boss.hp <= 0;
  return goalsComplete(s.level.goals, s.progress);
}

async function finishLevel(won: boolean): Promise<void> {
  const s = session;
  if (!s || s.finished || s.duel || s.boss) return;
  s.finished = true;
  s.busy = true;
  cancelHint();

  const level = s.level;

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
  lastOutcome = applyLevelOutcome(save, won, stars, sparkCoinBonusPct(currentSparkStage()));
  lastWinNotes = [];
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
    const sparkResult = addSparkXp(save, sparkXpForWin(stars));
    if (sparkResult.stageUp) lastWinNotes.push(`🐉 Искра выросла: ${sparkResult.stageUp.name}!`);
    lastWinNotes.push(...collectUnlocks());
    const eventDay = localDayKey();
    const eventPts = addEventPoints(save, eventDay, eventPointsForLevel(stars));
    if (eventPts > 0) lastWinNotes.push(`🎉 Событие «${activeSeason(eventDay).name}»: +${eventPts} очков`);
    applySparkCosmetics();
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
  const level = s?.level;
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
    for (const text of lastWinNotes) {
      const extra = document.createElement('div');
      extra.className = 'note good';
      extra.textContent = text;
      rewardsEl.appendChild(extra);
    }
  }

  const retry = $<HTMLButtonElement>('result-retry');
  retry.textContent = won ? 'Заново' : 'Ещё раз';
  const next = $<HTMLButtonElement>('result-next');
  const hasNext = level.id < LEVELS.length;
  next.style.display = won && hasNext ? '' : 'none';
  next.onclick = () => {
    audio.playUi();
    closeOverlay('modal-result');
    if (hasNext) openAbilityPick({ kind: 'level', id: level.id + 1 });
  };
  retry.onclick = () => {
    audio.playUi();
    closeOverlay('modal-result');
    session = null;
    openAbilityPick({ kind: 'level', id: level.id });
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
    showScreen(session?.duel ? 'duel' : 'map');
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
  $('pause-map').textContent = session.duel ? 'Выйти из дуэли' : 'Выйти к карте';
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
  sparkReact('move');
  const progressBefore = snapshotProgress(s.progress);
  addResultToProgress(s.progress, result);
  s.score += result.points;
  s.lastActionAt = performance.now();
  addEnergy(s, result, goalStepsFor(s, progressBefore));
  addQuestProgress(save, 'boosters', 1);
  trackMoveQuests(result);
  if (s.boss) applyBossDamage(result);
  updateHud();
  scheduleSave();
  if (checkWin()) {
    if (s.boss) await finishBoss(true);
    else await finishLevel(true);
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

/** Карточка сезонного события для экрана наград. */
function buildEventCard(today: string): HTMLElement {
  const view = eventView(save, today);
  const card = document.createElement('section');
  card.className = 'reward-card event-card';
  card.style.borderColor = `${view.season.accent}66`;
  const unclaimed = view.milestones.filter((m) => !m.claimed);
  const upcoming = unclaimed.find((m) => !m.claimable);
  const nextText =
    unclaimed.length === 0
      ? 'Все награды сезона собраны!'
      : upcoming
        ? `До следующей награды осталось ${upcoming.def.points - view.points} очк.`
        : 'Награды сезона готовы — забери их!';
  card.innerHTML =
    `<div class="reward-head"><h3>🎉 Сезонное событие</h3><span class="streak-line">${view.points} очк.</span></div>` +
    `<div class="event-head"><span class="event-icon" aria-hidden="true">${view.season.icon}</span>` +
    `<div><div class="event-name">${escapeHtml(view.season.name)}</div>` +
    `<div class="reward-sub">${escapeHtml(view.season.description)}</div></div></div>` +
    `<p class="reward-sub">${nextText} Очки события дают победы на уровнях, дуэли и бои с боссами. Сезон идёт по дате устройства.</p>`;
  for (const m of view.milestones) {
    const row = document.createElement('div');
    row.className = `event-milestone${m.claimed ? ' done' : m.claimable ? ' ready' : ''}`;
    row.innerHTML =
      `<div class="event-milestone-main"><div class="quest-title">Награда: ${escapeHtml(rewardText(m.def.reward))}</div>` +
      `<div class="quest-meta">${m.def.points} очков события</div></div>`;
    if (m.claimed) {
      const mark = document.createElement('span');
      mark.className = 'restore-done';
      mark.textContent = '✓';
      row.appendChild(mark);
    } else if (m.claimable) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'quest-claim';
      btn.textContent = 'Забрать';
      btn.setAttribute('aria-label', `Забрать награду события: ${rewardText(m.def.reward)}`);
      btn.addEventListener('click', () => {
        audio.unlock();
        const claimed = claimEventMilestone(save, today, m.def.id);
        if (!claimed) return;
        audio.playWin();
        const extra = claimed.newlyCompleted ? ` · Сезон «${claimed.season.name}» пройден!` : '';
        toast(`Событие: ${rewardText(claimed.reward)}${extra}`);
        scheduleSave();
        rerenderRewards();
      });
      row.appendChild(btn);
    } else {
      const lock = document.createElement('span');
      lock.className = 'restore-lock';
      lock.textContent = `${Math.min(view.points, m.def.points)}/${m.def.points}`;
      row.appendChild(lock);
    }
    card.appendChild(row);
  }
  if (view.completed.length > 0) {
    const done = document.createElement('p');
    done.className = 'event-completed';
    done.textContent = `Пройдено сезонов: ${view.completed.map((s) => `${s.icon} ${s.name}`).join(' · ')}`;
    card.appendChild(done);
  }
  return card;
}

function renderRewards(): void {
  const today = localDayKey();
  ensureQuests(save, today);
  ensureSeason(save, today);
  $('rewards-coins').textContent = `🪙 ${save.wallet.coins}`;
  const body = $('rewards-body');
  body.innerHTML = '';

  // Сезонное событие
  body.appendChild(buildEventCard(today));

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
    const notes = collectUnlocks();
    audio.playWin();
    toast(`Сундук: ${rewardText(WEEKLY_CHEST_REWARD)}${notes.length > 0 ? ` · ${notes[0]}` : ''}`);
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
  const rng = createRng(hashSeed('wheel', today));
  const result = spinWheel(save, today, () => rng.next());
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

// ------------------------------------------------------------------ duel screen

function renderDuelScreen(): void {
  const body = $('duel-body');
  body.innerHTML = '';
  const today = localDayKey();
  const rating = save.duel.rating;
  const progress = leagueProgress(rating);
  $('duel-rating-pill').textContent = `${progress.league.icon} ${rating}`;

  const leagueCard = document.createElement('section');
  leagueCard.className = 'reward-card duel-league-card';
  const nextText = progress.next
    ? `До «${escapeHtml(progress.next.name)}»: ${progress.toNext} очк. рейтинга.`
    : 'Высшая лига — ты на вершине!';
  leagueCard.innerHTML =
    `<div class="duel-league-head"><span class="duel-league-icon" aria-hidden="true">${progress.league.icon}</span>` +
    `<div><h3>${escapeHtml(progress.league.name)}</h3>` +
    `<p class="reward-sub">Рейтинг ${rating} · побед ${save.duel.wins}, ничьих ${save.duel.draws}, поражений ${save.duel.losses}</p></div></div>` +
    `<p class="reward-sub">${nextText} Победа приносит очки рейтинга, поражение отнимает 10, ничья добавляет 5.</p>` +
    `<div class="quest-bar"><i style="width:${progress.pct}%"></i></div>`;
  body.appendChild(leagueCard);

  const board = leaderboardFor(rating, today);
  const rankCard = document.createElement('section');
  rankCard.className = 'reward-card';
  rankCard.innerHTML =
    `<div class="reward-head"><h3>🏅 Рейтинг лиги</h3><span class="streak-line">Место ${board.position} из ${board.entries.length}</span></div>` +
    `<p class="reward-sub">Соперники лиги обновляются каждую неделю. Побеждай — и поднимешься выше.</p>`;
  const list = document.createElement('div');
  list.className = 'leader-list';
  board.entries.forEach((entry, index) => {
    const row = document.createElement('div');
    row.className = `leader-row${entry.isPlayer ? ' me' : ''}`;
    row.innerHTML =
      `<span class="leader-pos">${index + 1}</span>` +
      `<span class="leader-icon" aria-hidden="true">${entry.icon}</span>` +
      `<span class="leader-name">${escapeHtml(entry.name)}</span>` +
      `<span class="leader-rating">${entry.rating}</span>`;
    list.appendChild(row);
  });
  rankCard.appendChild(list);
  body.appendChild(rankCard);

  const oppCard = document.createElement('section');
  oppCard.className = 'reward-card';
  oppCard.innerHTML =
    `<h3>⚔️ Соперники</h3>` +
    `<p class="reward-sub">Дуэль идёт на общем поле: вы с соперником ходите по очереди, у каждого по ${DUEL_MOVES_PER_SIDE} ходов. У кого больше очков — тот победил. Бустеры и резонанс в дуэли не используются.</p>`;
  for (const opp of DUELISTS) {
    const unlocked = opponentUnlocked(opp, rating);
    const leagueName = leagueByTier(opp.tier).name;
    const row = document.createElement('div');
    row.className = `duelist${unlocked ? '' : ' locked'}`;
    const meta = unlocked
      ? `${'★'.repeat(opp.tier)}${'☆'.repeat(Math.max(0, LEAGUES.length - opp.tier))} · награда ${duelCoinReward('win', opp)} 🪙`
      : `Откроется в лиге «${leagueName}»`;
    row.innerHTML =
      `<div class="duelist-icon" aria-hidden="true">${opp.icon}</div>` +
      `<div class="duelist-main"><div class="duelist-name">${escapeHtml(opp.name)}<span class="duelist-title">${escapeHtml(opp.title)}</span></div>` +
      `<div class="duelist-intro">${escapeHtml(opp.intro)}</div><div class="duelist-meta">${meta}</div></div>`;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'duelist-btn';
    btn.disabled = !unlocked;
    btn.textContent = unlocked ? 'Вызвать' : '🔒';
    btn.setAttribute('aria-label', unlocked ? `Вызвать на дуэль: ${opp.name}` : `${opp.name} откроется в лиге ${leagueName}`);
    btn.addEventListener('click', () => {
      audio.unlock();
      audio.playUi();
      startDuel(opp);
    });
    row.appendChild(btn);
    oppCard.appendChild(row);
  }
  body.appendChild(oppCard);
}

// ------------------------------------------------------------------ achievements screen

function renderAchievements(): void {
  const body = $('ach-body');
  body.innerHTML = '';
  const list = achievementList(save);
  const claimed = list.filter((a) => a.claimed).length;
  $('ach-pill').textContent = `${claimed} / ${list.length}`;

  const summary = document.createElement('section');
  summary.className = 'reward-card';
  summary.innerHTML =
    `<h3>🏆 Путь хранителя</h3>` +
    `<p class="reward-sub">Достижения открываются по мере игры: победы, звёзды, Искра, острова, дуэли, боссы и события. Получено ${claimed} из ${list.length}.</p>` +
    `<div class="quest-bar"><i style="width:${Math.round((claimed / Math.max(1, list.length)) * 100)}%"></i></div>`;
  body.appendChild(summary);

  const card = document.createElement('section');
  card.className = 'reward-card';
  for (const item of list) {
    const { def } = item;
    const row = document.createElement('div');
    row.className = `quest-item ach-item${item.claimed ? ' claimed' : ''}`;
    const ratio = Math.round((item.value / Math.max(1, def.target)) * 100);
    const meta = item.claimed
      ? `Получено · награда ${rewardText(def.reward)}`
      : `${item.value}/${def.target} · награда ${rewardText(def.reward)}`;
    row.innerHTML =
      `<div class="shop-icon ach-icon" aria-hidden="true">${def.icon}</div>` +
      `<div class="quest-main"><div class="quest-title">${escapeHtml(def.name)}</div>` +
      `<div class="quest-meta">${escapeHtml(def.hint)}</div>` +
      `<div class="quest-bar"><i style="width:${ratio}%"></i></div>` +
      `<div class="quest-meta">${escapeHtml(meta)}</div></div>`;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'quest-claim';
    btn.disabled = item.claimed || !item.done;
    btn.textContent = item.claimed ? 'Получено' : item.done ? 'Получить' : 'В процессе';
    btn.setAttribute(
      'aria-label',
      item.claimed ? `${def.name}: получено` : item.done ? `Получить награду: ${def.name}` : `${def.name}: ${item.value} из ${def.target}`,
    );
    btn.addEventListener('click', () => {
      audio.unlock();
      const claimedDef = claimAchievement(save, def.id);
      if (!claimedDef) return;
      audio.playWin();
      toast(`Достижение «${claimedDef.name}»: ${rewardText(claimedDef.reward)}`);
      scheduleSave();
      renderAchievements();
      renderMenu();
    });
    row.appendChild(btn);
    card.appendChild(row);
  }
  body.appendChild(card);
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
  $('btn-spark').addEventListener('click', () => {
    audio.unlock();
    audio.playUi();
    showScreen('spark');
  });
  $('btn-duel').addEventListener('click', () => {
    audio.unlock();
    audio.playUi();
    showScreen('duel');
  });
  $('btn-ach').addEventListener('click', () => {
    audio.unlock();
    audio.playUi();
    showScreen('achievements');
  });
  $('duel-back').addEventListener('click', () => {
    audio.playUi();
    showScreen('menu');
  });
  $('ach-back').addEventListener('click', () => {
    audio.playUi();
    showScreen('menu');
  });
  $('spark-back').addEventListener('click', () => {
    audio.playUi();
    renderMenu();
    showScreen('menu');
  });
  $('btn-restore').addEventListener('click', () => {
    audio.unlock();
    audio.playUi();
    openRestore(mapIslandId);
  });
  $('restore-close').addEventListener('click', () => {
    audio.playUi();
    closeOverlay('modal-restore');
    renderMenu();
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
      const theme = getIsland(session.level?.island ?? 1);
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
        ensureSeason(save, localDayKey());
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
      if (session.duel) {
        const opponent = session.duel.opponent;
        session = null;
        startDuel(opponent);
      } else if (session.boss) {
        const bossId = session.boss.def.id;
        session = null;
        startBoss(bossId);
      } else {
        const id = session.levelId;
        session = null;
        startLevel(id);
      }
    }
  });
  $('pause-map').addEventListener('click', () => {
    if (session?.busy) {
      toast('Дождись окончания хода');
      return;
    }
    audio.playUi();
    closeOverlay('modal-pause');
    const wasDuel = !!session?.duel;
    session = null;
    showScreen(wasDuel ? 'duel' : 'map');
  });

  $('duel-result-again').addEventListener('click', () => {
    audio.playUi();
    closeOverlay('modal-duel-result');
    const opponent = lastDuelInfo?.opponent;
    const canRematch = opponent ? opponentUnlocked(opponent, save.duel.rating) : false;
    session = null;
    if (opponent && canRematch) startDuel(opponent);
    else showScreen('duel');
  });
  $('duel-result-back').addEventListener('click', () => {
    audio.playUi();
    closeOverlay('modal-duel-result');
    session = null;
    showScreen('duel');
  });
  $('boss-result-again').addEventListener('click', () => {
    audio.playUi();
    closeOverlay('modal-boss-result');
    const bossId = lastBossInfo?.boss.id;
    session = null;
    if (bossId) startBoss(bossId);
    else showScreen('map');
  });
  $('boss-result-back').addEventListener('click', () => {
    audio.playUi();
    closeOverlay('modal-boss-result');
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

  $('resonance-btn').addEventListener('click', () => {
    audio.unlock();
    void useAbility();
  });
  $('ability-start').addEventListener('click', () => {
    audio.unlock();
    audio.playUi();
    const target = pendingLevel;
    pendingLevel = null;
    closeOverlay('modal-ability');
    if (!target) return;
    if (target.kind === 'level') startLevel(target.id);
    else startBoss(target.id);
  });
  $('ability-close').addEventListener('click', () => {
    audio.playUi();
    pendingLevel = null;
    closeOverlay('modal-ability');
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
      ensureSeason(save, localDayKey());
      if (screenIsGame()) scheduleHint();
      if ($('screen-rewards').classList.contains('active')) renderRewards();
      if ($('screen-duel').classList.contains('active')) renderDuelScreen();
      if ($('screen-achievements').classList.contains('active')) renderAchievements();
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
  ensureSeason(save, localDayKey());
  const bootNotes = collectUnlocks();
  if (bootNotes.length > 0) scheduleSave();
  applySettings();
  bindButtons();
  renderMenu();
  showScreen('menu');
  if (bootNotes.length > 0) window.setTimeout(() => toast(bootNotes[0]!), 900);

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
    if (target && target.closest('.map-body, .roadmap-body, .rewards-body, .spark-body, .duel-body, .ach-body, .sheet, .level-grid')) return;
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
