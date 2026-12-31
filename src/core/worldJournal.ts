import { BOSS_DEFS, type BossDef } from './bosses';
import { islandEndLevel, islandStartLevel, ISLANDS, type IslandDef } from './levels';
import { KEEPERS, type KeeperDef } from './keepers';

export interface IslandEpisode {
  island: number;
  localCharacter: { name: string; title: string; emoji: string; personality: string };
  opening: string;
  meeting: string;
  conflict: string;
  recovery: string;
  finale: string;
  artifactHint: string;
}

const LOCAL_CHARACTERS = [
  ['Тея', 'Садовница голосов', '🌿', 'Слышит настроение леса и разговаривает с корнями.'],
  ['Неро', 'Смотритель порогов', '💧', 'Собирает карты течений и никогда не спорит с водой.'],
  ['Сола', 'Певица террас', '🌞', 'Поёт полям ритм, в котором созревает урожай.'],
  ['Лунь', 'Хранитель снов', '🌙', 'Записывает сны острова на серебряных листьях.'],
  ['Эллиан', 'Резчик шпилей', '💜', 'Видит в кристаллах воспоминания прежних хранителей.'],
  ['Вея', 'Пастушка ветров', '🍃', 'Знает имена всех воздушных духов и их любимые маршруты.'],
  ['Брам', 'Мастер горна', '⚒️', 'Кует ключи из звёздного света и учится не торопить огонь.'],
  ['Ирис', 'Звонарь храма', '🔔', 'Слышит правильную ноту даже в зеркальном шуме.'],
  ['Тарн', 'Архивариус руин', '🗿', 'Возвращает древним камням забытые имена.'],
  ['Эхо', 'Голос Сердца', '✨', 'Помнит первые слова Эфира и ищет нового собеседника.'],
  ['Люма', 'Проводница света', '🔆', 'Видит правильный порядок маршрута даже в полной темноте.'],
  ['Вейра', 'Собирательница ветров', '🪽', 'Слышит направление каждой воздушной клетки и умеет менять поток.'],
  ['Эллиан', 'Мастер жил', '💎', 'Читает память кристаллов и строит безопасные узоры.'],
  ['Брам', 'Мастер горна', '⚒️', 'Заряжает клетки ритмом каскадов.'],
  ['Люма', 'Проводница времени', '⏳', 'Слышит, куда повернёт падение в следующую секунду.'],
  ['Аэла', 'Картограф облаков', '☁️', 'Находит два безопасных пути даже в тумане.'],
  ['Орин', 'Собиратель мостов', '🗺️', 'Запоминает, какой пролёт восстановится следующим.'],
  ['Нива', 'Хранительница гнёзд', '🪽', 'Оставляет подсказки ветру, но никогда не закрывает дорогу.'],
  ['Илара', 'Шахтёр-исследователь', '⛏️', 'Читает звуки жил и отмечает безопасные клетки до первого шага.'],
  ['Таро', 'Лифтовик глубин', '🔷', 'Восстанавливает кристальные подъёмники и хранит карту безопасных точек.'],
  ['Севра', 'Архивист Бездны', '🧭', 'Доказывает, что даже скрытый слой имеет проходимый маршрут.'],
] as const;

