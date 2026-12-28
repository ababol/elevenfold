1. Asleep on its cuff, four fingers fold over the flower. The Eye jolts them apart.
2. The wrist rolls over and the fingers take turns carrying the palm low over the road.
3. Little finger first, they close. The thumb locks across them and the fist hangs knuckles down.
4. Each strike rebounds into the next. The last plants the knuckles and the cuff tugs twice.
5. The crane peels the fist upwards. Six porcelain leaves flick back from an amber heart.
6. It dips into the canal and comes up silver. A wide fan cocks sideways towards Sella.
7. Each dart snaps straight out of its socket, then curves tip first to its mark. Neighbours lean apart.
8. The darts keep road order, turn in depth and sway as one fan. The rising palm hides the return to socket order.
9. Each piano lift folds under the knuckle. Four tips strike together, leaving one arch for Sella.
10. The crane stretches the hand open. It waves, curls up asleep and shrinks into the gate light.

repo/levels/09/view/ivory.js keeps all poses in one file. The exposed gem stays at boss.x, 2.2 m up, z = 0.
view/magnets.js puts arena feet behind the hand and brings the striped plate forward to cap the fingertips.
Both use craneHeight, including the kick. The plate eye stays lit while the crane holds the hand.
rules/level.js changes TUNE.boss.apart from 175 to 214 px (+22.3%). All times stay unchanged, including flight at 0.62 s.
rules/hand.js ORDER remains [3, 1, 2, 0, 4]. The little finger points alongside the middle one and leaves after it.
aurora/ivory.glb has 29 joints and 24,032 triangles in four material groups merged into one body mesh.
The hand, impact mesh and halo total 25,132 triangles before ink. Rebuild with sh src/build.sh.
node src/check.cjs checks shots, safe play, every run and hole, launches, contacts, interruptions, releases and the gate.
show/scenes.js supplies the inputs for out/one.mp4, two.mp4, three.mp4 and end.mp4, plus hole0 through hole4.
sh src/pictures.sh builds shape.jpg, holes.jpg and best.jpg in out from the films and the helper stills.
Part two uses the same rules and timings. Five layouts at 60 Hz showed up to two overlapping pull frames and none while held.
