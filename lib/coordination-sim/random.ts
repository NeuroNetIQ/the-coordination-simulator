export function hashSeed(seed: string): number {
  const safeSeed = String(seed || 'first-coordination');
  let h = 2166136261;
  for (let i = 0; i < safeSeed.length; i += 1) {
    h ^= safeSeed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export type SeededRandom = {
  next: () => number;
  between: (min: number, max: number) => number;
  int: (min: number, max: number) => number;
  pick: <T>(items: T[]) => T;
};

export function createSeededRandom(seed: string): SeededRandom {
  let state = hashSeed(seed) || 1;
  const next = () => {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    between: (min, max) => min + (max - min) * next(),
    int: (min, max) => Math.floor(min + (max - min + 1) * next()),
    pick: <T>(items: T[]) => items[Math.floor(next() * items.length)] ?? items[0],
  };
}
