# Artifact Hunt для Twitch-чата

`Artifact Hunt` это чат-игра для Twitch в духе "рыбалки", но с айтишной тематикой. Зрители пишут `!artifact` и вытягивают артефакты разной редкости: баги, алгоритмы и мемы для разработчиков.

В проекте уже есть ASCII/console-style overlay для показа зрителям в браузере или через OBS.

## Что уже реализовано

- игровое ядро с кулдауном, весами редкости, очками, дубликатами и фрагментами
- JSON-хранилище без отдельной базы данных
- локальный симулятор для балансировки без Twitch
- Twitch-транспорт на EventSub WebSocket и Send Chat Message API
- web overlay в терминальном ASCII-стиле
- архитектурная документация и roadmap по этапам

## Игровой цикл

1. Зритель пишет `!artifact`.
2. Движок роллит редкость по весам.
3. Из нужного пула выбирается артефакт.
4. Если артефакт выпал впервые, игрок получает полную награду в очках.
5. Если это дубликат, игрок получает фрагменты и меньшую награду.

Эта схема простая для чата, хорошо читается на стриме и легко расширяется в сторону крафта, событий, сетов и сезонной прогрессии.

## Команды

- `!artifact` - сделать пулл артефакта
- `!artifact bag [user]` - показать сводку по коллекции игрока
- `!artifact top` - показать топ-5 игроков
- `!artifact stats` - показать мировую статистику
- `!artifact inspect <name>` - показать описание артефакта
- `!artifact help` - показать список команд

## Быстрый старт

### 1. Установка зависимостей

```bash
npm install
```

### 2. Локальный запуск

В одном терминале запусти overlay:

```bash
npm run overlay
```

Во втором терминале запусти симулятор:

```bash
npm run simulate
```

Потом открой в браузере:

```text
http://localhost:3210/overlay
```

Примеры команд в симуляторе:

```text
alice !artifact
bob !artifact
alice !artifact bag
!artifact top
```

### 3. Подключение к Twitch

Создай `.env` на основе `.env.example` и заполни переменные:

```bash
TWITCH_CLIENT_ID=...
TWITCH_OAUTH_TOKEN=...
TWITCH_BROADCASTER_USER_ID=...
TWITCH_BOT_USER_ID=...
GAME_STATE_PATH=data/game-state.json
ARTIFACT_COOLDOWN_SECONDS=120
OVERLAY_HOST=0.0.0.0
OVERLAY_PORT=3210
```

После этого запусти бота:

```bash
npm run dev
```

## Overlay для зрителей

Overlay показывает:

- последние дропы
- лидерборд
- мировую статистику
- распределение дропов по редкости
- топ-коллекционера

Для OBS используй `Browser Source` и URL:

```text
http://localhost:3210/overlay
```

Рекомендуемый размер источника:

```text
1920x1080
```

## Интеграция с Twitch

Реализация опирается на актуальный рекомендованный Twitch-подход:

- получение сообщений чата через EventSub WebSocket
- отправка ответов через Send Chat Message API

Официальные источники:

- https://dev.twitch.tv/docs/chat/chatbot-guide/
- https://dev.twitch.tv/docs/chat/authenticating/
- https://dev.twitch.tv/docs/eventsub/websocket-reference/
- https://dev.twitch.tv/docs/irc/chat-commands

На старте код валидирует токен и затем подписывается на событие `channel.chat.message`.

## Структура проекта

```text
src/
  artifacts/    Каталог артефактов и правила редкости
  game/         Доменная логика, RNG, персист
  twitch/       Twitch API и EventSub transport
  ui/           Подготовка данных и HTTP overlay server
  config.ts     Загрузка конфигурации
  index.ts      Основной entry point бота
  overlay.ts    Отдельный запуск overlay
  local-sim.ts  Локальный симулятор
public/
  overlay.*     UI для зрителей
docs/
  architecture.md
  stages.md
  guide.md
test/
  engine.test.ts
```

## Текущее состояние MVP

Реализовано сейчас:

- каталог артефактов с шестью уровнями редкости
- инвентарь, очки, фрагменты, дубликаты и лидерборд
- локальное JSON-хранилище
- Twitch-адаптер
- ASCII overlay для браузера и OBS
- тесты на основной игровой цикл

Следующие логичные шаги:

- крафт из фрагментов
- world events и джекпоты
- модераторские команды
- антиспам и наблюдаемость
- перенос состояния в Redis/PostgreSQL при росте нагрузки

## Проверка

```bash
npm run check
```

## Документация

- [Архитектура](docs/architecture.md)
- [Этапы реализации](docs/stages.md)
- [Гайд по использованию](docs/guide.md)

## Лицензия

Проект распространяется по лицензии `GNU AGPL-3.0-or-later`.

Это более жесткая copyleft-лицензия, чем MIT:

- при распространении модификаций нужно сохранять лицензию и уведомления об авторстве
- при запуске модифицированной сетевой версии требуется предоставлять исходный код пользователям этого сервиса
- производные версии должны распространяться на тех же условиях

См. файлы:

- [LICENSE](LICENSE)
- [NOTICE](NOTICE)
- [AUTHORS.md](AUTHORS.md)

Оригинальный автор проекта: `elar1s`.
