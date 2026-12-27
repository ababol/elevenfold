# Elevenfold 01 • Round 18 • local mix on dd5c3f0

Saved round 17’s pairs in out/big17 and its notes in out/work18/notes17.md. The initial broken title capture is under out/work18/broken. The new pairs, films and optional comparison are under repo/aaa/shots/mix. Nothing published.

## 0. Main’s title and daylight

The title draw sets uFine to zero. Main owns the finish callback and its moon program key, the probe passed to mirror, and the house uniform. Removed the old house lighting from the shared materials, character shading, screen and ground. Ground uses its own name for the shared sun colour. Exiting the title follows main’s mirror schedule. The built title directory and view/title.js compare byte for byte with main. No shader failures in the captures.

The helper requests 2880 × 1326. Both builds cap the canvas at 2717 × 1251. The delivered title pair differs at 14,744 of 3,398,967 pixels including one-code-value differences. All 5,673 differences above that tolerance are on Sella or in the water. Repeats vary, including a full run with 88,689 differences above tolerance. Early frames before the helper freezes animation are a possible cause. Exact pixel equality remains unverified. A separate headless Chrome launch to lock the clock before startup was denied by automatic approval review.

The desktop day check matched the boss and had one point over tolerance at the portal. Camp differed by 0.232%. Phone boss, camp and portal differed by 0.011%, 0.010% and 0.046%. The other comparisons include flags and reflections. Small differences also appear on moving objects and shadows. For example, at the larger size the boss differed at 19,592 points over tolerance. The day check is not a clean pixel match. See logs/day18c, dayp18c and big18c.

## 1. Dusk and moonlight

Retained the leaf pigment and reduced the light in the green channel. Directional warmth fades with the sun. Both the small leaf cards and the solid flooded-garden pads take blue-green moonlight. Sky fill reaches the bank below the grass. Median light from round 17 to 18 in the dusk crops went from 86.5 to 60.9 on near crowns, 66.7 to 40.7 on the orange tree and 27.9 to 41.5 on the bank. No snow lighting changes. Reducing the shared texture does affect some surface detail.

## 2. Cave

The stone in the night garden uses main’s full-resolution rock texture with 81% normal strength. Average absolute horizontal luminance change on the rounded rock was 9.0 main, 1.3 round 17 and 9.2 now. On the wall it was 6.3, 3.9 and 6.3. The cave stays blue. The underlying low-poly outline is still visible.

## 3. Download

The finish atlas now has twelve 80 × 80 layers, 199,018 bytes versus 6,171,368. With park, sunset, night and sky it totals 1,272,089 bytes. Main already includes night. Removed temporal.js and its obsolete packing exclusion. nearest.js still serves other levels.

## 4. Phone

The phone updates the four distant strips more frequently through the steepest part of the sunset fade and on the way back at dawn. The cadence adjusts to frame length. No additional pass. The evening peak on phone went from 36.1 in the first attempt to 23.7, against 28.3 on main. Desktop 17.1 against 23.3.

Three sequential WebKit cost runs at the finest setting on the simulated phone. Times in ms, main → mix. The boss was a separate run. No physical iPhone test.

| Place | Full speed | Slowed | Full orders | Slowed orders |
| --- | --- | --- | --- | --- |
| Town | 4.5 → 4.5 | 21 → 21.5 | 197 → 197 | 182 → 203 |
| Portal | 5.5 → 5 | 20 → 19.5 | 177 → 177 | 134 → 132 |
| Boss | 7 → 7 | 28.5 → 30 | 280 → 301 | 247 → 246 |

Slowed town runs were 20.5, 21, 21 for main and 21.5, 20, 22.5 for the mix. Median cost meets the target with no margin and 11.5% more orders. The runs measure the whole frame. They do not isolate the cost of each extra backdrop refresh. Logs in logs/cost18-1, cost18-2, cost18-3 and cost18-boss.

## 5. Optional Sella change

repo/aaa/title-people.diff touches only levels/01/title/light.js. Applied it temporarily, rendered the title, restored the original file and verified it against main. The 2880-wide comparison shows main above and the patch below. The patch removes fibre sampling and uses broad highlights, with less moonlight on dark garments. It finishes the material before the title wrapper can reintroduce the pattern. The warm rim is fixed in the optional patch. Only the standing pose was checked with the patch. The shipped title film uses main’s original lighting.

## Checks

Phone figure light against the earlier reference went from 47.2 to 61.0 at dusk, 45.1 to 55.7 in the night garden and 93.2 to 116 in snow. Colour scores also rose. The biggest night4 film step was 7.2 versus 10.9 last round. All eight game films and the title rendered without errors. Cave and gallery walks ran by day and night on both paths. See logs/read18, film18, title18, evening18c, ep18c, walk18c and walkp18c.

The mix prepared 174 programs and made none late. Main prepared 174 and made one late. Rules and whole games matched. The helper skipped the names check because ESLint was absent. The first other-level check flagged 13 pictures in level 2. Both levels 2 and 5 reported PICTURES THE SAME on the unchanged rerun. See logs/late18, rules18, others18 and others18b.
