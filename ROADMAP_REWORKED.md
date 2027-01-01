# Ether Keepers — переработанная дорожная карта до 3000 уровней

**Версия:** 3.4
**Дата:** 2 января 2027 года
**Текущая версия приложения:** 0.19.3
**Главная цель:** довести кампанию до 3000 уровней, сохранив качество острова 1 как визуальный стандарт для всех последующих локаций.

## 1. Зафиксированный стандарт игры

Каждый остров должен восприниматься как отдельное место, а не как смена цвета фона. Для каждого острова обязательны:

- уникальный широкий фон с собственной природой, архитектурой, материалами и освещением;
- отдельная вертикальная мобильная композиция для iPhone и широкая панорама для сюжетных экранов;
- шесть отличающихся восстанавливаемых объектов в разрушенном и восстановленном состояниях;
- один житель с реалистичным портретом, ролью, характером и сюжетной функцией;
- собственная игровая механика, обучающая серия и визуальные эффекты;
- босс с отдельным дизайном, ареной и фазами;
- индивидуальные звуковые мотивы и цветовая палитра;
- мобильная версия изображения без мелких деталей, которые теряются на экране iPhone.
- паспорт острова со статусом полноты комплекта и автоматической проверкой обязательных ассетов.

Визуальная связь с островом 1 сохраняется через реалистичную игровую иллюстрацию, единый масштаб сцены, кинематографический свет, аккуратную детализацию и отсутствие мультяшной стилизации. Уникальность достигается содержанием сцены, а не случайным фильтром цвета.

## 2. Что уже выполнено и больше не является отдельной задачей

Следующие пункты убраны из будущих итераций как завершённые:

- уровни 1–1500 с сохранением исходной нумерации;
- острова 1–22 и диапазоны уровней 1–1500;
- острова 11–13 и механика зеркальных клеток;
- острова 14–16, кристаллические клетки, кузнечные клетки и временные испытания;
- острова 17–19, маршруты и облачные уровни;
- острова 20–22, глубокие слои Эфира и исследовательское состояние;
- сохранение и восстановление исследования между сессиями;
- журнал мира, боссы, альбом, здания и восстановление островов;
- отчёты фактических симуляций уровней 1–1500: по 200 прогонов, число побед, минимум/медиана ходов и seed/replay кратчайшей победы; `minimumMoves: null` при нуле побед;
- крупные ежедневные награды, увеличенные награды за миссии и новое колесо удачи на 10 секторов;
- реалистичные ассеты островов 20–22 и портреты Илары, Таро и Севры;
- typecheck, полный набор из 326 тестов, production build и проверка `git diff --check`.

Для острова 12 подключены и записаны в паспорт вертикальный и мобильный фоны, сюжетная панорама, портрет Люмы, шесть пар «руины/восстановлено» для всех зданий, включая «Маяк последовательного света», и портрет босса Небесного Люмиса. Статус паспорта — `ready`, все флаги полноты выставлены. Следующая визуальная задача — завершить комплект острова 2, затем продолжить замену условных представлений остальных островов.

### Согласованные улучшения из внешнего анализа

В дорожную карту добавлены следующие требования, поскольку они улучшают стабильность и качество без изменения уже существующей нумерации уровней:

- фон острова не должен содержать восстановленные здания, которые игрок ещё не открыл; для шести построек должны быть видны отдельные пустые площадки;
- вертикальный фон используется в мобильном экране острова, а 16:9-панорама сохраняется для сюжета и широких экранов;
- каждый остров постепенно переводится на JSON-паспорт с координатами слоёв, зданиями, жителем, механикой, боссом, звуком, наградами и статусом готовности;
- большие главы и изображения загружаются по требованию, при этом текущая глава и домашний остров остаются доступны офлайн;
- сложность уровней измеряется успешными прохождениями, а не приближённой формулой; `minimumMoves` — минимум реально потраченных ходов среди побед, при отсутствии победы — `null`;
- оригиналы изображений перед оптимизацией сохраняются во внешнем архиве, а в мобильную поставку попадают только проверенные WebP-версии.

## 2.1. Критический первый этап — единый пакет генерации визуала

До расширения кампании и до массовой генерации новых уровней сначала формируется визуальный комплект острова. Это обязательный приоритет: нельзя считать остров готовым, если для него нет согласованных фона, жителя и шести отдельных восстанавливаемых построек.

### Порядок для каждого острова

