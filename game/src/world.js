// SWAPSMITH's rules and state, with no drawing and no browser in it.
//
// A run starts on a familiar five-letter seed word. Each turn an anvil letter
// is dealt, and the player swaps it into one position of the current word.
// Land on a real word and the chain grows and scores; land on a non-word and
// a spark is lost, though the player may try another position with the same
// anvil letter. Two rerolls per game throw the anvil letter back. The third
// lost spark ends the run.
//
// The chain never repeats: a swap landing on a word already in the chain is
// a miss like any other, so two words can never ping-pong for points.
//
// The anvil letter is never dealt blind: it is drawn from the letters that
// forge a word the chain does not hold yet (see dictionary.js), so at least
// one swap always works. If no letter can forge a new word, the chain is
// complete and the run ends there instead of on a lost spark.
import { LETTER_BONUS, REROLLS, SPARKS } from './config.js';
import { randomPick } from './random.js';

export const RESULT_SUCCESS = 'success';
export const RESULT_NOT_A_WORD = 'not-a-word';
export const RESULT_ALREADY_IN_CHAIN = 'already-in-chain';
export const RESULT_NO_CHANGE = 'no-change';

/** Points for forging `word`: its length plus every letter's rarity bonus. */
export function scoreForWord(word) {
  let points = word.length;
  for (const letter of word) points += LETTER_BONUS[letter] ?? 0;
  return points;
}

export function createWorld(random, dictionary) {
  const state = {
    word: '',
    anvil: '',
    sparks: SPARKS,
    rerolls: REROLLS,
    score: 0,
    chain: [],
    over: false,
    completed: false,
    banner: { kind: 'info', text: '' },
  };

  function say(kind, text) {
    state.banner = { kind, text };
  }

  /** Letters that forge a word the chain does not hold yet, from here. */
  function freshLetters() {
    return dictionary.freshLetters(state.word, state.chain);
  }

  /**
   * Deal an anvil letter that can always forge a word new to the chain.
   * Returns false when no letter can — the chain is complete, and the run
   * ends on that instead of on a lost spark.
   */
  function dealAnvil() {
    const letters = freshLetters();
    if (letters.length === 0) {
      state.completed = true;
      state.over = true;
      return false;
    }
    state.anvil = randomPick(random, letters);
    return true;
  }

  function reset() {
    state.word = randomPick(random, dictionary.seeds);
    state.sparks = SPARKS;
    state.rerolls = REROLLS;
    state.score = 0;
    state.chain = [state.word];
    state.over = false;
    state.completed = false;
    if (dealAnvil()) {
      say('info', `Forge a new word: swap the ${state.anvil.toUpperCase()} into ${state.word.toUpperCase()}.`);
    } else {
      say('good', 'The chain is complete — no new word can be forged.');
    }
  }

  /**
   * A swap that does not forge: it costs a spark and leaves the word
   * standing. `reason` opens the banner and says why the attempt failed —
   * not a word, or a word the chain already holds.
   */
  function miss(result, reason) {
    state.sparks -= 1;
    if (state.sparks <= 0) {
      state.over = true;
      say('bad', `${reason} — and that was the last spark.`);
    } else {
      const left = state.sparks === 1 ? '1 spark remains' : `${state.sparks} sparks remain`;
      say('bad', `${reason}. A spark is lost — ${left}. Try another tile.`);
    }
    return result;
  }

  /**
   * Swap the anvil letter into the tile at `index`. Returns one of the
   * RESULT_* strings; the banner always explains what happened, in words.
   */
  function trySwap(index) {
    if (state.over) return RESULT_NO_CHANGE;
    const attempt = dictionary.swapped(state.word, index, state.anvil);
    if (attempt === state.word) {
      say('info', `That tile already holds ${state.anvil.toUpperCase()} — nothing to swap. Try another tile.`);
      return RESULT_NO_CHANGE;
    }
    if (!dictionary.isWord(attempt)) {
      return miss(RESULT_NOT_A_WORD, `${attempt.toUpperCase()} is not a word`);
    }
    if (state.chain.includes(attempt)) {
      return miss(RESULT_ALREADY_IN_CHAIN, `${attempt.toUpperCase()} is already in your chain — the chain never repeats`);
    }
    const points = scoreForWord(attempt);
    state.score += points;
    state.chain.push(attempt);
    const forged = `${state.word.toUpperCase()} → ${attempt.toUpperCase()}`;
    state.word = attempt;
    if (dealAnvil()) {
      say('good', `${forged} — a real word! +${points} points. Next anvil letter: ${state.anvil.toUpperCase()}.`);
    } else {
      say('good', `${forged} — a real word! +${points} points. The chain is complete — no new word can be forged.`);
    }
    return RESULT_SUCCESS;
  }

  /** Throw the anvil letter back and draw a different one, while rerolls last. */
  function reroll() {
    if (state.over) return false;
    if (state.rerolls <= 0) {
      say('info', 'No rerolls left — this anvil letter has to be forged in.');
      return false;
    }
    state.rerolls -= 1;
    const before = state.anvil;
    const letters = freshLetters().filter((letter) => letter !== before);
    if (letters.length > 0) state.anvil = randomPick(random, letters);
    say('info', `The smith melts down the ${before.toUpperCase()} and deals a ${state.anvil.toUpperCase()}. ${state.rerolls} reroll${state.rerolls === 1 ? '' : 's'} left.`);
    return true;
  }

  reset();
  return { state, reset, trySwap, reroll, dictionary };
}
