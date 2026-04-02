import type { ArtifactDefinition, Category, Rarity } from "../types.js";

export interface RarityRule {
  weight: number;
  points: number;
  fragmentReward: number;
  label: string;
}

export const RARITY_RULES: Record<Rarity, RarityRule> = {
  common: { weight: 48, points: 35, fragmentReward: 4, label: "common" },
  uncommon: { weight: 26, points: 60, fragmentReward: 8, label: "uncommon" },
  rare: { weight: 14, points: 95, fragmentReward: 14, label: "rare" },
  epic: { weight: 8, points: 150, fragmentReward: 24, label: "epic" },
  legendary: { weight: 3, points: 240, fragmentReward: 40, label: "legendary" },
  mythic: { weight: 1, points: 400, fragmentReward: 70, label: "mythic" },
};

const defineArtifact = (
  id: string,
  name: string,
  category: Category,
  rarity: Rarity,
  description: string,
): ArtifactDefinition => ({
  id,
  name,
  category,
  rarity,
  description,
});

export const ARTIFACTS: ArtifactDefinition[] = [
  defineArtifact("off-by-one", "Off-by-One", "bug", "common", "A classic fencepost slip."),
  defineArtifact("null-pointer", "Null Pointer", "bug", "common", "Exists only when you demo."),
  defineArtifact("bubble-sort", "Bubble Sort", "algorithm", "common", "Educational, loud, and slow."),
  defineArtifact("linear-search", "Linear Search", "algorithm", "common", "Guaranteed to find it eventually."),
  defineArtifact("works-on-my-machine", "Works on My Machine", "meme", "common", "A deployment strategy for brave souls."),
  defineArtifact("todo-in-prod", "TODO in Prod", "meme", "common", "The backlog escaped containment."),
  defineArtifact("race-condition", "Race Condition", "bug", "uncommon", "Two threads enter, one bug leaves."),
  defineArtifact("heisenbug", "Heisenbug", "bug", "uncommon", "Disappears under observation."),
  defineArtifact("binary-search", "Binary Search", "algorithm", "uncommon", "Fast, unless the bounds are wrong."),
  defineArtifact("quicksort", "Quick Sort", "algorithm", "uncommon", "Usually elegant, occasionally cursed."),
  defineArtifact("rubber-duck", "Rubber Duck", "meme", "uncommon", "First-line support for senior engineers."),
  defineArtifact("stackoverflow-tab", "Stack Overflow Tab", "meme", "uncommon", "Three answers open, confidence restored."),
  defineArtifact("deadlock", "Deadlock", "bug", "rare", "Everything waits forever with purpose."),
  defineArtifact("memory-corruption", "Memory Corruption", "bug", "rare", "The bug that edits your autobiography."),
  defineArtifact("merge-sort", "Merge Sort", "algorithm", "rare", "Predictable, stable, and allocation-hungry."),
  defineArtifact("dijkstra", "Dijkstra", "algorithm", "rare", "Shortest path, longest whiteboard session."),
  defineArtifact("yak-shaving", "Yak Shaving", "meme", "rare", "You came for one fix and left with a migration."),
  defineArtifact("regex-summoner", "Regex Summoner", "meme", "rare", "Now you have two problems and a capture group."),
  defineArtifact("memory-leak", "Memory Leak", "bug", "epic", "RAM slowly turns into lore."),
  defineArtifact("distributed-monolith", "Distributed Monolith", "bug", "epic", "All the pain of both worlds."),
  defineArtifact("red-black-tree", "Red-Black Tree", "algorithm", "epic", "Balanced by ancient rites."),
  defineArtifact("consistent-hashing", "Consistent Hashing", "algorithm", "epic", "A ring to shard them all."),
  defineArtifact("left-pad-incident", "Left Pad Incident", "meme", "epic", "One package to break them all."),
  defineArtifact("git-revert-friday", "Git Revert Friday", "meme", "epic", "A ritual performed before sunset."),
  defineArtifact("kernel-panic", "Kernel Panic", "bug", "legendary", "The operating system has chosen violence."),
  defineArtifact("ghost-in-cache", "Ghost in Cache", "bug", "legendary", "Stale data with fresh confidence."),
  defineArtifact("traveling-salesperson", "Traveling Salesperson", "algorithm", "legendary", "Optimal routes, exponential despair."),
  defineArtifact("knuth-volume-zero", "Knuth Volume 0", "algorithm", "legendary", "Heavy enough to improve asymptotics."),
  defineArtifact("prod-db-shell", "Prod DB Shell", "meme", "legendary", "Power, guilt, and irreversible curiosity."),
  defineArtifact("cult-of-microservices", "Cult of Microservices", "meme", "legendary", "Every problem becomes service discovery."),
  defineArtifact("self-healing-bug", "Self-Healing Bug", "bug", "mythic", "Fixed itself right before the postmortem."),
  defineArtifact("time-travel-debugger", "Time Travel Debugger", "algorithm", "mythic", "The stack trace blinks first."),
  defineArtifact("merge-freeze-prophecy", "Merge Freeze Prophecy", "meme", "mythic", "Release notes written by fate itself."),
];

export const TOTAL_ARTIFACTS = ARTIFACTS.length;

export const ARTIFACTS_BY_RARITY: Record<Rarity, ArtifactDefinition[]> = {
  common: [],
  uncommon: [],
  rare: [],
  epic: [],
  legendary: [],
  mythic: [],
};

for (const artifact of ARTIFACTS) {
  ARTIFACTS_BY_RARITY[artifact.rarity].push(artifact);
}

export const ARTIFACTS_BY_ID = new Map(
  ARTIFACTS.map((artifact) => [artifact.id, artifact]),
);

function normalize(input: string): string {
  return input.toLowerCase().replace(/[^a-z0-9]+/g, "");
}

export function findArtifact(query: string): ArtifactDefinition | undefined {
  const normalizedQuery = normalize(query);
  if (!normalizedQuery) {
    return undefined;
  }

  return ARTIFACTS.find((artifact) => {
    return (
      normalize(artifact.id) === normalizedQuery ||
      normalize(artifact.name).includes(normalizedQuery)
    );
  });
}