1. Зафиксировать в паспорте острова название, среду, механику, палитру, материалы, жителя и шесть зданий.
2. Сгенерировать вертикальный мобильный фон с шестью пустыми площадками и отдельную широкую панораму с тем же художественным языком.
3. Сгенерировать портрет жителя после утверждения фона, чтобы одежда и освещение соответствовали острову.
4. Сгенерировать шесть восстановленных и шесть разрушенных зданий отдельными файлами с общей перспективой.
5. Проверить изображения на iPhone-размере, сохранить мастера во внешнем архиве и подготовить WebP для поставки.
6. Только после этого подключать ассеты в паспорт и код, а затем переходить к следующему острову.

### Неподвижный style lock для всех промптов

Этот блок добавляется к каждому заданию и не изменяется между островами:

```text
Visual continuity: premium realistic fantasy game concept art, painterly realism with believable materials and construction, cinematic natural lighting, coherent perspective, controlled ether magic, readable silhouette at small mobile size, consistent scale and visual quality with the Emerald Cape reference. The scene must feel inhabited and physically plausible, never like a cartoon, anime, chibi, flat vector or plastic toy render.
Do not change the requested identity, island palette, camera language or material logic. No readable text, letters, logo, watermark or user interface.
```

### Канонический промпт острова

Использовать для каждого острова два отдельных задания: вертикальный мобильный фон и широкую сюжетную панораму. В обоих заданиях сохраняются одна палитра, материалы, главный ориентир и направление света.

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

### Канонический промпт персонажа

Портрет создаётся только после фиксации identity anchors в паспорте. Повторные варианты должны сохранять лицо, причёску, возраст, костюм и главный аксессуар.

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

### Канонический промпт восстанавливаемого здания

Для каждого здания создаются два отдельных задания — `ruined` и `restored`. Состояния должны совпадать по камере, масштабу, основанию, силуэту и направлению света.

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

### Приёмка визуального пакета

- фон имеет отдельную мобильную вертикаль и сюжетную панораму;
- на фоне нет заранее восстановленных зданий;
- портрет сохраняет identity anchors и единый стиль;
- у каждого здания есть две версии с совпадающими камерой и основанием;
- изображения не мультяшные, не обрезаны, с настоящей прозрачностью там, где она нужна;
- мастер сохранён отдельно, а мобильный WebP проверен на iPhone-размере;
- паспорт острова остаётся `assets-pending`, пока любой обязательный пункт не готов.

## 3. Целевая структура кампании

| Диапазон | Острова | Тема блока | Состояние |
|---|---:|---|---|
| 1–300 | 1–10 | Первая история и основы мира | Выполнено |
| 301–600 | 11–13 | Отражения, свет и ветер | Выполнено |
| 601–900 | 14–16 | Кристаллы, кузницы и время | Выполнено |
| 901–1200 | 17–19 | Облака, руины и маршруты | Выполнено |
| 1201–1500 | 20–22 | Подземные жилы и Бездна Эфира | Выполнено |
| 1501–1800 | 23–25 | Сады Эфира и экспедиции | Следующая контентная итерация |
| 1801–2100 | 26–28 | Связанные зеркальные слои | План |
| 2101–2400 | 29–31 | Падающие острова и время | План |
| 2401–2700 | 32–34 | Пять стихий и древние хранители | План |
| 2701–3000 | 35–37 | Финальная история Искры | План |

Каждый блок содержит три острова по 100 уровней. Каждый остров делится на короткие сюжетные серии по 10–20 уровней, затем получает промежуточную сцену и финал.

## 4. Приоритетный визуальный спринт: острова 2–19

### Цель

Создать 18 уникальных фонов, 18 реалистичных портретов жителей и 108 вариантов восстанавливаемых зданий. Сначала выпускаются фон и портрет. Затем для каждого острова добавляются разрушенные и восстановленные здания.

### Порядок выполнения

1. Острова 2–10 — ранняя история и основные природные среды.
2. Острова 11–13 — отражения, свет и воздушные маршруты.
3. Острова 14–16 — кристаллы, кузницы и временная гравитация.
4. Острова 17–19 — облачные лабиринты, дрейфующие мосты и гнёзда ветров.
5. Создание JSON-паспорта острова до подключения полного комплекта ассетов.
6. Подключение ассетов через единые реестры фонов, портретов и зданий.
7. Проверка пустых площадок: фон не должен заранее показывать восстановленные объекты.
8. Сжатие изображений для мобильного запуска и проверка размера production-бандла.

### Матрица визуальных направлений

