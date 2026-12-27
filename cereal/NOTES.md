# The Threshing Plain · round 7
Level 02 defaults to the new field. Use `?field=today` for the original. Repaint the atlas and woods with `cereal/make/ears.py` and `woods.py`.
- Round 7 changes only wheat colour in `levels/02/view/field.js`. The grain reads the existing sun, moon, red light, storm and contact shade. Figure and scene lighting are untouched.
- Tune `olive` and `coal` for moonlight and red light. The night blend eases in over 0.48–1. Separate gains for the verge and canal bank keep the ears warm against blue water.
- The arena blends `gold` into `ember` with storm strength. Depth eases over 10–45 m. `blueFloor_` protects dark husks after grading. The phone gains account for thinner coverage and missing contact shade.
- As before, 1.48 m stands overlap at 8–27 m. Wind moves lean and light together over about 9 m every 4.9 s. Pressure around people falls off at 0.81–1.94 m. Tracks fade over 7.5 s.

## Wide areas
Each cell gives light / saturation % / hue ° from mean RGB. Desktop uses `cereal/tools/wide.py` on 2717 × 1251 JPEGs. Phone uses its rectangles scaled to 844 × 390 PNGs. The four control rows compare desktop captures.
All 11 requested ranges hold at all four settings. See `out/round7-wide.csv` for comparisons to two decimals, including today and the extra left areas.

| Area | Round 6 desktop | Round 7 desktop | Phone finest | Phone fine | Phone simple |
|---|---:|---:|---:|---:|---:|
| red behind arch | 84.0/59.5/9.1 | 73.0/69.7/12.4 | 67.8/70.3/12.1 | 67.5/70.3/12.1 | 68.1/70.2/12.1 |
| red verge | 77.0/67.2/15.3 | 73.3/78.0/17.4 | 72.9/79.7/18.2 | 72.9/79.6/18.2 | 75.0/78.0/17.6 |
| night field | 101.7/17.9/56.4 | 98.4/29.2/56.3 | 91.2/29.1/55.4 | 91.3/29.1/55.0 | 92.4/29.1/54.9 |
| night verge | 94.0/28.4/58.4 | 92.9/32.3/56.7 | 90.2/34.0/53.9 | 90.2/34.0/53.9 | 98.1/33.1/53.5 |
| night front | 78.5/13.6/163.0 | 65.6/28.1/65.1 | 63.5/25.0/58.7 | 63.6/24.9/58.8 | 65.0/25.3/57.8 |
| boss2 right far | 138.2/41.2/26.3 | 134.6/57.2/32.0 | 136.3/57.5/32.0 | 136.3/57.5/32.0 | 136.1/57.5/32.0 |
| boss2 right near | 128.4/65.5/33.6 | 121.8/72.7/35.2 | 120.0/73.4/35.4 | 120.0/73.4/35.4 | 119.3/73.4/35.3 |
| title right far | 147.2/44.0/32.5 | 143.6/59.3/35.9 | 146.2/59.9/36.0 | 146.2/59.9/36.0 | 146.0/59.9/36.0 |
| title right near | 136.2/68.6/37.2 | 129.6/75.6/38.4 | 130.5/76.1/38.6 | 130.5/76.1/38.6 | 129.7/76.1/38.6 |
| boss3 right far | 87.7/53.2/25.0 | 81.2/67.7/31.0 | 83.3/68.3/31.5 | 83.3/68.3/31.5 | 83.3/68.3/31.5 |
| boss3 right near | 125.4/71.1/36.2 | 119.6/76.7/36.5 | 119.5/77.4/36.7 | 119.5/77.4/36.7 | 121.7/76.5/36.4 |
| dusk right | 146.1/51.0/29.0 | 146.1/51.0/29.0 | — | — | — |
| wade far | 168.8/51.8/35.3 | 168.8/51.8/35.3 | — | — | — |
| wade near | 180.4/55.8/37.3 | 180.4/55.8/37.3 | — | — | — |
| herd far | 155.5/51.8/36.0 | 155.5/51.8/36.0 | — | — | — |

## Checks and limits
- Reviewed whole red, night, boss2, title and boss3 pairs against today on desktop and all three simulated phone settings. The red verge follows the warm planks, the canal ears read olive, and the distant gold darkens with the arena.
- Clipping in the 11 areas, measured on PNG wheat pixels using a separate colour mask, reached 0.00% above 250 and 0.32% below 5. Extra left areas reached 1.63% below 5. See `out/round7-clipping.csv`.
- Whole rectangles include the arch, rail, mill and water. Empty channels exceed 3% in red arch, red verge, night field and night front. At the phone canal, 22.37% of the rectangle and 0% of the wheat fell below 5.
- Sella’s central sample matched round 6 pixel for pixel in all five desktop JPEGs. `figures.py` used the existing isolated captures. No fresh isolated render.
- 512 files. All 400 rule comparisons and four full games matched. The original switch bypasses the grain shader. Tents / herd / boss1 pixels differing by more than 8 vs today were 0.51 / 1.54 / 1.59%, within 0.01 points of the archived round 6 comparison.
- Desktop calm, sky / field / front means 1.22 / 4.27 / 2.31 → 1.17 / 3.91 / 2.12. Worst hundredth 7.3 / 16.3 / 8.9 → 7.6 / 15.2 / 8.9.
- Timings retained from round 6. M3 Pro town / wade / herd / portal 13.5 / 12.3 / 12.6 / 15.4 → 11.2 / 9.8 / 10.1 / 13.0 ms.
- Simulated phone portal, finest / fine / simple, 6 / 6.5 / 5.5 → 5 / 5.5 / 5 ms. Slowed portal exceeded 10% at 12.5 / 12.5 / 11.5 → 15 / 14.5 / 13.5 ms. See `out/round6-phone.csv`. No physical iPhone test.

## Final check of round 7, measured apart from the maker's own runs
- Rules: 400 comparisons and four full games the same. 512 files. `?field=today` 0.00 % in one run, up to 1.6 % in others, only at moving figures, tracks and reflections.
- Figures (`tools/figures.js`, `figures.py`): light within 1 % of today's in nine of ten scenes, +2.1 % at herd, saturation within 0.6 points.
- Wheat in wide areas (`tools/wide.py`): red saturation 70 to 81, night 28 to 32, boss fights 57 to 81.
- Contrast of figures on the computer: eight of eleven scenes at today's or above. Lower in light at yard (64.5 to 59.0), mown (58.4 to 55.3) and boss2 (60.8 to 57.1). Phone area at tents 85 %, mown 88 %, wade 90 % of today's.
- Time on the computer 0.9 to 2.6 ms a picture less in ten scenes. Simulated phone, two runs: no clear difference, slowed town 6 to 9 % more, slowed portal between -17 and +15 %. Runs of the same build differ by up to 55 %. Not measured on a real iPhone.
- Film and pictures: `shots/final/`.
