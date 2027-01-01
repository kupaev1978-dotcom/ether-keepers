import { createRng, hashSeed, type Rng } from './rng';
import type { ObstacleCounts } from './types';
import { isDailyUnlocked, isQuestsUnlocked, isWheelUnlocked } from './unlocks';

/** Кошелёк игрока: монеты и бустеры. */
export interface Wallet {
  coins: number;
  hammer: number;
  shuffle: number;
  moves: number;
  starter: number;
}

/** Дополнительные ресурсы: кристаллы только для косметики, билеты только для событий. */
export interface ResourceWallet {
  crystals: number;
  tickets: number;
}

export interface StreakState {
  current: number;
  best: number;
}

export interface DailyState {
  lastClaimDay: string | null;
  /** Индекс (1..7) последнего полученного дня цикла. */
  cycleDay: number;
}

export interface WheelState {
  lastSpinDay: string | null;
}

export type QuestKind = 'win' | 'tokens' | 'obstacles' | 'score' | 'boosters' | 'specials';

export const QUEST_KINDS: QuestKind[] = ['win', 'tokens', 'obstacles', 'score', 'boosters', 'specials'];

export interface QuestItemState {
  id: string;
  kind: QuestKind;
  target: number;
  progress: number;
  reward: number;
  claimed: boolean;
}

export interface WeeklyState {
  weekKey: string | null;
  progress: number;
  claimed: boolean;
}

export interface QuestsState {
  day: string | null;
  items: QuestItemState[];
  weekly: WeeklyState;
}

/** Минимум, который нужен функциям экономики; SaveData ему соответствует. */
export interface EconomyHost {
  wallet: Wallet;
  resources?: ResourceWallet;
  streak: StreakState;
  daily: DailyState;
  wheel: WheelState;
  quests: QuestsState;
}

export type BoosterKind = 'hammer' | 'shuffle' | 'moves' | 'starter';

export interface BoosterDef {
  kind: BoosterKind;
  name: string;
  icon: string;
  description: string;
  price: number;
}

export const BOOSTER_DEFS: BoosterDef[] = [
  { kind: 'hammer', name: 'Световой резец', icon: '⚒', description: 'Режет фишку или печать в клетке без расхода хода', price: 80 },
  { kind: 'shuffle', name: 'Ветер перемен', icon: '🌀', description: 'Вихрь Искры перемешивает фишки на поле', price: 60 },
  { kind: 'moves', name: 'Часы Эфира', icon: '⏳', description: 'Добавляет 5 ходов к уровню', price: 100 },
  { kind: 'starter', name: 'Семя звезды', icon: '✦', description: 'Готовый бонус на поле до первого хода', price: 150 },
];

export interface Reward {
  coins?: number;
  crystals?: number;
  tickets?: number;
  hammer?: number;
  shuffle?: number;
  moves?: number;
  starter?: number;
}

export function addReward(wallet: Wallet, reward: Reward, resources?: ResourceWallet): void {
  wallet.coins += reward.coins ?? 0;
  if (resources) {
    resources.crystals += reward.crystals ?? 0;
    resources.tickets += reward.tickets ?? 0;
  }
  wallet.hammer += reward.hammer ?? 0;
  wallet.shuffle += reward.shuffle ?? 0;
  wallet.moves += reward.moves ?? 0;
  wallet.starter += reward.starter ?? 0;
}

export function rewardText(reward: Reward): string {
  const parts: string[] = [];
  if (reward.coins) parts.push(`${reward.coins} монет`);
  if (reward.crystals) parts.push(`${reward.crystals} кристаллов`);
  if (reward.tickets) parts.push(`${reward.tickets} билетов ветра`);
  if (reward.hammer) parts.push(`световой резец ×${reward.hammer}`);
  if (reward.shuffle) parts.push(`ветер перемен ×${reward.shuffle}`);
  if (reward.moves) parts.push(`часы Эфира ×${reward.moves}`);
  if (reward.starter) parts.push(`семя звезды ×${reward.starter}`);
  return parts.join(' + ') || '—';
}

export function rewardIcon(reward: Reward): string {
  if (reward.coins) return '🪙';
  if (reward.crystals) return '💎';
  if (reward.tickets) return '🪶';
  if (reward.hammer) return '⚒';
  if (reward.shuffle) return '🌀';
  if (reward.moves) return '⏳';
  if (reward.starter) return '✦';
  return '✦';
}

// ─────────────────────────────── даты (по устройству, офлайн)

export function localDayKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDayKey(day: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  if (!m) return null;
  const date = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Number.isNaN(date.getTime()) ? null : date;
}

