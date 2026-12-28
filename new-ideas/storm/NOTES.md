# Storm Arrow
Shoot through the horseshoe to carry the aurora on the arrowhead.
The hit clamps nearby iron into a kicking ball that one more arrow can break apart.

The gate never steers or slows a shot. Archers can use it from the wall.
Enemies within 8 m rise for 0.46 s and tumble together in 0.43 s. The clash costs up to one health and cannot kill.
The largest survivor sits in the middle. Outer bodies press against its hull and jolt and turn with it.
For two seconds a hit anywhere on the ball hurts everyone. Survivors tumble down and recover for 0.5 s.
The hand grips the arrow for 0.36 s before the plates tear apart. Hit the amber heart twice.

src/gate.py builds repo/levels/09/aurora/storm-gate.glb. Two pivoting arms and a fixed shoe, 1,992 triangles.
Under repo/levels/09, rules/magnets.js handles flight, formation and hits. Other rules touch aurora, level, hand and tide.
View changes live in magnets, foes, world, hand, hand-rig, art and level. Sound cues live in own.js.
The knot, two arcs, sparks and road pulse use pooled meshes and the existing halo. No extra lights.
Run node src/check.cjs test for rule checks. Film cues in show/scenes.js use the Bastion crossbow on road and town.
The camera looks ahead. Sella holds her last draw for 0.285 s. Each filmed rat carries three stolen coins.
Town starts with the archers’ purses full so their volley drops coins. Normal loot amounts and archer shares still apply.
out/ contains road.mp4, town.mp4, boss.mp4 and best.jpg.
Weak spot — in a crowd, overlapping bodies can hide some of the smaller enemies.
