# Elevenfold

A browser game in 12 levels. What all levels share is in `core/`, what makes a level itself is in `levels/NN/`. A change in `core/` reaches every level at the next build.

    node tools/build.js 01       # puts level 1 together in build/01; "all" does every level
    npx serve build/01           # any web server will do
    node tools/build.js 02 --copy  # real files instead of links, for publishing

| folder | what is in it |
|---|---|
| `core/` | the rules (economy, city, waves, the Eye, travel portals, catapult and knights, loot, Sella's moves), the picture, sounds, controls, menu, the recorder, shared models |
| `levels/NN/` | the level's numbers, monsters, boss, land, words, music and models. `level.json` names its page title and its scripts |
| `tools/` | putting a level together |
| `tests/` | see below |
| `before-core/` | the code of all 12 levels as it was before the core, to compare with |

`levels/02/` is the best example to follow for a level with its own land, monsters and boss; `levels/01/` is the garden the core came from.

A level never replaces a file of the core: the build stops if both have the same path. What a level does differently it says in its `LEVEL` object (`levels/NN/rules/level.js`) or in the files below. If a level needs something the core doesn't ask for yet, add the question to the core, with today's behaviour as the answer when a level says nothing.

## What a level brings

- `rules/level.js`, read right after `core/rules/data.js`: `WORLD`, `LINES`, `RIFTS`, `FARMS` and the other places, `MOBS`, `WILD` and `NIGHT` (who comes, and how many), `BEST` and `LUCK` (how good the loot gets), `LEVEL`, `TUNE.boss`.
- its own rules, named in `level.json` under `rules` (after the core's rules, before the developer menu) or `late` (last). They hold the boss: `GOLEM` (its measures), `calmBoss`, `wakeBoss`, `stepBoss`, `roamFrom`, `footholds`, `arrowMeetsBoss`.
- `own.js`: `MUSIC`, and if wanted `createGoal`, `seeBoss` and `hearBoss` (its sounds).
<<<<<<< HEAD
- `view/areas.js` and `view/world.js` (the land), `view/foes.js` (the monsters), `view/level.js` (`createLevel`: the boss and everything else only this level shows). `BUILT` there names the buildings the level brings itself, `ledge` and small things like `farm`, `crop` or `rift-ring` included; `openTitle` its own title screen. From `createLevel`: `rifts(list)` its own portals (true: drawn), `shots(list)` all the enemies' arrows its own way, the fallen ones too (true: drawn), `arrow(m, a, put)` its own look for one arrow (true: drawn), `staged(dt, now, actors)` and `unstage()` just before and after the picture is taken (see level 8). Also there: `makeSky` its own sky (same shape as `core/view/sky.js`), `depth(x, z)` how far back somebody may stand where the road is narrow, `APART` how much the picture steps back behind the road (1 as usual), `RIFT` the colour of the light of its portals (see level 9); `ledge(l)` one ledge of `RUINS` instead of a model, `DARK(L)` how strongly lamps light the road at each hour, `FIRE_LIGHT` the light round thrown fire (see level 5).
=======
- `view/areas.js` and `view/world.js` (the land), `view/foes.js` (the monsters), `view/level.js` (`createLevel`: the boss and everything else only this level shows). `BUILT` there names the buildings the level brings itself, `ledge` included, and single models by their full name (`farm`, `crop`); `openTitle` its own title screen (it gets `light(x, hour, {sun, moon})`, a morning if only x is given). `MOONLIT` fights the boss by moonlight at every hour; a third number in `PERCH` is how much further back each next archer on a wall stands. `LAND` in `view/world.js` may hold `bank` (where people stand at the water) and `soil` (the height of a field's bed). From `createLevel`: `rifts(list)` its own portals (true: drawn), `arrow(m, a, put)` its own look for one arrow (true: drawn), `staged(dt, now, actors)` and `unstage()` just before and after the picture is taken (see level 8). Also there: `makeSky` its own sky (same shape as `core/view/sky.js`), `depth(x, z)` how far back somebody may stand where the road is narrow, `APART` how much the picture steps back behind the road (1 as usual), `RIFT` the colour of the light of its portals (see level 9); `ledge(l)` one ledge of `RUINS` instead of a model, `DARK(L)` how strongly lamps light the road at each hour, `FIRE_LIGHT` the light round thrown fire (see level 5).
>>>>>>> badb0c1 (Small questions for level 6: quicker and higher waves, archers' places on walls, moonlit boss, single models)
  - `view/areas.js` may export `DISC`: its own sun or moon in the shared sky (GLSL, see `core/view/sky.js`).
  - `view/areas.js` may export `SURFACES`: materials only this level has (`core/view/mat.js` says how).
  - In the rules: a monster with `hang` (asleep) shows no life bar, `GOLEM.aim` is the height soldiers aim at.
  - Only level 12 so far: `context` the canvas's own drawing context, `hud` (true: the usual lines on the screen stay away); from `createLevel`: `project(x, y, z)` where a place stands in the picture when the level bends it, `paint(dt)` (true: it drew the whole picture itself).

- `level.json`: `title`, `search`, `loading`, `styles`, `rules`, `late`, and `without`: shared files this level never loads (`models/hall-*`).

### LEVEL
`number`, `name`, `boss`, `hits` (hits per part of the fight), `how`, `wake`, `way`, `done` (words), `ways`, `siege`, `merchant` (where things stand), `vistas` (no trees there), `quiet`, `wet`, `dry` (animals, fishing), `nights`, `places`, `fights` (developer menu).

Optional, each explained where the core asks for it:

- uneven ground: `floor(x)` gives the height of the ground at x, `stand(x, who)` where feet are held there, on the ground or afloat (`who`: the body that asks, if one does). The rules ask through `floorAt` and `standAt`; both may only read what the rules hold. Without them everything lies at `GROUND_Y`.
- who comes and what they do: `strays`, `guards`, `heavy`, `hunters`, `camp` (`deck`, `back`), `aloof`, `ember`, `colour`
- arrows: `keeps`, `arrow`, `unbent`, `lands`, `harm`
<<<<<<< HEAD
- the boss on simple phone controls, where Sella shoots by herself: `aim({fly, angleTo, free})` gives the angle of a good shot, or null while none makes sense; `warns` names the warning times in `TUNE.boss` that get longer on a phone; `aims` is the sentence for the Commands page, `close` how far above or below her a monster still counts as next to her (80), less when the lowest ledge is lower than that. Without `aim` she shoots at the lit heart as in level 1.
- the picture: `barTop`, `leaving` (two lines when a floor is left). An enemy's shot, a wave or a falling stone with `own: true` is drawn by the level itself; `ARROWS` in `view/level.js` gives arrows and their trails other colours and lengths (see level 11); `RIFT_LIGHT` in `view/level.js` is the light of a level's own portals
=======
- the boss on simple phone controls, where Sella shoots by herself: `aim({fly, angleTo, free})` gives the angle of a good shot, or null while none makes sense; `warns` names the warning times in `TUNE.boss` that get longer on a phone; `aims` is the sentence for the Commands page. Without `aim` she shoots at the lit heart as in level 1.
- the picture: `barTop`, `leaving` (two lines when a floor is left). An enemy's shot, a wave or a falling stone with `own: true` is drawn by the level itself, a burning one too; `fast` and `tall` on a wave give it its own speed and height. `tops: {gap, back}` says how archers stand on the level's real walls; `ARROWS` in `view/level.js` gives arrows and their trails other colours and lengths (see level 11); `RIFT_LIGHT` in `view/level.js` is the light of a level's own portals
>>>>>>> badb0c1 (Small questions for level 6: quicker and higher waves, archers' places on walls, moonlit boss, single models)

Optional functions, called by the core at these moments: `reset`, `step`, `player`, `mob`, `role`, `act`, `shot`, `fly`, `steady`, `shielded`, `hidden`, `hazards`, `rockLands`, `frame` (camera), `jumped` (the developer menu has set up a scene), `ending`, `skip`, `noBar`, `barUp`. Search the core for `LEVEL.` to see each one with what it hands over.

### The picture

What `createLevel` in `view/level.js` may hand back is all optional: search `core/view/view.js` for `own3.` to see each one. Three that move things: `floor(x, y)` is how many metres the ground under somebody is moved up (a raft that is lifted), `depth(o, z)` is how far in front of the road Sella, a monster or a stuck arrow is drawn, `hour(n)` may change the light right after the sky has set it. `DYES` in `core/view/people.js` and `DYE` in `core/view/recruit-banners.js` give a job another colour (level 10: archers in saffron).

What `view/level.js` may export for the picture: `BOSS_DEPTH` (the metres behind and in front of the road that the boss fills, `[-5.5, 2.5]` if not said). `view/world.js` may return `place`, a group that holds the town's buildings and the Eye, for a level whose land can move. `setDoor(level, {place})` in `view/gates.js` says where the gate's doors stand in the level's own walls. In `own.js`, `STEP` names the sound of a step.

## Two players

`core/coop/` lets two people play any level together. Alone, none of it runs, and the title screen only offers "Play as two" in a build made with `--two`. Both computers run all the rules of the level with the same random numbers, and only the key presses travel. So a level needs no network code, and its boss needs no list of what to send. `two.js` says how the rules work for two, `state.js` saves and restores the whole world, `sync.js` keeps both computers the same.

`p` is always the player whose turn it is. The boss (`stepBoss`), what it throws (`stepHazards`, `LEVEL.hazards`) and `LEVEL.step` run twice in every step: with `dt = 0` for one player, then with the real `dt` for the one closest to the boss. `LEVEL.player` runs for each. What a level's rules have to respect:

1. **`dt = 0` must change nothing by itself.** `if (Math.abs(w.x - p.x) < 11) hurtPlayer(w.x)` is right as it is. A counter that goes up at every call (`n++` outside a condition) is not: use `dt`.
2. **What both should get**, such as a heart after a part of the fight, goes in `each(() => { p.hp++; })`. To ask about anybody, use `heroes().some(q => ...)`. Alone, both mean just you.
3. **A number the boss counts for one player** (how long she stands on it) is named in `LEVEL.each`. Without it: `['onTop']`.
4. **Arrows belong to somebody** (`a.of`). A loop of the level that gives an arrow back or reads `p` or `K` for it calls `own(a)` first, and `own()` after the loop.
5. **Everything that changes lives in a `let`, or in a lower case `const` list or object, at the top of a file in `rules/`.** Not inside a function that remembers it, not on a NAME IN CAPITALS. `tools/build.js` collects these names.
6. **The rules never look outside**: no `Date`, `performance`, `localStorage`, `setTimeout` or window size that changes what happens, and no key listener that changes the world. A key that skips an ending goes through `LEVEL.skip`.

`node tests/coop.js build/NN` plays every scene of a level on two made up computers with a slow, lossy connection and stops at the first difference.

## Tests

| command | what it proves |
|---|---|
| `tests/same.sh OLD NEW seeds=3 seconds=40 games=1` | two builds play exactly the same: every scene and whole games with the same random numbers |
| `tests/same-pictures.sh OLD NEW` | they look the same |
| `node tests/same-sounds.js OLD NEW` | they sound the same |
| `node tests/games.js build/NN games=8 "at once=4"` | the computer player can win, how often and how fast; `army=0` must never win; `tune="NIGHT.more=2"` tries other numbers |
| `node tests/boss.js build/NN` | the boss can be beaten in every part, by the test player in `tests/bosses/NN.js`; `simple=1`: also on a phone where Sella shoots by herself |
| `node tests/look.js build/NN out.jpg scenes=all part=0 of=4` | pictures of every scene to look at, and every error of the page |
| `node tests/controls.js URL keys` (`pad`, `touch`, `sideways`, `simple`, `feel`) | keyboard, controller and phone work in this level |
| `node tests/coop.js build/01` | two connected players keep exactly the same world |
| `node tests/names.js build/01` | no name is used that nobody defines (level 1 has 32 known ones, all guarded) |
