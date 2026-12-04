// The screenshot scenes behind ?shot=title|play|feedback|end&seed=N. Each one
// drives the real rules, so a scene is exactly what a player would see, and
// the same seed always deals the same scene. Only the end scene's anvil
// deals are scripted, to walk one set chain; its swaps are real too.
//
//   title:    a fresh world under the title screen.
//   play:     one good swap has just landed; its banner is still up.
//   feedback: one swap has just missed; the banner says why, a spark is gone.
//   end:      a scripted chain of everyday words is forged, then three
//             misses spend the last sparks.
import { RESULT_NOT_A_WORD, RESULT_SUCCESS } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/**
 * The first tile whose swap forges a word new to the chain, or -1. Falls
 * back to the first tile that makes any real word, repeats included.
 */
function successTile(world) {
  const { state, dictionary } = world;
  let fallback = -1;
  for (let index = 0; index < state.word.length; index += 1) {
    const attempt = dictionary.swapped(state.word, index, state.anvil);
    if (attempt === state.word || !dictionary.isWord(attempt)) continue;
    if (!state.chain.includes(attempt)) return index;
    if (fallback < 0) fallback = index;
  }
  return fallback;
}

/** The first tile whose swap makes a non-word, or -1. */
function failureTile(world) {
  const { state, dictionary } = world;
  for (let index = 0; index < state.word.length; index += 1) {
    const attempt = dictionary.swapped(state.word, index, state.anvil);
    if (attempt !== state.word && !dictionary.isWord(attempt)) return index;
  }
  return -1;
}

/**
 * Set `world` to the named scene and return the screen to draw and the best
 * score to show on it. Unknown names stage the title.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'play') {
    world.trySwap(successTile(world));
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'feedback') {
    world.trySwap(failureTile(world));
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'end') {
    // Forge a chain of everyday words first, so the end screen shows a chain
    // worth reading: WORRY worked through to WORDS, no repeats. The anvil
    // deals are scripted to walk that path; every swap still goes through
    // the real rules. Another seed word falls back to greedy forging.
    const script = [['m', 'wormy'], ['d', 'wordy'], ['o', 'woody'], ['s', 'woods'], ['r', 'words']];
    if (world.state.word === 'worry') {
      for (const [letter, target] of script) {
        world.state.anvil = letter;
        const tile = world.state.word.split('').findIndex((ch, index) => ch !== target[index]);
        if (tile < 0 || world.trySwap(tile) !== RESULT_SUCCESS) break;
      }
    }
    while (world.state.chain.length < 6 && !world.state.over) {
      if (world.trySwap(successTile(world)) !== RESULT_SUCCESS) break;
    }
    const score = world.state.score;
    while (!world.state.over) {
      const tile = failureTile(world);
      if (tile < 0 || world.trySwap(tile) !== RESULT_NOT_A_WORD) break;
    }
    return { screen: SCREEN_OVER, best: score };
  }
  return { screen: SCREEN_TITLE, best: 0 };
}
