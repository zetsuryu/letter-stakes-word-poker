// Letter Stakes: the game itself — state, rules, scoring and the dealer.
// One game is 8 rounds. Each round both sides ante 10 chips, are dealt 7
// tiles, and build one word from them. The higher word score takes the pot;
// the player may swap tiles once and may DOUBLE the pot before playing.

import { WORDS, scoreWord } from './words.js';
import { TileBag, makeRng } from './deck.js';

export const ROUNDS_PER_GAME = 8;
export const START_CHIPS = 100;
export const ANTE = 10;
export const HAND_SIZE = 7;
export const MIN_WORD = 3;

/** Can these tiles spell this word? Each tile is spent once. */
export function canSpell(tiles, word) {
  const pool = [...tiles];
  for (const ch of word) {
    const at = pool.indexOf(ch);
    if (at === -1) return false;
    pool.splice(at, 1);
  }
  return true;
}

/** The best-scoring legal word a hand can make (the dealer's brain). */
export function bestWordFor(tiles) {
  let best = null;
  let bestScore = -1;
  for (const word of WORDS) {
    if (word.length > tiles.length) continue;
    if (!canSpell(tiles, word)) continue;
    const score = scoreWord(word).total;
    if (score > bestScore) {
      bestScore = score;
      best = word;
    }
  }
  return best === null ? null : { word: best, score: bestScore };
}

/** A fresh game: chips, round counter, log and the first deal. */
export function newGame(seed) {
  const game = {
    seed,
    rng: makeRng(seed),
    bag: null,
    chips: START_CHIPS,
    round: 0,
    wins: 0,
    losses: 0,
    ties: 0,
    bestWord: null,
    bestScore: 0,
    phase: 'title', // title | play | reveal | over
    paused: false,
    hand: [],
    dealerHand: [],
    picked: [], // indexes into hand, in the order clicked
    swapped: false,
    swapArmed: false,
    swapPicked: [],
    doubled: false,
    pot: 0,
    dealerWord: null,
    dealerScore: 0,
    playerWord: null,
    playerScore: 0,
    result: null, // 'win' | 'lose' | 'tie' | 'fold'
    message: 'Welcome to the table.',
    log: [],
  };
  game.bag = new TileBag(game.rng);
  return game;
}

export function currentWord(game) {
  return game.picked.map((i) => game.hand[i]).join('');
}

export function currentScore(game) {
  const word = currentWord(game);
  return word.length === 0 ? null : scoreWord(word);
}

function say(game, text) {
  game.message = text;
  game.log.push(text);
  if (game.log.length > 6) game.log.shift();
}

/** Deal a round: ante from both sides, 7 tiles each, fresh picks. */
export function dealRound(game) {
  // A full game needs 8 rounds x 14 tiles = 112 tiles; one bag holds 98,
  // so reshuffle a fresh bag when the current one runs short.
  if (game.bag.remaining() < HAND_SIZE * 2) game.bag = new TileBag(game.rng);
  game.round += 1;
  game.chips -= ANTE;
  game.pot = ANTE * 2;
  game.hand = [];
  game.dealerHand = [];
  for (let i = 0; i < HAND_SIZE; i += 1) {
    game.hand.push(game.bag.draw() ?? 'E');
    game.dealerHand.push(game.bag.draw() ?? 'E');
  }
  game.picked = [];
  game.swapped = false;
  game.swapPicked = [];
  game.doubled = false;
  game.dealerWord = null;
  game.dealerScore = 0;
  game.playerWord = null;
  game.playerScore = 0;
  game.result = null;
  game.phase = 'play';
  say(game, `Round ${game.round} of ${ROUNDS_PER_GAME} — ante ${ANTE}. Build a word!`);
}

/** Start the game from the title screen. */
export function startGame(game) {
  game.chips = START_CHIPS;
  game.round = 0;
  game.wins = 0;
  game.losses = 0;
  game.ties = 0;
  game.bestWord = null;
  game.bestScore = 0;
  game.bag = new TileBag(game.rng);
  dealRound(game);
}

/** Click a tile: in play it adds to the word; in swap mode it marks it. */
export function clickTile(game, index) {
  if (game.phase !== 'play' || game.paused) return false;
  if (game.swapArmed) {
    const at = game.swapPicked.indexOf(index);
    if (at !== -1) game.swapPicked.splice(at, 1);
    else if (game.swapPicked.length < 3) game.swapPicked.push(index);
    return true;
  }
  if (game.picked.includes(index)) {
    game.picked.splice(game.picked.indexOf(index), 1);
  } else if (game.picked.length < HAND_SIZE) {
    game.picked.push(index);
  }
  return true;
}

