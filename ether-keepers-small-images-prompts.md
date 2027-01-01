# Ether Keepers — мелкие изображения: где их не хватает и промпты для генерации

**Дата:** 2027-01-02. **Игра:** «Хранители Эфира», версия 0.19.3.
**Назначение:** полный инвентарь мест, где сейчас вместо тематических растровых картинок стоят SVG-генераторы, процедурные силуэты или эмодзи, — и готовые промпты для внешней генерации каждого изображения.

**Статус:** шесть сюжетных сцен уже сгенерированы, приняты и встроены в игру в версии 0.19.3: `story-egg.webp`, `story-tree.webp`, `story-breath.webp`, `story-fusion.webp`, `story-fox.webp`, `story-journey.webp` (1920×1080, 140–361 КБ). Из этого файла они удалены; ниже — только недостающие изображения.

**Правило пользователя:** в игре не должно быть SVG-картинок нигде — везде тематические изображения в едином стиле игры. Ниже — все такие места, найденные аудитом по коду (`src/render/*`, `src/ui/*`, `src/core/rulesBook.ts`, `index.html`, данные коллекций/достижений/событий).

---

## 1. Инвентарь: что сейчас стоит вместо картинок

### 1.1. Книга правил (раздел «Книга мастеров»)

Страницы генерируются кодом (`src/core/rulesBook.ts`, функции `boardArt/bonusArt/bossArt/magicArt/obstacleArt/reflectionArt`). Нужны отдельные растровые иллюстрации на каждую страницу:

| # | Файл | Страница | Сейчас |
|---|---|---|---|
| 1 | `rules-basics.webp` | Как играть | `boardArt()` |
| 2 | `rules-rocket.webp` | Стрела рассвета | `bonusArt('rocket')` |
| 3 | `rules-bomb.webp` | Ядро Эфира | `bonusArt('bomb')` |
| 4 | `rules-dragon.webp` | Вестник Эфира | `bonusArt('dragon')` |
| 5 | `rules-sphere.webp` | Резонансная сфера | `bonusArt('sphere')` |
| 6–17 | `rules-obstacle-<kind>.webp` | 12 страниц препятствий: ice «Ледяная печать», fog «Туман забвения», dark «Затмение», chain «Путы», crate «Запечатанный узел», stone «Руинный блок», vine «Лианы забвения», lock «Печать замка», heat «Раскалённая печать», root «Корни скверны», thorn «Шипы забвения», mirror «Зеркальная печать» | `obstacleArt(kind)` |
| 18 | `rules-reflection.webp` | Отражение Эфира | `reflectionArt()` |
| 19 | `rules-resonance.webp` | Резонанс Эфира | `magicArt(...)` |
| 20–25 | `rules-ability-<id>.webp` | 6 способностей: Огненное дыхание, Цепная молния, Эфирный вихрь, Звёздный дождь, Кристальный взрыв, Сердце Эфира | `magicArt(icon)` |
| 26–28 | `rules-fusion-<id>.webp` | 3 слияния стихий: steam-burst, plasma-storm, crystal-thunder | `magicArt(icon)` |
| 29 | `rules-crystal-veins.webp` | Кристаллические жилы | `boardArt()` |
| 30 | `rules-forge-cells.webp` | Кузнечные клетки | `bonusArt('bomb')` |
| 31 | `rules-temporal-gravity.webp` | Временная гравитация | `reflectionArt()` |
| 32 | `rules-time-trial.webp` | Испытание на время | `boardArt()` |
| 33 | `rules-cloud-routes.webp` | Облачные маршруты | `reflectionArt()` |
| 34 | `rules-deep-research.webp` | Исследование глубин | `reflectionArt()` |
| 35 | `rules-boss.webp` | Страж острова | `bossArt()` |

Итого по книге: **35 иллюстраций** (4:3, непрозрачные). Заблокированные страницы сейчас показывают ту же картинку с замком в заголовке — отдельная картинка для замка не нужна.

### 1.2. Портреты хранителей и жителей

