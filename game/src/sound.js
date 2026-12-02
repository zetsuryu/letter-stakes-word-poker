// Letter Stakes: all sound is synthesized with WebAudio — no audio files.
// Short blips for clicks, a chip clink for wins, a low buzz for a loss.

let ctx = null;
let muted = false;

function audio() {
  if (muted) return null;
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function blip(freq, seconds, type = 'sine', gain = 0.08) {
  const ac = audio();
  if (!ac) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  amp.gain.setValueAtTime(gain, ac.currentTime);
  amp.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + seconds);
  osc.connect(amp).connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + seconds);
}

export const sfx = {
  click() { blip(660, 0.07, 'triangle', 0.06); },
  place() { blip(520, 0.08, 'triangle', 0.07); blip(780, 0.1, 'triangle', 0.05); },
  win() { blip(523, 0.12); setTimeout(() => blip(659, 0.12), 90); setTimeout(() => blip(784, 0.2), 180); },
  lose() { blip(196, 0.25, 'sawtooth', 0.05); },
  invalid() { blip(140, 0.15, 'square', 0.05); },
  deal() { blip(880, 0.05, 'triangle', 0.05); setTimeout(() => blip(880, 0.05, 'triangle', 0.05), 70); },
};

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}
