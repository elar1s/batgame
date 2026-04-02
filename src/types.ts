export const RARITIES = [
  "common",
  "uncommon",
  "rare",
  "epic",
  "legendary",
  "mythic",
] as const;

export type Rarity = (typeof RARITIES)[number];

export const CATEGORIES = ["bug", "algorithm", "meme"] as const;

export type Category = (typeof CATEGORIES)[number];

export interface ArtifactDefinition {
  id: string;
  name: string;
  category: Category;
  rarity: Rarity;
  description: string;
}

export type InventoryMap = Record<string, number>;
export type RarityCounter = Record<Rarity, number>;

export interface UserState {
  userId: string;
  username: string;
  pulls: number;
  lastPullAt: number | null;
  score: number;
  fragments: number;
  inventory: InventoryMap;
  rarityCounts: RarityCounter;
}

export interface GameStats {
  totalPulls: number;
  rarityCounts: RarityCounter;
}

export interface RecentPull {
  id: string;
  timestamp: string;
  userId: string;
  username: string;
  artifactId: string;
  artifactName: string;
  rarity: Rarity;
  category: Category;
  isDuplicate: boolean;
  scoreDelta: number;
  fragmentsDelta: number;
  collectionUniqueCount: number;
  collectionTotalCount: number;
}

export interface GameState {
  version: number;
  startedAt: string;
  updatedAt: string;
  users: Record<string, UserState>;
  stats: GameStats;
  recentPulls: RecentPull[];
}

export function createEmptyRarityCounter(): RarityCounter {
  return {
    common: 0,
    uncommon: 0,
    rare: 0,
    epic: 0,
    legendary: 0,
    mythic: 0,
  };
}