const EPISODE_BEATS = [
  ['Лира находит хранительницу среди корней.', 'Корни запирают сердце и не различают друга.', 'После очищения Тея возвращает лесу его голос.', 'Корнестраж склоняет ветви и признаёт нового хранителя.', 'Осколок зелёного рассвета лежит у тихого корня.'],
  ['Каэль встречает смотрителя на мосту, которого больше нет.', 'Прилив размывает пути и уносит артефакты в порталы.', 'Неро направляет воду через восстановленный шлюз.', 'Приливень опускает волну и открывает древнюю карту.', 'Лазурный фрагмент спрятан под водяным колесом.'],
  ['Мира слышит песню Солнцегрива на выжженной террасе.', 'Жар превращает урожай в пепел и питает бурю.', 'Сола возвращает полям ритм через цепочку комбо.', 'Лев гасит гриву и оставляет хранителю золотое перо.', 'Золотой артефакт светится в первой оранжерее.'],
  ['Орен встречает Лунёя у обсерватории, где застыли сны.', 'Тьма и лёд скрывают руну, ведущую к саду.', 'Лунь собирает свет по отражениям и возвращает снам цвет.', 'Полуночник закрывает глаза и отдаёт серебряный осколок.', 'Осколок луны отмечен на карте звёзд.'],
  ['Эллиан встречает хранителей в кристаллическом эхе.', 'Каждая ошибка множит отражение и запирает шпили.', 'Кристаллы складываются в безопасный узор.', 'Аметистовый Дракон разжимает когти над ключом.', 'Осколок резонанса спрятан в зале кристаллов.'],
  ['Вея ловит на ладонь ветер, который забыл направление.', 'Потоки сдвигают поле и кружат духов по кругу.', 'Вея соединяет конвейеры в один спокойный маршрут.', 'Ветрогон становится попутным ветром для островов.', 'Перо свободного ветра хранится у воздушного змея.'],
  ['Брам встречает хранителя у остывшего горна.', 'Жар и цепи не дают выкопать звёздный ключ.', 'Мира помогает выковать новый ритм специальными фишками.', 'Звездоков отдаёт молот и признаёт мастерство.', 'Звёздная стружка лежит у наковальни.'],
  ['Ирис встречает хранителя у немого зеркала.', 'Замки отражают каждый неверный шаг и глушат алтарь.', 'Правильная последовательность света возвращает храму голос.', 'Кристаллон становится хранителем, а не испытанием.', 'Зеркальный осколок звучит в звоннице.'],
  ['Тарн показывает карту руин, на которой нет половины острова.', 'Каменные стражи сдвигают саму геометрию пути.', 'Архивариус возвращает рунам их имена.', 'Древень отступает и открывает звёздные врата.', 'Имя первого строителя высечено у древнего моста.'],
  ['Эхо встречает хранителя у Сердца Эфира.', 'Все старые конфликты сходятся в одном расколотом ритме.', 'Острова отвечают друг другу через общий свет.', 'Первый хранитель передаёт Сердце новому поколению.', 'Последний артефакт — это запись голоса самого Эфира.'],
  ['Люма встречает хранителя у разорванного маршрута.', 'Проводники гаснут, если свет зажигается не по порядку.', 'Люма возвращает маршрутам общий ритм.', 'Небесный Люмис складывает лучи в единую дорогу.', 'Осколок последовательного света хранится в призме.'],
  ['Вейра встречает хранителя на дрейфующей террасе.', 'Воздушные клетки меняют направление и уносят путь в облака.', 'Вейра учит Искру читать следующий порыв.', 'Владыка Веяния отпускает сердце лугов.', 'Перо попутного ветра спрятано у облачного причала.'],
  ['Аэла показывает два пути к облачному маяку.', 'Порыв разрушает один маршрут, но второй остаётся безопасным.', 'Аэла отмечает восстановленный пролёт на карте.', 'Облачный Страж признаёт силу выбора.', 'Метка маяка спрятана у облачного причала.'],
  ['Орин приносит карту дрейфующих мостов.', 'Пролёты исчезают между ходами и возвращаются в другом ритме.', 'Орин подсказывает, какой мост восстановится первым.', 'Мостовой Страж складывает карту обратно.', 'Фрагмент высот лежит у старого моста.'],
  ['Нива встречает Искру у гнёзд ветров.', 'Разлом путает гнёзда, но не закрывает путь.', 'Нива оставляет необязательную подсказку о безопасном шаге.', 'Хранительница Гнёзд открывает воздушное сердце.', 'Перо попутного ветра ждёт в самом высоком гнезде.'],
  ['Илара встречает Искру у входа в подземную жилу.', 'Тьма скрывает карту, но кристальный резонанс открывает клетки после успешных ходов.', 'Илара отмечает первую безопасную точку.', 'Глубинный Страж признаёт безопасный путь.', 'Первый образец жилы лежит у шахтного фонаря.'],
  ['Таро запускает первый кристальный лифт.', 'Обвалы разрывают прямую дорогу, но лифты сохраняют исследование.', 'Таро восстанавливает безопасный подъёмник.', 'Лифтовой Колосс опускает защитный щит.', 'Ключ глубины спрятан у пункта разведки.'],
  ['Севра показывает архив последнего слоя.', 'Бездна скрывает маршрут, но ни одна открытая область не перекрывает путь победы.', 'Севра доказывает проходимость глубин.', 'Хранитель Глубин передаёт компас новому хранителю.', 'Запись первого исследователя хранится у последнего лифта.'],
] as const;

