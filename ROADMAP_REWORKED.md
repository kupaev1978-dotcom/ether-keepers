# Ether Keepers — переработанная дорожная карта до 3000 уровней

**Версия:** 3.0  
**Дата:** 31 декабря 2026 года  
**Текущая версия приложения:** 0.19.1  
**Главная цель:** довести кампанию до 3000 уровней, сохранив качество острова 1 как визуальный стандарт для всех последующих локаций.

## 1. Зафиксированный стандарт игры

Каждый остров должен восприниматься как отдельное место, а не как смена цвета фона. Для каждого острова обязательны:

- уникальный широкий фон с собственной природой, архитектурой, материалами и освещением;
- шесть отличающихся восстанавливаемых объектов в разрушенном и восстановленном состояниях;
- один житель с реалистичным портретом, ролью, характером и сюжетной функцией;
- собственная игровая механика, обучающая серия и визуальные эффекты;
- босс с отдельным дизайном, ареной и фазами;
- индивидуальные звуковые мотивы и цветовая палитра;
- мобильная версия изображения без мелких деталей, которые теряются на экране iPhone.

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
- симуляция уровней 1201–1500: 300 уровней, по 200 прогонов, воспроизводимая победа;
- крупные ежедневные награды, увеличенные награды за миссии и новое колесо удачи на 10 секторов;
- реалистичные ассеты островов 20–22 и портреты Илары, Таро и Севры;
- typecheck, полный набор из 299 тестов, production build и проверка `git diff --check`.

Текущая задача визуального блока — заменить оставшиеся градиентные или условные представления островов 2–19 на полноценные сцены и портреты.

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
5. Подключение ассетов через единую таблицу `ISLAND_BACKGROUND_ASSETS` и `RESIDENT_PORTRAIT_ASSETS`.
6. Сжатие изображений для мобильного запуска и проверка размера production-бандла.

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
Output: opaque 16:9 JPG, no text.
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

### Задание для внешнего сервиса генерации: третья партия зданий 12–16

Если лимит встроенной генерации исчерпан, третью партию можно создать во внешнем сервисе, который умеет выдавать отдельные PNG/WebP-ассеты с альфа-каналом. Генерировать нужно пять отдельных изображений, не контактный лист и не одну общую сцену. Все промпты ниже необходимо отправлять на английском языке.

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
| `island12-light-prism-restored.png` | 12, Призма света | `island12-building3` |
| `island13-air-spirit-nest-restored.png` | 13, Гнездо воздушных духов | `island13-building5` |
| `island14-crystal-bridge-restored.png` | 14, Кристальный мост | `island14-building5` |
| `island15-forge-cells-restored.png` | 15, Кузнечные клетки | `island15-building3` |
| `island16-falling-observatory-restored.png` | 16, Обсерватория падения | `island16-building4` |

**Промпт 12 — Prism of Light:**

```text
Create a single isolated restored fantasy building asset for a premium mobile puzzle game: the Prism of Light on an island of sequential dawn routes. A realistic elegant crystal prism sanctuary with a tall faceted rainbow prism suspended in a white stone and gold frame, radial light bridges, subtle sunrise colors, believable architectural supports and a clear readable silhouette. Front three-quarter view, complete building visible, cinematic realistic fantasy game concept art, detailed natural stone and crystal materials, no people, no text, no logo, no watermark, clean true transparent background, crisp edges.
```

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
- экран острова не пересоздаёт слушатели и анимации при повторном входе;
- проверяются iPhone SE и современные iPhone;
- поддерживается режим уменьшенного движения.

### Баланс

- каждый новый уровень проверяется минимум на 200 seed;
- отдельный прогон проверяет победу без бустеров;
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

1. Передать внешнему сервису задания третьей партии зданий островов 12–16 по промптам из раздела 7.
2. Получить PNG с альфа-каналом, проверить пять изображений и локально конвертировать их в WebP 1024×1024.
3. Подключить ассеты через единый реестр вместо условных градиентов.
4. Создать уникальные наборы разрушенных и восстановленных зданий для оставшихся островов 17–19.
5. Добавить тест, который не позволяет острову без собственного визуального ассета попасть в статус готового.
6. Сжать фоны, портреты и здания, затем проверить размер production-сборки.
7. После визуального спринта начать проектирование островов 23–25.
8. До каждого push выполнять полный набор проверок и публиковать изменения одним проверенным коммитом.
