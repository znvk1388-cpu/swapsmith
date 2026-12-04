// The dictionary: which strings count as words, and the swap maths the whole
// game stands on. The word list itself is data (words.min.js); this file is
// the small set of questions the game asks of it.
//
// The question that matters most is solveLetters(word): which letters, swapped
// into the word at some position, produce another real word? Because a swap
// can always be undone, any word reached by a swap has at least one solve
// letter (the one that swaps back), so a fresh anvil letter can always be
// dealt. That is the game's promise, and it holds by construction.
//
// The chain never repeats, though, so the picker actually deals from
// freshLetters(word, chain): letters whose swap lands on a real word that is
// not already in the chain. The swap-back letter stops qualifying the moment
// its word joins the chain, which is what stops two words ping-ponging.
import { SEEDS_DATA, WORDS_DATA } from './words.min.js';

const ALPHABET = 'abcdefghijklmnopqrstuvwxyz';

export function createDictionary() {
  const words = new Set(WORDS_DATA.split(' '));
  const seeds = SEEDS_DATA.split(' ');

  /** True when `word` (lowercase) is a real word the game accepts. */
  function isWord(word) {
    return words.has(word);
  }

  /** The word with the letter at `index` replaced by `letter`. */
  function swapped(word, index, letter) {
    return word.slice(0, index) + letter + word.slice(index + 1);
  }

  /**
   * Every letter that can be swapped into `word` at some position to make a
   * different real word, in alphabetical order. Never empty for a word the
   * game itself dealt or a word a successful swap produced.
   */
  function solveLetters(word) {
    const letters = [];
    for (const letter of ALPHABET) {
      for (let index = 0; index < word.length; index += 1) {
        if (word[index] === letter) continue;
        if (words.has(swapped(word, index, letter))) {
          letters.push(letter);
          break;
        }
      }
    }
    return letters;
  }

  /**
   * Every letter that can be swapped into `word` at some position to make a
   * real word that is not already in `chain`, in alphabetical order. Empty
   * when every word one swap away is already chained — the chain is complete.
   */
  function freshLetters(word, chain) {
    const letters = [];
    for (const letter of ALPHABET) {
      for (let index = 0; index < word.length; index += 1) {
        if (word[index] === letter) continue;
        const attempt = swapped(word, index, letter);
        if (words.has(attempt) && !chain.includes(attempt)) {
          letters.push(letter);
          break;
        }
      }
    }
    return letters;
  }

  /** The positions where swapping `letter` into `word` makes a real, different word. */
  function solvePositions(word, letter) {
    const positions = [];
    for (let index = 0; index < word.length; index += 1) {
      if (word[index] === letter) continue;
      if (words.has(swapped(word, index, letter))) positions.push(index);
    }
    return positions;
  }

  return { isWord, swapped, solveLetters, solvePositions, freshLetters, seeds };
}