export function shiftDayKey(day: string, deltaDays: number): string {
  const d = parseDayKey(day) ?? new Date();
  d.setDate(d.getDate() + deltaDays);
  return localDayKey(d);
}

/** Ключ недели (понедельник — её первый день). */
export function weekKeyFor(day: string): string {
  const d = parseDayKey(day) ?? new Date();
  const offset = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - offset);
  return localDayKey(d);
}

// ─────────────────────────────── ежедневные подарки (цикл 7 дней)

export const DAILY_REWARDS: Reward[] = [
  { coins: 150, crystals: 2 },
  { coins: 250, crystals: 5 },
  { hammer: 2, coins: 100 },
  { coins: 350, tickets: 1 },
  { shuffle: 2, moves: 1, crystals: 8 },
  { coins: 500, tickets: 2, starter: 1 },
  { coins: 1000, crystals: 25, tickets: 3, hammer: 2, moves: 3 },
];

export function dailyClaimable(host: EconomyHost, today: string): boolean {
  const last = host.daily.lastClaimDay;
  if (last === today) return false;
  // Часы перевели назад: не даём получать подарок дважды за один день.
  if (last && last > today) return false;
  return true;
}

/** Какой подарок цикла (1..7) будет выдан при клейме; 0 — сегодня уже нельзя. */
export function dailyRewardIndexOf(host: EconomyHost, today: string): number {
  if (!dailyClaimable(host, today)) return 0;
  const last = host.daily.lastClaimDay;
  if (last && shiftDayKey(today, -1) === last) return (host.daily.cycleDay % 7) + 1;
  return 1;
}

export function claimDaily(host: EconomyHost, today: string, unlockedLevel = 1501): Reward | null {
  if (!isDailyUnlocked(unlockedLevel)) return null;
  const index = dailyRewardIndexOf(host, today);
  if (index <= 0) return null;
  const reward = DAILY_REWARDS[index - 1]!;
  addReward(host.wallet, reward, host.resources);
  host.daily.lastClaimDay = today;
  host.daily.cycleDay = index;
  return reward;
}

// ─────────────────────────────── колесо удачи

export interface WheelSlice {
  short: string;
  title: string;
  reward: Reward;
  /** Взвешенные шансы (этап 3): чем больше вес, тем чаще выпадает сектор. */
  weight: number;
}

export const WHEEL_SLICES: WheelSlice[] = [
  { short: '100', title: '100 монет', reward: { coins: 100 }, weight: 10 },
  { short: '💎3', title: '3 кристалла света', reward: { crystals: 3 }, weight: 8 },
  { short: '⚒', title: 'Световой резец', reward: { hammer: 1 }, weight: 8 },
  { short: '150', title: '150 монет', reward: { coins: 150 }, weight: 9 },
  { short: '🌀', title: 'Ветер перемен', reward: { shuffle: 1 }, weight: 7 },
  { short: '200', title: '200 монет', reward: { coins: 200 }, weight: 8 },
  { short: '🪶', title: 'Билет ветра и 80 монет', reward: { tickets: 1, coins: 80 }, weight: 6 },
  { short: '⏳', title: 'Часы Эфира: +1 ход', reward: { moves: 1 }, weight: 6 },
  { short: '250', title: '250 монет', reward: { coins: 250 }, weight: 6 },
  { short: '💎8', title: '8 кристаллов света', reward: { crystals: 8 }, weight: 4 },
  { short: '✦', title: 'Семя звезды', reward: { starter: 1 }, weight: 4 },
  { short: '⚒×2', title: 'Два световых резца и 80 монет', reward: { hammer: 2, coins: 80 }, weight: 3 },
  { short: '🌀×2', title: 'Два ветра перемен', reward: { shuffle: 2 }, weight: 3 },
  { short: '400', title: '400 монет и 5 кристаллов света', reward: { coins: 400, crystals: 5 }, weight: 2 },
  { short: '650', title: '650 монет, билет ветра и световой резец', reward: { coins: 650, tickets: 1, hammer: 1 }, weight: 1 },
  { short: '★', title: 'Сердце рассвета: 1200 монет и 15 кристаллов света', reward: { coins: 1200, crystals: 15 }, weight: 1 },
];

/** Суммарный вес всех секторов колеса (этап 3: взвешенные шансы вместо равномерных). */
export const WHEEL_TOTAL_WEIGHT = WHEEL_SLICES.reduce((sum, s) => sum + s.weight, 0);