- `src/render/keeperPortrait.ts` — процедурные портреты четырёх хранителей (Лира, Каэль, Мира, Орен) в трёх настроениях (idle/talk/happy/sad используются в карточках, зале хранителей и реакции на результат). Нужны: `keeper-lyra.webp`, `keeper-kael.webp`, `keeper-mira.webp`, `keeper-oren.webp` — 2:3. **4 изображения** (по одному нейтральному; эмоции позже от них).
- `src/render/residentPortrait.ts` — процедурный fallback для жителей островов без растрового портрета. Растровые есть только у Неро (остров 2), Люмы (12), Илары/Таро/Севры (20–22). Не хватает портретов жителей островов 3–11 и 13–19 (Сола, Лунь, Эллиан, Вейя, Брам, Ирис, Тарн, Эхо, Лира-проводница, Вейра, Аэла, Орин, Нива и др.) — они подробно расписаны в общем файле `ether-keepers-prompts.md` (раздел 3.3) и в файле острова 13. В этот файл не дублируются.

### 1.3. Искра и облачный лисёнок

- `src/render/spark.ts` — процедурная Искра по стадиям (`sparkSvg`, `sparkCapeMarkup`); используется на экране Искры, в результате уровня и в превью скинов. Растровый `spark.webp` есть только для меню. Нужны стадии: `spark-stage1.webp` … `spark-stage6.webp` — прозрачные, 1:1. **6 изображений.**
- `src/render/fox.ts` — среда обитания, три фото и заглушка альбома лисёнка. Нужны: `fox-habitat.webp` (16:9), `fox-photo1.webp`, `fox-photo2.webp`, `fox-photo3.webp` (4:3 или 16:10). **4 изображения.** Растровый `fox.webp` для меню уже есть.

### 1.4. Здания островов без растровых ассетов

`src/render/islandBuildings.ts` рисует процедурные здания для островов, у которых нет WebP. Растровые пары есть у острова 1 (все 6), острова 12 (все 6) и по одному восстановленному зданию у островов 2–11. Не хватает: остров 2 — 5 зданий + все разрушенные; острова 3–11 — по 5 зданий и все разрушенные; острова 13–22 — все 6 пар. Это большие изображения, они расписаны в общем файле (`ether-keepers-prompts.md`, часть 4) и в файле острова 13 — сюда не дублируются, здесь только фиксация места.

### 1.5. Меню и сцена мыса

- `index.html` — контейнер `<svg class="menu-art">`, который заполняет `src/render/cape.ts`: внутри растровые фон/здания/персонажи, но сама сцена — SVG-обёртка с векторными анимированными оверлеями (туман, волны, птицы, блики, дым, лучи маяка и т.п.), плюс `<svg class="cape-preview">`. Полная замена на растровую сцену — отдельная работа; для промптов здесь фиксируем: фоновое изображение мыса уже растровое (`background.webp`), перерисовка не требуется, требуется только техническая замена контейнера позже.
- Логотип-знак `<svg class="brand-mark">` и 10 мелких кнопочных SVG в `index.html` (настройки, карта, награды, Искра, альбом, журнал, зал хранителей, дуэли, достижения и др.) — см. раздел 1.7.

### 1.6. Коллекции, задания, достижения, события, лавка (эмодзи в данных)

Эти места показывают эмодзи из данных (частично через `iconForEmoji` → SVG). Для единообразия нужны маленькие тематические картинки на каждый предмет:

