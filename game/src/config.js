// SWAPSMITH's tuning and colours, all in one place. The playfield is a fixed
// 1280x800 logical area; whoever runs the game scales it to the real canvas,
// so nothing below depends on the window size.

export const FIELD = { width: 1280, height: 800 };

/** Every word in a chain has this many letters: a swap replaces, never adds. */
export const WORD_LENGTH = 5;

/** Misses a player can afford. The third lost spark ends the game. */
export const SPARKS = 3;

/** Times per game the player may throw the anvil letter back and draw a new one. */
export const REROLLS = 2;

/**
 * What each letter is worth when it appears in a word you forge. Everyday
 * letters pay nothing extra; the awkward ones (j, q, x, z) pay the most,
 * because steering a chain through them is the hard, satisfying part.
 */
export const LETTER_BONUS = {
  a: 0, e: 0, i: 0, o: 0, r: 0, s: 0, t: 0, n: 0, l: 0, u: 0,
  d: 1, g: 1, b: 1, c: 1, m: 1, p: 1,
  f: 2, h: 2, w: 2, y: 2,
  k: 3, v: 3,
  j: 5, q: 5, x: 5, z: 5,
};

/** Forge colours: charcoal and shadow, ember and amber, cream for the tiles. */
export const PALETTE = {
  backdrop: '#17120e',
  panel: '#241b13',
  panelEdge: '#4a3421',
  tile: '#f3e5c8',
  tileEdge: '#c9a86a',
  tileText: '#2a1d10',
  anvil: '#e86a17',
  anvilEdge: '#ffb347',
  anvilText: '#fff6e8',
  ember: '#ff9a3c',
  emberDim: '#5a4632',
  text: '#f7ead2',
  muted: '#b8a888',
  good: '#8fd14f',
  bad: '#ef5350',
  bannerGood: '#2c4420',
  bannerBad: '#4c2320',
  bannerInfo: '#33302a',
};

export const FONT = '"Segoe UI", system-ui, -apple-system, "Helvetica Neue", Arial, sans-serif';

/** The word tiles: five big squares in a row, centred, with the anvil below. */
export const TILES = { size: 118, gap: 18, top: 268 };

/** The reroll ("pass") button, bottom right of the play screen. */
export const PASS_BUTTON = { x: 1000, y: 664, width: 236, height: 84 };

/** Where the anvil tile sits while it waits to be swapped in. */
export const ANVIL_TILE = { size: 96, top: 452 };
