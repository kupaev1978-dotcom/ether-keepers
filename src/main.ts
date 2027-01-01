import './style.css';
import { paintCape, paintIslandPreview } from './render/cape';
import {
  FOX_NAME_MAX,
  MEMORY_FILTERS,
  MEMORY_FILTER_TITLES,
  MEMORY_KIND_TITLES,
  albumMemoryEntries,
  foxPhotoVariant,
  foxRescued,
  guardianFreed,
  recordMemory,
  sanitizeFoxName,
  syncAlbum,
  takeFoxPhoto,
  type AlbumMemoryEntry,
  type MemoryFilter,
  type MemoryKind,
} from './core/album';
import { foxHabitatSvg, foxPhotoPlaceholderSvg, foxPhotoSvg } from './render/fox';
import { keeperPortraitSvg } from './render/keeperPortrait';
import { sparkSvg, sparkTintForSkin } from './render/spark';
import roadmapData from '../roadmap.json';
import { achievementList, claimAchievement, claimableAchievements } from './core/achievements';
import { audio } from './audio/audio';
import { Board } from './core/board';
import {
  BOSS_LOSS_COINS,
  BOSS_SPARK_XP,
  ROOT_GUARDIAN_BOSS_ID,
  applyBossPhaseEvent,
  bossAttack,
  bossById,
  bossDamage,
  bossForIsland,
  bossHeartActive,
  bossHeartCleansed,
  bossLevel,
  bossPhaseAt,
  bossPhaseIndex,
  bossPhases,
  bossRepeatCoins,
  bossUnlocked,
  type BossDef,
} from './core/bosses';
import { pickBotMove } from './core/bot';
import { ARTIFACTS, CRYSTALS, refreshCollections } from './core/collections';
import { COSMETICS, buyCosmetic, equipCosmetic } from './core/cosmetics';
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
  BOOSTER_UNLOCK_LEVEL,
  DAILY_UNLOCK_LEVEL,
  QUESTS_UNLOCK_LEVEL,
  WHEEL_UNLOCK_LEVEL,
  isBoosterUnlocked,
  isDailyUnlocked,
  isQuestsUnlocked,
  isWheelUnlocked,
  unlockHint,
} from './core/unlocks';
import {
  EVENT_POINTS_BOSS_REPEAT,
  EVENT_POINTS_BOSS_WIN,
  EVENT_POINTS_DUEL_DRAW,
  EVENT_POINTS_DUEL_WIN,
  EVENT_TICKET_POINTS,
  activeSeason,
  addEventPoints,
  boostEventWithTicket,
  claimEventMilestone,
  ensureSeason,
  eventClaimableCount,
  eventPointsForLevel,
  eventView,
} from './core/events';
import {
  FUSION_DEFS,
  FUSION_NEED,
  FUSION_UNLOCK_LEVEL,
  addFusionCharges,
  elementName,
  emptyFusionCharges,
  fusionById,
  fusionReady,
  fusionUnlockedAt,
  type FusionCharges,
  type FusionDef,
  type FusionId,
} from './core/fusion';
import {
  addResultToProgress,
  addSummary,
  emptyObstacleCounts,
  emptyProgress,
  goalCurrent,
  goalNeeds,
  goalsComplete,
  type GoalProgress,
} from './core/goals';
import {
  RESTORE_SPARK_XP,
  availableStars,
  buildingsOf,
  islandFullyRestored,
  nextBuilding,
  restoredCount,
  restoreNextBuilding,
  totalStarsEarned,
} from './core/islands';
import { MASTERY_GOALS, hasMasteryMedal, recordMasteryResult, type MasteryMedalId } from './core/mastery';
import {
  getIsland,
  getLevel,
  ISLANDS,
  islandLabel,
  islandEndLevel,
  islandOfLevel,
  islandStartLevel,
  LEVELS,
  LEVELS_PER_ISLAND,
  levelIslandLabel,
  levelsOfIsland,
  progressIslandId,
  validateLevel,
} from './core/levels';
import {
  clearedCellsFromResult,
  createReflectionState,
  enterReflection,
  leaveReflection,
  lightReflectionRunes,
  litRuneCount,
  pathLitCount,
  reflectionBoardFor,
  reflectionReady,
  tickReflectionMove,
  type ReflectionLayer,
  type ReflectionState,
} from './core/reflection';
import {
  ABILITY_DEFS,
  RESONANCE_MAX,
  abilitiesUnlockedAt,
  abilityById,
  energyAfter,
  energyForResult,
  type AbilityDef,
  type AbilityId,
} from './core/resonance';
import { createRng, createRngFromState, hashSeed, type Rng } from './core/rng';
import { movesWord, normalizeResume, resumeSummaryLabel, type ResumeSnapshot } from './core/resume';
import { addTimeTrialBonus, timeBonusForMove, tickTimeTrial, type TimeTrialState } from './core/timeTrial';
import { advanceCloudRoute, createRouteState, type RouteState } from './core/cloudRoutes';
import { advanceResearch, createResearchState, researchComplete, type ResearchState } from './core/research';
import { buildRulePages, type RulePage } from './core/rulesBook';
import {
  SPARK_SKINS,
  SPARK_STAGES,
  addSparkXp,
  isSkinUnlocked,
  movesWithSparkBonus,
  sparkCoinBonusPct,
  sparkFreeStarter,
  sparkHintDelay,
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
import { firstUnseenScene, markSceneSeen, type StorySceneDef } from './core/story';
import {
  canAct,
  createSessionState,
  enterCascade,
  enterMove,
  finishSession,
  isBusy,
  isFinished,
  isPaused,
  pauseSession,
  resumeSession,
  settleAction,
  startAim,
  stopAim,
  type SessionState,
} from './core/sessionState';
import { BoardView } from './render/boardView';
import { storyArtMarkup } from './render/storyArt';
import {
  defaultSave,
  downloadSaveFile,
  importSaveText,
  loadBackup,
  loadSave,
  mergeClaimedOnImport,
  persistSave,
  saveBackup,
  type SaveData,
} from './save/db';
import { abilityIcon } from './ui/abilityIcons';
import { gameIcon, iconForEmoji, leagueIcon } from './ui/gameIcons';
import { isOfflineReady, registerOfflineWorker } from './pwa/offline';
import { DEFAULT_KEEPER, KEEPERS, keeperById, keeperReaction, unlockedKeepersFor } from './core/keepers';
import { ISLAND_EPISODES, bossForEpisode, journalIslandState } from './core/worldJournal';
import { ARSENAL_ENTRIES } from './core/arsenal';
import { eventsForIsland, ISLAND_EVENTS } from './core/livingIslands';
import { keeperStoriesFor, keeperTrustLevel } from './core/keeperStories';
import { consequenceForBoss, taskForIsland } from './core/journalCodex';

import { TOKEN_PALETTE, tokenImage } from './render/textures';
import { residentPortraitSvg } from './render/residentPortrait';
import { islandBuildingsSvg } from './render/islandBuildings';
import island02Background from './assets/island/island02-azure-thresholds.jpg';
import island2MobileBackground from './assets/island/island2-mobile-background.webp';
import island2StoryPanorama from './assets/island/island2-story-panorama.webp';
import island12MobileBackground from './assets/island/island12-mobile-background.webp';
import island12StoryPanorama from './assets/island/island12-story-panorama.webp';
import island17Background from './assets/island/island17-cloud-labyrinths.jpg';
import island18Background from './assets/island/island18-drifting-bridges.jpg';
import island19Background from './assets/island/island19-wind-nests.jpg';
import island20Background from './assets/island/island20-depth-veins.jpg';
import island21Background from './assets/island/island21-crystal-mines.jpg';
import island22Background from './assets/island/island22-ether-abyss.jpg';
import island02Waterwheel from './assets/island/buildings/island02-waterwheel-restored.webp';
import island03SunTerrace from './assets/island/buildings/island03-sun-terrace-restored.webp';
import island04MoonObservatory from './assets/island/buildings/island04-moon-observatory-restored.webp';
import island05AmethystSpire from './assets/island/buildings/island05-amethyst-spire-restored.webp';
import island06WindTree from './assets/island/buildings/island06-wind-tree-restored.webp';
import island07StarSmelter from './assets/island/buildings/island07-star-smelter-restored.webp';
import island08MirrorHall from './assets/island/buildings/island08-mirror-hall-restored.webp';
import island09StarGate from './assets/island/buildings/island09-star-gate-restored.webp';
import island10EtherEye from './assets/island/buildings/island10-ether-eye-restored.webp';
import island11ReflectedLightLighthouse from './assets/island/buildings/island11-reflected-light-lighthouse-restored.webp';
import island12DawnConduit from './assets/island/buildings/island12-dawn-conduit-restored.webp';
import island12RouteTower from './assets/island/buildings/island12-route-tower-restored.webp';
import island12LightPrism from './assets/island/buildings/island12-light-prism-restored.webp';
import island12FlowKnot from './assets/island/buildings/island12-flow-knot-restored.webp';
import island12RouteObservatory from './assets/island/buildings/island12-route-observatory-restored.webp';
import island12SequentialLightBeacon from './assets/island/buildings/island12-sequential-light-beacon-restored.webp';
import island12DawnConduitRuined from './assets/island/buildings/island12-dawn-conduit-ruined.webp';
import island12RouteTowerRuined from './assets/island/buildings/island12-route-tower-ruined.webp';
import island12LightPrismRuined from './assets/island/buildings/island12-light-prism-ruined.webp';
import island12FlowKnotRuined from './assets/island/buildings/island12-flow-knot-ruined.webp';
import island12RouteObservatoryRuined from './assets/island/buildings/island12-route-observatory-ruined.webp';
import island12SequentialLightBeaconRuined from './assets/island/buildings/island12-sequential-light-beacon-ruined.webp';
import island12Luma from './assets/characters/island12-luma.webp';
import bossLumisPortrait from './assets/bosses/boss-lumis-12.webp';
import bossLumisAvatar from './assets/bosses/boss-lumis-12-avatar.webp';
import island2Nero from './assets/characters/island2-nero.webp';
import ilaraPortrait from './assets/characters/ilara.jpg';
import taroPortrait from './assets/characters/taro.jpg';
import sevraPortrait from './assets/characters/sevra.jpg';

const VERSION = '0.19.3';
const $ = <T extends HTMLElement>(id: string): T => {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Элемент #${id} не найден`);
  return el as T;
};
const delay = (ms: number): Promise<void> => new Promise((resolve) => window.setTimeout(resolve, ms));

type Screen = 'menu' | 'map' | 'game' | 'roadmap' | 'rewards' | 'spark' | 'duel' | 'achievements' | 'album' | 'journal' | 'hall';

interface DuelRuntime {
  opponent: DuelistDef;
  matchIndex: number;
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
  phase: number;
}

interface Session {
  levelId: number;
  level: LevelDef;
  /** Активное поле: обычный слой или слой Отражения. */
  board: Board;
  realBoard: Board;
  reflectionBoard: Board | null;
  reflection: ReflectionState | null;
  layer: ReflectionLayer;
  movesLeft: number;
  movesUsed: number;
  /** Число расходуемых бустеров, реально применённых в этой партии. */
  boostersUsed: number;
  score: number;
  progress: GoalProgress;
  /** Фаза партии: ход, каскад, прицеливание, пауза или результат. */
  state: SessionState;
  starterUsed: boolean;
  pendingStarters: { pos: Pos; special: Special }[];
  lastActionAt: number;
  /** Энергия Резонанса Эфира (0..RESONANCE_MAX). */
  energy: number;
  /** Выбранная активная способность; null, пока резонанс ещё не открыт. */
  ability: AbilityId | null;
  /** Открыты ли слияния стихий на этом уровне (с пятого уровня). */
  fusionOn: boolean;
  /** Заряды слияний стихий: два цвета-стихии на каждое слияние. */
  fusion: FusionCharges;
  duel?: DuelRuntime;
  boss?: BossRuntime;
  timeTrial?: TimeTrialState;
  route?: RouteState;
  research?: ResearchState;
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
let lastMastery: MasteryMedalId[] = [];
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
let mapViewMode: 'path' | 'grid' = 'path';
let restoreIsland = 1;
let restoreSelection = 0;
let sparkTimer: number | null = null;
let pendingLevel: { kind: 'level'; id: number } | { kind: 'boss'; id: string } | null = null;
let bufferedMove: { a: Pos; b: Pos; session: Session } | null = null;
let bonusHintShown = false;
let lastMenuRestored = -1;
let fusionSelected: FusionId | null = null;
let sessionTipText = '';
const fusionChips = new Map<FusionId, { chip: HTMLButtonElement; fills: HTMLElement[]; flasks: HTMLElement[] }>();
let fusionCastBtn: HTMLButtonElement | null = null;
let storyTimer: number | null = null;
let storyRun: { scene: StorySceneDef; slide: number; onDone: () => void; auto: boolean } | null = null;
let albumFilter: MemoryFilter = 'all';
type JournalTab = 'new' | 'islands' | 'artifacts' | 'keepers' | 'arsenal' | 'bestiary';
let journalTab: JournalTab = 'new';
let albumPetIndex = 0;
let albumPetTimer: number | null = null;
let pendingImport: SaveData | null = null;

/** Дата из ключа копии YYYY-MM-DD в читаемый вид ДД.ММ.ГГГГ. */
function formatBackupDate(dateKey: string): string {
  const parts = dateKey.split('-');
  return parts.length === 3 ? `${parts[2]}.${parts[1]}.${parts[0]}` : dateKey;
}

/** Подпись о резервной копии в настройках и доступность кнопки восстановления. */
async function refreshBackupInfo(): Promise<void> {
  const info = document.getElementById('backup-info');
  const restoreBtn = document.getElementById('btn-backup-restore') as HTMLButtonElement | null;
  if (!info || !restoreBtn) return;
  const backup = await loadBackup();
  if (backup) {
    info.textContent =
      `Резервная копия от ${formatBackupDate(backup.dateKey)} (профиль уровня ${backup.data.progress.unlocked}). ` +
      'Перед импортом текущий профиль автоматически сохраняется в копию.';
    restoreBtn.disabled = false;
  } else {
    info.textContent =
      'Резервной копии пока нет. Она создаётся кнопкой выше и автоматически перед импортом сохранения.';
    restoreBtn.disabled = true;
  }
}
let saveRetryResolve: (() => void) | null = null;
let rulesPages: RulePage[] = [];
let rulesIndex = 0;
let timeTrialTimer: number | null = null;
let lastTimeTrialTick = 0;

// ------------------------------------------------------------------ screens

const SCREENS: Screen[] = ['menu', 'map', 'game', 'roadmap', 'rewards', 'spark', 'duel', 'achievements', 'album', 'journal', 'hall'];

function showScreen(name: Screen): void {
  hideToast();
  for (const s of SCREENS) {
    const el = $(`screen-${s}`);
    el.classList.toggle('active', s === name);
  }
  if (name === 'game') $('resonance-bar').prepend($('spark'));
  if (name === 'map') {
    mapIsland = null;
    renderMap();
  }
  if (name === 'menu') renderMenu();
  if (name === 'roadmap') renderRoadmap();
  if (name === 'rewards') renderRewards();
  if (name === 'spark') renderSparkScreen();
  if (name === 'duel') renderDuelScreen();
  if (name === 'achievements') renderAchievements();
  if (name === 'album') renderAlbum();
  if (name === 'journal') renderWorldJournal();
  if (name === 'hall') renderHall();
  // Обновление PWA — только между партиями, не поверх активной игры.
  if (name !== 'game') showPendingUpdateBanner();
}

function applySettings(): void {
  audio.setSound(save.settings.sound);
  audio.setMusic(save.settings.music);
  document.documentElement.dataset.reduceMotion = save.settings.reduceMotion ? '1' : '0';
  document.documentElement.dataset.fastAnimations = save.settings.fastAnimations ? '1' : '0';
  document.documentElement.dataset.shake = save.settings.shake ? '1' : '0';
  $<HTMLInputElement>('opt-sound').checked = save.settings.sound;
  $<HTMLInputElement>('opt-music').checked = save.settings.music;
  $<HTMLInputElement>('opt-motion').checked = save.settings.reduceMotion;
  $<HTMLInputElement>('opt-fast').checked = save.settings.fastAnimations;
  $<HTMLInputElement>('opt-shake').checked = save.settings.shake;
  $<HTMLInputElement>('opt-colorblind').checked = save.settings.colorblind;
  const versionEl = document.getElementById('settings-version');
  if (versionEl) versionEl.textContent = `v${VERSION}`;
  applySparkCosmetics();
  updateFusionGems();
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
  renderCompanion(stage, skin);
}

function renderCompanion(stage: number, skin: string): void {
  const pet = $('spark');
  const bar = $('resonance-bar');
  if (!pet.classList.contains('live-pet')) {
    bar.prepend(pet);
    pet.className = 'live-pet';
    pet.removeAttribute('aria-hidden');
    pet.setAttribute('role', 'button');
    pet.tabIndex = 0;
    const style = document.createElement('style');
    style.textContent = `
      .live-pet{width:clamp(42px,13vw,56px);height:44px;flex:none;touch-action:none;cursor:pointer;position:relative}
      .pet-portrait .live-pet{width:128px;height:128px}
      .live-pet svg{display:block;width:100%;height:100%;overflow:visible}
      .live-pet g{transform-box:fill-box;transform-origin:center}
      .live-pet .body{animation:petBreath 3s ease-in-out infinite;transform-origin:center bottom}
      .live-pet .wing{animation:petWing 2.4s ease-in-out infinite alternate}
      .live-pet .eyes{animation:petBlink 4.6s infinite}
      .live-pet .pupil{transform:translate(var(--px,0px),var(--py,0px));transition:transform .16s}
      .live-pet :is(.lids,.heart,.brows,.stars){display:none}
      .live-pet:is(.sleep,.stroke,.react-win,.react-cheer) .eyes{display:none}
      .live-pet:is(.sleep,.stroke,.react-win,.react-cheer) .lids{display:block}
      .live-pet.sleep .head{transform:translateY(7px) rotate(9deg)}
      .live-pet.sleep .wing{animation:none}
      .live-pet.stroke .heart,.live-pet.last:not(.stroke,.sleep,.react-win) .brows,.live-pet:is(.react-cheer,.react-win) .stars,.ready .live-pet .stars{display:block}
      .ready .live-pet svg{filter:drop-shadow(0 0 4px #ffda65)}
      .live-pet.stroke .body{animation:petHappyBounce .72s ease-out}
      .live-pet.stroke .head{animation:petHappyNuzzle .62s ease-in-out 2}
      .live-pet.stroke .wing{animation:petHappyWing .22s ease-in-out alternate 5}
      .live-pet.stroke .heart{transform-box:fill-box;transform-origin:center;animation:petHeartFloat 1s ease-out both}
      .live-pet.react-cheer .body{animation:petJump .45s}
      .live-pet.react-win .body{animation:petJump .55s 2}
      .live-pet.last .head{animation:petWorry 1.4s infinite}
      .live-pet.react-win .head{animation:none}
      @keyframes petBreath{50%{transform:scale(1.025,.95)}}
      @keyframes petBlink{0%,94%,100%{transform:scaleY(1)}97%{transform:scaleY(.06)}}
      @keyframes petWing{to{transform:rotate(12deg)}}
      @keyframes petJump{45%{transform:translateY(-8px) rotate(-9deg)}}
      @keyframes petWorry{50%{transform:rotate(-6deg)}}
      @keyframes petHappyBounce{0%,100%{transform:translateY(0) scale(1)}35%{transform:translateY(-5px) scale(1.03,.97)}65%{transform:translateY(-2px) scale(.99,1.02)}}
      @keyframes petHappyNuzzle{0%,100%{transform:rotate(0)}35%{transform:translateY(-2px) rotate(-7deg)}70%{transform:rotate(5deg)}}
      @keyframes petHappyWing{to{transform:rotate(18deg) scaleY(.86)}}
      @keyframes petHeartFloat{0%{opacity:0;transform:translateY(4px) scale(.55)}22%{opacity:1}100%{opacity:0;transform:translateY(-13px) scale(1.12)}}
      [data-reduce-motion="1"] .live-pet g,[data-reduce-motion="1"] .live-pet .heart{animation:none!important;transition:none!important}
      [data-reduce-motion="1"] .live-pet .pupil{transform:none}
      @media(prefers-reduced-motion:reduce){.live-pet g,.live-pet .heart{animation:none!important;transition:none!important}.live-pet .pupil{transform:none}}
      @media(max-width:375px){#resonance-bar{gap:4px;padding-inline:4px}#resonance-icon{display:none}}
    `;
    document.head.append(style);
    let idle = 0, affection = 0;
    const wake = () => {
      pet.classList.remove('sleep');
      clearTimeout(idle);
      idle = window.setTimeout(() => pet.classList.add('sleep'), 18000);
    };
    const stroke = () => {
      wake();
      pet.classList.add('stroke');
      clearTimeout(affection);
      affection = window.setTimeout(() => pet.classList.remove('stroke'), 1100);
    };
    pet.onclick = stroke;
    pet.onpointermove = e => { if (e.buttons) stroke(); };
    pet.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); stroke(); } };
    const look = (e: PointerEvent) => {
      if (!pet.offsetWidth) return;
      wake();
      const rect = $('board').getBoundingClientRect();
      const axis = (n: number) => `${Math.max(-3, Math.min(3, 7 * (n - .5)))}px`;
      pet.style.setProperty('--px', axis((e.clientX - rect.left) / rect.width));
      pet.style.setProperty('--py', axis((e.clientY - rect.top) / rect.height));
    };
    document.addEventListener('pointerdown', look, true);
    document.addEventListener('pointermove', look, true);
    const moves = document.querySelector('.moves-num');
    if (moves) new MutationObserver(() => {
      pet.classList.toggle('last', moves.textContent === '1');
      wake();
    }).observe(moves, { childList:true, characterData:true, subtree:true });
    wake();
  }
  pet.setAttribute('aria-label', `Погладить Искру, стадия ${stage}`);
  if (pet.dataset.look === `${stage}:${skin}`) return;
  pet.dataset.look = `${stage}:${skin}`;
  const tint = sparkTintForSkin(skin);
  pet.innerHTML = sparkSvg(stage, tint);
  const resultSpark = document.getElementById('result-spark');
  if (resultSpark) resultSpark.innerHTML = sparkSvg(stage, tint);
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
function clearScheduledSave(): void {
  if (saveTimer !== null) {
    clearTimeout(saveTimer);
    saveTimer = null;
  }
}
function scheduleSave(): void {
  clearScheduledSave();
  saveTimer = window.setTimeout(() => {
    saveTimer = null;
    void persistSave(save);
  }, 250);
}

// ------------------------------------------------------------------ menu

function nextUnfinishedLevel() {
  const visibleMax = Math.min(Math.max(1, save.progress.unlocked), LEVELS.length);
  return LEVELS.find((level) => level.id <= visibleMax && (save.progress.stars[String(level.id)] ?? 0) === 0) ?? null;
}

