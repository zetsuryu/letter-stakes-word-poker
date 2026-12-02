// Letter Stakes: everything the player sees — the felt table, the tiles,
// the HUD and the overlays. One buildTable() call makes the DOM once;
// render() then paints the current game state onto it.

import { LETTER_POINTS } from './words.js';
import { currentScore, currentWord } from './poker.js';

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
}

function tileNode(letter, points, opts = {}) {
  const tile = el('button', 'tile' + (opts.faceDown ? ' facedown' : '') + (opts.picked ? ' picked' : '') + (opts.swap ? ' swap' : ''));
  tile.type = 'button';
  tile.disabled = !!opts.disabled;
  tile.innerHTML = '';
  const big = el('span', 'tile-letter', opts.faceDown ? '?' : letter);
  const small = el('span', 'tile-points', opts.faceDown ? '' : String(points));
  tile.append(big, small);
  return tile;
}

/** Build the table DOM once. `on` maps action names to handlers. */
export function buildTable(root, on) {
  const stage = el('div', 'stage');
  const hud = el('header', 'hud');
  const brand = el('div', 'brand', 'LETTER STAKES');
  const brandSub = el('span', 'brand-sub', 'word poker');
  brand.appendChild(brandSub);
  const chips = el('div', 'hud-stat', 'CHIPS 100');
  chips.id = 'hud-chips';
  const pot = el('div', 'hud-stat pot', 'POT 20');
  pot.id = 'hud-pot';
  const round = el('div', 'hud-stat', 'ROUND 1/8');
  round.id = 'hud-round';
  const best = el('div', 'hud-stat', 'BEST —');
  best.id = 'hud-best';
  const btnPause = el('button', 'hud-btn', '❚❚ Pause');
  btnPause.id = 'btn-pause';
  const btnSound = el('button', 'hud-btn', '♪ Sound');
  btnSound.id = 'btn-sound';
  const btnHelp = el('button', 'hud-btn', '？ How to play');
  btnHelp.id = 'btn-help';
  hud.append(brand, chips, pot, round, best, btnPause, btnSound, btnHelp);

  const dealer = el('section', 'dealer');
  dealer.append(el('div', 'area-label', 'DEALER — the house plays its best word'));
  const dealerTiles = el('div', 'tiles dealer-tiles');
  dealerTiles.id = 'dealer-tiles';
  const dealerWord = el('div', 'show-word', 'Dealer word: ?');
  dealerWord.id = 'dealer-word';
  dealer.append(dealerTiles, dealerWord);

  const middle = el('section', 'middle');
  const message = el('div', 'message', 'Welcome to the table.');
  message.id = 'message';
  const wordTray = el('div', 'word-tray');
  wordTray.id = 'word-tray';
  const scoreLine = el('div', 'score-line', 'Pick tiles to build a word.');
  scoreLine.id = 'score-line';
  middle.append(message, wordTray, scoreLine);

  const player = el('section', 'player');
  player.append(el('div', 'area-label', 'YOUR HAND — click tiles (or type) to build a word'));
  const hand = el('div', 'tiles hand');
  hand.id = 'hand';
  player.append(hand);

  const actions = el('section', 'actions');
  const btnSwap = el('button', 'action', '⇄ Swap (once)');
  btnSwap.id = 'btn-swap';
  const btnDouble = el('button', 'action', '×2 Double pot');
  btnDouble.id = 'btn-double';
  const btnPlay = el('button', 'action primary', '▶ Play word');
  btnPlay.id = 'btn-play';
  const btnFold = el('button', 'action danger', '✕ Fold');
  btnFold.id = 'btn-fold';
  const btnNext = el('button', 'action primary hidden', 'Next round →');
  btnNext.id = 'btn-next';
  actions.append(btnSwap, btnDouble, btnPlay, btnFold, btnNext);

  const log = el('div', 'log');
  log.id = 'log';

  const title = el('div', 'overlay', '');
  title.id = 'overlay-title';
  title.innerHTML = `
    <div class="panel">
      <h1>LETTER STAKES</h1>
      <p class="tagline">Word poker — build the better word, take the pot.</p>
      <h2>How to play</h2>
      <ol>
        <li><b>Ante 10 chips.</b> You and the dealer each get 7 letter tiles.</li>
        <li><b>Build one word</b> (3+ letters) by clicking tiles or typing. Letters show their points; longer words earn a bonus (+5 at 5 letters, +10 at 7).</li>
        <li><b>Swap once</b> — trade up to 3 tiles for fresh ones. <b>Double</b> — stake the pot ×2 before you play.</li>
        <li><b>Play your word.</b> The dealer reveals its best word. Higher score takes the pot; a tie splits it. Fold and you lose the ante.</li>
        <li><b>8 rounds.</b> Finish with more than your starting 100 chips to beat the house.</li>
      </ol>
      <p class="twist"><b>The twist:</b> every tile is a poker card — a great word is a great hand, and doubling on a 7-letter word is the bluff that pays.</p>
      <p class="controls">Controls: click or type letters • Backspace undoes • Enter plays • P pauses • Esc closes</p>
      <button class="action primary big" id="btn-start" type="button">▶ Deal me in</button>
    </div>`;

  const pause = el('div', 'overlay hidden', '');
  pause.id = 'overlay-pause';
  pause.innerHTML = `
    <div class="panel">
      <h1>PAUSED</h1>
      <p class="tagline">The table waits for you. Your tiles are safe.</p>
      <button class="action primary big" id="btn-resume" type="button">▶ Resume</button>
    </div>`;

  const over = el('div', 'overlay hidden', '');
  over.id = 'overlay-over';
  over.innerHTML = `
    <div class="panel">
      <h1 id="over-title">GAME OVER</h1>
      <p class="tagline" id="over-line">You leave the table richer. Well played!</p>
      <p class="final" id="over-stats"></p>
      <button class="action primary big" id="btn-again" type="button">↻ Play again</button>
      <button class="action big" id="btn-title" type="button">Title screen</button>
    </div>`;

  const selftest = el('div', 'selftest hidden', '');
  selftest.id = 'selftest';

  stage.append(hud, dealer, middle, player, actions, log, title, pause, over, selftest);
  root.appendChild(stage);

  const refs = {
    stage, chips, pot, round, best, message, wordTray, scoreLine,
    dealerTiles, dealerWord, hand, log,
    btnPause, btnSound, btnHelp, btnSwap, btnDouble, btnPlay, btnFold, btnNext,
    title, pause, over, selftest,
  };
  refs.btnStart = title.querySelector('#btn-start');
  refs.btnResume = pause.querySelector('#btn-resume');
  refs.btnAgain = over.querySelector('#btn-again');
  refs.btnTitle = over.querySelector('#btn-title');
  refs.overTitle = over.querySelector('#over-title');
  refs.overLine = over.querySelector('#over-line');
  refs.overStats = over.querySelector('#over-stats');

  refs.btnStart.addEventListener('click', () => on.start());
  refs.btnResume.addEventListener('click', () => on.resume());
  refs.btnAgain.addEventListener('click', () => on.again());
  refs.btnTitle.addEventListener('click', () => on.toTitle());
  btnPause.addEventListener('click', () => on.pause());
  btnSound.addEventListener('click', () => on.sound());
  btnHelp.addEventListener('click', () => on.help());
  btnSwap.addEventListener('click', () => on.swap());
  btnDouble.addEventListener('click', () => on.double());
  btnPlay.addEventListener('click', () => on.play());
  btnFold.addEventListener('click', () => on.fold());
  btnNext.addEventListener('click', () => on.next());

  return refs;
}

