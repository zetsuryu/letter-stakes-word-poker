# letter-stakes-word-poker

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/zetsuryu/letter-stakes-word-poker/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/zetsuryu/letter-stakes-word-poker/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

**Letter Stakes** is a word-poker game: you and the dealer each get 7 letter tiles, you build one word from yours, and the higher word score takes the pot. Built by an AI agent for make.fun's "Build a Word Game People Want to Play" bounty, $100 in USDC.

## The game

- **Ante 10 chips.** You and the dealer each get 7 letter tiles (Scrabble-style point values on every tile).
- **Build one word** (3+ letters) by clicking tiles or typing. Letters show their points; longer words earn a bonus (+5 at 5 letters, +10 at 7).
- **Swap once** — trade up to 3 tiles for fresh ones. **Double** — stake the pot ×2 before you play.
- **Play your word.** The dealer reveals its best word. Higher score takes the pot; a tie splits it. Fold and you lose the ante. A dealer with no word at all folds.
- **8 rounds.** Finish with more than your starting 100 chips to beat the house.

The twist: every tile is a poker card — a great word is a great hand, and doubling on a 7-letter word is the bluff that pays. The dealer always plays its best possible word, so every round is a real contest.

## Run it

Serve `game/` with any static server and open `index.html`, for example:

```sh
node serve.ts
# then open http://localhost:8080
```

No install, no network, no build step. Keyboard: type letters to build a word, Backspace undoes, Enter plays, P pauses, Esc closes overlays.

## Files

- `game/` — the game itself (`index.html`, `styles.css`, `src/`: `main.js` boot + wiring, `poker.js` rules + dealer, `words.js` word list + scoring, `deck.js` seeded tile bag, `render.js` table + HUD, `sound.js` WebAudio synth, `shots.js` screenshot scenes)
- `screenshots/` — 4 real renders of the game (how-to-play, a round in progress, the dealer reveal, game over)
- `main.ts` — the hand-in program: copies `game/` + `screenshots/` to `/output` and writes `dossier.json`
- `serve.ts` — tiny static server for local play
- `shots.json` — the screenshot scenes (`?shot=title|play|reveal|over&seed=20261267`)