const ISLAND_11_JOURNAL_BOSS: BossDef = {
  id: 'boss-mirror-tide',
  island: 11,
  name: 'Нерешённый Прилив',
  title: 'Босс Зеркальных отмелей',
  icon: '🪞',
  intro: 'Отражённая вода возвращает каждый незавершённый ход.',
  hp: 1,
  moves: 1,
  attackEvery: 1,
  attack: { kind: 'fog', count: 1, text: 'Прилив скрывает отражение.' },
  reward: { coins: 1 },
  arena: { width: 8, height: 8, colors: 6, seed: 11330 },
};

const ISLAND_12_JOURNAL_BOSS: BossDef = {
  id: 'boss-lumis', island: 12, name: 'Небесный Люмис', title: 'Босс Маршрутов света', icon: '🔆',
  intro: 'Порядок света меняется после каждого неверного шага.', hp: 2, moves: 18, attackEvery: 3,
  attack: { kind: 'fog', count: 1, text: 'Люмис гасит один проводник.' },
  phases: [
    { title: 'Разорванный маршрут', attack: { kind: 'fog', count: 1, text: 'Люмис гасит один проводник.' } },
    { title: 'Последний луч', attack: { kind: 'chain', count: 1, text: 'Люмис связывает клетку цепью.' }, event: 'heart', eventText: 'Маршрут света меняет порядок.' },
  ], reward: { coins: 180 }, arena: { width: 8, height: 8, colors: 6, seed: 12400 },
};

