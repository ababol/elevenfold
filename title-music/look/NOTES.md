# Sella’s evening · 24 December

## Changes after the full evening review

- The far half tips against the side of the stump with its lower end on the grass. Sella draws her glove back around the parked handle, raises her elbow and takes the exposed upper end. The near half and the timing of both pickups are unchanged.
- The two halves land split face down across the coals, offset front to back and turned about 26° apart. The bark and cut ends darken to warm brown by one second after release. The next log gets fresh wood colours on the first blow.
- The incoming float dips up to 16 cm under its former path before rising to the same handoff. The outgoing line is unchanged. In a separate 60 fps projection of the second catch, the minimum distance between the float and painted mouth centres was 14.4 cm in wide view and 13.6 cm in narrow views, measured in the plane of the float.

## Changes after the third film sheets

- The rainbow came from advancing three entries at a time through RGBA buffers. The fourth entry is alpha. The bitten and bone models also store normalized 16-bit integers, so writing a float directly into the array turned a red value of 1 into 1/65535. The raw and roast positions agree exactly in both materials (994 surface vertices and 206 detail vertices). The title now matches materials by name and interpolates RGB with Three.js attribute accessors. This preserves the diagonal roast marks, keeps alpha intact and applies the same glaze to the remaining skin after each bite.
- The fish stays low and outside the cheek during pickup. It comes in to meet the point once the twig clears the lap. At full lift the three bites are higher by 20, 26 and 8 mm. Their timing, the mouth and the chewing controls are unchanged.
- The ribs fall onto the coal bed at 31 cm, roll sideways and darken. Three embers rise as the bones settle inward to 21.2 cm, below the rim. They stay at full size throughout. The banjo lean now counter-rotates both scarf tails to let their embroidered ends hang down.
- After the last blow she withdraws her gloves, sits back at the knees and takes the near half first. The shoulder turns for the far grip 0.40 seconds later. The far half travels around the parked handle as she rises. The wide return of the axe has additional room for her fringe. The blade at rest, cuts, split, landings, throw and refill rule are unchanged.

## Earlier changes

- Both seated legs now solve for a level sole at the lip of the bank. The knees rise and the boots extend over the slope. The legs counter the turn toward the fire. The hands rest on the raised knees and the banjo sits higher on her lap.
- The float travels forward and up outside her cheek on release. The rod, reel, leader and fish keep the existing catch and handoff. The twig lies in the foreground grass, separate from the rod and stones. She lifts it over the rim, threads the carp, then slides her grip back. After eating she lowers the bones from above, draws out the twig and lifts the point before returning it to the grass.
- She roasts in three-quarter view. The fish sits near the upper edge of the flame, rolls a half turn and back and develops amber skin over 3.8 seconds. Three individual embers use the existing fire particles. The bitten and bones variants keep the warm skin colour.
- Each bite takes 1.05 seconds. The mouth opens on approach. At full lift, the portion changes while the mouth is open. The lips close before the food lowers, followed by two small chewing movements. The first bite exposes the half fish, the second cuts a scallop into the remaining flank and the third leaves bones. The stick path stays relative to the chest.
- The rolled cuffs follow the swing of the forearms without taking on the wrist twist. The near shoulder lowers and comes forward on the cross-body reaches. The scarf wrap and clasp sit higher, and the tails counter the bend of the trunk so they fall behind the shoulders.
- The stack is behind the seat, visible when she walks around to collect a log. The block is farther from the banjo to leave space for the split wood. She grips the top log with both gloves, stands, carries it to the block and turns it upright. Each blow opens the top farther while the bases stay together. The halves fan out to either side, roll and settle. She takes each half near its inner end, lifts, walks back and throws both from the last held poses. The stack refills once she covers it, after sitting down.
- The banjo neck tilts away from the entry path. The threading grip is slightly different in portrait to leave daylight between the stick butt and the neck. The rod, float, banjo, twig, bow and axe each keep one resting transform per layout.

## Models and rig

No model files added or changed. The title edits private geometry in memory for the scarf, rig, spare axe handle length, fish colours and second bite. The same carp travels from hook to glove to twig at 1.18 times authored scale. No changes to shared character or ink code, the song or dependencies.

The former browser crash came from an outline sharing edited skin indices but retaining the original 22 bones. The title now adds two ankles and two sleeve joints. All skinned users of each changed geometry receive the same 26-bone skeleton, including the unnamed ink hull. The Node runner exercises outline-first ordering on the phone. The check visits every skin index channel and computes every skinned bounding sphere, including hidden variants and outlines. All 33 skinned meshes in the Node scene passed.

## Checks

All title modules and the three scripts passed `node --check`. The following runs each covered 290 seconds at 1280×720, 390×844 and 890×780 using the decoded GLBs, Three.js rig, ink hulls and the same measurement function as the browser.

```sh
node astra-moves/check-node.mjs
FPS=60 node astra-moves/check-node.mjs
MUTE=1 node astra-moves/check-node.mjs
```

All nine passed. Each included three complete meals, nine bites, twenty blows and four replenishments.

