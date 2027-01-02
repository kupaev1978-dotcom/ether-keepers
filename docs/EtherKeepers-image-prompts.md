# Ether Keepers («Хранители Эфира») — единый файл промптов для внешней генерации изображений

**Назначение файла:** передать внешней нейросети все задания на изображения для игры «Хранители Эфира» — сюжетные иллюстрации, острова (фоны), персонажей и строения (здания). Пользователь генерирует изображения во внешней сети и возвращает их мне готовыми файлами; я проверяю, адаптирую в WebP и подключаю в игру.

**Дата сборки:** 2027-01-01. **Версия игры:** 0.19.1. Источники: `ROADMAP_REWORKED.md` (разделы 1–7), `src/data/story.json`, `src/data/islands.json`, `src/core/islands.ts`, `src/core/keepers.ts`, паспорта островов `src/data/islandPassports/`.

> **Важно:** все промпты ниже написаны на английском языке — так задумано (нейросети лучше понимают английский). Описания сцен даны на русском, чтобы вы могли проверить смысл, а готовый английский текст для генерации — в отдельных блоках.

---

## Часть 0. ОБЩИЕ ТРЕБОВАНИЯ КО ВСЕМ ИЗОБРАЖЕНИЯМ

### 0.1. Единый стиль (style lock — добавлять к каждому промпту, не изменять)

```text
Visual continuity: premium realistic fantasy game concept art, painterly realism with believable materials and construction, cinematic natural lighting, coherent perspective, controlled ether magic, readable silhouette at small mobile size, consistent scale and visual quality with the Emerald Cape reference. The scene must feel inhabited and physically plausible, never like a cartoon, anime, chibi, flat vector or plastic toy render.
Do not change the requested identity, island palette, camera language or material logic. No readable text, letters, logo, watermark or user interface.
```

Суть по-русски: реалистичная живописная фэнтези-иллюстрация уровня концепт-арта премиальной мобильной игры; достоверные материалы (камень, дерево, металл, кристаллы, облачный камень), кинематографичный естественный свет, мягкое свечение магии Эфира, читаемый силуэт на маленьком экране iPhone. Никакого мультяшного, анимешного, чиби или «пластикового 3D» вида. Палитра игры: глубокие сумеречные синие и бирюзовые тона, изумруд, тёплое золото, аметист; свет — рассвет/сумерки с тёплым ключевым светом и холодным эфирным контровым.

Эталоны стиля (уже есть в игре, можно использовать как референс во внешней сети, если она это умеет): панорама острова 12 (`island12-story-panorama.webp`), панорама острова 2 (`island2-story-panorama.webp`), вертикальный фон острова 2 (`island2-vertical-background.webp`), портрет Неро (`island2-nero.webp`), портрет Люмы (`island12-luma.webp`).

### 0.2. Форматы и размеры мастеров (исходников)

| Тип изображения | Мастер (исходник) | Холст | Прозрачность |
|---|---|---|---|
| Сюжетная иллюстрация | PNG или JPG, непрозрачная | 16:9, желательно 1920×1080 или больше | нет (полностью непрозрачная) |
| Фон острова — мобильный | PNG или JPG, непрозрачная | вертикаль 9:19.5, желательно 1080×2340 или больше | нет |
| Фон острова — панорама | PNG или JPG, непрозрачная | 16:9, желательно 1920×1080 или больше | нет |
| Портрет персонажа | PNG или JPG, непрозрачная | вертикаль 2:3, желательно 1365×2048 или больше | нет |
| Здание (восстановленное и разрушенное) | **PNG с настоящим alpha-каналом** | квадрат 1:1, желательно 2048×2048 | **да, обязательна** |

Общие правила мастеров:
- один объект/одна сцена на файл; **не контактный лист, не коллаж, не несколько картинок в одном файле**;
- объект полностью виден целиком, без обрезания краёв, с небольшим запасом прозрачного поля вокруг;
- без текста, букв, логотипов, водяных знаков, интерфейса и чужих персонажей (если не указано иное);
- для зданий: настоящий alpha-канал (не белый/чёрный/клетчатый фон-подделка), без отдельной плоскости земли за пределами основания самого здания.

### 0.3. Требования к адаптации в WebP (поставка в игру)

Готовые изображения пользователь может присылать **в любом удобном формате** (PNG/JPG/WebP, любого разумного размера) — адаптацию я сделаю сам. Но если внешняя сеть умеет выдавать WebP, лучше сразу в нём. Требования к итоговым файлам в игре:

- **Формат: WebP.** Фоны и портреты — без потери качества визуально (quality 88–92); здания — WebP **с альфа-каналом**, quality 88.
- **Размеры поставки:** фоны — не больше 1920 px по длинной стороне (мобильный вертикальный — 1080×2340 допустим, но лучше сжать до ширины 1080); панорамы 1920×1080; портреты — высота до 1536 px; здания — **1024×1024**.
- **Вес:** фоны и панорамы — желательно до 500–700 КБ; портреты — до 400 КБ; здания — до 650 КБ (лучше заметно меньше).
- Имя файла — как указано в задании (например, `story-egg.webp`, `island2-waterwheel-restored.webp`); расширение `.webp`.
- Проверка после адаптации: изображение открывается, не битое, прозрачность у зданий настоящая (углы не белые), объект не обрезан, на размере ~180–240 px силуэт читается.

### 0.4. Имена файлов и порядок работ

- Каждое задание — отдельный файл с именем из его заголовка (без `-master`, если я не указал иное; PNG-мастер можно назвать так же с расширением `.png`).
- Порядок для каждого острова: сначала фоны (вертикаль + панорама), затем портрет жителя, затем 6 восстановленных зданий, затем 6 разрушенных (по восстановленным как референс).
- Генерировать по одному-два изображения за раз и присылать мне на проверку — так проще поправить стиль до массовой партии.

### 0.4. Рекомендации по параметрам генерации (для внешней нейросети)

Эти параметры — для сервисов с ручными настройками (Stable Diffusion / SDXL / Flux / Midjourney-подобные интерфейсы и т.п.). Если внешняя сеть таких настроек не показывает, пропустите блок — промпты самодостаточны.

**Базовые параметры для всех типов изображений:**

| Параметр | Рекомендация | Почему |
|---|---|---|
| Шаги (steps) | **30–50** (SDXL/Flux: 35–45) | Меньше 25 — мыльная живопись и потеря деталей камня/тканей; больше 50 почти не улучшает |
| Сэмплер (sampler) | **DPM++ 2M Karras** (универсально) или **Euler a** для мягкой живописности; Flux — его штатный `flux` сэмплер | DPM++ 2M Karras даёт предсказуемую детализацию без «пластикового» блеска |
| CFG scale (сила промпта) | **6–8** (SDXL); Flux — **3.5–4.5** (guidance) | Ниже 5 стиль «плывёт» в сторону модели; выше 9 — пересвет, хруст и ломаются лица |
| Сила стиля / style strength | **0.7–0.9**, если сервис даёт параметр «style reference» или «стиль» | Выше 0.9 референс начинает копироваться буквально (те же острова на всех картинках) |
| Сид (seed) | фиксировать для серии одного объекта; для зданий — **один и тот же seed на пару ruined/restored** | Пара зданий обязана совпадать по камере и силуэту (см. часть 4) |
| Негативный промпт | см. блок ниже | Отсекает мультяшность, текст и артефакты |
| Размер холста при генерации | в 1.5–2 раза больше поставки (часть 0.2), потом уменьшу сам | Даёт запас на чистую урезку до WebP без потери резкости |
| Hires / upscale | **on, 1.5x**, если доступен; иначе исходный размер не ниже 2048 по длинной стороне | Мелкие детали (каменная кладка, перья, цепи) должны читаться на iPhone |