const ISLAND_14_JOURNAL_BOSS: BossDef = { id:'boss-amethyst-dragon', island:14, name:'Аметистовый Дракон', title:'Босс Кристаллических жил', icon:'🐉', intro:'Жилы меняют соседние клетки в два такта.', hp:3, moves:18, attackEvery:3, attack:{kind:'stone',count:1,text:'Дракон запечатывает жилу камнем.'}, phases:[{title:'Гул жил',attack:{kind:'stone',count:1,text:'Жила становится камнем.'}},{title:'Разлом',attack:{kind:'chain',count:1,text:'Кристалл связывает клетку.'}}], reward:{coins:220}, arena:{width:8,height:8,colors:6,seed:14600} };
const ISLAND_15_JOURNAL_BOSS: BossDef = { id:'boss-starforge', island:15, name:'Звездоков', title:'Босс Кузнечных клеток', icon:'⚒️', intro:'Горн заряжается каждым каскадом.', hp:3, moves:18, attackEvery:3, attack:{kind:'heat',count:1,text:'Горн перегревает клетку.'}, phases:[{title:'Искра',attack:{kind:'heat',count:1,text:'Кузня раскаляется.'}},{title:'Плавка',attack:{kind:'crate',count:1,text:'Кузня ставит ящик.'}}], reward:{coins:240}, arena:{width:8,height:8,colors:6,seed:15600} };
const ISLAND_16_JOURNAL_BOSS: BossDef = { id:'boss-timekeeper', island:16, name:'Хранитель Времени', title:'Босс Временной гравитации', icon:'⏳', intro:'Направление падения меняется после каждого хода.', hp:3, moves:18, attackEvery:3, attack:{kind:'ice',count:1,text:'Время замораживает клетку.'}, phases:[{title:'Замедление',attack:{kind:'ice',count:1,text:'Падение замедлено.'}},{title:'Переворот',attack:{kind:'vine',count:1,text:'Путь обвит корнями.'}}], reward:{coins:260}, arena:{width:8,height:8,colors:6,seed:16600} };
const ISLAND_17_JOURNAL_BOSS: BossDef = { id:'boss-cloud-warden', island:17, name:'Облачный Страж', title:'Босс Облачных лабиринтов', icon:'☁️', intro:'Страж разрывает один пролёт, но второй маршрут остаётся открытым.', hp:3, moves:18, attackEvery:3, attack:{kind:'fog',count:1,text:'Страж окутывает пролёт туманом.'}, reward:{coins:280}, arena:{width:8,height:8,colors:6,seed:17900} };
const ISLAND_18_JOURNAL_BOSS: BossDef = { id:'boss-bridge-warden', island:18, name:'Мостовой Страж', title:'Босс Дрейфующих мостов', icon:'🗺️', intro:'Каждый удар смещает карту, но маршрут можно восстановить.', hp:3, moves:18, attackEvery:3, attack:{kind:'crate',count:1,text:'Страж ставит ящик на пролёте.'}, reward:{coins:300}, arena:{width:8,height:8,colors:6,seed:18900} };
const ISLAND_19_JOURNAL_BOSS: BossDef = { id:'boss-nest-warden', island:19, name:'Хранительница Гнёзд', title:'Босс Гнёзд ветров', icon:'🪽', intro:'Она проверяет ритм ветра, но не закрывает необязательные встречи.', hp:3, moves:18, attackEvery:3, attack:{kind:'vine',count:1,text:'Ветер оплетает гнездо корнями.'}, reward:{coins:320}, arena:{width:8,height:8,colors:6,seed:19900} };
const ISLAND_20_JOURNAL_BOSS: BossDef = { id:'boss-depth-20', island:20, name:'Глубинный Страж', title:'Хранитель Подземных жил', icon:'⛏️', intro:'Кристальный резонанс открывает безопасный участок.', hp:3, moves:18, attackEvery:3, attack:{kind:'stone',count:1,text:'Страж запечатывает шахту камнем.'}, reward:{coins:340}, arena:{width:8,height:8,colors:6,seed:20900} };
const ISLAND_21_JOURNAL_BOSS: BossDef = { id:'boss-depth-21', island:21, name:'Лифтовой Колосс', title:'Хранитель Кристальных шахт', icon:'🔷', intro:'Безопасные точки сохраняют исследование.', hp:3, moves:18, attackEvery:3, attack:{kind:'chain',count:1,text:'Колосс связывает подъёмник цепью.'}, reward:{coins:360}, arena:{width:8,height:8,colors:6,seed:21900} };
const ISLAND_22_JOURNAL_BOSS: BossDef = { id:'boss-depth-22', island:22, name:'Хранитель Глубин', title:'Исследователь Бездны Эфира', icon:'🧭', intro:'Последний слой открывается безопасным исследованием.', hp:3, moves:18, attackEvery:3, attack:{kind:'fog',count:1,text:'Хранитель окутывает карту туманом.'}, reward:{coins:380}, arena:{width:8,height:8,colors:6,seed:22900} };

