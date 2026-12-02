// Letter Stakes: the screenshot scenes behind ?shot=title|play|reveal|over.
// Each scene plays the real rules forward from a fresh seeded game, so the
// frame is what a short game really looks like and the same seed always
// gives the same frame. The autopilot simply plays the best word it can.

import { bestWordFor, clickTile, newGame, nextRound, playWord, startGame } from './poker.js';

/** Play the best word the current hand allows, tile by tile. */
function playBest(game) {
  const best = bestWordFor(game.hand);
  if (!best) return;
  const pool = [...game.hand];
  const used = new Set();
  for (const ch of best.word) {
    const at = pool.findIndex((t, i) => t === ch && !used.has(i));
    if (at === -1) return;
    used.add(at);
    clickTile(game, at);
  }
  playWord(game);
}

/** Set `game` to the named scene and return nothing. */
export function stageShot(name, game) {
  if (name === 'play') {
    startGame(game);
    playBest(game);
    // Deal a fresh round and build a word without playing it, so the shot
    // shows a word half-built with its live score.
    if (game.phase === 'reveal') nextRound(game);
    const best = bestWordFor(game.hand);
    if (best) {
      const pool = [...game.hand];
      const used = new Set();
      for (const ch of best.word) {
        const at = pool.findIndex((t, i) => t === ch && !used.has(i));
        if (at === -1) break;
        used.add(at);
        clickTile(game, at);
      }
    }
    return;
  }
  if (name === 'reveal') {
    startGame(game);
    playBest(game);
    return;
  }
  if (name === 'over') {
    startGame(game);
    for (let r = 0; r < 8; r += 1) {
      if (game.phase === 'play') playBest(game);
      if (game.phase === 'reveal') nextRound(game);
      if (game.phase === 'over') break;
    }
    if (game.phase === 'reveal') nextRound(game);
    return;
  }
  // Default: the title / how-to-play screen.
  game.phase = 'title';
}