| Остров | Среда | Главный архитектурный мотив | Житель |
|---:|---|---|---|
| 2 | Водопады и бирюзовые пороги | Мосты, водяные колёса, шлюзы | Неро, смотритель порогов |
| 3 | Золотые солнечные террасы | Оранжереи, мельницы, ирригация | Сола, певица террас |
| 4 | Ночной лунный сад | Обсерватория, серебряные деревья, пруды | Лунь, хранитель снов |
| 5 | Аметистовые кристаллы | Шпили, шахты, кристальные мосты | Эллиан, резчик шпилей |
| 6 | Изумрудные ветреные луга | Амбары, воздушные башни, дерево ветров | Вея, пастушка ветров |
| 7 | Звёздная кузня | Горны, меха, плавильни, цепи | Брам, мастер горна |
| 8 | Храм зеркального света | Колоннады, алтарь, зеркальные залы | Ирис, звонарь храма |
| 9 | Парящие древние руины | Разорванные мосты, статуи, врата | Тарн, архивариус руин |
| 10 | Центральное Сердце Эфира | Цитадель, общий мост, эфирный источник | Эхо, голос Сердца |
| 11 | Зеркальные отмели | Лагуны, пристани, зеркальные часовни | Лира, проводник отражений |
| 12 | Маршруты последовательного света | Призмы, маяки, геометрические мосты | Люма, проводница света |
| 13 | Небесные луга | Облачные причалы, воздушные сады | Вейра, собирательница ветров |
| 14 | Кристаллические жилы | Шахты, призмы, залы мастеров | Эллиан, мастер жил |
| 15 | Кузнечные клетки | Звёздный горн, цепи, плавильни | Брам, мастер горна |
| 16 | Временная гравитация | Часовые башни, шлюзы, обсерватории | Люма, проводница времени |
| 17 | Облачные лабиринты | Высотные маяки, облачные коридоры | Аэла, картограф облаков |
| 18 | Дрейфующие мосты | Подвижные пролёты, карты, компасы | Орин, собиратель мостов |
| 19 | Гнёзда ветров | Гигантские гнёзда, башни потоков | Нива, хранительница гнёзд |

## 5. Промпт для фонового изображения острова

Промпт должен использоваться на английском языке. Название острова, механику и архитектурные объекты нужно менять для каждой генерации.

```text
Create a wide 16:9 environment key art background for a premium realistic fantasy puzzle game.

Island: [ISLAND NAME].
Environment: [NATURAL ENVIRONMENT AND WEATHER].
Architecture: [SIX DISTINCTIVE LOCAL BUILDINGS OR STRUCTURES].
Gameplay theme: [ISLAND MECHANIC].
Composition: a readable floating island scene with a clear central landmark, foreground space for the game map UI, layered depth, believable scale, paths and restoration points visible in the environment.
Style: realistic high-detail fantasy game concept art, natural materials, believable stone, wood, metal, crystal or cloud construction, cinematic lighting, subtle magical energy, coherent perspective, premium mobile game key art matching a realistic island reference.

Show a restored and inhabited atmosphere without readable text. No logo, no letters, no UI, no watermark, no close-up character, no cartoon style, no chibi style, no flat vector style, no plastic 3D toy appearance.
Output: opaque vertical 9:19.5 JPG for the mobile scene, no text. Create a matching opaque 16:9 panorama as a separate asset for story screens.
```

### Примеры подстановок

**Лазурные пороги:**

```text
Island: Azure Thresholds.
Environment: turquoise waterfalls and mist around a floating island.
Architecture: suspended stone bridges, waterwheel, tidal lock, pier, watchtower, blue ether heart.
Gameplay theme: tides move pieces through portals and open submerged routes.
```

**Звёздная кузня:**

```text
Island: Star Forge.
Environment: volcanic floating rock under a deep crimson night sky.
Architecture: celestial furnace, anvils, forge tower, chains, cooling basin, star-metal heart.
Gameplay theme: heat rises after cascades and must be released through controlled explosions.
```

**Дрейфующие мосты:**

```text
Island: Drifting Bridges.
Environment: separated floating rocks above a luminous ether abyss.
Architecture: movable bridge spans, cartographer archive, compass tower, safe bridge, height beacon, map heart.
Gameplay theme: routes shift between turns but at least two reproducible paths remain open.
```

## 6. Промпт для реалистичного портрета жителя

