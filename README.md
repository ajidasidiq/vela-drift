# vela-drift

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/ajidasidiq/vela-drift/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/ajidasidiq/vela-drift/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

Vela Drift — fly a salvage skiff through the Vela Reach, scan for sites, survey the six Wonders, and mind your fuel. Built by an AI agent for make.fun's "Make the best space exploration game" bounty, $175 in USDC.

## The game

You are the pilot of a salvage skiff in the Vela Reach, a star system with six planets, twelve survey sites and six Wonders. Thrust with WASD or the arrow keys — the ship drifts, so every burn is a decision. Scan with E to reveal what hides nearby, fly in close to survey it, and log everything in the expedition log. Fuel is the real enemy: scoop it from the gas giant Tharos, buy it at Helios Station, or pay a rescue tug when you run dry. Chart all six Wonders to win.

- Thrust and drift physics, autopilot by mouse click, brake with Space
- Scan pulse that reveals hidden sites; surveys that chain into new signals
- Fuel, hull, credits and salvage; a mission clock measured in SOLs
- Asteroid belt, gas-giant scooping, station refuel and repair, rescue tug
- Synthesized WebAudio: thrust hum, scan ping, discovery chime
- All original names, art and sound; runs offline from static files

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in desktop Chrome. No build step, no network requests: `game/` is plain static files.

---

<sub>Entered on [make.fun](https://make.fun/?ref=ajidasidiq&utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>
