/** Shared player types and tier-ranking logic for API route handlers. */

export interface RawPlayer {
  id: string;
  name: string;
  team: string;
  position: string;
  stats: Record<string, number>;
}

export interface RankedPlayer extends RawPlayer {
  rank: number;
  tier: number;
  fantasy_score: number;
  adp: number;
}

const TIER_COUNT = 5;

export function rankAndTier(
  players: RawPlayer[],
  weights: Record<string, number>
): RankedPlayer[] {
  if (players.length === 0) return [];

  const statKeys = Object.keys(weights);

  // Min-max normalize each stat across the player pool
  const minMax: Record<string, { min: number; max: number }> = {};
  for (const key of statKeys) {
    const vals = players.map((p) => p.stats[key] ?? 0);
    minMax[key] = { min: Math.min(...vals), max: Math.max(...vals) };
  }

  const scored = players.map((p) => {
    let score = 0;
    for (const key of statKeys) {
      const { min, max } = minMax[key];
      const range = max === min ? 1 : max - min;
      const normalized = ((p.stats[key] ?? 0) - min) / range;
      score += normalized * weights[key];
    }
    return { player: p, score };
  });

  scored.sort((a, b) => b.score - a.score);

  const total = scored.length;
  const perTier = Math.max(1, Math.floor(total / TIER_COUNT));

  return scored.map(({ player, score }, idx) => ({
    ...player,
    rank: idx + 1,
    tier: Math.min(TIER_COUNT, Math.floor(idx / perTier) + 1),
    fantasy_score: Math.round(score * 1000) / 1000,
    // Simulated ADP — replace with a real source in production
    adp: Math.round((idx + 1) * 1.1 * 10) / 10,
  }));
}

/** Mulberry32 seeded PRNG — produces deterministic mock stats. */
export function makeRng(seed: number) {
  let s = seed;
  const next = (): number => {
    s += 0x6d2b79f5;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 0x100000000;
  };
  return {
    float: (min: number, max: number, decimals = 3) =>
      +( min + next() * (max - min)).toFixed(decimals),
    int: (min: number, max: number) =>
      Math.floor(min + next() * (max - min + 1)),
  };
}

/** Pull a stat value from the nested ESPN athlete object. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function extractStats(athlete: any, keys: string[]): Record<string, number> {
  const stats: Record<string, number> = {};
  const categories: unknown[] = athlete?.statistics?.splits?.categories ?? [];
  for (const category of categories as Array<{ stats?: Array<{ name: string; value: unknown }> }>) {
    for (const stat of category.stats ?? []) {
      if (keys.includes(stat.name)) {
        stats[stat.name] = parseFloat(String(stat.value ?? 0)) || 0;
      }
    }
  }
  for (const k of keys) {
    if (!(k in stats)) stats[k] = 0;
  }
  return stats;
}
