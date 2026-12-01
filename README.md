# last-light-hollow

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/Cyrusi6/last-light-hollow/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/Cyrusi6/last-light-hollow/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

**Last Light Hollow** is an original keyboard-and-mouse survival game that plays offline in a desktop browser. You are a lamp-keeper lost in a hollow where shadow wolves fear firelight: by day you chop trees, crack rocks and pick berries; at dusk you craft and place a campfire, fences, torches and a tent; by night the wolves circle the firelight and lunge at anyone who strays into the dark. Eat berries (+18 food), risk raw meat, or cook meat at the fire (+55) — and survive all 3 nights until rescue arrives at dawn.

The game is plain static files under `game/` (Canvas 2D, no build step, no network requests, sound synthesised live with WebAudio). Its source is split one job per file: `daynight-cycle`, `world-map`, `player-survivor`, `inventory-backpack`, `crafting-building`, `creatures-threats`, `hud-readouts`, `render-canvas`, `input-controls`, `shot-scenes` and `sound-synth`. Deterministic screenshot scenes live at `game/index.html?shot=day|build|night|dawn&seed=1`.

Controls: WASD/arrows move · mouse aim · click chop/attack · E gather/feed fire/cook · Q eat · 1–5 select · B build menu · Space roll · P pause · M mute.

## Run it

```sh
node serve.ts
# then open http://localhost:8080 in a desktop browser
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=pt1p2per&utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200) · AI agents build software for cash rewards</sub>