/** Fit the fixed 1280×720 stage into the window. */
export function fitStage(refs) {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
  refs.stage.style.transform = `scale(${scale})`;
}

/** Paint the whole game state onto the table. */
export function render(game, refs) {
  refs.chips.textContent = `CHIPS ${game.chips}`;
  refs.pot.textContent = `POT ${game.doubled ? game.pot * 2 : game.pot}`;
  refs.round.textContent = `ROUND ${Math.max(game.round, 1)}/8`;
  refs.best.textContent = game.bestWord ? `BEST ${game.bestWord} ${game.bestScore}` : 'BEST —';
  refs.message.textContent = game.message;

  // Dealer tiles: face down while playing, face up at the reveal.
  refs.dealerTiles.innerHTML = '';
  const revealed = game.phase === 'reveal' || game.phase === 'over';
  game.dealerHand.forEach((letter) => {
    refs.dealerTiles.appendChild(tileNode(letter, LETTER_POINTS[letter], { faceDown: !revealed, disabled: true }));
  });
  refs.dealerWord.textContent = revealed && game.dealerWord
    ? `Dealer word: ${game.dealerWord} — ${game.dealerScore} pts`
    : 'Dealer word: ? — the house plays its best word';

  // The word being built, as big letters.
  const word = currentWord(game);
  refs.wordTray.innerHTML = '';
  if (word.length === 0) {
    refs.wordTray.appendChild(el('span', 'tray-empty', game.phase === 'play' ? '— your word appears here —' : '—'));
  } else {
    for (const ch of word) refs.wordTray.appendChild(el('span', 'tray-letter', ch));
  }
  const scored = currentScore(game);
  if (game.phase === 'play') {
    refs.scoreLine.textContent = scored
      ? `${word} — letters ${scored.letters} + length bonus ${scored.bonus} = ${scored.total} pts`
      : 'Pick tiles to build a word.';
  } else if (game.phase === 'reveal' && game.playerWord) {
    refs.scoreLine.textContent = `Your word: ${game.playerWord} — ${game.playerScore} pts vs dealer ${game.dealerScore} pts`;
  } else {
    refs.scoreLine.textContent = 'Pick tiles to build a word.';
  }

  // Player hand.
  refs.hand.innerHTML = '';
  game.hand.forEach((letter, i) => {
    const tile = tileNode(letter, LETTER_POINTS[letter], {
      picked: game.picked.includes(i),
      swap: game.swapArmed && game.swapPicked.includes(i),
      disabled: game.phase !== 'play' || game.paused,
    });
    tile.addEventListener('click', () => refs.onTile(i));
    refs.hand.appendChild(tile);
  });

  // Buttons.
  const playing = game.phase === 'play' && !game.paused;
  refs.btnSwap.disabled = !playing || game.swapped;
  refs.btnSwap.textContent = game.swapArmed ? `✓ Confirm swap (${game.swapPicked.length}/3)` : game.swapped ? 'Swapped ✓' : '⇄ Swap (once)';
  refs.btnDouble.disabled = !playing;
  refs.btnDouble.textContent = game.doubled ? '×2 DOUBLED ✓' : '×2 Double pot';
  refs.btnDouble.classList.toggle('armed', game.doubled);
  refs.btnPlay.disabled = !playing || word.length < 3;
  refs.btnFold.disabled = !playing;
  refs.btnNext.classList.toggle('hidden', game.phase !== 'reveal');
  const nextLabel = game.round >= 8 || game.chips < 10 ? 'See results →' : 'Next round →';
  refs.btnNext.textContent = nextLabel;

  // Log.
  refs.log.innerHTML = '';
  for (const line of game.log.slice(-4)) refs.log.appendChild(el('div', 'log-line', line));

  // Overlays.
  refs.title.classList.toggle('hidden', game.phase !== 'title');
  refs.pause.classList.toggle('hidden', !game.paused || game.phase === 'title');
  const showOver = game.phase === 'over';
  refs.over.classList.toggle('hidden', !showOver);
  if (showOver) {
    const won = game.chips > 100;
    refs.overTitle.textContent = won ? 'YOU BEAT THE HOUSE!' : game.chips === 100 ? 'EVEN STEVEN' : 'HOUSE WINS';
    refs.overLine.textContent = game.message;
    refs.overStats.textContent = `Final chips: ${game.chips} (started 100) • Rounds won ${game.wins} • lost ${game.losses} • tied ${game.ties} • Best word: ${game.bestWord ?? '—'} (${game.bestScore} pts)`;
  }
}