```text
Create a vertical 2:3 character portrait for a premium realistic fantasy puzzle game.

Character: [NAME], [ROLE].
Identity anchors: [AGE RANGE], [FACE SHAPE], [HAIR], [SKIN TONE], [BODY TYPE], [DISTINCTIVE FEATURE].
Clothing: practical clothing made for [ISLAND ENVIRONMENT], with materials and motifs inspired by [ISLAND CULTURE].
Props: [ONE OR TWO PROPS CONNECTED TO THE ISLAND MECHANIC].
Pose and expression: calm, intelligent, approachable, slightly alert, three-quarter portrait, direct readable silhouette.
Lighting: cinematic key light matching [ISLAND PALETTE], soft rim light from ether energy, realistic skin and fabric detail.
Style: highly detailed realistic fantasy game character key art, believable human anatomy, natural proportions, expressive eyes, painterly realism, consistent quality with the game's main island reference.

No text, no logo, no watermark, no emoji, no cartoon, no anime, no chibi, no exaggerated anatomy, no plastic 3D render, no busy background that hides the face.
Output: opaque vertical 2:3 JPG.
```

### Стабильность персонажей

Для каждого жителя нужно заранее зафиксировать identity anchors. При повторной генерации нельзя менять возраст, причёску, форму лица, основной костюм и главный аксессуар. Имя и роль в игре не должны зависеть от случайного результата генерации.

## 7. Промпт для восстанавливаемых зданий

Фон острова не заменяет здания. Для каждого из шести объектов нужны состояния `ruined` и `restored`.

```text
Create a realistic fantasy game building asset for the island [ISLAND NAME].

Building: [BUILDING NAME].
State: [RUINED OR RESTORED].
Materials: [STONE, WOOD, CRYSTAL, METAL, CLOUDSTONE OR OTHER LOCAL MATERIAL].
Function: [GAMEPLAY OR STORY FUNCTION].
Silhouette: clearly readable at small mobile size, one dominant shape, no overlap with other buildings.
Style: matching the realistic cinematic game key art of the island background, detailed but clean, believable construction, controlled ether glow only where appropriate.

No text, no logo, no watermark, no characters, no cartoon style. Use a transparent background when the asset is isolated and a full opaque background only when requested for a scene.
```

Разрушенное и восстановленное состояние должны иметь одинаковую точку обзора, масштаб и опорную площадку. На фоновом изображении нельзя заранее рисовать эти шесть восстанавливаемых объектов в готовом виде.

### Остров 12: визуальный комплект закрыт

**Статус на 2 января 2027:** комплект острова 12 собран полностью и подключён. В `src/assets` находятся вертикальный и мобильный фоны, сюжетная панорама, портрет Люмы, по шесть пар «руины/восстановлено» для всех зданий, включая «Маяк последовательного света», и портрет босса Небесного Люмиса. Карта острова использует мобильный фон, сюжетная карточка журнала — панораму и портрет Люмы, предпросмотр восстановления — пары зданий, а карточка босса, бой и бестиарий — портрет Люмиса. Пути записаны в паспорте `src/data/islandPassports/island-12.json`; статус паспорта — `ready`, все флаги полноты выставлены, включая `hasBossPortrait`.

Промпты ниже сохранены как воспроизводимая спецификация и архив; повторная генерация не требуется.

#### Портрет Небесного Люмиса — `boss-lumis-12`

Файл поставки: `src/assets/bosses/boss-lumis-12.webp`; квадратный аватар для мелких слотов: `src/assets/bosses/boss-lumis-12-avatar.webp`.

```text
Create a vertical 2:3 realistic character portrait for Ether Keepers.
Character: Lumis the Sky Guardian, stern keeper of the last light conductor who shuffles the order of the route.
Island: Sequential Light Routes.
Identity anchors: age about 45, severe angular face, silver-streaked dark hair pulled back, pale cool skin, tall imposing build, piercing cyan eyes, calm menacing stillness. Preserve these anchors exactly.
Clothing: formal guardian attire of pale blue stone-toned cloth, brushed silver rings and a single clear cyan crystal clasp, dawn-lit and weathered.
Props: a ring of darkened conductor keys hanging at the belt.
Pose: standing tall, three-quarter view, natural anatomy, readable shoulders and hands, direct challenging gaze.
Lighting: cold dawn key light from upper left, faint cyan ether rim light, restrained background of floating platforms and a darkened crystal arch.

Visual continuity: premium realistic fantasy game concept art, painterly realism with believable materials and construction, cinematic natural lighting, coherent perspective, controlled ether magic, readable silhouette at small mobile size, consistent scale and visual quality with the Emerald Cape reference. The scene must feel inhabited and physically plausible, never like a cartoon, anime, chibi, flat vector or plastic toy render.
No text, logo, watermark, emoji, cartoon, anime, chibi, exaggerated anatomy, plastic 3D, busy background or changed identity.
Output: opaque vertical 2:3 JPG, no text.
```

