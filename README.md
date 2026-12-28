# ElevenFold

A browser game in 12 levels. What all levels share is in `core/`, what makes a level itself is in `levels/NN/`. A change in `core/` reaches every level at the next build.

## The order of the floors

`TOWER` in `core/rules/data.js` is the one place that says which level stands where, from the ground up. Since 28 December 2026 (Arnaud): 01, 02, sky, 03, 05, 07, 06, 08, 11, 10, 09, 12.

- A level's **number** (`LEVEL.number`, the folder) says what it is and never changes: its saved games, its hints, its elite, its musician, its bit in the online journey. `levels/sky` has the number 13. Its **place** (`placeOf()`) is where it stands. Never use the number as a floor.
- Players read neither: the first level is the "ground floor", the others are the castle's floors 1 to 11 (`floorName()`, `nextLevel()`, `comesNext()` in `core/rules/march.js`; `{floor}` in the `title` and `search` of `level.json`).
- By place go: the next page, who may come from below (`BELOW` in `core/main.js`), the musicians who are free, the songs, and by hand the loot: blue on the ground floor and floors 1 and 2, purple on floors 3 to 7, legendary from floor 8 on (`BEST`, `LUCK`).
- To change the order: `TOWER`, its copy in `online/api/_game.js` (`node tests/online.js` compares them), the loot, the songs whose players change (see "The music"), `version.json`, and then all pages at the same time, because each one leads to the next.
- `levels/04`, The Hanging Sawmill, is no longer in the tower. `node tools/build.js 04` still builds it. Its musician, Old Ivo, waits on The Sleeping Hills (`"mate"` in its `level.json`, `ELSEWHERE` in `data.js`).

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
- `view/areas.js` and `view/world.js` (the land), `view/foes.js` (the monsters), `view/level.js` (`createLevel`: the boss and everything else only this level shows). `BUILT` there names the buildings the level brings itself, `ledge` and small things like `farm`, `crop` or `rift-ring` included; `openTitle` its own title screen. From `createLevel`: `rifts(list)` its own portals (true: drawn), `shots(list)` all the enemies' arrows its own way, the fallen ones too (true: drawn), `arrow(m, a, put)` its own look for one arrow (true: drawn), `staged(dt, now, actors)` and `unstage()` just before and after the picture is taken (see level 8). Also there: `makeSky` its own sky (same shape as `core/view/sky.js`), `depth(x, z)` how far back somebody may stand where the road is narrow, `APART` how much the picture steps back behind the road (1 as usual), `RIFT` the colour of the light of its portals (see level 9); `ledge(l)` one ledge of `RUINS` instead of a model, `DARK(L)` how strongly lamps light the road at each hour, `FIRE_LIGHT` the light round thrown fire (see level 5).
  - `view/areas.js` may export `DISC`: its own sun or moon in the shared sky (GLSL, see `core/view/sky.js`).
  - `view/areas.js` may export `SURFACES`: materials only this level has (`core/view/mat.js` says how).
  - In the rules: a monster with `hang` (asleep) shows no life bar, `GOLEM.aim` is the height soldiers aim at.
  - Only level 12 so far: `context` the canvas's own drawing context, `hud` (true: the usual lines on the screen stay away); from `createLevel`: `project(x, y, z)` where a place stands in the picture when the level bends it, `paint(dt)` (true: it drew the whole picture itself).

- `level.json`: `title`, `search`, `page` (where it is published), `loading`, `styles`, `rules`, `late`, and `without`: shared files this level never loads (`models/hall-*`).

### LEVEL
`number`, `name`, `boss`, `hits` (hits per part of the fight), `how`, `wake`, `way`, `done` (words), `ways`, `siege`, `merchant` (where things stand), `vistas` (no trees there), `quiet`, `wet`, `dry` (animals, fishing), `nights`, `places`, `fights` (developer menu).

Optional, each explained where the core asks for it:

