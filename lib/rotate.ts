/**
 * A shuffle that changes once a day (UTC) and is the same for everyone that
 * day: deterministic for a given key and date, so cached pages stay stable,
 * but every listing in a pool gets its turn over the days. Used to rotate the
 * "More in…" rail on listing pages so older listings get seen too.
 */

/** 32-bit string hash (FNV-1a). */
function hash(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Small seeded PRNG (mulberry32): same seed, same sequence. */
function rng(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function dailyShuffle<T>(items: readonly T[], key: string, now = new Date()): T[] {
  const rand = rng(hash(`${now.toISOString().slice(0, 10)}:${key}`));
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