| Группа | Кол-во | Предметы |
|---|---|---|
| Кристаллы островов (`collections.ts`) | 10 | crystal-emerald «Изумрудный кристалл», crystal-azure «Лазурный кристалл», crystal-amber «Янтарный кристалл», crystal-lunar «Лунный кристалл», crystal-amethyst «Аметистовый кристалл», crystal-wind «Кристалл ветра», crystal-forge «Звёздный кристалл», crystal-temple «Кристалл храма», crystal-ruins «Кристалл руин», crystal-ether «Кристалл Эфира» |
| Артефакты (`collections.ts`) | 10 | artifact-beacon «Сердце маяка», artifact-wings «Крылья ветра», artifact-scale «Пламенная чешуйка», artifact-crown «Корона хранителя», artifact-star «Звезда острова», artifact-chest «Сундук недели», artifact-hero «Серийный герой», artifact-threshold «Хранитель порогов», artifact-champion «Кубок арены», artifact-seal «Печать боссов», artifact-combo-medal «Знак молниеносной связки», artifact-pure-magic «Печать чистой магии» (12 с combo/pure) |
| Достижения (`achievements.ts`) | 26 | Первые шаги, Десять побед, Полсотни побед, Сотня побед, Двести побед, Звёздный сбор, Сияние созвездий, Полтысячи сияний, Серийный герой, Неудержимый, Крылатик, Сияющий, Восстановитель, Зодчий островов, Свет вернулся, Пять островов, Дуэлянт, Гроза арены, Лазурная лига, Звёздная лига, Первый страж, Печать боссов, Вершина шпилей, Хранитель Эфира, Первый сезон, Круг времён года |
| Сезонные события (`events.ts`) | 4 | Зимняя сказка, Весеннее пробуждение, Летнее солнцестояние, Осенний урожай |
| Ежедневные задания (`economy.ts`, QUEST_KINDS) | 6 | win (победы), tokens (фишки), obstacles (препятствия), score (очки), boosters (бонусы), specials (спецфишки) |
| Лавка/бустеры (`economy.ts`) | 4 | Световой резец (hammer), Ветер перемен (shuffle), Часы Эфира (moves), Семя звезды (starter) |
| Косметика (`cosmetics.ts`) | 12 | Плащ хранителя, Северное сияние, Солнечная кузня, Изумрудные фишки, Кристальные фишки, Рунические фишки, Первый свет, Звёздный круг, Печать Эфира, Фонарь причала, Мини-портал, Сердце Эфира |

Итого по группе: **~70 маленьких изображений** (квадрат, прозрачные или на тёмной подложке — см. критерии). Приоритет ниже книги правил: сначала кристаллы и артефакты (видны в коллекциях и журнале), потом достижения и события, потом задания/лавка/косметика.

### 1.7. Интерфейсные иконки (SVG-наборы)

- `src/ui/gameIcons.ts` — ~60 иконок: валюта (coin, star, lock, crystal, artifact, bolt, palette, flashlight, question, check, trophy, medal, bot, spark), лиги 1–6, препятствия HUD (ice, fog, dark, chain, crate, stone, vine, heat, root, thorn, mirror), здания (bridge, lantern, tower, hut, fountain, heart и др.) и редактор уровней.
- `src/ui/abilityIcons.ts` — 9 иконок способностей и слияний: fire, bolt, whirl, star, crystal, heart, steam, plasma, thunder.
- `index.html` — бренд-знак и 10 кнопочных SVG главного меню.

Замена: единый спрайт-лист или отдельные WebP 1:1 с прозрачностью, отрисованные в живописном стиле игры (не линейные пиктограммы). Список для генерации — раздел 3.7. **~70 иконок**, но генерировать их разумно одним спрайт-листом с последующей нарезкой (по договорённости со мной) либо по 1–2 за раз.

### 1.8. Файлы на диске

- `src/assets/island/sources/*.svg` — 10 исходных SVG зданий острова 1 (bridge-ruined, garden-restored/ruined, heart-restored/ruined, hut-restored/ruined, lighthouse-ruined, pier-restored/ruined). В игру **не импортируются** (игра использует WebP-версии). Картинок не нужно — файлы просто удалить при уборке SVG. Промптов не требуется.

---

## 2. Общие критерии для мелких изображений

### 2.1. Единый стиль (style lock — тот же, что везде)

```text
Visual continuity: premium realistic fantasy game concept art, painterly realism with believable materials and construction, cinematic natural lighting, coherent perspective, controlled ether magic, readable silhouette at small mobile size, consistent scale and visual quality with the Emerald Cape reference. The scene must feel inhabited and physically plausible, never like a cartoon, anime, chibi, flat vector or plastic toy render. Do not change the requested identity, island palette, camera language or material logic. No readable text, letters, logo, watermark or user interface.
```

### 2.2. Форматы, фишки и WebP

