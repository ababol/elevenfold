# The Sleeping Hills · Set A
Build all three with node sky/game/flock2/set-A/build.mjs from repo. mesh.mjs uses the existing local meshopt encoder.
Copy the chosen GLBs to levels/sky/flock. The SET entries in foes-set.js use foe-gait.js and the normal poseFoe reset.
This workshop loads them via view/foe-set.js and adjusts bar clearance in view/foes.js. Keep that clearance for the raised paws and ball.
Each model has one skinned mesh per distance, vertex colours, shared ink and a brass-spiked tough band. No extra textures or programs.

| Slot | Triangles near / middle / far | Bytes | Film seconds | Attack still |
| --- | --- | --- | --- | --- |
| lamb · Myrmidon | 1,240 / 918 / 780 | 43,632 | 10 | 2.25 s |
| kid · Telchin | 3,456 / 2,542 / 1,568 | 85,980 | 11.6 | 4.00 s |
| brass · Nemean Lion | 5,605 / 3,521 / 2,367 | 130,268 | 12 | 3.35 s |

The bronze helmet dips on landing. Five march in daylight, six at night. Sound cues are a crest rattle, a tin knock and a tumbling chime.
The blue seal balances the storm on his nose. The shared ember takes over 62 px above his feet, 18 px ahead at z = 0. Use a rising hum, a wet pop and a wheeze.
The lion rears, strikes with both paws, then kicks on his back for the 3.2 s opening. At night his flank stars join up. Use a rumbling breath, a double thud and an indignant meow.
The workshop records code/film-lamb.js, film-kid.js and film-brass.js. All cut to full night for three seconds. Use code/sheet.js in day2 for the lineup.
The white flashes are the shared warning, dodge and damage cues. Sella also blinks during invulnerability. All three models use opaque surfaces.
The smallest read is the pair of feelers, which overlap in profile. The mane loses some scallops on the lowest mesh.
The shared shot takes over the storm ball’s path and uses the level’s usual ember appearance. The ball itself has no extra light.
Workshop full-scene medians were 6.5–8.8 ms across the two boss transitions, worst frame 11.0 ms. Physical iPhone timing remains unverified.
Rules passed once. All boss parts were beaten and both co-op worlds matched in all three fights.
The final mane appears in out/code-sheet-day2-0-big.jpg and out/code-sheet-night4-0-near.jpg. The lion film preview predates that surface refinement.
In this folder: three glbs, foes-set.js, build.mjs and mesh.mjs, set.patch (foe-set.js and foes.js as played here, fits d6765fa; the glbs go to levels/sky/flock), three films, three stills, sheet.jpg, film scripts in code/. Day and night co-op runs matched on today's version.
