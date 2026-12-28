A low brass rail ties the left mooring post to the flared foot of the crane.
One round sea-glass lens sits in each foot and one in the striped bell.
Empty cranes stand full height with quiet green glass.
Within reach all three eyes shine turquoise together.
The eyes blink shut on impact. A spark returns to the bow.
Light sweeps up the mast, over the jib and down the twin lines.
The bell nods into a curtain of aurora. Iron backs kick against the striped shoes.
Five catches run across the wide plate. The jib yields and the cables stay tight.
The fingers strain under the plate until release kicks the arm back.
The bell sleeps, then its three slits widen together. City cranes retract.

Rebuild repo/levels/09/aurora/crane.glb with python3 src/crane.py from hoist.
The crane has 2,896 triangles in one game mesh, 3,690 including all preallocated effects on a boss crane.
repo/levels/09/view/magnets.js poses the crane and draws its light. The existing lifted monster poses are unchanged.
No changes to rules, times or spacing. The low eyes are at ±88 px on the road and ±100 px in the arena.
show/scenes.js drives out/road.mp4, out/both.mp4 and out/boss.mp4 with straight shots only.
src/stills.sh extracts out/best.jpg and out/eyes.jpg from the big and near sheets.
node src/play.cjs check runs all films at 30, 60 and 120 steps per second, plus wall, load and boss checks.
The placeholder hides caught fingers. The boss film shows the crane taking the weight and both hits, pending the hand animation.
The five tips share a timer in hand.js. The light ripples across their contacts while their rule positions stay unchanged.
On a joint catch, craneHeight still raises monsters 1.84 m beyond the fingertip stop, so a helper can overlap the bell.
The low winches sit in front of the placeholder wrist as it passes. Check that overlap again with the joined walking pose.
