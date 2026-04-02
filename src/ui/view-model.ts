import { TOTAL_ARTIFACTS } from "../artifacts/catalog.js";
import { RARITIES } from "../types.js";
import type { GameState, RecentPull, UserState } from "../types.js";

export interface OverlaySnapshot {
  generatedAt: string;
  totalArtifacts: number;
  totalPlayers: number;
  totalPulls: number;
  foundArtifacts: number;
  topCollector: {
    username: string;
    uniqueCount: number;
    score: number;
  } | null;
  leaderboard: Array<{
    rank: number;
    username: string;
    score: number;
    pulls: number;
    uniqueCount: number;
    fragments: number;
  }>;
  rarityTable: Array<{
    rarity: string;
    count: number;
    percent: number;
    bar: string;
  }>;
  recentPulls: Array<{
    id: string;
    at: string;
    username: string;
    artifactName: string;
    rarity: string;
    category: string;
    deltaLabel: string;
    collectionLabel: string;
    duplicateLabel: string;
  }>;
}

export function buildOverlaySnapshot(state: GameState): OverlaySnapshot {
  const users = Object.values(state.users);
  const leaderboard = users
    .slice()
    .sort((left, right) => {
      if (right.score !== left.score) {
        return right.score - left.score;
      }

      return right.pulls - left.pulls;
    })
    .slice(0, 8)
    .map((user, index) => ({
      rank: index + 1,
      username: user.username,
      score: user.score,
      pulls: user.pulls,
      uniqueCount: countUniqueArtifacts(user),
      fragments: user.fragments,
    }));

  const foundArtifacts = new Set<string>();
  for (const user of users) {
    for (const artifactId of Object.keys(user.inventory)) {
      foundArtifacts.add(artifactId);
    }
  }

  const topCollectorUser = users
    .slice()
    .sort((left, right) => {
      const leftUnique = countUniqueArtifacts(left);
      const rightUnique = countUniqueArtifacts(right);

      if (rightUnique !== leftUnique) {
        return rightUnique - leftUnique;
      }

      return right.score - left.score;
    })[0];

  const totalPulls = state.stats.totalPulls;
  const rarityTable = RARITIES.map((rarity) => {
    const count = state.stats.rarityCounts[rarity];
    const percent = totalPulls === 0 ? 0 : (count / totalPulls) * 100;
    return {
      rarity,
      count,
      percent,
      bar: createAsciiBar(percent),
    };
  });

  return {
    generatedAt: new Date().toISOString(),
    totalArtifacts: TOTAL_ARTIFACTS,
    totalPlayers: users.length,
    totalPulls,
    foundArtifacts: foundArtifacts.size,
    topCollector: topCollectorUser
      ? {
          username: topCollectorUser.username,
          uniqueCount: countUniqueArtifacts(topCollectorUser),
          score: topCollectorUser.score,
        }
      : null,
    leaderboard,
    rarityTable,
    recentPulls: state.recentPulls.map(formatRecentPull),
  };
}

function formatRecentPull(entry: RecentPull) {
  return {
    id: entry.id,
    at: entry.timestamp,
    username: entry.username,
    artifactName: entry.artifactName,
    rarity: entry.rarity.toUpperCase(),
    category: entry.category.toUpperCase(),
    deltaLabel: entry.fragmentsDelta > 0 ? `+${entry.fragmentsDelta} FRAG` : `+${entry.scoreDelta} SCORE`,
    collectionLabel: `${entry.collectionUniqueCount}/${TOTAL_ARTIFACTS} UNIQUE`,
    duplicateLabel: entry.isDuplicate ? "DUPL" : "NEW ",
  };
}

function countUniqueArtifacts(user: UserState): number {
  return Object.values(user.inventory).filter((count) => count > 0).length;
}

function createAsciiBar(percent: number): string {
  const width = 20;
  const filled = Math.max(0, Math.min(width, Math.round((percent / 100) * width)));
  return `${"#".repeat(filled)}${".".repeat(width - filled)}`;
}

