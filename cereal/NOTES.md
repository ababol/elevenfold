# The Threshing Plain · fourth pass
Level 02 uses the new field by default. Add `?field=today` to compare with the original level.
The build has 512 files versus 508 originally. The additions are field.js and three paintings.
Repaint from repo with Python and Pillow using cereal/make/ears.py and cereal/make/woods.py.

## Picture and tuning
- In levels/02/view/field.js, loadField loads the textures. plant installs the rows, turning field and tracks.
- row sets spacing, size and atlas cell. The 1.48 m standing rows mix the two paintings progressively from 8 to 27 m.
- In ears.py the three prominent heads in a near bunch use 1.52× scale. Shorter shaded kernels and leaves fill the gaps.
- Dark roots hide gaps at the planks. Bundles buried in clearings disappear before isolated crowns can show.
- Space the last verge row at 51% of tuft width. The drooping ears on the water side keep their own scale.
- The light sheet shades each clump once. Warm fill limits green in shade. Cut rows get bounced light on the earth.
- In level.js, staged moves the shared depth veil beyond the wheat, including the wider turning plain.
- breeze has a 4.6 s period. The main lean coefficient is .165. Filtered kernels and a softer recoil reduce shimmer.
- Phones skip two fill rows at the banks and every third remaining row past 17 m. Each card uses four vertices instead of six.
- The 43–68 m crossing includes the camp clearing. Boards take no prints. Tracks close over 7.5 s at 34/255 per second.
- The map holds pressure in R, direction in GB and immediate clearance or herd shade in A. The fringe dips at boots.
- It covers 64 × 12 m at 4 samples per metre, or 40 × 12 m at 3 on phones. Old prints drop off as it scrolls.

## Checks with look.sh
- All 400 rule comparisons and four full-game runs matched. No edits to figures, controls, sound, core or rules.
- The final switch check rounded to 0.00% of pixels differing by more than eight levels in tents, herd and boss1.
- Reviewed all 16 scenes at 2717 × 1251 and on simulated phone, plus wind and crossing strips.
- out/cut-compare-round4.jpg shows 600 × 200 crops at 2×, in order r01, herd, wade, original wade.
- out/cut-compare-phone-round4.png shows corresponding phone crops at 4× and r01 downsampled to match.
- Luma on 0–255, mean ± SD and share below 115. The game crops include figures and the edge of the road.
- r01 (75,800) 154.9 ± 30.8, 10.9%. Herd (1000,740) 167.6 ± 41.0, 12.8%. Wade (500,700) 154.6 ± 44.3, 20.9%.
- Computer read passed at wade, herd and tents. Light 71.3 → 71.4, 66.7 → 67.4 and 74.9 → 73.6 within tolerance.
- Phone tents passed. Phone wade missed on area 2.28% → 1.81% despite visible boots and stronger contrast.
- Wade phone light rose 48.6 → 57.7 and colour 44.7 → 55.2. I kept the figures unchanged.
- Calm field / front, desktop 4.27 / 2.31 → 3.90 / 2.26, phone 3.93 / 2.09 → 3.76 / 1.95.
- The separate sky and far land reading rose slightly, desktop 1.22 → 1.27 and phone 1.02 → 1.06.
- M3 Pro 2332 × 1458, best of two medians in ms across 16 scenes. All faster by 1.1–3.0.
- Wade 12.4 → 9.4, herd 12.7 → 9.8, boss3 16.0 → 14.8, portal 16.6 → 15.5. Individual frames can vary.
- Simulated phone medians in ms, finest / fine / simple. Both final runs are in out/round4-phone.csv. No physical iPhone test.
- Repeat full speed town 6 / 7.5 / 7 → 6 / 4.5 / 5, portal 7.5 / 8.5 / 5 → 5 / 6.5 / 6.5. Simple portal alone exceeded +10%.
- Repeat slowed town 17.5 / 18.5 / 12.5 → 14 / 13.5 / 11.5, portal 15 / 14 / 13 → 11.5 / 12 / 10.5. Draws fell in both runs.
- The first final run missed six budgets, including slowed town finest 13.5 → 20 ms. Even without plants that scene took 18.5 ms.
- The herd crest still looks brighter than r01. Stems repeat along the planks and some flattened patches have straight edges.
- Individual beards are less distinct at phone size. Groups bend together more uniformly than in the reference.
