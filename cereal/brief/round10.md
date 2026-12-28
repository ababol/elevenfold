pictures: out/j9/video.jpg out/j9/run.jpg out/j9/fixed.jpg out/j9/wake.jpg out/big/real-now.jpg out/big/meet-now.jpg

# Round 10: the last step, from "good" to "beside the video without an excuse"

Round 9 is good in the big still pictures: open field, sky, dome, readable ears, the right place, the right camera, fast. Keep place, camera, rules, springs, speed and palette. What is left is the few metres round Sella, which is the very thing Arnaud asked for: "the player can walk through the field on some part of the map, and have really beautiful animation when thats the case, like the video". I looked at 60 pictures a second, enlarged. `out/j9/video.jpg` is the video, one picture every tenth of a second: put your own sheet beside it, same cut, every pass (`python3 closeup.py NAME OUT CX CY W H COLS FIRST STEP COUNT SCALE` in this folder makes such sheets from `out/strip/NAME`, after `python3 repo/cereal/tools/frames.py NAME FIRST STEP COUNT`; the video's pictures are already in `out/strip/video`). The weakest first:

## 1. The hollow is a brown board, not a hollow
`run.jpg`, `fixed.jpg`, `wake.jpg`: a flat brown rectangle in front of her face, right edge a straight vertical line from top to bottom, evenly brown, blurred strokes; behind her back there is nothing, she stands before a plain pale wall. In `wake.jpg` (third row) it appears a metre and a half ahead while she still walks on the merchant's carpet.
In the video:
- it is a BOWL round the figure: an oval, about 2.2 figures wide and one figure high, that begins a little behind the back, passes behind the head and is deepest ahead of the hands. The rim is round, nowhere straight, nowhere as high as a wall.
- it has depth of shade: nearly black brown at the foot in front of the knees, brown gold stalks in the middle, warm gold towards the top, no line between the hollow and the field: the shade fades over half a metre.
- the stalks are thin, crisp, separate, slightly fanned out from the body, not parallel. Over the rim hang whole bright ears, bent into the hollow from outside: they break up the edge everywhere. That is the detail that makes it look real.
- when she walks the bowl glides with her because stalks bend; when she turns it swings round within a third of a second, it does not jump to the other side (`fixed.jpg`, fourth row).
- it opens only as far as her body and hands reach. Nothing opens while she stands outside the wheat.

## 2. The wheat behind her does not live
Behind her the wheat stands as if nobody had passed: in `fixed.jpg` I follow the same place for 3.6 seconds and see no ear swing. The springs may be there in the numbers, but nobody sees them. In `real` (7.5 to 11.75 metres a second) this is the only thing the eye has time for. So make it plainly visible: BOTH sides of her way, the tall wheat behind her head as well as the ears before her knees, are thrown forward and outward as she passes, swing back past upright, and forward again: first swing at least a hand's width on the screen (25 to 35 pixels at 1600 wide for the ear tips), second half of that, third just visible, in about 1.6 seconds. Neighbours with slightly different timing (each ear its own period, plus or minus 15 %), so that a rolling wave runs after her and not a block. The undersides of the thrown ears catch the light: a bright crest travels with the wave. Proof: a sheet of one fixed place on the ground, 16 pictures, 1/10 second apart, from the moment she passes, in which one sees the swing without being told; and the tip of five ears as a curve over time.

## 3. Pale patches walk with the companions
`real-now.jpg` and `run.jpg`: a cloud of pale lemon, slightly green wheat goes with the archer and the soldier and lies behind camp and merchant. It looks like fog or a lamp, and it is a colour the field does not have; Arnaud does not like whitish light. Take it away. Companions get the same bowl as Sella, smaller, shared when they run side by side: shade, not paleness, makes a figure stand out here, in the video as well. Purple hood, silver helmet and white hair all stand well before brown gold stalks. For what the yearlings and the bull need: the same, a broad trodden bay with ears thrown aside in front of the chest.

## 4. She runs on the wheat, not in it
`run.jpg`: at full speed one sees her boots and the archer's whole legs, as if they flew over trodden straw. In the video the ears in front cover the figure to the belt, single pointed ears stand up before the cloak, with clear gaps through which one sees blue. Same here, at every speed, for everyone on foot: the row before the knees bends but does not lie down until she has passed.

## 5. The near wheat is soft
Numbers for the front fifth of the picture, 1600 wide: contrast from tuft to tuft: video 22 to 28, our `real` 14, `rush` 22, `meet` 26; darkest twentieth: video 88 to 101, `real` 114. So `real` is the soft one: there the strokes are smears without grains. Ears with a shape there too, bright tips, deep gold gaps, as in `meet`.

## Limits
Unchanged: rules the same, no flicker, no tuft that switches, at most 512 files, computer no slower than today's game, figures by `read` at least as clear as today on computer and phone (`real`, computer, colour contrast is 1 below today: bring it back; taking away the pale cloud must not cost anything, the shade has to do it), figures' own light untouched, calm but never grey. The phone gets the same picture with fewer rows.

Order: 1 and 2 together, then 3 and 4, then 5. At least eight passes of looking at `real` first, then `walk`, then `meet`, each as an enlarged sheet beside `video.jpg`. Stop when someone who sees both sheets for the first time would say "same idea, same quality". Then complete `cereal/NOTES.md` and answer in at most 12 lines.
