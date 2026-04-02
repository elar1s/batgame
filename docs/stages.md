# Implementation Stages

## Stage 0. Discovery and rules

Goal:

- define the fantasy and command surface
- choose the transport approach for Twitch
- define rarity table and first artifact catalog

Done in this repository:

- command prefix fixed as `!artifact`
- artifact families fixed as bugs, algorithms, memes
- transport chosen as EventSub WebSocket + Send Chat Message API

Exit criteria:

- core gameplay loop is clear in one sentence
- the first 20-30 artifacts are specified
- cooldown and rarity odds are agreed

## Stage 1. MVP game core

Goal:

- create a fully local, testable game loop

Scope:

- command parsing
- weighted drop logic
- user collection and score
- duplicate rewards
- leaderboard and global stats
- local persistence

Done in this repository:

- implemented

Exit criteria:

- local simulator can reproduce the full loop
- state survives restart
- tests cover unique drop, duplicate flow, and leaderboard

## Stage 2. Twitch bot integration

Goal:

- connect the engine to a real Twitch channel

Scope:

- environment config
- token validation
- EventSub WebSocket session management
- chat message subscription
- reply sending through Helix chat API

Done in this repository:

- implemented as the first production-ready adapter

Exit criteria:

- bot responds in channel to `!artifact`
- reconnect path is stable enough for one-channel use
- startup errors are explicit

## Stage 3. Live balancing and moderation

Goal:

- make the game safe and fun in a real stream

Recommended additions:

- moderator/admin commands for granting or removing artifacts
- configurable cooldown by role
- response rate limiting
- blacklisted commands or maintenance mode
- analytics counters and logs

Exit criteria:

- streamer can tune balance without code changes
- moderation can stop abuse quickly
- logs are enough to debug bad sessions

## Stage 4. Retention systems

Goal:

- increase long-term engagement

Recommended additions:

- crafting from fragments
- sets and collections
- daily streaks
- channel events
- seasonal resets with hall of fame snapshots
- bosses, jackpots, and world modifiers

Exit criteria:

- returning players have progression beyond raw score
- chat gets periodic collective objectives

## Stage 5. Infrastructure scaling

Goal:

- support more load, more channels, or more automation

Recommended additions:

- replace JSON with Redis/PostgreSQL
- add scheduled jobs
- add an admin dashboard
- split bot worker from API/admin worker

Exit criteria:

- no single local JSON file is a bottleneck
- operations can be done without editing state by hand

## Recommended delivery order

1. Launch the current MVP locally.
2. Connect one real Twitch channel.
3. Watch one or two live sessions and adjust rarity/cooldown.
4. Add moderator controls and anti-spam.
5. Only then add retention systems like crafting or events.