/** Шанс сектора в процентах (для подсказки игроку под колесом). */
export function wheelSliceChance(index: number): number {
  const slice = WHEEL_SLICES[index];
  return slice ? (slice.weight / WHEEL_TOTAL_WEIGHT) * 100 : 0;
}

export function wheelClaimable(host: EconomyHost, today: string): boolean {
  const last = host.wheel.lastSpinDay;
  if (last === today) return false;
  if (last && last > today) return false;
  return true;
}

export function spinWheel(host: EconomyHost, today: string, rand: () => number = Math.random, unlockedLevel = 1501): { index: number; slice: WheelSlice } | null {
  if (!isWheelUnlocked(unlockedLevel)) return null;
  if (!wheelClaimable(host, today)) return null;
  // Взвешенный выбор: rand ∈ [0,1) умножается на суммарный вес, сектор
  // выбирается по накопленным интервалам весов (этап 3).
  let roll = Math.min(0.999999999, Math.max(0, rand())) * WHEEL_TOTAL_WEIGHT;
  let index = WHEEL_SLICES.length - 1;
  for (let i = 0; i < WHEEL_SLICES.length; i++) {
    roll -= WHEEL_SLICES[i]!.weight;
    if (roll < 0) { index = i; break; }
  }
  const slice = WHEEL_SLICES[index]!;
  addReward(host.wallet, slice.reward, host.resources);
  host.wheel.lastSpinDay = today;
  return { index, slice };
}

// ─────────────────────────────── задания и недельный сундук

export const WEEKLY_CHEST_TARGET = 9;
export const WEEKLY_CHEST_REWARD: Reward = { coins: 250, hammer: 1, shuffle: 1, starter: 1 };

function plural(n: number, one: string, few: string, many: string): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
  return many;
}

export function questTitle(kind: QuestKind, target: number): string {
  switch (kind) {
    case 'win':
      return `Доведи маршрут до конца: ${target} ${plural(target, 'победа', 'победы', 'побед')}`;
    case 'tokens':
      return `Собери ${target} ${plural(target, 'осколок света', 'осколка света', 'осколков света')}`;
    case 'obstacles':
      return `Сними ${target} ${plural(target, 'печать Забвения', 'печати Забвения', 'печатей Забвения')}`;
    case 'score':
      return `Набери ${target} ${plural(target, 'очко сияния', 'очка сияния', 'очков сияния')}`;
    case 'boosters':
      return `Призови дар Искры ${target} ${plural(target, 'раз', 'раза', 'раз')}`;
    case 'specials':
      return `Зажги ${target} ${plural(target, 'бонус Эфира', 'бонуса Эфира', 'бонусов Эфира')}`;
  }
}

function questPlan(kind: QuestKind, rng: Rng): { target: number; reward: number } {
  switch (kind) {
    case 'win': {
      const target = 2 + rng.int(2);
      return { target, reward: 220 + target * 60 };
    }
    case 'tokens': {
      const target = 120 + rng.int(8) * 20;
      return { target, reward: 300 };
    }
    case 'obstacles': {
      const target = 8 + rng.int(6) * 2;
      return { target, reward: 280 };
    }
    case 'score': {
      const target = 2000 + rng.int(7) * 500;
      return { target, reward: 320 };
    }
    case 'boosters': {
      const target = 1 + rng.int(2);
      return { target, reward: 180 + target * 90 };
    }
    case 'specials': {
      const target = 5 + rng.int(6);
      return { target, reward: 350 };
    }
  }
}

/** Три задания дня: одинаковые для одной даты устройства, без сервера. */
export function generateDailyQuests(day: string): QuestItemState[] {
  const rng = createRng(hashSeed('quests', day));
  const kinds = rng.shuffle([...QUEST_KINDS]).slice(0, 3);
  kinds.sort((a, b) => QUEST_KINDS.indexOf(a) - QUEST_KINDS.indexOf(b));
  return kinds.map((kind, i) => {
    const { target, reward } = questPlan(kind, rng);
    return { id: `${day}-${i}-${kind}`, kind, target, progress: 0, reward, claimed: false };
  });
}

/** Обновляет задания при смене дня и недельный сундук при смене недели. */
export function ensureQuests(host: EconomyHost, today: string): void {
  if (host.quests.day !== today || host.quests.items.length === 0) {
    host.quests.day = today;
    host.quests.items = generateDailyQuests(today);
  }
  const week = weekKeyFor(today);
  if (host.quests.weekly.weekKey !== week) {
    host.quests.weekly = { weekKey: week, progress: 0, claimed: false };
  }
}

