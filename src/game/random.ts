export interface RandomSource {
  next(): number;
}

export class DefaultRandomSource implements RandomSource {
  next(): number {
    return Math.random();
  }
}

export class SequenceRandomSource implements RandomSource {
  private index = 0;

  constructor(private readonly values: number[]) {}

  next(): number {
    const fallback = this.values[this.values.length - 1] ?? 0;
    const value = this.values[this.index] ?? fallback;
    this.index += 1;
    return value;
  }
}

export function pickOne<T>(items: readonly T[], random: RandomSource): T {
  if (items.length === 0) {
    throw new Error("Cannot pick an item from an empty collection.");
  }

  const index = Math.min(items.length - 1, Math.floor(random.next() * items.length));
  return items[index]!;
}

export function pickWeighted<T>(
  items: readonly T[],
  getWeight: (item: T) => number,
  random: RandomSource,
): T {
  if (items.length === 0) {
    throw new Error("Cannot pick a weighted item from an empty collection.");
  }

  const totalWeight = items.reduce((sum, item) => sum + getWeight(item), 0);
  let roll = random.next() * totalWeight;

  for (const item of items) {
    roll -= getWeight(item);
    if (roll < 0) {
      return item;
    }
  }

  return items[items.length - 1]!;
}

