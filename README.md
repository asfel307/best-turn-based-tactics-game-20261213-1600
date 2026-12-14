# Emberfall Banner

[![make.fun](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/asfel307/best-turn-based-tactics-game-20261213-1600/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/asfel307/best-turn-based-tactics-game-20261213-1600/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard)

A complete original turn-based tactics game in plain HTML canvas and
classic JavaScript. No network, no external assets, no build step: it
plays offline from static files with mouse and keyboard.

Lead five heroes, Knight Alden (your lord), Lancer Mira, Archer Bram,
Mage Sera and Cleric Lina, against the Warlord's force of six raiders
plus the boss Warlord holding his fort. Win Stage 1, Emberford
Crossing, to unlock Stage 2, The Ashen Ford, with a new map and
stronger enemies. You lose if every hero falls, or if Alden dies.

## How to play

Open `game/index.html` in a browser, or run `node serve.ts` and visit
http://localhost:8080/.

- Click a blue hero to select it. Blue tiles are its move range
  (pathfinding respects terrain cost and blocking), red tiles are its
  attack range. The white dots preview the walking path.
- Click a blue tile to move, or click the hero itself to stay. Then
  click a red foe to attack, use an ability, or press Wait.
- Hovering a foe in range opens the damage preview: hit %, damage,
  counter damage, and HP before/after bars for both sides. Defenders
  counterattack when you stand inside their weapon range, and misses
  explain themselves in the combat log (for example forest evade).
- Press END TURN (or E) when every hero has acted; the enemy phase
  then plays out unit by unit. The initiative sidebar shows acting
  order with the current unit highlighted.

Keyboard: arrows/WASD move the cursor, Enter/Space confirm (Enter with
no hero selected ends the turn), Esc cancels, Tab cycles heroes, E
ends the turn, H shows help, M mutes the WebAudio bleeps.

## Features

- 10x8 grid battlefield with five terrain types: plains, forest
  (+2 DEF, 20% evade, move cost 2), hills (+1 DEF, 10% evade, archers
  get +1 range), water (impassable) and fort (+3 DEF, 15% evade,
  heals 4 HP per turn).
- Five hero classes with distinct canvas-drawn silhouettes, class
  badges, name plates and HP bars: sword Knight (tank, lord), spear
  Lancer (reach 2), bow Archer (range 2-3), staff Mage, cross Cleric.
- Three abilities with cooldowns shown in the HUD: Mage Fireball
  (cross-shaped area blast), Cleric Heal (+12 HP), Knight Shield Wall
  (+3 DEF to adjacent allies).
- Enemy AI that advances on the nearest hero, strikes the weakest
  hero in reach, uses terrain, and a boss Warlord who holds his fort
  until a hero comes within 4 tiles.
- Full HUD: stage, turn count and phase, objective, initiative turn
  order, selected unit stats, terrain legend and a combat log.
- Title screen, player/enemy phase banners, victory and defeat
  screens with battle stats and restart, two stages with unlock.
- Deterministic screenshot states via `?shot=cover`, `?shot=battle`,
  `?shot=preview` and `?shot=victory` (see `shots.json`).

## Source layout

`game/src/` is split by job: `config-units.js` (state and rosters),
`map-terrain.js` (stages and terrain), `pathfinding-move-range.js`
(move and attack ranges), `combat-damage-preview.js` (hit chance,
damage preview, counterattacks), `abilities.js` (Fireball, Heal,
Shield Wall), `enemy-ai.js`, `render-board.js`, `render-units.js`,
`hud-turn-order.js`, `sound.js`, `shots.js` and `main.js` (input and
game flow). `main.ts` packages `game/` and `screenshots/` into the
output directory and writes `dossier.json`; `serve.ts` is a small
static server for local play.

## License

MIT, see `LICENSE`.