**Негативный промпт (добавлять в поле Negative prompt, если оно есть):**

```text
cartoon, anime, chibi, flat vector, plastic toy render, 3D render look, text, letters, logo, watermark, UI, interface, signature, deformed hands, extra fingers, mutated face, blurry, low quality, oversaturated, harsh neon, checkerboard background, white background, black background, cropped object, cut off edges
```

Для зданий в негативный промпт дополнительно: `ground plane, floor, landscape, people, characters, other buildings, contact sheet, multiple objects`.

**Параметры по типам изображений:**

- **Сюжетные иллюстрации и панорамы (16:9):** шаги 40–50, CFG 7–8 — нужна максимальная детализация сцены; холст 1920×1080 или 2560×1440.
- **Вертикальные фоны (9:19.5):** шаги 35–45, CFG 6–7.5; холст 1080×2340 или больше; следите, чтобы главный ориентир не упирался в края — сверху и снизу нужен запас под интерфейс.
- **Портреты (2:3):** шаги 40–50, CFG 6–7 (выше — лица становятся «пластиковыми»); холст 1365×2048. Если есть параметр **character reference / face reference** — использовать первое утверждённое фото персонажа во всех последующих вариантах с силой **0.75–0.85**, чтобы лицо, причёска и костюм не менялись.
- **Здания на прозрачности (1:1):** шаги 35–45, CFG 6–7.5; холст 2048×2048. Если сервис умеет **true transparency** — включить её и **не** делать фон-подделку (белый/чёрный/шахматка недопустимы). Если прозрачности нет, генерируйте на максимально чистом одноцветном фоне и пришлите как есть — я вырежу аккуратно; но настоящий alpha-канал предпочтительнее.
- **Пары «разрушенное/восстановленное» здание:** сначала генерируется восстановленное; затем разрушенное — **по восстановленному как референсу** (image-to-image или reference, сила референса **0.8–0.9**, denoise **0.35–0.5**), тот же seed и тот же размер холста. Так сохраняются камера, масштаб и силуэт, меняются только повреждения и отсутствие свечения.
- **Повторяющиеся персонажи** (Эллиан на островах 5 и 14, Брам на 7 и 15, Люма на 12 и 16, Искра по стадиям): первое утверждённое изображение — эталон; остальные — с ним как reference (сила 0.75–0.85), чтобы лицо не «перерисовывалось» заново.

**Контроль качества на месте (перед отправкой мне):** откройте картинку в маленьком размере (~200 px) — силуэт здания/персонажа должен читаться; у зданий проверьте углы файла: прозрачность настоящая, а не белый прямоугольник; если лицо или объект искажены — перегенерируйте с тем же seed и чуть меньшим CFG, а не пытайтесь «дожать» промпт.

---

---

## Часть 1. СЮЖЕТНЫЕ ИЛЛЮСТРАЦИИ (замена нынешних SVG-сцен)

Эти шесть иллюстраций заменяют процедурные SVG в сюжетных сценах первых уровней. Формат: **16:9, непрозрачные**, желательно 1920×1080. Искра — маленький милый дракончик с бирюзово-изумрудной чешуёй и тёплым золотым свечением (готовый референс — `spark.webp` в игре).

### 1.1. `story-egg.webp` — «Яйцо и рождение» (сцена story-egg, уровень 1)

Смысл сцены: на Изумрудном мысе под старым древом лежит треснувшее яйцо; тёплый свет разливается по трещинам — из яйца вылупляется Искра; остров давно ждёт хранителя.

```text
Wide cinematic storybook illustration for a fairy-tale mobile puzzle game, painterly semi-realistic fantasy art matching the reference images exactly in style, lighting and color palette (deep twilight blues, warm golden ether glow, soft volumetric light, detailed stone and foliage). Scene: on the Emerald Cape at nightfall, under an ancient great tree with huge roots, lies a large cracked glowing egg on a mossy nest among stones and grass; warm golden light shines through the cracks; a tiny cute dragon-like creature Spark is just hatching, poking its head out; starry sky, distant sea and floating islands with waterfalls in soft background haze. No text, no letters, no watermark. Wide 16:9 composition, egg in the center, tree roots framing from above.

Visual continuity: premium realistic fantasy game concept art, painterly realism with believable materials and construction, cinematic natural lighting, coherent perspective, controlled ether magic, readable silhouette at small mobile size, consistent scale and visual quality with the Emerald Cape reference. The scene must feel inhabited and physically plausible, never like a cartoon, anime, chibi, flat vector or plastic toy render.
```

### 1.2. `story-tree.webp` — «Древо Эфира» (сцена story-tree, уровень 2)

Смысл сцены: на краю мыса стоит Древо Эфира; без заботы хранителя его листья потеряли блеск; Искра касается коры — по ветвям пробегает зелёная волна; дерево делится силой жизни.

```text
Wide cinematic storybook illustration for a fairy-tale mobile puzzle game, painterly semi-realistic fantasy art matching the reference images exactly in style, lighting and color palette (deep twilight blues, warm golden ether glow, soft volumetric light, detailed stone and foliage). Scene: the majestic Tree of Ether on a green cape edge above the sea at dusk, a huge ancient tree with glowing emerald leaves and golden light core in its hollow trunk, roots spreading over the cliff, small stone lanterns and a wooden hut nearby, floating islands and waterfalls in the misty background, stars appearing in the sky. No text, no letters, no watermark. Wide 16:9 composition, tree centered, sea below.

Visual continuity: premium realistic fantasy game concept art, painterly realism with believable materials and construction, cinematic natural lighting, coherent perspective, controlled ether magic, readable silhouette at small mobile size, consistent scale and visual quality with the Emerald Cape reference. The scene must feel inhabited and physically plausible, never like a cartoon, anime, chibi, flat vector or plastic toy render.
```

### 1.3. `story-breath.webp` — «Первое дыхание» (сцена story-breath, уровень 3)

Смысл сцены: ветер приносит тёплые искры; Искра чувствует, как внутри разгорается пламя; она выдыхает первый огненный луч — три ряда вспыхивают светом.

