// Letter Stakes: boot and wiring — keyboard, buttons, pause, screenshots
// and the headless self-test (?selftest=1) that plays the real rules and
// writes PASS/FAIL into the page so a headless run can read it.

import {
  armSwap, backspace, bestWordFor, clickTile, confirmSwap, currentWord,
  fold, newGame, nextRound, playWord, startGame, toTitle, toggleDouble,
  typeLetter,
} from './poker.js';
import { buildTable, fitStage, render } from './render.js';
import { isMuted, sfx, toggleMute } from './sound.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || String(Date.now() % 2147483647));

const game = newGame(seed);
const root = document.getElementById('app');
const refs = buildTable(root, {
  start() { sfx.deal(); startGame(game); refresh(); },
  again() { sfx.deal(); startGame(game); refresh(); },
  toTitle() { toTitle(game); refresh(); },
  resume() { game.paused = false; sfx.click(); refresh(); },
  pause() {
    if (game.phase === 'title' || game.phase === 'over') return;
    game.paused = !game.paused;
    sfx.click();
    refresh();
  },
  sound() {
    const off = toggleMute();
    refs.btnSound.textContent = off ? '♪ Muted' : '♪ Sound';
    if (!off) sfx.click();
  },
  help() { game.paused = false; toTitle(game); refresh(); },
  swap() {
    if (game.swapArmed) { if (confirmSwap(game)) sfx.deal(); }
    else if (armSwap(game)) sfx.click();
    refresh();
  },
  double() { if (toggleDouble(game)) sfx.click(); refresh(); },
  play() {
    const before = game.chips;
    const result = playWord(game);
    if (!result.ok) {
      game.message = result.reason;
      sfx.invalid();
    } else if (game.chips > before) sfx.win();
    else if (game.result === 'lose' || game.result === 'fold') sfx.lose();
    else sfx.place();
    refresh();
  },
  fold() { if (fold(game)) sfx.lose(); refresh(); },
  next() { if (nextRound(game)) sfx.deal(); refresh(); },
});
refs.onTile = (index) => {
  if (clickTile(game, index)) sfx.place();
  refresh();
};

function refresh() {
  render(game, refs);
  fitStage(refs);
}

window.addEventListener('resize', () => fitStage(refs));
window.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    if (game.phase === 'title') return;
    game.paused = false;
    refresh();
    return;
  }
  if (event.key === 'p' || event.key === 'P') {
    if (game.phase !== 'title' && game.phase !== 'over') {
      game.paused = !game.paused;
      refresh();
    }
    return;
  }
  if (game.paused || game.phase !== 'play') return;
  if (event.key === 'Enter') {
    refs.btnPlay.click();
  } else if (event.key === 'Backspace') {
    if (backspace(game)) sfx.click();
    refresh();
  } else if (/^[a-zA-Z]$/.test(event.key)) {
    if (typeLetter(game, event.key.toUpperCase())) sfx.place();
    refresh();
  }
});

// A ?shot= scene stages a deterministic frame for screenshots.
const shot = params.get('shot');
if (shot) stageShot(shot, game);
refresh();

// Headless self-test: play the real rules end to end and report.
if (params.get('selftest') === '1') runSelfTest();

function check(name, ok, detail) {
  return { name, ok, detail: detail ?? '' };
}

function runSelfTest() {
  const results = [];
  const g = newGame(7);
  results.push(check('new game is on title', g.phase === 'title'));
  startGame(g);
  results.push(check('start deals 7 tiles', g.hand.length === 7 && g.dealerHand.length === 7, `hand=${g.hand.join('')}`));
  results.push(check('ante taken', g.chips === 90 && g.pot === 20, `chips=${g.chips}`));
  const best = bestWordFor(g.hand);
  results.push(check('dealer brain finds a word', best !== null && best.word.length >= 3, best ? best.word : 'none'));
  if (best) {
    const pool = [...g.hand];
    const used = new Set();
    for (const ch of best.word) {
      const at = pool.findIndex((t, i) => t === ch && !used.has(i));
      used.add(at);
      clickTile(g, at);
    }
    results.push(check('built word matches', currentWord(g) === best.word, currentWord(g)));
    const played = playWord(g);
    results.push(check('word plays', played.ok === true, played.reason ?? ''));
    results.push(check('reveal shows dealer word', g.phase === 'reveal' && g.dealerWord !== null, g.dealerWord ?? ''));
    const chipsAfter = g.chips;
    const expected = { win: 110, lose: 90, tie: 100 }[g.result];
    results.push(check('pot settled', chipsAfter === expected, `chips=${chipsAfter} result=${g.result} expected=${expected}`));
    nextRound(g);
    results.push(check('next round deals again', g.phase === 'play' && g.round === 2, `round=${g.round}`));
    // Swap path on round 2.
    armSwap(g);
    clickTile(g, 0);
    clickTile(g, 1);
    const handBefore = g.hand.join('');
    confirmSwap(g);
    results.push(check('swap replaces tiles', g.hand.join('') !== handBefore && g.swapped === true, g.hand.join('')));
    // Invalid word path: a hand that can only spell QZX, which is no word.
    const g2 = newGame(99);
    startGame(g2);
    g2.hand = ['Q', 'Z', 'X', 'A', 'B', 'C', 'D'];
    g2.picked = [];
    typeLetter(g2, 'Q');
    typeLetter(g2, 'Z');
    typeLetter(g2, 'X');
    const bad = playWord(g2);
    results.push(check('bad word rejected', bad.ok === false && /not in the word list/.test(bad.reason ?? ''), bad.reason ?? ''));
    results.push(check('bad word leaves round open', g2.phase === 'play' && g2.chips === 90));
    // Fold path.
    const lossesBefore = g.losses;
    fold(g);
    results.push(check('fold counts a loss', g.losses === lossesBefore + 1 && g.phase === 'reveal'));
    // Pause and restart.
    g.paused = true;
    const pausedClick = clickTile(g, 0);
    results.push(check('paused input blocked', pausedClick === false));
    g.paused = false;
    startGame(g);
    results.push(check('restart resets chips', g.chips === 90 && g.round === 1, `chips=${g.chips}`));
  }
  const passed = results.filter((r) => r.ok).length;
  const summary = `SELFTEST ${passed}/${results.length} passed`;
  refs.selftest.classList.remove('hidden');
  refs.selftest.textContent = [summary, ...results.map((r) => `${r.ok ? 'PASS' : 'FAIL'} ${r.name} ${r.detail}`)].join('\n');
  document.title = summary;
}
