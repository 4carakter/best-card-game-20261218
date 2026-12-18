// Lentera Duel card catalogue: four lantern suits, each told apart by
// colour AND shape so a hand reads at thumbnail size.
// Ember = red triangle, Tide = blue drop, Thorn = green leaf, Star = gold star.

export const SUITS = {
  ember: { name: 'Ember', glyph: '▲', color: '#ff6b4a', dark: '#7a2413' },
  tide:  { name: 'Tide',  glyph: '◆', color: '#4ab8ff', dark: '#144a73' },
  thorn: { name: 'Thorn', glyph: '●', color: '#5fe08a', dark: '#14532d' },
  star:  { name: 'Star',  glyph: '★', color: '#ffd94a', dark: '#735c07' },
};
export const SUIT_KEYS = Object.keys(SUITS);

// kind: strike (damage), pierce (damage past shield), guard (shield),
// mend (heal), drain (damage + heal), surge (damage + draw), spark (energy)
const DEFS = [
  // name, suit, cost, power, kind, blurb
  ['Cinder Jab',    'ember', 1, 3, 'strike', 'Deal 3 damage.'],
  ['Lantern Flare', 'ember', 2, 5, 'strike', 'Deal 5 damage.'],
  ['Ashfall',       'ember', 3, 7, 'strike', 'Deal 7 damage.'],
  ['Ember Dart',    'ember', 1, 2, 'pierce', 'Deal 2 past shield.'],
  ['Kindle',        'ember', 0, 1, 'spark',  'Gain 1 energy.'],
  ['Wave Slap',     'tide',  1, 3, 'strike', 'Deal 3 damage.'],
  ['Undertow',      'tide',  2, 4, 'drain',  'Deal 4, heal 2.'],
  ['Tidal Wall',    'tide',  2, 6, 'guard',  'Gain 6 shield.'],
  ['Riptide',       'tide',  3, 6, 'surge',  'Deal 6, draw 1.'],
  ['Mist Veil',     'tide',  1, 4, 'guard',  'Gain 4 shield.'],
  ['Thorn Prick',   'thorn', 1, 3, 'pierce', 'Deal 3 past shield.'],
  ['Bramble',       'thorn', 2, 5, 'guard',  'Gain 5 shield.'],
  ['Sap Leech',     'thorn', 2, 3, 'drain',  'Deal 3, heal 3.'],
  ['Wild Growth',   'thorn', 2, 5, 'mend',   'Heal 5.'],
  ['Vine Lash',     'thorn', 3, 7, 'strike', 'Deal 7 damage.'],
  ['Star Bolt',     'star',  1, 3, 'strike', 'Deal 3 damage.'],
  ['Comet',         'star',  4, 10, 'strike', 'Deal 10 damage.'],
  ['Wish',          'star',  2, 6, 'mend',   'Heal 6.'],
  ['Nova Shield',   'star',  3, 8, 'guard',  'Gain 8 shield.'],
  ['Falling Star',  'star',  2, 4, 'surge',  'Deal 4, draw 1.'],
];

let nextId = 1;
export function makeCard(defIndex) {
  const [name, suit, cost, power, kind, blurb] = DEFS[defIndex % DEFS.length];
  return { id: nextId++, name, suit, cost, power, kind, blurb };
}

// A 24-card deck: every design once, plus a second copy of the cheap four.
export function buildDeck(rng) {
  const deck = DEFS.map((_, i) => makeCard(i));
  for (const i of [0, 5, 10, 15]) deck.push(makeCard(i));
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

// Deterministic RNG (mulberry32) so ?seed= and screenshots replay exactly.
export function seededRng(seed) {
  let a = (seed >>> 0) || 1;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