- uneven ground: `floor(x)` gives the height of the ground at x, `stand(x, who)` where feet are held there, on the ground or afloat (`who`: the body that asks, if one does). The rules ask through `floorAt` and `standAt`; both may only read what the rules hold. Without them everything lies at `GROUND_Y`.
- who comes and what they do: `strays`, `guards`, `heavy`, `hunters`, `camp` (`deck`, `back`), `aloof`, `ember`, `colour`
- arrows: `keeps`, `arrow`, `unbent`, `lands`, `harm`
- the boss on simple phone controls, where Sella shoots by herself: `aim({fly, angleTo, free})` gives the angle of a good shot, or null while none makes sense; `warns` names the warning times in `TUNE.boss` that get longer on a phone; `aims` is the sentence for the Commands page, `close` how far above or below her a monster still counts as next to her (80), less when the lowest ledge is lower than that. Without `aim` she shoots at the lit heart as in level 1. `pace` is the time in seconds between two of these arrows, if the usual one is too slow (level 3 has three heads to hit).
- `wakeAt()`: the point the Eye's beam holds on to while it wakes the sleeping boss, `{x, y, z}`: its closed eye, for example. x and y as everything in the rules, z in metres in front of the road (1.2 if not said). See "How the Eye wakes a boss". `wakeWide`: how far the sleeping body reaches to the right of `boss.x`, so that the picture shows all of it.
- also from `view/level.js`: `openTitle` gets `light(x, hour, {sun, moon})`, a morning if only x is given; `MOONLIT` fights the boss by moonlight at every hour; a third number in `PERCH` is how much further back each next archer on a wall stands. `LAND` in `view/world.js` may hold `bank` (where people stand at the water) and `soil` (the height of a field's bed)
- `fast` and `tall` on a wave give it its own speed and height; a burning stone with `own: true` is the level's to draw too; `tops: {gap, back}` says how archers stand on the level's real walls
- the picture: `barTop`, `leaving` (two lines when a floor is left). An enemy's shot, a wave or a falling stone with `own: true` is drawn by the level itself; `ARROWS` in `view/level.js` gives arrows and their trails other colours and lengths (see level 11); `RIFT_LIGHT` in `view/level.js` is the light of a level's own portals

Optional functions, called by the core at these moments: `reset`, `step`, `player`, `mob`, `role`, `act`, `shot`, `fly`, `steady`, `shielded`, `hidden`, `hazards`, `rockLands`, `frame` (camera), `jumped` (the developer menu has set up a scene), `ending`, `skip`, `noBar`, `barUp`. Search the core for `LEVEL.` to see each one with what it hands over.

### How the Eye wakes a boss

Arnaud, 28 December 2026: "the beam should clearly wake them up". The same story on every floor, in `core/rules/orb.js`: the boss is visibly asleep (mode `roam`), the beam stays on one point of it (`LEVEL.wakeAt`) and knocks four times (`EYE.knocks`, parts of the 4.5 s of `EYE.wake`), and the last knock wakes it (`roar`). `boss.lit` goes from 0 to 1 meanwhile, `boss.woke` counts the seconds since. The picture stays on the beam and the boss until its first `roar` is over, so that roar is as long as getting up needs.

How the body answers is the level's: `wakeOf(boss)` in `core/view/eye.js` gives it the knocks, the shock of the last one and the time since it woke. If the beam is broken off, `boss.lit` runs slowly back to 0 and the boss sleeps on. Pictures: `tests/wake.js`.

### The red moon

`core/rules/redmoon.js` and `core/view/redmoon.js`, the same in every level. There is one in a game: it begins the moment the first portal closes, whatever the hour. For `RED.turn` seconds the sun sets and the red moon rises (`redTurn` in the view, a pure function of time; pictures: `tests/turn.js`). For `RED.calm` more seconds only the moon is there, because whoever closed the portal stands far outside and has to run home. Then a big wave comes out of the next portal, and with it one elite. Closing the last portal brings none, because nothing can come out any more. It never runs away and drops one piece as good as the boss's (`BEST`). `RED` holds the size of the wave (`size`: so many times what an ordinary night would bring now, `army`: and more for a big army), `ELITE` the numbers of the elite. Its life grows with your army, and its `hide` stops most of a soldier's blow until it is dazed; the player's own arrows count in full. A level changes any of them in `LEVEL.red` and `LEVEL.elite`.

The elite's own big attack is the entry with the level's number in `core/rules/elite-attacks.js`: plain functions of time and distance, in metres, that say where the road is marked red (`warn`), where it hurts (`danger`), and how it pushes (`push`) or holds time back (`slow`). A standing wall stops it unless it says `over`. The view and the effects read the same functions, so what one sees is what hurts. Its two sounds are `elite-own-wind` and `elite-own-hit` in the level's own bank.

A level says in `LEVEL.elite` what its own is like, with any number of `ELITE` changed: `hw` and `h` (its size in rules px), `name`, `model: true` once it has a model of its own (`models/elite.glb` and `view/elite-moves.js`, by Astra, played by `core/view/elite.js`), `like` (the monster of the level that stands in for it until then). A sky of its own needs the uniform `red` and `redMoon()` from `core/view/sky.js` (see levels 9 and 12). In the developer menu: `red`.

### The picture

What `createLevel` in `view/level.js` may hand back is all optional: search `core/view/view.js` for `own3.` to see each one. Three that move things: `floor(x, y)` is how many metres the ground under somebody is moved up (a raft that is lifted), `depth(o, z)` is how far in front of the road Sella, a monster or a stuck arrow is drawn, `hour(n)` may change the light right after the sky has set it. `DYES` in `core/view/people.js` and `DYE` in `core/view/recruit-banners.js` give a job another colour (level 10: archers in saffron).

What `view/level.js` may export for the picture: `FAR_LAND` (phones: metres behind the road from which the far land is a sliding picture, 8 if not said), `SKY_MOVES` (phones: true if sun or moon travel while the boss changes; the far land is then drawn anew more often), `BOSS_DEPTH` (the metres behind and in front of the road that the boss fills, `[-5.5, 2.5]` if not said). `view/world.js` may return `place`, a group that holds the town's buildings and the Eye, for a level whose land can move. `setDoor(level, {place})` in `view/gates.js` says where the gate's doors stand in the level's own walls. In `own.js`, `STEP` names the sound of a step.

### The evening look

By Astra, picked by Arnaud scene by scene on 27 December 2026: plain daylight stays as it was, dusk, night, the red moon and the moody places of a level get their own light, sky and surfaces.

- A level switches it on with `export const NEW_LIGHT = true` in its `view/areas.js` (`false`: the level is drawn as before) and says there with `export const FINE = {...}` how much of the look each hour, place and boss phase has, its sky, air, lamps, leaves, water, flags and red moon, and short pieces of its own GLSL. Everything has a default; `levels/03/view/areas.js` and `levels/01/view/areas.js` are examples. A level without it draws exactly as before, with the same programs.
- `shared.uFine` is how much of it there is now: 0 in plain daylight, 1 where the look is whole, softly in between. At 0 the old picture comes out, point for point. `uEmber` is dusk, `uPale` pale ground such as snow, `uCool` a cool fill as in the night garden of level 1, `uBlood` the red moon, `uLocal` and `uPools` the lamps.
- The surfaces are in `mat.js` and `ink.js`, the light and sky in `sky.js`, the last touch in `screen.js`, the flags in `recruit-banners.js` (as dark as before, with folds that move very slightly: Arnaud's words). What only one level needs stands in that level.
- The pictures the look needs (finish, park, sky, sunset, night) are one file, `tex/night.png` in the level: the night picture, which the title of level 1 shows too, carries the other four in a chunk of its own. Levels without the look don't download it.
- Phones leave it out when the programs are built, until a real iPhone shows that it has the time. `?look=new` in the address switches it on there; `?speed&look=new` times it.

## The way out

Arnaud, 27 December 2026: "we should hold E to leave", so that nobody leaves a level by mistake before the loot is picked up. In every level the way out (`gate`, and the zeppelin in level 1) only takes who stands in it and holds E for `TUNE.leave` seconds; on a phone the big button says "Hold to leave", on a controller it is the upper button. Gear that lies there goes first, and the same press never does both.

- `atExit()` (`core/rules/boss.js`): she stands in it. `leavesNow()`: and has held E long enough. A boss calls `climbOut()` as before; a level with an ending of its own asks `leavesNow()` (`levels/01/rules/port.js`). `p.leave` counts the seconds for each player.
- Arnaud, 28 December 2026: "prevent to take portal until i deliver musician". `shut()` (`core/rules/band.js`): the musician of the level is still locked up, so the way out takes nobody. The sign over it is the one of every place where something is missing (two notes with a red cross, "Hold E"), and holding E steps the eye back and shows the musician (`barred()`, `lead('mate')`, `guided` in `core/view/hud.js`): Arnaud, the same day, of the bars that stood in it first: "this is uggly", "maybe just the dezoom thing when holding E? like on other building missing". Not on the last level: the musician with `LEVEL.traitor` may be left behind.
- "make the musician play his / her song and join me at the portal once i took it (each level)": as soon as she holds E there, the musician comes running (`mateJoins`), runs past her into the light (`mate.through`), and only then it takes her; it waits `JOIN.late` seconds at most (`mateComes`). `walk(J, b, H)` and `STEP` in a level's `view/mate.js` are how they run; a musician without it becomes their flame on the way. In level 1 they board the zeppelin instead (`LEVEL.guest`, `LEVEL.guestComes`). Their song: `hearBand` in `core/main.js`, first `freed-NN.mp3`, then the menu's song with everybody who is free, for as long as you are near.
- The sign over it is `wayOut` in `core/view/hud.js`. Test: `node tests/leave.js build/NN`; `FLAME=1` takes the last musician along.

## From level to level

`core/rules/march.js`. When the boss has fallen, up to 2 mounted knights and 18 others go to the gate by themselves and through it; in level 1 they board the zeppelin and stay on its decks for the flight (`levels/01/rules/port.js`, `view/ending/crew.js`). The next level begins the morning after, with them. Coins and gear stay behind. Whoever loses starts the level again on day 1, without the army that came along.

- `clock.day` counts the whole journey and is what the player sees. `dayHere()` is the day of this level (loot), `hard()` the day the monsters go by: `MARCH.weighs` says how much the days before count. New rules about "later days" ask `hard()`.
- `came` holds who comes along, set before the first `reset()`. Every level is a page of its own, so `main.js` reads it from the address, `#came-<level they left>-<day>-<mounted knights>-<knights>-<archers>-<name of the game that was won>-<the trail, see "The saved game">`, and "Next level" on the panel writes it. The address of the next level is `page` in its `level.json`; `--site` leads to `../NN/` instead, for all levels side by side on one site, `--alone` leaves the button out.
- `LEVEL.climb(x)`: how high the way to the gate is at x, for stairs that are neither ground nor steps (level 12). `LEVEL.marches(u, dt)`: true when the level moves this soldier itself (level 1). From `createLevel`: `crew(draw, dt, now)` draws soldiers who stand somewhere else than on the road.
- To try a level that way: developer menu, "Begin with an army from the floor before".

## The band

The story, approved by Arnaud on 27 December 2026: twelve musicians carried a small flame, the gift to make things, to give it to everyone. The Keepers of the castle were afraid of that and locked them up, one on each level. Once a level's boss has fallen, its musician sits on the way to the gate in a cage of light. Come near, and the cage opens, their flame is lit and they play again. From then on the song of the menu plays with them.

- `core/rules/band.js`: who plays what (`BAND`), and `mate`, the musician of this level. `window.band.joined()` lists the levels whose musicians are free, for the menu and the title. `core/view/band.js` draws the cage, the flame and the notes.
- The army leaves the musician the road for `MATE.clear` seconds before it walks on through the gate (`core/rules/march.js`).
- `LEVEL.mateAt()`: where they wait, for a level whose way to the gate is no ordinary road. Without it: `MATE.before` in front of the gate.
- `LEVEL.traitor` (level 12 only): the last one, Nerys, the voice, let the Keepers in, and she is the last boss. No cage, and coming near is not enough. When the dragon falls, its heart sinks to the bridge and opens, and she kneels inside. She tells what she did (voice, words, camera: `levels/12/view/nerys.js`; the rules: `levels/12/rules/nerys.js`), holding E ends it, and only then does the way out open. Then E gives her a flame, or the player goes up without her and is asked once: "Leave Nerys behind?". In the fight the voice that is missing from the song hums along with the boss music (`with` in `levels/12/own.js`). Nothing before the fall and nothing outside the game may give it away.
- `TELLS` in `core/rules/band.js`: what the others say once they are free. Together the lines let you guess that one of them opened the door. They never say that she is the last boss.
- `kneel(J, b, H, {lift, mouth})` and `rise(J, u, H)` in `levels/12/view/mate.js`: only the last one has them.
- The musicians are by Astra, picked by Arnaud on a page. A level's own is `levels/NN/people/mate.glb` with its motion in `levels/NN/view/mate.js` (`play(J, b, H)`: b counts beats; `locked(J, b, H)`: how they sit in the cage, and without it they hold still), and `export * as MATE from './mate.js'` in `view/level.js`. A level without one shows a wanderer. A private page holds 512 files, and level 1 is full.
- All twelve stand on the stage in paradise (`TWELVE` in `levels/12/view/paradise.js`: who, where), and the eleven without the voice. Level 12 has them in one file (`"band": true` in its `level.json`, `loadBand()` in `core/view/people.js`). They play to the party's song; once Sella joins them on the stage it is their own (`TOGETHER` in `party.js`) and the camera comes nearer. Developer menu, Fights: "The whole band on stage".
- The title screen of level 1 is the band's evening (`core/title/`). `alive.js` is Sella's round, exactly one menu song long (128 s, `song.js` has her strokes), `guests.js` seats every free musician at their place (`places.js`: wide and tall windows), `night.js` has the lamps that light up for them, `notes.js` the notes that rise when somebody plays, `levels/01/title/light.js` the moonlight. Level 1 has all twelve in one file (`"band": true`) and only loads it once more than its own musician is free. `window.JOINED = [1, 2, 3]` before the page starts shows them without beating a boss.
- Level 1's musician comes along on the zeppelin: `LEVEL.guest(dt)` (`levels/01/rules/port.js`) runs once they are free and moves `mate` (x, y, z, `walk` 0 to 1, `way` in metres, `aboard` in seconds); `guest` in `view/ending.js` and `GUEST` in `view/ending/crew.js` know the way on the ship. A musician who can run has `walk(J, b, H)` and `STEP` (metres for each b) in `mate.js`. The ship waits for them when they were freed late, and never for one who was not. On a replay everybody who is free on the other levels (`window.band.everybody()`) plays on the ship's decks from the moment it comes down: `BAND` in `view/ending/crew.js` says where, and the soldiers take what is left, outside or in the hall. Nothing in the developer menu brings the others along: whoever has freed only the first musician travels with her alone (Arnaud, 2026-12-27). To look at the full ship, set `elevenfold-band-02` and so on to `1` in the browser's storage.
- Paradise in level 12 (`levels/12/view/page.js`): with the voice (Nerys) there is an empty page to the left of the stage. The eight directions of the arrow keys play eight notes that fit the song everywhere; with a finger or a mouse the notes are put on the page directly. The four bars you play there become the tune the band plays, in paradise and in the menu, kept as `elevenfold-tune` in the browser. With her, Nerys sings at the microphone; without her it stays empty and there is no page.
- The pause menu shows how far the band is (`core/bandstand/`, asked for by Arnaud on 27 December 2026): The Shell with all twelve in their seats, beside the entries. Who is free plays to the song the menu plays, and whoever is locked up is a dark shape with their candle out. Above the entries, `core/goal.js` says on every floor what to do now and shows the road: walls, boss, way on. Whoever became free since the last pause lights up while you watch. `bandstand.webp` holds photographs of the real models, 24 for each musician over 8 beats, and is only fetched at the first pause. When a musician or the hall changes, take them again: the scripts are in the project's files, `band-song/pause-stage/`.

The music: `core/music/band-NN.mp3` is the whole menu song with the musicians of the first NN places of the tower, exactly 128 s at 90 beats a minute, a loop without a gap. The menu can change from one to the next in the middle of a bar because all of them have the same length and the same beat: never make one longer or shorter. `core/music/freed-NN.mp3` is the moment of the rescue, 8 bars: alone for two, then with everybody who is free. A level gets only the ones it can need (`tools/build.js`). They play the exact notes of `menu.mp3`; the parts one by one and the score are in the project's files, `band-song/`; `source/gamemusic.py` there makes these files again when the order of the musicians changes.

## The music hall

Arnaud, 27 December 2026: "they should play at the beginning of each level, like the base is slightly bigger and with a philharmonic building", and "it should not appear on ground floor level since there is no musician". So at the left end of levels 2 to 12 stands The Shell, by Astra 6.3, picked by Arnaud out of three. Everybody who was freed on the floors below stands in it.

- `LEVEL.hall: true` in `rules/level.js` says that a level has it. The road then begins 465 pixels further left, and `LEFT`, `YARD` and `WORLD.min` move along (`core/rules/hall.js`). Nothing else of the level moves. `START` is where the road began without it: what is counted from the start of the road, like the trees that saved games know by their place, is counted from there.
- `hallPlayers()`: who stands in it. `hallNear()`: 0 to 1, how close you are to a hall that plays; 0 at night, under a red moon and while the boss is awake. No rule depends on them, so two players need not agree on it.
- `core/view/hall.js` draws it: the petals open as you come near, a flame burns before everyone who is there, one lamp lights the stage in the dark. `hall3.seat(n)` is where musician n stands, in metres. `many()` in `core/view/models.js` leaves out plants that would grow through it.
- `createHallBand` in `core/view/band.js` seats the players once everything the level itself needs has come. The build gives every level one file with the musicians of the floors below (`people/band.glb`). They have a quarter of their triangles there, also on computers, and are pictures like every small figure on phones.
- The song is in `core/main.js` (`hearHall`, `HALL_SONG`): `music/band-NN.mp3` with exactly those players. It grows with `hallNear()` while the level's own song fades to almost nothing, and goes on unheard while you are away. `window.hallBeat()` says where it is, and the players and the petals keep to it. The recording is the one the menu plays, and is only decoded again if the menu has none.
- The scenery of a level (`LAND.from` in its `view/world.js`) reaches 48 metres further left than before, always by whole steps of its loops, so that no tree or house of the old land looks different. The way in, where Sella comes from, stands at the new end.
- Level 1 leaves its two files out (`without` in `level.json`).
- Developer menu, Places: "Music hall".

## The saved game

`core/save.js`. The game saves itself: every 5 s, and whenever play stops. There is one save per level page, always the newest moment, and dying ends it. The title screen then offers "Continue, floor 2, day 7" and "New game". A game for two and the scenes of the developer menu are not saved, and never replace a save.

- It is the whole world of the rules as `world.pack` (`core/coop/state.js`) writes it, so a level needs no code for it as long as it keeps rules 5 and 6 of "Two players" below. What only the picture knows is not saved.
- Where: the browser (`localStorage`), and on claude.ai also the page's own database, at `data/users/<player>/save`, because Safari forgets what a page in a frame keeps. The newer one counts.
- A save from an older version is opened by name: what has come since stays as `reset()` left it, and two seconds are played unseen. If that breaks, the level begins again, with the army that came along.
- The trail (`save.trail`: deaths, days, seconds, and the level it began in) goes along from level to level and survives dying. `save.finish()` ends the journey and gives the trail to the leaderboard: fewest deaths, then fewest days, then the fastest time. Days and time count lost lives too.
- The name of the game that was won goes into the next level's address. Once that level is lost, the address gives no army any more.

## Online: the personal link and one leaderboard

Only on our own site, in builds with `--online` (`NAMES.online`); everywhere else nothing changes. `core/cloud.js` talks to `online/api/online.js`, a small service on Vercel with a Neon database. `online/api/_game.js` holds what it does and makes its tables by itself.

- No accounts: the browser makes up a key, and the personal link (`#resume-KEY`) holds it. The database keeps only its hash. The link leads to the newest saved game, never to an older one, and a lost game stays lost on every device.
- The browser saves every 5 s as always, the service once a minute and whenever play stops. When the service is down, the browser goes on alone.
- The leaderboard takes the numbers the service has seen grow while the game was saved, in all 12 levels of the tower, not those the page sends. Journeys that were under way when the order changed count too (`OLD` in `_game.js`). So it fills only once all levels are on one address (`--site`). Each name also carries the kind of device it was put there from: desktop, mobile or tablet (`playedOn` in `levels/12/board.js`).
- Each name also carries the version of the game it ended in: the number in `version.json`, and the commit of the build. **Raise the number when a change makes scores hard to compare** (monsters, bosses, coins, days, Sella's strength); looks and sounds need no new number. As soon as names from more than one version stand on the board, players can pick one there. The commit is only kept, not shown: with it, scores can still be told apart when somebody forgot the number.
- Emails go out through Resend, a few a day per player, connection and address. Addresses are not kept.
- Settings in the Vercel project: `DATABASE_URL` (set by Neon), `RESEND_API_KEY` (sending only, our domain only), `MAIL_FROM` if the sender should change. Without them the game leaves out what needs them.
## Phones and tablets: 60 pictures a second, never under 30

A drawing order costs a phone more than the points it covers, so everything here saves orders. In the last part of level 1's boss fight there were about 725 a picture; now there are about 270. All of it runs only where `PHONE` is true; a computer draws as before.

- `core/view/stickers.js`: small people, monsters and animals are drawn now and then into an album and stand in the world as pictures. A new kind of small figure joins through `SMALL` in `view.js`; one with an `update()` of its own needs nothing else, one that is posed from outside asks `cards.waits` and `cards.paid` as the monsters do.
- `core/view/groundsheet.js` (level 1): the ground is painted once onto a sheet that goes round with the camera and is only looked up in the picture. Nothing in the ground's own GLSL may move with the time; what changes now and then (paving, seasons) belongs into `uniforms`.
- `core/view/blades.js` (level 1's grass, level 2's wheat): every blade is lit once, as one point of a small picture, and its corners in the world only look up the finished colour. The number of corners in a picture, and how much each one carries, counts on an iPhone more than the points they cover. All blades of a mesh are one plain shape there (`bunch`), not an instance each: thousands of instances of one or two triangles are dear on that chip.
- `levels/02/view/field.js` is level 2's wheat field. Unlike the grass its wheat is drawn as cards with several ears, one instance each. `crossing` lists where the road runs through the wheat; there the stalks give way to whoever walks, and the camera comes a little closer. Wheat inside the walls is cut when a wall is finished. `?field=today` shows the field from before, to compare.
- `core/view/lean.js`: cheaper reflections, lamps and leaf shadows in all of three.js's surfaces. A lamp that is out or too far away is left at once, and the sun makes no highlight on anything rougher than 0.6.
- `lighten()` in `core/view/models.js`: phones make every shape of Astra's lighter while the level loads, with meshoptimizer's simplifier (in `core/vendor/meshopt_decoder.module.js`), to half or a third of its triangles. On an iPhone a triangle costs about as much as four points, and most were smaller than one point. Nothing moves further than 2 to 5 cm, and colours, light and small lamps stay. The points themselves stay where they are, only the triangles between them change, so whatever works with `_kj` or a joint goes on working. A shape that the level bends by its points, takes apart by its triangles, or that is made of very thin lines needs `exact: true` in `loadGlb`, or `exact: /names of joints/` for those joints only. `loose: 0.12` (metres) lets a very big one that is only seen from afar get lighter still (level 2's giant). Thin sheets keep their outline and bars of up to 12 triangles (24 on bosses) their points by themselves. After a new shape, look at it at step 3 as a phone, also on the title screen: 59 fps in level 1 on an iPhone 16 Pro (27 December 2026) rest on this.
- `fit()` in the same file: a thing with coarser versions of its own takes the one that suits its size in the picture, every second picture. Many coarse versions leave whole things out (the camp's tents have no cloth), so the more of its surface a version has lost, the smaller the thing must be before it is taken (`lost()`).
- Fewer points: after 15 to 40 s an iPhone lowers the speed of its graphics chip, also when it is cool, and then the points count most. So the canvas stays at 1.5 points for each point of the page, and the scene itself is drawn with fewer (`drawn` in `LIGHT`, 1.25 down to 0.9) and enlarged with crisp edges in the last pass (`FINER` in `screen.js`). What works with the size of the picture asks `screen.w` and `screen.h`, never the canvas.
- `core/view/backdrop.js`: what lies more than 8 metres behind the road (`FAR_LAND` in `view/level.js`; near the boss `BEHIND`, 12 or more) is drawn anew every 12 pictures (8 at a steady 30), in eight strips, and slides with the camera in between. The camera then sees no further than that line (`camera.far`), so whoever works with `camera.far` asks for it in every picture, after the camera has its place. A plant of a crowd (materials `solid()` and `leaves()`) is drawn whole, on the side the middle of its crown is on; everything else that reaches over the line is drawn in both, so keep big things clear of it. What the level knows better than the measuring says it with `userData.rear3` (always behind) or `userData.span3 = [from, to]` (a row of grass). A level whose last pass asks how far the far land is answers `flat()` with true meanwhile (level 6's woodblock print); `BACKDROP = false` in `level.js` does without. While a boss stands deeper than that line, the level answers `behind()` with a line behind its back (level 2's giant): a body the line cuts through is drawn twice, and its back moves in steps. Something in the far land that moves fast would move in steps: put it into `backdrop.stays` or nearer.
- `core/view/own-lamps.js`: a level never adds a `PointLight`. With one lamp more every drawing program is made anew, and the picture stands still. It says `ownLamp(colour, metres)` and gets one of the lamps that always shine.
- The far land comes in eight strips, one in a picture; two only while the red moon rises, with half the points. All strips of one round get the light, the haze and the other colours and numbers of the level's own GLSL that the first one had (`kept()` in `backdrop.js`), or upright lines would show while the boss goes into its next part. Something big that vanishes from the far land from one picture to the next can still show such a line, for a tenth of a second.
- Mirror and shadows: every 6th picture each (4th with the finer steps). A strip, the mirror and the shadows never share a picture (`waits` in `screen.js`), and people in the distance (`stickers.js`) are not drawn anew in one that has the mirror or the shadows (`screen.heavy`): one heavy picture in three is enough to make 45 of 60. So spread new work over all pictures; the average says little.
- `slightly()` in `core/view/models.js`: `lighten()` also makes a lightest version of every shape (`FAR`, edges off by up to 14 cm). The mirror and the shadows always take it, for everything but bosses and people, and the picture and the far land when one metre is less than 14 points: in most boss fights. It shares its points with the shape it was made from; a copy or a part cut out of one doesn't use it.
- What things cost on an iPhone 16 Pro (levels 1 and 2, last boss, 27 December 2026): 50,000 triangles about 2 ms, 100 more drawing orders 1 ms or less.
- `quiet()` in `core/view/screen.js`: three.js sends some things to the graphics chip again and again although nothing changed (settings of pictures, colours, places of lamps, matrices). On phones those repeats are left out: a fifth of all orders. It remembers what it last sent, so nobody else may talk to the chip around it.
- The hour of the day, the haze and the lamps (`light()` in `view.js`) move on in every 3rd picture, and a lamp that is out stands at the camera, because each change goes to about 20 drawing programs.
- An arrow is one mesh and one line (`arrow.js`), not 14 meshes: a boss has a dozen of them in it.
- The steps (`LIGHT` in `view.js`, `followPhone` in `main.js`): four at 60 pictures a second. A phone begins with the simplest and gets a finer one only after a minute without a drop, until the first drop. Then a steady 30 as the very last resort, because an iPhone with little to do slows itself down and then stays slow. It tries 60 again after 5 s, and later each time it fails.
- The proof is a real phone: the game's address with `?speed` (`core/speedtest.js`), one screenshot after 3 minutes. `?speed=parts` shows what each part of a picture costs, `?speed=why` what holds the pictures back on a phone that has slowed itself down (a finger, the points, our code, too little to do), `?speed=gpu` what each kind of point costs the graphics chip then. The timings of a computer say nothing about it.
- Things that never change among each other belong into one mesh, or one `InstancedMesh`. `getParameter`, `readPixels` and three.js's `copyTextureToTexture` make the game wait for the graphics chip: not while playing.

## The icon on a phone's home screen

`core/home/` holds it for every level: `icon-180.png` for iPhone and iPad, the rest for Android and the browser's tab, named in `app.webmanifest`. `icon-mask.png` is the same picture a little smaller, because Android cuts icons into circles and other shapes. Only builds with `--alone`, `--two` or `--site` have it: a private page has no room for more files, and nobody adds one to a home screen. A phone keeps the icon it had when the game was added; to see a new one, remove the game from the home screen and add it again.

## Two players

`core/coop/` lets two people play any level together. Alone, none of it runs, and the title screen only offers "Play as two" in a build made with `--two`. Any other build has none of player two's files, because a private page holds 512 files at most. A level with more than that gets the scripts of its rules in one file, `rules/all-1.js`. Both computers run all the rules of the level with the same random numbers, and only the key presses travel. So a level needs no network code, and its boss needs no list of what to send. `two.js` says how the rules work for two, `state.js` saves and restores the whole world, `sync.js` keeps both computers the same. `line.js` is the connection (WebRTC; PeerJS's free server only introduces the two), `play.js` the cards and the clock, `view/friend.js` player two, the aviator.

Each player has their own coins (`run.coins`), gear, and goods at the merchant's (`wares`); the city, the army and the day belong to both. Gear that is found comes once for each (`b.of`), a coin that lies there is for whoever is closest. In a game played alone, the pause menu also offers "Play as two": the friend steps into that game whenever they open the link (`two.join`), and finds their own things again if they leave and come back (`two.part`).

`p` is always the player whose turn it is. The boss (`stepBoss`), what it throws (`stepHazards`, `LEVEL.hazards`) and `LEVEL.step` run twice in every step: with `dt = 0` for one player, then with the real `dt` for the one closest to the boss. `LEVEL.player` runs for each. What a level's rules have to respect:

1. **`dt = 0` must change nothing by itself.** `if (Math.abs(w.x - p.x) < 11) hurtPlayer(w.x)` is right as it is. A counter that goes up at every call (`n++` outside a condition) is not: use `dt`.
2. **What both should get**, such as a heart after a part of the fight, goes in `each(() => { p.hp++; })`. To ask about anybody, use `heroes().some(q => ...)`. Alone, both mean just you.
3. **A number the boss counts for one player** (how long she stands on it) is named in `LEVEL.each`. Without it: `['onTop']`.
4. **Arrows belong to somebody** (`a.of`). A loop of the level that gives an arrow back or reads `p` or `K` for it calls `own(a)` first, and `own()` after the loop. `LEVEL.arrow` and `LEVEL.keeps` are already called with the right `p`.
5. **Everything that changes lives in a `let`, or in a lower case `const` list or object, at the top of a file in `rules/`.** Not inside a function that remembers it, not on a NAME IN CAPITALS. `tools/build.js` collects these names.
6. **The rules never look outside**: no `Date`, `performance`, `localStorage`, `setTimeout` or window size that changes what happens, and no key listener that changes the world. A key that skips an ending goes through `LEVEL.skip`.

`node tests/coop.js build/NN` plays every scene of a level on two made up computers with a slow, lossy connection and stops at the first difference. With `join=6` the first plays alone for six seconds before the second steps in.

## Tests

| command | what it proves |
|---|---|
| `tests/same.sh OLD NEW seeds=3 seconds=40 games=1` | two builds play exactly the same: every scene and whole games with the same random numbers |
| `tests/same-pictures.sh OLD NEW` | they look the same |
| `node tests/same-sounds.js OLD NEW` | they sound the same |
| `node tests/forgive.js build/12` | the end of level 12 for two: both hear the story, one answers the question, both worlds stay the same |
| `node tests/coop.js build/01` | two connected players keep exactly the same world; `only=new came=9` begins on day 9 with an army from the level before |
| `node tests/leave.js build/*` | nobody leaves a level by mistake: walking into the way out, standing there, quick presses and picking up gear are not enough, holding E is |
| `node tests/save.js build/NN` | every scene of a level, saved and opened again, goes on exactly where it was, and a save of an older version opens |
| `node tests/save-page.js build/NN` | the same in the real page: closing, continuing, dying, a new game, the next level, claude.ai's database |
| `node tests/online.js`, `node tests/online-page.js FOLDER/01` | the service, and two devices with one personal link in the real page. Both need `@electric-sql/pglite` from npm (`LITE=`), the second a build with `--online` |
| `node tests/coop-moments.js build/01` | what two players do together works in the rules of level 1: lifting a friend, the Eye, portals, the boss, the zeppelin |
| `node tests/film-two.js build/01 lift` | the same in two real browsers over WebRTC, as a film; `tests/film-moments.js` lists the moments. Needs `peer` from npm and ffmpeg |
| `node tests/games.js build/NN games=8 "at once=4"` | the computer player can win, how often and how fast; `army=0` must never win; `tune="NIGHT.more=2"` tries other numbers, `tune="came = {level: 6, day: 40, rider: 2, knight: 9, kip: 9}"` begins with an army from level 6 |
| `node tests/boss.js build/NN` | the boss can be beaten in every part, by the test player in `tests/bosses/NN.js`; `simple=1`: also on a phone where Sella shoots by herself |
| `node tests/play.js` | plays the whole tower on this computer: builds every floor and serves them at http://localhost:8470 with a page to choose a floor from |
| `node tests/casual.js build/NN` | a beginner on a phone who only does what the elf's phone hint says (`touch` in core/elf/boss-hints.js: where to stand, when to jump) wins every part of the boss fight; Sella shoots by herself |
| `node tests/change.js build/NN out only=2` | how the boss changes into its next part: a strip of pictures, and every moment when the picture jumps |
| `node tests/back.js build/11 out part=1` | how the White Archer's own arrow comes back and stuns her: a strip of pictures |
| `node tests/wind.js build/10 out` | what a boss sends along the ground as an attack of its own (levels 02, 10, 11): a strip of pictures |
| `node tests/look.js build/NN out.jpg scenes=all part=0 of=4` | pictures of every scene to look at, and every error of the page |
| `node tests/loading.js build/NN` | the page still starts when files get lost on the way, and says so when the connection is gone |
| `node tests/safari.js build/01 name` | how smooth a level is in Safari's engine, as an iPhone: standstills while loading, a turn of the phone meanwhile, pictures per second and every stop in the first 45 s. Run it on a Mac (`npx playwright install webkit`) |
| `node tests/cost.js build/01 name slow` (then `fights`: all three parts of the boss fight; `boss`: its last part, thing by thing) | what one picture costs on a phone, part by part, at full speed and slowed down as iOS does to a warm phone. 60 pictures a second need 16.7 ms, 30 need 33.3. On a Mac. Nothing (bones, points, pictures) may be sent to the graphics chip between two drawing orders of one pass: `core/view/screen.js` says why |
| `node tests/fps/serve.js`, then `http://localhost:8461/NN/?fps` in Chrome and `FPS.all()` in its console | how smooth a level really is on this computer: title, opening shot, every scene, the changes of the boss and the ending, played at real speed; `FPS.table()` names what falls low, `build/fps/` keeps all numbers. Needs `node tools/build.js all --site` first. `tests/fps/run.js` does the same without a window, for several levels |
| `node tests/turn.js build/NN OUT.jpg` | the sky from the last blow on the portal to the red moon, picture by picture; `from=morning`, `evening` or `night` begins at another hour |
| `node tests/late.js build/NN why=1` | which drawing programs are still made during play, scene by scene. Each one can stop the picture for up to a third of a second. On computers all of them are made during the title screen: a new model that is neither in the scene nor in a `crowd()` goes on the `WARM` list in `view.js`, a later body of a boss into `ahead()` of the level's own part |
| `node tests/controls.js URL keys` (`pad`, `touch`, `sideways`, `simple`, `ipad`, `samsung`, `feel`) | keyboard, controller, phone and tablet work in this level; `TABLET=1` plays `simple` on a tablet. A page run by a test never sees a real controller (`navigator.webdriver`), so nobody's buttons reach it and it shakes nobody's controller; a test that needs one puts a made up `navigator.getGamepads` in place |
| `node tests/names.js build/01` | no name is used that nobody defines (level 1 has 32 known ones, all guarded) |
| `node tests/title-check.js build/01`, `node tests/title-band.js build/01` | the title screen: hands on the instruments, every stroke and note on the beat, no note over a face, the menu or the moon; and with all twelve at the fire nobody's head is hidden. `node tests/title.js build/01 FROM TO STEP out.jpg` films it, `JOINED=1,2,3` with these musicians |
