# A town hall for The Sleeping Hills that nobody takes for a house

Arnaud, the owner of ElevenFold, 28 December 2026, word for word, with the picture `today/arnaud.png`:
> the design of townhall is not as much different as the house itself so hard to differenciate

He is right: `levels/sky/view/base.js` makes the town hall, the homes and every shop from ONE model, the lantern mill, only scaled. Same round body, same cone roof, same sails, same lamp on top.

You are GPT 6.3 Astra, art director and modeller of ElevenFold (three.js r180, WebGL2, plain ES modules). Four designs are made, one run each; Arnaud picks one on a page with pictures from the real game. Your design is in `PART.md`. Nothing goes into the main game before the pick. The homes, shops, walls and towers stay exactly as they are.

## What it must do
1. **Known at a glance.** In a small picture on a phone, in black outline, by day, at night, under the red moon, in stage 1 as well as stage 4: a stranger points at it at once and says "that is the main building". So: another outline, another way of building, another colour than the mills. No round lantern house, no cone roof, no sails, no petals, no blue or rose roof tiles, no row of amber windows round a drum.
2. **Four stages of one building.** `hall-0` is there from the first second of the game and already unmistakable; each stage visibly keeps the one before and adds to it. The same story from small to grand. Raising it must feel like a reward.
3. **It belongs here.** The cloud paradise of Zeus: Olympus floats behind it, white night flowers, a river of stars. Fairy-like, calm, warm. Not a copy of any building from another game, film or brand.
4. **Bigger than everything round it, but in the picture.** The largest shop is 4.9 m high, 4 m wide.

| stage | how high, metres | how wide at most |
|---|---|---|
| hall-0 | 5.8 to 6.3 | 6 |
| hall-1 | 7.0 to 7.5 | 7 |
| hall-2 | 8.2 to 8.7 | 8 |
| hall-3 | 9.4 to 9.9 | 9 |

   Coin slots stand above it while it can still be raised (hall-0 to hall-2): that is why it can't be higher.
5. **The place.** Its middle is at x = 1 m, z = -5.6; your model's origin is there, y = 0 the road, +z to the viewer. Free depth: z -4.2 to +1.6 in the model (behind is the long wall, in front people walk). From stage 1 on the green shell gate stands in front of its right side: everything right of x = +2.6 and lower than 4.5 m is hidden by it. So the entrance and all that matters lie between x -3.6 and +2.4; what is wide goes to the left, behind, or above 4.5 m. A fire bowl stands left in front (x -3.4), a healer's banner at x -7. A building need not be symmetrical, but it must stand firmly.
6. **Light.** Warm light in the entrance and a few openings; at night it is the calm, brightest heart of the town, not a lamp shop. Windows glow by the materials `window` and `lamp`; `light(x, y, z, w, h)` adds a soft glow (few, small). Under the red moon everything turns red: there it must stand out by brightness and shape, because colour alone fails. Judge the red picture first.
7. **Movement: at most one calm thing** (named in PART.md). Arnaud: "too much moving at the same time". Slow, the same at 15 and 144 pictures a second, nothing created while playing.

## Files, yours alone (L = your letter)
- `levels/sky/view/hall-L.js`: replaces the stand-in, same exports. `load()` puts `hall-0` to `hall-3` into `M` (names shared by the game; anything else you put there begins with `hall-L-`). `create({scene, light})` gives `dressed(slot, stage)` (a new stage stands there: hang the moving part on `slot.model`, as `levels/03/view/level.js` does with its vane) and `turn(slot, time)` (every picture, only while it is visible; call `light` here; `slot.m.scale.y` runs from 0 to 1 while a stage rises).
- `levels/sky/hills/hall-L-0.glb` to `-3.glb` (or fewer files with shared pieces), meshopt packed: at most 4 files, 1.3 MB together. No textures.
- `townhall/make/L/`: your Blender script and `NOTES.md`.
The switch is `?hall=L`; without it the level is today's, point for point. Change nothing else: not base.js, not core/, not rules, not other letters.
How models are built here: `ref/land-build.py`, `ref/bl.py`, `ref/pack.mjs` (how you made the mill, with Blender), `levels/sky/view/glb.js` (material name decides the surface: marble or stone, plaster, brass or gold, iron, wood, tile, cloth, "glow | ..." shines), `core/view/mat.js` (KINDS). A material's colour times the vertex colour is the colour.

## Limits
- Triangles: hall-0 up to 9,000, hall-3 up to 18,000 (today 4,700 and 14,600). One solid mesh, one material: at most two more drawing orders than today for the moving part and its glow.
- Good modelling, as in your best work for this game: real thickness, bevelled edges that catch light, cornices, steps, joints, wear painted into the vertex colours, darker under edges and in corners. No bare boxes, no floating parts, no thin lines that shimmer. The backs may be simple.
- Colours calm and clear: not too saturated, not whitish, never grey. A pale wall must not burn out in daylight (it should stay a little darker than the clouds, with warm shade) and must not turn into a white hole at night.
- When the hall is hit, the game puts cracks on the solid mesh by itself (scene `broken`).

## Looking
`./look.sh` orders pictures from the real game (today above, yours below); its first lines say how. Scenes: stage1 stage2 stage3 stage4 red red4 night night4 dusk pay (the coins above it) away left (seen from beside) broken. Films: grow (all four stages rise), walk, redwalk.
First round: big shapes of all four stages as simple masses, one look at stage1, stage4, red. Only when the outline is unmistakable go on to the details. After every look name the three weakest things as a strict art director and repair them. A good version early matters more than the last polish: aim to be done in about 45 minutes.
Test at the end: scale the red and the night picture down to 300 px wide. Do you find the town hall within a second?
Short plain English comments that say why. No downloads, no lasting programs, no git, stop nothing you did not start. At the end write `townhall/make/L/NOTES.md` (at most 15 lines: idea, files, triangles, what is still weak) and answer with the same in at most 8 lines.
