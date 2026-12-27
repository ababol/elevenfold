# The Threshing Plain · third field pass
Level 02 starts with the new field. Add `?field=today` for the previous road, crop, castle and sky.
The build contains 512 files versus 508 originally. The additions are field.js and three paintings.
Repaint from repo with Python and Pillow using cereal/make/ears.py and cereal/make/woods.py.

## Picture and tuning
- In levels/02/view/field.js, loadField loads the textures. plant installs the crop, turning field, tracks and density controls.
- row sets the spacing, height and width. Twelve atlas cells hold loose, dense, far and waterside ears, stubble and upright sprays in pairs.
- Staggered seed heads and taller stems break up the verge. The outer roots overhang the slope at different depths.
- The red, green and blue channels of straw.png hold ground litter, the dry bank with roots and pebbles, and the pattern of cut rows.
- Cut stalks stand about 8–12 cm high. A narrow part of each atlas tile keeps the gaps sharp after filtering.
- breeze travels about 4.6 m/s with a crest every 4.6 s. The bright face turns into view, then a darker wake passes.
- The light sheet samples the shared sun and cast shadows per tuft. Warm fill softens shade. Cloud noise spans roughly 24–31 m.
- The earth crossing runs from 43 to 68 m. The camp and stall keep their clearings, leaving about 12 m continuously planted.
- Feet on the boards leave no trail. On earth the pressure map holds depth in R and direction in GB. The hollow shades the roots.
- Pressure drops by 34/255 per second and is squared for a slow finish at 7.5 s. Heavy stamps reach 2.45 × 4.15 m from centre.
- Coins, chests and arrows keep their own clearings. The verge takes at most 13% pressure. The raised platform stops new footprints.
- The moving map is 256 × 48, or 120 × 36 on phones. Scrolling far away loses old prints. The chaff pool holds 48 pieces.
- Phone cards use four vertices and split at 12 m for the backdrop. Desktop uses six. Quality removes extra fill first.
- Three wooded slopes extend below the horizon. Storm colour comes from the sky and castle haze. The outer crop hides the rotating ground edge.

## Checks with look.sh
- All 432 rule comparisons and the whole-game runs matched. No edits to rules, core, controls, sound or figures.
- Switch measured 0.00% of pixels differing by more than eight levels in tents, herd and boss1.
- Reviewed all scenes at native size, plus phone shots and motion strips. The big order saves 2717 × 1251 here.
- Brightness in 600 × 200 crops on a 0–255 scale, mean ± standard deviation. Some samples include passing figures.
- r01 at (75,800) 154.9 ± 30.8, herd at (590,725) 160.0 ± 37.2, tents at (250,700) 144.1 ± 36.9, wade at (480,686) 150.4 ± 37.0.
- M3 Pro 2332 × 1458, best of two medians in ms. All 16 scenes improved by 1.0–2.7. Medians cannot guarantee every frame.
- Wade 11.4 → 8.8, herd 12.0 → 9.3, boss3 15.0 → 14.0, portal 15.7 → 14.7. The title ran first for this test.
- Simulated phone medians in ms, finest / fine / simple. Draws fell by 15–35. No physical iPhone test.
- Full speed town 5 / 5.5 / 6 → 5 / 6.5 / 6. Fine exceeded +10%. Portal 5 / 6 / 6.5 → 4.5 / 5 / 6.
- Slowed town 20 / 21 / 19.5 → 20.5 / 20.5 / 18. Portal 17 / 15.5 / 15.5 → 15.5 / 15.5 / 14.5.
- Timings varied. On the earlier run simple town improved from 6 to 4.5 but slowed portal went from 9 / 9.5 / 9 to 13 / 14 / 13.
- Phone read passed herd and boss2. Wade light contrast rose 48.6 → 53.1 and colour 44.7 → 51.0. Figure area fell 2.28% → 1.96%.
- Phone herd measured 4.28% → 4.06% area, within test tolerance. Tents missed on area at 2.45% → 2.21%.
- Desktop read passed boss2. Light contrast missed at wade 71.3 → 66.4, herd 66.7 → 63.0 and tents 75.0 → 64.9.
- Calm measured more movement. Desktop field / front 4.27 / 2.31 → 4.72 / 2.51 and phone 3.93 / 2.09 → 4.79 / 2.58.
- Compared with the reference, bent heads still move in groups, some arches repeat near the canal and the phone trail looks flatter.
- I kept the warm dark tracks and the lower phone verge. The figure-area and contrast targets remain partly unmet.