```text
Wide cinematic storybook illustration for a fairy-tale mobile puzzle game, painterly semi-realistic fantasy art in the same style, lighting and color palette as the reference images (deep twilight blues, warm golden ether glow, soft volumetric light). Scene: a tiny cute dragon creature with teal-emerald scales standing on a mossy stone terrace at the cape edge, breathing out its very first small golden-orange flame ray; warm sparks swirl in the evening wind around it; three rows of glowing rune stones on the terrace light up in response; distant sea, floating islands and waterfalls in blue haze, first stars in the sky. No text, no letters, no watermark. Wide 16:9 composition, dragon in the center-right, flame ray clearly visible.

Visual continuity: premium realistic fantasy game concept art, painterly realism with believable materials and construction, cinematic natural lighting, coherent perspective, controlled ether magic, readable silhouette at small mobile size, consistent scale and visual quality with the Emerald Cape reference. The scene must feel inhabited and physically plausible, never like a cartoon, anime, chibi, flat vector or plastic toy render.
```

### 1.4. `story-fusion.webp` — «Первое слияние» (сцена story-fusion, уровень 5)

Смысл сцены: впереди туман; поодиночке огню и воде его не одолеть; огонь и вода встречаются в двух зарядах — рождается пар; паровой взрыв рассеивает туман.

```text
Wide cinematic storybook illustration for a fairy-tale mobile puzzle game, painterly semi-realistic fantasy art in the same style, lighting and color palette as the reference images (deep twilight blues, warm golden ether glow, soft volumetric light). Scene: a tiny cute dragon creature with teal-emerald scales before a wall of thick white fog on a stone terrace; in front of it two glowing magical orbs, one fiery orange and one azure blue, merge into a swirling cloud of bright steam that pushes the fog apart, revealing a sunny path and green cape beyond; droplets and warm sparks in the air. No text, no letters, no watermark. Wide 16:9 composition, dragon left of center, steam burst in the middle.

Visual continuity: premium realistic fantasy game concept art, painterly realism with believable materials and construction, cinematic natural lighting, coherent perspective, controlled ether magic, readable silhouette at small mobile size, consistent scale and visual quality with the Emerald Cape reference. The scene must feel inhabited and physically plausible, never like a cartoon, anime, chibi, flat vector or plastic toy render.
```

### 1.5. `story-fox.webp` — «Облачный лисёнок» (сцена story-fox, уровень 10)

Смысл сцены: за последним туманом на облаке запутался маленький облачный лисёнок; Искра осторожно освобождает его, и лисёнок довольно жмурится; лисёнок обещает остаться на мысе.

```text
Wide cinematic storybook illustration for a fairy-tale mobile puzzle game, painterly semi-realistic fantasy art in the same style, lighting and color palette as the reference images (deep twilight blues, warm golden ether glow, soft volumetric light). Scene: above the clouds at dawn, a tiny cute cloud fox cub with fluffy white-and-ginger fur is gently tangled in glowing golden threads on a small floating cloud island; a tiny dragon creature with teal-emerald scales carefully frees it; the fox cub squints happily with closed eyes; distant floating islands, waterfalls and the green Emerald Cape below in soft haze. No text, no letters, no watermark. Wide 16:9 composition, fox cub in the center.

Visual continuity: premium realistic fantasy game concept art, painterly realism with believable materials and construction, cinematic natural lighting, coherent perspective, controlled ether magic, readable silhouette at small mobile size, consistent scale and visual quality with the Emerald Cape reference. The scene must feel inhabited and physically plausible, never like a cartoon, anime, chibi, flat vector or plastic toy render.
```

### 1.6. `story-journey.webp` — «Корни под мысом» / финалы островов (сцена story-island-1 и далее)

Смысл сцены: после победы у подножия мыса вспыхивает древний знак; корни под островом тянутся к морю; вдалеке отвечает огонёк другого острова — путь открыт.

```text
Wide cinematic storybook illustration for a fairy-tale mobile puzzle game, painterly semi-realistic fantasy art in the same style, lighting and color palette as the reference images (deep twilight blues, warm golden ether glow, soft volumetric light). Scene: beneath a floating green cape island, huge ancient roots glowing with emerald ether light reach down toward a turquoise sea; an ancient golden sign carved into the rock face flares up; in the far distance a small warm light answers from another floating island across the clouds; waterfalls and mist between the islands. No text, no letters, no watermark. Wide 16:9 composition, glowing roots in the center, distant island light upper right.

Visual continuity: premium realistic fantasy game concept art, painterly realism with believable materials and construction, cinematic natural lighting, coherent perspective, controlled ether magic, readable silhouette at small mobile size, consistent scale and visual quality with the Emerald Cape reference. The scene must feel inhabited and physically plausible, never like a cartoon, anime, chibi, flat vector or plastic toy render.
```

---

## Часть 2. ОСТРОВА — ФОНЫ (вертикаль для телефона + панорама для сюжета)

### 2.1. Канонический промпт острова (шаблон)

Для каждого острова — **два отдельных задания**: вертикальный мобильный фон (9:19.5) и широкая панорама 16:9. В обоих сохраняются одна палитра, материалы, главный ориентир и направление света. **На фоне нельзя заранее рисовать восстановленные здания** — нужны шесть пустых площадок под отдельные здания.

```text
Create a premium realistic fantasy game environment for Ether Keepers.
Island: [ISLAND NAME].
Story role: [ONE-SENTENCE STORY FUNCTION].
Natural environment: [WEATHER, TERRAIN, WATER, CLOUDS OR CRYSTALS].
Local materials: [STONE, WOOD, METAL, CRYSTAL, CLOUDSTONE OR OTHER MATERIALS].
Gameplay mechanic: [MECHANIC AND WHAT THE PLAYER MUST READ VISUALLY].
Landmarks: [SIX LOCAL LANDMARKS], but leave six clearly visible empty restoration sites for separate building overlays. Do not render completed versions of those six buildings in the background.
Composition: [VERTICAL 9:19.5 MOBILE SCENE OR 16:9 STORY PANORAMA], one dominant landmark, layered depth, clear paths, readable foreground, safe space for characters and interface, believable floating-island scale.
Lighting: [TIME OF DAY], [PRIMARY LIGHT COLOR], subtle ether rim light, consistent shadows and reflections.

Visual continuity: premium realistic fantasy game concept art, painterly realism with believable materials and construction, cinematic natural lighting, coherent perspective, controlled ether magic, readable silhouette at small mobile size, consistent scale and visual quality with the Emerald Cape reference. The scene must feel inhabited and physically plausible, never like a cartoon, anime, chibi, flat vector or plastic toy render.
No completed restoration buildings, no close-up characters, no text, no letters, no logo, no watermark, no UI, no random modern objects.
Output: opaque JPG, no text. Generate the vertical mobile background and 16:9 story panorama as separate images, not a contact sheet.
```

### 2.2. Готовые подстановки по островам

