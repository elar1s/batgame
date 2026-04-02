import {
  ARTIFACTS_BY_RARITY,
  RARITY_RULES,
  TOTAL_ARTIFACTS,
  findArtifact,
} from "../artifacts/catalog.js";
import { RARITIES } from "../types.js";
import type { ArtifactDefinition, GameState, UserState } from "../types.js";
import { DefaultRandomSource } from "./random.js";
import { pickOne, pickWeighted } from "./random.js";
import type { RandomSource } from "./random.js";
import { JsonGameRepository, ensureUser } from "./storage.js";

const COMMAND_PREFIX = "!artifact";

const CATEGORY_LABELS: Record<ArtifactDefinition["category"], string> = {
  bug: "bag",
  algorithm: "algo",
  meme: "meme",
};

type ParsedCommand =
  | { type: "pull" }
  | { type: "help" }
  | { type: "bag"; target: string | undefined }
  | { type: "top" }
  | { type: "stats" }
  | { type: "inspect"; query: string };

export interface CommandContext {
  userId: string;
  username: string;
  message: string;
  nowMs?: number;
}

export interface GameEngineOptions {
  cooldownSeconds: number;
  random?: RandomSource;
  now?: () => number;
}

export class ArtifactGameEngine {
  private readonly random: RandomSource;
  private readonly now: () => number;

  constructor(
    private readonly repository: JsonGameRepository,
    private readonly options: GameEngineOptions,
  ) {
    this.random = options.random ?? new DefaultRandomSource();
    this.now = options.now ?? (() => Date.now());
  }

  async handleMessage(context: CommandContext): Promise<string | null> {
    const parsed = parseCommand(context.message);
    if (!parsed) {
      return null;
    }

    switch (parsed.type) {
      case "pull":
        return this.repository.transact((state) => this.handlePull(state, context));
      case "help":
        return formatHelpMessage();
      case "bag":
        return this.repository.read((state) =>
          this.handleBag(state, parsed.target, context.username),
        );
      case "top":
        return this.repository.read((state) => this.handleTop(state));
      case "stats":
        return this.repository.read((state) => this.handleStats(state));
      case "inspect":
        return this.handleInspect(parsed.query);
    }
  }

  private handlePull(state: GameState, context: CommandContext): string {
    const nowMs = context.nowMs ?? this.now();
    const username = normalizeUsername(context.username);
    const user = ensureUser(state, context.userId, username);
    const cooldownMs = this.options.cooldownSeconds * 1000;

    if (user.lastPullAt !== null && nowMs - user.lastPullAt < cooldownMs) {
      const remainingMs = cooldownMs - (nowMs - user.lastPullAt);
      return `@${username} кулдаун ${formatDuration(remainingMs)}. Используй ${COMMAND_PREFIX} позже.`;
    }

    const rarity = pickWeighted(RARITIES, (value) => RARITY_RULES[value].weight, this.random);
    const artifact = pickOne(ARTIFACTS_BY_RARITY[rarity], this.random);
    const rarityRule = RARITY_RULES[artifact.rarity];

    user.lastPullAt = nowMs;
    user.pulls += 1;
    user.rarityCounts[artifact.rarity] += 1;
    state.stats.totalPulls += 1;
    state.stats.rarityCounts[artifact.rarity] += 1;

    const previousCount = user.inventory[artifact.id] ?? 0;
    user.inventory[artifact.id] = previousCount + 1;

    if (previousCount === 0) {
      user.score += rarityRule.points;
      const uniqueCount = countUniqueArtifacts(user);
      state.recentPulls.unshift({
        id: crypto.randomUUID(),
        timestamp: new Date(nowMs).toISOString(),
        userId: user.userId,
        username: user.username,
        artifactId: artifact.id,
        artifactName: artifact.name,
        rarity: artifact.rarity,
        category: artifact.category,
        isDuplicate: false,
        scoreDelta: rarityRule.points,
        fragmentsDelta: 0,
        collectionUniqueCount: uniqueCount,
        collectionTotalCount: countTotalArtifacts(user),
      });
      trimRecentPulls(state);
      return `@${username} вытащил [${rarityRule.label}][${CATEGORY_LABELS[artifact.category]}] ${artifact.name}. +${rarityRule.points} очков. Коллекция ${uniqueCount}/${TOTAL_ARTIFACTS}.`;
    }

    user.fragments += rarityRule.fragmentReward;
    user.score += rarityRule.fragmentReward;
    state.recentPulls.unshift({
      id: crypto.randomUUID(),
      timestamp: new Date(nowMs).toISOString(),
      userId: user.userId,
      username: user.username,
      artifactId: artifact.id,
      artifactName: artifact.name,
      rarity: artifact.rarity,
      category: artifact.category,
      isDuplicate: true,
      scoreDelta: rarityRule.fragmentReward,
      fragmentsDelta: rarityRule.fragmentReward,
      collectionUniqueCount: countUniqueArtifacts(user),
      collectionTotalCount: countTotalArtifacts(user),
    });
    trimRecentPulls(state);
    return `@${username} снова вытащил [${rarityRule.label}][${CATEGORY_LABELS[artifact.category]}] ${artifact.name}. Дубликат, +${rarityRule.fragmentReward} фрагм. Счет ${user.score}.`;
  }