function renderMenu(): void {
  const totalStars = Object.values(save.progress.stars).reduce((a, b) => a + b, 0);
  // В панели ресурсов — только свободные звёзды: потраченные на восстановление не должны показываться как доступные.
  $('menu-stars').innerHTML = `${gameIcon('star', 16)} ${availableStars(save)}`;
  $('menu-coins').innerHTML = `${gameIcon('coin', 16)} ${save.wallet.coins}`;
  const today = localDayKey();
  ensureSeason(save, today);
  $('menu-rewards-badge').hidden = claimableCount(save, today, save.progress.unlocked) + eventClaimableCount(save, today) === 0;
  $('menu-ach-badge').hidden = claimableAchievements(save) === 0;

  const restored = restoredCount(save, 1);
  const buildings = buildingsOf(1);
  const fresh = lastMenuRestored >= 0 && restored > lastMenuRestored ? restored - 1 : -1;
  paintCape(restored, fresh, foxRescued(save), guardianFreed(save), currentSparkStage());
  lastMenuRestored = restored;
  const islandArt = document.querySelector<SVGElement>('.menu-art');
  if (islandArt) {
    islandArt.classList.remove('restored-glow');
    if (fresh >= 0) {
      void islandArt.getBoundingClientRect();
      islandArt.classList.add('restored-glow');
      islandArt.classList.add('heroes-celebrate');
      window.setTimeout(() => islandArt.classList.remove('heroes-celebrate'), 2400);
    }
  }
  const resume = save.resume;
  const next = nextUnfinishedLevel();
  const fallbackIsland = next ? islandOfLevel(next.id) : getIsland(progressIslandId(save.progress.unlocked));
  let focusIsland = fallbackIsland;
  // Подпись показывает остров текущей партии: уровень, бой с боссом или арену дуэли.
  if (resume?.mode === 'level' && resume.levelId > 0) {
    focusIsland = islandOfLevel(resume.levelId);
  } else if (resume?.mode === 'boss' && resume.boss) {
    focusIsland = getIsland(bossById(resume.boss.bossId)?.island ?? 1);
  } else if (resume?.mode === 'duel' && resume.duel) {
    const opponent = DUELISTS.find((d) => d.id === resume.duel!.opponentId);
    if (opponent) focusIsland = getIsland(duelLevel(opponent, resume.duel.matchIndex).island);
  }
  // Сцена меню — домашний Изумрудный мыс; подпись показывает остров текущей партии.
  const atHomeCape = focusIsland.id === 1;
  $('menu-island-num').textContent = islandLabel(focusIsland.id);
  const restoreBtn = $<HTMLButtonElement>('btn-menu-restore');
  const complete = restored >= buildings.length;
  $('menu-restore-label').textContent = complete
    ? atHomeCape
      ? 'Остров восстановлен'
      : 'Домашний мыс восстановлен'
    : `${atHomeCape ? 'Остров' : 'Домашний мыс'} · ${restored}/${buildings.length}`;
  $('menu-restore-stars').innerHTML = complete ? gameIcon('spark', 18) : `${gameIcon('star', 16)} ${availableStars(save)}`;
  restoreBtn.classList.toggle('complete', complete);
  restoreBtn.setAttribute('aria-label', complete ? 'Изумрудный мыс восстановлен' : `Восстановить Изумрудный мыс: ${restored} из ${buildings.length}`);

  const continueBtn = $<HTMLButtonElement>('btn-continue');
  const continueSub = $('menu-continue-sub');
  continueBtn.hidden = !resume;
  if (resume) {
    const label = resumeSummaryLabel(resume);
    continueSub.textContent = label;
    continueBtn.setAttribute('aria-label', `Продолжить игру: ${label}`);
  }
  const playBtn = $<HTMLButtonElement>('btn-play');
  playBtn.classList.toggle('quick', !!resume);
  const sub = $('menu-next-sub');
  if (next) {
    sub.textContent = resume ? `Быстрый старт · Уровень ${next.id} · ${next.name}` : `Уровень ${next.id} · ${next.name}`;
    playBtn.setAttribute('aria-label', `Играть: уровень ${next.id}, ${next.name}`);
  } else {
    sub.textContent = 'Уровни пройдены · открыть карту';
    playBtn.setAttribute('aria-label', 'Все уровни пройдены: открыть карту');
  }
  const menuScreen = $('screen-menu');
  const firstRun = save.stats.wins === 0 && save.stats.losses === 0 && totalStars === 0 && restored === 0 && !resume;
  menuScreen.classList.toggle('first-run', firstRun);
}

/** Коротко подсвечивает героя острова при нажатии. */
const heroPulseTimers = new WeakMap<Element, number>();
function pulseHero(el: Element, cls: string, ms: number): void {
  const previous = heroPulseTimers.get(el);
  if (previous !== undefined) window.clearTimeout(previous);
  el.classList.remove(cls);
  void el.getBoundingClientRect();
  el.classList.add(cls);
  const timer = window.setTimeout(() => {
    el.classList.remove(cls);
    heroPulseTimers.delete(el);
  }, ms);
  heroPulseTimers.set(el, timer);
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

const ISLAND_BACKGROUND_ASSETS: Record<number, string> = {
  2: island2MobileBackground,
  12: island12MobileBackground,
  17: island17Background,
  18: island18Background,
  19: island19Background,
  20: island20Background,
  21: island21Background,
  22: island22Background,
};

const RESIDENT_PORTRAIT_ASSETS: Record<number, string> = {
  2: island2Nero,
  12: island12Luma,
  20: ilaraPortrait,
  21: taroPortrait,
  22: sevraPortrait,
};

/** Портреты боссов; если портрета нет, интерфейс показывает прежний значок. */
const BOSS_PORTRAIT_ASSETS: Record<string, string> = {
  'boss-lumis-12': bossLumisPortrait,
};

/** Квадратные кропы для мелких аватаров: лицо остаётся читаемым при 20–44 px. */
const BOSS_AVATAR_ASSETS: Record<string, string> = {
  'boss-lumis-12': bossLumisAvatar,
};

/** Портрет босса для карточки, боя и бестиария; значок остаётся запасным вариантом. */
function bossEmblemMarkup(
  boss: BossDef,
  className: string,
  iconSize: number,
  variant: 'portrait' | 'avatar' = 'portrait',
): string {
  const portrait = variant === 'avatar'
    ? BOSS_AVATAR_ASSETS[boss.id] ?? BOSS_PORTRAIT_ASSETS[boss.id]
    : BOSS_PORTRAIT_ASSETS[boss.id];
  return portrait
    ? `<img class="${className}" src="${portrait}" alt="" loading="lazy" decoding="async">`
    : iconForEmoji(boss.icon, iconSize);
}

const ISLAND_BUILDING_ASSETS: Record<string, string> = {
  'island2-building2': island02Waterwheel,
  'island3-building5': island03SunTerrace,
  'island4-building5': island04MoonObservatory,
  'island5-building1': island05AmethystSpire,
  'island6-building5': island06WindTree,
  'island7-building3': island07StarSmelter,
  'island8-building2': island08MirrorHall,
  'island9-building5': island09StarGate,
  'island10-building5': island10EtherEye,
  'island11-building6': island11ReflectedLightLighthouse,
  'island12-building1': island12DawnConduit,
  'island12-building2': island12RouteTower,
  'island12-building3': island12LightPrism,
  'island12-building4': island12FlowKnot,
  'island12-building5': island12RouteObservatory,
  'island12-building6': island12SequentialLightBeacon,
  'island12-building1-ruined': island12DawnConduitRuined,
  'island12-building2-ruined': island12RouteTowerRuined,
  'island12-building3-ruined': island12LightPrismRuined,
  'island12-building4-ruined': island12FlowKnotRuined,
  'island12-building5-ruined': island12RouteObservatoryRuined,
  'island12-building6-ruined': island12SequentialLightBeaconRuined,
};

function islandHasLevels(islandId: number): boolean {
  return levelsOfIsland(islandId).length > 0;
}

function islandUnlocked(islandId: number): boolean {
  return save.progress.unlocked >= islandStartLevel(islandId);
}

function renderMap(): void {
  $('map-stars').textContent = `★ ${availableStars(save)}`;
  const mapBody = document.querySelector<HTMLElement>('.map-body');
  if (mapBody) mapBody.scrollTop = 0;
  const progressIsland = progressIslandId(save.progress.unlocked);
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
  $('screen-map').style.background = ISLAND_BACKGROUND_ASSETS[island.id]
    ? `linear-gradient(180deg, ${island.accent}55, rgba(7, 5, 23, .94)), url("${ISLAND_BACKGROUND_ASSETS[island.id]}") center / cover fixed`
    : `radial-gradient(120% 70% at 50% 0%, ${island.accent}2e 0%, transparent 55%), linear-gradient(170deg, ${island.bg[0]} 0%, ${island.bg[1]} 60%, #070517 100%)`;
  const islandEl = $('map-island');
  const islandBackground = ISLAND_BACKGROUND_ASSETS[island.id];
  islandEl.style.background = islandBackground
    ? `linear-gradient(180deg, ${island.accent}22, rgba(6, 5, 20, .78)), url("${islandBackground}") center / cover`
    : `radial-gradient(circle at 30% 20%, ${island.accent}66, transparent 60%), linear-gradient(160deg, ${island.bg[0]}, ${island.bg[1]})`;
  $('map-island-caption').textContent = complete
    ? `${island.name} · остров восстановлен!`
    : `${island.name} · построек ${restored} из ${buildings.length}`;
  const restoreBtn = $<HTMLButtonElement>('btn-restore');
  restoreBtn.disabled = complete || buildings.length === 0;
  restoreBtn.textContent = complete ? 'Всё восстановлено' : 'Восстановить';
  // 17.3: постройки можно выбрать прямо на сцене острова — круглые метки
  // поверх фона открывают восстановление сразу на нужной постройке.
  const markers = $('map-buildings');
  markers.innerHTML = '';
  buildings.forEach((building, index) => {
    const done = index < restored;
    const isNext = index === restored;
    const marker = document.createElement('button');
    marker.type = 'button';
    marker.className = `map-building-marker${done ? ' done' : isNext ? ' next' : ' locked'}`;
    marker.innerHTML = done ? gameIcon('check', 18) : iconForEmoji(building.icon, 20);
    marker.setAttribute(
      'aria-label',
      done
        ? `${building.name}: восстановлено`
        : isNext
          ? `${building.name}: можно восстановить за ${building.cost} звёзд`
          : `${building.name}: откроется после предыдущих построек`,
    );
    marker.addEventListener('click', () => {
      audio.unlock();
      audio.playUi();
      openRestore(islandId, index);
    });
    markers.appendChild(marker);
  });
  $('map-hint').textContent =
    islandLevels.length > 0
      ? `${island.campaign.problem} Механика острова: ${island.campaign.mechanic.name} — ${island.campaign.mechanic.description} Звёзды трать на восстановление построек.`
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

  // 17.6: дорожка-путешествие по уровням острова — извилистый маршрут,
  // Искра на текущем уровне, туман на закрытых; сетка остаётся быстрым видом.
  const syncMapViewToggle = (): void => {
    const pathBtn = document.getElementById('map-view-path') as HTMLButtonElement | null;
    const gridBtn = document.getElementById('map-view-grid') as HTMLButtonElement | null;
    pathBtn?.classList.toggle('active', mapViewMode === 'path');
    gridBtn?.classList.toggle('active', mapViewMode === 'grid');
    pathBtn?.setAttribute('aria-pressed', String(mapViewMode === 'path'));
    gridBtn?.setAttribute('aria-pressed', String(mapViewMode === 'grid'));
  };
  syncMapViewToggle();
  const journey = $('level-journey');
  const grid = $('level-grid');
  journey.hidden = mapViewMode !== 'path';
  grid.hidden = mapViewMode !== 'grid';
  journey.innerHTML = '';
  grid.innerHTML = '';
  const levelButton = (level: (typeof islandLevels)[number], journeyMode: boolean): HTMLButtonElement => {
    const unlocked = level.id <= save.progress.unlocked;
    const stars = save.progress.stars[String(level.id)] ?? 0;
    const isCurrent = level.id === save.progress.unlocked;
    const btn = document.createElement('button');
    btn.className =
      `level-btn${journeyMode ? ' journey-node' : ''}${unlocked ? '' : ' locked'}${isCurrent ? ' current' : ''}` +
      (unlocked && stars === 3 ? ' perfect' : '');
    btn.disabled = !unlocked;
    btn.dataset.level = String(level.id);
    btn.innerHTML = unlocked
      ? `<span class="level-num">${level.id}</span><span class="level-stars">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</span><span class="level-tag">${level.goals.length > 1 ? 'цель ×' + level.goals.length : 'цель'}</span>`
      : `<span class="level-lock" aria-hidden="true">${gameIcon('lock', 20)}</span>`;
    btn.setAttribute(
      'aria-label',
      unlocked
        ? `Уровень ${level.id}: ${level.name}${isCurrent ? ', текущий уровень' : ''}`
        : `Уровень ${level.id} закрыт туманом`,
    );
    btn.addEventListener('click', () => {
      audio.unlock();
      audio.playUi();
      requestLevelStart(level.id);
    });
    return btn;
  };
  if (mapViewMode === 'grid') {
    for (const level of islandLevels) grid.appendChild(levelButton(level, false));
  } else {
    const chapterSize = 10;
    const chapters: (typeof islandLevels)[number][][] = [];
    for (let i = 0; i < islandLevels.length; i += chapterSize) {
      chapters.push(islandLevels.slice(i, i + chapterSize));
    }
    chapters.forEach((chapter, chapterIndex) => {
      const label = document.createElement('p');
      label.className = 'journey-chapter-label';
      const first = chapter[0];
      const last = chapter[chapter.length - 1];
      const chapterDone = chapter.every((l) => l.id < save.progress.unlocked);
      label.textContent =
        `Глава ${chapterIndex + 1} · уровни ${first.id}–${last.id}` + (chapterDone ? ' · пройдена' : '');
      journey.appendChild(label);
      const lane = document.createElement('div');
      lane.className = 'journey-lane';
      const points: { x: number; y: number }[] = [];
      chapter.forEach((level, i) => {
        const slot = document.createElement('div');
        slot.className = 'journey-slot';
        const isCurrent = level.id === save.progress.unlocked;
        const node = levelButton(level, true);
        if (isCurrent) {
          const spark = document.createElement('span');
          spark.className = 'journey-spark';
          spark.setAttribute('aria-hidden', 'true');
          spark.innerHTML = gameIcon('spark', 26);
          node.appendChild(spark);
        }
        slot.appendChild(node);
        lane.appendChild(slot);
        points.push({ x: 12 + i * 9.6, y: i % 2 === 0 ? 58 : 30 });
      });
      if (points.length > 1) {
        const svgNs = 'http://www.w3.org/2000/svg';
        const svg = document.createElementNS(svgNs, 'svg');
        svg.setAttribute('class', 'journey-path-svg');
        svg.setAttribute('viewBox', '0 0 100 88');
        svg.setAttribute('preserveAspectRatio', 'none');
        svg.setAttribute('aria-hidden', 'true');
        const path = document.createElementNS(svgNs, 'path');
        path.setAttribute('d', points.map((pt, i) => `${i === 0 ? 'M' : 'L'}${pt.x} ${pt.y}`).join(' '));
        path.setAttribute('class', 'journey-path-line');
        svg.appendChild(path);
        lane.appendChild(svg);
      }
      journey.appendChild(lane);
    });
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
  $('map-boss-icon').innerHTML = bossEmblemMarkup(boss, 'map-boss-portrait', 34, 'avatar');
  $('map-boss-name').textContent = `${boss.name} · ${boss.title}`;
  $('map-boss-desc').textContent = !unlocked
    ? `Победи уровень ${islandEndLevel(boss.island)} — и босс острова выйдет на бой.`
    : defeated
      ? boss.id === ROOT_GUARDIAN_BOSS_ID
        ? 'Корнестраж освобождён и снова охраняет мыс. Можно сразиться снова.'
        : 'Босс побеждён! Можно сразиться снова.'
      : `Босс острова · Награда: ${rewardText(boss.reward)}`;
  const btn = $<HTMLButtonElement>('map-boss-btn');
  btn.disabled = !unlocked;
  btn.innerHTML = !unlocked ? `${gameIcon('lock', 15)} Закрыто` : defeated ? 'Ещё раз' : 'Сразиться';
  btn.onclick = () => {
    audio.unlock();
    audio.playUi();
    openAbilityPick({ kind: 'boss', id: boss.id });
  };
}

// ------------------------------------------------------------------ island restoration

function openRestore(islandId: number, selectedIndex = restoredCount(save, islandId)): void {
  restoreIsland = islandId;
  restoreSelection = Math.max(0, selectedIndex);
  renderRestoreModal();
  openOverlay('modal-restore');
  const sheet = $('modal-restore').querySelector<HTMLElement>('.sheet');
  if (sheet) sheet.scrollTop = 0;
}

function renderRestoreModal(fresh = -1): void {
  const island = getIsland(restoreIsland);
  const buildings = buildingsOf(restoreIsland);
  const restored = restoredCount(save, restoreIsland);
  const available = availableStars(save);
  const total = totalStarsEarned(save);
  $('restore-title').textContent = island.name;
  $('restore-sub').innerHTML =
    `<span class="restore-free">Свободных звёзд: <b>⭐ ${available}</b></span>` +
    `<span class="restore-count">Восстановлено ${restored} из ${buildings.length}</span>` +
    `<span class="restore-total">Заработано звёзд: ${total} · потрачено: ${total - available}</span>`;
  const previewWrap = $('restore-preview-wrap');
  const preview = $<HTMLElement>('restore-preview');
  const selected = Math.min(Math.max(restoreSelection, 0), Math.max(0, buildings.length - 1));
  restoreSelection = selected;
  const selectedBuilding = buildings[selected];
  $('restore-preview-caption').textContent = selectedBuilding
    ? `${selectedBuilding.name} · ${selected < restored ? 'после восстановления' : selected === restored ? 'до восстановления' : 'откроется позже'}`
    : '';
  if (restoreIsland === 1) {
    previewWrap.hidden = false;
    previewWrap.classList.toggle('fresh', fresh >= 0);
    previewWrap.classList.toggle('focused', selected === restored || selected < restored);
    previewWrap.dataset.building = String(selected);
    previewWrap.querySelector('.restore-before')?.remove();
    paintIslandPreview(preview, restored, fresh);
    preview.setAttribute('aria-label', `Изумрудный мыс: восстановлено ${restored} из ${buildings.length}`);
  } else {
    previewWrap.hidden = false;
    previewWrap.querySelector('.restore-before')?.remove();
    previewWrap.classList.toggle('fresh', fresh >= 0);
    previewWrap.classList.toggle('focused', selected === restored || selected < restored);
    previewWrap.dataset.building = String(selected);
    preview.innerHTML = islandBuildingsSvg(restoreIsland, buildings, restored, fresh, ISLAND_BUILDING_ASSETS);
    preview.setAttribute('aria-label', `${island.name}: уникальные здания, восстановлено ${restored} из ${buildings.length}`);
  }
  // 17.3: крупный предпросмотр выбранной постройки поверх сцены острова.
  // Для островов с растровыми ассетами показываем саму постройку крупно
  // (восстановленную или разрушенную — по состоянию), для остальных —
  // сцену целиком уже подсвечивает выбранную постройку (класс focused).
  const large = $('restore-large');
  const assetKey = selectedBuilding ? selectedBuilding.id : '';
  const restoredAsset = ISLAND_BUILDING_ASSETS[assetKey];
  const ruinedAsset = ISLAND_BUILDING_ASSETS[`${assetKey}-ruined`];
  const largeSrc = selectedBuilding && selected < restored ? restoredAsset : ruinedAsset ?? restoredAsset;
  if (largeSrc && selectedBuilding) {
    large.hidden = false;
    large.innerHTML = `<img src="${largeSrc}" alt="${escapeHtml(selectedBuilding.name)}">`;
    large.dataset.state = selected < restored ? 'restored' : 'ruined';
  } else {
    large.hidden = true;
    large.innerHTML = '';
  }
  const list = $('restore-list');
  list.innerHTML = '';
  buildings.forEach((building, index) => {
    const isDone = index < restored;
    const isNext = index === restored;
    const row = document.createElement('div');
    row.className = `restore-item${isDone ? ' done' : isNext ? ' next' : ' locked'}${selected === index ? ' selected' : ''}`;
    row.tabIndex = 0;
    row.setAttribute('role', 'button');
    row.setAttribute('aria-current', selected === index ? 'true' : 'false');
    const desc = isDone ? 'Восстановлено' : `Награда: ${rewardText(building.reward)}`;
    row.innerHTML =
      `<div class="restore-icon" aria-hidden="true">${iconForEmoji(building.icon, 30)}</div>` +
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
      btn.addEventListener('click', (event) => {
        event.stopPropagation();
        doRestore();
      });
      row.appendChild(btn);
    } else {
      const lock = document.createElement('span');
      lock.className = 'restore-lock';
      lock.textContent = `🔒 ⭐ ${building.cost}`;
      row.appendChild(lock);
    }
    const choose = (): void => {
      restoreSelection = index;
      renderRestoreModal();
    };
    row.addEventListener('click', choose);
    row.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      choose();
    });
    list.appendChild(row);
  });
}

function doRestore(): void {
  audio.unlock();
  const previewWrap = $('restore-preview-wrap');
  const preview = $<HTMLElement>('restore-preview');
  const oldPreview = restoreIsland === 1 ? preview.innerHTML : '';
  const result = restoreNextBuilding(save, restoreIsland);
  if (!result) {
    audio.playInvalid();
    return;
  }
  recordMemory(save.album, `restore-${result.building.id}`, localDayKey());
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
  renderRestoreModal(result.restored - 1);
  if (oldPreview && !previewWrap.hidden) {
    const before = document.createElement('div');
    before.className = 'restore-before';
    before.innerHTML = oldPreview;
    previewWrap.appendChild(before);
    window.setTimeout(() => before.remove(), 850);
  }
}

// ------------------------------------------------------------------ spark screen

function renderSparkScreen(): void {
  const companion = $('spark');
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
    `<div class="pet-portrait" style="flex:none;width:128px"></div>` +
    `<div class="spark-hero-main"><h3>${escapeHtml(stage.name)} <small>стадия ${stage.stage} из ${SPARK_STAGES.length}</small></h3>` +
    `<p class="reward-sub">${escapeHtml(stage.perk)}</p>` +
    `<div class="quest-bar"><i style="width:${xpPct}%"></i></div>` +
    `<p class="reward-sub">${info.next ? `Опыт: ${save.spark.xp} / ${info.next.xp} · до стадии «${escapeHtml(info.next.name)}»` : `Максимальная стадия · опыт ${save.spark.xp}`}</p></div>`;
  hero.querySelector('.pet-portrait')!.append(companion);
  body.appendChild(hero);

  const perks = document.createElement('section');
  perks.className = 'reward-card';
  perks.innerHTML = `<h3>${gameIcon('spark', 20)} Умения Искры</h3><p class="reward-sub">Искра растёт от побед и восстановленных построек и помогает на поле.</p>`;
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
  skins.innerHTML = `<h3>${gameIcon('palette', 20)} Облики Искры</h3><p class="reward-sub">Новый облик открывается с каждой стадией роста. Выбери любимый — он останется с тобой в меню и на поле.</p>`;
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
      `<span class="skin-preview" aria-hidden="true">${sparkSvg(stage.stage, sparkTintForSkin(skin.id))}</span>` +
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
  crystals.innerHTML = `<h3>${gameIcon('crystal', 20)} Кристаллы островов</h3><p class="reward-sub">Кристалл острова загорается, когда все его постройки восстановлены. Сейчас открыто ${save.collections.crystals.length} из ${CRYSTALS.length}.</p>`;
  const cGrid = document.createElement('div');
  cGrid.className = 'collection-grid';
  for (const crystal of CRYSTALS) {
    const has = save.collections.crystals.includes(crystal.id);
    const cell = document.createElement('div');
    cell.className = `collection-item${has ? ' unlocked' : ''}`;
    cell.innerHTML =
      `<span class="collection-icon" aria-hidden="true">${has ? iconForEmoji(crystal.icon, 26) : gameIcon('question', 26)}</span>` +
      `<span class="collection-name">${has ? escapeHtml(crystal.name) : '???'}</span>` +
      `<span class="collection-hint">${escapeHtml(crystal.hint)}</span>`;
    cGrid.appendChild(cell);
  }
  crystals.appendChild(cGrid);
  body.appendChild(crystals);

  const artifacts = document.createElement('section');
  artifacts.className = 'reward-card';
  artifacts.innerHTML = `<h3>${gameIcon('artifact', 20)} Артефакты</h3><p class="reward-sub">Открываются за особые дела хранителя: ${save.collections.artifacts.length} из ${ARTIFACTS.length}.</p>`;
  const aGrid = document.createElement('div');
  aGrid.className = 'collection-grid';
  for (const artifact of ARTIFACTS) {
    const has = save.collections.artifacts.includes(artifact.id);
    const cell = document.createElement('div');
    cell.className = `collection-item${has ? ' unlocked' : ''}`;
    cell.innerHTML =
      `<span class="collection-icon" aria-hidden="true">${has ? iconForEmoji(artifact.icon, 26) : gameIcon('question', 26)}</span>` +
      `<span class="collection-name">${has ? escapeHtml(artifact.name) : '???'}</span>` +
      `<span class="collection-hint">${escapeHtml(artifact.hint)}</span>`;
    aGrid.appendChild(cell);
  }
  artifacts.appendChild(aGrid);
  body.appendChild(artifacts);
}

// ------------------------------------------------------------------ resonance

type LevelTarget = { kind: 'level'; id: number } | { kind: 'boss'; id: string };

/** Открытые способности для цели: у боссов и поздних уровней — все шесть. */
function targetAbilities(target: LevelTarget): AbilityDef[] {
  return target.kind === 'boss' ? ABILITY_DEFS : abilitiesUnlockedAt(target.id);
}

function effectiveAbilityFor(target: LevelTarget): AbilityDef | null {
  const unlocked = targetAbilities(target);
  if (unlocked.length === 0) return null;
  const saved = abilityById(save.resonance.ability);
  return saved && unlocked.some((a) => a.id === saved.id) ? saved : unlocked[0]!;
}

function abilityForLevel(levelId: number): AbilityId | null {
  return effectiveAbilityFor({ kind: 'level', id: levelId })?.id ?? null;
}

