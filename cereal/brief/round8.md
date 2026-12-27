pictures: out/strip/wade-from0-side.jpg ref/walk-away-1s.jpg ref/walk-side-10s.jpg ref/r01-4s.jpg out/big/wade-now.jpg

# Round 8: Sella walks THROUGH the field

Arnaud saw round 7 and wrote:

> wheat field i wanted a version where the player can walk through the field on some part of the map, and have really beautiful animation when thats the case, like the video

He is right. Look at `out/big/wade-now.jpg`: Sella runs along a bare earth lane. The wheat is a wall BEHIND her, and in front of her are a rail, a bank and the canal. Nothing touches her and nothing moves because of her. The wading stretch has to become the best moment of the level. This round is only about that. The rest of the field, its colours and its light are accepted: leave them alone.

The two strips are cut from the video, 6 pictures a second, read row by row. `ref/clip-0-14s.mp4` is the same in motion: take more pictures out of it wherever you need them.

## What the video does, seen closely
- The wheat reaches the figure's chest and stands on ALL sides, down to the lower edge of the picture. No path, no rail, no edge in sight.
- **The hollow.** Round the body there is an opening about twice as wide as the body. Its far side is a standing wall of dark, upright, red brown stalks, with a bright fringe of ears on top. This dark niche is what makes a small figure readable in a gold field. It travels with the figure.
- **The near side.** Ears in front of the figure cover the lower third of it. They lean aside and swing over the hips as it passes.
- **The furrow.** Behind the figure a dark, narrow furrow stays, with single bent ears lying into it from both sides. It closes over several seconds, from its far end, and the ears swing as they stand up.
- **Wind.** Broad waves roll over the surface, ears lie over and show their pale side, and the whole field answers. Beside the figure one sees wind and hollow at once.
- **Fast moves.** A dash or a blow lays the wheat flat in a fan, away from the body, pale and streaming, with torn ears and chaff in the air. Then it swings back.