| Остров | Название (EN) | Среда | Архитектурный мотив / ориентиры | Механика |
|---|---|---|---|---|
| 2 | Azure Thresholds | turquoise waterfalls and mist around a floating island | suspended stone bridges, waterwheel, tidal lock, pier, watchtower, blue ether heart | tides move pieces through portals and open submerged routes |
| 3 | Sun Terraces | golden sunny terraces, warm dry wind | greenhouses, windmills, irrigation channels, apiary, barn | sun cycle: hot cells alternate with wind belts |
| 4 | Moon Garden | night garden, silver trees, still ponds | observatory, silver bridge, firefly garden, fountain | moonlight phases reveal hidden cells |
| 5 | Amethyst Spires | violet crystal fields under twilight sky | crystal spires, mines, crystal bridges, hall of crystals | crystal veins charge and resonate |
| 6 | Windy Meadows | emerald windy meadows, high clouds | barns, air towers, wind swings, kite field, wind tree | wind belts carry tiles along routes |
| 7 | Star Forge | volcanic floating rock under deep crimson night sky | celestial furnace, anvils, forge tower, chains, cooling basin, star-metal heart | heat rises after cascades, explosions release it |
| 8 | Crystal Temple | mirror-bright temple halls above clouds | colonnades, mirror hall, ice chapel, altar of light, bell tower | mirror cells repeat the last unfinished shift |
| 9 | Floating Ruins | ancient ruins drifting above the cloud sea | broken bridges, stone guardians, ether funnel, star gates | gravity shifts and falling routes |
| 10 | Heart of Ether | central citadel island with a great ether source | citadel, common bridge, crystal crown, heavenly vault | all elements combined |
| 11 | Mirror Shallows | lagoons and mirror shallows at dusk | mirror pier, tide chapel, light lens, bubble garden | mirror cells accumulate charge |
| 12 | Sequential Light Routes | floating stone platforms above a turquoise cloud sea at dawn | dawn conduit, route tower, prism of light, flow knot, route observatory, sequential light beacon | light conductors must ignite in sequence |
| 13 | Sky Meadows | sky meadows and cloud piers | cloud pier, wind garden, stream tower, sky terraces, nest of air spirits | cloud routes and drifting platforms |
| 14 | Crystal Veins | deep crystal-vein caverns and shafts | crystal mine, hall of veins, prism, master's vault, crystal bridge | crystal cells and resonance |
| 15 | Forge Cells | red-gold celestial forge island | star forge, anvils, forge cells, bellows, star smelter | forge cells heat up and forge specials |
| 16 | Turning of Time | blue-violet time island | clock tower, time lock, hall of directions, falling observatory | temporal gravity and time trials |
| 17 | Cloud Labyrinth | cloud labyrinths above the ether abyss | high beacons, cloud corridors, labyrinth map | cloud routes between turns |
| 18 | Drifting Bridges | separated floating rocks above a luminous ether abyss | movable bridge spans, cartographer archive, compass tower, safe bridge, height beacon, map heart | routes shift between turns, at least two paths stay open |
| 19 | Wind Nests | giant nests and stream towers in high winds | lower nest, wind tower, feather storage, stream garden | wind routes and gusts |
| 20 | Deep Veins | underground ether veins and shafts | vein entrance, crystal store, mine lanterns, first lift, deep heart | deep research: explore by moves |
| 21 | Crystal Mines (lifts) | crystal mines with lifts and galleries | lift tower, deep mine, safe post, vein laboratory, lift map | lifts and vertical routes |
| 22 | Ether Abyss | the ether abyss, deepest layer | depth key, abyss gates, depth archive, ether beacon, last lift, depth compass | final descent routes |

Имена файлов поставки: вертикаль — `island<N>-vertical-background.webp`, панорама — `island<N>-story-panorama.webp` (для острова 2 также существует мобильная версия `island2-mobile-background.webp` — по желанию).

**Уже готово (не генерировать повторно):** остров 1 (фон, постройки, персонажи), остров 2 (вертикаль, панорама, мобильный фон, портрет Неро), остров 12 (все фоны, портрет Люмы, 6 пар зданий), острова 20–22 (фоны JPG и портреты Илары, Таро, Севры). Остальные фоны островов 3–11 и 13–19 сейчас условные (процедурные) — их и нужно сгенерировать по шаблону выше с подстановками из таблицы.

### 2.3. Пример полностью готового промпта (остров 2, Лазурные пороги)

```text
Create a premium realistic fantasy game environment for Ether Keepers.
Island: Azure Thresholds.
Story role: turquoise waterfalls guard the road to the next island, and the keeper must learn to read the tides.
Natural environment: turquoise waterfalls, mist and rainbows around a floating island above the clouds.
Local materials: wet pale stone, dark timber, brass fittings, blue glass.
Gameplay mechanic: tides move pieces through portals and open submerged routes; water level must be readable at a glance.
Landmarks: suspended stone bridges, a great waterwheel, a tidal lock, a boat pier, a watchtower and a blue ether heart crystal — but leave six clearly visible empty restoration sites for separate building overlays. Do not render completed versions of those six buildings in the background.
Composition: VERTICAL 9:19.5 MOBILE SCENE, one dominant landmark, layered depth, clear paths, readable foreground, safe space for characters and interface, believable floating-island scale.
Lighting: bright morning, fresh daylight with turquoise reflections, subtle ether rim light, consistent shadows and reflections.

Visual continuity: premium realistic fantasy game concept art, painterly realism with believable materials and construction, cinematic natural lighting, coherent perspective, controlled ether magic, readable silhouette at small mobile size, consistent scale and visual quality with the Emerald Cape reference. The scene must feel inhabited and physically plausible, never like a cartoon, anime, chibi, flat vector or plastic toy render.
No completed restoration buildings, no close-up characters, no text, no letters, no logo, no watermark, no UI, no random modern objects.
Output: opaque JPG, no text.
```

---

## Часть 3. ПЕРСОНАЖИ — ПОРТРЕТЫ

### 3.1. Канонический промпт персонажа (шаблон)

```text
Create a vertical 2:3 realistic character portrait for Ether Keepers.
Character: [NAME], [ROLE AND STORY FUNCTION].
Island: [ISLAND NAME].
Identity anchors: age [AGE RANGE], face shape [FACE SHAPE], hair [HAIR], skin tone [SKIN TONE], body type [BODY TYPE], distinctive feature [DISTINCTIVE FEATURE]. Preserve these anchors exactly in every variation.
Clothing: practical clothing for [ISLAND ENVIRONMENT], made from [LOCAL MATERIALS], using [ISLAND PALETTE] and motifs connected to [ISLAND CULTURE].
Props: [ONE OR TWO PROPS THAT EXPLAIN THE MECHANIC].
Pose: calm, intelligent, approachable and slightly alert, three-quarter view, natural anatomy, readable shoulders and hands, direct expressive eyes.
Lighting: cinematic key light from [LIGHT DIRECTION], soft ether rim light in [ACCENT COLOR], realistic skin, hair and fabric detail, restrained background related to the island.

Visual continuity: premium realistic fantasy game concept art, painterly realism with believable materials and construction, cinematic natural lighting, coherent perspective, controlled ether magic, readable silhouette at small mobile size, consistent scale and visual quality with the Emerald Cape reference. The scene must feel inhabited and physically plausible, never like a cartoon, anime, chibi, flat vector or plastic toy render.
No text, logo, watermark, emoji, cartoon, anime, chibi, exaggerated anatomy, plastic 3D, busy background or changed identity.
Output: opaque vertical 2:3 JPG, no text.
```

