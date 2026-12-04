// A seeded random source (mulberry32). One seed always deals the same game,
// which is what lets the screenshot scenes and the smoke tests repeat exactly.

export function createRandom(seed) {
  let state = seed | 0;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A whole number from 0 up to (but not including) `limit`, drawn from `random`. */
export function randomIndex(random, limit) {
  return Math.floor(random() * limit);
}

/** One entry of `list`, chosen by `random`. */
export function randomPick(random, list) {
  return list[randomIndex(random, list.length)];
}
