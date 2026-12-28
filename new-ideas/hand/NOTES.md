# The Ivory Hand
A porcelain hand walks on its fingertips, dips into the canal for a silver glove, then lifts the northern lights.
When the magnet pins its cuff to the road, the hand struggles and a porcelain flower bursts open around a single amber stone.

Dodge the fist, jump the silver slap, then watch the fingers count down to the pointing strike.
Shoot the amber while the cuff is pinned. After the last hit the hand waves and curls around the stone to sleep.
The rules count 3 + 3 + 2 hits. The three films show two hits, two hits and the finishing shot.
Each film stages one attack and a timed catch. The chosen magnet, repeat attacks and level exit still need connecting.
The walking fingers can overlap in profile. The silver uses painted reflections and alloy highlights, and vertex colours carry the amber glow.

Watch out/one.mp4, out/two.mp4 and out/three.mp4. Compare out/shape.jpg or see the last arrow in out/best.jpg.
Rebuild src/build.py with sh src/build.sh. The model is repo/levels/09/aurora/ivory.glb.
One skin, 24 bones, four material groups merged into one body mesh, 22,592 triangles.
The curtain adds 1,728 triangles, the glow two and the shared impact mesh 1,098. Total 25,420 before the ink pass.
Level 09 uses view/ivory.js for posing, coating and cloth, view/ivory-impact.js for dust and silver spray.
view/level.js loads the hand, view/glb.js reads the skin weights and view/world.js quiets the arena wheel.
rules/level.js sets the boss magnets aside. rules/hand.js and rules/tide.js drive the fight. show/scenes.js plays Sella's inputs.
Run node src/check.cjs for hit and dodge checks and node src/contact.mjs for floor contact samples.
node src/fingers.mjs sampled all phases, blends, hit times, releases and sleep at 1/60 s. All 19,630 poses passed.
In 19,202 upright poses neither neighbour bent more than the middle at any hinge. Maximum projected lead in any pose was 6.75% of finger length.
