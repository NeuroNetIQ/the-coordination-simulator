export type SeedInput = string | number;

/**
 * Deterministic 32-bit string hash. Used to convert human-readable seeds into
 * repeatable PRNG state without relying on Math.random().
 */
export function hashSeed(seed: SeedInput): number {
  const text = String(seed ?? "coordination").trim() || "coordination";
  let hash = 2166136261;

  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }

  return hash >>> 0;
}

export interface SeededRandom {
  readonly initialSeed: number;
  next(): number;
  nextInt(minInclusive: number, maxInclusive: number): number;
  nextRange(minInclusive: number, maxExclusive: number): number;
  chance(probability: number): boolean;
  pick<T>(items: readonly T[]): T;
  fork(label: string): SeededRandom;
}

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

/**
 * Mulberry32 PRNG. Small, deterministic, fast, and good enough for visual
 * simulation setup. It is intentionally not cryptographic.
 */
export function createSeededRandom(seed: SeedInput): SeededRandom {
  let state = hashSeed(seed);
  const initialSeed = state >>> 0;

  const api: SeededRandom = {
    initialSeed,
    next() {
      state = (state + 0x6d2b79f5) >>> 0;
      let t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    nextInt(minInclusive: number, maxInclusive: number) {
      const min = Math.ceil(Math.min(minInclusive, maxInclusive));
      const max = Math.floor(Math.max(minInclusive, maxInclusive));
      return Math.floor(api.next() * (max - min + 1)) + min;
    },
    nextRange(minInclusive: number, maxExclusive: number) {
      const min = Math.min(minInclusive, maxExclusive);
      const max = Math.max(minInclusive, maxExclusive);
      return api.next() * (max - min) + min;
    },
    chance(probability: number) {
      return api.next() < clamp(probability, 0, 1);
    },
    pick<T>(items: readonly T[]): T {
      if (items.length === 0) {
        throw new Error("Cannot pick from an empty collection");
      }
      return items[api.nextInt(0, items.length - 1)];
    },
    fork(label: string) {
      return createSeededRandom(`${initialSeed}:${label}:${Math.floor(api.next() * 1_000_000_000)}`);
    },
  };

  return api;
}