/** Type a letter: pick the first unused tile showing it. */
export function typeLetter(game, letter) {
  if (game.phase !== 'play' || game.paused) return false;
  const at = game.hand.findIndex((t, i) => t === letter && !game.picked.includes(i));
  if (at === -1) return false;
  game.picked.push(at);
  return true;
}

/** Undo the last letter of the word being built. */
export function backspace(game) {
  if (game.phase !== 'play' || game.paused) return false;
  game.picked.pop();
  return true;
}

/** Arm swap mode (once per round, up to 3 tiles). */
export function armSwap(game) {
  if (game.phase !== 'play' || game.paused || game.swapped) return false;
  game.swapArmed = true;
  game.swapPicked = [];
  say(game, 'Swap: click up to 3 tiles, then confirm.');
  return true;
}

/** Confirm the swap: marked tiles are replaced from the bag. */
export function confirmSwap(game) {
  if (game.phase !== 'play' || game.paused || !game.swapArmed) return false;
  if (game.swapPicked.length === 0) {
    game.swapArmed = false;
    return false;
  }
  const count = game.swapPicked.length;
  for (const index of game.swapPicked) {
    game.hand[index] = game.bag.draw() ?? 'E';
  }
  game.swapped = true;
  game.swapArmed = false;
  game.swapPicked = [];
  game.picked = [];
  say(game, `Swapped ${count} tile${count === 1 ? '' : 's'} — fresh letters!`);
  return true;
}

/** Cancel swap mode without changing anything. */
export function cancelSwap(game) {
  game.swapArmed = false;
  game.swapPicked = [];
  return true;
}

/** Double the pot before playing (once per round, costs nothing extra now). */
export function toggleDouble(game) {
  if (game.phase !== 'play' || game.paused) return false;
  game.doubled = !game.doubled;
  say(game, game.doubled ? 'DOUBLED! The pot is now worth twice as much.' : 'Double off — back to a normal pot.');
  return true;
}

/** Fold: give up the round and the ante. */
export function fold(game) {
  if (game.phase !== 'play' || game.paused) return false;
  game.result = 'fold';
  game.losses += 1;
  game.phase = 'reveal';
  say(game, `You folded. The dealer keeps the ${game.pot} pot.`);
  return true;
}

/** Play the built word: validate it, reveal the dealer, settle the pot. */
export function playWord(game) {
  if (game.phase !== 'play' || game.paused) return { ok: false, reason: 'not-playing' };
  const word = currentWord(game);
  if (word.length < MIN_WORD) return { ok: false, reason: `A word needs at least ${MIN_WORD} letters.` };
  if (!WORDS.has(word)) return { ok: false, reason: `"${word}" is not in the word list.` };
  const scored = scoreWord(word);
  const dealer = bestWordFor(game.dealerHand);
  game.playerWord = word;
  game.playerScore = scored.total;
  // A dealer hand with no word at all folds — a real poker moment, and it
  // reads far better than a blank word with a zero score.
  game.dealerWord = dealer ? dealer.word : 'NO WORD — dealer folds';
  game.dealerScore = dealer ? dealer.score : 0;
  const pot = game.doubled ? game.pot * 2 : game.pot;
  if (!dealer) {
    game.result = 'win';
    game.wins += 1;
    game.chips += pot;
    say(game, `The dealer has no word and folds — you win ${pot}!`);
  } else if (scored.total > dealer.score) {
    game.result = 'win';
    game.wins += 1;
    game.chips += pot;
    say(game, `${word} (${scored.total}) beats ${dealer.word} (${dealer.score}) — you win ${pot}!`);
  } else if (scored.total < dealer.score) {
    game.result = 'lose';
    game.losses += 1;
    say(game, `${dealer.word} (${dealer.score}) beats ${word} (${scored.total}) — dealer takes ${pot}.`);
  } else {
    game.result = 'tie';
    game.ties += 1;
    game.chips += Math.floor(pot / 2);
    say(game, `Dead heat at ${scored.total}! The pot is split, +${Math.floor(pot / 2)}.`);
  }
  if (scored.total > game.bestScore) {
    game.bestScore = scored.total;
    game.bestWord = word;
  }
  game.phase = 'reveal';
  return { ok: true };
}

/** Move on after a reveal: next round, or the game-over screen. */
export function nextRound(game) {
  if (game.phase !== 'reveal') return false;
  if (game.round >= ROUNDS_PER_GAME || game.chips < ANTE) {
    game.phase = 'over';
    say(game, game.chips >= START_CHIPS ? 'You leave the table richer. Well played!' : 'The table wins this time. Deal again?');
    return true;
  }
  dealRound(game);
  return true;
}

/** Back to the title screen. */
export function toTitle(game) {
  game.phase = 'title';
  return true;
}
