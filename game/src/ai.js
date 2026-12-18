// The opponent's brain: readable, counterable choices.
// Skill scales how often it picks the best line instead of a random
// affordable card, so early foes feel clumsy and the Grand Lantern
// hunts lethal, guards when you are ahead, and saves heals.

export function chooseCard(state, rng = Math.random) {
  const foe = state.foe, you = state.you;
  const options = foe.hand
    .map((card, index) => ({ card, index, value: valueOf(state, card) }))
    .filter((o) => o.card.cost <= foe.energy);
  if (options.length === 0) return -1;
  options.sort((a, b) => b.value - a.value);
  if (options[0].value <= 0) return -1; // nothing worth playing: pass
  if (rng() < state.skill) return options[0].index;
  return options[Math.floor(rng() * options.length)].index;
}

function valueOf(state, card) {
  const foe = state.foe, you = state.you;
  const power = card.power + (card.suit === state.lantern ? 2 : 0);
  const missing = foe.maxHp - foe.hp;
  switch (card.kind) {
    case 'strike': return power + (power - you.shield >= you.hp ? 100 : 0);
    case 'pierce': return power + 1.5 + (power >= you.hp ? 100 : 0);
    case 'surge': return power + 1;
    case 'drain': return power + Math.min(missing, Math.ceil(power / 2)) * 0.8;
    case 'guard': return foe.shield >= 8 ? power * 0.3 : power * 0.85;
    case 'mend': return missing <= 2 ? 0 : Math.min(missing, power) * 0.9;
    case 'spark': return foe.hand.some((c) => c.cost === foe.energy + 1) ? 3 : 0.5;
    default: return power;
  }
}

// One-line tell shown above the foe's hand, so its plan can be read.
export function foeIntent(state) {
  const foe = state.foe;
  if (state.turn !== 'foe') return `${foe.name} is watching your hand…`;
  const best = foe.hand.filter((c) => c.cost <= foe.energy)
    .sort((a, b) => b.power - a.power)[0];
  if (!best) return `${foe.name} has nothing to play.`;
  if (best.kind === 'mend' || best.kind === 'guard') return `${foe.name} reaches for shelter…`;
  return `${foe.name} winds up a ${best.power + (best.suit === state.lantern ? 2 : 0)}-power hit…`;
}
