// rng.js - a small deterministic random source. Every run is seeded from a string
// so the same seed deals the same rooms, enemies and rewards.

/** hash a seed string to a 32-bit integer (xmur3). */
export function hashSeed(str) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^= h >>> 16) >>> 0;
}

/** a mulberry32 generator: rng() -> float in [0,1), with helpers on it. */
export function makeRng(seed) {
  let a = typeof seed === 'number' ? seed >>> 0 : hashSeed(String(seed));
  const rng = () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  /** an integer in [lo, hi]. */
  rng.int = (lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));
  /** one element of a list. */
  rng.pick = (list) => list[Math.floor(rng() * list.length)];
  /** a shuffled copy of a list. */
  rng.shuffle = (list) => {
    const out = list.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  };
  /** how many of a list, weighted by fn(item) (defaults to 1 each). */
  rng.weighted = (list, weightOf = () => 1) => {
    const total = list.reduce((n, it) => n + weightOf(it), 0);
    let roll = rng() * total;
    for (const it of list) {
      roll -= weightOf(it);
      if (roll <= 0) return it;
    }
    return list[list.length - 1];
  };
  return rng;
}