**Фишки в кадре.** Если на иллюстрации книги правил видно игровое поле или отдельные фишки, используйте только шесть канонических фишек игры: красный пятиугольный рубин, синюю каплю, зелёный лист, золотую молнию, бледную шестилучевую снежинку и фиолетовую аметистовую призму. Не заменяйте их абстрактными огранёнными камнями, квадратами или другими самоцветами: именно на этом был отклонён черновик `rules-basics`.

| Тип | Мастер | Поставка |
|---|---|---|
| Иллюстрации книги правил | непрозрачные PNG/JPG 4:3 | WebP q88, ≤1200 px по длинной стороне, вес ≤600 КБ |
| Портреты хранителей | 2:3 от 1365×2048 | WebP высота ≤1536, вес ≤400 КБ |
| Искра по стадиям, иконки, предметы коллекций | PNG с истинной прозрачностью, 1:1, от 512×512 (предметы — от 1024×1024) | WebP с альфой: Искра 512×512, иконки/предметы 256×256 или 512×512, вес ≤150 КБ |
| Фото лисёнка, среда обитания | непрозрачные 4:3 / 16:9 | WebP q88, ≤600 КБ |

Одно изображение — один файл; без текста, логотипов и водяных знаков; объект не обрезан; на размере ~64–200 px силуэт читается (для иконок и предметов — критично).

### 2.3. Параметры генерации

Шаги 35–50; сэмплер DPM++ 2M Karras (или Euler a); CFG SDXL 6–8 / Flux guidance 3.5–4.5; сила стиля 0.7–0.9; hires 1.5x. Негативный промпт:

```text
cartoon, anime, chibi, flat vector, plastic toy render, 3D render look, text, letters, logo, watermark, UI, interface, signature, deformed hands, extra fingers, mutated face, blurry, low quality, oversaturated, harsh neon, checkerboard background, white background, black background, cropped object, cut off edges
```

Для прозрачных — дополнительно: `ground plane, floor, landscape, people, characters, other buildings, contact sheet, multiple objects`.

### 2.4. Приёмка

1. Стиль совпадает с эталонами игры. 2. Предмет/персонаж соответствует своему названию и описанию в игре. 3. Нет обрезанных краёв; у прозрачных углы действительно прозрачные. 4. Силуэт читается в малом размере. 5. Нет текста и чужих объектов. 6. WebP-размер/вес — по таблице 2.2.

---

## 3. Промпты

### 3.1. Книга правил — бонусы и основа (5)

Шаблон для всех страниц книги: `Create a single opaque 4:3 realistic fantasy illustration for the Ether Keepers rules book page "<PAGE>": <SCENE>. Close-up game-board-like composition on a dark teal background, soft cinematic light, mint ether glow accents. <STYLE LOCK> Output: opaque JPG 4:3, no text.`

На всех страницах, где видны фишки, используйте только шесть канонических фишек игры: красный пятиугольный рубин, синюю каплю, зелёный лист, золотую молнию, бледную шестилучевую снежинку и фиолетовую аметистовую призму. Никаких абстрактных камней или чужих самоцветов.

1. **rules-basics.webp — «Как играть»:** a board of glowing jewel tiles in a 3-in-a-row match with a spark of light trail showing a swap between two neighbouring tiles, coins of light rising.
2. **rules-rocket.webp — «Стрела рассвета»:** a golden dawn arrow tile blazing horizontally across a row of jewel tiles, row lighting up and clearing.
3. **rules-bomb.webp — «Ядро Эфира»:** a radiant ether core orb exploding in a plus-shaped burst over jewel tiles, stone seals cracking at the edges.
4. **rules-dragon.webp — «Вестник Эфира»:** a majestic small ether dragon messenger swooping over the board toward a heavy sealed tile, wings of mint light.
5. **rules-sphere.webp — «Резонансная сфера»:** a perfect glowing resonance sphere hovering above the board, all tiles of one colour resonating and lifting toward it.

### 3.2. Книга правил — 12 препятствий

Тот же шаблон книги; сцена — одно препятствие крупным планом на фишке/клетке, показывающее его материал и способ снятия:

