pictures: out/pairs-computer/day4_2.jpg out/pairs-computer/flood_1.jpg out/pairs-computer/rift1_1.jpg out/pairs-computer/title.jpg out/pairs-computer/night4_3.jpg out/pairs-computer/garden_1.jpg
# Round 5: readable first

Arnaud compared all nine places on their iPhone. Their own words: "Most of time today is more readable which is important, but some environment like night garden looks better on aaa Astra or the first sun shaft through cross [the forest], but careful when too much light it become not readable. Be really careful also about reflection in water it's great but sometimes too much réflexion cuz less readable env. Same for title screen a bit too much light and reflection on the water."

What they picked:
- **Today's picture is better**: day4 (town by day), flood (flooded garden), rift1 (portal).
- **Yours is better**: forest, garden (night garden), night4 (dusk), winter, boss2, title.

So the goal changes. No longer "the difference is obvious", but: **one sees at a glance, on a small phone, where Sella, friends, monsters, coins, arrows and the ground are; the beauty stays behind that.** Three layers, always in this order of strength: figures and what one can use, then road and buildings, then trees, hills, sky and water.

## What to change
1. **Town, flooded garden, portal: back to today's picture as the base.** Same brightness, colours and distance haze as today, to be mistaken for it at arm's length. Keep of yours only what does not cost readability: material detail on stone and wood, contact shadows, soft light and shade in the crowns. Seen in the pictures: the crowns behind the houses glow yellow-green and are now stronger than the houses; the iron of the glasshouses is nearly black instead of pale green and grey; long hard shadows cut the road; the people are flatter and merge with the walls. The same holds for every other place by day that has no picture here: look at the whole way from the town to the boss.
2. **Water, everywhere:** a calm surface that belongs to the background. Now it shows a sharp, bright, high-contrast copy of the world, stronger than the bank above it (in dusk, winter and the night garden too). About half the strength of the mirror image, blurred and broken up more towards the front, darker and less colourful than what it mirrors, no white patches of sky in day4, never brighter than the road. Lamps and the portal may keep a soft path of light.
3. **Light:** forest shafts stay, but behind the figures and fading out above the road; no shaft, bloom or haze may lie over people, monsters, arrows or coins. Dusk: the sky keeps its fire, the red light on walls and road about a third weaker, so that knights and Sella stand out. Winter: keep the blue shadows and the evening sky, but the snow where one walks stays plain and bright.
4. **Figures, everywhere:** at least as bright, as colourful and as clearly set off from what is behind them as today. A fine rim of light on their upper edge is welcome. Night garden: they may not sink into the dark.
5. **Title:** glow of the moon and its clouds about a third weaker, mirrored moon, castle and glasshouse about half as strong and softer, water in front dark and calm. Sella is the strongest thing in the picture. New letters are coming: keep the sky quiet and dark from 5 to 40 % of the width and 8 to 45 % of the height.
6. **boss2** was chosen in your version: only water and figures as above; the attacks and red zones must be as clear as today.

## How to check
- **Figures against what is behind them:** draw each spot with and without the people, monsters and arrows; the mean difference over the points that change, in light and in colour, may in no spot be lower than today's. Build that tool as aaa/tools/read.js (phone and computer) and put the table, today against yours, in NOTES.md.
- `python3 aaa/tools/bands.py FOLDER` on phone pictures: fine contrast of the water not above today's in any spot (round 4: up to twice as much); light of the middle stripe in day4, flood, rift1 within 5 % of today's.
- Look at every pair shrunk to 844 wide, one second each: what does one see first? It must be Sella or a monster, never the water or a tree.
- In motion: a fight at the portal and one in winter, 20 pictures each.

Rules, saves, layout and models stay as they are. Speed: in no scene slower than round 4. At the end `shots`, `shots phone`, `time`, `time phone`, `rules`. At most four rounds of pictures. Update NOTES.md, answer in at most 10 lines.

## Measured on round 4 (from the Mac)
`aaa/tools/read.py out/computer` or `out/phone` (the Python with Pillow named in TASK.md) prints light, contrast ("spread") and fine detail ("busy") of land, people and water, today > now. This brief replaces the shorter one of a few minutes ago, whose run was stopped at once.
- Contrast of the water, today > round 4: day4 .09 > .17, flood .13 > .17, night4 .10 > .16, garden .09 > .16, winter .10 > .17, title .11 > .20. Its fine detail: day4 4.3 > 6.7, garden 2.9 > 5.7, winter 4.1 > 7.0. This is what tires the eye: contrast at most 1.15 times today's, fine detail not above today's.
- The band where people walk is busier than today: day4 8.7 > 10.0, flood 6.6 > 7.9, forest 5.7 > 7.0, title 4.0 > 6.4. Calm the grass tips, stone joints, spots of light and hard shadow stripes behind the figures before you touch the figures themselves.
- Reeds and small lily pads are often the most vivid green of the picture: duller and darker than the edge of the path.
- Arnaud loves the mirror images in the canal: quieter, but they must still be there.
- Also at the end: `motion rift1@2`.

**aaa/tools/read.js is already there**, written on the Mac, because your sandbox opens no browser: `./look.sh read` and `./look.sh read phone` compare people and monsters with what is behind them, today > now, for all spots or the ones you name. Do not write another one; correct it if it measures wrongly.
