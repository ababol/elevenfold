# The Threshing Plain · second field pass
Open level 02 normally. Add `?field=today` for the old wheat, ground, road, castle and sky.
The build has 512 files including field.js and three paintings. No reference material ships.
Run cereal/make/ears.py and woods.py from repo with Python and Pillow to repaint them.

## Tuning the picture
- In levels/02/view/field.js, loadField loads the paint. plant installs the grass, quality, tracks and turning field hooks.
- row sets width, height and density. Atlas pairs 0, 2, 4 and 6 are loose ears, dense tufts, far clumps and tall waterside ears.
- Drooping heads, overlapping grains and beards are painted into the cutouts. Curved cards share one bladeSheet light sample per tuft.
- breeze sets wave speed and recoil. Lean brings the pale faces into the sun. The same gold reaches the ground in the distance.
- The level's staged hook reduces the daytime depth veil. The field uses shared sun, shadows and night. No new lights.
- clearings bakes a 1536 × 160 footprint map from placed props and landmarks. A separate root gradient shades the canal slope.
- crossing replaces 43–68 m of planks with earth. The first 12 m have continuous hip-high wheat. The camp and stall keep clear floors.
- The moving RGBA map is 256 × 48 at 4 cells/m, or 120 × 36 at 3 cells/m on phones with updates capped near 26 Hz during normal travel.
- R holds pressure, GB the fall direction and A the short glint of disturbed straw. Stamps take the maximum. Camera travel can erase old tracks.
- Pressure falls by 34/255 per second and is squared for a slow finish at 7.5 s. Sella has a half-metre core, bulls a 2.45 × 4.15 m radius.
- Above z = 1.96 the rail verge takes at most 13% pressure. Coins, planted arrows and chests have their own stamps.
- chaff reserves 48 pieces for charges, impacts, dodges and landings. The raised platform stops ground stamps.
- The turning field uses staggered, angled tufts in one draw. The three wrapped tree lines stay with the castle as the plain turns.
- Phones split at 12 m for the backdrop and use four corners per card. Desktop uses six. Quality drops fill rows first.

## Checks and limits
- 400 comparisons across four seeds matched, as did four full rules runs. No edits to rules, core, controls, sound or figures.
- Switch differences above eight levels were 0.50% of pixels at tents, 1.56% at herd and 1.59% at boss1. Earlier runs varied.
- Reviewed native crops and film strips through more than five passes. The 2880-wide order saved 2717 × 1251 frames here.
- Brightness in 600 × 200 crops, mean ± standard deviation on a 0–255 scale, with top-left pixel coordinates.
- Reference r01 (75,800) 154.9 ± 30.8. Herd (590,725) 152.2 ± 36.0. Tents (250,700) 159.1 ± 34.3. The last two began at 173.7 and 171.3.
- Below 105 the shares were 7.6%, 12.0% and 7.8% respectively. These samples include passing figures when present.
- Desktop read passed all four. Light contrast went 71.3 → 75.2 at wade, 73.8 → 74.5 at tents, 65.5 → 65.5 at herd and 59.3 → 59.2 at boss2.
- Phone read passed tents and boss2. Wade and herd gained contrast (48.6 → 65.5 and 55.2 → 60.9) but failed on figure area (2.28 → 1.81% and 4.92 → 4.19%).
- The phone uses a shorter second row next to the road. It still hides some lower legs.
- M3 Pro 2332 × 1458, best of two 60-frame medians. All 16 entries improved by 0.4–2.6 ms.
- Crossing 10.9 → 8.5 ms, herd 11.5 → 9.0, boss2 13.3 → 12.1, portal 14.1 → 13.2. Medians cannot guarantee every frame.
- Simulated phone medians in ms, finest / fine / simple. Draws dropped by 16–25. Timings varied between runs.
- Slowed portal 14 / 13.5 / 11 → 12 / 11 / 12. Slowed town 19.5 / 18.5 / 16.5 → 16.5 / 16 / 16.5.
- Full speed portal 5 / 5.5 / 6.5 → 4.5 / 6 / 5. Town 4.5 / 4.5 / 4.5 → 4.5 / 4.5 / 5.5. Simple town exceeded +10%.
- Calm, lower is steadier. Field / front on desktop 4.27 / 2.31 → 4.19 / 1.94. Phone before the second-row trim 3.93 / 2.09 → 4.00 / 1.73.
- Compared with the reference, the clumps still repeat and projected shadows can step across them. Disturbed straw looks pale in a crowd.
- The helper's title after boss3 can repeat the last fight. No physical iPhone test or manual end-to-end playthrough.
