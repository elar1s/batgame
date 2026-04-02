import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname } from "node:path";

import { createEmptyRarityCounter } from "../types.js";
import type { GameState, UserState } from "../types.js";

function createEmptyUser(userId: string, username: string): UserState {
  return {
    userId,
    username,
    pulls: 0,
    lastPullAt: null,
    score: 0,
    fragments: 0,
    inventory: {},
    rarityCounts: createEmptyRarityCounter(),
  };
}

export function createEmptyState(): GameState {
  const now = new Date().toISOString();

  return {
    version: 2,
    startedAt: now,
    updatedAt: now,
    users: {},
    stats: {
      totalPulls: 0,
      rarityCounts: createEmptyRarityCounter(),
    },
    recentPulls: [],
  };
}

function normalizeUser(input: Partial<UserState>, userId: string): UserState {
  return {
    userId,
    username: input.username ?? userId,
    pulls: input.pulls ?? 0,
    lastPullAt: input.lastPullAt ?? null,
    score: input.score ?? 0,
    fragments: input.fragments ?? 0,
    inventory: input.inventory ?? {},
    rarityCounts: {
      ...createEmptyRarityCounter(),
      ...input.rarityCounts,
    },
  };
}

export function normalizeState(
  input: Partial<Omit<GameState, "version">> & { version?: number },
): GameState {
  const normalized = createEmptyState();
  const users = Object.entries(input.users ?? {}).reduce<Record<string, UserState>>(
    (accumulator, [userId, userState]) => {
      accumulator[userId] = normalizeUser(userState, userId);
      return accumulator;
    },
    {},
  );

  return {
    version: 2,
    startedAt: input.startedAt ?? normalized.startedAt,
    updatedAt: input.updatedAt ?? normalized.updatedAt,
    users,
    stats: {
      totalPulls: input.stats?.totalPulls ?? 0,
      rarityCounts: {
        ...createEmptyRarityCounter(),
        ...input.stats?.rarityCounts,
      },
    },
    recentPulls: (input.recentPulls ?? []).map((entry) => ({
      id: entry.id ?? crypto.randomUUID(),
      timestamp: entry.timestamp ?? normalized.updatedAt,
      userId: entry.userId ?? "unknown-user",
      username: entry.username ?? "unknown",
      artifactId: entry.artifactId ?? "unknown-artifact",
      artifactName: entry.artifactName ?? "Unknown Artifact",
      rarity: entry.rarity ?? "common",
      category: entry.category ?? "meme",
      isDuplicate: entry.isDuplicate ?? false,
      scoreDelta: entry.scoreDelta ?? 0,
      fragmentsDelta: entry.fragmentsDelta ?? 0,
      collectionUniqueCount: entry.collectionUniqueCount ?? 0,
      collectionTotalCount: entry.collectionTotalCount ?? 0,
    })),
  };
}

export async function loadStateSnapshot(filePath: string): Promise<GameState> {
  try {
    const raw = await readFile(filePath, "utf8");
    return normalizeState(
      JSON.parse(raw) as Partial<Omit<GameState, "version">> & { version?: number },
    );
  } catch (error) {
    const nodeError = error as NodeJS.ErrnoException;
    if (nodeError.code === "ENOENT") {
      return createEmptyState();
    }

    throw error;
  }
}

export class JsonGameRepository {
  private state: GameState = createEmptyState();
  private readonly readyPromise: Promise<void>;
  private writeChain: Promise<void> = Promise.resolve();

  constructor(private readonly filePath: string) {
    this.readyPromise = this.load();
  }

  async ready(): Promise<void> {
    await this.readyPromise;
  }

  async read<T>(reader: (state: GameState) => T): Promise<T> {
    await this.ready();
    return reader(structuredClone(this.state));
  }

  async transact<T>(mutator: (state: GameState) => T | Promise<T>): Promise<T> {
    await this.ready();

    let result!: T;
    const operation = this.writeChain.then(async () => {
      result = await mutator(this.state);
      this.state.updatedAt = new Date().toISOString();
      await this.persist();
    });

    this.writeChain = operation.then(
      () => undefined,
      () => undefined,
    );

    await operation;
    return result;
  }

  private async load(): Promise<void> {
    this.state = await loadStateSnapshot(this.filePath);
    try {
      await readFile(this.filePath, "utf8");
    } catch (error) {
      const nodeError = error as NodeJS.ErrnoException;
      if (nodeError.code !== "ENOENT") {
        throw error;
      }

      await this.persist();
    }
  }

  private async persist(): Promise<void> {
    await mkdir(dirname(this.filePath), { recursive: true });
    const tempFilePath = `${this.filePath}.tmp`;
    await writeFile(tempFilePath, `${JSON.stringify(this.state, null, 2)}\n`, "utf8");
    await rename(tempFilePath, this.filePath);
  }
}

export function ensureUser(state: GameState, userId: string, username: string): UserState {
  const existing = state.users[userId];
  if (existing) {
    existing.username = username;
    return existing;
  }

  const created = createEmptyUser(userId, username);
  state.users[userId] = created;
  return created;
}
