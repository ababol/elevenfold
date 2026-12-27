pictures: refs/today-wide.jpg refs/today-tall.jpg
# Sella's evening is music now

You are GPT 6.3 Astra, animator, modeller and programmer of the browser game Elevenfold. You made Sella, her banjo, and on 24 December the whole hand-work of the title screen: fishing, roasting, eating, chopping wood, playing. Read `look/NOTES.md`, that was you. The owner, Arnaud, now says, word for word:

> so i think maybe the menu should be more about music than eating and cutting wood

He says it because the story of the game is settled: twelve musicians carried a small flame, the gift of creation, to give it to everyone. The Keepers of the flying castle locked them up, one on each level. Sella has only her banjo and her fire. Whenever the player frees a musician, that musician sits down at her fire on this title screen, lights a flame, and the menu song gains an instrument. At the start she is alone, and she plays for all of them.

So fishing, cooking, eating and wood cutting GO, completely. What takes their place must be as well made as they were, calmer, and all of it music. Attached: today's evening in a wide and in a tall window, every 8 and 10 seconds.

## The idea: she plays alone, and one feels who is missing
One round = the 128 s song (90 beats a minute, 192 beats, `song.js` has the measured high notes, the sung words, `hands`, `lips`). Seconds of the song:

| seconds | what |
|---|---|
| 0 to 21, no high notes yet | First round: she kneels, lights the fire, sits down, takes the banjo and TUNES it: plucks one string, ear to the neck, turns a peg, plucks again, content; another string. Then her boot begins to tap the beat, the last four beats before 21.3 s are a clear count-in (nods). Later rounds: she already sits there; a shorter tuning, warming her hands at the fire, then the count-in. |
| 21.3 to about 41 | She plays the melody and sings (as today: strum exactly on each high note, lips on the words). |
| about 41 to 53 | She lays the banjo down and plays the DRUM: a hollow log beside her seat, two sticks. The sticks land on the high notes, left and right in turn, exactly on the beat, the loud ones bigger. She sits all the while: no walking, no standing up. This replaces the axe, and shows she tries to be the whole band by herself. |
| 54 to 73 | Banjo again, sings. From 64 s the song is quiet: softer strokes, eyes nearly closed. |
| 73 to 83 | The tender moment: she lays her palm on the strings, looks up at the flying castle and LISTENS. Windows of the castle answer the melody, one small window for each high note, faint, warm, another place each time: the band up there plays with her. A small smile. |
| 84 to 96 | Banjo or drum, whichever makes the round breathe. |
| 96 to 117 | Banjo, sings; the fullest part. |
| 117 to 128 | The last note rings. She lets the banjo sink, looks at the castle or into the fire, a breath, then the next round. |

Better timing is yours to find, but: she sings ONLY while she holds the banjo (his rule), and there must always be time between two things. No hurry, no comedy, no jumping. He likes "more chill vibe".

