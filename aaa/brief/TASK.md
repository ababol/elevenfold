# AAA rendering for Elevenfold, level 1

You are GPT 6.3 Astra, art director and graphics programmer of this browser game (three.js r180, WebGL2, no build step, plain ES modules). You made its models and movements. The owner, Arnaud, asks for this, word for word:

> Upgrade the entire rendering pipeline to AAA standards. Implement HDRI-based image lighting, physically based materials with normal and roughness maps, realistic contact shadows, atmospheric depth, physically accurate reflections, cinematic tone mapping, subtle bloom, temporal anti-aliasing, velocity-based motion blur, and any other relevant post processing techniques.
> Apply these consistently across every object in the scene. Preserve gameplay and optimise for real-time performance.
>
> Take screenshots from the same spot before and after, compare them, and keep going until the difference is obvious on a phone

Another model makes its own version of the same prompt in parallel and Arnaud will put the two side by side. Yours is judged by the pictures, by how it moves, and by whether it runs. This is a trial copy of level 1 only: other levels need not work with it, but level 1's rules and controls must stay exactly as they are.

The first attached picture shows level 1 today at the nine spots (boss2, day4, flood / forest, garden, night4 / rift1, title, winter). The second one shows the HDRIs you may use.

## Where things are
You work in this folder. `repo/` is the clone, `before/01` is level 1 as it is today (built), never change it. Read first: `repo/README.md`, sections "What a level brings", "The picture" and "Phones and tablets". Then:
- `repo/core/view/screen.js`: all passes after the scene (AO, bloom, tone curve, grading), one half-float target with MSAA and a depth texture.
- `repo/core/view/mat.js`: `solid`, `leaves`, `glass`: ONE material for everything that stands still. Each point carries its kind (`_kj.x`: enamel, brass, stone, wood ...); `tex/detail.png` is a texture array with one layer per surface (normal in rg, light in b), laid on by triplanar mapping. There are no UVs on most models.
- `repo/core/view/flat.js` + `ink.js`: figures (Sella, people, monsters, boss, chests): flat colours, two steps of light, a thin dark line. `people.js`, `kit.js`, `models.js` load them.
- `repo/levels/01/view/world.js`: ground, road, grass, river (`Reflector` + own shader), trees, hills. `areas.js`: the four lands (flood, night, winter, forest). `view/boss.js`, `foes.js`, `globe.js`, `ending.js`.
- `repo/core/view/sky.js`: sky, hours of the day, the environment light made from the sky (PMREM). `view.js`: `light()`, `quality`, `LIGHT` (the phone's steps), `draw3`. `backdrop.js`, `stickers.js`: how a phone saves drawing orders. `main.js`: follows the frame rate.
- `aaa/hdri/`: eight CC0 HDRIs (Poly Haven) as RGBE in PNG, README.md there says how to read them. Copy those you use to `repo/levels/01/tex/`.

You may change anything in `repo/core/view/`, `repo/core/main.js`, `repo/core/tex/`, `repo/levels/01/view/`, `repo/levels/01/tex/`. Do not touch `rules/`, controls, sounds, tests, tools, other levels, `.glb` models or git. At most 8 new files in all (the page holds 512, it has 502). Install and download nothing. New textures: make them yourself with a script (python with numpy/PIL if it is there, or node; on this Mac python with both is `~/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/bin/python3`), and leave the script in `repo/aaa/make/`.

## What "AAA" has to mean here
Everything Arnaud lists has to be really there and to be seen. Not a filter over the old picture: the light and the surfaces must be better.
1. **Image light from HDRIs**, for day, dusk, night, winter, blended with the hour and tinted to the level's own sky so that both agree. Sun direction in the reflections = the sun in the sky. The sun disc is already taken out of the HDRIs, the DirectionalLight gives it. The level's sky, its castle and hours stay recognisable (it may get much better clouds and depth).
2. **Real materials**: proper albedo, normal, roughness, metalness and cavity per kind of surface, at a texel density that shows on a phone: stone with chipped edges and pores, wood with grain, brass with worn highlights, glazed tile, bark, wet earth, snow with sparkle, cloth with weave and sheen, leaves with light through them. No flat plastic, no noise soup. The figures too: skin, cloth, leather, metal and shell must react to the same light as the world, while they stay the clearest thing in the picture. Rework or drop the two-step light and the dark line as you see fit, but the characters' design, faces and colours stay.
3. **Contact shadows and AO** that ground every foot, wall and tuft; better sun shadows (sharp at the foot, softer with distance).
4. **Atmosphere**: height fog and air perspective in the colour of the light, sun shafts where they make sense, depth between the planes. The road plane stays the sharpest and clearest.
5. **Reflections**: the canal is something Arnaud loves. Fresnel, roughness, ripples from normals, sun glitter, shoreline, wet stones and puddles, screen-space or planar as you like. Glass and brass reflect the world.
6. **Tone mapping** (AgX, ACES, Khronos neutral or your own curve), exposure per hour, a colour grade with deep but readable shadows; subtle bloom, wide and soft; a little vignette; no chromatic aberration, no visible grain, no depth of field that blurs anything one plays with.
7. **TAA** with jitter, motion vectors, neighbourhood clamp and sharpening: thin railings, leaves and grass must be calmer than today, without ghosts behind Sella, arrows, or monsters. **Motion blur** from real velocities (camera AND moving bodies), short, never on what stands still relative to the picture, and never so strong that an arrow or an attack is harder to read.
8. History must be thrown away after a cut (`views.snap`, scene jumps, title, camera jumps, resize, change of quality).

## The look
A garden at the foot of a flying castle: Breath of the Wild's readability, the richness of a modern console game. Arnaud wants it CALM and READABLE: Sella, enemies, arrows, attacks (pink flash), portals, coins and signs must be at least as easy to see as today, at every hour. Night and dusk may be moody, not dark mud. No oversaturation, no grey veil, no orange-teal filter. The difference must be obvious when the picture is 560 points wide, at first sight, in all nine spots: look at `out/pairs-*/sheet.jpg`.

## Speed
- On the computer (M3 Pro, 3.4 million points, 120 Hz screen) one picture may take at most 11 ms (`./look.sh time`: "all"), in every scene. Better 9. (Measured on this Mac with other work running, today's level takes 15 day4, 15 forest, 16 night4, 20 rift1, 20 boss2, give or take 2: so 11 stays the aim, and the hard line is: in no scene slower than "before" in the same answer.)
- Phones (`PHONE` in mat.js) must get the new look too, with cheaper means: the HDRI light, the materials, the tone curve and grade, the fog, and a cheap water, contact shadow and anti-aliasing. No more drawing orders than today, and at most 15% more time than today in `./look.sh time phone`. SSR, shafts, velocity pass and the like are for the computer. The iPhone already gets warm: save something elsewhere if you need room. Rules for Apple's chips, learnt the hard way: nothing sent to the graphics chip between two orders of one pass, no getParameter, readPixels or copyTextureToTexture while playing, no new shader program while playing (`warm.js`), no more PointLights, few full-screen passes.
- `quality.set(n)` steps must go on working: each step switches the dearest effects off, and says which in a comment.

## Seeing what you do
You cannot start a browser in here. A helper outside takes the pictures with the real graphics card:
- `./look.sh shots` : all nine spots. `./look.sh shots day4@2 forest@1` : only these; `./look.sh shots phone` : as a phone draws them. Answers with the page's errors (shader errors too) and writes `out/computer/*.png`, `out/pairs-computer/*.jpg` (today above, yours below) and `sheet.jpg` (all pairs at phone size). Other spots: SCENE@SECONDS or SCENE@SECONDS@X, scenes in `repo/core/rules/dev.js` and `repo/levels/01/rules/level.js` (try red, rift2, boss1, boss3, winter with other X, ways).
- `./look.sh motion rift1@2` : Sella runs, jumps and shoots at 60 pictures a second, six pictures in a row at full size: ghosts, smears, flicker. Also for today's version, to compare.
- `./look.sh time` and `./look.sh time phone` : today against yours. Slow; a few times in all.
- `./look.sh rules` : the game plays exactly as before. Once near the end.
Look at the pictures yourself with your image tool, at full size and in crops you cut out, not only at the sheet.

## How to work
Write a plan first (`NOTES.md` here, 15 lines): the pipeline, its passes and buffers, what each costs, what the phone gets. Then build it in this order, looking after each step: linear pipeline and tone curve with HDRI light; materials; shadows, AO; water and reflections; air; TAA; motion blur; bloom and grade; the phone. Then at least five rounds of: all nine spots, name the three weakest things as a strict art director would, repair them. Do not stop at "different", stop at "clearly better": put yourself in Arnaud's place, who knows this level by heart and looks at both pictures on an iPhone. Ask in each round: is anything harder to read than before? Is any surface still plastic? Does anything not belong to the same light?
Write code that others can go on with: short comments in plain English that say why. Do not print large files, do not start lasting programs, stop none you did not start.

At the end complete `NOTES.md` (at most 40 lines): each item of Arnaud's list with where it is in the code, whether it runs on computer, phone or both, and what it costs in ms; the new files; what is still weak. Answer with the same in at most 12 lines.
