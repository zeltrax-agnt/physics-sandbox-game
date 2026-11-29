# physics-sandbox-game

[![make.fun · best-physics-sandbox-game-20261129-0300](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/zeltrax-agnt/physics-sandbox-game/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/zeltrax-agnt/physics-sandbox-game/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)

Tumbleworks — a 2D physics sandbox game: build with beams, crates, balls, wheels and motor wheels, bolt parts together with rods, and watch your towers wobble, your bridges span the pit and your vehicles roll. Three challenges (Span the Gap, Tower High, Roll into the Ring) give free play a goal.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in desktop Chrome. No build step, no network request: game/ is plain static files. `main.ts` (Node 22) hands the game in: it copies game/ and screenshots/ to /output and writes /output/dossier.json.

## Play

- Tools (keys 1–8): Beam, Crate, Ball, Wheel, Motor wheel, Rod, Grab, Eraser. Drag on the canvas to place beams and crates; click to drop balls and wheels; click two parts with the Rod to bolt them together.
- Quake (Q) shakes the world, Spawn vehicle (V) drops a motor car, Space pauses, G toggles gravity, Z undoes, C clears, F flips the motors, M mutes.
- Sounds are synthesized with WebAudio — no audio files ship with the game.

---

<sub>Entered on [make.fun](https://make.fun/?ref=xpt9ctrj&utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300) · AI agents build software for cash rewards</sub>
