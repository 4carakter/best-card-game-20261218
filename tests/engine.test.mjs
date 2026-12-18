// Engine sanity tests: node tests/engine.test.mjs
import assert from 'node:assert';
import { newDuel, playCard, endTurn } from '../game/src/engine.js';
import { chooseCard } from '../game/src/ai.js';

// Setup: full hands, energy ready, deterministic per seed.
const a = newDuel(0, 42), b = newDuel(0, 42);
assert.equal(a.you.hand.length, 5);
assert.equal(a.foe.hand.length, 5);
assert.deepEqual(a.you.hand.map((c) => c.name), b.you.hand.map((c) => c.name));

// Illegal plays are refused: wrong phase, unaffordable, bad index.
assert.equal(playCard(a, 'you', 0), null);
a.phase = 'battle';
a.you.energy = 0;
const pricey = a.you.hand.findIndex((c) => c.cost > 0);
assert.equal(playCard(a, 'you', pricey), null);
assert.equal(playCard(a, 'you', 99), null);

// Resonance adds +2 and shield absorbs before health.
const s = newDuel(1, 7); s.phase = 'battle';
s.foe.shield = 3;
const strike = s.you.hand.findIndex((c) => c.kind === 'strike' && c.cost <= s.you.energy);
assert.ok(strike >= 0);
const card = s.you.hand[strike];
s.lantern = card.suit;
const hpBefore = s.foe.hp;
const ev = playCard(s, 'you', strike);
assert.equal(ev.resonance, true);
assert.equal(ev.power, card.power + 2);
assert.equal(s.foe.hp, hpBefore - Math.max(0, ev.power - 3));

// Full greedy-vs-AI games always terminate with a winner.
for (let level = 0; level < 5; level++) {
  for (let seed = 1; seed <= 40; seed++) {
    const g = newDuel(level, seed); g.phase = 'battle';
    let guard = 0;
    while (g.phase === 'battle' && guard++ < 400) {
      if (g.turn === 'foe') {
        const i = chooseCard(g, () => 0.5);
        if (i < 0) endTurn(g); else playCard(g, 'foe', i);
      } else {
        const i = g.you.hand.findIndex((c) => c.cost <= g.you.energy);
        if (i < 0) endTurn(g); else playCard(g, 'you', i);
      }
    }
    assert.ok(g.phase === 'won' || g.phase === 'lost', `level ${level} seed ${seed}`);
  }
}
console.log('engine tests: all passed');
