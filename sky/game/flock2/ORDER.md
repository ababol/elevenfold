# New monsters for The Sleeping Hills: one sheep stays, the others go

You are GPT 6.3 Astra (high), art director, modeller and animator of ElevenFold. You made the first flock. Arnaud played it and writes: **"also why monster on this level are only sheep? one sheep is good but not five maybe"**, and then: **"same ask astra 6.3 high for variant"**, that is, a few variants to pick from, out of the myths of Zeus, each with a film of its attack.

That is right: lamb, ram, goat kid, brass ram and the Golden Fleece are one animal in five sizes. From now on this floor has five creatures that nobody could mix up, not even in black outline at 40 px.

- **Stays:** the Bell Ram (`ram`), the one sheep. The Dew Finch (`finch`) stays too, it is a bird.
- **Goes:** the Cloudlet (`lamb`), the Thunder Kid (`kid`), the Brass Ram (`brass`). For each of these three places we want three candidates.

Three runs, one set each, and every set fills the three places. Arnaud picks place by place, so a creature must also look right beside those of the other sets.

Read first, and they hold unless this file says otherwise: `sky/game/COMMON.md`, `sky/game/beasts.md`, `sky/game/beasts-NOTES.md`, and the new look of the level, `sky/game/look/2-*.jpg`.

## The three places (the rules do not change, only who fills them)
The numbers are in `MOBS`, levels/sky/rules/level.js, what a cloud does to each is in levels/sky/rules/flock.js. hw = half width, h = height, 20 px = 1 m. The picture may be a little larger than the box, never smaller.

| Place | Box | What it does | What the body must say |
|---|---|---|---|
| `lamb`, the small one | 24 x 21 px | comes in swarms, hops, leaps at you (warn 0.4 s) | light and quick; a clear crouch before the leap. At most 1500 triangles |
| `kid`, the thrower | 26 x 34 px | keeps its distance, lobs a ball of storm over the wall (warn 0.6 s, rest 2 s) | the ball grows where everybody sees it, then flies off in a high arc. At most 5000 triangles |
| `brass`, the heavy one | 56 x 46 px, about 2.3 m | slow, slams walls (warn 0.62 s). Level arrows from the front ring off. A cloud under it turns it over: for 3.2 s (`m.bare` > 0) it lies there helpless | from the front: arrows are useless. Turned over: shoot now! At most 6000 triangles |

## The three sets
**Set A**
- `lamb` = **Myrmidon.** Zeus once turned the ants of an island into warriors. An ant that walks upright on its back legs, in a bronze helmet far too large for it, with a tiny red crest. The swarm marches in step until it sees you, then the order is gone. Leaps head first; the helmet slips over its eyes on landing.
- `kid` = **Telchin.** The storm wizards of the sea who annoyed Zeus with their weather. A plump, seal-like creature with a wise moustache and a wine red sash, sliding over the cloud on its belly. It balances a ball of storm on its nose, lets it grow and flicks it over the wall.
- `brass` = **Nemean Lion.** No arrow goes through its hide. A huge lion, coat of dull gold, mane of storm cloud, a few stars in its fur that join up into the constellation at night. Slams with both front paws. Turned over it is a big cat: soft pale belly, paws in the air, furious about it.

**Set B**
- `lamb` = **Gale Imp.** A child of the winds: round puffed cheeks, swept-back hair, a cape of leaves, no legs but a small curl of wind it rides like a ball. Breathes in (warn), shoots forward on its own breath (leap).
- `kid` = **Jar Nymph.** The cloud nymphs who pour out Zeus's rain. A tall narrow figure with hair of falling rain, dressed in long folds, carrying a bronze jar larger than her chest. The jar hums and glows, she swings round once and the ball of storm flies out of it.
- `brass` = **Temple Giant.** One of the giants Zeus buried under the hills. A body of fallen column drums held together by cloud, a broken temple front worn as a breastplate: that is what arrows ring off. Slams with a column. Turned over, the drums roll apart, the light in its middle lies bare, then it hurriedly puts itself together again, once with a drum in the wrong place.

**Set C**
- `lamb` = **Cymbal Dancer.** The Kouretes danced and made a din so that nobody would hear the baby Zeus cry. A little fellow, almost all plumed hood, with two bronze cymbals and quick feet. Always dancing, always on the beat; opens the cymbals wide (warn) and leaps to clap them round you.
- `kid` = **Keeper of the Winds.** The man to whom Zeus gave the winds in a bag. Small, squat, windblown beard, bent under a leather bag three times his size, which bulges and wants to get away. He sits down on it and the ball of storm shoots out.
- `brass` = **Little Talos.** The bronze guardian Zeus gave to Europa, here a small brother: a walking bronze vessel with a round belly, painted bands like an old vase, tiny head, great fists. No cogs or machine parts (floor 8 has those): cast bronze, green in the folds. Turned over he rocks on his round back like a bowl, and the plug on his sole, his weak spot, glows.

## How they must look
- Family of Zeus: wine red, dull gold, midnight blue, hair and smoke of cloud. Yet every creature has its OWN main colour, and none of them is white or cream: the ground is.
- They stand out by day on pale blue and warm white cloud, at night, and under the red moon. Check all three. Characters are never over-lit; colours calm, never grey.
- Charming and a little dangerous, clear faces, no gore, no skulls. Original designs, no likeness of a creature from a film or another game.
- Not again what other floors have (kinds and heads in levels/NN/view/foes.js; look at their pictures): no boar, hound, moth, crab, turtle, toad, rat, machine.
- `tough` ones wear the dark collar with brass spikes, or the same sign as belt or band.
- Being thrown by a cloud is the joke of the level (`m.thrown`), and each of them must have its own way of flying and landing. The gaits differ as well: marching, sliding, riding, dancing, trudging.
- Same level of detail and the same ink line as the best of the game. Feet never slide.

## Files
Work in your own copy of the branch, not in levels/sky of the shared one. Everything you hand over goes into `sky/game/flock2/set-A` (B, C):
- `lamb.glb`, `kid.glb`, `brass.glb`: at most 200 KB each, built by a script that is there too (`build.mjs` or `build.py`).
- `foes-set.js`: `export const SET = {lamb: {name, pose, stride}, kid: {...}, brass: {...}}`, `pose(J, m, s, f)` as in levels/sky/view/foes.js, taking its helpers from levels/sky/view/foe-gait.js and foes.js. No kind reads anything of another one, so that a pick from three sets can be put together.
- The ball of storm keeps its shot and its path; say in the notes at what height it leaves the thrower.
- `NOTES.md`: triangles, sizes, choices, weak spots, sounds each one would need (warn, act, down).
To see them in the game: in your own copy only, let foes.js load your set in place of the old three.

## Pictures and films
- `sheet.jpg`, 2400 px wide: the three from the side, from three quarters, as black outlines at 40 px beside the Bell Ram and the Dew Finch.
- One film for each creature from the real game, `lamb.mp4`, `kid.mp4`, `brass.mp4`: 1280 x 720, 60 pictures a second, 10 to 14 s, h264, no sound, under 6 MB. Camera a little nearer than in play. Order: it walks in (the `lamb` one as a swarm of five), attacks and hits, attacks again and is dodged, a jump cloud throws it or turns it over, it is shot. By day; the last 3 s at night.
- A still for each, `lamb.jpg`, `kid.jpg`, `brass.jpg`, 1600 x 900, at the best moment of the attack.
Look at every picture yourself. Ask before you stop: would somebody who plays for ten seconds be able to name all five creatures of the floor?