- **rules-obstacle-ice.webp:** a jewel tile sealed under thick translucent ice with frost patterns, a hairline crack of mint light.
- **rules-obstacle-fog.webp:** a jewel tile wrapped in pale violet fog of forgetting, tile barely visible through mist.
- **rules-obstacle-dark.webp:** a jewel tile in a dark eclipsed cell, edges rimmed with cold violet darkness.
- **rules-obstacle-chain.webp:** a jewel tile bound by two heavy silver ether chains with glowing links.
- **rules-obstacle-crate.webp:** a sealed wooden crate with brass bands and an ether seal occupying a cell.
- **rules-obstacle-stone.webp:** a massive cracked ruin stone block with carved ancient runes.
- **rules-obstacle-vine.webp:** a jewel tile overgrown with thorny vines of forgetting.
- **rules-obstacle-lock.webp:** a jewel tile under a brass lock seal with a tiny glowing firefly key hovering above.
- **rules-obstacle-heat.webp:** a jewel tile in a red-hot glowing heat seal, heat shimmer rising.
- **rules-obstacle-root.webp:** a jewel tile ensnared by gnarled dark roots of blight.
- **rules-obstacle-thorn.webp:** a jewel tile pierced by golden thorns of forgetting.
- **rules-obstacle-mirror.webp:** a jewel tile behind a tall mirror seal reflecting violet light.

### 3.3. Книга правил — механики и способности (18)

- **rules-reflection.webp — «Отражение Эфира»:** a mirrored second layer of the board under glassy water-like ether, glowing runes on mirror cells, a small trapped light creature reaching toward a path of light.
- **rules-resonance.webp — «Резонанс Эфира»:** a full energy scale of mint light above a board, a spark character pressing a glowing button, tiles resonating.
- **rules-ability-fire-breath.webp — «Огненное дыхание»:** a small ether dragon breathing a cone of warm orange flame across a row of tiles.
- **rules-ability-chain-lightning.webp — «Цепная молния»:** cyan lightning arcing chain-style between jewel tiles across the board.
- **rules-ability-aether-whirl.webp — «Эфирный вихрь»:** a swirling mint ether whirlwind lifting and rearranging jewel tiles.
- **rules-ability-star-rain.webp — «Звёздный дождь»:** golden stars raining onto the board, each star bursting into light on impact.
- **rules-ability-crystal-burst.webp — «Кристальный взрыв»:** a faceted crystal exploding into glowing shards over the board.
- **rules-ability-heart-of-aether.webp — «Сердце Эфира»:** a radiant heart-shaped ether crystal pulsing warm light over the board.
- **rules-fusion-steam-burst.webp — «Паровой взрыв»:** fire and water orbs colliding into a billowing steam blast that dissolves violet fog.
- **rules-fusion-plasma-storm.webp — «Плазменная буря»:** fire and lightning orbs merging into a plasma storm burning a whole row and column.
- **rules-fusion-crystal-thunder.webp — «Хрустальный гром»:** ice and lightning orbs fusing into crystal thunder striking seals with crackling shards.
- **rules-crystal-veins.webp — «Кристаллические жилы»:** glowing crystal veins in dark rock switching flow between neighbouring cells, one vein cooling a hot seal.
- **rules-forge-cells.webp — «Кузнечные клетки»:** a forge cell on the board charging with cascade sparks, on the verge of bursting free.
- **rules-temporal-gravity.webp — «Временная гравитация»:** jewel tiles falling upward and sideways with glowing direction arrows, a clockwork ether ring in the background.
- **rules-time-trial.webp — «Испытание на время»:** a luminous ether hourglass over a board, tiles dissolving into seconds of light.
- **rules-cloud-routes.webp — «Облачные маршруты»:** two safe glowing paths across floating cloud bridges in a sky labyrinth, one bridge broken by wind.
- **rules-deep-research.webp — «Исследование глубин»:** a dark underground board gradually revealed by crystal resonance light, a mine lift silhouette.
- **rules-boss.webp — «Страж острова»:** a stern island guardian silhouette with a health aura of three phases — vines, roots and a glowing heart — above a board.

