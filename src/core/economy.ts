import { createRng, hashSeed, type Rng } from './rng';
import type { ObstacleCounts } from './types';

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
  { kind: 'hammer', name: 'Молот', icon: '🔨', description: 'Разбивает фишку или препятствие в клетке', price: 80 },
  { kind: 'shuffle', name: 'Перемешивание', icon: '🔀', description: 'Перемешивает фишки на поле', price: 60 },
  { kind: 'moves', name: 'Дополнительные ходы', icon: '➕', description: 'Добавляет 5 ходов к уровню', price: 100 },
  { kind: 'starter', name: 'Стартовый бонус', icon: '✨', description: 'Бонус на поле до первого хода', price: 150 },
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
  if (reward.tickets) parts.push(`${reward.tickets} билетов`);
  if (reward.hammer) parts.push(`молот ×${reward.hammer}`);
  if (reward.shuffle) parts.push(`перемешивание ×${reward.shuffle}`);
  if (reward.moves) parts.push(`ходы ×${reward.moves}`);
  if (reward.starter) parts.push(`стартовый бонус ×${reward.starter}`);
  return parts.join(' + ') || '—';
}

export function rewardIcon(reward: Reward): string {
  if (reward.coins) return '🪙';
  if (reward.crystals) return '💎';
  if (reward.tickets) return '🎟️';
  if (reward.hammer) return '🔨';
  if (reward.shuffle) return '🔀';
  if (reward.moves) return '➕';
  if (reward.starter) return '✨';
  return '🎁';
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

export function claimDaily(host: EconomyHost, today: string): Reward | null {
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
}

export const WHEEL_SLICES: WheelSlice[] = [
  { short: '💰', title: '250 монет', reward: { coins: 250 } },
  { short: '🔨×2', title: 'Два молота', reward: { hammer: 2, coins: 80 } },
  { short: '💎', title: '10 кристаллов', reward: { crystals: 10 } },
  { short: '🔀×2', title: 'Два перемешивания', reward: { shuffle: 2 } },
  { short: '🎟️', title: '2 билета события', reward: { tickets: 2, coins: 120 } },
  { short: '➕', title: '3 дополнительных хода', reward: { moves: 3 } },
  { short: '✨', title: 'Стартовый бонус и 150 монет', reward: { starter: 1, coins: 150 } },
  { short: '💰💎', title: '400 монет и 5 кристаллов', reward: { coins: 400, crystals: 5 } },
  { short: '🎁', title: 'Большой сундук: 650 монет, билет и молот', reward: { coins: 650, tickets: 1, hammer: 1 } },
  { short: '🌟', title: 'Джекпот: 1200 монет и 15 кристаллов', reward: { coins: 1200, crystals: 15 } },
];

export function wheelClaimable(host: EconomyHost, today: string): boolean {
  const last = host.wheel.lastSpinDay;
  if (last === today) return false;
  if (last && last > today) return false;
  return true;
}

export function spinWheel(host: EconomyHost, today: string, rand: () => number = Math.random): { index: number; slice: WheelSlice } | null {
  if (!wheelClaimable(host, today)) return null;
  const index = Math.min(WHEEL_SLICES.length - 1, Math.max(0, Math.floor(rand() * WHEEL_SLICES.length)));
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
      return `Победи в ${target} ${plural(target, 'уровне', 'уровнях', 'уровнях')}`;
    case 'tokens':
      return `Убери ${target} ${plural(target, 'фишку', 'фишки', 'фишек')}`;
    case 'obstacles':
      return `Разбей ${target} ${plural(target, 'препятствие', 'препятствия', 'препятствий')}`;
    case 'score':
      return `Набери ${target} ${plural(target, 'очко', 'очка', 'очков')}`;
    case 'boosters':
      return `Используй ${target} ${plural(target, 'бустер', 'бустера', 'бустеров')}`;
    case 'specials':
      return `Создай ${target} ${plural(target, 'бонус', 'бонуса', 'бонусов')}`;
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

export function claimQuest(host: EconomyHost, id: string): QuestItemState | null {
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

export function claimWeeklyChest(host: EconomyHost): boolean {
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
export function claimableCount(host: EconomyHost, today: string): number {
  let n = 0;
  if (dailyClaimable(host, today)) n++;
  if (wheelClaimable(host, today)) n++;
  n += host.quests.items.filter((q) => !q.claimed && q.progress >= q.target).length;
  if (weeklyChestClaimable(host)) n++;
  return n;
}

/** Сумма всех разбитых/снятых препятствий в результате хода. */
export function obstacleHitsTotal(breaks: ObstacleCounts): number {
  let total = 0;
  for (const value of Object.values(breaks)) total += value;
  return total;
}