/** Запуск уровня: сначала непросмотренная сцена, затем выбор открытой способности. */
function requestLevelStart(levelId: number): void {
  const scene = firstUnseenScene(save.story.seen, levelId, 'before');
  if (scene) {
    playStoryScene(scene, () => openAbilityPick({ kind: 'level', id: levelId }));
    return;
  }
  openAbilityPick({ kind: 'level', id: levelId });
}

function openAbilityPick(target: LevelTarget): void {
  const unlocked = targetAbilities(target);
  if (unlocked.length === 0) {
    // Первые уровни проходят без резонанса: шесть способностей не показываем.
    pendingLevel = null;
    if (target.kind === 'level') startLevel(target.id);
    else startBoss(target.id);
    return;
  }
  if (!abilityById(save.resonance.ability)) save.resonance.ability = ABILITY_DEFS[0]!.id;
  pendingLevel = target;
  renderAbilityPick();
  openOverlay('modal-ability');
}

function renderAbilityBrief(): void {
  const el = $('ability-brief');
  const target = pendingLevel;
  if (!target) {
    el.hidden = true;
    el.innerHTML = '';
    return;
  }
  if (target.kind === 'level') {
    const level = getLevel(target.id);
    if (!level) {
      el.hidden = true;
      return;
    }
    const goals = level.goals
      .map(
        (g) =>
          `<span class="ability-brief-goal">${goalIcon(g)}<span>${escapeHtml(goalLabel(g))}</span><b>${g.count}</b></span>`,
      )
      .join('');
    const moves = movesWithSparkBonus(level.moves, currentSparkStage());
    el.innerHTML =
      `<div class="ability-brief-head"><div class="ability-brief-title"><span class="ability-brief-island">${escapeHtml(levelIslandLabel(level.id))}</span><strong>Уровень ${level.id} · ${escapeHtml(level.name)}</strong></div><span>${moves} ${movesWord(moves)}</span></div>` +
      `<div class="ability-brief-goals">${goals}</div>`;
    el.hidden = false;
    return;
  }
  const boss = bossById(target.id);
  const level = boss ? bossLevel(boss) : null;
  if (!boss || !level) {
    el.hidden = true;
    return;
  }
  const moves = movesWithSparkBonus(level.moves, currentSparkStage());
  el.innerHTML =
    `<div class="ability-brief-head"><div class="ability-brief-title"><span class="ability-brief-island">${escapeHtml(islandLabel(level.island))}</span><strong>${bossEmblemMarkup(boss, 'ability-brief-boss-portrait', 16, 'avatar')} ${escapeHtml(boss.name)}</strong></div><span>${moves} ${movesWord(moves)}</span></div>` +
    `<div class="ability-brief-goals"><span class="ability-brief-goal"><span>Победить босса · ${boss.hp} прочности</span></span>` +
    (boss.phases && boss.phases.length > 1
      ? `<span class="ability-brief-goal"><span>Фазы: ${boss.phases.map((p) => escapeHtml(p.title)).join(' → ')}</span></span>`
      : '') +
    `</div>`;
  el.hidden = false;
}

function renderAbilityPick(): void {
  renderAbilityBrief();
  const list = $('ability-list');
  list.innerHTML = '';
  const target = pendingLevel;
  const unlocked = target ? targetAbilities(target) : ABILITY_DEFS;
  const chosen = target ? effectiveAbilityFor(target)?.id : undefined;
  for (const def of unlocked) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = `ability-card${def.id === chosen ? ' selected' : ''}`;
    card.setAttribute('aria-label', `${def.name}: ${def.desc}`);
    card.innerHTML =
      `<span class="ability-icon" aria-hidden="true">${abilityIcon(def.icon, 18)}</span>` +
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
  const showFusions = !target || target.kind === 'boss' || target.id >= FUSION_UNLOCK_LEVEL;
  renderFusionBrief(showFusions);
}

/** Краткий список первых слияний стихий в окне выбора способности. */
function renderFusionBrief(visible: boolean): void {
  const host = document.getElementById('fusion-brief');
  if (!host) return;
  host.hidden = !visible;
  if (!visible) {
    host.innerHTML = '';
    return;
  }
  host.innerHTML =
    `<div class="fusion-brief-head">Слияния стихий · два заряда из собранных цветов</div>` +
    FUSION_DEFS.map(
      (def) =>
        `<div class="fusion-brief-row">` +
        `<span class="fusion-brief-icon" aria-hidden="true">${abilityIcon(def.icon, 14)}</span>` +
        `<span class="fusion-brief-main"><b>${escapeHtml(def.name)}</b> · ${escapeHtml(def.desc)}</span>` +
        `</div>`,
    ).join('');
}

function updateResonanceBar(): void {
  const s = session;
  if (!s) return;
  const bar = $('resonance-bar');
  bar.hidden = !!s.duel;
  const def = s.ability ? abilityById(s.ability) : undefined;
  const fill = $('resonance-fill');
  const btn = $<HTMLButtonElement>('resonance-btn');
  if (!def) {
    // Искра уже родилась, но резонанс ещё спит (уровни 1–2).
    bar.classList.add('dormant');
    bar.classList.remove('ready');
    $('resonance-icon').innerHTML = abilityIcon('star', 18);
    $('resonance-name').textContent = 'Искра только проснулась';
    fill.style.width = '0%';
    fill.classList.remove('ready');
    btn.hidden = true;
    btn.disabled = true;
    btn.textContent = 'Спит';
    btn.setAttribute('aria-label', 'Резонанс ещё не открыт');
    return;
  }
  bar.classList.remove('dormant');
  btn.hidden = false;
  const ready = s.energy >= def.cost;
  $('resonance-icon').innerHTML = abilityIcon(def.icon, 18);
  $('resonance-name').textContent = def.name;
  const pct = Math.max(0, Math.min(100, Math.round((s.energy / RESONANCE_MAX) * 100)));
  fill.style.width = `${pct}%`;
  fill.classList.toggle('ready', ready);
  bar.classList.toggle('ready', ready);
  btn.disabled = !ready || !canAct(s.state) || !!s.duel;
  btn.textContent = ready ? 'Искра!' : `${Math.floor(s.energy)}/${def.cost}`;
  btn.setAttribute(
    'aria-label',
    ready ? `Применить способность «${def.name}»` : `Энергия резонанса ${Math.floor(s.energy)} из ${def.cost}`,
  );
}

function snapshotProgress(p: GoalProgress): GoalProgress {
  return {
    collected: [...p.collected],
    breaks: { ...p.breaks },
    dropped: p.dropped,
    cleared: p.cleared,
    score: p.score,
    combos: p.combos,
    rescued: p.rescued,
  };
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
  if (s.duel || !s.ability) return;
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
  if (!s || !v || !canAct(s.state) || s.duel || !s.ability) return;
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
  cancelAim(s);
  s.state = enterCascade(s.state);
  cancelHint();
  v.clearFusionPreview();
  audio.playAbility(def.id);
  sparkReact('cheer');
  updateHud();
  await v.animateResult(result, (n) => {
    if (n >= 2) toast(`Каскад ×${n}!`);
  });
  if (session !== s) return;
  recordMemory(save.album, `spell-${def.id}`, localDayKey());
  await finishSparkAction(s, result);
}

/** Общий финал способности или слияния: цели, очки, босс, победа и каскады. */
async function finishSparkAction(s: Session, result: MoveResult): Promise<void> {
  addResultToProgress(s.progress, result);
  applyBoardGoalMeta(s);
  s.score += result.points;
  s.lastActionAt = performance.now();
  trackMoveQuests(result);
  addFusionFromResult(s, result);
  handleReflectionResult(s, result, false);
  if (s.boss) applyBossDamage(result);
  updateHud();
  if (s.boss) {
    if (s.boss.hp <= 0) {
      await finishBoss(true);
      return;
    }
    s.state = settleAction(s.state);
    syncActionControls();
    scheduleHint();
    flushBufferedMove();
    void commitResumeSnapshot(s);
    return;
  }
  if (checkWin()) {
    await finishLevel(true);
    return;
  }
  s.state = settleAction(s.state);
  syncActionControls();
  scheduleHint();
  flushBufferedMove();
  void commitResumeSnapshot(s);
}

// ------------------------------------------------------------------ fusions

/** Наполняет заряды слияний собранными цветами и сообщает о готовых. */
function addFusionFromResult(s: Session, result: MoveResult): void {
  if (s.duel || !s.fusionOn) return;
  const fresh = addFusionCharges(s.fusion, result.collected);
  if (fresh.length === 0) return;
  const names = fresh.map((id) => fusionById(id)?.name ?? '').filter(Boolean).join(' и ');
  if (names) toast(fresh.length === 1 ? `Слияние готово: ${names}!` : `Слияния готовы: ${names}!`);
  audio.playStar(2);
  sparkReact('cheer');
}

function initFusionBar(): void {
  const bar = $('fusion-bar');
  bar.innerHTML = '';
  fusionChips.clear();
  const list = document.createElement('div');
  list.className = 'fusion-list';
  for (const def of FUSION_DEFS) {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'fusion-chip';
    chip.dataset.fusion = def.id;
    chip.setAttribute('aria-pressed', 'false');
    chip.innerHTML =
      `<span class="fusion-icon" aria-hidden="true">${abilityIcon(def.icon, 16)}</span>` +
      `<span class="fusion-flasks">` +
      def.colors
        .map((color, k) => {
          const tint = TOKEN_PALETTE[color]?.base ?? '#ffffff';
          return (
            `<span class="fusion-flask" data-charge="${k}">` +
            `<img class="fusion-gem" alt="" src="${tokenImage(color, save.settings.colorblind)}">` +
            `<i class="fusion-tube" style="--charge:${tint}"><b></b></i>` +
            `</span>`
          );
        })
        .join('') +
      `</span>`;
    chip.addEventListener('click', () => {
      audio.unlock();
      audio.playUi();
      if (!session || !canAct(session.state)) return;
      fusionSelected = fusionSelected === def.id ? null : def.id;
      syncFusionUi();
    });
    list.appendChild(chip);
    fusionChips.set(def.id, {
      chip,
      fills: [...chip.querySelectorAll<HTMLElement>('.fusion-tube b')],
      flasks: [...chip.querySelectorAll<HTMLElement>('.fusion-flask')],
    });
  }
  bar.appendChild(list);
  const cast = document.createElement('button');
  cast.type = 'button';
  cast.id = 'fusion-cast';
  cast.className = 'fusion-cast';
  cast.innerHTML = '<span aria-hidden="true">✦</span> Искра';
  cast.disabled = true;
  cast.addEventListener('click', () => {
    audio.unlock();
    void castFusion();
  });
  bar.appendChild(cast);
  fusionCastBtn = cast;
  updateFusionGems();
}

/** Обновляет картинки стихий на зарядах при смене режима для дальтоников. */
function updateFusionGems(): void {
  for (const def of FUSION_DEFS) {
    const refs = fusionChips.get(def.id);
    if (!refs) continue;
    const gems = refs.chip.querySelectorAll<HTMLImageElement>('.fusion-gem');
    def.colors.forEach((color, k) => {
      const img = gems[k];
      if (img) img.src = tokenImage(color, save.settings.colorblind);
    });
  }
}

function restoreSessionTip(): void {
  const tip = $('tip');
  tip.classList.remove('preview');
  if (!sessionTipText) {
    tip.textContent = '';
    tip.classList.remove('visible');
    return;
  }
  tip.textContent = sessionTipText;
  tip.classList.add('visible');
}

/** Текст предпросмотра выбранного слияния: заряды, цели или подсказка. */
function fusionPreviewText(s: Session, def: FusionDef): string {
  const pair = s.fusion[def.id] ?? [0, 0];
  if (fusionReady(s.fusion, def.id)) {
    const targets = s.board.fusionTargets(def.id);
    if (targets.length === 0) return `${def.name} · ${def.hint}`;
    return `${def.name} · клеток: ${targets.length} · жми «Искра»`;
  }
  const charges = def.colors.map((color, k) => `${elementName(color)} ${pair[k] ?? 0}/${FUSION_NEED}`);
  return `${def.name} · ${charges.join(', ')}`;
}

/** Полоса слияний, предпросмотр на поле, подсказка и кнопка Искры. */
function syncFusionUi(): void {
  const s = session;
  const v = view;
  const bar = $('fusion-bar');
  if (!s || s.duel || !s.fusionOn) {
    bar.hidden = true;
    fusionSelected = null;
    v?.clearFusionPreview();
    if (fusionCastBtn) fusionCastBtn.disabled = true;
    restoreSessionTip();
    return;
  }
  bar.hidden = false;
  if (!FUSION_DEFS.some((def) => def.id === fusionSelected)) fusionSelected = null;
  let selectedDef: FusionDef | null = null;
  for (const def of FUSION_DEFS) {
    const refs = fusionChips.get(def.id);
    if (!refs) continue;
    const pair = s.fusion[def.id] ?? [0, 0];
    const ready = fusionReady(s.fusion, def.id);
    const hasTargets = s.board.fusionTargets(def.id).length > 0;
    const selected = fusionSelected === def.id;
    def.colors.forEach((color, k) => {
      const have = pair[k] ?? 0;
      const pct = Math.max(0, Math.min(100, Math.round((have / FUSION_NEED) * 100)));
      const fill = refs.fills[k];
      if (fill) fill.style.height = `${pct}%`;
      const flask = refs.flasks[k];
      if (flask) {
        flask.classList.toggle('full', have >= FUSION_NEED);
        flask.title = `${elementName(color)}: ${have}/${FUSION_NEED}`;
        flask.setAttribute('aria-label', `${elementName(color)}: ${have} из ${FUSION_NEED}`);
      }
    });
    const usable = ready && hasTargets;
    refs.chip.classList.toggle('ready', usable);
    refs.chip.classList.toggle('charged', ready);
    refs.chip.classList.toggle('selected', selected);
    refs.chip.disabled = !canAct(s.state);
    refs.chip.setAttribute('aria-pressed', selected ? 'true' : 'false');
    refs.chip.setAttribute(
      'aria-label',
      `${def.name}: ${def.colors.map((c, k) => `${elementName(c)} ${pair[k] ?? 0} из ${FUSION_NEED}`).join(', ')}${usable ? ', готово' : ''}`,
    );
    if (selected) selectedDef = def;
  }
  const selectedTargets = selectedDef ? s.board.fusionTargets(selectedDef.id) : [];
  const canCast =
    !!selectedDef &&
    fusionReady(s.fusion, selectedDef.id) &&
    selectedTargets.length > 0 &&
    canAct(s.state);
  if (fusionCastBtn) {
    fusionCastBtn.disabled = !canCast;
    fusionCastBtn.setAttribute(
      'aria-label',
      selectedDef
        ? canCast
          ? `Искра, запусти «${selectedDef.name}»`
          : `Запуск «${selectedDef.name}» пока недоступен`
        : 'Искра, запусти слияние',
    );
  }
  const tip = $('tip');
  if (selectedDef) {
    tip.textContent = fusionPreviewText(s, selectedDef);
    tip.classList.add('visible', 'preview');
    if (v && selectedTargets.length > 0 && canAct(s.state)) {
      const tint = parseInt(selectedDef.tint.replace('#', ''), 16) || 0xffe082;
      v.showFusionPreview(selectedTargets, tint);
    } else {
      v?.clearFusionPreview();
    }
  } else {
    v?.clearFusionPreview();
    restoreSessionTip();
  }
}

// ------------------------------------------------------------------ reflection

/** Цели на обоих слоях поля: цвета сбора и нужды одинаковы в обоих мирах. */
function applyBoardGoalMeta(s: Session): void {
  const needs = goalNeeds(s.level.goals, s.progress);
  s.realBoard.setGoalNeeds(needs);
  s.reflectionBoard?.setGoalNeeds(needs);
}

function reflectionBarVisible(s: Session | null): boolean {
  return !!s && !s.duel && !s.boss && !!s.level.reflection && !!s.reflection;
}

/** Полоса Отражения Эфира: путь света, остаток ходов и кнопка входа/возврата. */
function syncReflectionUi(): void {
  const s = session;
  const v = view;
  const bar = $('reflection-bar');
  const def = s?.level.reflection;
  const state = s?.reflection;
  if (!s || !def || !state || !reflectionBarVisible(s)) {
    bar.hidden = true;
    bar.classList.remove('ready', 'rescued');
    $('board-wrap').classList.remove('in-reflection');
    v?.setReflection(null);
    return;
  }
  bar.hidden = false;
  const inRefl = s.layer === 'reflection';
  const ready = reflectionReady(state);
  bar.classList.toggle('ready', ready);
  bar.classList.toggle('rescued', state.rescued);
  $('board-wrap').classList.toggle('in-reflection', inRefl);
  const lit = litRuneCount(state);
  const total = def.runes.length;
  const pathLit = pathLitCount(state, def);
  const pathTotal = def.path.length;
  $('reflection-name').textContent = `Отражение · ${def.creatureName}`;
  let status: string;
  if (state.rescued) status = `Существо спасено · путь ${pathLit}/${pathTotal}`;
  else if (inRefl) status = `В Отражении: ${state.movesLeft} ${movesWord(state.movesLeft)} · руны ${lit}/${total}`;
  else if (ready) status = `Можно войти · руны ${lit}/${total}`;
  else status = `Вход через ${state.cooldown} · руны ${lit}/${total}`;
  $('reflection-status').textContent = status;
  $('reflection-fill').style.width = `${Math.round((pathLit / Math.max(1, pathTotal)) * 100)}%`;
  const btn = $<HTMLButtonElement>('reflection-btn');
  btn.disabled = !canAct(s.state) || state.rescued || (!inRefl && !ready);
  btn.textContent = state.rescued ? 'Спасено' : inRefl ? 'Вернуться' : ready ? 'Войти' : `Через ${state.cooldown}`;
  btn.setAttribute(
    'aria-label',
    state.rescued
      ? `${def.creatureName} спасён`
      : inRefl
        ? `Вернуться из Отражения, осталось ${state.movesLeft} ${movesWord(state.movesLeft)}`
        : ready
          ? `Войти в Отражение Эфира`
          : `Вход в Отражение откроется через ${state.cooldown} ${movesWord(state.cooldown)}`,
  );
  v?.setReflection({ def, state, layer: s.layer });
}

/** Переключает активный слой поля: обычный или Отражения. */
function switchReflectionLayer(s: Session, next: ReflectionLayer, message?: string): void {
  const target = next === 'reflection' ? s.reflectionBoard : s.realBoard;
  if (!target || s.layer === next) return;
  s.layer = next;
  s.board = target;
  hammerPick = false;
  view?.cancelPick();
  cancelHint();
  clearBufferedMove();
  view?.clearFusionPreview();
  applyBoardGoalMeta(s);
  view?.setBoard(target, true);
  const wrap = $('board-wrap');
  wrap.classList.remove('swap-flash');
  void wrap.offsetWidth;
  wrap.classList.add('swap-flash');
  window.setTimeout(() => wrap.classList.remove('swap-flash'), 460);
  audio.playShuffle();
  if (message) toast(message);
  updateHud();
  syncReflectionUi();
  scheduleHint();
  if (canAct(s.state)) void commitResumeSnapshot(s);
}

function enterReflectionLayer(): void {
  const s = session;
  const v = view;
  if (!s || !v || !canAct(s.state) || s.duel || s.boss) return;
  const def = s.level.reflection;
  const state = s.reflection;
  if (!def || !state || !s.reflectionBoard || !reflectionReady(state)) return;
  if (!enterReflection(state, def)) return;
  switchReflectionLayer(s, 'reflection', `Отражение Эфира: ${state.movesLeft} ${movesWord(state.movesLeft)}`);
}

function leaveReflectionLayer(): void {
  const s = session;
  const v = view;
  if (!s || !v || !canAct(s.state)) return;
  const def = s.level.reflection;
  const state = s.reflection;
  if (!def || !state || !state.inReflection) return;
  leaveReflection(state, def);
  switchReflectionLayer(s, 'real', 'Возврат из Отражения');
}

/**
 * Связь слоёв: очищенные клетки зажигают руны через зеркало, все руны
 * освещают путь света и освобождают существо. Ход в Отражении тратит его
 * ходы, обычный ход приближает следующий вход.
 */
function handleReflectionResult(s: Session, result: MoveResult, countedMove: boolean): void {
  const def = s.level.reflection;
  const state = s.reflection;
  if (!def || !state || s.duel || s.boss) return;
  const light = lightReflectionRunes(state, def, s.board.width, s.layer, clearedCellsFromResult(result));
  if (light.litNow.length > 0) {
    const lit = litRuneCount(state);
    if (!light.rescuedNow) toast(`Руна в Отражении зажжена: ${lit}/${def.runes.length}`);
    audio.playStar(1);
  }
  if (light.rescuedNow) {
    addSummary(s.progress, { collected: [], breaks: emptyObstacleCounts(), dropped: 0, rescued: 1 });
    toast(`Существо спасено! ${def.creatureName} на свободе`);
    audio.playStar(3);
    sparkReact('cheer');
  }
  if (countedMove) {
    const tick = tickReflectionMove(state, def, s.layer);
    if (tick.returned) {
      if (s.layer === 'reflection') switchReflectionLayer(s, 'real', light.rescuedNow ? undefined : 'Возврат из Отражения');
    } else if (tick.opened) {
      toast('Отражение открыто — нажми «Войти»');
      audio.playStar(2);
    }
  } else if (state.rescued && s.layer === 'reflection' && state.inReflection) {
    leaveReflection(state, def);
    switchReflectionLayer(s, 'real');
  }
  syncReflectionUi();
}

/** Запуск выбранного слияния через Искру: без траты хода и энергии резонанса. */
async function castFusion(): Promise<void> {
  const s = session;
  const v = view;
  if (!s || !v || !canAct(s.state) || s.duel || !s.fusionOn) return;
  const id = fusionSelected;
  if (!id) return;
  const def = fusionById(id);
  if (!def) return;
  if (!fusionReady(s.fusion, id)) {
    audio.playInvalid();
    toast(`Заряды «${def.name}» ещё не полны`);
    return;
  }
  const targets = s.board.fusionTargets(id);
  if (targets.length === 0) {
    audio.playInvalid();
    toast(def.hint);
    return;
  }
  const result = s.board.applyFusion(id);
  if (!result) {
    audio.playInvalid();
    return;
  }
  recordMemory(save.album, `spell-fusion-${id}`, localDayKey());
  s.fusion[id] = [0, 0];
  cancelAim(s);
  s.state = enterCascade(s.state);
  cancelHint();
  fusionSelected = null;
  v.clearFusionPreview();
  audio.playFusion(id);
  sparkReact('cheer');
  updateHud();
  await v.animateResult(result, (n) => {
    if (n >= 2) toast(`Каскад ×${n}!`);
  });
  if (session !== s) return;
  await finishSparkAction(s, result);
}

// ------------------------------------------------------------------ story

/** Проигрывает сюжетную сцену с автопереходом и кнопкой пропуска. */
function playStoryScene(scene: StorySceneDef, onDone: () => void): void {
  if (storyTimer !== null) {
    window.clearTimeout(storyTimer);
    storyTimer = null;
  }
  storyRun = { scene, slide: 0, onDone, auto: true };
  $('story-title').textContent = scene.title;
  $('story-art').innerHTML = storyArtMarkup(scene.art);
  const dots = $('story-dots');
  dots.innerHTML = scene.slides.map(() => '<i></i>').join('');
  openOverlay('modal-story');
  syncStoryAutoButton();
  showStorySlide(0);
}

function syncStoryAutoButton(): void {
  const btn = $<HTMLButtonElement>('story-auto');
  const auto = storyRun?.auto ?? true;
  btn.textContent = auto ? 'Автопереход: вкл' : 'Автопереход: выкл';
  btn.setAttribute('aria-pressed', auto ? 'true' : 'false');
}

function showStorySlide(index: number): void {
  const run = storyRun;
  if (!run) return;
  const slides = run.scene.slides;
  const slide = slides[Math.max(0, Math.min(slides.length - 1, index))];
  if (!slide) {
    finishStoryScene();
    return;
  }
  run.slide = index;
  // 17.7: номер кадра обучения виден игроку — «Кадр 2 из 5».
  $('story-frame').textContent = slides.length > 1 ? `Кадр ${index + 1} из ${slides.length}` : '';
  $('story-text').textContent = slide.text;
  const dots = $('story-dots').children;
  for (let i = 0; i < dots.length; i++) dots[i]!.classList.toggle('on', i <= index);
  const next = $<HTMLButtonElement>('story-next');
  const last = index >= slides.length - 1;
  next.textContent = last ? 'Готово' : 'Дальше';
  next.setAttribute('aria-label', last ? 'Закрыть сцену' : 'Следующий кадр');
  if (storyTimer !== null) window.clearTimeout(storyTimer);
  storyTimer = null;
  // 17.7: автопереход можно отменить — кнопкой «Автопереход» или любым
  // ручным переходом по «Дальше»: принудительный таймер больше не уводит
  // кадр из-под чтения.
  if (!run.auto) return;
  storyTimer = window.setTimeout(
    () => {
      storyTimer = null;
      if (!storyRun) return;
      if (storyRun.slide >= slides.length - 1) finishStoryScene();
      else showStorySlide(storyRun.slide + 1);
    },
    Math.max(1200, slide.ms),
  );
}