export function addQuestProgress(host: EconomyHost, kind: QuestKind, amount: number): QuestItemState[] {
  const completed: QuestItemState[] = [];
  if (amount <= 0) return completed;
  for (const q of host.quests.items) {
    if (q.kind !== kind || q.claimed) continue;
    if (q.progress >= q.target) continue;
    q.progress = Math.min(q.target, q.progress + amount);
    if (q.progress >= q.target) completed.push(q);
  }
  return completed;
}

export function claimQuest(host: EconomyHost, id: string, unlockedLevel = 1501): QuestItemState | null {
  if (!isQuestsUnlocked(unlockedLevel)) return null;
  const q = host.quests.items.find((item) => item.id === id);
  if (!q || q.claimed || q.progress < q.target) return null;
  q.claimed = true;
  host.wallet.coins += q.reward;
  if (!host.quests.weekly.claimed) {
    host.quests.weekly.progress = Math.min(WEEKLY_CHEST_TARGET, host.quests.weekly.progress + 1);
  }
  return q;
}

export function weeklyChestClaimable(host: EconomyHost): boolean {
  return !host.quests.weekly.claimed && host.quests.weekly.progress >= WEEKLY_CHEST_TARGET;
}

export function claimWeeklyChest(host: EconomyHost, unlockedLevel = 1501): boolean {
  if (!isQuestsUnlocked(unlockedLevel)) return false;
  if (!weeklyChestClaimable(host)) return false;
  host.quests.weekly.claimed = true;
  addReward(host.wallet, WEEKLY_CHEST_REWARD, host.resources);
  return true;
}

// ─────────────────────────────── лавка

export function buyBooster(host: EconomyHost, kind: BoosterKind): boolean {
  const def = BOOSTER_DEFS.find((b) => b.kind === kind);
  if (!def || host.wallet.coins < def.price) return false;
  host.wallet.coins -= def.price;
  host.wallet[kind] += 1;
  return true;
}

// ─────────────────────────────── серия побед и награды за уровни

export const STREAK_BONUSES: Record<number, Reward> = {
  3: { coins: 100, starter: 1 },
  5: { coins: 200, hammer: 1 },
  10: { coins: 500, starter: 2 },
};

export function streakBonusFor(streak: number): Reward | null {
  return STREAK_BONUSES[streak] ?? null;
}

/** Сколько стартовых бонусов дарит текущая серия побед в начале уровня. */
export function startingSpecialsForStreak(streak: number): number {
  if (streak >= 10) return 2;
  if (streak >= 3) return 1;
  return 0;
}

export function levelCoinReward(stars: number, won: boolean): number {
  if (!won) return 5;
  return 25 + Math.max(1, Math.min(3, stars)) * 15;
}

/** Итог уровня по монетам и серии побед. Ничего не сохраняет — только считает. */
export function applyLevelOutcome(
  host: EconomyHost,
  won: boolean,
  stars: number,
  coinBonusPct = 0,
): { coins: number; streak: number; streakBest: number; bonus: Reward | null; streakBroken: boolean } {
  const base = levelCoinReward(stars, won);
  const coins = Math.round(base * (1 + Math.max(0, coinBonusPct) / 100));
  host.wallet.coins += coins;
  const previousStreak = host.streak.current;
  let bonus: Reward | null = null;
  if (won) {
    host.streak.current = previousStreak + 1;
    host.streak.best = Math.max(host.streak.best, host.streak.current);
    bonus = streakBonusFor(host.streak.current);
    if (bonus) addReward(host.wallet, bonus);
  } else {
    host.streak.current = 0;
  }
  return {
    coins,
    streak: host.streak.current,
    streakBest: host.streak.best,
    bonus,
    streakBroken: !won && previousStreak > 0,
  };
}

/** Сколько наград можно забрать прямо сейчас (для красной точки в меню). */
export function claimableCount(host: EconomyHost, today: string, unlockedLevel = 1501): number {
  let n = 0;
  if (isDailyUnlocked(unlockedLevel) && dailyClaimable(host, today)) n++;
  if (isWheelUnlocked(unlockedLevel) && wheelClaimable(host, today)) n++;
  if (isQuestsUnlocked(unlockedLevel)) {
    n += host.quests.items.filter((q) => !q.claimed && q.progress >= q.target).length;
    if (weeklyChestClaimable(host)) n++;
  }
  return n;
}

/** Сумма всех разбитых/снятых препятствий в результате хода. */
export function obstacleHitsTotal(breaks: ObstacleCounts): number {
  let total = 0;
  for (const value of Object.values(breaks)) total += value;
  return total;
}
