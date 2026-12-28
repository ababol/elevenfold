# Brontes, second round: better graphics, and real lightning

You are GPT 6.3 Astra (high), art director, modeller and animator of ElevenFold. Arnaud has picked **Brontes** (sky-B) as the elite of The Sleeping Hills and writes, 28 December: **"Brontes but better graphic please, his bolt looks super cheat lol"** (cheat = cheap). So the figure, the idea and the fight stay. The picture must go up a whole class, the bolts most of all.

Start from sky/game/elites/sky-B (elite.glb, build.py, elite-moves.js, elite.patch, film-B.js). Still valid: ORDER.md beside this file, `runs/COMMON.md` and `runs/ATTACK.md` in the elites workshop. Look first at the best this level has, at full size: the bull of lightning in sky-C, Zeus's beard and thunder in sky/game/fights/C, the bolts he throws in sky/game/fights/B, the picked look in sky/game/look/2-*.jpg.

## 1. The bolts (first, and until they are superb)
What is wrong, seen in still-high.jpg and still-hit.jpg: flat paper cut-outs with an orange outline, like a clip-art sign for "lightning"; the blue zigzags behind them are thin even ribbons; the impact on the anvil is a handful of flat triangles; nothing around them is lit; they slide along like stickers.

What we want: he FORGES thunder, and it runs away from him alive.
- **On the anvil:** before each blow a lump of thunder lies on it, white in the middle, blue-violet at the edge, throbbing. It lights his face, apron and beard from below. That is also the warning.
- **The blow:** one frame of white, a flat ring of pressure in the cloud, a real shower of sparks with weight: they fly in arcs, bounce on the cloud, cool from white through gold to dull red and go out. A glow stays on the anvil for a moment.
- **The bolt that runs:** a body of lightning, not a sign. A white-hot core of uneven thickness that finds a new path several times a second, around it finer side branches that fork, reach for the ground and die, a soft halo of blue-violet, a little gold where it leaves the anvil. The front is brightest and has a clear shape. It has depth: branches come towards us and go back, not all in one plane.
- **Low bolts** (blows 1 and 3) eat along the cloud: arcs bite into it, the cloud glows from inside below them and puffs up behind, and a glowing furrow stays for half a second and fades. The third one is plainly the strongest.
- **The high bolt** (blow 2) hangs in the air as a tall arc and runs overhead, with short threads of light dripping down but ending well above her head, so that one sees that standing is safe.
- **Light:** the road, his body, Sella and the nearest trees get a short cool light as a bolt passes. No new light source in the scene if that costs a program; colour and additive meshes are fine. The reflection in the water shows it too.
- It must read against the deep red sky in a tenth of a second. Glow never hides Sella or the red mark on the road.
What one sees is exactly what hurts: rule sky-b in rules.js does not change (low y 0..1, high y 2.1..5.5, half width .7 at `bolt(t, i)`).

## 2. Brontes himself
Same figure, same silhouette, same outfit, visibly finer:
- The eye still reads as a mask with two eye-holes. One single large round eye in the middle of the forehead, with a lid, lashes of soot, an iris with depth and a wet highlight; it looks at Sella, narrows at the blow and shuts when he is dazed. His nose sits below it. Nobody may take him for a man with a mask.
- Skin: not flat orange. Weathered bronze with darker folds, soot on the forearms, small burn marks, a warm rim where the forge lights him.
- Muscles, hands, fingers round the shaft, folds of the leather apron, stitched seams, buckles, worn edges. No balls and boxes pushed together: one body with clean transitions.
- Beard of ash smoke that moves, with embers in its tips that flare when he strikes. A few thick locks, as fine as the new beard of Zeus in fight C.
- Hammer and anvil: forged iron, dented and bevelled, runes cut into the edge that light up from blow one to blow three. The red crescent is set into the hammer like glowing metal, not painted on.
- The three bolts on his belt glimmer; each blow uses one up.
- Weight: hips and shoulders lead, the hammer drags him along, the ground answers with a puff of cloud at every step.
Budget now: 14,000 / 5,500 / 1,600 triangles, 48 joints, 900 KB. Effects 2,500 triangles at most, no new program in the middle of play (tests/late.js), at most 0.6 ms more a picture than today on the Mac.

## 3. How to work
Build the bolts first and look at them at full size, at game distance and as they move (six pictures in a row, a tenth of a second apart). Put every picture beside the old one and beside the lightning bull. Go on until yours is the best lightning in the game. Then the figure. Ask before you stop: would Arnaud still say "cheap" about any single picture of the film?

## What you hand over
Over the old files in sky/game/elites/sky-B: elite.glb, build.py, elite-moves.js, elite.patch (fits today's branch), NOTES.md, the film B.mp4 (same 18 seconds, 1280 x 720, 60 pictures a second, under 8 MB) and the five stills with the same names. New: before-after.jpg, old above, new below: low bolt, high bolt, blow, his face.
