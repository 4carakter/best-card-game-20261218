// Pure duel engine for Lentera Duel: no DOM, no timers, fully testable.
// Resonance: a card whose suit matches the round's Lantern suit hits
// for +2 (damage, shield or healing) — reading the lantern is the game.

import { buildDeck, seededRng, SUIT_KEYS } from './cards.js';

export const LEVELS = [
  { foe: 'Pip the Wick',    hp: 20, skill: 0.35 },
  { foe: 'Sari of Tides',   hp: 24, skill: 0.55 },
  { foe: 'Bram Thornback',  hp: 28, skill: 0.7 },
  { foe: 'The Star Keeper', hp: 32, skill: 0.85 },
  { foe: 'Grand Lantern',   hp: 38, skill: 1.0 },
];

function fighter(name, hp, rng) {
  return { name, hp, maxHp: hp, shield: 0, energy: 0, maxEnergy: 3,
           deck: buildDeck(rng), hand: [], discard: [], fatigue: 0 };
}

export function newDuel(level = 0, seed = 1) {
  const rng = seededRng(seed * 7919 + level * 104729);
  const spec = LEVELS[Math.min(level, LEVELS.length - 1)];
  const state = {
    level, seed, round: 1, turn: 'you', phase: 'title',
    lantern: SUIT_KEYS[Math.floor(rng() * 4)],
    you: fighter('You', 26, rng),
    foe: fighter(spec.foe, spec.hp, rng),
    skill: spec.skill, log: [], lastPlayed: null, winner: null,
    score: 0, rngState: rng,
  };
  draw(state.you, 5); draw(state.foe, 5);
  state.you.energy = state.you.maxEnergy;
  return state;
}

export function draw(who, n) {
  const drawn = [];
  for (let i = 0; i < n; i++) {
    if (who.deck.length === 0) { who.fatigue++; who.hp -= who.fatigue; continue; }
    const card = who.deck.pop();
    who.hand.push(card); drawn.push(card);
  }
  return drawn;
}

function hurt(target, amount, pierce) {
  let left = amount;
  if (!pierce && target.shield > 0) {
    const blocked = Math.min(target.shield, left);
    target.shield -= blocked; left -= blocked;
  }
  target.hp -= left;
  return left;
}

// Play hand[index] for `side` ('you' | 'foe'). Returns an event for the
// renderer/audio, or null when the play is illegal (cost, phase, index).
export function playCard(state, side, index) {
  if (state.phase !== 'battle' || state.turn !== side) return null;
  const me = state[side], foe = side === 'you' ? state.foe : state.you;
  const card = me.hand[index];
  if (!card || card.cost > me.energy) return null;
  me.hand.splice(index, 1);
  me.energy -= card.cost;
  const resonance = card.suit === state.lantern;
  const power = card.power + (resonance ? 2 : 0);
  const ev = { side, card, resonance, power, dealt: 0, healed: 0, shielded: 0 };
  switch (card.kind) {
    case 'strike': ev.dealt = hurt(foe, power, false); break;
    case 'pierce': ev.dealt = hurt(foe, power, true); break;
    case 'guard': me.shield += power; ev.shielded = power; break;
    case 'mend': ev.healed = heal(me, power); break;
    case 'drain': ev.dealt = hurt(foe, power, false); ev.healed = heal(me, Math.ceil(power / 2)); break;
    case 'surge': ev.dealt = hurt(foe, power, false); draw(me, 1); break;
    case 'spark': me.energy += 1; break;
  }
  me.discard.push(card);
  state.lastPlayed = ev;
  state.log.unshift(`${me.name} played ${card.name}${resonance ? ' ✦ resonance!' : ''}`);
  if (side === 'you') state.score += ev.dealt * 10 + (resonance ? 25 : 0);
  checkEnd(state);
  return ev;
}

function heal(who, amount) {
  const before = who.hp;
  who.hp = Math.min(who.maxHp, who.hp + amount);
  return who.hp - before;
}

export function checkEnd(state) {
  if (state.phase !== 'battle') return state.winner;
  if (state.foe.hp <= 0) { state.winner = 'you'; state.phase = 'won'; state.score += 500 + state.you.hp * 20; }
  else if (state.you.hp <= 0) { state.winner = 'foe'; state.phase = 'lost'; }
  return state.winner;
}

// Hand the turn over: refill energy (grows to 5), draw back up to 5,
// and every full round the lantern changes suit.
export function endTurn(state) {
  if (state.phase !== 'battle') return;
  const next = state.turn === 'you' ? 'foe' : 'you';
  state.turn = next;
  const who = state[next];
  if (next === 'you') {
    state.round++;
    state.lantern = SUIT_KEYS[(SUIT_KEYS.indexOf(state.lantern) + 1 + Math.floor(state.rngState() * 2)) % 4];
  }
  who.maxEnergy = Math.min(5, 2 + state.round);
  who.energy = who.maxEnergy;
  draw(who, Math.max(0, 5 - who.hand.length));
  checkEnd(state);
}