### 3.2. Хранители (4 главных персонажа) — нужны реалистичные портреты вместо нынешних SVG

Сейчас портреты хранителей — процедурные SVG. Нужны живописные портреты 2:3 в едином стиле; настроения (радость/грусть/разговор) в игре сейчас меняют только мимику SVG — для растровых версий достаточно одного нейтрального портрета на хранителя, эмоции добавим CSS-подсказками или отдельными генерациями позже.

**Лира — Хранительница рассвета** (`keeper-lyra.webp`). Тёплая, внимательная; поддержка и очищение; открывает игру. Якоря: женщина около 30 лет, мягкое овальное лицо, тёплые светлые волосы, лёгкая улыбка; одежда цвета рассвета (золотой, персиковый) с эфирным орнаментом; реквизит — светящийся кристалл рассвета.

```text
Create a vertical 2:3 realistic character portrait for Ether Keepers.
Character: Lyra, Keeper of Dawn, warm support healer who cleanses islands with morning light.
Island: Emerald Cape.
Identity anchors: age about 30, soft oval face, warm light-brown hair in a loose braid, fair warm skin, slim graceful build, gentle attentive expression, small golden dawn-crystal pendant. Preserve these anchors exactly.
Clothing: practical keeper robe in dawn gold and peach tones with emerald embroidery, light layered fabrics for a green sea cape.
Props: a small glowing dawn crystal in one hand.
Pose: calm, intelligent, approachable and slightly alert, three-quarter view, natural anatomy, readable shoulders and hands, direct expressive eyes.
Lighting: soft dawn key light from upper left, warm golden ether rim light, realistic skin, hair and fabric detail, restrained background of the green cape and sea.

Visual continuity: premium realistic fantasy game concept art, painterly realism with believable materials and construction, cinematic natural lighting, coherent perspective, controlled ether magic, readable silhouette at small mobile size, consistent scale and visual quality with the Emerald Cape reference. The scene must feel inhabited and physically plausible, never like a cartoon, anime, chibi, flat vector or plastic toy render.
No text, logo, watermark, emoji, cartoon, anime, chibi, exaggerated anatomy, plastic 3D, busy background or changed identity.
Output: opaque vertical 2:3 JPG, no text.
```

**Каэль — Страж прилива** (`keeper-kael.webp`). Спокойный наблюдатель, тактика и цепные реакции. Якоря: мужчина около 35 лет, волевое лицо, тёмные волосы, сдержанное выражение; одежда морских тонов (лазурь, бирюза); реквизит — компас приливов или морская карта.

```text
Create a vertical 2:3 realistic character portrait for Ether Keepers.
Character: Kael, Guardian of the Tide, calm tactician who reads water routes and chain reactions.
Island: Azure Thresholds.
Identity anchors: age about 35, strong calm face, dark wet-look hair tied back, weathered tan skin, sturdy broad-shouldered build, focused observant gaze, brass tide compass pendant. Preserve these anchors exactly.
Clothing: practical seafarer's coat in deep azure and turquoise with brass fittings, rope and waterproof canvas for waterfalls and tides.
Props: a brass tide compass and a rolled sea chart.
Pose: calm, intelligent, approachable and slightly alert, three-quarter view, natural anatomy, readable shoulders and hands, direct expressive eyes.
Lighting: fresh morning key light from the left, turquoise ether rim light, realistic skin, hair and fabric detail, restrained background of waterfalls and bridges.

Visual continuity: premium realistic fantasy game concept art, painterly realism with believable materials and construction, cinematic natural lighting, coherent perspective, controlled ether magic, readable silhouette at small mobile size, consistent scale and visual quality with the Emerald Cape reference. The scene must feel inhabited and physically plausible, never like a cartoon, anime, chibi, flat vector or plastic toy render.
No text, logo, watermark, emoji, cartoon, anime, chibi, exaggerated anatomy, plastic 3D, busy background or changed identity.
Output: opaque vertical 2:3 JPG, no text.
```

**Мира — Кузнец искр** (`keeper-mira.webp`). Смелая и азартная; комбо и специальные фишки. Якоря: женщина около 28 лет, решительное лицо, тёмные волосы, искра азарта в глазах; одежда кузнеца (кожа, металл, тёплые красные тона); реквизит — небольшой молот или раскалённая заготовка.

```text
Create a vertical 2:3 realistic character portrait for Ether Keepers.
Character: Mira, Spark-Smith, bold energetic keeper who turns one good move into a chain of events.
Island: Star Forge.
Identity anchors: age about 28, determined expressive face, dark hair in a practical ponytail, warm olive skin, athletic build, fearless cheerful energy, soot-smudged cheek, leather smith's apron straps. Preserve these anchors exactly.
Clothing: practical forge clothing of dark leather, copper and iron details in warm red-gold tones for a celestial forge island.
Props: a small smith's hammer and a glowing hot metal blank.
Pose: calm, intelligent, approachable and slightly alert, three-quarter view, natural anatomy, readable shoulders and hands, direct expressive eyes.
Lighting: warm forge key light from the right, orange ether rim light, realistic skin, hair and fabric detail, restrained background of anvils and glowing forge.

Visual continuity: premium realistic fantasy game concept art, painterly realism with believable materials and construction, cinematic natural lighting, coherent perspective, controlled ether magic, readable silhouette at small mobile size, consistent scale and visual quality with the Emerald Cape reference. The scene must feel inhabited and physically plausible, never like a cartoon, anime, chibi, flat vector or plastic toy render.
No text, logo, watermark, emoji, cartoon, anime, chibi, exaggerated anatomy, plastic 3D, busy background or changed identity.
Output: opaque vertical 2:3 JPG, no text.
```

**Орен — Картограф руин** (`keeper-oren.webp`). Молчаливый и любознательный; исследование и артефакты. Якоря: мужчина около 40 лет, задумчивое лицо, седые виски, внимательный взгляд; одежда путешественника (фиолетово-серые тона); реквизит — старая карта и лупа/компас.

