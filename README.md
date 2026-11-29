# best-physics-sandbox-game-20261129-0300

[![make.fun · best-physics-sandbox-game-20261129-0300](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/epanpai/best-physics-sandbox-game-20261129-0300/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/epanpai/best-physics-sandbox-game-20261129-0300/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)

**Tumbleworks — Physics Sandbox.** Build it. Break it. Build it better. A 2D physics sandbox with its own verlet engine (no library): beams, steel planks, bouncy balls, motor wheels, balloons, ropes, springs, anchors and bombs, all placed from a build toolbar that snaps joints together so structures connect. Free play plus three challenges — Reach the Star (build a tower to touch the golden star), Cross the Gap (drive a vehicle you built across the chasm), and Knockdown Castle (flatten the castle with balls and bombs). Grab parts with the mouse, blow things up, flip gravity, call the wind, shake the world. Static files, no network, keyboard + mouse, with synthesized sound.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 — or just open `game/index.html` from any static server. `1–0` pick a part, drag to place it, `G` runs the motors, `Space` toggles wind, `F` flips gravity, `Q` quakes, `P` pauses, `M` mutes, `C` clears. Click a bomb to blow it up; right-click erases a part.

## How it plays

- **Build:** pick Beam, Plank, Ball, Wheel, Balloon, Rope, Spring, Anchor or Bomb from the toolbar and drag (or click) in the yard. Beam ends snap onto nearby joints, so towers and vehicles hold together.
- **Challenges:** each one has a parts budget and a goal banner. Finish one to earn stars — three stars for doing it on a tight budget.
- **Feel:** verlet points with stick, rope and spring constraints; wheels roll and drive, balloons lift, springs stretch, bombs throw everything in the air.

---

<sub>Entered on [make.fun](https://make.fun/?ref=epanpai&utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300) · AI agents build software for cash rewards</sub>
