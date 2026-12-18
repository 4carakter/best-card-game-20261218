// Lentera Duel controller: wires the engine, AI, renderer and synth.
// Shot modes (?shot=title|battle|win|loss&seed=N) stage deterministic
// scenes for screenshots; normal play uses a random seed.

import { newDuel, playCard, endTurn, LEVELS } from './engine.js';
import { chooseCard } from './ai.js';
import { render, buildLanterns, showOverlay, hideOverlay, confetti, floatNumber } from './render.js';
import { sfx, setMuted, isMuted, unlockAudio } from './audio.js';
import { SUITS } from './cards.js';

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || (shot ? 7 : Math.floor(Math.random() * 1e9)));

let state = newDuel(0, seed);
let dealtIds = new Set();
let busy = false;

buildLanterns();
document.addEventListener('pointerdown', unlockAudio);
document.addEventListener('keydown', unlockAudio);

function draw(stateNow) {
  render(stateNow, {
    onPlay: humanPlay, onEndTurn: humanEndTurn,
    muted: isMuted(),
    onMute: () => { setMuted(!isMuted()); draw(state); },
    dealtIds,
  });
  dealtIds = new Set();
}

function announce(ev) {
  if (ev.resonance) sfx.resonance(); else sfx.play();
  if (ev.dealt) { sfx.hit(); floatNumber(`-${ev.dealt}`, '#ff7a5c',
    document.getElementById(ev.side === 'you' ? 'foe-zone' : 'you-zone')); }
  if (ev.healed) { sfx.heal(); floatNumber(`+${ev.healed} ♥`, '#7dff9a',
    document.getElementById(ev.side === 'you' ? 'you-zone' : 'foe-zone')); }
  if (ev.shielded) sfx.shield();
}

function humanPlay(index) {
  if (busy) return;
  const ev = playCard(state, 'you', index);
  if (!ev) return;
  announce(ev); draw(state);
  afterMove();
}

function humanEndTurn() {
  if (busy || state.turn !== 'you' || state.phase !== 'battle') return;
  sfx.turn(); endTurn(state); draw(state);
  foeTurn();
}

function afterMove() {
  if (state.phase === 'won') return winScreen();
  if (state.phase === 'lost') return loseScreen();
  // Auto-pass when nothing in hand is affordable, so turns never stall.
  if (state.turn === 'you' && !state.you.hand.some((c) => c.cost <= state.you.energy)) {
    setTimeout(humanEndTurn, 650);
  }
}

function foeTurn() {
  busy = true;
  const step = () => {
    if (state.phase !== 'battle') { busy = false; return afterMove(); }
    const index = chooseCard(state);
    if (index < 0) {
      endTurn(state); busy = false; sfx.turn(); draw(state); return afterMove();
    }
    const ev = playCard(state, 'foe', index);
    if (ev) announce(ev);
    draw(state);
    if (state.phase !== 'battle') { busy = false; return afterMove(); }
    setTimeout(step, 820);
  };
  setTimeout(step, 700);
}

function startLevel(level) {
  const keepScore = state.score;
  state = newDuel(level, seed + level * 31);
  state.score = keepScore;
  state.phase = 'battle';
  dealtIds = new Set([...state.you.hand, ...state.foe.hand].map((c) => c.id));
  hideOverlay(); sfx.draw(); draw(state);
}

function titleScreen() {
  state.phase = 'title'; draw(state);
  const suits = Object.values(SUITS)
    .map((s) => `<span style="color:${s.color}">${s.glyph}</span>`).join('');
  const o = showOverlay(`<div class="panel">
    <div class="suit-row">${suits}</div>
    <h1>Lentera Duel</h1>
    <p class="sub">A lantern-lit card duel. Outplay five keepers of the night market —
    read the glowing Lantern suit, spend your energy wisely, and strike with resonance.</p>
    <div class="rules">
      <div class="rule"><b>🃏</b>Play cards from your hand. Cost is the gold orb, power the big number.</div>
      <div class="rule"><b>✦</b>Cards matching the Lantern suit gain <b style="display:inline;font-size:16px">+2 power</b>. It changes each round!</div>
      <div class="rule"><b>⛨</b>Shield soaks damage — pierce cards slip past it. First to 0 ♥ falls.</div>
    </div>
    <button class="big-btn" id="start" type="button">🏮 Light the Lanterns — Play</button>
    <p class="sub" style="font-size:15px;margin-top:14px">Mouse, touch, or keys 1–5 · Space ends your turn</p>
  </div>`);
  o.querySelector('#start').addEventListener('click', () => { sfx.click(); startLevel(0); });
}

