# The Sleeping Hills — The Light Sleeper
Round three changed zeus.js, zeus-pose.js, zeus-rig.js and zeus-lift.js in levels/sky/view.
Zeus also uses zeus-cloud.js, zeus-storm.js, danger.js and levels/sky/zeus/king{0,1,2}.glb.
10 runtime files, 1,605,573 bytes. Rebuild with Blender on sky/game/zeus-src/king.py then node sky/game/zeus-src/pack.cjs.
36 moving joints plus root, six meshes, three halos. Two generated tiles up to 512 px.
Body triangles are 26,730 / 11,134 / 3,593. Fight ceilings with effects are 29,716 / 12,880 / 4,891.
The exit hand and continuous gold cuff use 992 triangles in place of combat effects. Far ceiling is 4,975.
The laugh presses the eyelids into arcs and lifts the cheeks. The shoulders follow the jaw a beat later.
The beard still parts for the sun. The rules, hit timing and boss1 gate scene are unchanged.
The played ending stops on the approach. Sella stays controllable until the player holds E at the exit.
She then steps to the centre before lift-off. The wrist follows the rigged forearm as Zeus closes his eyes.
6,045 geometry samples matched handAt plus lift within 0.000001 m. Tested 59 exit offsets at 15, 60 and 144 fps.
The rules player beat all three parts in 41.3 s with no hearts lost. Co-op worlds matched in each phase.
Reviewed the laugh, change:4 and the lift on desktop and phone. Neither played transition reported sudden jumps.
Earlier isolated Mac medians at 960 × 540 were 4.1 ms resting, 5.0 ms laughing and 5.3 ms lifting.
The lowest detail still has angular fingers. Phone captures are emulated. Joined iPhone frame times remain unverified.