### 3.4. Портреты хранителей (4)

Шаблон: `Create a vertical 2:3 realistic character portrait for Ether Keepers. <IDENTITY>. Three-quarter view, natural anatomy, readable shoulders and hands, calm expression. <STYLE LOCK> Output: opaque vertical 2:3 JPG, no text.`

1. **keeper-lyra.webp:** Lyra, Keeper of Dawn, a woman about 30, oval face, light-brown braid, gold-and-peach robe, dawn crystal pendant.
2. **keeper-kael.webp:** Kael, Guardian of the Tide, a man about 35, dark tied-back hair, tan skin, azure coat, brass tide compass and rolled chart.
3. **keeper-mira.webp:** Mira, Spark-Smith, a woman about 28, dark ponytail, olive skin, leather apron, smith hammer and a hot glowing blank.
4. **keeper-oren.webp:** Oren, Cartographer of Ruins, a man about 40, grey at the temples, spectacles on a cord, violet-grey cloak, rolled map and compass.

### 3.5. Искра и лисёнок (10)

Шаблон Искры: `Create a single cute fantasy spark creature on a transparent background, square 1:1, for Ether Keepers: <STAGE>. Whole creature fully in frame with margin, soft mint ether glow accents. <STYLE LOCK> Output: transparent PNG 1:1, no text.`

1. **spark-stage1.webp:** baby spark, tiny round glowing creature just hatched, no wings, no horns, sleepy happy expression.
2. **spark-stage2.webp:** young spark with two small budding horns and tiny wing stubs.
3. **spark-stage3.webp:** spark with a small chest crystal glowing mint.
4. **spark-stage4.webp:** spark with developed feathered wings spread, chest crystal bright.
5. **spark-stage5.webp:** spark with a small golden crown of light above its head.
6. **spark-stage6.webp:** majestic spark with a radiant halo ring and full glowing wings.

Лисёнок:

7. **fox-habitat.webp:** `Create a wide 16:9 realistic fantasy habitat scene for Ether Keepers: a cozy burrow clearing among glowing flowers and soft moss under the Ether Tree, a fluffy cloud fox kit sleeping curled in the centre, mint light motes. <STYLE LOCK> Output: opaque JPG 16:9, no text.`
8. **fox-photo1.webp:** `Create a 4:3 realistic fantasy photo-style illustration for Ether Keepers: a cloud fox kit sitting proudly among flowers looking at the viewer, soft daylight. <STYLE LOCK> Output: opaque JPG 4:3, no text.`
9. **fox-photo2.webp:** the same kit mid-yawn with a tiny mint sparkle from its mouth, same flowers.
10. **fox-photo3.webp:** the same kit playing with a glowing feather in the wind, same meadow.

### 3.6. Предметы коллекций, достижений, событий, лавки и косметики (~70)

Шаблон предмета: `Create a single fantasy game item on a transparent background, square 1:1, for Ether Keepers: <ITEM>. Centred, whole item fully in frame with margin, soft cinematic light, subtle mint ether glow. <STYLE LOCK> Output: transparent PNG 1:1, no text.`

Генерировать по одному предмету из таблицы раздела 1.6, подставляя его описание:

