// A small seeded random number generator: the same seed gives the same pass,
// the same quest and the same encounters, which is what makes a run — and a
// screenshot — repeatable. Written here from the standard mulberry32 idea.

export function createRandom(seed) {
  let a = seed | 0;
  function next() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  return {
    /** A float in [0, 1). */
    next,
    /** An integer in [0, n). */
    int(n) {
      return Math.floor(next() * n);
    },
    /** An integer in [lo, hi]. */
    range(lo, hi) {
      return lo + Math.floor(next() * (hi - lo + 1));
    },
    /** One element of `list`, at random. */
    pick(list) {
      return list[Math.floor(next() * list.length)];
    },
    /** True with probability `p`. */
    chance(p) {
      return next() < p;
    },
  };
}