function advanceStoryScene(): void {
  const run = storyRun;
  if (!run) return;
  run.auto = false;
  syncStoryAutoButton();
  if (run.slide >= run.scene.slides.length - 1) finishStoryScene();
  else showStorySlide(run.slide + 1);
}

function finishStoryScene(): void {
  const run = storyRun;
  if (!run) return;
  storyRun = null;
  if (storyTimer !== null) {
    window.clearTimeout(storyTimer);
    storyTimer = null;
  }
  const firstTime = markSceneSeen(save.story, run.scene.id);
  let saved = firstTime;
  if (syncAlbum(save.album, save, localDayKey())) saved = true;
  if (saved) scheduleSave();
  if (firstTime && run.scene.id === 'story-fox') toast('Лисёнок поселился на мысе — загляни в альбом обитателей');
  closeOverlay('modal-story');
  const done = run.onDone;
  done();
}

// ------------------------------------------------------------------ game

function captureResume(s: Session): ResumeSnapshot {
  const fusion = {} as FusionCharges;
  for (const def of FUSION_DEFS) {
    const pair = s.fusion[def.id] ?? [0, 0];
    fusion[def.id] = [pair[0], pair[1]];
  }
  return {
    v: 1,
    mode: s.duel ? 'duel' : s.boss ? 'boss' : 'level',
    levelId: s.duel || s.boss ? 0 : s.levelId,
    movesLeft: s.movesLeft,
    movesUsed: s.movesUsed,
    boostersUsed: s.boostersUsed,
    score: s.score,
    progress: {
      collected: [...s.progress.collected],
      breaks: { ...s.progress.breaks },
      dropped: s.progress.dropped,
      cleared: s.progress.cleared,
      score: s.progress.score,
      combos: s.progress.combos,
      rescued: s.progress.rescued,
    },
    starterUsed: s.starterUsed,
    energy: s.energy,
    ability: s.ability,
    fusionOn: s.fusionOn,
    fusion,
    layer: s.layer,
    reflection: s.reflection
      ? {
          inReflection: s.reflection.inReflection,
          cooldown: s.reflection.cooldown,
          movesLeft: s.reflection.movesLeft,
          lit: [...s.reflection.lit],
          rescued: s.reflection.rescued,
          visits: s.reflection.visits,
        }
      : null,
    realBoard: s.realBoard.snapshot(),
    reflectionBoard: s.reflectionBoard ? s.reflectionBoard.snapshot() : null,
    duel: s.duel
      ? {
          opponentId: s.duel.opponent.id,
          matchIndex: s.duel.matchIndex,
          opponentScore: s.duel.opponentScore,
          opponentMovesLeft: s.duel.opponentMovesLeft,
          turn: s.duel.turn,
          botRngState: s.duel.botRng.getState(),
        }
      : null,
    timeTrial: s.timeTrial ? { ...s.timeTrial } : undefined,
    route: s.route ? { ...s.route, pathHealth: [...s.route.pathHealth], restored: [...s.route.restored], encountersSeen: [...s.route.encountersSeen] } : undefined,
    research: s.research ? { ...s.research, hits: s.research.hits ?? 0, discovered: [...s.research.discovered], safePointsVisited: [...s.research.safePointsVisited], elevatorsUsed: [...s.research.elevatorsUsed] } : undefined,
    boss: s.boss
      ? {
          bossId: s.boss.def.id,
          hp: s.boss.hp,
          maxHp: s.boss.maxHp,
          damage: s.boss.damage,
          attacks: s.boss.attacks,
          phase: s.boss.phase,
        }
      : null,
    savedAt: Date.now(),
  };
}

/** Атомарно сохраняет профиль и снимок незавершённой партии одной транзакцией. */
async function commitResumeSnapshot(s: Session): Promise<void> {
  if (session !== s || isFinished(s.state)) return;
  save.resume = captureResume(s);
  clearScheduledSave();
  const ok = await persistSave(save);
  if (!ok) scheduleSave();
}

function restoreSessionFromResume(snapshot: ResumeSnapshot): { session: Session; tip: string } | null {
  const realBoard = Board.fromSnapshot(snapshot.realBoard);
  if (!realBoard) return null;
  const reflectionBoard = snapshot.reflectionBoard ? Board.fromSnapshot(snapshot.reflectionBoard) : null;
  if (snapshot.reflectionBoard && !reflectionBoard) return null;
  let level: LevelDef | undefined;
  let duel: DuelRuntime | undefined;
  let boss: BossRuntime | undefined;
  let tip = '';
  if (snapshot.mode === 'level') {
    level = getLevel(snapshot.levelId);
    if (!level || realBoard.width !== level.width || realBoard.height !== level.height || realBoard.colors !== level.colors) return null;
    tip = level.tip ?? '';
    if (level.reflection) {
      if (!snapshot.reflection || !reflectionBoard) return null;
      if (snapshot.reflection.lit.length !== level.reflection.runes.length) return null;
      if (reflectionBoard.width !== level.width || reflectionBoard.height !== level.height) return null;
    }
  } else if (snapshot.mode === 'duel') {
    const saved = snapshot.duel;
    const opponent = saved ? DUELISTS.find((d) => d.id === saved.opponentId) : undefined;
    if (!saved || !opponent || snapshot.boss) return null;
    level = duelLevel(opponent, saved.matchIndex);
    if (realBoard.width !== level.width || realBoard.height !== level.height) return null;
    duel = {
      opponent,
      matchIndex: saved.matchIndex,
      opponentScore: saved.opponentScore,
      opponentMovesLeft: saved.opponentMovesLeft,
      turn: saved.turn,
      botRng: createRngFromState(saved.botRngState),
    };
    tip = `Бот ${opponent.name}: ${opponent.intro}`;
  } else {
    const saved = snapshot.boss;
    const def = saved ? bossById(saved.bossId) : undefined;
    if (!saved || !def || snapshot.duel) return null;
    level = bossLevel(def);
    if (realBoard.width !== level.width || realBoard.height !== level.height) return null;
    boss = {
      def,
      hp: Math.min(saved.maxHp, Math.max(0, saved.hp)),
      maxHp: Math.max(1, saved.maxHp),
      damage: saved.damage,
      attacks: saved.attacks,
      phase: Math.min(bossPhases(def).length - 1, Math.max(0, saved.phase)),
    };
    tip = def.intro;
  }
  if (!level) return null;
  const reflection = level.reflection && snapshot.reflection ? snapshot.reflection : null;
  const layer: ReflectionLayer = snapshot.layer === 'reflection' && reflectionBoard && reflection ? 'reflection' : 'real';
  const fusion = {} as FusionCharges;
  for (const def of FUSION_DEFS) {
    const pair = snapshot.fusion[def.id] ?? [0, 0];
    fusion[def.id] = [pair[0], pair[1]];
  }
  const s: Session = {
    levelId: snapshot.mode === 'level' ? snapshot.levelId : 0,
    level,
    board: layer === 'reflection' && reflectionBoard ? reflectionBoard : realBoard,
    realBoard,
    reflectionBoard: level.reflection ? reflectionBoard : null,
    reflection,
    layer,
    movesLeft: snapshot.movesLeft,
    movesUsed: snapshot.movesUsed,
    boostersUsed: snapshot.boostersUsed,
    score: snapshot.score,
    progress: {
      collected: [...snapshot.progress.collected],
      breaks: { ...snapshot.progress.breaks },
      dropped: snapshot.progress.dropped,
      cleared: snapshot.progress.cleared,
      score: snapshot.progress.score,
      combos: snapshot.progress.combos,
      rescued: snapshot.progress.rescued,
    },
    state: createSessionState(),
    starterUsed: snapshot.starterUsed,
    pendingStarters: [],
    lastActionAt: performance.now(),
    energy: snapshot.energy,
    ability: snapshot.ability && abilityById(snapshot.ability) ? (snapshot.ability as AbilityId) : null,
    fusionOn: snapshot.fusionOn,
    fusion,
    timeTrial: level.timeTrial ? (snapshot.timeTrial ? { ...snapshot.timeTrial, paused: false } : { remaining: level.timeTrial.seconds, elapsed: 0, paused: false, lost: false }) : undefined,
    route: level.layout?.cloudRoute ? (snapshot.route ?? createRouteState(level.layout, `level-${level.id}`)) : undefined,
    research: level.research ? (snapshot.research ?? createResearchState(level)) : undefined,
    duel,
    boss,
  };
  applyBoardGoalMeta(s);
  return { session: s, tip };
}

async function resumeSavedSession(): Promise<void> {
  const snapshot = save.resume;
  if (!snapshot) return;
  const normalized = normalizeResume(snapshot);
  const restored = normalized ? restoreSessionFromResume(normalized) : null;
  if (!restored) {
    save.resume = null;
    scheduleSave();
    renderMenu();
    toast('Не удалось восстановить партию — начни уровень заново');
    return;
  }
  closeOverlay('modal-result');
  closeOverlay('modal-pause');
  closeOverlay('modal-duel-result');
  closeOverlay('modal-boss-result');
  hammerPick = false;
  clearBufferedMove();
  bonusHintShown = false;
  fusionSelected = null;
  lastOutcome = null;
  lastWinNotes = [];
  lastMastery = [];
  session = restored.session;
  const s = session;
  showScreen('game');
  applyGameMode();
  sessionTipText = restored.tip;
  updateHud();
  const tip = $('tip');
  tip.classList.remove('preview');
  tip.textContent = sessionTipText;
  tip.classList.toggle('visible', !!sessionTipText);
  const theme = getIsland(s.level.island);
  applyIslandTheme(theme);
  audio.startMusic({ root: theme.root, tempo: theme.tempo, accent: theme.accent });
  launchGameView();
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
  closeOverlay('modal-duel-result');
  closeOverlay('modal-boss-result');
  hammerPick = false;
  clearBufferedMove();
  bonusHintShown = false;
  fusionSelected = null;
  lastOutcome = null;
  lastWinNotes = [];
  lastMastery = [];
  ensureQuests(save, localDayKey());
  showScreen('game');

  let starterNote = '';
  if (!session || session.levelId !== levelId || isFinished(session.state) || session.duel || session.boss) {
    const board = Board.fromLevel(level);
    const reflectionBoard = reflectionBoardFor(level);
    const reflection = createReflectionState(level.reflection);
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
      starterNote = streakStarters > 0 ? 'Семя звезды тёплого следа!' : 'Семя звезды Искры!';
    }
    session = {
      levelId,
      level,
      board,
      realBoard: board,
      reflectionBoard,
      reflection,
      layer: 'real',
      movesLeft: movesWithSparkBonus(level.moves, sparkStage),
      movesUsed: 0,
      boostersUsed: 0,
      score: 0,
      progress: emptyProgress(board.colors),
      state: createSessionState(),
      starterUsed: false,
      pendingStarters,
      lastActionAt: performance.now(),
      energy: 0,
      ability: abilityForLevel(level.id),
      fusionOn: fusionUnlockedAt(level.id),
      fusion: emptyFusionCharges(),
      timeTrial: level.timeTrial ? { remaining: level.timeTrial.seconds, elapsed: 0, paused: false, lost: false } : undefined,
      route: createRouteState(level.layout, `level-${level.id}`),
      research: createResearchState(level),
    };
    applyBoardGoalMeta(session);
  }
  applyGameMode();
  const tip = $('tip');
  let tipText = level.tip ?? '';
  if (starterNote) tipText = `${tipText} · ${starterNote}`.trim();
  sessionTipText = tipText;
  updateHud();
  tip.classList.remove('preview');
  tip.textContent = tipText;
  tip.classList.toggle('visible', !!tipText);

  const theme = getIsland(level.island);
  applyIslandTheme(theme);
  audio.startMusic({ root: theme.root, tempo: theme.tempo, accent: theme.accent });
  launchGameView();
  if (session) void commitResumeSnapshot(session);
  if (levelId === 1 && !tutorialSeen()) window.setTimeout(openFirstRunTutorial, 120);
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
  clearBufferedMove();
  bonusHintShown = false;
  fusionSelected = null;
  lastOutcome = null;
  lastWinNotes = [];
  lastMastery = [];
  ensureQuests(save, localDayKey());

  // Новая встреча — новый детерминированный seed; номер встречи хранится в сохранении.
  const matchIndex = save.duel.matches;
  save.duel.matches = matchIndex + 1;

  const level = duelLevel(opponent, matchIndex);
  const board = Board.fromLevel(level);
  session = {
    levelId: 0,
    level,
    board,
    realBoard: board,
    reflectionBoard: null,
    reflection: null,
    layer: 'real',
    movesLeft: DUEL_MOVES_PER_SIDE,
    movesUsed: 0,
    boostersUsed: 0,
    score: 0,
    progress: emptyProgress(board.colors),
    state: createSessionState(),
    starterUsed: true,
    pendingStarters: [],
    lastActionAt: performance.now(),
    energy: 0,
    ability: abilityForLevel(999),
    fusionOn: false,
    fusion: emptyFusionCharges(),
    duel: {
      opponent,
      matchIndex,
      opponentScore: 0,
      opponentMovesLeft: DUEL_MOVES_PER_SIDE,
      turn: 'player',
      botRng: createRng(hashSeed('duel-bot', opponent.id, matchIndex)),
    },
  };
  showScreen('game');
  applyGameMode();
  sessionTipText = `Бот ${opponent.name}: ${opponent.intro}`;
  updateHud();
  const tip = $('tip');
  tip.classList.remove('preview');
  tip.textContent = sessionTipText;
  tip.classList.add('visible');
  const theme = getIsland(level.island);
  applyIslandTheme(theme);
  audio.startMusic({ root: theme.root, tempo: theme.tempo, accent: theme.accent });
  launchGameView();
  if (session) void commitResumeSnapshot(session);
}

function startBoss(bossId: string): void {
  const boss = bossById(bossId);
  if (!boss) return;
  if (!bossUnlocked(save, boss)) {
    toast(`Сначала победи уровень ${islandEndLevel(boss.island)}`);
    return;
  }
  closeOverlay('modal-result');
  closeOverlay('modal-pause');
  closeOverlay('modal-duel-result');
  closeOverlay('modal-boss-result');
  hammerPick = false;
  clearBufferedMove();
  bonusHintShown = false;
  fusionSelected = null;
  lastOutcome = null;
  lastWinNotes = [];
  lastMastery = [];
  ensureQuests(save, localDayKey());

  const level = bossLevel(boss);
  const board = Board.fromLevel(level);
  session = {
    levelId: 0,
    level,
    board,
    realBoard: board,
    reflectionBoard: null,
    reflection: null,
    layer: 'real',
    movesLeft: movesWithSparkBonus(level.moves, currentSparkStage()),
    movesUsed: 0,
    boostersUsed: 0,
    score: 0,
    progress: emptyProgress(board.colors),
    state: createSessionState(),
    starterUsed: false,
    pendingStarters: [],
    lastActionAt: performance.now(),
    energy: 0,
    ability: abilityForLevel(999),
    fusionOn: true,
    fusion: emptyFusionCharges(),
    boss: { def: boss, hp: boss.hp, maxHp: boss.hp, damage: 0, attacks: 0, phase: 0 },
  };
  showScreen('game');
  applyGameMode();
  sessionTipText = boss.intro;
  updateHud();
  const tip = $('tip');
  tip.classList.remove('preview');
  tip.textContent = boss.intro;
  tip.classList.add('visible');
  const theme = getIsland(boss.island);
  applyIslandTheme(theme);
  audio.startMusic({ root: theme.root, tempo: theme.tempo, accent: theme.accent });
  launchGameView();
  if (session) void commitResumeSnapshot(session);
}

/** Показывает нужные панели игрового экрана под текущий режим. */
function applyGameMode(): void {
  const s = session;
  const duel = !!s?.duel;
  const boss = !!s?.boss;
  $('duel-bar').hidden = !duel;
  $('boss-bar').hidden = !boss;
  $('resonance-bar').hidden = duel;
  $('fusion-bar').hidden = duel || !s || !s.fusionOn;
  $('booster-bar').hidden = duel;
  $('game-sub').hidden = duel;
  $('reflection-bar').hidden = !reflectionBarVisible(s);
  if (!reflectionBarVisible(s)) $('board-wrap').classList.remove('in-reflection');
  $('screen-game').classList.toggle('mode-duel', duel);
  $('screen-game').classList.toggle('mode-boss', boss);
}

function updateDuelBar(): void {
  const s = session;
  if (!s || !s.duel) return;
  const d = s.duel;
  $('duel-player-score').textContent = String(s.score);
  $('duel-opp-name').textContent = `${d.opponent.name} · бот`;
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
  $('boss-icon').innerHTML = bossEmblemMarkup(b.def, 'boss-avatar-portrait', 22, 'avatar');
  $('boss-name').textContent = `${b.def.name} · ${b.def.title}`;
  $('boss-hp-text').textContent = `${b.hp} / ${b.maxHp}`;
  $('boss-hp-fill').style.width = `${Math.max(0, Math.min(100, (b.hp / Math.max(1, b.maxHp)) * 100))}%`;
  const phases = bossPhases(b.def);
  const phaseEl = $('boss-phase');
  if (phases.length > 1) {
    phaseEl.hidden = false;
    phaseEl.textContent = `Фаза ${b.phase + 1}/${phases.length} · ${bossPhaseAt(b.def, b.phase).title}`;
  } else {
    phaseEl.hidden = true;
    phaseEl.textContent = '';
  }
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
    fastAnimations: () => save.settings.fastAnimations,
    shakeEnabled: () => save.settings.shake,
    islandId: () => current.level?.island ?? 1,
    onSwapRequest: (a, b) => {
      void handleSwap(a, b);
    },
    onActivateBonus: (pos) => {
      void handleActivateBonus(pos);
    },
    onBonusSelected: () => {
      if (!bonusHintShown) {
        bonusHintShown = true;
        toast('Нажми по бонусу ещё раз, чтобы запустить его на месте');
      }
    },
    onCollectToken: (color, x, y) => flyTokenToGoal(color, x, y),
  });
  if (current.pendingStarters.length > 0) {
    for (const starter of current.pendingStarters) v.applyCreatedSpecial(starter.pos, starter.special);
    current.pendingStarters = [];
  }
  if (session === current) {
    scheduleHint();
    syncFusionUi();
    syncReflectionUi();
    if (current.duel?.turn === 'opponent' && current.state.phase === 'ready') {
      current.state = enterMove(current.state);
      void botTurn(current);
    }
  }
}

