# Lentera Duel 🏮

[![make.fun competition](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/4carakter/best-card-game-20261218/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/4carakter/best-card-game-20261218/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

A lantern-lit card duel for the [make.fun Best Card Game bounty](https://make.fun/bounty/best-card-game-20261218-0000).

Outplay five keepers of the night market. Each round a glowing **Lantern suit**
(Ember ▲, Tide ◆, Thorn ●, Star ★) empowers matching cards with **+2 resonance** —
read the lantern, spend your energy, guard before the big hits land, and pierce
through shields. The opponent's hand and intent are always visible, so every
loss teaches you something.

## Play

Open `game/index.html` in a desktop browser (no network, no build step), or:

```sh
node serve.ts   # then open http://localhost:8080
```

- **Mouse / touch:** click a card to play it, click *End Turn* to pass.
- **Keyboard:** `1`–`5` play a card, `Space` ends your turn, `Enter` confirms.
- Win a duel to climb to the next keeper; beat the Grand Lantern to finish.
- Sound is synthesized live with WebAudio — toggle it in the top corner.

## Structure

| File | Job |
| --- | --- |
| `game/src/cards.js` | Suits, the 20-card catalogue, seeded deck building |
| `game/src/engine.js` | Pure duel rules: turns, resonance, shield, fatigue |
| `game/src/ai.js` | Opponent choices and its readable intent line |
| `game/src/render.js` | DOM table, cards, HUD, overlays, confetti |
| `game/src/audio.js` | WebAudio synth sound effects |
| `game/src/main.js` | Controller, screens, deterministic `?shot=` scenes |
| `main.ts` | Hands `game/` + `screenshots/` in via `vendor/makefun-game.ts` |

Deterministic scenes for screenshots: `?shot=title|battle|win|loss&seed=7`.

## License

MIT — see [LICENSE](LICENSE).