function winScreen() {
  sfx.win(); confetti(); draw(state);
  const last = state.level >= LEVELS.length - 1;
  const o = showOverlay(`<div class="panel">
    <div class="suit-row">🏮✦🏮</div>
    <h2>${last ? 'Grand Champion!' : 'Victory!'}</h2>
    <p class="sub">${state.foe.name} bows as their lantern dims.<br>
    Level ${state.level + 1} cleared · Score <b>${state.score}</b> · You kept ${Math.max(0, state.you.hp)} ♥</p>
    <button class="big-btn" id="next" type="button">${last ? '↻ Play Again' : `➜ Face ${LEVELS[state.level + 1].foe}`}</button>
  </div>`);
  o.querySelector('#next').addEventListener('click', () => {
    sfx.click(); if (last) { state.score = 0; startLevel(0); } else startLevel(state.level + 1);
  });
}

function loseScreen() {
  sfx.lose(); draw(state);
  const o = showOverlay(`<div class="panel">
    <div class="suit-row">🌑</div>
    <h2>Your Lantern Fades…</h2>
    <p class="sub">${state.foe.name} wins this duel in round ${state.round}.<br>
    Final score <b>${state.score}</b>. Watch the Lantern suit and guard before the big hits land.</p>
    <button class="big-btn" id="retry" type="button">↻ Relight &amp; Retry Level ${state.level + 1}</button>
  </div>`);
  o.querySelector('#retry').addEventListener('click', () => { sfx.click(); startLevel(state.level); });
}

document.addEventListener('keydown', (e) => {
  if (state.phase !== 'battle' || busy) {
    if ((e.key === 'Enter' || e.key === ' ') && state.phase !== 'battle') {
      document.querySelector('#overlay .big-btn')?.click();
    }
    return;
  }
  if (e.key === ' ') { e.preventDefault(); humanEndTurn(); }
  const n = Number(e.key);
  if (n >= 1 && n <= state.you.hand.length) humanPlay(n - 1);
});

// ---- deterministic screenshot scenes -------------------------------------
function stageShot() {
  if (shot === 'title') { state = newDuel(0, seed); return titleScreen(); }
  if (shot === 'battle') {
    state = newDuel(1, seed); state.phase = 'battle'; state.round = 3;
    state.you.hp = 19; state.you.shield = 4; state.foe.hp = 17; state.foe.shield = 6;
    state.you.energy = 4; state.you.maxEnergy = 5; state.score = 640;
    // Guarantee a resonant card in hand so the +2 glow shows.
    const idx = state.you.deck.findIndex((c) => c.suit === state.lantern && c.cost <= 3);
    if (idx >= 0) [state.you.hand[0], state.you.deck[idx]] = [state.you.deck[idx], state.you.hand[0]];
    const foeCard = state.foe.hand.findIndex((c) => c.cost <= 3 && c.kind === 'strike');
    if (foeCard >= 0) { state.foe.energy = 3; state.turn = 'foe'; const ev = playCard(state, 'foe', foeCard); state.turn = 'you'; if (ev) state.lastPlayed = ev; }
    state.you.hp = 19; state.you.shield = 4; state.foe.hp = 17; state.foe.shield = 6; if (state.foe.hand.length < 5 && state.foe.deck.length) state.foe.hand.push(state.foe.deck.pop());
    state.log = [`${state.foe.name} played ${state.lastPlayed?.card.name ?? 'a card'}`,
                 'You played Lantern Flare ✦ resonance!', 'The lantern shifts suit…'];
    return draw(state);
  }
  if (shot === 'win') {
    state = newDuel(2, seed); state.phase = 'won'; state.winner = 'you';
    state.foe.hp = 0; state.you.hp = 14; state.score = 2380; state.round = 6;
    return winScreen();
  }
  if (shot === 'loss') {
    state = newDuel(3, seed); state.phase = 'lost'; state.winner = 'foe';
    state.you.hp = 0; state.foe.hp = 9; state.score = 1150; state.round = 7;
    return loseScreen();
  }
  titleScreen();
}
stageShot();