const ISLAND_13_JOURNAL_BOSS: BossDef = {
  id: 'boss-wind-crown', island: 13, name: 'Владыка Веяния', title: 'Босс Небесных лугов', icon: '🪽',
  intro: 'Каждый порыв меняет направление падения.', hp: 2, moves: 18, attackEvery: 3,
  attack: { kind: 'ice', count: 1, text: 'Веяние замораживает воздушную клетку.' },
  phases: [
    { title: 'Попутный ветер', attack: { kind: 'ice', count: 1, text: 'Веяние замораживает воздушную клетку.' } },
    { title: 'Буря над лугами', attack: { kind: 'vine', count: 1, text: 'Веяние опутывает поток лианой.' }, event: 'roots', eventText: 'Направления потоков меняются.' },
  ], reward: { coins: 200 }, arena: { width: 8, height: 8, colors: 6, seed: 12500 },
};

export const ISLAND_EPISODES: IslandEpisode[] = ISLANDS.map((island, index) => {
  const [name, title, emoji, personality] = LOCAL_CHARACTERS[index] ?? LOCAL_CHARACTERS[0]!;
  const beats = EPISODE_BEATS[index] ?? EPISODE_BEATS[0]!;
  return {
    island: island.id,
    localCharacter: { name, title, emoji, personality },
    opening: island.campaign.opening,
    meeting: beats[0],
    conflict: `${island.campaign.conflict} ${beats[1]}`,
    recovery: `${beats[2]} ${island.campaign.restorationReward.description}`,
    finale: `${beats[3]} ${island.campaign.restorationReward.name}.`,
    artifactHint: beats[4],
  };
});

export function episodeForIsland(islandId: number): IslandEpisode | undefined {
  return ISLAND_EPISODES.find((episode) => episode.island === islandId);
}

export function bossForEpisode(islandId: number): BossDef | undefined {
  if (islandId === 11) return ISLAND_11_JOURNAL_BOSS;
  if (islandId === 12) return ISLAND_12_JOURNAL_BOSS;
  if (islandId === 13) return ISLAND_13_JOURNAL_BOSS;
  if (islandId === 14) return ISLAND_14_JOURNAL_BOSS;
  if (islandId === 15) return ISLAND_15_JOURNAL_BOSS;
  if (islandId === 16) return ISLAND_16_JOURNAL_BOSS;
  if (islandId === 17) return ISLAND_17_JOURNAL_BOSS;
  if (islandId === 18) return ISLAND_18_JOURNAL_BOSS;
  if (islandId === 19) return ISLAND_19_JOURNAL_BOSS;
  if (islandId === 20) return ISLAND_20_JOURNAL_BOSS;
  if (islandId === 21) return ISLAND_21_JOURNAL_BOSS;
  if (islandId === 22) return ISLAND_22_JOURNAL_BOSS;
  return BOSS_DEFS.find((boss) => boss.island === islandId);
}

export function journalIslandState(host: { progress: { unlocked: number; stars: Record<string, number> }; islands: { restored: Record<string, number> }; bosses: { defeated: string[] }; collections: { artifacts: string[] } }, island: IslandDef): 'locked' | 'discovered' | 'restored' | 'complete' {
  const unlocked = host.progress.unlocked >= islandStartLevel(island.id);
  if (!unlocked) return 'locked';
  const restored = Number(host.islands.restored[String(island.id)] ?? 0);
  const boss = bossForEpisode(island.id);
  const defeated = boss ? host.bosses.defeated.includes(boss.id) : false;
  if (defeated && restored >= 6) return 'complete';
  if (restored > 0 || Number(host.progress.stars[String(islandEndLevel(island.id))] ?? 0) > 0) return 'restored';
  return 'discovered';
}

export function unlockedKeeperIds(host: { progress: { unlocked: number }; bosses: { defeated: string[] }; collections: { artifacts: string[] } }): string[] {
  const ids = new Set<string>(['lyra']);
  if (host.progress.unlocked >= 30) ids.add('kael');
  if (host.bosses.defeated.length > 0) ids.add('mira');
  if (host.collections.artifacts.length > 0) ids.add('oren');
  return KEEPERS.filter((keeper: KeeperDef) => ids.has(keeper.id)).map((keeper) => keeper.id);
}