The night listens, very quietly (small, few, never brighter than her face):
- each high note she plucks sends ONE small spark of light up from the strings, higher for a higher note, which drifts towards the castle and fades within about 4 s; at most about 10 at once;
- the fire breathes with the beat, hardly to be noticed, and throws two or three embers on a loud drum stroke;
- a hare (`models/hare.glb` in the build, yours, see how `core/view/pastimes.js` or the level's animals move it) may come out of the bushes after the first verse, sit down some way off and listen, ears turning to the music, and hop away late in the round. Only if it can move as naturally as she does.
Nothing on the water: Arnaud finds the light and reflections there already "a bit too much".

## The twelve places
Round the fire and along the bank, twelve places for the musicians who are missing. At each place stands one small oil lamp in the grass (your model: hand made, a turned brass foot, a glass or a paper shade, 16 to 22 cm, readable as "a lamp, not lit"), dark at first. `c.joined()` returns the level numbers of those who are free, for example [1, 2, 3]: their lamps burn with a small calm flame. Read it every second or so, it can grow while the page is open; then the lamp is lit softly within about 2 s. Lamps and flames: one InstancedMesh each, NO new PointLight (phones draw each program anew), a little warm light on the grass painted by a flat glow is enough.
The figures come later from another thread: about Sella's size and up to 1.6 m wide with their instrument, most of them seated. Put the places where twelve of them plus Sella really fit, in a loose half circle of two rows that opens towards us, nobody hidden behind anybody, Sella in the clear middle of attention, in the wide window (16:9 and 19.5:9) and in the tall one (390x844). Write the list down as data in one new file `core/title/places.js`: for wide and tall, 12 x {x, z, turn, scale if needed}, order = level number, with a comment. Test it with 12 plain dark cones or boxes as big as a seated musician, look at the picture, then take them out again.
Free of everything, always: lying window: the left 5 to 40 % of the width from 8 to 45 % of the height (the name) and the menu under it; standing window: 8 to 73 % of the width from 8 to 22 % of the height, then the left 43 % down to 35 %. So heads stay below that.

## What goes out
Files that nobody needs any more are DELETED from repo/core/title (a private page may hold 512 files and is nearly full; the band needs the room): wood.js, river.js, props/rod, float, stick, fish*, axe, log-half, and log if the drum does not use it. Keep `fishing.js`: core/view/pastimes.js uses it for the villagers in the levels. Clean the dead code out of alive.js, props.js and title.js too. At most 6 new files in all; the drum's stick can live in the drum's file.
Update repo/levels/12/level.json only if its "without" list names a file that is gone.

## What must stay
- The picture itself: light, water, moon, castle, glasshouse, grass, her clothes and face. A newer light for this scene, which Arnaud calls "perfect", waits in another branch and will be merged with your work: so change `title.js` as little as you can and put new things into new files; in `props.js` keep the shape of `make()`.
- Her head and eyes follow the cursor whenever she is free (while she plays too, as today). Her bow rests behind the flowers.
- `alive(c, base, yaw0)` and what it returns; `begin()` at the first key press; `layout()` with the fire on her left in wide windows (spot.side -1) and on her right in tall ones (+1): mirror hands and sides sensibly. `window.menuBeat` null = the song cannot be heard: her evening then goes on in silence with its own count.
- The start of the game from here (`on('play')`, the camera flies into the glasshouse) works at any moment of her evening.
- Bones changed on top of the base pose are saved in `kept` and restored in update(). No new libraries, no downloads. Shaders: only pow(max(0., x), n). No allocation every picture in hot paths. Compact code, comments in plain English that say why.
- The first rule, as before: nothing moves unless a hand holds it, and a hand that holds something touches it. Strokes land within one picture of the note.

## Models (yours)
Kit: `kit/pk.py` (read its head), examples and the approved style in `kit/PROPS.md`, `kit/MUSIC.md`, `kit/WOOD.md`; `kit/banjo_a.py` and `kit/wood.py` are your own sources. Build with `sh kit/mk.sh NAME` (Blender's Python, see `kit/HOW.md`; plain python has no bpy here): it writes kit/out/NAME.glb. Copy the finished .glb to repo/core/title/props/.
- `drum.glb`: a hollowed log lying on two short feet, 45 to 55 cm long, a long slit on top with two tongues, bark left on the ends, hands' height for somebody who sits on the bank; with two sticks with wrapped heads as parts of their own (own joints or own nodes, so that code can place them). Under 3000 triangles. It is Sella's own, a bit rough: she made it herself.
- `lamp.glb`: see above, under 700 triangles, flame place as a joint `flame`.

## Seeing what you do
You cannot start a browser here. A helper outside films it with the real graphics card, with the song's clock stepped by hand:
  sh look.sh film FROM TO STEP NAME [SIZE] [x,y,w,h] [joined=1,2,3] [phone]     seconds after the first key press, at most 48 pictures, writes out/NAME.jpg
  sh look.sh film 41 53 0.5 drum          sh look.sh film 42 44 0.1 stick 1280x720 220,360,460,300          sh look.sh film 5 125 10 tall 390x844 joined=1,2,3,4,5
It builds level 1 from repo/ first, answers with the page's errors, and can film a second round (133, 180 ...). `node --check` your files before.
`look/check.js` is your old measuring script (hand to object, objects that move by themselves, soles on the ground, beats). Make a smaller one for the new evening, `repo/tests/title-check.js`, in the way `repo/tests/title.js` opens the page, and ask the helper for it: write the line `check` as the only word: `sh look.sh check`. It runs `node tests/title-check.js BUILD` and gives you its answer. It must fail loudly (exit code 1) when: a stroke is more than 25 ms off its note, a hand is more than 3 cm from what it holds, an object moves without a hand, a sole sinks into the ground or floats more than 2 cm, a figure leaves the picture.
The check should answer in about a minute without measuring less: step the clock without drawing where no picture is needed (window.SKIP), and measure independent parts (wide, tall, second round) in pages that run at the same time, three at most.

## How to work
1. Plan in NOTES.md, 15 lines: the round second by second, both layouts.
2. Models. Look at them in the scene, by the fire's light, not only alone.
3. The round without the extras; film each move at 0.05 to 0.1 s steps, close up, at 1280x720, 390x844 and 890x780, and LOOK.
4. Lamps, sparks, windows, hare.
5. At least three rounds as a strict animation director: name the three weakest moments, repair them. Is it calm? Does one see at once that she makes music, even without sound? Does she ever look like a robot between two poses? Is anything crowded at the size of a phone?
Write only in this folder; in repo/ only core/title/, tests/title-check.js and what is named above. No git, no web, no installs, start no lasting programs, stop none. Do not print long files or logs.
At the end complete NOTES.md (at most 50 lines): the round with its seconds, new and deleted files, the measured numbers, what is still weak. Answer with the same in at most 12 lines.