function launchGameView(): void {
  void initGameView().catch((err) => {
    console.error(err);
    toast('Не удалось запустить поле. Обнови страницу.');
    if (session) {
      session.state = settleAction(session.state);
      syncActionControls();
    }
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
    ? `Дуэль с ботом · ${s.duel.opponent.name}`
    : s.boss
      ? `Босс · ${s.boss.def.name}`
      : `Уровень ${level.id} · ${level.name}`;
  $('hud-score').textContent = String(s.score);
  const timerEl = document.getElementById('hud-timer');
  if (timerEl) { const timed = !!s.timeTrial; timerEl.hidden = !timed; if (timed) { const value = Math.ceil(s.timeTrial!.remaining); document.getElementById('hud-timer-value')!.textContent = `${value}s`; timerEl.classList.toggle('low', value <= 5); timerEl.classList.toggle('warn', value <= 15 && value > 5); } }
  const movesLeft = Math.max(0, s.movesLeft);
  const movesEl = $('hud-moves');
  movesEl.querySelector('.moves-num')!.textContent = String(movesLeft);
  movesEl.querySelector('.moves-label')!.textContent = movesWord(movesLeft);
  movesEl.classList.toggle('low', s.movesLeft <= 3);

  const goals = $('hud-goals');
  goals.innerHTML = '';
  for (let gi = 0; gi < level.goals.length; gi++) {
    const g = level.goals[gi]!;
    const done = Math.min(goalCurrent(g, s.progress), g.count);
    const item = document.createElement('div');
    item.className = `goal${done >= g.count ? ' done' : ''}`;
    item.dataset.goalIndex = String(gi);
    item.title = goalLabel(g);
    item.setAttribute('aria-label', `${goalLabel(g)}: ${done} из ${g.count}`);
    item.innerHTML = `${goalIcon(g)}<span class="goal-count">${done}/${g.count}</span>`;
    goals.appendChild(item);
  }
  if (level.research && s.research) {
    const done = Math.min(level.research.required, s.research.discovered.filter(Boolean).length);
    const item = document.createElement('div');
    item.className = `goal research-goal${done >= level.research.required ? ' done' : ''}`;
    item.title = `Исследовать глубины: ${level.research.revealReason}`;
    item.setAttribute('aria-label', `Исследовать глубины: ${done} из ${level.research.required}. ${level.research.revealReason}`);
    item.innerHTML = `<span aria-hidden="true">${gameIcon('flashlight', 20)}</span><span class="goal-count">${done}/${level.research.required}</span>`;
    goals.appendChild(item);
  }
  if (s.duel) updateDuelBar();
  if (s.boss) updateBossBar();
  syncActionControls();
}

/** Вся доступность игровых кнопок по текущему состоянию партии: Искра, слияния, Отражение, бустеры. */
function syncActionControls(): void {
  updateResonanceBar();
  updateBoosterBar();
}

function updateBoosterBar(): void {
  const s = session;
  const active = !!s && canAct(s.state);
  const w = save.wallet;
  $('booster-hammer-count').textContent = String(w.hammer);
  $('booster-shuffle-count').textContent = String(w.shuffle);
  $('booster-moves-count').textContent = String(w.moves);
  $('booster-starter-count').textContent = String(w.starter);
  const unlockedNow = save.progress.unlocked;
  $<HTMLButtonElement>('booster-hammer').hidden = !isBoosterUnlocked('hammer', unlockedNow);
  $<HTMLButtonElement>('booster-shuffle').hidden = !isBoosterUnlocked('shuffle', unlockedNow);
  $<HTMLButtonElement>('booster-moves').hidden = !isBoosterUnlocked('moves', unlockedNow);
  $<HTMLButtonElement>('booster-starter').hidden = !isBoosterUnlocked('starter', unlockedNow);
  const hammer = $<HTMLButtonElement>('booster-hammer');
  hammer.disabled = !active || w.hammer <= 0;
  hammer.classList.toggle('active', hammerPick);
  $<HTMLButtonElement>('booster-shuffle').disabled = !active || w.shuffle <= 0;
  $<HTMLButtonElement>('booster-moves').disabled = !active || w.moves <= 0;
  $<HTMLButtonElement>('booster-starter').disabled =
    !active || w.starter <= 0 || !s || s.starterUsed || s.movesUsed > 0;
  syncFusionUi();
  syncReflectionUi();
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
  root: '🪵',
  thorn: '🌵',
  mirror: '🪞',
};

let flownGoalColors = new Set<number>();

/** A collected token arcs from the board to its matching goal counter. */
function flyTokenToGoal(color: number, x: number, y: number): void {
  const s = session;
  if (!s || save.settings.reduceMotion) return;
  const goalIndex = s.level.goals.findIndex((g) => g.type === 'collect' && g.color === color);
  if (goalIndex < 0) return;
  flownGoalColors.add(color);
  const target = document.querySelector<HTMLElement>(`#hud-goals .goal[data-goal-index="${goalIndex}"]`);
  if (!target) return;
  const rect = target.getBoundingClientRect();
  const tx = rect.left + rect.width / 2;
  const ty = rect.top + rect.height / 2;
  const fly = document.createElement('img');
  fly.className = 'goal-fly';
  fly.alt = '';
  fly.src = tokenImage(color, save.settings.colorblind);
  $('screen-game').appendChild(fly);
  const duration = save.settings.fastAnimations ? 170 : 280;
  const started = performance.now();
  const frame = (now: number): void => {
    const t = Math.min(1, (now - started) / duration);
    const k = 1 - Math.pow(1 - t, 3);
    const px = x + (tx - x) * k;
    const py = y + (ty - y) * k - Math.sin(t * Math.PI) * 34;
    const scale = 1 - 0.28 * k;
    fly.style.transform = `translate3d(${px}px, ${py}px, 0) translate(-50%, -50%) scale(${scale})`;
    fly.style.opacity = String(1 - 0.2 * k);
    if (t < 1) requestAnimationFrame(frame);
    else fly.remove();
  };
  requestAnimationFrame(frame);
}

/** Guarantees a visible flight for every goal colour collected by a move. */
function ensureGoalFlights(s: Session, result: MoveResult): void {
  if (save.settings.reduceMotion) return;
  const host = document.getElementById('board');
  if (!host) return;
  const rect = host.getBoundingClientRect();
  for (const g of s.level.goals) {
    if (g.type !== 'collect' || flownGoalColors.has(g.color)) continue;
    if ((result.collected[g.color] ?? 0) <= 0) continue;
    flyTokenToGoal(g.color, rect.left + rect.width / 2, rect.top + rect.height * 0.45);
  }
}

function goalIcon(goal: LevelGoal): string {
  switch (goal.type) {
    case 'collect':
      return `<img class="goal-token" alt="" width="20" height="20" src="${tokenImage(goal.color, save.settings.colorblind)}">`;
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
    case 'rescue':
      return '<span class="goal-icon goal-icon-rescue" aria-hidden="true">🪞</span>';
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
    case 'rescue':
      return 'Спасти существо';
  }
}

function scheduleHint(): void {
  if (hintTimer !== null) clearTimeout(hintTimer);
  hintTimer = window.setTimeout(() => {
    hintTimer = null;
    if (!session || !canAct(session.state) || !view) return;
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

function clearBufferedMove(): void {
  bufferedMove = null;
}

/** Выход из прицеливания молотом: сбрасывает и фазу партии, и ожидание клетки. */
function cancelAim(s: Session): void {
  if (!hammerPick && s.state.phase !== 'aiming') return;
  hammerPick = false;
  view?.cancelPick();
  s.state = stopAim(s.state);
}

/** Runs the one buffered player move once the current animation has settled. */
function flushBufferedMove(): void {
  const s = session;
  const next = bufferedMove;
  bufferedMove = null;
  if (!next || !s || next.session !== s || !canAct(s.state)) return;
  if (s.duel && s.duel.turn !== 'player') return;
  void handleSwap(next.a, next.b);
}

async function handleSwap(a: Pos, b: Pos): Promise<void> {
  const s = session;
  if (!s || isPaused(s.state) || isFinished(s.state) || !view) return;
  if (isBusy(s.state) || (s.duel && s.duel.turn !== 'player')) {
    // Не ставим второй тап в очередь: на телефоне это часто случайное двойное
    // касание, которое иначе превращается в неожиданный следующий ход.
    clearBufferedMove();
    return;
  }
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

  cancelAim(s);
  s.state = enterMove(s.state);
  cancelHint();
  view.clearFusionPreview();
  audio.playSwap();

  const valid = board.isValidSwap(a, b);
  if (!valid) {
    await view.animateSwap(a, b, false);
    audio.playInvalid();
    s.state = settleAction(s.state);
    syncActionControls();
    scheduleHint();
    flushBufferedMove();
    return;
  }

  const result = board.applySwap(a, b);
  if (!result) {
    await view.animateSwap(a, b, false);
    s.state = settleAction(s.state);
    syncActionControls();
    scheduleHint();
    flushBufferedMove();
    return;
  }

  // The board already changed; the view plays swap + clear + fall steps.
  await view.animateSwap(a, b, true);
  s.state = enterCascade(s.state);
  flownGoalColors = new Set();
  await view.animateResult(result, (n) => {
    if (n >= 2) toast(`Каскад ×${n}!`);
  });
  await resolvePlayerAction(s, result);
}

/** Двойное касание по бонусу: запуск на месте, ход тратится как обычно. */
async function handleActivateBonus(pos: Pos): Promise<void> {
  const s = session;
  const v = view;
  if (!s || !v || !canAct(s.state)) return;
  if (s.duel && s.duel.turn !== 'player') return;
  const board = s.board;
  const tile = board.get(pos.r, pos.c);
  if (!tile || tile.special === 'none') return;
  if (board.isLockedTile(pos.r, pos.c)) {
    audio.playInvalid();
    toast('Бонус скован — сначала освободи клетку');
    return;
  }
  cancelAim(s);
  cancelHint();
  v.clearFusionPreview();
  // Вестник Эфира (этап 3): цель выбирает игрок — касанием по клетке 3×3.
  // Повторное касание по самому вестнику отменяет выбор (цель подберётся автоматически).
  let dragonTarget: Pos | undefined;
  if (tile.special === 'dragon') {
    dragonTarget = await new Promise<Pos | undefined>((resolve) => {
      toast('Вестник: коснись клетки-цели');
      let settled = false;
      const finish = (target: Pos | undefined): void => {
        if (settled) return;
        settled = true;
        resolve(target);
      };
      v.pickCellOnce((targetPos) => {
        if (targetPos.r === pos.r && targetPos.c === pos.c) finish(undefined);
        else finish(targetPos);
      });
      // Если сессия сменилась, пока ждали цель, — отменяем молча.
      setTimeout(() => { if (session !== s) finish(undefined); }, 30000);
    });
    if (session !== s) return;
  }
  audio.playSpecial(tile.special);
  const result = board.activateBonus(pos.r, pos.c, dragonTarget);
  if (!result) {
    audio.playInvalid();
    syncActionControls();
    scheduleHint();
    return;
  }
  s.state = enterCascade(s.state);
  flownGoalColors = new Set();
  await v.animateResult(result, (n) => {
    if (n >= 2) toast(`Каскад ×${n}!`);
  });
  if (session !== s) return;
  await resolvePlayerAction(s, result);
}

/** Общая часть хода после анимации: расход хода, цели, энергия, дуэли и босс. */
async function resolvePlayerAction(s: Session, result: MoveResult): Promise<void> {
  if (s.timeTrial && s.level.timeTrial) { const bonus = timeBonusForMove(result, s.level.timeTrial.timeBonuses); if (bonus) s.timeTrial = addTimeTrialBonus(s.timeTrial, bonus, s.level.timeTrial.capSeconds); }
  ensureGoalFlights(s, result);
  if ((result.mirrored ?? 0) > 0) toast(`Отражённый ход ×${result.mirrored}`);
  sparkReact(result.cascades >= 2 ? 'cheer' : 'move');

  s.movesLeft = Math.max(0, s.movesLeft - 1);
  s.movesUsed++;
  const progressBefore = snapshotProgress(s.progress);
  addResultToProgress(s.progress, result);
  applyBoardGoalMeta(s);
  if (s.route) {
    const routeEvent = advanceCloudRoute(s.route, s.level.layout, result);
    if (routeEvent.destroyedPath !== null) toast(`Ветер разрушил маршрут ${routeEvent.destroyedPath + 1}`);
    if (routeEvent.restoredPath !== null) toast(`Маршрут ${routeEvent.restoredPath + 1} восстановлен`);
    if (routeEvent.encounterId) {
      const encounter = s.level.layout?.cloudRoute?.encounters?.find((item) => item.id === routeEvent.encounterId);
      if (encounter) toast(`${encounter.resident}: ${encounter.hint}`);
    }
  }
  if (s.research) {
    const researchEvent = advanceResearch(s.level, s.research, result);
    if (researchEvent.reason) toast(researchEvent.reason);
    if (researchEvent.safePoint !== null) toast(`Безопасная точка ${researchEvent.safePoint + 1} сохранена.`);
    if (researchEvent.elevator !== null) toast(`Кристальный лифт ${researchEvent.elevator + 1} активирован.`);
  }
  s.score += result.points;
  s.lastActionAt = performance.now();
  addEnergy(s, result, goalStepsFor(s, progressBefore));
  addFusionFromResult(s, result);
  handleReflectionResult(s, result, true);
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
    s.state = settleAction(s.state);
    syncActionControls();
    scheduleHint();
    flushBufferedMove();
    void commitResumeSnapshot(s);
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
  s.state = settleAction(s.state);
  syncActionControls();
  scheduleHint();
  flushBufferedMove();
  void commitResumeSnapshot(s);
}

/** Ход соперника в дуэли: тот же жадный бот, но со своим характером и весами. */
async function botTurn(s: Session): Promise<void> {
  const d = s.duel;
  const v = view;
  if (!d || !v) {
    s.state = settleAction(s.state);
    syncActionControls();
    void commitResumeSnapshot(s);
    return;
  }
  d.turn = 'opponent';
  s.state = enterMove(s.state);
  updateDuelBar();
  await delay(save.settings.reduceMotion ? 140 : Math.round(620 / (save.settings.fastAnimations ? 1.6 : 1)));
  if (session !== s || isFinished(s.state)) return;

  const move = pickBotMove(s.board, d.botRng, d.opponent.skill, botWeightsFor(d.opponent));
  if (move) {
    const result = s.board.applySwap(move.a, move.b);
    if (result) {
      await v.animateSwap(move.a, move.b, true);
      if (session !== s || isFinished(s.state)) return;
      s.state = enterCascade(s.state);
      await v.animateResult(result, (n) => {
        if (n >= 2) toast(`Соперник собрал каскад ×${n}`);
      });
      if (session !== s || isFinished(s.state)) return;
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
  s.state = settleAction(s.state);
  syncActionControls();
  scheduleHint();
  flushBufferedMove();
  void commitResumeSnapshot(s);
}

function applyBossDamage(result: MoveResult): void {
  const s = session;
  if (!s || !s.boss) return;
  const b = s.boss;
  const dmg = bossDamage(result);
  if (dmg <= 0) return;
  b.hp = Math.max(0, b.hp - dmg);
  b.damage += dmg;
  const newPhase = bossPhaseIndex(b.def, b.hp);
  if (newPhase > b.phase) {
    for (let p = b.phase + 1; p <= newPhase; p++) {
      b.phase = p;
      const event = applyBossPhaseEvent(s.board, b.def, p);
      if (event) {
        toast(`${b.def.name} ${event.text}!`);
        audio.playSpecial(event.event === 'heart' ? 'dragon' : 'bomb');
        view?.refreshBoard();
        if (event.event === 'heart') sparkReact('cheer');
      }
    }
  }
  if (bossHeartActive(b.def, b.phase) && !bossHeartCleansed(s.board) && b.hp <= 0) {
    b.hp = 1;
  }
  const bar = $('boss-bar');
  bar.classList.remove('hit');
  void bar.offsetWidth;
  bar.classList.add('hit');
}

async function bossCounterAttack(s: Session): Promise<void> {
  const b = s.boss;
  if (!b || b.hp <= 0 || s.movesLeft <= 0) return;
  if (s.movesUsed % b.def.attackEvery !== 0) return;
  const attack = bossAttack(s.board, b.def, bossPhaseAt(b.def, b.phase).attack);
  if (!attack) return;
  b.attacks++;
  toast(`${b.def.name} ${attack.text}!`);
  audio.playSpecial('bomb');
  view?.refreshBoard();
  await delay(save.settings.reduceMotion ? 80 : Math.round(460 / (save.settings.fastAnimations ? 1.6 : 1)));
}

/** Переводит партию в результат и закрывает паузу, чтобы она не перекрыла итог. */
function markSessionResult(s: Session): void {
  if (hammerPick) {
    hammerPick = false;
    view?.cancelPick();
  }
  s.state = finishSession(s.state);
  save.resume = null;
  closeOverlay('modal-pause');
  clearBufferedMove();
  cancelHint();
}

async function finishDuel(): Promise<void> {
  const s = session;
  if (!s || !s.duel || isFinished(s.state)) return;
  markSessionResult(s);
  const d = s.duel;
  d.turn = 'over';
  updateDuelBar();

  const result = applyDuelOutcome(save, d.opponent, s.score, d.opponentScore);
  const notes: string[] = [];
  if (result.promoted) notes.push(`Новая лига: ${result.league.name}!`);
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
  lastDuelInfo = {
    opponent: d.opponent,
    playerScore: s.score,
    opponentScore: d.opponentScore,
    result,
    notes,
  };
  await commitOutcomeSave();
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
  ratingEl.innerHTML = `Рейтинг ${sign}${info.result.ratingDelta} → ${info.result.rating} · ${leagueIcon(info.result.league.tier, 18)} ${escapeHtml(info.result.league.name)}`;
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
  if (!s || !s.boss || isFinished(s.state)) return;
  markSessionResult(s);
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
      if (def.id === ROOT_GUARDIAN_BOSS_ID) {
        if (recordMemory(save.album, 'meet-guardian', localDayKey())) {
          notes.push('🌳 Корнестраж освобождён и снова охраняет мыс — воспоминание в альбоме!');
        } else {
          notes.push('🌳 Корнестраж освобождён и снова охраняет мыс!');
        }
      } else {
        notes.push('Босс острова побеждён!');
      }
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
  lastBossInfo = { boss: def, won, first, damage: b.damage, rewardLine, notes };
  await commitOutcomeSave();
  showBossResult();
}

function showBossResult(): void {
  const info = lastBossInfo;
  if (!info) return;
  const title = $('boss-result-title');
  title.textContent = info.won
    ? info.boss.id === ROOT_GUARDIAN_BOSS_ID
      ? 'Страж освобождён!'
      : 'Босс повержен!'
    : 'Босс устоял';
  title.classList.toggle('lose', !info.won);
  $('boss-result-icon').innerHTML = bossEmblemMarkup(info.boss, 'boss-result-portrait', 64);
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
  return goalsComplete(s.level.goals, s.progress) && researchComplete(s.level, s.research);
}

async function finishLevel(won: boolean): Promise<void> {
  const s = session;
  if (!s || isFinished(s.state) || s.duel || s.boss) return;
  markSessionResult(s);

  const level = s.level;

  // Remaining moves turn into bonus points before stars are computed.
  let bonus = 0;
  if (won && s.movesLeft > 0) {
    bonus = s.movesLeft * 120;
    s.score += bonus;
    updateHud();
  }

  const stars = computeStars(level.id, s.score, won, s.movesLeft);
  lastOutcome = applyLevelOutcome(save, won, stars, sparkCoinBonusPct(currentSparkStage()));
  lastWinNotes = [];
  let completed: QuestItemState[] = [];
  if (won) {
    save.stats.wins++;
    save.stats.totalScore += s.score;
    const key = String(level.id);
    save.progress.stars[key] = Math.max(save.progress.stars[key] ?? 0, stars);
    save.progress.best[key] = Math.max(save.progress.best[key] ?? 0, s.score);
    if (level.id >= save.progress.unlocked) {
      const beforeUnlock = save.progress.unlocked;
      save.progress.unlocked = Math.min(LEVELS.length + 1, level.id + 1);
      const crossed = (threshold: number, label: string): void => {
        if (beforeUnlock < threshold && save.progress.unlocked >= threshold) lastWinNotes.push(`🔓 Открыто: ${label}`);
      };
      crossed(WHEEL_UNLOCK_LEVEL, 'Колесо ветров на экране наград');
      crossed(DAILY_UNLOCK_LEVEL, 'Дары рассвета');
      crossed(QUESTS_UNLOCK_LEVEL, 'Поручения хранителя и Кладовая острова');
      crossed(BOOSTER_UNLOCK_LEVEL.hammer, 'Световой резец (дар Искры)');
      crossed(BOOSTER_UNLOCK_LEVEL.shuffle, 'Ветер перемен (дар Искры)');
      crossed(BOOSTER_UNLOCK_LEVEL.moves, 'Часы Эфира (дар Искры)');
      crossed(BOOSTER_UNLOCK_LEVEL.starter, 'Семя звезды (дар Искры)');
    }
    completed = addQuestProgress(save, 'win', 1);
    const sparkResult = addSparkXp(save, sparkXpForWin(stars));
    if (sparkResult.stageUp) lastWinNotes.push(`🐉 Искра выросла: ${sparkResult.stageUp.name}!`);
    lastMastery = recordMasteryResult(save.mastery, level.id, {
      won: true,
      combos: s.progress.combos,
      boostersUsed: s.boostersUsed,
      perfect: stars === 3,
      artifacts: s.progress.dropped,
      obstacles: s.progress.cleared,
    });
    for (const medalId of lastMastery) {
      const medal = MASTERY_GOALS.find((goal) => goal.id === medalId);
      if (medal) lastWinNotes.push(`🏅 Получена необязательная награда: ${medal.medal}`);
    }
    const eventDay = localDayKey();
    const eventPts = addEventPoints(save, eventDay, eventPointsForLevel(stars));
    if (eventPts > 0) lastWinNotes.push(`🎉 Событие «${activeSeason(eventDay).name}»: +${eventPts} очков`);
    lastWinNotes.push(...collectUnlocks());
  } else {
    save.stats.losses++;
  }

  // All rewards, stars, unlocks and stats are saved before any celebration.
  await commitOutcomeSave();

  if (won) {
    if (bonus > 0) {
      toast(`Оставшиеся ходы: +${bonus} очков!`);
    }
    // Победа всегда получает отдельную короткую кульминацию, даже если ходов
    // не осталось: салют не должен зависеть от размера бонуса к счёту.
    view?.celebrate();
    sparkReact('win');
    await waitForSalute(1000);
    applySparkCosmetics();
    audio.playWin();
    if (completed.length > 0) {
      const q = completed[0]!;
      window.setTimeout(() => toast(`Задание выполнено: ${questTitle(q.kind, q.target)}`), 700);
    }
  } else {
    audio.playLose();
  }

  const afterScene = won ? firstUnseenScene(save.story.seen, level.id, 'after') : null;
  if (afterScene) {
    await new Promise<void>((resolve) => {
      playStoryScene(afterScene, resolve);
    });
  }
  await showResult(won, stars);
}

/** Saves the finished level result in one go; offers a retry if storage fails. */
async function commitOutcomeSave(): Promise<void> {
  clearScheduledSave();
  const saved = await persistSave(save);
  if (saved) return;
  $('save-retry-text').textContent = 'Не удалось записать результат. Проверь свободное место и попробуй ещё раз.';
  openOverlay('modal-save-retry');
  await new Promise<void>((resolve) => {
    saveRetryResolve = resolve;
  });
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

/** Winner's fireworks can be watched or skipped with one tap. */
async function waitForSalute(ms: number): Promise<void> {
  const btn = $<HTMLButtonElement>('skip-salute');
  if (save.settings.reduceMotion || ms <= 0) {
    btn.hidden = true;
    return;
  }
  btn.hidden = false;
  const wait = Math.round(ms / (save.settings.fastAnimations ? 1.6 : 1));
  await new Promise<void>((resolve) => {
    let done = false;
    let timer = 0;
    const finish = (): void => {
      if (done) return;
      done = true;
      window.clearTimeout(timer);
      btn.removeEventListener('click', finish);
      btn.hidden = true;
      resolve();
    };
    timer = window.setTimeout(finish, wait);
    btn.addEventListener('click', finish);
  });
}

async function showResult(won: boolean, stars: number): Promise<void> {
  const s = session;
  const level = s?.level;
  if (!s || !level) return;

  const resultSheet = document.querySelector<HTMLElement>('#modal-result .result-sheet');
  resultSheet?.classList.toggle('win', won);
  resultSheet?.classList.toggle('loss', !won);
  resultSheet?.setAttribute('aria-label', won ? 'Результат: победа' : 'Результат: поражение');
  $('result-title').textContent = won
    ? level.id === 60
      ? 'Сердце порогов бьётся!'
      : level.id === 30
        ? 'Остров сияет!'
        : 'Победа!'
    : 'Ход завершён';
  $('result-title').classList.toggle('lose', !won);
  const keeper = keeperById(save.journal.keeper) ?? KEEPERS[0]!;
  const reaction = $('result-reaction');
  reaction.innerHTML = `<span class="keeper-reaction-portrait ${won ? 'happy' : 'sad'}" aria-hidden="true">${keeperPortraitSvg(keeper.id, won ? 'happy' : 'sad')}</span><span><b>${escapeHtml(keeper.name)}</b>: «${escapeHtml(keeperReaction(keeper, won ? 'win' : 'loss', save.stats.wins + save.stats.losses))}»</span>`;
  reaction.classList.toggle('loss', !won);
  $('result-score').textContent = `${s.score} очков`;
  const starsEl = $('result-stars');
  starsEl.innerHTML = '';
  for (let i = 0; i < 3; i++) {
    const span = document.createElement('span');
    span.textContent = '★';
    span.className = i < stars ? 'on' : 'off';
    if (i < stars && won) {
      const starDelay = save.settings.reduceMotion ? 0 : Math.round((180 + i * 220) / (save.settings.fastAnimations ? 1.6 : 1));
      window.setTimeout(() => {
        audio.playStar(i);
        span.classList.add('pop');
      }, starDelay);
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

  const masteryEl = $('result-mastery');
  masteryEl.replaceChildren();
  const heading = document.createElement('h3');
  heading.className = 'mastery-heading';
  heading.textContent = 'ЛЕТОПИСЬ ХРАНИТЕЛЯ · НЕОБЯЗАТЕЛЬНО';
  masteryEl.appendChild(heading);
  for (const goal of MASTERY_GOALS) {
    const earnedBefore = hasMasteryMedal(save.mastery, level.id, goal.id);
    const earnedNow = lastMastery.includes(goal.id);
    const row = document.createElement('div');
    row.className = `mastery-row${earnedBefore ? ' earned' : ''}`;
    const icon = document.createElement('span');
    icon.className = 'mastery-icon';
    icon.textContent = goal.icon;
    const copy = document.createElement('span');
    copy.className = 'mastery-copy';
    const title = document.createElement('strong');
    title.textContent = goal.title;
    const description = document.createElement('small');
    description.textContent = goal.description;
    copy.append(title, description);
    const status = document.createElement('span');
    status.className = 'mastery-status';
    status.textContent = earnedNow ? 'Новая печать!' : earnedBefore ? 'Уже в летописи' : won ? 'Не выполнено' : 'Попробуй';
    row.append(icon, copy, status);
    masteryEl.appendChild(row);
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

  const restoreInfo = $('result-restoration');
  const restoreButton = $<HTMLButtonElement>('result-map');
  const upcomingBuilding = won ? nextBuilding(save, level.island) : null;
  const restorationReady = !!upcomingBuilding && availableStars(save) >= upcomingBuilding.cost;
  if (won && upcomingBuilding) {
    const free = availableStars(save);
    restoreInfo.textContent = restorationReady
      ? `⭐ Свободных звёзд: ${free}. Их хватит на «${upcomingBuilding.name}» — победа уже приблизила остров к восстановлению.`
      : `⭐ Свободных звёзд: ${free}. Следующая постройка «${upcomingBuilding.name}» стоит ${upcomingBuilding.cost} — осталось собрать ещё ${upcomingBuilding.cost - free}.`;
    restoreButton.textContent = restorationReady ? 'К карте · восстановить постройку' : 'К карте · к восстановлению';
  } else if (won) {
    restoreInfo.textContent = '✨ На этом острове все постройки уже восстановлены. Звёзды помогут оживить следующий остров.';
    restoreButton.textContent = 'К карте';
  } else {
    restoreInfo.textContent = '';
    restoreButton.textContent = 'К карте';
  }

  const retry = $<HTMLButtonElement>('result-retry');
  retry.textContent = won ? 'Заново' : 'Ещё раз';
  const next = $<HTMLButtonElement>('result-next');
  const hasNext = level.id < LEVELS.length;
  next.style.display = won && hasNext ? '' : 'none';
  next.onclick = () => {
    audio.playUi();
    closeOverlay('modal-result');
    if (hasNext) requestLevelStart(level.id + 1);
  };
  retry.onclick = () => {
    audio.playUi();
    closeOverlay('modal-result');
    session = null;
    requestLevelStart(level.id);
  };
  restoreButton.onclick = () => {
    audio.playUi();
    closeOverlay('modal-result');
    session = null;
    showScreen('map');
    // showScreen сбрасывает карту к текущему острову прогресса — возвращаем остров только что пройденного уровня.
    mapIsland = level.island;
    renderMap();
    if (restorationReady) openRestore(level.island);
  };

  openOverlay('modal-result');
}

function openRulesBook(): void {
  rulesPages = buildRulePages(
    Math.min(LEVELS.length, save.progress.unlocked),
    LEVELS,
    save.progress.unlocked > LEVELS_PER_ISLAND || save.bosses.defeated.length > 0,
  );
  if (rulesPages.length === 0) return;
  rulesIndex = 0;
  closeOverlay('modal-pause');
  renderRulesPage();
  openOverlay('modal-rules');
}

function renderRulesPage(): void {
  const page = rulesPages[rulesIndex];
  if (!page) return;
  $('rules-count').textContent = `Страница ${rulesIndex + 1} из ${rulesPages.length}`;
  $('rules-page-title').textContent = page.title;
  $('rules-text').textContent = page.text;
  $('rules-art').innerHTML = page.art;
  const prev = $<HTMLButtonElement>('rules-prev');
  const next = $<HTMLButtonElement>('rules-next');
  prev.disabled = rulesIndex <= 0;
  next.textContent = rulesIndex >= rulesPages.length - 1 ? 'К паузе' : 'Дальше';
  next.setAttribute('aria-label', rulesIndex >= rulesPages.length - 1 ? 'Закрыть книгу и вернуться к паузе' : 'Следующая страница');
  const dots = $('rules-dots');
  dots.innerHTML = '';
  for (let i = 0; i < rulesPages.length; i++) {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.className = `rules-dot${i === rulesIndex ? ' active' : ''}`;
    dot.setAttribute('aria-label', `Страница ${i + 1}: ${rulesPages[i]!.title}`);
    dot.setAttribute('aria-current', i === rulesIndex ? 'true' : 'false');
    dot.addEventListener('click', () => {
      audio.unlock();
      audio.playUi();
      rulesIndex = i;
      renderRulesPage();
    });
    dots.appendChild(dot);
  }
}

function closeRulesBook(): void {
  closeOverlay('modal-rules');
  if (session && !isFinished(session.state)) openOverlay('modal-pause');
}

const TUTORIAL_MARKER = 'tutorial:core-v1';

function tutorialSeen(): boolean {
  return save.story.seen.includes(TUTORIAL_MARKER);
}

function finishTutorial(): void {
  if (!tutorialSeen()) {
    save.story.seen.push(TUTORIAL_MARKER);
    scheduleSave();
  }
  closeOverlay('modal-help');
  if (session && isPaused(session.state)) openOverlay('modal-pause');
}

function openFirstRunTutorial(): void {
  if (!session || session.levelId !== 1 || tutorialSeen()) return;
  pauseGame();
  const subtitle = document.getElementById('help-subtitle');
  if (subtitle) subtitle.textContent = 'Короткое обучение перед первым ходом. Его можно пропустить, а правила всегда доступны из паузы.';
  openOverlay('modal-help');
}

function pauseGame(): void {
  if (!session || isFinished(session.state)) {
    const skip = document.getElementById('skip-salute') as HTMLButtonElement | null;
    if (session && isFinished(session.state) && skip && !skip.hidden) {
      skip.click();
      return;
    }
    showScreen(session?.duel ? 'duel' : 'map');
    return;
  }
  if (isPaused(session.state)) return;
  // Пауза запоминает, шёл ли ход или каскад: выйти или начать заново можно
  // будет только после окончания анимации, а результат закроет паузу сам.
  cancelAim(session);
  session.state = pauseSession(session.state);
  if (session.timeTrial) session.timeTrial.paused = true;
  syncActionControls();
  cancelHint();
  $('pause-map').textContent = session.duel ? 'Выйти из дуэли' : 'Выйти к карте';
  openOverlay('modal-pause');
}

function resumeGame(): void {
  closeOverlay('modal-pause');
  if (session && !isFinished(session.state)) {
    session.state = resumeSession(session.state);
    if (session.timeTrial) { session.timeTrial.paused = false; lastTimeTrialTick = performance.now(); }
    syncActionControls();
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
}

function useMovesBooster(): void {
  const s = session;
  if (!s || !canAct(s.state) || save.wallet.moves <= 0) return;
  save.wallet.moves--;
  s.boostersUsed++;
  s.movesLeft += 5;
  s.lastActionAt = performance.now();
  audio.playSpecial('dragon');
  toast('+5 ходов!');
  addQuestProgress(save, 'boosters', 1);
  updateHud();
  void commitResumeSnapshot(s);
}

async function useShuffleBooster(): Promise<void> {
  const s = session;
  const v = view;
  if (!s || !v || !canAct(s.state) || save.wallet.shuffle <= 0) return;
  cancelAim(s);
  s.state = enterCascade(s.state);
  cancelHint();
  audio.playShuffle();
  updateHud();
  const result = s.board.reshuffleResult();
  await v.animateResult(result, () => {});
  if (session !== s) return;
  save.wallet.shuffle--;
  s.boostersUsed++;
  addQuestProgress(save, 'boosters', 1);
  s.state = settleAction(s.state);
  updateHud();
  void commitResumeSnapshot(s);
  scheduleHint();
  flushBufferedMove();
}

function useHammerBooster(): void {
  const s = session;
  const v = view;
  if (!s || !v || !canAct(s.state) || save.wallet.hammer <= 0) return;
  if (hammerPick) {
    cancelAim(s);
    syncActionControls();
    return;
  }
  s.state = startAim(s.state);
  hammerPick = true;
  v.pickCellOnce((pos) => {
    void applyHammerAt(pos);
  });
  audio.playUi();
  toast('Выбери клетку для светового резца');
  syncActionControls();
}

async function applyHammerAt(pos: Pos): Promise<void> {
  hammerPick = false;
  const s = session;
  const v = view;
  if (!s || !v || !canAct(s.state) || save.wallet.hammer <= 0) {
    if (s) s.state = stopAim(s.state);
    syncActionControls();
    return;
  }
  s.state = stopAim(s.state);
  const result = s.board.applyHammer(pos.r, pos.c);
  if (!result) {
    audio.playInvalid();
    toast('Сюда не ударить');
    syncActionControls();
    return;
  }
  s.state = enterCascade(s.state);
  cancelHint();
  syncActionControls();
  audio.playSpecial('bomb');
  await v.animateResult(result, (n) => {
    if (n >= 2) toast(`Каскад ×${n}!`);
  });
  if (session !== s) return;
  save.wallet.hammer--;
  s.boostersUsed++;
  sparkReact('move');
  const progressBefore = snapshotProgress(s.progress);
  addResultToProgress(s.progress, result);
  applyBoardGoalMeta(s);
  s.score += result.points;
  s.lastActionAt = performance.now();
  addEnergy(s, result, goalStepsFor(s, progressBefore));
  addFusionFromResult(s, result);
  handleReflectionResult(s, result, false);
  addQuestProgress(save, 'boosters', 1);
  trackMoveQuests(result);
  if (s.boss) applyBossDamage(result);
  updateHud();
  if (checkWin()) {
    if (s.boss) await finishBoss(true);
    else await finishLevel(true);
    return;
  }
  s.state = settleAction(s.state);
  syncActionControls();
  scheduleHint();
  flushBufferedMove();
  void commitResumeSnapshot(s);
}

function useStarterBooster(): void {
  const s = session;
  const v = view;
  if (!s || !v || !canAct(s.state) || save.wallet.starter <= 0) return;
  if (s.starterUsed || s.movesUsed > 0) {
    toast('Семя звезды доступно до первого хода');
    return;
  }
  const created = s.board.addStartingSpecial();
  if (!created) {
    toast('На поле нет свободных фишек');
    return;
  }
  save.wallet.starter--;
  s.boostersUsed++;
  s.starterUsed = true;
  v.applyCreatedSpecial(created.pos, created.special);
  toast(`Семя звезды: ${SPECIAL_LABELS[created.special] || 'бонус'}`);
  addQuestProgress(save, 'boosters', 1);
  updateHud();
  void commitResumeSnapshot(s);
}

// ------------------------------------------------------------------ rewards

const WHEEL_COLORS = ['#123a6d', '#0e7490', '#b8862b', '#e8dcc0', '#1d4e6e', '#2b7a9e', '#8a6d2f', '#f2e8cf'];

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
  const ticketBtn = document.createElement('button');
  ticketBtn.className = 'reward-action';
  ticketBtn.disabled = save.resources.tickets < 1;
  ticketBtn.textContent = save.resources.tickets > 0 ? `🪶 Использовать билет ветра · +${EVENT_TICKET_POINTS} очков` : '🪶 Билеты ветра выдаются за вход и события';
  ticketBtn.addEventListener('click', () => {
    if (!boostEventWithTicket(save, today)) return;
    audio.playUi();
    toast(`Событие: +${EVENT_TICKET_POINTS} очков за билет ветра`);
    scheduleSave();
    rerenderRewards();
  });
  card.appendChild(ticketBtn);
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
  $('rewards-coins').textContent = `🪙 ${save.wallet.coins} · 💎 ${save.resources.crystals} · 🪶 ${save.resources.tickets}`;
  const body = $('rewards-body');
  body.innerHTML = '';
  const unlockedNow = save.progress.unlocked;
  const lockedCard = (title: string, level: number, text: string): HTMLElement => {
    const card = document.createElement('section');
    card.className = 'reward-card reward-locked';
    card.innerHTML = `<h3>🔒 ${title}</h3><p class="reward-sub">${text}</p><p class="reward-sub"><b>${unlockHint(level)}</b></p>`;
    return card;
  };

  const economyGuide = document.createElement('section');
  economyGuide.className = 'reward-card';
  economyGuide.innerHTML =
    `<h3>🧭 Ресурсы хранителя</h3>` +
    `<div class="quest-meta">✨ Искры — развитие Искры и её способности, не тратятся в уровнях.</div>` +
    `<div class="quest-meta">🪙 Монеты Эфира — дары Искры на складе хранителя; заработать можно за уровни, поручения, тёплый след и события.</div>` +
    `<div class="quest-meta">💎 Кристаллы света — только косметика: костюмы, фишки, рамки и декорации.</div>` +
    `<div class="quest-meta">🪶 Билеты ветра — необязательное ускорение сезонного события. Базовое прохождение бесплатно.</div>`;
  body.appendChild(economyGuide);

  // Сезонное событие
  body.appendChild(buildEventCard(today));

  // Серия побед
  const streakCard = document.createElement('section');
  streakCard.className = 'reward-card';
  streakCard.innerHTML =
    `<div class="reward-head"><h3>✨ Тёплый след Искры</h3><span class="streak-line">${save.streak.current} · рекорд ${save.streak.best}</span></div>` +
    `<p class="reward-sub">Иди по тёплому следу без поражений: с 3 побед подряд каждый уровень начинается с семени звезды, а на 3, 5 и 10 победах ждут награды.</p>`;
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
  daily.innerHTML = `<h3>🌅 Дары рассвета</h3><p class="reward-sub">Цикл из 7 дней восхода. Заходи каждый день — на седьмой рассвет ждёт Сердце рассвета.</p><div class="daily-grid">${cells}</div>`;
  const dailyBtn = document.createElement('button');
  dailyBtn.className = 'reward-action';
  dailyBtn.disabled = !isDailyUnlocked(unlockedNow) || !canClaimDaily;
  dailyBtn.textContent = !isDailyUnlocked(unlockedNow) ? unlockHint(DAILY_UNLOCK_LEVEL) : canClaimDaily ? `Забрать дар дня ${todayIdx}` : 'Сегодня уже получено — приходи завтра';
  dailyBtn.addEventListener('click', () => {
    audio.unlock();
    const reward = claimDaily(save, today, save.progress.unlocked);
    if (!reward) return;
    audio.playWin();
    toast(`Дар рассвета: ${rewardText(reward)}`);
    scheduleSave();
    rerenderRewards();
  });
  daily.appendChild(dailyBtn);
  body.appendChild(isDailyUnlocked(unlockedNow) ? daily : lockedCard('Дары рассвета', DAILY_UNLOCK_LEVEL, 'Ежедневный восход подарков хранителя откроется после первого острова.'));

  // Колесо удачи
  const wheel = document.createElement('section');
  wheel.className = 'reward-card';
  const canSpin = isWheelUnlocked(unlockedNow) && wheelClaimable(save, today) && !wheelBusy;
  const wheelLabels = WHEEL_SLICES.map((slice, i) => {
    const angle = i * (360 / WHEEL_SLICES.length) + 360 / WHEEL_SLICES.length / 2;
    return `<span class="wheel-label" style="transform: rotate(${angle.toFixed(1)}deg) translateY(-62px) rotate(${(-angle).toFixed(1)}deg)">${escapeHtml(slice.short)}</span>`;
  }).join('');
  wheel.innerHTML =
    `<h3>🧭 Колесо ветров</h3><p class="reward-sub">Ежедневный бесплатный поворот небесного компаса. 16 секторов: монеты, кристаллы света, дары Искры, билеты ветра и Сердце рассвета.</p>` +
    `<div class="wheel-wrap"><div class="wheel-pointer" aria-hidden="true"></div><div class="wheel-disc wind-wheel" id="wheel-disc" style="background:${wheelGradient()}; transform: rotate(${wheelRotation}deg)">${wheelLabels}<span class="wheel-core" aria-hidden="true">✦</span></div><div class="wheel-result" id="wheel-result">${wheelClaimable(save, today) ? 'Крути колесо ветров!' : 'Сегодня колесо уже крутили — ждём завтра'}</div></div>`;
  const spinBtn = document.createElement('button');
  spinBtn.className = 'reward-action';
  spinBtn.id = 'wheel-spin';
  spinBtn.disabled = !canSpin;
  spinBtn.textContent = !isWheelUnlocked(unlockedNow) ? unlockHint(WHEEL_UNLOCK_LEVEL) : canSpin ? 'Крутить колесо ветров' : 'Приходи завтра';
  spinBtn.addEventListener('click', () => spinWheelUi(today));
  wheel.appendChild(spinBtn);
  body.appendChild(isWheelUnlocked(unlockedNow) ? wheel : lockedCard('Колесо ветров', WHEEL_UNLOCK_LEVEL, 'Небесный компас ветров закрутится после первого острова.'));

  // Задания и недельный сундук
  const quests = document.createElement('section');
  quests.className = 'reward-card';
  quests.innerHTML = `<h3>📜 Поручения хранителя</h3><p class="reward-sub">Три поручения на сегодня. Прогресс сохраняется, даже если закрыть игру.</p>`;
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
      const claimed = claimQuest(save, q.id, save.progress.unlocked);
      if (!claimed) return;
      audio.playStar(1);
      toast(`Поручение выполнено: +${claimed.reward} монет`);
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
    ? 'Кладовая на этой неделе уже открыта!'
    : `Откроется на ${WEEKLY_CHEST_TARGET} заданиях (сейчас ${weeklyDone}).`;
  chest.innerHTML =
    `<div class="weekly-head"><span aria-hidden="true">🧰</span><span>Кладовая острова</span></div>` +
    `<p class="weekly-desc">Выполняй поручения хранителя — каждое приближает кладовую. ${chestDesc}<br>Награда: ${escapeHtml(rewardText(WEEKLY_CHEST_REWARD))}.</p>` +
    `<div class="quest-bar"><i style="width:${Math.round((weeklyDone / WEEKLY_CHEST_TARGET) * 100)}%"></i></div>`;
  const chestBtn = document.createElement('button');
  chestBtn.className = 'reward-action';
  chestBtn.disabled = !chestReady;
  chestBtn.textContent = save.quests.weekly.claimed
    ? 'Кладовая уже открыта'
    : chestReady
      ? 'Открыть кладовую'
      : `Прогресс ${weeklyDone}/${WEEKLY_CHEST_TARGET}`;
  chestBtn.addEventListener('click', () => {
    audio.unlock();
    if (!claimWeeklyChest(save, save.progress.unlocked)) return;
    const notes = collectUnlocks();
    audio.playWin();
    toast(`Кладовая: ${rewardText(WEEKLY_CHEST_REWARD)}${notes.length > 0 ? ` · ${notes[0]}` : ''}`);
    scheduleSave();
    rerenderRewards();
  });
  chest.appendChild(chestBtn);
  quests.appendChild(chest);
  body.appendChild(isQuestsUnlocked(unlockedNow) ? quests : lockedCard('Поручения хранителя', QUESTS_UNLOCK_LEVEL, 'Жители островов начнут давать поручения после первого острова.'));

  // Лавка бустеров
  const shop = document.createElement('section');
  shop.className = 'reward-card';
  shop.innerHTML = `<h3>⚒ Склад хранителя</h3><p class="reward-sub">Монеты Эфира дают уровни, поручения и дары рассвета. Никаких платных стен — всё покупается только за игровые монеты.</p>`;
  for (const def of BOOSTER_DEFS) {
    const boosterOpen = isBoosterUnlocked(def.kind, unlockedNow);
    const owned = save.wallet[def.kind];
    const row = document.createElement('div');
    row.className = 'shop-item';
    row.innerHTML =
      `<div class="shop-icon" aria-hidden="true">${def.icon}</div>` +
      `<div class="shop-main"><div class="shop-name">${boosterOpen ? `${escapeHtml(def.name)} · у тебя ${owned}` : `${escapeHtml(def.name)} 🔒`}</div><div class="shop-desc">${boosterOpen ? escapeHtml(def.description) : unlockHint(BOOSTER_UNLOCK_LEVEL[def.kind])}</div></div>`;
    const buy = document.createElement('button');
    buy.className = 'shop-buy';
    buy.disabled = !boosterOpen || save.wallet.coins < def.price;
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

  // Косметика: кристаллы тратятся только на внешний вид и не влияют на баланс уровней.
  const cosmetics = document.createElement('section');
  cosmetics.className = 'reward-card';
  cosmetics.innerHTML = `<h3>🎨 Коллекция хранителя</h3><p class="reward-sub">Кристаллы открывают только внешний вид: костюмы, фишки, рамки и декорации. Базовое прохождение не требует ресурсов.</p>`;
  for (const item of COSMETICS) {
    const owned = save.cosmetics.owned.includes(item.id);
    const equipped = save.cosmetics.equipped[item.kind] === item.id;
    const row = document.createElement('div');
    row.className = `shop-item${equipped ? ' selected' : ''}`;
    row.innerHTML = `<div class="shop-icon" aria-hidden="true">${item.icon}</div><div class="shop-main"><div class="shop-name">${escapeHtml(item.name)}${equipped ? ' · выбрано' : ''}</div><div class="shop-desc">${escapeHtml(item.description)} · ${item.kind}</div></div>`;
    const action = document.createElement('button');
    action.className = 'shop-buy';
    action.disabled = equipped || (!owned && save.resources.crystals < item.price);
    action.textContent = equipped ? 'Выбрано' : owned ? 'Надеть' : item.price === 0 ? 'Забрать' : `💎 ${item.price}`;
    action.setAttribute('aria-label', `${owned ? 'Надеть' : 'Открыть'} ${item.name}`);
    action.addEventListener('click', () => {
      audio.unlock();
      const ok = owned ? equipCosmetic(save.cosmetics, item.id) : !!buyCosmetic(save.cosmetics, { value: save.resources.crystals }, item.id);
      if (!ok) return;
      if (!owned) {
        // buyCosmetic использует объект-ссылку, поэтому явно сохраняем новый баланс.
        save.resources.crystals -= item.price;
        // Бесплатный starter уже находится в owned; ветка оставлена для ясности назначения цены.
      }
      audio.playUi();
      toast(owned ? `Выбрано: ${item.name}` : `Открыто: ${item.name}`);
      scheduleSave();
      rerenderRewards();
    });
    row.appendChild(action);
    cosmetics.appendChild(row);
  }
  body.appendChild(cosmetics);
}

function spinWheelUi(today: string): void {
  if (wheelBusy) return;
  const disc = document.getElementById('wheel-disc');
  const resultEl = $('wheel-result');
  if (!disc) return;
  const rng = createRng(hashSeed('wheel', today));
  const result = spinWheel(save, today, () => rng.next(), save.progress.unlocked);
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
      toast(`Колесо ветров: ${result.slice.title}!`);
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
  $('duel-rating-pill').innerHTML = `${leagueIcon(progress.league.tier, 16)} ${rating}`;

  const leagueCard = document.createElement('section');
  leagueCard.className = 'reward-card duel-league-card';
  const nextText = progress.next
    ? `До «${escapeHtml(progress.next.name)}»: ${progress.toNext} очк. рейтинга.`
    : 'Высшая лига — ты на вершине!';
  leagueCard.innerHTML =
    `<div class="duel-league-head"><span class="duel-league-icon" aria-hidden="true">${leagueIcon(progress.league.tier, 34)}</span>` +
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
    `<p class="reward-sub">Твои соперники в лиге — боты. Таблица обновляется каждую неделю; побеждай — и поднимешься выше.</p>`;
  const list = document.createElement('div');
  list.className = 'leader-list';
  board.entries.forEach((entry, index) => {
    const row = document.createElement('div');
    row.className = `leader-row${entry.isPlayer ? ' me' : ''}`;
    row.innerHTML =
      `<span class="leader-pos">${index + 1}</span>` +
      `<span class="leader-icon" aria-hidden="true">${entry.icon}</span>` +
      `<span class="leader-name">${escapeHtml(entry.name)}${entry.isPlayer ? '' : '<span class="bot-tag">бот</span>'}</span>` +
      `<span class="leader-rating">${entry.rating}</span>`;
    list.appendChild(row);
  });
  rankCard.appendChild(list);
  body.appendChild(rankCard);

  const oppCard = document.createElement('section');
  oppCard.className = 'reward-card';
  oppCard.innerHTML =
    `<h3>${gameIcon('bot', 20)} Соперники-боты</h3>` +
    `<p class="reward-sub">Каждый соперник — офлайн-бот со своим характером и силой. Дуэль идёт на общем поле: вы с ботом ходите по очереди, у каждого по ${DUEL_MOVES_PER_SIDE} ${movesWord(DUEL_MOVES_PER_SIDE)}. У кого больше очков — тот победил. Бустеры и резонанс в дуэли не используются.</p>`;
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
      `<div class="duelist-main"><div class="duelist-name">${escapeHtml(opp.name)}<span class="bot-tag">бот</span><span class="duelist-title">${escapeHtml(opp.title)}</span></div>` +
      `<div class="duelist-intro">${escapeHtml(opp.intro)}</div><div class="duelist-meta">${meta}</div></div>`;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'duelist-btn';
    btn.disabled = !unlocked;
    btn.textContent = unlocked ? 'Вызвать' : '🔒';
    btn.setAttribute('aria-label', unlocked ? `Вызвать бота на дуэль: ${opp.name}` : `${opp.name} — бот, откроется в лиге ${leagueName}`);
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
    `<h3>${gameIcon('trophy', 20)} Путь хранителя</h3>` +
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

// ------------------------------------------------------------------ inhabitant album

function formatMemoryDay(day: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return '';
  return `${day.slice(8, 10)}.${day.slice(5, 7)}.${day.slice(0, 4)}`;
}

function memoryIconHtml(info: AlbumMemoryEntry): string {
  if (info.iconKey) return `<span class="album-memory-icon" aria-hidden="true">${abilityIcon(info.iconKey, 17)}</span>`;
  return `<span class="album-memory-icon emoji" aria-hidden="true">${escapeHtml(info.emoji ?? '✦')}</span>`;
}

function renderAlbum(): void {
  const today = localDayKey();
  if (syncAlbum(save.album, save, today)) scheduleSave();
  $('album-pill').textContent = `${foxRescued(save) ? 1 : 0}/1`;
  const body = $('album-body');
  body.innerHTML = '';
  body.appendChild(buildResidentCard());
  body.appendChild(buildMemoryBookCard());
}

function buildResidentCard(): HTMLElement {
  const card = document.createElement('section');
  card.className = 'reward-card album-card album-resident';
  if (!foxRescued(save)) {
    card.innerHTML =
      `<h3>Обитатели мыса</h3>` +
      `<div class="album-locked-art" aria-hidden="true">${foxPhotoPlaceholderSvg()}</div>` +
      `<p class="reward-sub">Пока на мысе живёт только Искра. Спаси облачного лисёнка на десятом уровне — и он останется здесь навсегда.</p>`;
    return card;
  }
  card.innerHTML =
    `<h3>Обитатели мыса · 1</h3>` +
    `<p class="reward-sub">Облачный лисёнок остался жить на Изумрудном мысе. Это не обязанность: заглядывай, когда захочешь, — он всегда рад.</p>` +
    `<div class="album-habitat">` +
      `<div id="album-fox" class="album-fox" role="button" tabindex="0" aria-label="Погладить ${escapeHtml(save.album.name)}">${foxHabitatSvg()}</div>` +
      `<div class="album-mood" id="album-mood" aria-live="polite">${escapeHtml(save.album.name)} жмурится на солнце.</div>` +
    `</div>` +
    `<label class="album-name-field"><span>Имя лисёнка</span>` +
      `<input id="album-name" type="text" maxlength="${FOX_NAME_MAX}" value="${escapeHtml(save.album.name)}" autocomplete="off" spellcheck="false" />` +
    `</label>` +
    `<div class="album-actions">` +
      `<button id="album-pet" class="btn btn-ghost" type="button">Погладить</button>` +
      `<button id="album-photo-btn" class="btn btn-primary" type="button">${save.album.photo > 0 ? 'Сфотографировать ещё' : 'Сфотографировать'}</button>` +
    `</div>` +
    (save.album.photo > 0
      ? `<div class="album-photo-card">` +
        `<div id="album-photo-frame" class="album-photo-frame" role="img" aria-label="Фотография облачного лисёнка">${foxPhotoSvg(foxPhotoVariant(save.album))}</div>` +
        `<div class="album-photo-caption" id="album-photo-caption"></div>` +
        `</div>`
      : `<p class="album-photo-empty">Фотография появится здесь после первого снимка.</p>`);

  const fox = card.querySelector<HTMLElement>('#album-fox')!;
  const mood = card.querySelector<HTMLElement>('#album-mood')!;
  const nameInput = card.querySelector<HTMLInputElement>('#album-name')!;
  const photoCaption = card.querySelector<HTMLElement>('#album-photo-caption');
  const photoBtn = card.querySelector<HTMLButtonElement>('#album-photo-btn')!;
  const idleMood = (): string => `${save.album.name} жмурится на солнце.`;
  const clearPetTimer = (): void => {
    if (albumPetTimer !== null) {
      window.clearTimeout(albumPetTimer);
      albumPetTimer = null;
    }
  };
  const updateCaption = (): void => {
    if (photoCaption) {
      photoCaption.textContent = `${save.album.name} · снимок №${save.album.photo}`;
    }
    fox.setAttribute('aria-label', `Погладить ${save.album.name}`);
  };
  updateCaption();

  const petFox = (): void => {
    clearPetTimer();
    fox.classList.remove('fox-happy');
    void fox.offsetWidth;
    fox.classList.add('fox-happy');
    const lines = [
      `${save.album.name} жмурится от удовольствия.`,
      `${save.album.name} тихонько мурчит и виляет облачным хвостом.`,
      `${save.album.name} довольно тявкает — ему приятно.`,
    ];
    mood.textContent = lines[albumPetIndex % lines.length]!;
    albumPetIndex++;
    albumPetTimer = window.setTimeout(() => {
      albumPetTimer = null;
      fox.classList.remove('fox-happy');
      if (mood.isConnected) mood.textContent = idleMood();
    }, 1300);
  };
  fox.addEventListener('click', petFox);
  fox.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      petFox();
    }
  });
  card.querySelector<HTMLButtonElement>('#album-pet')!.addEventListener('click', () => {
    audio.unlock();
    petFox();
  });

  nameInput.addEventListener('input', () => {
    save.album.name = sanitizeFoxName(nameInput.value, save.album.name);
    updateCaption();
    scheduleSave();
  });
  const commitName = (): void => {
    save.album.name = sanitizeFoxName(nameInput.value);
    nameInput.value = save.album.name;
    updateCaption();
    scheduleSave();
  };
  nameInput.addEventListener('change', commitName);
  nameInput.addEventListener('blur', commitName);

  photoBtn.addEventListener('click', () => {
    audio.unlock();
    const shot = takeFoxPhoto(save.album);
    scheduleSave();
    audio.playStar(2);
    clearPetTimer();
    toast(`${save.album.name} позирует — снимок №${shot.photo} в альбоме!`);
    renderAlbum();
  });

  return card;
}

function buildMemoryBookCard(): HTMLElement {
  const card = document.createElement('section');
  card.className = 'reward-card album-card album-memories';
  const allEntries = albumMemoryEntries(save.album, 'all');
  const counts: Record<MemoryFilter, number> = { all: allEntries.length, meeting: 0, spell: 0, restore: 0 };
  for (const entry of allEntries) counts[entry.kind]++;
  const filters = MEMORY_FILTERS.map((filter) => {
    const active = albumFilter === filter;
    const title = filter === 'all' ? MEMORY_FILTER_TITLES.all : MEMORY_KIND_TITLES[filter as MemoryKind];
    return (
      `<button class="album-filter${active ? ' active' : ''}" type="button" data-filter="${filter}" aria-pressed="${active ? 'true' : 'false'}">` +
      `${escapeHtml(title)} <b>${counts[filter]}</b></button>`
    );
  }).join('');
  const entries = albumMemoryEntries(save.album, albumFilter);
  const rows =
    entries.length > 0
      ? entries
          .map((entry) => {
            const day = formatMemoryDay(entry.day);
            const kindLabel = entry.kind === 'meeting' ? 'Встреча в мире' : entry.kind === 'spell' ? 'Способность или комбо' : 'Постройка восстановлена';
            const kindIcon = entry.kind === 'meeting' ? '🧭' : entry.kind === 'spell' ? '✦' : '🏗️';
            return (
              `<div class="album-memory album-memory-${entry.kind}">` +
              memoryIconHtml(entry) +
              `<div class="album-memory-main">` +
              `<div class="album-memory-kind"><span>${kindIcon}</span>${kindLabel}</div>` +
              `<div class="album-memory-title">${escapeHtml(entry.title)}</div>` +
              `<div class="album-memory-text">${escapeHtml(entry.text)}</div>` +
              (day ? `<div class="album-memory-day">${escapeHtml(day)}</div>` : '') +
              `</div></div>`
            );
          })
          .join('')
      : `<p class="album-memory-empty">Пока здесь пусто. Встречи, заклинания и восстановленные постройки появятся в книге сами собой.</p>`;
  card.innerHTML =
    `<h3>Книга воспоминаний</h3>` +
    `<p class="reward-sub">Здесь сохраняются реальные моменты прохождения: кого ты встретил, какую способность или комбинацию применил и какие постройки восстановил на островах.</p>` +
    `<div class="album-filters" role="group" aria-label="Разделы книги воспоминаний">${filters}</div>` +
    `<div class="album-memory-list">${rows}</div>`;
  for (const btn of card.querySelectorAll<HTMLButtonElement>('.album-filter')) {
    btn.addEventListener('click', () => {
      audio.unlock();
      audio.playUi();
      albumFilter = (btn.dataset.filter as MemoryFilter) ?? 'all';
      renderAlbum();
    });
  }
  return card;
}

// ------------------------------------------------------------------ world journal

// ------------------------------------------------------------------ hall of keepers

function renderHall(): void {
  const body = $('hall-body');
  const pill = $('hall-pill');
  const unlocked = unlockedKeepersFor(save);
  const unlockedIds: string[] = unlocked.map((keeper) => keeper.id);
  const nextOpened = [...new Set([...save.journal.openedKeepers, ...unlockedIds])];
  if (nextOpened.length !== save.journal.openedKeepers.length) {
    save.journal.openedKeepers = nextOpened;
    scheduleSave();
  }
  if (!keeperById(save.journal.keeper) || !unlockedIds.includes(save.journal.keeper)) {
    save.journal.keeper = unlocked[0]?.id ?? DEFAULT_KEEPER;
    scheduleSave();
  }
  const active = keeperById(save.journal.keeper) ?? KEEPERS[0]!;
  pill.textContent = `${unlocked.length}/${KEEPERS.length}`;
  const trust = keeperTrustLevel(active.id, save.journal.readKeeperStories);
  if ((save.journal.keeperTrust[active.id] ?? 0) < trust) {
    save.journal.keeperTrust[active.id] = trust;
    scheduleSave();
  }
  const trustDots = Array.from({ length: 4 }, (_, index) => `<span class="trust-dot${index < trust ? ' filled' : ''}" aria-hidden="true"></span>`).join('');
  const abilityText = trust >= 3 ? `${active.ability.description} На доверии 3 способность получает усиленный эффект.` : active.ability.description;
  body.innerHTML = '';

  const keepersCard = document.createElement('section');
  keepersCard.className = 'reward-card journal-card';
  keepersCard.innerHTML =
    `<h3>Хранители Эфира</h3>` +
    `<p class="reward-sub">Выберите спутника: его голос будет вести подсказки, а способность поможет в пути. Выбор не ограничивает прохождение уровней.</p>` +
    `<div class="keeper-grid">${KEEPERS.map((keeper) => {
      const isOpen = unlockedIds.includes(keeper.id);
      const isActive = keeper.id === active.id;
      return `<button class="keeper-card${isActive ? ' active' : ''}${isOpen ? '' : ' locked'}" type="button" data-hall-keeper="${keeper.id}" ${isOpen ? '' : 'disabled'}>` +
        `<span class="keeper-card-portrait" aria-hidden="true">${keeperPortraitSvg(keeper.id, isActive ? 'talk' : 'idle')}</span><b>${escapeHtml(keeper.name)}</b>` +
        `<small>${escapeHtml(isOpen ? keeper.title : `🔒 ${keeper.unlockHint}`)}</small></button>`;
    }).join('')}</div>` +
    `<div class="keeper-detail" style="--keeper-color:${active.color}">` +
      `<div class="keeper-detail-head"><span class="keeper-detail-portrait" aria-hidden="true">${keeperPortraitSvg(active.id, 'talk')}</span><div><h4>${escapeHtml(active.name)} · ${escapeHtml(active.title)}</h4><span>${escapeHtml(active.role)}</span></div></div>` +
      `<p>${escapeHtml(active.personality)}</p>` +
      `<p class="keeper-ability"><b>${active.ability.icon} ${escapeHtml(active.ability.name)}${trust >= 3 ? ' · усилена' : ''}</b> · ${escapeHtml(abilityText)}</p>` +
      `<div class="trust-level" aria-label="Уровень доверия ${trust} из 4"><span>Доверие ${trust}/4</span><div>${trustDots}</div></div>` +
      `<p class="keeper-quote">«${escapeHtml(keeperReaction(active, 'greet', save.journal.openedKeepers.length))}»</p>` +
    `</div>`;
  for (const button of keepersCard.querySelectorAll<HTMLButtonElement>('[data-hall-keeper]')) {
    button.addEventListener('click', () => {
      const id = button.dataset.hallKeeper;
      if (!id || !unlockedIds.includes(id)) return;
      audio.unlock();
      audio.playUi();
      save.journal.keeper = id;
      scheduleSave();
      renderHall();
    });
  }
  body.appendChild(keepersCard);

  const storyCard = document.createElement('section');
  storyCard.className = 'reward-card journal-card keeper-story-card';
  const keeperScenes = keeperStoriesFor(active.id);
  storyCard.innerHTML =
    `<div class="journal-section-head"><div><h3>Линия ${escapeHtml(active.name)}</h3><p class="reward-sub">Сюжетные сцены поднимают доверие хранителя.</p></div></div>` +
    `<div class="keeper-story-list">${keeperScenes.map((scene) => {
      const read = save.journal.readKeeperStories.includes(scene.id);
      const unlockedScene = scene.order === 1 || (scene.order === 2 && save.journal.readEpisodes.length >= 1) || (scene.order === 3 && save.journal.readEpisodes.length >= 3);
      return `<article class="keeper-story-scene${read ? ' read' : ''}${unlockedScene ? '' : ' locked'}">
        <div class="keeper-story-number">${read ? '✓' : scene.order}</div><div class="keeper-story-main"><b>${escapeHtml(scene.title)}</b><small>${escapeHtml(read ? scene.text : unlockedScene ? scene.unlockHint : 'Сцена откроется по мере путешествия')}</small></div>
        ${unlockedScene && !read ? `<button class="btn btn-ghost keeper-story-open" type="button" data-hall-story="${scene.id}">${scene.order === 1 ? 'Открыть' : 'Новая'}</button>` : ''}
      </article>`;
    }).join('')}</div>`;
  for (const button of storyCard.querySelectorAll<HTMLButtonElement>('[data-hall-story]')) {
    button.addEventListener('click', () => {
      const id = button.dataset.hallStory;
      if (!id || save.journal.readKeeperStories.includes(id)) return;
      audio.unlock();
      audio.playUi();
      save.journal.readKeeperStories = [...new Set([...save.journal.readKeeperStories, id])];
      scheduleSave();
      renderHall();
    });
  }
  body.appendChild(storyCard);
}

function renderWorldJournal(): void {
  const body = $('journal-body');
  const unlocked = unlockedKeepersFor(save);
  const unlockedIds: string[] = unlocked.map((keeper) => keeper.id);
  const nextOpened = [...new Set([...save.journal.openedKeepers, ...unlockedIds])];
  if (nextOpened.length !== save.journal.openedKeepers.length) {
    save.journal.openedKeepers = nextOpened;
    scheduleSave();
  }
  if (!keeperById(save.journal.keeper) || !unlockedIds.includes(save.journal.keeper)) {
    save.journal.keeper = unlocked[0]?.id ?? DEFAULT_KEEPER;
    scheduleSave();
  }
  const active = keeperById(save.journal.keeper) ?? KEEPERS[0]!;
  $('journal-pill').textContent = `${save.journal.readEpisodes.length}/${ISLAND_EPISODES.length}`;
  body.innerHTML = '';
  const unreadKeeperStories = keeperStoriesFor(active.id).filter((scene) => !save.journal.readKeeperStories.includes(scene.id) && (scene.order === 1 || (scene.order === 2 && save.journal.readEpisodes.length >= 1) || (scene.order === 3 && save.journal.readEpisodes.length >= 3))).length;
  const newCount = ISLAND_EVENTS.filter((event) => save.progress.unlocked >= event.unlockLevel && !save.journal.readEvents.includes(event.id)).length + unreadKeeperStories;
  const tabs: { id: JournalTab; label: string; icon: string }[] = [
    { id: 'new', label: 'Что нового', icon: '✦' },
    { id: 'islands', label: 'Острова', icon: '🗺️' },
    { id: 'artifacts', label: 'Артефакты', icon: '🏺' },
    { id: 'keepers', label: 'Хранители', icon: '🧭' },
    { id: 'arsenal', label: 'Арсенал', icon: '⚔' },
    { id: 'bestiary', label: 'Бестиарий', icon: '👁️' },
  ];
  const nav = document.createElement('nav');
  nav.className = 'journal-tabs';
  nav.setAttribute('aria-label', 'Разделы журнала мира');
  nav.innerHTML = tabs.map((tab) => `<button class="journal-tab${journalTab === tab.id ? ' active' : ''}" type="button" data-journal-tab="${tab.id}"><span>${tab.icon}</span>${tab.label}${tab.id === 'new' && newCount > 0 ? `<b>${newCount}</b>` : ''}</button>`).join('');
  for (const button of nav.querySelectorAll<HTMLButtonElement>('[data-journal-tab]')) {
    button.addEventListener('click', () => {
      journalTab = (button.dataset.journalTab as JournalTab) ?? 'new';
      audio.unlock();
      audio.playUi();
      renderWorldJournal();
    });
  }
  body.appendChild(nav);

  const keepersCard = document.createElement('section');
  keepersCard.className = 'reward-card journal-card';
  keepersCard.dataset.journalSection = 'keepers';
  const trustPreview = Number(save.journal.keeperTrust[active.id] ?? 1);
  const abilityText = trustPreview >= 3 ? `${active.ability.description} На доверии 3 способность получает усиленный эффект.` : active.ability.description;
  keepersCard.innerHTML =
    `<h3>Хранители Эфира</h3>` +
    `<p class="reward-sub">У каждого хранителя свой взгляд на острова. Выбор меняет голос подсказок и не ограничивает прохождение уровней.</p>` +
    `<div class="keeper-grid">${KEEPERS.map((keeper) => {
      const isOpen = unlockedIds.includes(keeper.id);
      const isActive = keeper.id === active.id;
      return `<button class="keeper-card${isActive ? ' active' : ''}${isOpen ? '' : ' locked'}" type="button" data-keeper="${keeper.id}" ${isOpen ? '' : 'disabled'}>` +
        `<span class="keeper-card-portrait" aria-hidden="true">${keeperPortraitSvg(keeper.id, isActive ? 'talk' : 'idle')}</span><b>${escapeHtml(keeper.name)}</b>` +
        `<small>${escapeHtml(isOpen ? keeper.title : '🔒 ещё не открыт')}</small></button>`;
    }).join('')}</div>` +
    `<div class="keeper-detail" style="--keeper-color:${active.color}">` +
      `<div class="keeper-detail-head"><span class="keeper-detail-portrait" aria-hidden="true">${keeperPortraitSvg(active.id, 'talk')}</span><div><h4>${escapeHtml(active.name)} · ${escapeHtml(active.title)}</h4><span>${escapeHtml(active.role)}</span></div></div>` +
      `<p>${escapeHtml(active.personality)}</p>` +
      `<p class="keeper-ability"><b>${active.ability.icon} ${escapeHtml(active.ability.name)}${trustPreview >= 3 ? ' · усилена' : ''}</b> · ${escapeHtml(abilityText)}</p>` +
      `<p class="keeper-quote">«${escapeHtml(keeperReaction(active, 'greet', save.journal.openedKeepers.length))}»</p>` +
    `</div>`;
  for (const button of keepersCard.querySelectorAll<HTMLButtonElement>('[data-keeper]')) {
    button.addEventListener('click', () => {
      const id = button.dataset.keeper;
      if (!id || !unlockedIds.includes(id)) return;
      audio.unlock();
      audio.playUi();
      save.journal.keeper = id;
      scheduleSave();
      renderWorldJournal();
    });
  }
  body.appendChild(keepersCard);

  const trust = keeperTrustLevel(active.id, save.journal.readKeeperStories);
  if ((save.journal.keeperTrust[active.id] ?? 0) < trust) {
    save.journal.keeperTrust[active.id] = trust;
    scheduleSave();
  }
  const keeperStoryCard = document.createElement('section');
  keeperStoryCard.className = 'reward-card journal-card keeper-story-card';
  keeperStoryCard.dataset.journalSection = 'keepers';
  const keeperScenes = keeperStoriesFor(active.id);
  const trustDots = Array.from({ length: 4 }, (_, index) => `<span class="trust-dot${index < trust ? ' filled' : ''}" aria-hidden="true"></span>`).join('');
  keeperStoryCard.innerHTML =
    `<div class="journal-section-head"><div><h3>Линия ${escapeHtml(active.name)}</h3><p class="reward-sub">Доверие растёт через сюжетные сцены, а не через новую валюту.</p></div><div class="trust-level" aria-label="Уровень доверия ${trust} из 4"><span>Доверие ${trust}/4</span><div>${trustDots}</div></div></div>` +
    `<div class="keeper-story-list">${keeperScenes.map((scene) => {
      const read = save.journal.readKeeperStories.includes(scene.id);
      const unlockedScene = scene.order === 1 || (scene.order === 2 && save.journal.readEpisodes.length >= 1) || (scene.order === 3 && save.journal.readEpisodes.length >= 3);
      return `<article class="keeper-story-scene${read ? ' read' : ''}${unlockedScene ? '' : ' locked'}">
        <div class="keeper-story-number">${read ? '✓' : scene.order}</div><div class="keeper-story-main"><b>${escapeHtml(scene.title)}</b><small>${escapeHtml(read ? scene.text : unlockedScene ? scene.unlockHint : 'Сцена откроется по мере путешествия')}</small></div>
        ${unlockedScene && !read ? `<button class="btn btn-ghost keeper-story-open" type="button" data-story="${scene.id}">${scene.order === 1 ? 'Открыть' : 'Новая'}</button>` : ''}
      </article>`;
    }).join('')}</div>`;
  for (const button of keeperStoryCard.querySelectorAll<HTMLButtonElement>('[data-story]')) {
    button.addEventListener('click', () => {
      const id = button.dataset.story;
      if (!id || save.journal.readKeeperStories.includes(id)) return;
      audio.unlock();
      audio.playUi();
      save.journal.readKeeperStories = [...new Set([...save.journal.readKeeperStories, id])];
      scheduleSave();
      renderWorldJournal();
    });
  }
  body.appendChild(keeperStoryCard);

  const summary = document.createElement('section');
  summary.className = 'reward-card journal-card';
  summary.innerHTML = `<h3>Состояние мира</h3><p class="reward-sub">Открыто хранителей: ${unlocked.length}/${KEEPERS.length} · артефактов: ${save.collections.artifacts.length}/${ARTIFACTS.length} · прочитано эпизодов: ${save.journal.readEpisodes.length}/${ISLAND_EPISODES.length}</p>`;
  body.appendChild(summary);

  const artifactsCard = document.createElement('section');
  artifactsCard.className = 'reward-card journal-card journal-artifacts-card';
  artifactsCard.dataset.journalSection = 'artifacts';
  const collectedArtifacts = new Set(save.collections.artifacts);
  artifactsCard.innerHTML =
    `<div class="journal-section-head"><div><h3>Артефакты Эфира</h3><p class="reward-sub">Собранные реликвии остаются в журнале и доступны offline.</p></div><strong>${collectedArtifacts.size}/${ARTIFACTS.length}</strong></div>` +
    `<div class="journal-artifact-grid">${ARTIFACTS.map((artifact) => {
      const collected = collectedArtifacts.has(artifact.id);
      return `<article class="journal-artifact-card${collected ? ' collected' : ' missing'}" aria-label="${escapeHtml(artifact.name)}">
        <span class="journal-artifact-icon" aria-hidden="true">${collected ? iconForEmoji(artifact.icon, 24) : gameIcon('question', 24)}</span>
        <div class="journal-artifact-main"><b>${escapeHtml(collected ? artifact.name : 'Неизвестный артефакт')}</b><small>${escapeHtml(collected ? 'Запись добавлена в коллекцию' : artifact.hint)}</small></div>
        <span class="journal-artifact-state" aria-label="${collected ? 'собран' : 'не собран'}">${collected ? '✓' : '·'}</span>
      </article>`;
    }).join('')}</div>`;
  body.appendChild(artifactsCard);

  const historyIntro = document.createElement('section');
  historyIntro.className = 'reward-card journal-card journal-history-intro';
  historyIntro.dataset.journalSection = 'islands';
  historyIntro.innerHTML = `<div class="journal-section-head"><div><h3>История островов</h3><p class="reward-sub">Пять глав каждой истории открываются по мере исследования: вступление, встреча, конфликт, восстановление и финальная сцена.</p></div><span class="journal-history-mark" aria-hidden="true">✦</span></div>`;
  body.appendChild(historyIntro);

  const timelineCard = document.createElement('section');
  timelineCard.className = 'reward-card journal-card journal-timeline-card';
  timelineCard.dataset.journalSection = 'islands';
  timelineCard.innerHTML = `<div class="journal-section-head"><div><h3>Временная шкала путешествия</h3><p class="reward-sub">Главы отмечаются по мере открытия островов и восстановления мира.</p></div><span class="journal-history-mark" aria-hidden="true">⌁</span></div>` +
    `<ol class="journal-timeline">${ISLAND_EPISODES.map((episode) => {
      const island = getIsland(episode.island);
      const state = journalIslandState(save, island);
      const open = state !== 'locked';
      const unlockLevel = islandStartLevel(island.id);
      const milestone = state === 'complete' ? 'Остров восстановлен' : state === 'restored' ? 'Восстановление начато' : open ? 'Остров найден' : `Откроется на уровне ${unlockLevel}`;
      return `<li class="journal-timeline-item ${state}"><span class="journal-timeline-dot" aria-hidden="true"></span><div><b>Остров ${episode.island}: ${escapeHtml(island.name)}</b><small>${milestone}</small></div></li>`;
    }).join('')}</ol>`;
  body.appendChild(timelineCard);

  const eventsCard = document.createElement('section');
  eventsCard.className = 'reward-card journal-card journal-events-card';
  eventsCard.dataset.journalSection = 'islands';
  const unreadEvents = ISLAND_EVENTS.filter((event) => save.progress.unlocked >= event.unlockLevel && !save.journal.readEvents.includes(event.id)).length;
  eventsCard.innerHTML = `<div class="journal-section-head"><div><h3>События путешествия</h3><p class="reward-sub">Промежуточные встречи появляются прямо по ходу кампании.</p></div><strong class="journal-new-count" ${unreadEvents ? '' : 'hidden'}>${unreadEvents} новых</strong></div>` +
    `<div class="journal-event-list">${ISLAND_EVENTS.map((event) => {
      const open = save.progress.unlocked >= event.unlockLevel;
      const read = save.journal.readEvents.includes(event.id);
      const island = getIsland(event.island);
      return `<article class="journal-event${open ? '' : ' locked'}${read ? ' read' : ''}"><div class="journal-event-head"><span>Остров ${event.island}</span><b>${escapeHtml(island.name)}</b>${open && !read ? '<i>НОВОЕ</i>' : ''}</div><div class="journal-event-body"><strong>${escapeHtml(event.title)}</strong><p>${escapeHtml(open ? event.text : 'Событие откроется на соответствующем уровне кампании.')}</p>${open && !read ? `<button class="btn btn-ghost journal-event-open" type="button" data-event="${event.id}">Прочитать запись</button>` : ''}</div></article>`;
    }).join('')}</div>`;
  for (const button of eventsCard.querySelectorAll<HTMLButtonElement>('[data-event]')) {
    button.addEventListener('click', () => {
      const id = button.dataset.event;
      if (!id || save.journal.readEvents.includes(id)) return;
      audio.unlock();
      audio.playUi();
      save.journal.readEvents = [...new Set([...save.journal.readEvents, id])];
      scheduleSave();
      renderWorldJournal();
    });
  }
  body.appendChild(eventsCard);

  const arsenalCard = document.createElement('section');
  arsenalCard.className = 'reward-card journal-card journal-arsenal-card';
  arsenalCard.dataset.journalSection = 'arsenal';
  const boosterCount = (kind: string): number => Number(save.wallet[kind as keyof typeof save.wallet] ?? 0);
  arsenalCard.innerHTML = `<div class="journal-section-head"><div><h3>Арсенал</h3><p class="reward-sub">Все бонусы и специальные фишки собраны в одной offline-справке.</p></div><span class="journal-history-mark" aria-hidden="true">⚔</span></div>` +
    `<div class="arsenal-grid">${ARSENAL_ENTRIES.map((entry) => `<article class="arsenal-entry"><span class="arsenal-icon" aria-hidden="true">${entry.icon}</span><div><b>${escapeHtml(entry.name)}</b><small>${escapeHtml(entry.description)}</small><p>${escapeHtml(entry.hint)}</p></div>${entry.boosterKind ? `<strong class="arsenal-stock">×${boosterCount(entry.boosterKind)}</strong>` : ''}</article>`).join('')}</div>`;
  body.appendChild(arsenalCard);

  const bestiaryCard = document.createElement('section');
  bestiaryCard.className = 'reward-card journal-card journal-bestiary-card';
  bestiaryCard.dataset.journalSection = 'bestiary';
  bestiaryCard.innerHTML = `<div class="journal-section-head"><div><h3>Бестиарий стражей</h3><p class="reward-sub">Особенности боссов и последствия победы сохраняются в журнале.</p></div><span class="journal-history-mark" aria-hidden="true">👁️</span></div>` +
    `<div class="bestiary-grid">${ISLAND_EPISODES.map((episode) => {
      const boss = bossForEpisode(episode.island);
      if (!boss) return '';
      const defeated = save.bosses.defeated.includes(boss.id);
      const consequence = consequenceForBoss(boss.id);
      return `<article class="bestiary-entry${defeated ? ' defeated' : ' locked'}"><div class="bestiary-head"><span class="bestiary-portrait">${bossEmblemMarkup(boss, 'bestiary-portrait-img', 21, 'avatar')}</span><div><b>${escapeHtml(boss.name)}</b><small>${escapeHtml(boss.title)} · остров ${boss.island}</small></div>${defeated ? '<i>ПОВЕРЖЕН</i>' : '<i>СКРЫТ</i>'}</div><p>${escapeHtml(defeated ? boss.intro : 'Сведения откроются после первой победы над этим боссом.')}</p>${defeated && consequence ? `<small class="bestiary-consequence">${escapeHtml(consequence.text)}</small>` : ''}</article>`;
    }).join('')}</div>`;
  body.appendChild(bestiaryCard);

  for (const episode of ISLAND_EPISODES) {
    const island = getIsland(episode.island);
    const state = journalIslandState(save, island);
    const boss = bossForEpisode(episode.island);
    const read = save.journal.readEpisodes.includes(`island-episode-${episode.island}`);
    const card = document.createElement('article');
    card.className = `reward-card journal-episode ${state}`;
    card.dataset.journalSection = 'islands';
    if (!read && state !== 'locked') card.dataset.journalNew = 'true';
    if (state === 'locked') {
      card.innerHTML = `<div class="journal-episode-head"><span>Остров ${episode.island}</span><b>🔒 ${escapeHtml(island.name)}</b></div><p class="reward-sub">Эпизод откроется по мере прохождения кампании.</p>`;
    } else {
      const storyPanorama = episode.island === 12 ? island12StoryPanorama : episode.island === 2 ? island2StoryPanorama : null;
      card.innerHTML =
        `<div class="journal-episode-head"><span>Остров ${episode.island}</span><b>${escapeHtml(island.name)}</b><i>${state === 'complete' ? 'восстановлен' : state === 'restored' ? 'исследован' : 'найден'}</i></div>` +
        (storyPanorama ? `<img class="journal-island-panorama" src="${storyPanorama}" alt="Панорама острова ${episode.island}" loading="lazy">` : '') +
        `<div class="journal-island-summary"><span>${escapeHtml(island.campaign.mechanic.name)}</span><span>${escapeHtml(island.campaign.restorationReward.icon)} ${escapeHtml(island.campaign.restorationReward.name)}</span></div>` +
        `<p class="journal-island-problem"><b>Проблема острова:</b> ${escapeHtml(island.campaign.problem)}</p>` +
        `<div class="journal-character"><span class="journal-character-portrait">${RESIDENT_PORTRAIT_ASSETS[episode.island] ? `<img src="${RESIDENT_PORTRAIT_ASSETS[episode.island]}" alt="Портрет ${escapeHtml(episode.localCharacter.name)}" loading="lazy">` : residentPortraitSvg(episode.localCharacter.name, island.accent, 'talk')}</span><div><b>${escapeHtml(episode.localCharacter.name)}</b><small>${escapeHtml(episode.localCharacter.title)}</small></div></div>` +
        `<p class="journal-character-note">${escapeHtml(episode.localCharacter.personality)}</p>` +
        `<div class="journal-beats">` +
          `<p><b>Вступление</b>${escapeHtml(episode.opening)}</p>` +
          `<p><b>Встреча</b>${escapeHtml(episode.meeting)}</p>` +
          `<p><b>Конфликт</b>${escapeHtml(episode.conflict)}</p>` +
          `<p><b>Восстановление</b>${escapeHtml(episode.recovery)}</p>` +
          `<p><b>Финальная сцена</b>${escapeHtml(episode.finale)}</p>` +
        `</div>` +
        `<p class="journal-artifact">🏺 ${escapeHtml(episode.artifactHint)}</p>` +
        `<p class="journal-boss">${boss?.icon ?? '👁️'} <b>${escapeHtml(boss?.name ?? 'Страж острова')}</b> · ${boss && save.bosses.defeated.includes(boss.id) ? 'повержен · остров получил новый защитный маршрут' : 'сведения откроются после встречи'}</p>` +
        `${(() => { const task = taskForIsland(episode.island); const progress = Math.min(task?.target ?? 6, Number(save.progress.stars[String(episode.island * 30)] ?? 0) + Number(save.islands.restored[String(episode.island)] ?? 0)); return task ? `<div class="journal-task"><b>Задание острова</b><span>${escapeHtml(task.title)} · ${progress}/${task.target}</span><small>${escapeHtml(task.description)} Награда: ${escapeHtml(task.rewardLabel)}</small></div>` : ''; })()}` +
        `<button class="btn btn-ghost journal-read" type="button">${read ? 'Эпизод прочитан' : 'Отметить эпизод прочитанным'}</button>`;
      const readButton = card.querySelector<HTMLButtonElement>('.journal-read')!;
      readButton.disabled = read;
      readButton.addEventListener('click', () => {
        save.journal.readEpisodes = [...new Set([...save.journal.readEpisodes, `island-episode-${episode.island}`])];
        scheduleSave();
        renderWorldJournal();
      });
    }
    body.appendChild(card);
  }
  const cards = [...body.querySelectorAll<HTMLElement>('[data-journal-section]')];
  for (const card of cards) {
    const section = card.dataset.journalSection as JournalTab;
    const isNew = card.dataset.journalNew === 'true' || card.querySelector('.journal-event:not(.read):not(.locked), .keeper-story-scene:not(.read):not(.locked)') !== null;
    card.hidden = journalTab === 'new' ? !isNew : section !== journalTab;
  }
}

// ------------------------------------------------------------------ roadmap

interface RoadmapStageItem {
  title: string;
  done: boolean;
}

interface RoadmapStage {
  id: number | string;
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

type OfflineState = 'checking' | 'ready' | 'not-ready' | 'unavailable';
let offlineState: OfflineState = 'checking';
let pendingServiceWorker: ServiceWorker | null = null;
let updateBannerDismissed = false;
let offlineCheckSeq = 0;

function paintOfflineStatus(): void {
  const el = document.getElementById('install-offline');
  if (!el) return;
  el.dataset.state = offlineState;
  if (offlineState === 'ready') el.textContent = 'Офлайн-режим готов: игра откроется без интернета.';
  else if (offlineState === 'checking') el.textContent = 'Проверяем кеш для офлайн-игры…';
  else if (offlineState === 'unavailable') el.textContent = 'Офлайн-режим доступен в собранной версии игры.';
  else el.textContent = 'Офлайн-режим ещё не готов. Открой игру с интернетом и подожди несколько секунд.';
}

async function refreshOfflineStatus(): Promise<void> {
  const seq = ++offlineCheckSeq;
  offlineState = 'checking';
  paintOfflineStatus();
  const ready = await isOfflineReady();
  if (seq !== offlineCheckSeq) return;
  offlineState = ready ? 'ready' : 'not-ready';
  paintOfflineStatus();
}

/** Показывает отложенную плашку обновления, если мы вне активной партии. */
function showPendingUpdateBanner(): void {
  if (!pendingServiceWorker || updateBannerDismissed || session) return;
  const banner = document.getElementById('update-banner');
  if (banner) banner.hidden = false;
}

/** Активирует ожидающий worker; страница перезагрузится по controllerchange. */
function applyPendingUpdate(): void {
  if (!pendingServiceWorker) return;
  pendingServiceWorker.postMessage({ type: 'SKIP_WAITING' });
}

/** Runs on its own at startup, independent of profile loading and the load event. */
async function startOfflineSupport(): Promise<void> {
  paintOfflineStatus();
  if (!import.meta.env.PROD) {
    offlineState = 'unavailable';
    paintOfflineStatus();
    return;
  }
  const registration = await registerOfflineWorker(true);
  if (!registration) {
    offlineState = 'not-ready';
    paintOfflineStatus();
    return;
  }
  const check = (): void => {
    void refreshOfflineStatus();
  };
  navigator.serviceWorker.addEventListener('controllerchange', check);
  const offerUpdate = (worker: ServiceWorker): void => {
    pendingServiceWorker = worker;
    const banner = document.getElementById('update-banner');
    // Между партиями: пока идёт игра, плашку не показываем — она появится
    // на меню после выхода с уровня (проверка в showScreen).
    if (!banner || updateBannerDismissed || session) return;
    banner.hidden = false;
  };
  const watch = (worker: ServiceWorker | null): void => {
    if (!worker) return;
    if (worker.state === 'installed' && registration.waiting) offerUpdate(registration.waiting);
    if (worker.state === 'activated') check();
    worker.addEventListener('statechange', () => {
      if (worker.state === 'installed' && registration.waiting) offerUpdate(registration.waiting);
      if (worker.state === 'activated') check();
    });
  };
  watch(registration.installing);
  if (registration.waiting) offerUpdate(registration.waiting);
  else watch(registration.waiting);
  registration.addEventListener('updatefound', () => watch(registration.installing));
  check();
}

function bindButtons(): void {
  initFusionBar();
  $('reflection-btn').addEventListener('click', () => {
    audio.unlock();
    audio.playUi();
    const s = session;
    if (!s || !s.reflection) return;
    if (s.layer === 'reflection') leaveReflectionLayer();
    else enterReflectionLayer();
  });
  $('btn-continue').addEventListener('click', () => {
    audio.unlock();
    audio.playUi();
    void resumeSavedSession();
  });
  const menuArt = document.querySelector<SVGElement>('.menu-art');
  if (menuArt) {
    const handleMenuHero = (heroEl: Element): void => {
      const hero = (heroEl as SVGElement).dataset.hero;
      if (!hero) return;
      audio.unlock();
      audio.playUi();
      if (hero === 'fox') {
        pulseHero(heroEl, 'is-petted', 1300);
      } else if (hero === 'guardian') {
        pulseHero(heroEl, 'is-greeted', 1250);
      } else if (hero === 'spark') {
        pulseHero(heroEl, 'is-greeted', 520);
        showScreen('spark');
      }
    };
    const handleBuilding = (buildingEl: Element): void => {
      const index = Number((buildingEl as SVGElement).dataset.building);
      if (!Number.isInteger(index) || index < 0 || index >= buildingsOf(1).length) return;
      audio.unlock();
      audio.playUi();
      openRestore(1, index);
    };
    menuArt.addEventListener('click', (e) => {
      const target = e.target as Element | null;
      const heroEl = target?.closest('.cape-hero');
      if (heroEl) handleMenuHero(heroEl);
      const buildingEl = target?.closest('.cape-building');
      if (buildingEl && !heroEl) handleBuilding(buildingEl);
    });
    menuArt.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const target = e.target as Element | null;
      const heroEl = target?.closest('.cape-hero');
      const buildingEl = target?.closest('.cape-building');
      if (buildingEl && !heroEl) {
        e.preventDefault();
        handleBuilding(buildingEl);
        return;
      }
      if (!heroEl) return;
      e.preventDefault();
      handleMenuHero(heroEl);
    });
  }
  $('btn-play').addEventListener('click', () => {
    audio.unlock();
    audio.playUi();
    const next = nextUnfinishedLevel();
    if (next) requestLevelStart(next.id);
    else showScreen('map');
  });
  $('btn-map').addEventListener('click', () => {
    audio.unlock();
    audio.playUi();
    showScreen('map');
  });
  $('btn-menu-restore').addEventListener('click', () => {
    audio.unlock();
    audio.playUi();
    openRestore(1);
  });
  $('btn-roadmap').addEventListener('click', () => {
    audio.unlock();
    audio.playUi();
    closeOverlay('modal-settings');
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
  $('btn-album').addEventListener('click', () => {
    audio.unlock();
    audio.playUi();
    showScreen('album');
  });
  $('btn-journal').addEventListener('click', () => {
    audio.unlock();
    audio.playUi();
    showScreen('journal');
  });
  $('btn-hall').addEventListener('click', () => {
    audio.unlock();
    audio.playUi();
    showScreen('hall');
  });
  $('album-back').addEventListener('click', () => {
    audio.playUi();
    showScreen('menu');
  });
  $('journal-back').addEventListener('click', () => {
    audio.playUi();
    showScreen('menu');
  });
  $('hall-back').addEventListener('click', () => {
    audio.playUi();
    showScreen('menu');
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
  $('map-view-path').addEventListener('click', () => {
    audio.unlock();
    audio.playUi();
    mapViewMode = 'path';
    renderMap();
  });
  $('map-view-grid').addEventListener('click', () => {
    audio.unlock();
    audio.playUi();
    mapViewMode = 'grid';
    renderMap();
  });
  $('update-apply').addEventListener('click', () => {
    audio.unlock();
    audio.playUi();
    applyPendingUpdate();
  });
  $('update-later').addEventListener('click', () => {
    audio.playUi();
    updateBannerDismissed = true;
    const banner = document.getElementById('update-banner');
    if (banner) banner.hidden = true;
  });
  $('btn-settings').addEventListener('click', () => {
    audio.unlock();
    audio.playUi();
    applySettings();
    openOverlay('modal-settings');
    void refreshBackupInfo();
  });
  $('btn-install').addEventListener('click', () => {
    audio.unlock();
    audio.playUi();
    closeOverlay('modal-settings');
    openOverlay('modal-install');
    void refreshOfflineStatus();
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
    updateFusionGems();
    scheduleSave();
  });
  $('opt-fast').addEventListener('change', (e) => {
    save.settings.fastAnimations = (e.target as HTMLInputElement).checked;
    document.documentElement.dataset.fastAnimations = save.settings.fastAnimations ? '1' : '0';
    scheduleSave();
  });
  $('opt-shake').addEventListener('change', (e) => {
    save.settings.shake = (e.target as HTMLInputElement).checked;
    document.documentElement.dataset.shake = save.settings.shake ? '1' : '0';
    scheduleSave();
  });

  $('btn-export').addEventListener('click', () => {
    downloadSaveFile(save);
    toast('Сохранение выгружено в файл');
  });
  $('btn-import').addEventListener('click', () => $('file-import').click());
  $('btn-backup').addEventListener('click', () => {
    void (async () => {
      const dateKey = await saveBackup(save);
      if (dateKey) {
        toast(`Резервная копия сохранена (${formatBackupDate(dateKey)})`);
        await refreshBackupInfo();
      } else {
        toast('Не удалось сохранить резервную копию');
      }
    })();
  });
  $('btn-backup-restore').addEventListener('click', () => {
    void (async () => {
      const backup = await loadBackup();
      if (!backup) {
        toast('Резервной копии пока нет');
        return;
      }
      const currentStars = Object.values(save.progress.stars).reduce((a, b) => a + b, 0);
      const nextStars = Object.values(backup.data.progress.stars).reduce((a, b) => a + b, 0);
      pendingImport = backup.data;
      $('import-title').textContent = 'Восстановление копии';
      $('import-text').textContent =
        `Восстановить резервную копию от ${formatBackupDate(backup.dateKey)} ` +
        `(уровень ${backup.data.progress.unlocked}, ★ ${nextStars}, монет ${backup.data.wallet.coins}) ` +
        `вместо текущего профиля (уровень ${save.progress.unlocked}, ★ ${currentStars})? ` +
        'Текущий профиль перед этим будет сохранён в резервную копию.';
      openOverlay('modal-import');
    })();
  });
  $<HTMLInputElement>('file-import').addEventListener('change', (e) => {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    void file
      .text()
      .then((text) => {
        try {
          const next = importSaveText(text);
          const currentStars = Object.values(save.progress.stars).reduce((a, b) => a + b, 0);
          const nextStars = Object.values(next.progress.stars).reduce((a, b) => a + b, 0);
          pendingImport = next;
          $('import-title').textContent = 'Импорт сохранения';
          $('import-text').textContent =
            `Заменить текущий профиль (уровень ${save.progress.unlocked}, ★ ${currentStars}) ` +
            `профилем из файла (уровень ${next.progress.unlocked}, ★ ${nextStars}, монет ${next.wallet.coins})?`;
          openOverlay('modal-import');
        } catch (err) {
          pendingImport = null;
          toast(err instanceof Error ? err.message : 'Не удалось загрузить сохранение');
        }
        input.value = '';
      })
      .catch(() => {
        pendingImport = null;
        input.value = '';
        toast('Не удалось прочитать файл сохранения');
      });
  });
  $('import-cancel').addEventListener('click', () => {
    pendingImport = null;
    closeOverlay('modal-import');
  });
  $('import-confirm').addEventListener('click', () => {
    const next = pendingImport;
    pendingImport = null;
    closeOverlay('modal-import');
    if (!next) return;
    void (async () => {
      // Текущий профиль уходит в датированную копию — её можно вернуть
      // кнопкой «Восстановить копию» в настройках.
      await saveBackup(save);
      // Однократные награды нельзя получить второй раз импортом старой копии.
      save = mergeClaimedOnImport(save, next);
      ensureQuests(save, localDayKey());
      ensureSeason(save, localDayKey());
      await persistSave(save);
      applySettings();
      renderMenu();
      toast('Сохранение загружено');
      void refreshBackupInfo();
    })();
  });

  $('save-retry-btn').addEventListener('click', () => {
    void (async () => {
      const btn = $<HTMLButtonElement>('save-retry-btn');
      btn.disabled = true;
      const ok = await persistSave(save);
      btn.disabled = false;
      if (ok) {
        closeOverlay('modal-save-retry');
        const resolve = saveRetryResolve;
        saveRetryResolve = null;
        resolve?.();
      } else {
        $('save-retry-text').textContent = 'Снова не удалось записать результат. Попробуй ещё раз.';
      }
    })();
  });
  $('save-retry-later').addEventListener('click', () => {
    closeOverlay('modal-save-retry');
    const resolve = saveRetryResolve;
    saveRetryResolve = null;
    resolve?.();
    scheduleSave();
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
  $('pause-rules').addEventListener('click', () => {
    audio.unlock();
    audio.playUi();
    openRulesBook();
  });
  $('rules-prev').addEventListener('click', () => {
    if (rulesIndex <= 0) return;
    audio.playUi();
    rulesIndex--;
    renderRulesPage();
  });
  $('rules-next').addEventListener('click', () => {
    if (rulesIndex >= rulesPages.length - 1) {
      audio.playUi();
      closeRulesBook();
      return;
    }
    audio.playUi();
    rulesIndex++;
    renderRulesPage();
  });
  $('rules-close').addEventListener('click', () => {
    audio.playUi();
    closeRulesBook();
  });
  $('pause-help').addEventListener('click', () => {
    audio.playUi();
    const subtitle = document.getElementById('help-subtitle');
    if (subtitle) subtitle.textContent = 'Короткие правила и подсказки. Партия остаётся на паузе, пока ты читаешь.';
    openOverlay('modal-help');
  });
  $('help-close').addEventListener('click', () => {
    audio.playUi();
    finishTutorial();
  });
  $('help-skip').addEventListener('click', () => {
    audio.playUi();
    finishTutorial();
  });
  $('pause-restart').addEventListener('click', () => {
    if (session && isBusy(session.state)) {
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
    if (session && isBusy(session.state)) {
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

  $('story-skip').addEventListener('click', () => {
    audio.unlock();
    audio.playUi();
    finishStoryScene();
  });
  $('story-next').addEventListener('click', () => {
    audio.unlock();
    audio.playUi();
    advanceStoryScene();
  });
  $('story-auto').addEventListener('click', () => {
    audio.unlock();
    audio.playUi();
    const run = storyRun;
    if (!run) return;
    run.auto = !run.auto;
    syncStoryAutoButton();
    if (run.auto) showStorySlide(run.slide);
    else if (storyTimer !== null) {
      window.clearTimeout(storyTimer);
      storyTimer = null;
    }
  });
  $('story-art').addEventListener('click', () => {
    audio.unlock();
    advanceStoryScene();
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
    if (screenIsGame()) {
      session = null;
      showScreen('map');
    }
  });

  const onHide = (): void => {
    cancelHint();
    clearBufferedMove();
    if (session && isBusy(session.state)) {
      // Действие ещё проигрывается: оставляем последнее атомарное сохранение.
      return;
    }
    if (saveTimer !== null) {
      clearTimeout(saveTimer);
      saveTimer = null;
    }
    if (session && !isFinished(session.state) && canAct(session.state)) {
      save.resume = captureResume(session);
    }
    void persistSave(save);
  };

  window.setInterval(() => { const s=session; if (!s?.timeTrial || s.timeTrial.paused || isFinished(s.state) || document.hidden) return; const now=performance.now(); if (!lastTimeTrialTick) lastTimeTrialTick=now; s.timeTrial=tickTimeTrial(s.timeTrial,(now-lastTimeTrialTick)/1000,s.level.timeTrial?.capSeconds ?? 999); lastTimeTrialTick=now; updateHud(); if (s.timeTrial.lost) void finishLevel(false); }, 250);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (session?.timeTrial) session.timeTrial.paused = true;
      audio.suspend();
      onHide();
    } else {
      if (session?.timeTrial && !isPaused(session.state)) { session.timeTrial.paused = false; lastTimeTrialTick = performance.now(); }
      audio.resume();
      // День мог смениться, пока игра была свёрнута: обновляем задания и награды.
      ensureQuests(save, localDayKey());
      ensureSeason(save, localDayKey());
      if (screenIsGame()) {
        syncActionControls();
        scheduleHint();
      }
      if ($('screen-rewards').classList.contains('active')) renderRewards();
      if ($('screen-duel').classList.contains('active')) renderDuelScreen();
      if ($('screen-achievements').classList.contains('active')) renderAchievements();
      renderMenu();
    }
  });

  window.addEventListener('pagehide', () => {
    if (document.hidden) return;
    onHide();
  });
}

function screenIsGame(): boolean {
  return $('screen-game').classList.contains('active');
}

async function boot(): Promise<void> {
  save = await loadSave();
  if (syncAlbum(save.album, save, localDayKey())) scheduleSave();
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
  const scrollableInDirection = (el: Element): boolean => {
    const style = getComputedStyle(el);
    const scrollY =
      (style.overflowY === 'auto' || style.overflowY === 'scroll') && el.scrollHeight > el.clientHeight + 1;
    const scrollX =
      (style.overflowX === 'auto' || style.overflowX === 'scroll') && el.scrollWidth > el.clientWidth + 1;
    return scrollY || scrollX;
  };
  const touchInsideScrollable = (target: EventTarget | null): boolean => {
    let el: Element | null = target instanceof Element ? target : null;
    while (el && el !== document.body && el !== document.documentElement) {
      if (scrollableInDirection(el)) return true;
      el = el.parentElement;
    }
    return false;
  };
  document.addEventListener('touchmove', (e) => {
    if (touchInsideScrollable(e.target)) return;
    e.preventDefault();
  }, { passive: false });
}

void startOfflineSupport();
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