```text
Create a vertical 2:3 realistic character portrait for Ether Keepers.
Character: Oren, Cartographer of Ruins, quiet curious researcher of ancient places and artifacts.
Island: Floating Ruins.
Identity anchors: age about 40, thoughtful angular face, dark hair with grey at the temples, fair skin, lean build, attentive inquisitive gaze, round spectacles on a cord, worn travel cloak. Preserve these anchors exactly.
Clothing: practical traveler's clothing in muted violet-grey and stone tones with leather satchel and map tubes, for drifting ruins above the clouds.
Props: an old rolled map and a brass compass.
Pose: calm, intelligent, approachable and slightly alert, three-quarter view, natural anatomy, readable shoulders and hands, direct expressive eyes.
Lighting: soft overcast key light from above, violet ether rim light, realistic skin, hair and fabric detail, restrained background of floating ruins and broken bridges.

Visual continuity: premium realistic fantasy game concept art, painterly realism with believable materials and construction, cinematic natural lighting, coherent perspective, controlled ether magic, readable silhouette at small mobile size, consistent scale and visual quality with the Emerald Cape reference. The scene must feel inhabited and physically plausible, never like a cartoon, anime, chibi, flat vector or plastic toy render.
No text, logo, watermark, emoji, cartoon, anime, chibi, exaggerated anatomy, plastic 3D, busy background or changed identity.
Output: opaque vertical 2:3 JPG, no text.
```

### 3.3. Жители островов (нужны портреты по матрице из раздела 4 ROADMAP_REWORKED)

Готовы: Неро (остров 2), Сола (остров 3), Лунь (остров 4), Эллиан (остров 5), Вея (остров 6), Брам (остров 7), Ирис (остров 8), Тарн (остров 9), Эхо (остров 10), Люма (остров 12), Илара, Таро и Севра (острова 20–22). Портреты для островов 14–16 переиспользуют соответственно Эллиана, Брама и Люму с изменением одежды/контекста в будущих сценах; отдельная генерация не нужна. Осталось сгенерировать жителей островов 11, 13 и 17–19 по шаблону 3.1 с якорями ниже. Имена файлов: `island<N>-<name>.webp` (например, `island13-veyra.webp`).

| Остров | Житель | Роль | Якоря (identity anchors) для промпта |
|---|---|---|---|
| 11 | Лира | проводник отражений | женщина ~30 лет, зеркальная гладь вокруг; одежда отмелей — серебро и морская волна; реквизит — зеркальная сфера |
| 13 | Вейра | собирательница ветров | женщина ~27 лет, лёгкая фигурка, светлые волосы; одежда небесных лугов — белый и голубой; реквизит — сачок для ветров/перья |
| 17 | Аэла | картограф облаков | женщина ~32 лет, собранные волосы, карты облаков; одежда — серо-голубая; реквизит — карта лабиринта |
| 18 | Орин | собиратель мостов | мужчина ~38 лет, крепкий, верёвки и карабины; одежда — коричневый и латунь; реквизит — чертёж моста |
| 19 | Нива | хранительница гнёзд | женщина ~29 лет, перья в волосах, тёплая улыбка; одежда — мягкие природные тона; реквизит — большое перо |

Для каждого жителя подстановка в шаблон 3.1: имя и роль из таблицы, остров, якоря из таблицы, одежда из местных материалов острова, реквизит по механике острова (см. таблицу 2.2), свет — по палитре острова.

### 3.4. Искра и облачный лисёнок (маскоты)

Сейчас Искра на экране игры и лисёнок в альбоме рисуются SVG (готовые спрайты `spark.webp`/`fox.webp` есть только для главного меню). Нужно:

**Искра, стадии роста** (`spark-stage1.webp` … `spark-stage6.webp`, прозрачный PNG 1:1, желательно 1024×1024): маленький дракончик, бирюзово-изумрудная чешуя, кремовое брюшко, большие выразительные глаза; стадии: 1 — малыш без крыльев; 2 — маленькие рожки; 3 — светящийся кристалл на груди; 4 — крылья; 5 — золотая коронка; 6 — нимб. Пример промпта для стадии 4:

```text
Create one isolated cute baby dragon game character asset for Ether Keepers, transparent background. Small friendly dragon with teal-emerald scales, cream belly, big expressive amber eyes, tiny horns, small wings spread, sitting pose looking at the viewer, premium realistic painterly fantasy game art matching the reference, believable scales and soft cinematic light, readable silhouette at small size. No text, logo, watermark, no background, no ground plane. True alpha transparency, square 1:1 PNG master, preferably 1024x1024, complete character visible and not cropped.
```

**Облачный лисёнок, фотографии альбома** (`fox-photo1.webp`, `fox-photo2.webp`, `fox-photo3.webp`, непрозрачные 4:3 или 16:10): пушистый бело-рыжий лисёнок на облаке в разных позах (среда обитания мыса; сон на облаке; игра с Искрой у водопада). Плюс одна сцена обитания (`fox-habitat.webp`, 16:9): облачная полянка на Изумрудном мысе с лисёнком.

```text
Wide cozy storybook illustration for a fairy-tale mobile puzzle game, painterly semi-realistic fantasy art in the game's unified style (twilight blues, warm golden ether glow, soft volumetric light). Scene: a tiny fluffy white-and-ginger cloud fox cub sleeping curled on a small floating cloud island above the sea at dawn, soft mist below, distant floating islands and waterfalls, a green cape with a great tree in the far background. No text, no letters, no watermark. Wide composition, fox cub centered.
```

---

## Часть 4. СТРОЕНИЯ (здания) — восстановленные и разрушенные

### 4.1. Канонический промпт здания (шаблон)

Для каждого здания — **два отдельных задания**: `restored` и `ruined`. Состояния совпадают по камере, масштабу, основанию, силуэту и направлению света. Мастер: **PNG с настоящей прозрачностью, квадрат 1:1, желательно 2048×2048**; поставка: WebP 1024×1024 с альфой, quality 88 (см. 0.3).

```text
Create one isolated realistic fantasy building asset for Ether Keepers.
Island: [ISLAND NAME].
Building: [BUILDING NAME].
Building id: [BUILDING ID].
State: [RUINED OR RESTORED].
Function: [GAMEPLAY OR STORY FUNCTION].
Materials: [LOCAL MATERIALS], with [ISLAND-SPECIFIC DETAILS].
Silhouette: one dominant readable shape, complete object visible, stable base, no overlap with other buildings, recognizable at 180–240 pixels.
Camera: front three-quarter view, same camera height and focal length for both ruined and restored states.
Lighting: match the island background, [LIGHT DIRECTION], controlled ether glow only in the restored state where it explains the function.
Ruined state: [BROKEN ELEMENTS, WEATHERING, MISSING PARTS, DUST OR VINES], but preserve the original structure and silhouette.
Restored state: same structure fully repaired, believable construction, functional details visible, clean edges and coherent shadows.

Visual continuity: premium realistic fantasy game concept art, painterly realism with believable materials and construction, cinematic natural lighting, coherent perspective, controlled ether magic, readable silhouette at small mobile size, consistent scale and visual quality with the Emerald Cape reference. The scene must feel inhabited and physically plausible, never like a cartoon, anime, chibi, flat vector or plastic toy render.
No background, no ground plane beyond the object base, no characters, no text, no letters, no logo, no watermark, no contact sheet. Preserve true alpha transparency.
Output: separate transparent PNG master, square 1:1, preferably 2048×2048, complete object not cropped.
```

### 4.2. Готовые названия зданий по островам (6 на остров)

