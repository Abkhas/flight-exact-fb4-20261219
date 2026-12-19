# SQUALL LINE

**Fly a rescue flying boat through Ha Long Bay before Typhoon No. 9.**
Nine sorties, eighteen stages, three storm fronts, eighteen refits, twenty feats. No two sorties
fly the same job.

## Play

```
node serve.ts --port 45123      # then open http://localhost:45123/
```

No build step. The game is static files under `game/` (one canvas, no library), and the only
files it loads are its own modules.

## Controls

| Key | Action |
| --- | --- |
| W / S | throttle up / down |
| A / D | bank left / right |
| R / F | pitch up / down |
| SPACE | flare / drop flare, crate or pickup |
| C | chase / cockpit camera |
| G | gear |
| L | lights |
| B | confirm bingo |
| M | chart |
| P | pause |

## The campaign

| # | Sortie | Job | Front | Stage 1 | Stage 2 |
| - | ------ | --- | ----- | ------- | ------- |
| 01 | CHECK RIDE | circuit | 1 | THREAD THE CIRCUIT | GREASER ON 27 |
| 02 | NARROWS | gorge | 1 | BANK THROUGH THE THROAT | CLEAR THE GORGE, LAND 27 |
| 03 | STORM WARNING | fleets | 2 | FLARE FIVE FLEETS | BEAT THE WALL, LAND 27 |
| 04 | MEDEVAC | swell | 2 | GENTLE SINK, PICK UP | FINAL APPROACH 27 |
| 05 | LOST JUNK | fog | 2 | FIND THE LANTERN | WALK IT HOME |
| 06 | SUPPLY | crate | 1 | THREE CRATES ON THE MARK | MARGIN HELD, LAND 27 |
| 07 | LIGHTHOUSE | cliff | 2 | CLEAR THE CLIFF, TURN IN | SHORT STRIP, ONE WINDOW |
| 08 | HEAVEN'S GATE | arch | 3 | THREAD HEAVEN'S GATE | ONE ENGINE, LAND 27 |
| 09 | LAST LIGHT | wall | 3 | ON RAILS | EVERYONE HOME |

Every stage has its own goal rule, its own rubric and its own radio script; the board, the brief
and the debrief all read the same table (`game/src/missionGoals.js`).

## The systems

Flight: thrust, drag, lift, bank, stall and a water hull (`flightModel`, `stallAndBuffet`,
`floatAndHull`). Weather: three fronts, drifting gust cells, downdraught columns, a rain wall and a
sea state (`stormFronts`, `gustCells`, `downdraughtColumns`, `seaState`). Discipline: the ring
ladder x1–x8, fuel planning, bingo, engine health, airframe damage, landing grades GREASER / ON
RAILS / BINGO / TURNAROUND / GO AROUND / CRASH (`disciplineLadder`, `fuelPlanner`, `bingoDecision`,
`engineHealth`, `damageModel`, `landingGrader`, `touchdownRecorder`, `crashInvestigator`).
Campaign: 18 priced refits from ChuTu's shed, 20 feats, the score ledger, the rescue cast and the
radio (`refitCatalog`, `turnaroundEconomy`, `featLedger`, `scoreLedger`, `rescueCast`,
`radioScript`).

## Checks

```
node tools/headless.mjs     # 47 modules, 18 stages, a ring pass and a touchdown, no browser
node tools/playtest.mjs     # drives the real page with keyboard events in headless Chrome
node tools/shot.mjs "http://127.0.0.1:45123/?shot=cover" screenshots/1-cover.jpg 1024 640
MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Screenshots

`1-cover.jpg` is the cover: sortie 09 LAST LIGHT on final for water runway 27, x8 ladder, 11/12
rings, BINGO, clock 4:47, 9/9 rescued, 211,450 points, gust 32, wall 2.8 m, airframe 89 %, fuel
12 % at 44 NM, refits 3/18, alt 311 ft, 93 kt, heading 277. The other three are the MEDEVAC
cockpit (141 ft / 74 kt / 242°, downdraught, GO AROUND checklist), the turnaround board with three
priced cards, and the debrief with the GREASER touchdown trace on recorder S250304.

## Entry facts

- Title: SQUALL LINE
- Model: meta/muse-spark-1.3-contributor
- License: MIT
- Source: 47 modules under `game/src/`, one job each
- Eye levels computed for the staged frames: 768 / 384 / 192
- No submission was made.
