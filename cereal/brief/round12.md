pictures: out/j9/video.jpg out/j11/real.jpg out/j11/real-crop.png out/j11/camp-crop.png out/j11/moods.jpg out/big/real-now.jpg out/big/walk-now.jpg

# Round 12: an open town, wheat further out, one golden field

Round 11 brought real ears behind the figures, a warmer hollow, a camp without the pool and varied ears in front. Figures in `real`, `rush`, `walk`, `meet` stand out better than today. Keep all of that, and the camera, springs, crossings, rules and speed. This is meant to be the last large round: five points, the first three decide.

## 1. The wheat hides the town (`moods.jpg`, dusk and night, second row)
Once a wall beyond a crossing is built, the crop above the canal stays at full height inside the walls. It covers the portal, the catapult, the merchant and the people, the things a player must see and reach. Inside the walls (`uTownL` to `uTownR`) nothing in front of the road may be taller than a hand's breadth above the road's edge: when the wall is finished, that piece is harvested. Low stubble with short grass and a few ears, two or three sheaves at the front edge, no hollow, no bowl, no spray there. The change happens with the building of the wall, over one or two seconds, from the town outwards. Outside the walls the wheat stays high. The edge between both is ragged, over 1.5 m, at the wall. If the wall falls, the wheat may stand again. Check with `dusk`, `night`, `mown`, `town` and with the first and the second crossing inside.

## 2. The walk through the wheat must last the whole game
The walls stand at 28, 87, 119, 166 and 213 m. Once the one at 87 is built, both crossings (36 to 54, 62 to 85) lie inside the town and are harvested: nobody could walk through the wheat any more in the second half of the game, and that walk is what this whole work is for. So there must always be a crossing beyond the outermost wall, until the boss.
- A third crossing, as open and as beautiful as the second: 15 to 24 m, about 140 to 163 (portal at 136, farm bed 148, lamps 145 and 154.5, tower 161, wall 166), or a better place out there. The farm bed gets a small clearing, or the crossing splits around it. The portal, chests, lamps and everything a player must see or reach stay free and visible.
- The canal goes underground there as at the camp, with the same low, overgrown mouths, and the camera rises in the same way.
- Scenery trees that stand too thick there: thin them out or move them, picture only. Trees that can be cut belong to the rules: they stay where they are, wheat grows round their feet, and they must stay easy to see.
- The same crossing code for all places, no copies: a list of stretches. When the third is good and the speed allows it, a fourth beyond the wall at 166: about 188 to 206 (portal 184, farm bed 195, wall 213), so that the walk remains after that wall too. If it does not fit, leave it and say so.
- New scenes in `scenes.json` and `film.js`: `far` (like `real`, but at the third crossing, at the game's own speed) and `farmeet` (like `meet`, there), and `far4` if there is a fourth. Judge `far` as strictly as `real`: whole picture, enlarged beside `video.jpg`, by day, and once by night.

## 3. One field instead of three stripes
In the video the wheat is one gold from the horizon to the lower edge. In `real-now.jpg` it is three stripes: orange brown behind, creamy white in the middle, orange in front. Measured in slices from the horizon down (light of a slice / 95th percentile / hue / saturation / share of whitish points with all three colours above 150):
- video: 176 177 189 171 153 145 156 153 140 / 180 to 202 / 39 to 42 / .54 to .64 / 0 to 2.6 %
- ours: 145 148 **197 185 176 177** 167 163 160 159 146 137 / **219 to 221** in the bright band / 35 to 39 / down to **.45** / up to **13.7 %**
`out/j11/bands.py out/big/real-now.jpg PICTURE_OF_THE_VIDEO` prints both. Wanted:
- No jump of more than 12 between neighbouring slices; brightest slice at most 185; 95th percentile at most 203 everywhere; whitish points under 1 %.
- Hue 38 to 41 everywhere, a little more yellow and less orange than now; saturation .55 to .62 everywhere, no slice below .53. Never grey, never cream.
- The far field lighter and yellower, the middle darker and more golden, so that they meet. The same ears run through; the edges where one kind of plant ends and the next begins must not show as a line in brightness or in size.
- Light and shade come as broad gusts lying across all three, not as a stripe per kind.

## 4. The track and the hollow
- The trodden track behind the figures is white sticks with dark dashes between them (`real.jpg` lower row, `real-crop.png`): the noisiest place of the picture, right beside the figures. In the video the wheat behind the figure simply leans, golden, and stands up again. So: bent ears in the same gold as the field, long and overlapping, lying in the direction of the run, the gaps middle brown instead of nearly black, contrast there no higher than in the field in front. They rise again within one to two seconds, the last bend goes out slowly.
- The right edge of the hollow is cut off straight (`walk-now.jpg`, Sella). In the video long, upright, finely drawn stalks stand there, a few tips lean into the hollow, and the edge is an arc. Fewer, longer stalks instead of short teeth.
- `boss1` (light 68.9 > 65.3, colour 67.6 > 65.1) and `boss2` (light 61.9 > 58.6): today's game is about 5 % clearer; bring both back to today's value.

## 5. The camp
`camp-crop.png`: behind the tents and beside the merchant lie smooth, blurred patches without ears, and the ground is one flat pale sand colour. Give the patches the same ears as next to them, and the ground trodden earth: straw, small stubble, darker at the rims, footprints, a soft shadow under the wheat's edge.

## Limits
As before: rules the same, no flicker, at most 512 files (495 now), computer no slower than today's game, simulated phone no slower than now (it was up to 1.5 ms slower than today in some settings: win that back if you can), figures at least as clear as today, `far` and `farmeet` too, their own light untouched. Only crossings near the camera may cost anything: the far ones are not drawn while nobody is there. The graphics card at most 4 minutes at a time, small orders.

Order 1, 2, 3, 4, 5. Look at least ten times, each time first the whole picture `real`, `walk`, `dusk`, `far`, then enlarged beside `video.jpg`. Complete `cereal/NOTES.md`, answer in at most 12 lines.