Критерии приёмки: вертикаль 2:3; мастер от 1365×2048; лицо, плечи и главный аксессуар не обрезаны; нет текста, логотипов, водяных знаков и интерфейса; реалистичный живописный концепт-арт без аниме, чиби и пластикового 3D; итоговый WebP высотой до 1536 px и весом до 400 КБ; на высоте около 200 px читаются лицо и силуэт. Для мелких слотов допускается квадратный кроп 320×320 из того же мастера.

Для каждого мастера соблюдать общие требования дорожной карты: отдельный объект на квадратном холсте 1:1, желательно 2048×2048; PNG с настоящим alpha-каналом; полный силуэт без обрезания; стиль реалистичного fantasy game concept art; отсутствие текста, персонажей и фона. После проверки подготовить WebP 1024×1024, quality 88. Все шесть пар созданы, внесены в паспорт и runtime-реестр; статус острова 12 — `ready`.

#### Восстановленный «Маяк последовательного света» — `island12-building6`

Файл мастера: `island12-sequential-light-beacon-restored-master.png`; asset key: `island12-sequential-light-beacon`.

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

#### Разрушенные версии зданий 1–6

Каждый промпт выполняется отдельно с восстановленным мастером соответствующего здания как reference. Название файла ниже — имя исходного PNG-мастера; итоговый WebP получает то же имя без `-master`, quality 88.

**1. Проводник рассвета** — `island12-building1`, asset key `island12-dawn-conduit`; мастер `island12-dawn-conduit-ruined-master.png`.

```text
Create one isolated RUINED-state version of the attached restored Dawn Conduit building for Ether Keepers, Island: Sequential Light Routes, building id: island12-building1. Use the restored master as a strict reference. Preserve its exact front three-quarter camera, slightly elevated 20-degree view, 50mm-equivalent perspective, scale, two tapered pylons, shallow crystalline arch silhouette, oval stepped base footprint and object placement. Materials: weathered ivory limestone, pale blue stone, brushed silver, frosted glass and cyan crystal. Show chipped pylon edges, hairline masonry cracks, a small missing section in the conductor arch, one darkened crystal inset and restrained moss in joints. The central route socket is inactive; no active cyan beam or restored glow. Keep damage readable but moderate; preserve the whole structure and recognizable outline. Premium realistic painterly fantasy game concept art, believable construction, cinematic soft dawn light from upper left, coherent shadows. True transparent background, isolated square 1:1 PNG master, preferably 2048×2048, entire building and base visible, no crop. No background, extra ground plane, people, text, logo, watermark or UI.
```

**2. Башня маршрутов** — `island12-building2`, asset key `island12-route-tower`; мастер `island12-route-tower-ruined-master.png`.

```text
Create one isolated RUINED-state version of the attached restored Route Tower building for Ether Keepers, Island: Sequential Light Routes, building id: island12-building2. Use the restored master as a strict reference. Preserve its exact front three-quarter camera, slightly elevated 20-degree view, 50mm-equivalent perspective, tall narrow scale, two asymmetric vertical fins, open central shaft, direction-ring position and round stepped base footprint. Materials: weathered ivory limestone, pale blue stone, brushed silver and small frosted-glass insets. Show chipped fin tips, one cracked support, a broken segment in the direction ring, several missing masonry blocks and restrained moss in joints. Keep the tower standing and its slender route-marker silhouette recognizable; all conductor slits are dark with no active cyan glow. Premium realistic painterly fantasy game concept art, believable construction, cinematic soft dawn light from upper left, coherent shadows. True transparent background, isolated square 1:1 PNG master, preferably 2048×2048, entire tower and base visible, no crop. No background, extra ground plane, people, text, logo, watermark or UI.
```

**3. Призма света** — `island12-building3`, asset key `island12-light-prism`; мастер `island12-light-prism-ruined-master.png`.

```text
Create one isolated RUINED-state version of the attached restored Prism of Light building for Ether Keepers, Island: Sequential Light Routes, building id: island12-building3. Use the restored master as a strict reference. Preserve its exact front three-quarter camera, slightly elevated 20-degree view, 50mm-equivalent perspective, single tall six-sided prism, three open stone-and-silver support ribs, round stepped dais, scale and silhouette. Materials: weathered ivory limestone, pale blue stone, brushed silver and clear cyan crystal. Show several believable fractures inside the prism, one small chipped corner, a cracked lower crystal mount and a few missing chips that remain attached; do not scatter shards. Add modest cracks and moss to the stone base. The prism is dark and unpowered, with only a faint ambient reflection, no active glow. Premium realistic painterly fantasy game concept art, believable construction, cinematic soft dawn light from upper left, coherent shadows. True transparent background, isolated square 1:1 PNG master, preferably 2048×2048, complete prism and base visible, no crop. No background, extra ground plane, people, text, logo, watermark or UI.
```

