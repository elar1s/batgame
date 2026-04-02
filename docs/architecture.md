# Architecture

## Product goal

Build a Twitch chat game that feels like a fishing mini-game, but with an IT theme. A viewer uses `!artifact` and gets one collectible item from a weighted loot table:

- bugs
- algorithms
- developer memes

The system should stay easy to understand in chat, cheap to run, and simple to extend.

## Design principles

1. Keep game logic independent from Twitch transport.
2. Start with a single-process MVP and avoid infrastructure that is not yet needed.
3. Make balancing data-driven so artifact pools and rarity odds can change without touching transport code.
4. Prefer deterministic domain code that can be tested locally.

## Gameplay model

### Entities

- `ArtifactDefinition`: one collectible item in the catalog
- `UserState`: one viewer profile with score, fragments, pull counters, and inventory
- `GameState`: global state with all viewers and rarity statistics

### Economy

- First-time pull of an artifact grants the full rarity score.
- Duplicate pull grants fragments and a smaller score bump.
- Rarity controls three things at once:
  - drop chance
  - score value
  - duplicate reward

This keeps the system readable for viewers and straightforward to tune.

## Runtime architecture

### Layer 1: Domain

`src/game/engine.ts`

Responsibilities:

- parse `!artifact` commands
- enforce cooldowns
- roll rarity and select artifacts
- update inventory, score, fragments, and stats
- format chat-friendly responses

This layer knows nothing about Twitch WebSocket payloads or HTTP APIs.

### Layer 2: Persistence

`src/game/storage.ts`

Responsibilities:

- load state from JSON
- normalize state shape
- serialize writes through a simple async chain
- persist atomically using temp file + rename

Why JSON now:

- zero infra
- easy backup
- easy manual inspection while balancing the game
- enough for a single-channel MVP

When to replace it:

- multiple bot instances
- many channels
- heavy leaderboards or scheduled jobs
- need for transactional admin tools

At that point Redis or PostgreSQL becomes justified.

### Layer 3: Twitch transport

`src/twitch/api.ts`
`src/twitch/bot.ts`

Responsibilities:

- validate token
- connect to EventSub WebSocket
- subscribe to `channel.chat.message`
- transform Twitch events into `CommandContext`
- send chat replies through `POST /helix/chat/messages`

This matches Twitch's current guidance for chat bots: EventSub WebSocket for receiving events and Send Chat Message API for replies.

Official references:

- https://dev.twitch.tv/docs/chat/chatbot-guide/
- https://dev.twitch.tv/docs/chat/authenticating/
- https://dev.twitch.tv/docs/eventsub/websocket-reference/
- https://dev.twitch.tv/docs/irc/chat-commands

## Command surface

- `!artifact`
- `!artifact bag [user]`
- `!artifact top`
- `!artifact stats`
- `!artifact inspect <name>`
- `!artifact help`

This is intentionally small. The first release should optimize for viewers learning the loop in seconds.

## State model

Each user stores:

- `pulls`
- `lastPullAt`
- `score`
- `fragments`
- `inventory`
- `rarityCounts`

Global state stores:

- `totalPulls`
- total pulls per rarity
- all user profiles

## Balancing strategy

The current rarity table is:

- `common`: 48%
- `uncommon`: 26%
- `rare`: 14%
- `epic`: 8%
- `legendary`: 3%
- `mythic`: 1%

This gives:

- frequent chat activity
- visible excitement spikes
- room for future jackpots, pity mechanics, and event modifiers

## Risks and mitigations

### 1. Spam and cooldown abuse

Mitigation:

- per-user cooldown
- compact responses
- clear extension point for moderator overrides

### 2. State corruption

Mitigation:

- atomic writes
- state normalization on load
- isolated domain tests

### 3. Twitch auth complexity

Mitigation:

- token validation at startup
- transport isolated from game logic
- official EventSub/API flow rather than a legacy-only IRC design

### 4. Feature creep

Mitigation:

- MVP only covers pull, collection, stats, and leaderboard
- advanced systems are explicitly pushed into later stages

