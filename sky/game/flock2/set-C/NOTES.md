# The Sleeping Hills · Flock C
Rebuild from repo/ with `node sky/game/flock2/set-C/build.mjs`. mesh.mjs uses the workshop’s meshopt encoder.
foes-set.js exports SET. In the trial level, view/foe-set.js is its copy and view/foes.js imports the three poses.
Keep the corresponding flockBars offsets for the plume, the storm and the raised fists when combining sets.
Each GLB holds one jointed mesh per distance. Counts are near / middle / far triangles, then bytes.
- lamb.glb · Cymbal Dancer · 1306 / 912 / 696 · 43160. Wine hood, split plume, brass discs and a flash on the clap.
- kid.glb · Keeper of the Winds · 4292 / 3195 / 2261 · 113724. Patched indigo leather, moving bulges and a beard blowing in the gust.
- brass.glb · Little Talos · 3840 / 2647 / 1419 · 94108. Cast bronze with a black ship and meander, two fists and a glowing sole.
The storm hands off at x + face × 18 px, y − 62 px (3.10 m above the road at his feet), z = 0, including the tough size.
## Silent takes
Workshop scripts in code/ are film-lamb.js (10.4 s), film-kid.js (13 s), film-brass.js (13 s) and sheet.js (day2).
Still times in seconds are lamb 1.73, kid 1.80 and brass 2.80.
## Sound cues in order of warning, action and defeat
- Dancer · a rising bronze scrape, a sharp cymbal crash, two little discs spinning to a stop.
- Keeper · straining leather, thunder through a whistle, a long wheeze and a cork popping.
- Talos · a deep vessel hum, a double bronze thud, a hollow ringing roll that slows and dies away.
## Checks and limits
Both facings and sizes passed a pose sweep. Planted ankles tracked flat road and the cosine hill. The storm release matched the rules.
At 30 and 60 fps each first attack hit, the next missed, the jump cloud launched or flipped the target, then arrows hit.
The plume and the bag extend beyond the hit boxes. Dancers overlap when they converge. The downhill leg stretches on steep cloud.
Reviewed the three 16-frame previews and the day, night and red-moon views. The hill partly covers a fallen arm, leaving the plug visible.
Rules passed once. All three boss parts were beaten with zero hearts lost and the two co-op worlds matched in each fight.
Whole-scene workshop cost during the changes to parts 2 and 3 was 6.0 and 8.0 ms per frame, worst 10.5 ms.
Physical iPhone timing remains unverified. The workshop records the final films, sheet and stills from the scripts.
In this folder: three glbs, foes-set.js, build.mjs and mesh.mjs, set.patch (foe-set.js and foes.js as played here, fits 156f93b; the glbs go to levels/sky/flock), three films, three stills, sheet.jpg, film scripts in code/. Day and night co-op runs matched on today's version.