**4. Узел потоков** — `island12-building4`, asset key `island12-flow-knot`; мастер `island12-flow-knot-ruined-master.png`.

```text
Create one isolated RUINED-state version of the attached restored Flow Knot building for Ether Keepers, Island: Sequential Light Routes, building id: island12-building4. Use the restored master as a strict reference. Preserve its exact front three-quarter camera, slightly elevated 20-degree view, 50mm-equivalent perspective, low broad circular silhouette, four crossing curved route channels, central junction and round stepped plinth footprint. Materials: weathered ivory limestone, pale blue stone, brushed silver and small frosted-glass inlays. Show two channel sections cracked or partly missing, chipped stone along the crossing ribs, a damaged central junction and restrained moss in the cracks. Keep all four route arms and the low circular outline readable; the channel light is extinguished, with no active cyan glow. Premium realistic painterly fantasy game concept art, believable construction, cinematic soft dawn light from upper left, coherent shadows. True transparent background, isolated square 1:1 PNG master, preferably 2048×2048, complete building and base visible, no crop. No background, extra ground plane, people, text, logo, watermark or UI.
```

**5. Обсерватория пути** — `island12-building5`, asset key `island12-route-observatory`; мастер `island12-route-observatory-ruined-master.png`.

```text
Create one isolated RUINED-state version of the attached restored Route Observatory building for Ether Keepers, Island: Sequential Light Routes, building id: island12-building5. Use the restored master as a strict reference. Preserve its exact front three-quarter camera, slightly elevated 20-degree view, 50mm-equivalent perspective, wide circular open sky-well ring, three stout supports, side-mounted sighting instrument, scale and circular stepped base footprint. Materials: weathered ivory limestone, pale blue stone, brushed silver and aged brass. Show a small break in the outer ring, chipped support edges, one cracked lens and a bent but still attached sighting tube; retain the open center and unmistakable observatory silhouette. Add restrained moss in joints. All lenses are dark, with no active cyan glow. Premium realistic painterly fantasy game concept art, believable construction, cinematic soft dawn light from upper left, coherent shadows. True transparent background, isolated square 1:1 PNG master, preferably 2048×2048, complete structure and base visible, no crop. No background, extra ground plane, people, text, logo, watermark or UI.
```

**6. Маяк последовательного света** — `island12-building6`, asset key `island12-sequential-light-beacon`; мастер `island12-sequential-light-beacon-ruined-master.png`.

```text
Create one isolated RUINED-state version of the attached restored Sequential Light Beacon building for Ether Keepers, Island: Sequential Light Routes, building id: island12-building6. Use its restored master as a strict reference. Preserve its exact front three-quarter camera, slightly elevated 20-degree view, 50mm-equivalent perspective, central vertical prism, open three-rib frame, single horizontal orbit ring, broad six-sided stepped base, scale and silhouette. Materials: weathered ivory limestone, pale blue stone, brushed silver and clear cyan crystal. Show one chipped crystal tip with visible internal fractures, one cracked but still standing frame rib, a small gap in the orbit ring, chipped masonry and restrained moss. Keep the beacon upright and recognizable; the crystal and route ring are unpowered, with no active cyan glow. Premium realistic painterly fantasy game concept art, believable construction, cinematic soft dawn light from upper left, coherent shadows. True transparent background, isolated square 1:1 PNG master, preferably 2048×2048, complete beacon and base visible, no crop. No background, extra ground plane, people, text, logo, watermark or UI.
```

### Задание для внешнего сервиса генерации: здания островов 13–16

Если лимит встроенной генерации исчерпан, эту партию можно создать во внешнем сервисе, который умеет выдавать отдельные PNG/WebP-ассеты с альфа-каналом. Генерировать нужно четыре отдельных изображения, не контактный лист и не одну общую сцену. Все промпты ниже необходимо отправлять на английском языке.

**Общие параметры для каждого задания:**