## What to build
1. **Places.** Two or three stretches where the field crosses the road. The first one soon after the first wall, so that he meets it within the first minute; one long one (22 metres or more). My proposal in metres (1 metre = 20 units of the rules): 36 to 54, 62 to 85, 188 to 211. Fixed things there: walls 28, 87, 119, 166, 213; portals 136, 184; camp 59; chests 79.5, 131, 178, 224; farms 21, 34.5, 101, 148, 195; lamps 31, 45, 56.5, 70, 82. Change the limits where something stands in the way. `crossing` becomes a list. Lamps may stand in the wheat. Coins, chests, arrows in the ground, farm beds and build places get their own small clearing.
2. **In these stretches the field runs through from the far land to the lower edge of the picture.** No planks, no bare lane, no rail, no bank and no open water: the canal goes underground there and comes out again on the other side through a mouth made from pieces the level has. The canal stays visible in the rest of the level (a rule of Arnaud's). The change from road to field and back looks grown, over 3 to 4 metres, never cut.
3. **Wheat round the body.** Up to Sella's waist or lower chest behind and beside her; in front of her up to the hip, never over her chest, bow, arms or face. Real ears within about 5 metres of the road: they are what he looks at.
4. **Springs, not a mask.** Each tuft near a body keeps a lean AND a speed (for example two channels each in the travelling map, or a spring worked out from the time since a body passed). Pushed aside early as she comes, brushed forward by her walk, then released: it swings past upright, back, and settles after two or three swings that get smaller. The furrow closes from its far end in 5 to 8 seconds. A step gives small impulses in the rhythm of her feet. Standing still: the hollow gets smaller and breathes with the wind.
5. **Different moves, different answers.** Walk: a neat furrow. Run: longer, ears stream after her. Dodge: a fan laid flat along her way and a handful of chaff. Jump: the wheat closes under her, then a ring opens where she lands. Arrow flying low: a thin line runs over the tips. Soldiers: hollows of their own. Yearlings: a fast furrow with the wheat trembling at its head, so one sees them come. Bulls and drum oxen: a broad lane with thrown ears, straw and dark earth.
6. **Camera.** In these stretches it rises and looks down a little, and may come slightly closer, so that one sees the SURFACE of the field with its waves, the hollow and the furrow. Aim for the proportions of the video: field from about 55 % of the height down to the lower edge, Sella at 70 to 75 %. It eases in and out over 6 metres or more and never swings when she turns round. For this `core/view/view.js` may ask the level one question (say `rise(x)`); a level that says nothing keeps today's camera exactly, in every other scene of level 2 too. Aiming, touch and labels go through `project()`: check that they still fit. View behind Sella (key C) and guide shots: unchanged.
   Seen from higher up, cards must not show as slabs. Tilt, cross or build the near ones so that tufts and ears are seen from above.
7. **Monsters stay readable.** A yearling (1.2 metres high) must be seen as early as today: its hollow is wider, its back is above the wheat. Warnings, reins and red zones lie on top of the wheat. Contrast by `read` at least today's for Sella and every monster in the new scenes.

## Limits
- Rules, controls and figures untouched; `rules` must say the same as before.
- Calm: the field moves because of wind or a body, never by itself. No flicker (`calm`).
- Computer: a new stretch at most 1.5 ms slower than today's build, never under 60 a second.
- Phone: main has got many repairs for the real iPhone since round 7 and they are joined in now. Read README, "Phones and tablets", again (eight strips, `slightly()`, `lighten()`, shapes smaller than a point). The main cost there is triangles smaller than a point and many drawing orders. The look must be the same with cheaper means; the springs must work on the phone too.
- At most 512 files in the build.
- The newer main also changed the light of dusk, night and red moon. Check that the wheat still fits it (`dusk night red boss2`), and repair only what no longer fits.

## Look at it as he will
New scenes for `scenes.json` and `film.js`: `walk` (in from the road, 8 seconds through the long stretch, stop 2 seconds, turn, walk back over her own furrow), `rush` (run, dodge, jump, land), `meet` (yearlings and a bull come through the wheat, arrows), all 60 pictures a second in the film. Cut strips of them, 6 pictures a second, same crop as the reference strips, and lay them side by side with those. Be strict: is she IN the field? Is there a dark hollow with a bright fringe? Do the ears swing after she has passed? Would one walk to and fro only for the pleasure of it? At least six rounds of looking and repairing; do not stop when it is only better than before.

At the end complete `cereal/NOTES.md` (what the springs do, the numbers one can turn, cost on computer and phone, what is still weaker than the video) and answer in at most 12 lines.


## Added on the Mac before the start
**The join with the newer main broke two things; both are repaired, keep the repairs.** (1) `sheet.part` in `core/view/blades.js` now gives instanced cards one number each; without that all wheat had vanished. (2) `slimRoof` thins each set of points once, because `inside.js` now cuts the roof into blocks that share their points. After that: all scenes look like round 7, rules the same, 494 files, 0.6 to 2.6 ms faster than today's build. `before/02` is now built from the newest main, and all of today's pictures are made anew when you order them.

**A cost on the phone that is still open.** The new main draws the old stalks on phones as ONE plain shape (`bunch` in `core/view/blades.js`; its comment says why: the real iPhone starts anew for every instance, 14,000 to 25,000 small ones made the last boss slow). Your cards are still small instances. For the phone, bake them the same way, and the new near wheat too, from the start.

**A new order for looking: `./look.sh strip [phone] NAME [FROM] [SECONDS]`.** Films the new build at 60 a second, 1600 wide, and lays 3 seconds from second FROM beside the video's strips, in the same crop: `out/strip/NAME-fromFROM-side.jpg` and `-away.jpg`, ours left, the video right. The first picture here is round 7 seen that way: it shows the whole distance in one look. The takes are in `cereal/tools/film.js` (`TAKE`), the scenes in `scenes.json`; both are yours to extend, the helper reads them each time. Judge every round of repairs with this sheet at full size, and also with single pictures out of `out/strip/NAME/`.

**What I read out of the two strips, beyond the list above:**
- The hollow does not sit evenly round the figure. It lies AHEAD of it, on the side it faces and behind it in depth: about one body width of dark standing stalks in front of the face. Directly behind the back the wheat already leans in again and touches the cloak. When the figure turns, the hollow swings over to the new side within a few tenths of a second.
- The rim is never a clean oval. Single ears stick out over the dark, at different heights, and each moves for itself. A smooth soft edge would look like a mask.
- The inside is not black: warm red brown (about #5a3216), with upright strokes, a little lighter towards the top. Then, without a transition, the bright ears.
- Bright and dark lie in broad patches over the whole field and travel with the wind. In the bright ones the ears lie over and one sees their pale side; in the dark ones one looks between the stalks.
- A blow: for about half a second whole tufts stream away, pale, nearly pinkish white, twice as long as the standing ears, and there is dark ground with lying ears in a ring round the figure. After it, chaff hangs in the air for one or two seconds.
- In the video the figure is a quarter of the height of the crop, with us a sixth. Coming closer helps, but whoever plays must see monsters as early as today: no more than what still keeps the picture's width ahead of her. Take the lower view of the field from tilt and height first.

**The most common way to fail this round** is a lane that has only become narrower. The test: hide Sella in a picture of `walk`; nothing about the wheat may show where the road runs, except her own hollow and furrow.
