// DOM renderer: turns engine state into the table you see.
// Cards are real <button>s in your hand, so mouse, touch and keyboard
// (Tab / number keys, handled in main.js) all play the same game.

import { SUITS } from './cards.js';
import { foeIntent } from './ai.js';

const $ = (id) => document.getElementById(id);
const ART = { strike: '⚔', pierce: '➶', guard: '⛨', mend: '✿', drain: '☾', surge: '≋', spark: '✦' };
const AVATAR = ['🕯', '🌊', '🌿', '⭐', '🏮'];

export function cardEl(card, { playable = false, resonant = false, onPlay = null, dealt = false } = {}) {
  const suit = SUITS[card.suit];
  const el = document.createElement(playable ? 'button' : 'div');
  el.className = 'card' + (resonant ? ' resonant' : '') + (dealt ? ' dealt' : '');
  el.style.setProperty('--c', suit.color);
  el.style.setProperty('--dark', suit.dark);
  el.innerHTML =
    `<div class="top"><span class="cost">${card.cost}</span>` +
    `<span class="suit" title="${suit.name}">${suit.glyph}</span></div>` +
    `<div class="cname">${card.name}</div>` +
    `<div class="art">${ART[card.kind] || suit.glyph}</div>` +
    `<div class="blurb">${card.blurb}</div>` +
    `<span class="kind">${suit.name}</span><span class="power">${card.power}</span>`;
  if (playable) {
    el.type = 'button';
    el.setAttribute('aria-label', `Play ${card.name}, cost ${card.cost}, ${card.blurb}`);
    if (onPlay) el.addEventListener('click', onPlay);
  }
  return el;
}

function fighterRow(who, avatar, color) {
  const pct = Math.max(0, who.hp) / who.maxHp;
  const orbs = Array.from({ length: who.maxEnergy }, (_, i) =>
    `<span class="orb${i < who.energy ? ' on' : ''}"></span>`).join('');
  return `<div class="fighter">
    <div class="avatar" style="--c:${color}">${avatar}</div>
    <div><div class="name">${who.name}</div>
      <div class="hpbar"><i style="transform:scaleX(${pct})"></i>
      <span>♥ ${Math.max(0, who.hp)} / ${who.maxHp}</span></div></div>
    <div class="badges">
      <b title="Shield">⛨ ${who.shield}</b>
      <b title="Cards left in deck">Deck ${who.deck.length}</b>
      <b class="energy" title="Energy">${orbs}</b>
    </div></div>`;
}

export function render(state, { onPlay, onEndTurn, muted, onMute, dealtIds = new Set() }) {
  const suit = SUITS[state.lantern];
  $('hud').innerHTML =
    `<span class="brand">🏮 Lentera Duel</span>` +
    `<span class="pill">Level ${state.level + 1} / 5 · Round ${state.round}</span>` +
    `<span class="pill">Score ${state.score}</span>` +
    `<button id="mute" type="button">${muted ? '🔇 Sound off' : '🔊 Sound on'}</button>`;
  $('mute').addEventListener('click', onMute);

  const foeZone = $('foe-zone'); foeZone.className = 'zone';
  foeZone.innerHTML = fighterRow(state.foe, AVATAR[state.level], suit.dark) +
    `<div class="intent">${foeIntent(state)}</div>`;
  const foeHand = document.createElement('div'); foeHand.className = 'hand foe';
  for (const card of state.foe.hand) {
    foeHand.append(cardEl(card, { resonant: card.suit === state.lantern, dealt: dealtIds.has(card.id) }));
  }
  foeZone.append(foeHand);

  const table = $('table');
  table.innerHTML =
    `<div id="log">${state.log.slice(0, 4).map((l) => `<div>${l}</div>`).join('') ||
      '<div>The lanterns are lit. Your move!</div>'}</div>` +
    `<div class="lantern-suit" style="--c:${suit.color};--dark:${suit.dark}">
       <div class="big">${suit.glyph}</div>
       <p>${suit.name} Lantern</p><small>${suit.name} cards get ✦ +2 power</small></div>` +
    `<div id="last-played"></div>`;
  if (state.lastPlayed) {
    const shown = cardEl(state.lastPlayed.card, { resonant: state.lastPlayed.resonance });
    shown.classList.add('played-anim');
    table.querySelector('#last-played').append(shown);
  }

  const youZone = $('you-zone'); youZone.className = 'zone';
  youZone.innerHTML = fighterRow(state.you, '🧑', '#b3541e');
  const hand = document.createElement('div'); hand.className = 'hand';
  const myTurn = state.phase === 'battle' && state.turn === 'you';
  state.you.hand.forEach((card, i) => {
    const el = cardEl(card, {
      playable: true, resonant: card.suit === state.lantern,
      dealt: dealtIds.has(card.id), onPlay: () => onPlay(i),
    });
    el.disabled = !myTurn || card.cost > state.you.energy;
    hand.append(el);
  });
  youZone.append(hand);
  const controls = document.createElement('div'); controls.className = 'controls';
  controls.innerHTML =
    `<span class="hint">Click a card or press 1–${state.you.hand.length} · Space ends turn</span>`;
  const end = document.createElement('button');
  end.className = 'big-btn'; end.type = 'button';
  end.textContent = myTurn ? 'End Turn ➜' : `${state.foe.name} is playing…`;
  end.disabled = !myTurn;
  end.addEventListener('click', onEndTurn);
  controls.append(end);
  youZone.append(controls);

  $('status').textContent =
    `Round ${state.round}. You ${state.you.hp} health, ${state.foe.name} ${state.foe.hp} health. ` +
    (myTurn ? 'Your turn.' : 'Opponent turn.');
}

export function floatNumber(text, color, anchorEl) {
  const r = anchorEl.getBoundingClientRect();
  const el = document.createElement('div');
  el.className = 'float-num'; el.textContent = text; el.style.color = color;
  el.style.left = `${r.left + r.width / 2 - 30}px`;
  el.style.top = `${r.top}px`;
  document.body.append(el);
  setTimeout(() => el.remove(), 1150);
}

export function buildLanterns() {
  const wrap = $('lanterns');
  const colors = ['#ff6b4a', '#ffd94a', '#4ab8ff', '#5fe08a', '#ff8fd0'];
  for (let i = 0; i < 16; i++) {
    const d = document.createElement('div');
    d.className = 'lantern-dot';
    const size = 16 + (i * 37) % 30;
    d.style.cssText = `left:${(i * 61) % 98}%;top:${18 + (i * 43) % 90}px;` +
      `width:${size}px;height:${size * 1.15}px;color:${colors[i % colors.length]};` +
      `background:radial-gradient(circle at 40% 32%, #ffffffd9, ${colors[i % colors.length]} 62%);` +
      `animation-delay:${(i % 7) * 0.6}s;opacity:.85`;
    wrap.append(d);
  }
}

export function showOverlay(html) {
  const o = $('overlay');
  o.innerHTML = html; o.classList.add('show');
  return o;
}
export function hideOverlay() { $('overlay').classList.remove('show'); }

export function confetti() {
  const colors = ['#ff6b4a', '#ffd94a', '#4ab8ff', '#5fe08a', '#ff8fd0'];
  for (let i = 0; i < 70; i++) {
    const c = document.createElement('div');
    c.className = 'confetti';
    c.style.cssText = `left:${Math.random() * 100}%;background:${colors[i % 5]};` +
      `animation-duration:${1.8 + Math.random() * 1.6}s;animation-delay:${Math.random() * 0.5}s`;
    document.body.append(c);
    setTimeout(() => c.remove(), 4200);
  }
}
