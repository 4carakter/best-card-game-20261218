// Tiny WebAudio synth: no audio files, every sound is a few oscillators.
// Created lazily on the first user gesture so browsers never complain.

let ctx = null;
let muted = false;
let unlocked = false;

export function unlockAudio() { unlocked = true; ensure(); }

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensure() {
  if (!unlocked) return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, start, dur, type = 'sine', gain = 0.12) {
  const ac = ensure(); if (!ac || muted) return;
  const osc = ac.createOscillator(), g = ac.createGain();
  const t = ac.currentTime + start;
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}

function noise(start, dur, gain = 0.08) {
  const ac = ensure(); if (!ac || muted) return;
  const len = Math.floor(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource(); src.buffer = buf;
  const g = ac.createGain(); g.gain.value = gain;
  const filter = ac.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 900;
  src.connect(filter).connect(g).connect(ac.destination);
  src.start(ac.currentTime + start);
}

export const sfx = {
  draw() { noise(0, 0.12, 0.05); },
  play() { tone(520, 0, 0.12, 'triangle'); tone(780, 0.06, 0.14, 'triangle'); },
  hit() { noise(0, 0.18, 0.14); tone(140, 0, 0.2, 'sawtooth', 0.08); },
  shield() { tone(340, 0, 0.18, 'sine'); tone(510, 0.05, 0.2, 'sine', 0.08); },
  heal() { [523, 659, 784].forEach((f, i) => tone(f, i * 0.09, 0.25, 'sine', 0.09)); },
  resonance() { [880, 1175, 1568].forEach((f, i) => tone(f, i * 0.07, 0.3, 'triangle', 0.1)); },
  turn() { tone(440, 0, 0.1, 'triangle', 0.07); },
  win() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.13, 0.45, 'triangle', 0.12)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, i * 0.18, 0.5, 'sine', 0.11)); },
  click() { tone(700, 0, 0.06, 'triangle', 0.06); },
};
