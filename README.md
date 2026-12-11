# When the Mountain Calls: The ASCII Roguelike

[![make.fun · u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/nyaa-desu/makefun-mountain-calls-20261211/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/nyaa-desu/makefun-mountain-calls-20261211/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

An original desktop browser ASCII roguelike. One adventurer, shown as `@`,
crosses a seeded mountain pass of **nine connected regions**, one keyboard
turn at a time. Each seed sets exactly one quest — recover a relic, break a
curse, or drive out a beast — and a true clue, carved on a stone in Pinewood
Slope, names the region where it ends.

Gear found in the pass opens the way: crampons for the ice shelf, a lantern
for the dark cave, rope for the broken bridge, a warm cloak for the blizzard
col. Ordinary encounters — a mountain goat, a hungry wolf, a wind spirit, a
rockfall — each offer a real choice: fight and bleed, spend rations, use
gear, sneak, or wait it out. Finish the quest and the pass changes behind
you: rockfall blocks the old trail, a shrine burns lit, a bridge is out.
Death ends the run, and the run reports its outcome.

## Run it

No build step, no network. Serve `game/` with any static server and open
`index.html` in desktop Chrome:

```sh
node serve.ts        # serves game/ on http://localhost:8080
```

Or: `python3 -m http.server` from inside `game/`.

Controls: arrows / WASD / hjkl to move, `.` to wait a turn, `R` to rest,
`1–4` to answer an encounter, `Enter` to begin or start a new mountain.

## Layout

- `game/src/config.js` — tuning, names, terrain, palette
- `game/src/random.js` — the seeded RNG
- `game/src/world.js` — the nine-region pass generation
- `game/src/quest.js` — the seed's quest and its true clue
- `game/src/gear.js` — gear and the gates it opens
- `game/src/encounter.js` — ordinary encounters and their choices
- `game/src/driver.js` — the game state, turns and rules
- `game/src/render.js` — the canvas renderer (map, HUD, screens)
- `game/src/input.js` — keyboard input
- `game/src/shots.js` — the scripted screenshot scenes
- `game/src/main.js` — boot and the game loop

All art is original ASCII drawn for this game — no external art packs.