  private handleBag(state: GameState, target: string | undefined, requester: string): string {
    const username = target ? normalizeUsername(target) : normalizeUsername(requester);
    const user = findUserByUsername(state, username);

    if (!user) {
      return `Коллекция @${username} пока пуста.`;
    }

    const raritySummary = RARITIES.filter((rarity) => user.rarityCounts[rarity] > 0)
      .map((rarity) => `${rarity}:${user.rarityCounts[rarity]}`)
      .join(", ");

    return `@${user.username}: ${countUniqueArtifacts(user)}/${TOTAL_ARTIFACTS} уникальных, ${countTotalArtifacts(user)} находок, ${user.score} очков, ${user.fragments} фрагм. ${raritySummary || "Еще ничего не найдено."}`;
  }

  private handleTop(state: GameState): string {
    const leaderboard = Object.values(state.users)
      .sort((left, right) => {
        if (right.score !== left.score) {
          return right.score - left.score;
        }

        return right.pulls - left.pulls;
      })
      .slice(0, 5);

    if (leaderboard.length === 0) {
      return "Лидерборд пуст. Первый вызов: !artifact";
    }

    const summary = leaderboard
      .map((user, index) => `${index + 1}) ${user.username} ${user.score}`)
      .join(" | ");

    return `Топ артефакторов: ${summary}`;
  }

  private handleStats(state: GameState): string {
    const foundArtifactIds = new Set<string>();
    for (const user of Object.values(state.users)) {
      for (const artifactId of Object.keys(user.inventory)) {
        foundArtifactIds.add(artifactId);
      }
    }

    const raritySummary = RARITIES.map(
      (rarity) => `${rarity}:${state.stats.rarityCounts[rarity]}`,
    ).join(", ");

    return `Статистика: ${state.stats.totalPulls} пуллов, ${foundArtifactIds.size}/${TOTAL_ARTIFACTS} уникальных в мире. ${raritySummary}.`;
  }

  private handleInspect(query: string): string {
    const artifact = findArtifact(query);
    if (!artifact) {
      return `Артефакт "${query}" не найден. Используй ${COMMAND_PREFIX} help.`;
    }

    const rarityRule = RARITY_RULES[artifact.rarity];
    return `${artifact.name} [${rarityRule.label}][${CATEGORY_LABELS[artifact.category]}]: ${artifact.description} Цена ${rarityRule.points}, дубликат ${rarityRule.fragmentReward} фрагм.`;
  }
}

function parseCommand(input: string): ParsedCommand | null {
  const trimmed = input.trim();
  if (!trimmed.toLowerCase().startsWith(COMMAND_PREFIX)) {
    return null;
  }

  const parts = trimmed.split(/\s+/);
  if (parts.length === 1) {
    return { type: "pull" };
  }

  const subcommand = parts[1]?.toLowerCase();
  switch (subcommand) {
    case "help":
      return { type: "help" };
    case "bag":
      return { type: "bag", target: parts[2]?.replace(/^@/, "") };
    case "top":
      return { type: "top" };
    case "stats":
      return { type: "stats" };
    case "inspect": {
      const query = parts.slice(2).join(" ").trim();
      return query ? { type: "inspect", query } : { type: "help" };
    }
    default:
      return { type: "help" };
  }
}

function findUserByUsername(state: GameState, username: string): UserState | undefined {
  return Object.values(state.users).find(
    (user) => normalizeUsername(user.username) === normalizeUsername(username),
  );
}

function countUniqueArtifacts(user: UserState): number {
  return Object.values(user.inventory).filter((count) => count > 0).length;
}

function countTotalArtifacts(user: UserState): number {
  return Object.values(user.inventory).reduce((sum, count) => sum + count, 0);
}

function normalizeUsername(username: string): string {
  return username.toLowerCase().replace(/^@/, "");
}

function formatDuration(milliseconds: number): string {
  const totalSeconds = Math.max(1, Math.ceil(milliseconds / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  if (minutes === 0) {
    return `${seconds}с`;
  }

  if (seconds === 0) {
    return `${minutes}м`;
  }

  return `${minutes}м ${seconds}с`;
}

function formatHelpMessage(): string {
  return "Команды: !artifact, !artifact bag [user], !artifact top, !artifact stats, !artifact inspect <name>.";
}

function trimRecentPulls(state: GameState): void {
  if (state.recentPulls.length > 16) {
    state.recentPulls.length = 16;
  }
}