Файлы поставки: `<assetKey>-restored.webp` и `<assetKey>-ruined.webp`. Для островов 1–10 и 11, 13–22 assetKey я подберу при подключении по вашим файлам (достаточно, чтобы имя файла содержало название острова, здания и состояние, например `island2-waterwheel-restored.png`).

- **Остров 1 (Изумрудный мыс)** — уже готово (WebP в игре): Мостик, Фонарь у причала, Маяк, Хижина хранителя, Каменный сад, Сердце острова.
- **Остров 2 (Лазурные пороги)** — `island2-building1..6`: Водяное колесо (`island2-waterwheel`), Шлюз прилива (`island2-tide-lock`), Подвесной мост (`island2-suspension-bridge`), Сторожевая башня порогов (`island2-watchtower`), Причал лодок (`island2-pier`), Кристалл лазурного потока (`island2-azure-heart`). Материалы: мокрый светлый камень, тёмное дерево, латунь, синее стекло; свет — свежее утро.
- **Остров 3 (Солнечные террасы)**: Террасы, Оранжерея, Пасека, Ветряная мельница, Амбар, Сердце террас.
- **Остров 4 (Лунный сад)**: Беседка, Фонтан, Серебряный мост, Сад светлячков, Обсерватория, Сердце сада.
- **Остров 5 (Аметистовые шпили)**: Кристальная шахта, Плавильня, Ворота шпилей, Зал кристаллов, Мастерская, Сердце шпилей.
- **Остров 6 (Ветряные луга)**: Ветряные качели, Стан пастухов, Воздушный змей, Луговой амбар, Древо ветров, Сердце лугов.
- **Остров 7 (Звёздная кузня)**: Горн, Наковальня, Звёздный плавильник, Кузнечные меха, Башня кузнеца, Сердце кузни.
- **Остров 8 (Кристальный храм)**: Колоннада, Зеркальный зал, Ледяная часовня, Алтарь света, Звонница, Сердце храма.
- **Остров 9 (Парящие руины)**: Древний мост, Каменные стражи, Воронка Эфира, Забытая башня, Звёздные врата, Сердце руин.
- **Остров 10 (Сердце Эфира)**: Источник Эфира, Венец кристаллов, Небесный свод, Цитадель, Око Эфира, Сердце Эфира.
- **Остров 11 (Зеркальные отмели)**: Зеркальная пристань, Часовня прилива, Маячная линза, Сад пузырьков, Комната хранителя, Маяк Отражённого света.
- **Остров 12 (Маршруты света)** — уже готово (6 пар WebP в игре): Проводник рассвета, Башня маршрутов, Призма света, Узел потоков, Обсерватория пути, Маяк последовательного света.
- **Остров 13 (Небесные луга)**: Облачный причал, Ветряной сад, Башня потоков, Небесные террасы, Гнездо воздушных духов, Сердце небесных лугов.
- **Остров 14 (Кристаллические жилы)**: Кристальная шахта, Зал жил, Призма, Свод мастера, Кристальный мост, Сердце жил.
- **Остров 15 (Кузнечные клетки)**: Горн, Наковальня, Кузнечные клетки, Меха, Звёздный плавильник, Сердце кузни.
- **Остров 16 (Поворот времени)**: Часовая башня, Временной шлюз, Зал направлений, Обсерватория падения, Путь проводницы, Сердце времени.
- **Остров 17 (Облачные лабиринты)**: Облачный причал, Карта лабиринтов, Безопасный мост, Маяк высоты, Дом Аэлы, Сердце облаков.
- **Остров 18 (Дрейфующие мосты)**: Дрейфующий пролёт, Узел мостов, Зал картографа, Компас высот, Архив Орина, Карта высот.
- **Остров 19 (Гнёзда ветров)**: Нижнее гнездо, Башня ветров, Гнездо Нивы, Хранилище перьев, Сад потоков, Сердце гнёзд.
- **Остров 20 (Глубокие жилы)**: Вход в жилу, Кристальный склад, Фонари шахты, Пункт разведки, Первый лифт, Сердце жил.
- **Остров 21 (Кристальные шахты)**: Лифтовая башня, Глубокая шахта, Безопасный пост, Лаборатория жил, Карта подъёмников, Ключ глубины.
- **Остров 22 (Бездна Эфира)**: Врата бездны, Архив глубин, Смотровой колодец, Маяк Эфира, Последний лифт, Компас глубин.

Подстановка в шаблон 4.1: Island — название острова (EN из таблицы 2.2), Building — название здания (перевести на английский), Building id — `island<N>-building<M>`, Materials и Lighting — по среде острова (таблица 2.2), Function — по смыслу здания (например, маяк — «sends light onward», мост — «connects floating rocks», сердце — «source of ether light for the island»).

### 4.3. Готовые промпты внешней партии: здания островов 13–16 (восстановленные)

```text
Create a single isolated restored fantasy building asset for a premium mobile puzzle game: the Nest of Air Spirits on a floating sky-meadow island. A realistic monumental woven nest sanctuary built from pale wood, living branches, feathers and flowing wind ribbons, perched on a small floating rock with a luminous blue-white ether crystal. Airy elegant silhouette, believable natural construction, front three-quarter view, complete building visible, cinematic realistic fantasy game concept art, no people, no text, no logo, no watermark, clean true transparent background, crisp edges.
```
Файл: `island13-air-spirit-nest-restored.png` (остров 13, `island13-building5`).

```text
Create a single isolated restored fantasy building asset for a premium mobile puzzle game: the Crystal Bridge on a deep violet crystal-vein island. A realistic grand suspended bridge made of translucent amethyst and pale stone, with glowing crystal veins, elegant arches, small landing towers and believable structural engineering. Rich violet and cyan ether glow, front three-quarter view, complete structure visible, cinematic realistic fantasy game concept art, no people, no text, no logo, no watermark, clean true transparent background, crisp edges.
```
Файл: `island14-crystal-bridge-restored.png` (остров 14, `island14-building5`).

```text
Create a single isolated restored fantasy building asset for a premium mobile puzzle game: the Forge Cells on a red-gold celestial forge island. A realistic fortress-like blacksmith workshop with several connected forge chambers, heavy iron doors, glowing orange furnace windows, copper pipes and a tall chimney. Detailed stone and metal construction, strong readable silhouette, front three-quarter view, complete building visible, cinematic realistic fantasy game concept art, no people, no text, no logo, no watermark, clean true transparent background, crisp edges.
```
Файл: `island15-forge-cells-restored.png` (остров 15, `island15-building3`).

```text
Create a single isolated restored fantasy building asset for a premium mobile puzzle game: the Observatory of Falling Time on a blue-violet time island. A realistic tall observatory tower with a rotating celestial dome, suspended clockwork rings, a vertical hourglass core and silver-blue ether glow. Elegant stone and brass architecture, believable mechanisms, front three-quarter view, complete building visible, cinematic realistic fantasy game concept art, no people, no text, no logo, no watermark, clean true transparent background, crisp edges.
```
Файл: `island16-falling-observatory-restored.png` (остров 16, `island16-building4`).

