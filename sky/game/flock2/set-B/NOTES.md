# The Sleeping Hills · Flock B
Rebuild from repo/ with `node sky/game/flock2/set-B/build.mjs`. mesh.mjs uses the existing local meshopt encoder.
foes-set.js exports SET. The local view/foe-set.js is its game copy. Bell Ram and Dew Finch keep their original rigs.
Each GLB holds one jointed mesh per distance. Triangles below are near, middle and far. Sizes are bytes.
- lamb.glb · Gale Imp · 1212 / 868 / 766 · 44384. Straw hair, teal leaves, cheeks swell and a wind spiral rolls away in the tumble.
- kid.glb · Jar Nymph · 3604 / 2736 / 2376 · 100804. Wine folds, five streams of hair, bronze jar with a blue rim as she turns.
- brass.glb · Temple Giant · 5748 / 3764 / 2891 · 153904. Honey stone, a gable shield and a broken column wielded two-handed.
The jar hands off at x + face × 18 px, y − 62 px (3.10 m above her feet), z = 0, including the tough variant.
The giant exposes a small sun for the cloud counter. During recovery one arm drum lands on his head.
Use the local flockBars offsets in view/foes.js when integrating these taller models, especially the overhead column.
## Silent takes
Workshop directors in code/ are film-lamb.js (10.4 s), film-kid.js (13 s), film-brass.js (13 s) and sheet.js (day2).
Still times in seconds are lamb 1.73, kid 1.80 and brass 2.80.
## Sound cues in order of warning, action and defeat
- Imp · breath through a reed, short gust, little descending whistle.
- Nymph · rising bronze hum, wet thunderclap, rain spilling over a rim.
- Giant · stone grinding, low crack with a puff of air, hollow stones rolling to a stop.
## Checks and limits
Both facings and sizes passed a 2904-pose sweep per model. The level foot plant and shot origin matched the rules.
At both 30 and 60 fps the first attack hits, the second misses, the jump lifts or overturns, then arrows land.
The silhouette includes the crown and broken capital above the damage boxes. The imp swarm overlaps as it converges.
Rules passed once. All three boss parts were beaten without losing a heart. Both co-op worlds matched in each fight.
Whole-scene workshop cost during the changes to parts 2 and 3 was 5.4 and 8.1 ms per frame, worst 10.9 ms.
Physical iPhone timing remains unverified. The slope can partly hide the fallen shaft while the sun remains clear.
In this folder: three glbs, foes-set.js, build.mjs and mesh.mjs, set.patch (foe-set.js and foes.js as played here, fits ccca4f5; the glbs go to levels/sky/flock), three films, three stills, sheet.jpg, film scripts in code/. Day and night co-op runs matched on today's version.
