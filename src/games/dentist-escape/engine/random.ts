/** Gerador determinístico (mulberry32): a mesma semente sempre produz a mesma corrida. */
export type Random = { state: number };

export function createRandom(seed: number): Random {
  return { state: seed >>> 0 };
}

export function next(random: Random): number {
  random.state = (random.state + 0x6d2b79f5) >>> 0;
  let t = random.state;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function integer(random: Random, min: number, max: number): number {
  return min + Math.floor(next(random) * (max - min + 1));
}

export function pick<T>(random: Random, items: readonly T[]): T {
  return items[Math.floor(next(random) * items.length)];
}

export function chance(random: Random, probability: number): boolean {
  return next(random) < probability;
}

export function weighted<T>(random: Random, options: readonly (readonly [T, number])[]): T {
  let roll = next(random) * options.reduce((sum, [, weight]) => sum + weight, 0);
  for (const [value, weight] of options) {
    roll -= weight;
    if (roll < 0) return value;
  }
  return options[options.length - 1][0];
}