- Кристаллы островов: `<цветной гранёный кристалл цвета острова на маленьком каменном постаменте>` — изумрудный, лазурный, янтарный, лунный белый, аметистовый, ветра (полупрозрачный мятный), звёздный золотой, храмовый голубой, руинный фиолетовый, Эфира (радужный внутренний свет).
- Артефакты: сердце маяка (фонарь-сердце), крылья ветра (белое перо с мятным свечением), пламенная чешуйка дракона, корона хранителя, звезда острова (золотая звезда на подставке), сундук недели (деревянный сундук с эфирным свечением), серийный герой (эмблема молнии на щите), хранитель порогов (трофей порогов), кубок арены, печать боссов (щит с кристаллом), знак молниеносной связки (медаль с молнией), печать чистой магии (светящаяся печать-круг).
- Достижения: медаль/значок на ленту по смыслу названия (флаг первых шагов, медали за 10/50/100/200 побед, звезда, созвездие, комета, молния серии, пламя, крылатый дракончик, сияющая звезда, кирпичная кладка, чертёж зодчего, остров с вернувшимся светом, карта пяти островов, шпаги дуэлянта, золотая медаль арены, лазурное сердце лиги, звёздная корона лиги, дерево первого стража, щит боссов, горная вершина, розовое сердце хранителя, праздничный флаг сезона, круг времён года).
- События: зимняя снежинка на ёлочной ветке, весенний цветок сакуры, летнее солнце с лучами, осенний лист с каплей света.
- Задания: кубок победы, россыпь фишек, разбитая печать, звёздные очки, молоток-бустер, большая спецфишка-сфера.
- Лавка: световой резец (светящийся инструмент), вихрь ветра в шаре, песочные часы Эфира, семя звезды (светящееся семечко с ростком).
- Косметика: плащ хранителя, плащ северного сияния, золотой наряд кузни, набор изумрудных фишек, набор кристальных фишек, набор рунических фишек, рамка первого света, рамка звёздного круга, рамка печати Эфира, фонарь причала, мини-портал, сердце Эфира.

### 3.7. Интерфейсные иконки (~70)

Шаблон иконки: `Create a single small fantasy UI icon on a transparent background, square 1:1, for Ether Keepers: <ICON>, painterly realistic miniature object, bold readable silhouette at 32px, soft cinematic light. <STYLE LOCK без фразы про сцену> Output: transparent PNG 1:1, no text.`

Список иконок:

- **Валюта и интерфейс:** монета, звезда, замок, кристалл, артефакт, молния, палитра, фонарик, знак вопроса, галочка, кубок, медаль, бот (маленький механический страж), искра-мини, шестерёнка настроек, карта, подарок, альбом (книга с лисёнком), журнал (свиток), зал хранителей (колонны), дуэль (скрещённые клинки), достижения (лента с медалью), редактор (карандаш и сетка поля).
- **Лиги 1–6:** шесть возрастающих эмблем — бронзовый лист, серебряная капля, лазурный кристалл, аметистовый кристалл, золотой кристалл, звёздная корона.
- **Препятствия HUD:** ледяная печать, туман, затмение, цепь, ящик, камень, лианы, перегрев, корень, шипы, зеркало, ключ-светлячок.
- **Здания-миниатюры для карты и редактора:** мост, фонарь, башня, хижина, фонтан, сердце, парус, водяное колесо, молот, капля, росток, террасы, пчела, ветряная мельница, амбар, дерево, волна, шестерня, солнце, луна, пламя, самоцвет, корона, щит, большая звезда, нейтральный домик.

Совет по генерации иконок: проще и дешевле — один большой спрайт-лист сеткой с подписями быть не должно (подписей в генерации не будет); надёжнее генерировать группами по смыслу (валюта, лиги, препятствия, здания) и резать по клеткам. Если удобнее по одному файлу — шаблон выше подходит и для одиночных иконок.

---

## 4. Порядок работ и передача

Рекомендуемый порядок (по видимости игроку и с учётом вашего указания не включать книгу правил в эту итерацию): 1) хранители и Искра/лисёнок (18); 2) кристаллы и артефакты коллекций (~22); 3) достижения, события, задания, лавка, косметика (~48); 4) интерфейсные иконки (~70); 5) книга правил (35) — промпты сохранены для будущей итерации.

Генерируйте по 1–2 изображения за раз (дневные лимиты), присылайте файлы с именами из разделов выше. Я проверю каждое по приёмке 2.4, адаптирую в WebP по таблице 2.2, заменю генераторы в коде на растровые картинки, обновлю тесты и прогоню полную проверку со сборкой. Коммиты — локально и отдельно по группам, отправка на GitHub — только по вашей команде.

**Не входит в этот файл:** фоны и здания островов 2–22 и портреты жителей — они в `ether-keepers-prompts.md` (общий) и `ether-keepers-island13-prompts.md`; портрет босса Люмиса — в `ether-keepers-lumis-portrait-prompt.md`. Файлы `src/assets/island/sources/*.svg` картинок не требуют — их просто удалят при уборке SVG.