### 4.4. Готовые промпты острова 12 (если понадобятся перегенерации; сейчас всё готово)

Маяк последовательного света, восстановленный (`island12-sequential-light-beacon-restored.png`):

```text
Create one isolated restored realistic fantasy building asset for Ether Keepers.
Island: Sequential Light Routes.
Building: Sequential Light Beacon.
Building id: island12-building6.
State: RESTORED.
Function: the final landmark that sends a completed sequence of light conductors onward across the turquoise cloud sea.
Materials: believable weathered ivory limestone, pale blue stone, brushed silver open-frame ribs, one clear faceted cyan crystal and a little integrated moss.
Silhouette: one tall central beacon crystal suspended in a simple open three-rib frame above a broad six-sided stepped stone base; one thin horizontal orbit ring halfway up. Keep the silhouette distinct from the masonry Route Tower. No tower walls, roof, dome, side crystals or extra structures.
Camera: front three-quarter view, slightly elevated about 20 degrees, 50mm-equivalent perspective; match the same camera height, scale and lighting used for the other Island 12 buildings. Center the complete object with transparent margins; do not crop the base or the crystal.
Lighting: soft dawn key light from upper left, coherent shadow confined to the object's own base, restrained cyan ether glow in the crystal and route ring only in the restored state.

Visual continuity: premium realistic fantasy game concept art, painterly realism with believable materials and construction, cinematic natural lighting, coherent perspective, controlled ether magic, readable silhouette at small mobile size, consistent scale and visual quality with the Emerald Cape reference. The scene must feel inhabited and physically plausible, never like a cartoon, anime, chibi, flat vector or plastic toy render.
Do not change the requested identity, island palette, camera language or material logic. No readable text, letters, logo, watermark or user interface.
No background, no separate ground plane beyond the building's own compact base, no characters, no text, no logo, no watermark, no contact sheet. Preserve true alpha transparency.
Output: separate transparent PNG master, square 1:1, preferably 2048×2048, complete object visible and not cropped.
```

Разрушенные версии зданий 1–6 острова 12 выполняются **по восстановленному мастеру как референсу**, с сохранением камеры/масштаба/силуэта; повреждения умеренные (сколы, трещины, мох, погашенное свечение), структура сохраняется. Полные тексты этих шести промптов — в `ROADMAP_REWORKED.md`, раздел «Разрушенные версии зданий 1–6» (строки 322–360). Сейчас они не нужны: все шесть пар уже в игре.

---

## Часть 5. ИЛЛЮСТРАЦИИ «КНИГИ ХРАНИТЕЛЯ» (19 страниц правил)

Сейчас каждая страница книги — SVG-схема. Нужны живописные мини-иллюстрации в едином стиле игры (не схемы и не текст): одна картинка на страницу, формат примерно 4:3, непрозрачная. Имена файлов: `rules-<id>.webp`.

| id | Тема страницы | Что показать на картинке |
|---|---|---|
| basics | Основы игры | три разноцветных кристалла-фишки на каменном поле, золотая стрелка хода |
| rocket | Ракета | огненная ракета из кристаллов пронзает ряд фишек |
| bomb | Бомба | взрыв кристаллов, ударная волна по соседним клеткам |
| dragon | Вестник (дракон) | маленький дракончик Искра с лучом света через поле |
| sphere | Сфера | светящаяся сфера Эфира в центре поля, лучи по всем направлениям |
| ice | Лёд | кристаллы под слоем льда на морозном поле |
| fog | Туман | фишки, прячущиеся в тумане, свет фонаря Искры |
| dark | Тьма | тёмные клетки с лунным светом по краям |
| chain | Цепь | скованные цепью кристаллы, замок и ключ рядом |
| heat | Перегрев | раскалённые клетки кузни, пар и искры |
| reflection | Отражение | зеркальные клетки, фишка и её отражение |
| resonance | Резонанс | Искра с полной шкалой резонанса, аура света |
| crystal-veins | Кристаллические жилы | светящиеся жилы в камне, пульс энергии |
| forge-cells | Кузнечные клетки | кузнечная клетка с молотом и заготовкой |
| temporal-gravity | Временная гравитация | поле с направлением падения, часовые кольца |
| time-trial | Испытание временем | песочные часы и фишки в лучах света |
| cloud-routes | Облачные маршруты | облачный мост между парящими островами |
| deep-research | Исследование глубин | лифт в глубину жилы, фонари шахты |
| boss | Босс | арена с боссом-стражем и Искрой напротив |

Общий шаблон для каждой (подставить тему из таблицы):

```text
Create a small square-ish painterly fantasy illustration for a game rule book page in Ether Keepers: [ТЕМА ИЗ ТАБЛИЦЫ]. Premium realistic fantasy game concept art, painterly realism, cinematic lighting, deep twilight blue and warm golden ether palette, believable materials, readable silhouette at small size. No text, no letters, no logo, no watermark, no UI, no cartoon, anime, chibi or flat vector style. Opaque image, no transparency.
```

---

## Часть 6. ПРИЁМКА И ПЕРЕДАЧА ГОТОВЫХ ИЗОБРАЖЕНИЙ

Файл считается готовым, если выполнены все пункты:

1. Отдельный файл на каждое задание; имя файла совпадает с указанным в задании.
2. Стиль — реалистичный живописный концепт-арт игры (часть 0.1), не мультяшный и не векторный.
3. Объект/сцена полностью видны, не обрезаны; для зданий — настоящий alpha-канал, без фона-подделки.
4. Нет текста, логотипов, водяных знаков, интерфейса и лишних персонажей.
5. Разрушенное и восстановленное здания совпадают по камере, масштабу, основанию и силуэту.
6. На фоне острова нет заранее восстановленных зданий — только шесть пустых площадок.
7. Персонаж сохраняет identity anchors во всех вариантах (лицо, причёска, костюм, главный аксессуар).
8. Адаптация в поставку: **WebP**, размеры и вес — по части 0.3 (здания 1024×1024 с альфой, quality 88; фоны до 1920 px; портреты до 1536 px по высоте).

**Как передавать:** пришлите файлы (или архив) с сохранёнными именами из заданий. Я проверю каждое изображение, при необходимости уменьшу/конвертирую в WebP по требованиям 0.3, подключу в игру (реестры фонов, портретов и зданий, паспорта островов), прогоню тесты и сборку. Если какое-то изображение не пройдёт приёмку (обрезан объект, нет прозрачности, чужой стиль) — скажу, какое именно и почему, и какой промпт поправить.

**Приоритет генерации (если делать по частям):** 1) сюжетные иллюстрации (часть 1) — видны раньше всего; 2) здания острова 2 (часть 4.2) — ближайший спринт; 3) портреты хранителей (часть 3.2); 4) фоны и жители островов 3–11, 13–19 (части 2–3); 5) здания остальных островов; 6) Искра/лисёнок и книга правил (части 3.4 и 5).
