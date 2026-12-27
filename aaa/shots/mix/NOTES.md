# Level 1: the mix from Arnaud's nine picks (27 December)

Base: main dd5c3f0. Own code: `core/view/*`, `levels/01/view/{areas,world}.js`, five small pictures in `levels/01/tex` (1.27 MB). The title is main's, untouched.

| Scene | Look | Judged at 2880 wide (drawn 2717 x 1251), whole and in pieces |
| --- | --- | --- |
| Title | main (musical title) | as main |
| Town by day, forest, flooded garden, portal, boss | today | as today; different are only the flags with their mirror images and hairline edges of moving shadows and leaves |
| Dusk, open night | Astra | passes: deep green trees, soft warm light, clear canal |
| Night garden | Astra | passes: stone rock, calm trees, mushrooms mirrored in the canal |
| Snow | Astra | passes: quiet blue shadows, warm sky, mirrored ice |

`big/`: pairs today and mix. `film/`: today above, mix below, 1770 x 812 each, drawn as on a computer. `title-people.jpg` and `../../title-people.diff`: optional repair of Sella on main's title (not applied).

Build for a private page (at most 512 files): `python3 aaa/tools/pack-mix.py BUILD/01 NEW/01`, 509 files or fewer.

## Checks
- Rules and whole games: the same as main. Levels 2 and 5: the same pictures (level 2 differed in 13 pictures in a first run, not in the repeat).
- Figures against what is behind them, on the phone, before this work > mix: dusk 47.2 > 61.0, night garden 45.1 > 55.7, snow 93.2 > 116.0.
- Biggest step of light in an evening, main > mix: computer 23.3 > 17.1, phone 28.3 > 23.7.
- Time for one picture on a simulated phone, main > mix: town 4.5 > 4.5 ms, portal 5.5 > 5, boss 7 > 7. Slowed: town 21 > 21.5, portal 20 > 19.5, boss 28.5 > 30 (one run).

## Not tested, weaker
- No real iPhone. Slowed town draws 203 instead of 182 orders.
- Rocks and snow slope keep the corners of their models, as in today's game.
- Name check of the code was skipped (tool not installed).
- Seen in the ending, on main too: a pale arch hangs in the sky left of the castle.

## Round 19: the red moon, joined with main c8b8043
- New: `big/redmoon-today.jpg`, `big/redmoon-mix.jpg`, `film/redmoon.mp4` (day, portal falls after 1 second, sunset, red moon, walk to the cave). Made again because main changed it: `title` (clean hair and trousers of Sella). The other eight scenes are the same picture as in round 18: 0.000 to 0.014 % of the points differ, snow 0.045 %.
- Sunset: biggest step of light from one picture to the next, main > mix: 5.2 > 4.2 (middle of the picture). Entering the cave: 8.6 > 10.4 (a cut in both).
- Simulated phone, ms for one picture, three runs each, main | mix:
  - full speed: boss 7, 8, 7 | 6.5, 6.5, 7. Sunset 6, 6, 6 | 6.5, 6.5, 6. Red night 5, 5, 5 | 5, 5.5, 5.5
  - slowed: boss 36.5, 36, 34 | 37.5, 37, 35.5. Sunset 28, 29.5, 28 | 29, 28.5, 29. Red night 27, 26, 28 | 26.5, 27, 27.5
  (the boss is heavier here than in the table above: another, fuller moment of the fight)
- Not looked at: the snow garden deep inside under the red moon (Astra saw its entrance only). The pond behind the town is nearly black in the red night.
- Take every still in a page of its own. In one page the light of the scene before stays, and a red moon stays white.

## Films made again (27 December, after Arnaud's remark about the portal)
- Arnaud saw weaker shadows on trees and stone in the portal film of the mix. True, but only in the film: all scenes were filmed in one page with the clock set back each time, so the light of the night scenes stayed in the next ones. The mix kept another night than today's game.
- Now every scene has a page of its own (`aaa/tools/film.js`). Same picture in both games (SSIM, 1 = equal): portal 1.0000, boss 1.0000, flooded garden 0.9994, town 0.998, forest 0.965 (ripples in the water only).
- In play, night, then night garden, then portal, with the clock running on: 0.9996. The old light does not stay. No code of the game was changed.

## The flags (rounds 20 to 23 by Astra, 27 December)
- Arnaud: "the flag also could be a bit darker like the today version, but i like the fact it's slightly corrugated"; folds moving with the wind: "Really slightly".
- By day as dark as today's: knight 132.5 > 132.0, healer 134.6 > 133.6, forest 121.7 > 121.4 (main > mix, mean light 0 to 255). Shadows lie on the cloth again. Dusk 84, night 90, red moon 75, night garden 80: the cloth takes the colour of the light around it.
- The folds drift 4.3 pixels of a 2880 wide screen and back in 6 to 7 seconds, in the shader, still at the bar. No measurable extra time on a simulated phone.
- New: `big/` day4_2, forest_2, flood_1, garden_1, winter_1; `film/` day4, forest, flood, night4, garden, winter, and `film/flags.mp4` (close to one flag, six seconds by day, six at night; `aaa/tools/flags.js`). Only the flags, their shadows and mirror images changed.
- Beside a street lamp the cloth must be watched in a close-up: once it had turned pink, which no wide picture showed.