| Measurement | Result across runs |
| --- | --- |
| Minimum seated sole clearance against the shore profile | 0.70 cm left and right |
| Minimum twig clearance | 4.84 cm or more to bowl, 3.53 cm or more to stones |
| Top log exposed at refill | 0 of 14,496 samples wide, 0 of 12,025 narrow |
| Resting halves visible against Sella, stump, axe, banjo and each other | 95.27% and 66.73% wide, 59.61% and 96.38% narrow |
| Maximum fish displacement over the two transfers | 0.0402 cm line to glove, 0.0355 cm glove to twig |
| Fish turn and scale change at transfers | 0.000000° and 0.000000 |
| Maximum gap to any held grip | 0.962 cm or less, near half in narrow layouts |
| Fish to skewer mount and hook to nose | 0.000000 cm |
| Nearest visible meal vertex to painted mouth immediately before each bite | Within 1.67, 1.67 and 0.94 cm respectively |
| Lift and open-mouth controls on the mesh change | Both 1.000 at every bite |
| Mean absolute change of raw fish colour channels | 0.14458 |
| Unheld translation and rotation | 0.000000 m/s and rad/s to six places |
| Largest glove step | 12.99 cm or less at 30 fps, 6.48 cm or less at 60 fps |
| Chopping | Ankle drift below 0.002 mm, impacts on beat to 0.01 ms, edge 3.30 cm into the top |

### Fish colour and wood pickup

Each meal has four colour readings. The test reads linear RGB on the visible portion, including its detail material, before lighting and outlines. It requires red above green above blue in the mean and on each vertex. The pale flesh and ribs are included. Scale error during the fall and settling was zero.

| Stage | Mean linear RGB | Vertices out of order |
| --- | --- | --- |
| Cooked | 0.5150, 0.1668, 0.0403 | 0 / 1200 |
| First bite | 0.5608, 0.2295, 0.1022 | 0 / 1276 |
| Second bite | 0.5608, 0.2295, 0.1022 | 0 / 1276 |
| Bones | 0.6945, 0.4133, 0.2440 | 0 / 608 |

The check reports minima separately for 54.5–56 and 86.5–88 seconds and both repeats 128 seconds later. It samples posed face, skin, hair including both locks, chest and hips against a 2.2 cm radius capsule around the handle and stepped cylinders around the stump, roots and shoots. These are vertex samples against conservative shapes. The tables give the smallest clearance in centimetres across both trips, repeats and clocks.

| Layout | Head to handle | Head to block | Torso to handle | Torso to block |
| --- | ---: | ---: | ---: | ---: |
| 1280×720 | 2.35 | 5.44 | 7.18 | 8.07 |
| 390×844 | 1.73 | 9.59 | 5.59 | 8.90 |
| 890×780 | 1.73 | 9.59 | 5.59 | 8.90 |

The far arm is the right arm in wide view and the left in both narrow views. The upper arm includes the rolled sleeve. The glove and forearm share one joint, so the check separates their vertices at the wrist in bind space. It also checks each part against a box around the axe head in axe coordinates. Only the glove-to-handle measurement starts after release (work phase 7.35, about 54.90 and 86.90 seconds).

| Layout | Part | Block | Handle | Blade |
| --- | --- | ---: | ---: | ---: |
| 1280×720 | Upper arm | 4.56 | 1.45 | 9.05 |
| 1280×720 | Forearm | 4.81 | 0.73 | 6.46 |
| 1280×720 | Glove | 1.34 | 1.87 | 4.95 |
| 390×844 and 890×780 | Upper arm | 4.88 | 1.41 | 7.20 |
| 390×844 and 890×780 | Forearm | 7.04 | 3.39 | 8.97 |
| 390×844 and 890×780 | Glove | 1.70 | 1.16 | 4.18 |

The clearance tests use the bank height function and solid cylinders around the rim and stones, including margins for the twig’s bends, thickness and small shoot. The visibility tests project skinned triangles through the level camera, depth test at 640 samples per metre and ignore grass and decorative outlines. The refill must be entirely hidden by Sella alone. Each half must have at least 50% exposure at rest. The bite check interpolates the mouth position from the face UVs. The free-motion check allows the line, skewer, settling bones, split, fall and toss to drive their loads. It measures translation and rotation, excluding shrinking fuel.

Additional 60 fps spot checks used posed clothing vertices and simple shapes around the props on both sides. During entry the minimum leg or boot distance was 7.2 cm to the rod axis, 3.8 cm to the drum envelope and 7.8 cm to the neck envelope. The twig axis stayed about 70 cm from the banjo in space. A separate projected check found about 4 pixels or more between the butt centre and the banjo envelope during threading and eating on the phone. These are sampled estimates. The gloves naturally touch the handle during release.

## Film landmarks

Seconds from the key press at 60 fps. The first narrow fishing sequence starts about a third of a second earlier. The later fishing times agree across layouts.

| Action | First wide | Next |
| --- | --- | --- |
| Rod grip | 4.55 | 117.42 |
| Fish grip, hook leaves | 9.53, 9.90 | 127.42, 127.78 |
| Rod down, twig grip | 11.53, 12.65 | 129.42, 130.53 |
| Threaded, turn to fire | 15.13, 15.48 | 133.02, 133.37 |
| Bring back from fire | 20.35 | 138.23 |
| Portion changes | 21.72, 22.77, 23.82 | 139.60, 140.65, 141.70 |
| Bones in bowl, twig down | 25.63, 27.27 | 143.52, 145.15 |
| Banjo grip | 28.07 | 148.40 |

First wide wood trip at 60 fps. She releases the banjo at 41.28 s, grips the log at 43.87 s, sets it down at 46.13 s and takes the axe at 46.63 s. The blows land on beats 72, 74, 76, 78 and 81. She grips the halves at 55.22 and 55.62 s, releases them at 57.97 s and covers the refill at 59.20 s. The second release is at 89.97 s. The next round repeats 128 seconds later.

## Visual review

The browser review confirmed the fish glaze, lip coverage and bones settling into the glow. The last three adjustments were checked with the Node adapter and flat-colour projections of the posed triangles. Those projections omit the painted face, ink lighting, grass and translucent flame. The remaining browser comparisons are the far reach, the charred wood in the bowl and the incoming float.