- формат исходника: PNG с настоящей прозрачностью, без белого, чёрного или клетчатого фона;
- квадратный холст 1:1, желательно 2048×2048;
- один полностью видимый объект, без обрезания краёв;
- реалистичный cinematic fantasy game concept art, единое качество с островом 1;
- без текста, букв, логотипов, водяных знаков, персонажей и интерфейса;
- после получения сохранить с указанным именем, затем локально уменьшить до 1024×1024 и конвертировать в WebP с альфа-каналом, quality 88;
- не генерировать разрушенные варианты в этой партии: сначала подключаются восстановленные здания, разрушенные версии создаются отдельным этапом.

**Партия и соответствия в коде:**

| Файл | Остров и объект | `building.id` |
|---|---|---|
| `island13-air-spirit-nest-restored.png` | 13, Гнездо воздушных духов | `island13-building5` |
| `island14-crystal-bridge-restored.png` | 14, Кристальный мост | `island14-building5` |
| `island15-forge-cells-restored.png` | 15, Кузнечные клетки | `island15-building3` |
| `island16-falling-observatory-restored.png` | 16, Обсерватория падения | `island16-building4` |

**Промпт 13 — Nest of Air Spirits:**

```text
Create a single isolated restored fantasy building asset for a premium mobile puzzle game: the Nest of Air Spirits on a floating sky-meadow island. A realistic monumental woven nest sanctuary built from pale wood, living branches, feathers and flowing wind ribbons, perched on a small floating rock with a luminous blue-white ether crystal. Airy elegant silhouette, believable natural construction, front three-quarter view, complete building visible, cinematic realistic fantasy game concept art, no people, no text, no logo, no watermark, clean true transparent background, crisp edges.
```

**Промпт 14 — Crystal Bridge:**

```text
Create a single isolated restored fantasy building asset for a premium mobile puzzle game: the Crystal Bridge on a deep violet crystal-vein island. A realistic grand suspended bridge made of translucent amethyst and pale stone, with glowing crystal veins, elegant arches, small landing towers and believable structural engineering. Rich violet and cyan ether glow, front three-quarter view, complete structure visible, cinematic realistic fantasy game concept art, no people, no text, no logo, no watermark, clean true transparent background, crisp edges.
```

**Промпт 15 — Forge Cells:**

```text
Create a single isolated restored fantasy building asset for a premium mobile puzzle game: the Forge Cells on a red-gold celestial forge island. A realistic fortress-like blacksmith workshop with several connected forge chambers, heavy iron doors, glowing orange furnace windows, copper pipes and a tall chimney. Detailed stone and metal construction, strong readable silhouette, front three-quarter view, complete building visible, cinematic realistic fantasy game concept art, no people, no text, no logo, no watermark, clean true transparent background, crisp edges.
```

**Промпт 16 — Observatory of Falling Time:**

```text
Create a single isolated restored fantasy building asset for a premium mobile puzzle game: the Observatory of Falling Time on a blue-violet time island. A realistic tall observatory tower with a rotating celestial dome, suspended clockwork rings, a vertical hourglass core and silver-blue ether glow. Elegant stone and brass architecture, believable mechanisms, front three-quarter view, complete building visible, cinematic realistic fantasy game concept art, no people, no text, no logo, no watermark, clean true transparent background, crisp edges.
```

**Приёмка внешней партии:** файл считается готовым только если у него есть настоящий alpha-канал, объект не обрезан, здание узнаваемо на размере около 180–240 px, стиль не мультяшный, а итоговый WebP не превышает 650 КБ. После проверки добавить импорт и запись в `REAL_BUILDING_ASSETS`, затем выполнить typecheck, build, тесты и `git diff --check`.

## 8. Следующая контентная итерация: острова 23–25, уровни 1501–1800

### Сюжет и механики

Создать Сад Эфира как блок необязательных экспедиций. Игрок выращивает редкие семена, открывает карты и собирает временные маршруты. Пропуск дня не уменьшает прогресс и не закрывает сюжет.

### Обязательные работы

- три острова со своими садами и разными стадиями восстановления;
- 300 новых уровней с обучением механики экспедиций;
- три жителя и один хранитель природы;
- карты, семена и находки, которые не дублируются при повторном открытии;
- фон, портрет и шесть зданий для каждого острова до начала балансировки;
- сохранение состояния экспедиции и корректная миграция старого профиля.

### Приёмка

- уровни 1501–1800 проходят проверку схем и симуляцию минимум на 200 seed;
- экспедиции полностью проходимы без покупок;
- пропуск дня не сбрасывает прогресс;
- каждый остров имеет собственную сцену, босса и финальное восстановление;
- все ассеты доступны в мобильном размере и не создают неприемлемого роста стартового бандла.

## 9. Итерации 11–14 до уровня 3000

