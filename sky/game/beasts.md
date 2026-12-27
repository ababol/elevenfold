# BEASTS: the flock of The Sleeping Hills
Read sky/game/COMMON.md first; everything there holds here.

## Your files (nobody else touches them)
levels/sky/view/foes.js, elite-moves.js (new), and up to 3 more files that begin with `foe-`. levels/sky/models/elite.glb (new), levels/sky/flock/ (new: at most 6 .glb files). Scripts that build models: sky/game/beasts-src/. At most 12 files and 5 MB for the game.
Your ram of the design is sky/kit/own/dawn-ram.glb (source in sky/kit/own-src/). foes.js still has the helpers of level 3 (ease, leg, limb, step, springs, poseFoe): keep what you use. The game draws every monster with flat light and an ink line (view/flat.js). loadBeasts() loads the models and gives back their names; FOES[kind].pose(g, m, s, f) sets the joints.

## The five, one family: wool of cloud, horns and small bells, clear faces, each with its own outline at 40 px
They must be charming and a little dangerous, and easy to see on bright cloud: darker faces and legs, coloured horns, a clean dark edge under the wool.
Sizes: MOBS in rules/level.js (hw half width, h height in px, 20 px = 1 m).
1. lamb, "Cloudlet": a ball of cloud on four thin legs with a dark face; hops, leaps at you, bleats. Many at once: at most 1500 triangles.
2. ram, "Bell Ram": hollow spiral horns like horns of music; warn 0.62 s: it lowers the head, paws, light and air whistle through the horns; act = charge, a real gallop.
3. finch, "Dew Finch": a sleek bird of pale blue and copper, tail like a drop; loves arrows that stand upright. m.robs: it hovers, then flies at an arrow in a hill and pulls it out (m.holds: it carries the arrow, claws or beak at the place the rules put it: x + face * 13, y - 44 px). act with m.vy > 60: folds its wings and dives.
4. kid, "Thunder Kid": a small sturdy goat, storm-grey lilac wool with sparks in it; warn: a ball of storm grows between its horns; act = lob: it butts the ball over the wall (the shot itself: shots with their look in core/view, see how levels/01/view/foes.js or level.js draws `shots`; if you need a hook in level.js or land.js write it in your notes).
5. brass, "Brass Ram": 2.3 m high, a fleece of bronze scales over dark wool, slow, heavy, great horns; attacks walls. Arrows from the front ring off. m.bare > 0: a hill has rolled it on its back, soft pink belly up, legs kicking in the air (2 to 3 s), then it rolls back onto its feet.
What the hills do is the joke of the level and must be FUNNY and readable: m.thrown > 0: it was thrown into the air by a hill: legs stretched, eyes wide, tumbling once, wool lagging behind; then the bump on the cloud (mode 'stun', thrown = 0): flat like a cushion, shakes itself, on it goes. A charging ram runs up a hill and flies off its top.
States: s.warn, s.act, s.stun, s.air, s.go, s.run in metres (feet never slide: leg() and step()), m.flash. Each gait has its own rhythm. `tough` ones have a dark collar with spikes of brass: a clear sign (f.tough).
Eyes that glow softly by night.

## The elite: The Golden Fleece (models/elite.glb, view/elite-moves.js)
3.3 m high, 3.4 m long: a majestic ram with a fleece of real gold curls, a crown of horns, a small storm that lives in its wool. The strongest animal of the flock, comes with the red moon. How such a file is built and called: levels/03/models/elite.glb, levels/03/view/elite-moves.js, core/view/elite.js; the big attack is ATTACKS.sky in core/rules/elite-attacks.js, "The golden leap": 0 to 0.95 s it shakes, lightning crackles through the gold, it crouches; takes off at 1.05 s, lands at 1.9 s on the marked place (move(t, s) is where it is); ring(t): lightning runs along the road to both sides, 1 m high, until 2.95 s. What one sees is exactly what hurts.

Scenes to order: foes, hill, night4, night6, red; the monsters alone from the side and at 40 px; `move:` works for the boss only, so for single monsters order `other` with a scene and code that sets one up (WORKSHOP.md).
