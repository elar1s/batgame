# Гайд по применению

## Что ты получил

В проекте теперь есть не только чат-игра, но и зрительский UI-оверлей в ASCII/console-стиле.

Он показывает:

- последние дропы
- лидерборд
- мировую статистику
- текущий прогресс по редкостям
- топ-коллекционера

## Как использовать локально

Открой 2 терминала.

В первом:

```bash
npm run overlay
```

Во втором:

```bash
npm run simulate
```

Потом открой в браузере:

```text
http://localhost:3210/overlay
```

В симуляторе пиши, например:

```text
alice !artifact
bob !artifact
alice !artifact top
alice !artifact bag
```

UI начнет обновляться автоматически.

## Как использовать на реальном Twitch-канале

### 1. Подготовь `.env`

Создай `.env` на основе `.env.example` и заполни:

- `TWITCH_CLIENT_ID`
- `TWITCH_OAUTH_TOKEN`
- `TWITCH_BROADCASTER_USER_ID`
- `TWITCH_BOT_USER_ID`
- `GAME_STATE_PATH`
- `ARTIFACT_COOLDOWN_SECONDS`
- `OVERLAY_HOST`
- `OVERLAY_PORT`

Минимальный пример:

```env
TWITCH_CLIENT_ID=xxx
TWITCH_OAUTH_TOKEN=xxx
TWITCH_BROADCASTER_USER_ID=123456
TWITCH_BOT_USER_ID=654321
GAME_STATE_PATH=data/game-state.json
ARTIFACT_COOLDOWN_SECONDS=120
OVERLAY_HOST=0.0.0.0
OVERLAY_PORT=3210
```

### 2. Запусти игру

```bash
npm run dev
```

Этот режим:

- запускает Twitch-бота
- поднимает web overlay
- сохраняет состояние игры в JSON

### 3. Открой overlay

На той же машине:

```text
http://localhost:3210/overlay
```

Если OBS на другом устройстве или ты хочешь открыть overlay по сети, используй IP машины:

```text
http://YOUR_LOCAL_IP:3210/overlay
```

## Как добавить overlay в OBS

1. Открой OBS.
2. Добавь новый `Browser Source`.
3. Вставь URL:

```text
http://localhost:3210/overlay
```

4. Поставь размеры, например:

```text
1920x1080
```

5. Если хочешь полноэкранную сцену, растяни источник на весь canvas.

## Рекомендуемый сценарий на стриме

1. Выводишь overlay отдельной сценой или как слой поверх игры.
2. Даешь зрителям команду `!artifact`.
3. На экране сразу видны:
   - кто вытащил артефакт
   - какой редкости он был
   - кто лидирует
   - как движется общая коллекция

## Что лучше сделать перед первым стримом

- уменьшить или увеличить `ARTIFACT_COOLDOWN_SECONDS`
- подправить каталог артефактов под свой стиль и мемы
- протестировать 10-20 локальных дропов через `npm run simulate`
- проверить, что OBS видит `http://localhost:3210/overlay`

## Где что настраивать

- каталог артефактов: `src/artifacts/catalog.ts`
- игровая логика: `src/game/engine.ts`
- UI overlay: `public/overlay.html`, `public/overlay.css`, `public/overlay.js`
- запуск overlay сервера: `src/ui/server.ts`

## Что можно сделать следующим шагом

- отдельный экран инвентаря игрока
- анимированный popup последнего дропа
- редкие world events
- крафт из фрагментов
- админ-команды для модераторов