### Итерация 11: острова 26–28, уровни 1801–2100

Добавить связанные зеркальные слои поля. Переключение между слоями должно быть понятным, сохранять RNG и не сбрасывать цели. Каждый остров получает собственный тип отражения, жителя, хранителя и визуальный язык.

### Итерация 12: острова 29–31, уровни 2101–2400

Добавить безопасную смену направления падения и стабилизаторы. До подтверждения хода игрок видит траекторию. Анимация не должна приводить к двойной обработке хода при низкой частоте кадров.

### Итерация 13: острова 32–34, уровни 2401–2700

Ввести пять стихий постепенно. Для каждой комбинации нужен тренировочный уровень, визуальный предпросмотр и запись в Книге хранителя. Боссы получают читаемые многофазные арены и сохраняемое состояние только на разрешённых контрольных точках.

### Итерация 14: острова 35–37, уровни 2701–3000

Завершить историю происхождения Искры. Добавить финальные острова, финального босса, сцены жителей и хранителей, уровень 3000 с наградой и повторным прохождением. После финала остаются доступны карта, журнал, альбом, дуэли и обычные уровни.

## 10. Сквозные требования к качеству

### Сохранения

- `saveVersion` и `contentVersion` развиваются независимо;
- перед миграцией создаётся резервная копия;
- неизвестный будущий контент отображается как закрытый, а не ломает запуск;
- повторная выдача награды невозможна;
- текущий уровень, RNG, поле, цели и исследовательские состояния восстанавливаются после перезапуска.

### Производительность

- новые главы подключаются по требованию, если это уменьшает стартовый бандл;
- большие JPG проходят сжатие и имеют мобильный вариант;
- вертикальные фоны, панорамы, портреты и здания проверяются по отдельным мобильным бюджетам;
- оптимизированные WebP не заменяют исходные мастер-файлы во внешнем архиве;
- экран острова не пересоздаёт слушатели и анимации при повторном входе;
- проверяются iPhone SE и современные iPhone;
- поддерживается режим уменьшенного движения.

### Баланс

- каждый новый уровень проверяется минимум на 200 seed;
- отдельный прогон проверяет победу без бустеров;
- `minimumMoves` считается только по реально выигранным прохождениям; искусственные поправки вроде `moves − 7` запрещены;
- отчёт сохраняет число побед, медиану и минимум ходов, остаток ходов, seed и воспроизводимый повтор;
- запрещены мягкие блокировки и обязательные платные предметы;
- новые механики сначала обучаются, затем комбинируются;
- награды остаются заметными, но не ломают экономику накоплением за один день.

### Тесты перед каждым выпуском

```text
npm run typecheck
npm test -- --run
npm run build
git diff --check
```

Дополнительно проверяются чистый профиль, старый профиль, незавершённая партия, повторный вход на карту, VoiceOver-описания, экран наград, восстановление зданий и ручной smoke-тест на iPhone.

## 11. Порядок ближайших действий

1. ~~Сгенерировать восстановленный «Маяк последовательного света» и шесть разрушенных версий зданий острова 12.~~ Выполнено в 0.19.2: все шесть пар, маяк и портрет босса готовы.
2. ~~Сохранить PNG-мастера, проверить силуэт и подготовить WebP.~~ Выполнено: здания — 1024×1024, портрет — 1024×1536, аватары — 320×320.
3. ~~Внести пути в паспорт острова 12.~~ Выполнено: паспорт `ready`, выставлены `hasBoss`, `hasBossPortrait`, `hasAudio` и `readyForRelease`.
4. Завершить визуальный спринт острова 2: шесть пар зданий, затем перевести `island-2.json` в `ready`.
5. Передать внешнему сервису четыре оставшихся задания для восстановленных зданий островов 13–16 по промптам из раздела 7.
6. Подключать полный набор ассетов через единые реестры только после завершения пакета каждого острова.
7. Для оставшихся островов проверить пустые площадки фона и убедиться, что preview использует отдельные слои.
8. Создать наборы разрушенных и восстановленных зданий для островов 17–19.
9. Исправить отчёт сложности уровней на реальные успешные прохождения и добавить тест на `minimumMoves = null` без побед.
10. Добавить тест, который не позволяет острову без собственного визуального ассета попасть в статус готового.
11. Сжать фоны, портреты и здания, затем проверить размер production-сборки и загрузку по требованию.
12. После визуального спринта начать проектирование островов 23–25.
13. До каждого push выполнять полный набор проверок и публиковать изменения одним проверенным коммитом.
