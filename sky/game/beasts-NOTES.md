# The Sleeping Hills · Beasts
Nine game files, 672,357 bytes. No new textures, dependencies or rule changes.
levels/sky/view/foes.js loads and poses the five. foe-gait.js plants the hooves.
levels/sky/view/elite-moves.js poses the Golden Fleece and draws its lightning.
Rebuild with node sky/game/beasts-src/flock.mjs using mesh.mjs and the local meshopt encoder.
Each model has one painted skin. Triangles from near to far, before phone simplification
- flock/lamb.glb   1285 / 1191 / 883
- flock/ram.glb    5835 / 3735 / 1860
- flock/finch.glb  1410 / 968 / 724
- flock/kid.glb    4573 / 3107 / 1830
- flock/brass.glb  5492 / 3612 / 1985
- models/elite.glb 8080 / 4008 / 2299, plus 432 instanced triangles during the hit
All boss parts beaten and both co-op worlds matched. Checked desktop and phone poses, zero dt and lightning bounds.
Workshop cost on Mac, boss fight and transitions in this copy, median 6.0–8.1 ms, worst 13.1 ms.
Two late programs during part 1 roar at 2.39 s, ShaderMaterial and cloth. Check warm-up in the combined level.
Twenty trotting animals took 0.063 ms median for poses alone in local Node. Sustained iPhone FPS unverified.
The land in this copy still uses green trees and smooth ground. Check hoof depth against the combined clouds.
The Kid hands the shot to core's ember at release. A separate airborne storm would need an ember hook in core/view/view.js.
The finch lifts to the held arrow tip. Its body can sit above its health bar. The smallest horn bands soften on phones.
See out/code-dawn-hill-0_31-near.jpg and out/code-gold-hill-0_8_1_48_2_4-phone.jpg in the beasts workshop.
