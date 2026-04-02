# Artifact Hunt for Twitch Chat

`Artifact Hunt` is a Twitch chat mini-game inspired by fishing mechanics. Viewers type `!artifact` and pull tech-themed artifacts with different rarity levels: bugs, algorithms, and developer memes.

It now also includes a stream-ready ASCII/console-style web overlay for viewers.

The project already includes:

- a working game engine with cooldowns, rarity rolls, duplicate handling, score, fragments, and leaderboard
- JSON persistence without an external database
- a local simulator for balancing the game before connecting Twitch
- a Twitch transport based on EventSub WebSocket for reading chat and the Send Chat Message API for replying
- a web overlay with live feed, leaderboard, world stats, and rarity table
- architecture notes and a staged implementation roadmap

## Core loop

1. A viewer sends `!artifact`.
2. The engine rolls a rarity using weighted odds.
3. It picks an artifact from the corresponding pool.
4. A first-time find grants score.
5. A duplicate grants fragments and a smaller score gain.

This makes the game collectible, easy to understand in chat, and expandable into future systems like crafting, boss events, channel buffs, and seasonal resets.

## Commands

- `!artifact` - pull a new artifact
- `!artifact bag [user]` - show collection summary
- `!artifact top` - show the top 5 players
- `!artifact stats` - show global statistics
- `!artifact inspect <name>` - show info about one artifact
- `!artifact help` - show command help

## Quick start

### 1. Install dependencies

```bash
npm install
```

### 2. Run local simulator

```bash
npm run simulate
```

Run the overlay in a second terminal:

```bash
npm run overlay
```

Then open:

```text
http://localhost:3210/overlay
```

Examples:

```text
alice !artifact
bob !artifact
alice !artifact bag
!artifact top
```

### 3. Configure Twitch

Copy `.env.example` to `.env` and fill the variables:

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

Then start the bot:

```bash
npm run dev
```

## Twitch integration notes

The implementation is based on the current Twitch recommendation for chat bots:

- receive chat through EventSub WebSocket
- send responses through the Send Chat Message API

Official references:

- https://dev.twitch.tv/docs/chat/chatbot-guide/
- https://dev.twitch.tv/docs/chat/authenticating/
- https://dev.twitch.tv/docs/eventsub/websocket-reference/
- https://dev.twitch.tv/docs/irc/chat-commands

For this bot you should use a user access token that can read and write chat for the bot account. Depending on your auth flow, Twitch may also require bot-related scopes for some setups. The code validates the token on startup and then subscribes to `channel.chat.message`.

## Project structure

```text
src/
  artifacts/    Artifact catalog and rarity rules
  game/         Domain logic, RNG, persistence
  twitch/       Twitch API and EventSub transport
  config.ts     Environment loading
  index.ts      Twitch bot entry point
  local-sim.ts  Local simulator entry point
docs/
  architecture.md
  stages.md
test/
  engine.test.ts
```

## Current MVP status

Implemented now:

- artifact catalog with six rarity levels
- collection, duplicate, score, fragment, and leaderboard mechanics
- local JSON storage
- local simulator
- Twitch EventSub + chat reply adapter
- ASCII/terminal-style overlay for OBS or browser display
- tests for the main game flow

Planned next:

- crafting from fragments
- channel-wide events and jackpots
- moderator/admin commands
- anti-spam and observability improvements
- migrations from JSON storage to Redis/PostgreSQL if needed

## Verification

```bash
npm run check
```

## Documentation

- [Architecture](docs/architecture.md)
- [Stages](docs/stages.md)
- [Usage Guide](docs/guide.md)
