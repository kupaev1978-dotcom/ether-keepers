import { addReward, localDayKey, parseDayKey, type ResourceWallet, type Reward, type Wallet } from './economy';

/**
 * Сезонные офлайн-события. Идут по дате устройства: четыре сезона сменяют
 * друг друга по календарю, поэтому событие активно всегда, а прогресс не
 * зависит от сервера.
 */

export interface SeasonDef {
  id: string;
  name: string;
  icon: string;
  /** Месяцы года (1..12), в которые идёт сезон. */
  months: number[];
  description: string;
  accent: string;
}

export const SEASONS: SeasonDef[] = [
  {
    id: 'winter',
    name: 'Зимняя сказка',
    icon: '❄️',
    months: [12, 1, 2],
    description: 'Морозные узоры и тёплые огни: собирай очки события и получай награды всю зиму.',
    accent: '#7dd3fc',
  },
  {
    id: 'spring',
    name: 'Весеннее пробуждение',
    icon: '🌸',
    months: [3, 4, 5],
    description: 'Острова оживают после стужи. Играй и собирай очки весеннего события.',
    accent: '#f9a8d4',
  },
  {
    id: 'summer',
    name: 'Летнее солнцестояние',
    icon: '☀️',
    months: [6, 7, 8],
    description: 'Самый долгий день года зовёт в путь. Награды ждут каждого хранителя.',
    accent: '#fbbf24',
  },
  {
    id: 'autumn',
    name: 'Осенний урожай',
    icon: '🍂',
    months: [9, 10, 11],
    description: 'Собери урожай звёзд и очков события до первых холодов.',
    accent: '#fb923c',
  },
];

export const SEASON_IDS: string[] = SEASONS.map((s) => s.id);

export function seasonById(id: string): SeasonDef | undefined {
  return SEASONS.find((s) => s.id === id);
}

/** Сезон, который идёт в этот день по календарю устройства. */
export function activeSeason(day: string): SeasonDef {
  const date = parseDayKey(day) ?? new Date();
  const month = date.getMonth() + 1;
  return SEASONS.find((s) => s.months.includes(month)) ?? (SEASONS[0] as SeasonDef);
}

export interface EventMilestoneDef {
  id: string;
  points: number;
  reward: Reward;
}

export const EVENT_MILESTONES: EventMilestoneDef[] = [
  { id: 'm1', points: 60, reward: { coins: 80, tickets: 1 } },
  { id: 'm2', points: 150, reward: { coins: 60, hammer: 1, crystals: 4 } },
  { id: 'm3', points: 280, reward: { coins: 160, starter: 1, tickets: 2 } },
];

export const EVENT_MILESTONE_IDS: string[] = EVENT_MILESTONES.map((m) => m.id);

export interface EventState {
  /** Id сезона, для которого накоплены очки; пусто — событие ещё не начиналось. */
  season: string;
  points: number;
  claimed: string[];
  /** Сезоны, в которых получены все награды (хранятся навсегда). */
  completed: string[];
}

export function defaultEventState(): EventState {
  return { season: '', points: 0, claimed: [], completed: [] };
}

export interface EventHost {
  events: EventState;
  wallet: Wallet;
  resources?: ResourceWallet;
}

export const EVENT_POINTS_DUEL_WIN = 12;
export const EVENT_POINTS_DUEL_DRAW = 5;
export const EVENT_POINTS_BOSS_WIN = 40;
export const EVENT_POINTS_BOSS_REPEAT = 12;
export const EVENT_TICKET_COST = 1;
export const EVENT_TICKET_POINTS = 20;

/** Очки события за победу на уровне: 15, 20 или 25 в зависимости от звёзд. */
export function eventPointsForLevel(stars: number): number {
  return 10 + Math.max(1, Math.min(3, Math.round(stars))) * 5;
}

/**
 * Следит, чтобы в сохранении было событие текущего сезона. При смене сезона
 * очки и полученные награды текущего сезона сбрасываются, а список пройденных
 * сезонов остаётся.
 */
export function ensureSeason(host: { events: EventState }, day: string = localDayKey()): SeasonDef {
  const season = activeSeason(day);
  if (host.events.season !== season.id) {
    host.events.season = season.id;
    host.events.points = 0;
    host.events.claimed = [];
  }
  return season;
}

/** Добавляет очки события текущего сезона и возвращает, сколько начислено. */
export function addEventPoints(host: { events: EventState }, day: string, amount: number): number {
  ensureSeason(host, day);
  const add = Math.max(0, Math.floor(amount));
  if (add <= 0) return 0;
  host.events.points = Math.min(999999, host.events.points + add);
  return add;
}

/** Билет — необязательное ускорение сезонного события, а не плата за уровень. */
export function boostEventWithTicket(host: EventHost, day: string): boolean {
  if (!host.resources || host.resources.tickets < EVENT_TICKET_COST) return false;
  host.resources.tickets -= EVENT_TICKET_COST;
  addEventPoints(host, day, EVENT_TICKET_POINTS);
  return true;
}

export function eventClaimableCount(host: { events: EventState }, day: string): number {
  ensureSeason(host, day);
  let n = 0;
  for (const milestone of EVENT_MILESTONES) {
    if (!host.events.claimed.includes(milestone.id) && host.events.points >= milestone.points) n++;
  }
  return n;
}

export interface EventMilestoneView {
  def: EventMilestoneDef;
  claimed: boolean;
  claimable: boolean;
}

export interface EventView {
  season: SeasonDef;
  points: number;
  milestones: EventMilestoneView[];
  completed: SeasonDef[];
}

export function eventView(host: { events: EventState }, day: string): EventView {
  const season = ensureSeason(host, day);
  const completed = host.events.completed
    .map((id) => seasonById(id))
    .filter((s): s is SeasonDef => !!s);
  return {
    season,
    points: host.events.points,
    milestones: EVENT_MILESTONES.map((def) => ({
      def,
      claimed: host.events.claimed.includes(def.id),
      claimable: !host.events.claimed.includes(def.id) && host.events.points >= def.points,
    })),
    completed,
  };
}

export interface EventClaimResult {
  milestone: EventMilestoneDef;
  reward: Reward;
  season: SeasonDef;
  /** Именно эта награда завершила все награды сезона. */
  newlyCompleted: boolean;
}

export function claimEventMilestone(host: EventHost, day: string, milestoneId: string): EventClaimResult | null {
  const season = ensureSeason(host, day);
  const milestone = EVENT_MILESTONES.find((m) => m.id === milestoneId);
  if (!milestone) return null;
  if (host.events.claimed.includes(milestone.id)) return null;
  if (host.events.points < milestone.points) return null;
  host.events.claimed.push(milestone.id);
  addReward(host.wallet, milestone.reward, host.resources);
  const allClaimed = EVENT_MILESTONES.every((m) => host.events.claimed.includes(m.id));
  let newlyCompleted = false;
  if (allClaimed && !host.events.completed.includes(season.id)) {
    host.events.completed.push(season.id);
    newlyCompleted = true;
  }
  return { milestone, reward: milestone.reward, season, newlyCompleted };
}
