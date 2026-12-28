pictures: out/j9/video.jpg out/j12/hollow.png out/j12/walk.jpg out/j12/far.jpg out/j12/steps.png out/j12/ground.png out/big/real-now.jpg out/big/far-now.jpg repo/cereal/shots/round11/real.jpg

# Round 13: the hollow, and life in the gold

Round 12 did it: the field is one gold, the track is calm, the town is open, there is wheat to walk through beyond every wall, figures stand out better than today nearly everywhere. Keep the averages of the colours, the track, crossings, harvest, camera, springs, rules. Four things remain. The first two decide whether the level can stand beside the video.

## 1. The hollow is a black hole
On the golden field it now looks burnt, and it is in the middle of every picture. `hollow.png`: left four times the video, right four times ours (`walk`, `real`, `far`, `far4`). `out/j12/hollow.py` prints the measurements:
- video: light 106 to 138, median 101 to 143, darkest twentieth 43 to 65, points under 50: 0 to 10 %. From top to bottom 166 or 130 down to 90: light above, dark only at the foot.
- ours: light 57, median 45, darkest twentieth 16, points under 50: **55 to 57 %** (`walk`, `far4`), `far` 38 %, `real` 18 %. Equally dark from top to bottom.
Wanted:
- What the video shows there: a wall of long, thin, upright stalks, side by side, each a fine vertical line of light and shade, warm ochre and red brown (#8e6b45 to #ad863c, foot #5a3a1e), the ears of the field hanging over the upper edge. No short teeth, no spear points, no olive, no black.
- Light 105 to 125, points under 50 at most 10 %, all of them at the foot behind the knees. Every quarter from top to bottom darker than the one above: about 145, 120, 105, 85.
- The edge is a soft arc: the stalks at the rim lean outwards a little and carry the gold of the field, over about half a metre. No straight side at the right (`walk.jpg`).
- Same at every crossing, for Sella, companions and monsters. Behind a monster that has passed, the hollow closes like the track, golden, no dark patch that stays (`far.jpg`, last picture).
- `read` has room for this: most scenes are 4 to 17 % clearer than today. None of the scenes may fall below today. `real` has the least room (73.0 against 71.2). If a figure needs help there, darken only close behind the head and chest, softly.

## 2. The gold is flat
The field became one gold, but an even mustard yellow with a touch of green: hardly any brown between the tufts in the middle band, no pale crests, no broad patches of light and shade wandering over it. Round 11 (`shots/round11/real.jpg`) had stripes, but it glowed. The video has both: an even average AND strong life inside it. `out/j12/life.py PICTURE X0 X1 Y0 SLICES` measures it slice by slice (spread = 95th minus 5th percentile of light, tufts, strokes, gusts, the darkest and the brightest tenth). Clean wheat, near to far:

| | video | round 12 `real` | round 12 `far` |
|---|---|---|---|
| spread, middle band | 87 to 119 (only the calm strip far behind: 36) | 36 to 62 | 34 to 55 |
| spread, front | 98 to 111, once 73 | 62 to 94 | 68 to 113 |
| tufts, middle / front | 9 to 14 / 13 to 21 | 7 to 10 / 10 to 15 | 5 to 7 / 9 to 24 |
| gusts, middle | 12 to 20 | 2 to 5 | 4 to 7 |
| darkest tenth | #966e2e #6f4512 #6a3c07, hue 32 to 37, sat .69 to .93 | #ba954a #a3803c #8a692d, hue 38 to 40, sat .60 to .72 | #bf9a4c #a37f3c, hue 39 to 41 |
| brightest tenth | #f1cf75 #e9c36d, hue 42 to 43, sat .51 | #e8be69 #e5ba67, hue 40, sat .55 | the same |

(The slices of `real` at 0.56 and 0.63 contain a figure and do not count.)
Wanted: averages as in round 12, life as in the video.
- Gaps between the tufts deep and red brown (hue 32 to 37, saturation .7 to .9), not olive and not pale. Crests of the ears light and warm yellow, 95th percentile up to 205, never whitish (whitish points under 1.5 %). So the hue goes from red brown below to yellow above, along every stalk. Average hue 38 to 40.
- Spread 85 to 115 in the middle band and in front, tufts 10 to 15 in the middle, 14 to 21 in front. By light and shade of whole tufts, not by noise of single points: strokes stay where they are (7 to 15), otherwise it flickers.
- Gust bands: broad (6 to 15 m), slanting, crossing the whole field from the horizon to the front without a break at the edges of the kinds of plants. Two or three of them in every still picture, 20 to 30 of light between a band and its neighbour, `gusts` 10 to 18 in the middle. In the film they roll visibly with the wind across the field, in the same direction as the bending of the ears, so that light and movement belong together. The figures' own light is untouched, and behind a figure a band may not swallow it.
- The smooth patches in the middle band filled with ears: in `real-now.jpg` left of the archer above the boards, and right of the soldier.
- No stripes again: neighbouring slices still at most 12 apart on average, measured over the whole width.
- The phone gets the same life.
- Day, dusk, night and red moon: the same life in their own colours.

## 3. Steps in the edge of the wheat
`steps.png` (`far4`, the edge behind the boards, on the left): the wheat ends in rectangular steps with a smooth brown bar behind. A ragged edge as at the other crossings. Look at all eight ends of the crossings, and at the edge behind the camp.

## 4. The ground in front of the town
`ground.png` (`dusk`): the harvested strip lies in dead straight horizontal bands of light and dark brown. Break the bands: uneven rims, stubble rows running slightly slanted and in bows, straw and a few wheel tracks across the edges, the same soil colour with soft patches.

## Limits
As before: rules the same, no flicker, at most 512 files, computer and simulated phone no slower than now, figures at least as clear as today, the graphics card at most 4 minutes at a time. On the simulated phone the slowed city at the finest setting took 5 ms more than in round 11: look for the reason (crossings that are not in view should cost nothing) and win it back if it is real.

Order 1, 2, 3, 4. Look at least ten times at `walk`, `real`, `far`, `rush`, and at moving strips of `far` for the gusts, enlarged beside `video.jpg` and as whole pictures. Complete `cereal/NOTES.md`, answer in at most 10 lines.
