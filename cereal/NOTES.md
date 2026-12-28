# The Threshing Plain · round 12
Level 02 starts in the field. `?field=today` restores the previous field, canal, background and camera.
All changes are visual or for filming. Rules, cuttable trees, camera response, actor lights and running speed are unchanged.

## Planting and harvest
- In `levels/02/view/field.js`, `crossing` lists 36–54, 62–85, 140–163 and 188–206 m. The camp joins the first two covered canal sections. `margin` drives the camera and contact. `cover` drives the banks, bridges and road in `world.js`.
- Each crossing has a separate batch. `W.graze` culls it from the picture and light sheet outside the camera span plus 3 m. The backdrop wraps. The phone drops fill rows and compiles the wrapping rows without the crossing response.
- The later walks leave the portals and chests outside. Farm beds and towers have clearings. The fourth walk ends before the 213 m wall. From that wall to the arena there are only 6 m.
- `W.tracks` reads the age of the new wall. The cut sweeps from the previous boundary in 1.55 s and staggers the last 1.5 m by root. Loaded towns start cut. Broken walls still count towards the game's town boundary.
- Inside the wall the road clears, the rear rows leave room for buildings and the front falls to 10–30 cm stubble with scattered heads and three tied sheaves per crossing. Cut rows skip the contact shader. Chaff stops in town.
- Camp soil combines trampled straw, boot impressions, shaded rims and short stems. Extra rear ranks join the tents and merchant. The grove loses only decorative trees.

## Light and movement
- `sunlight_` carries daylight, distance, broad gusts and hollow depth. `facets_` controls the grain relief. `bounce_` fills the lower stems with light reflected from the clearings. The shared gold curve and highlight limit apply only to wheat.
- At the boss, light reaches under the last row of grain and the upper stone surface behind the red lane catches more sun in `threshing.js`.
- The sliding grid spans 64 × 12 m at four cells/m on desktop and 40 × 12 at three on phone. Red stores pressure, green spring displacement, blue side fall or escort pressure and alpha clearance.
- `lay` holds the direction of travel while pressure fades by 34 units/s. The visible bend eases out between 251 and 176. The springs retain 11.7 rad/s ±15% with damping 1.20/s. `rim` and `lip` vary the longer stems around the hollow.

## Checks
- Across 21 passes I looked at whole real, walk, dusk and far frames before enlarged comparisons with `out/j9/video.jpg` in `out/r12`. The harvest sweep is in `sweep.jpg`. Also checked town, mown, night, inside and inside3.
- `./look.sh strip far 0 4` and `far4` use the real run inputs. `farmeet` stages the same herd as meet farther into the field. `farnight` starts the mown checkpoint at nightfall. Only the walk take slows Sella.
- For pass 21, `out/j11/bands.py out/big/real-now.jpg` gives means 177, 171, 176, 164, 170, 182, 170, 169, 166, 164, 155, 147. Largest raw step 11.35, maximum p95 199, hue 39–41°, saturation .55–.58, maximum pale fraction 0.7%. One daytime view.
- `sprint.jpg` shows consecutive frames 94–105. At 1600 wide, mean luminance SD in x 764–811, y 479–513 on the track was 7.9 against 17.9 at y 553–587 in front. No whole tufts popped in this sample.
- Desktop light/colour in `desk5.txt`, real first, against today's game, real 71.1/77.5 → 73.0/78.2, walk 91.9/84.6 → 95.9/84.8, rush 93.6/87.0 → 99.8/88.9, meet 45.1/52.8 → 62.9/66.2.
- Far 72.3/68.6 → 82.2/74.3, farmeet 86.0/83.1 → 100.5/94.3, far4 83.9/72.3 → 94.2/80.2. Boss1 67.8/66.2 → 70.1/67.5 and boss2 62.2/64.5 → 64.3/68.1.
- Dusk, night, tents and town improved in both measures. Visible area fell from 1.65 to 1.11% in real and 1.75 to 1.54% in tents. Near grain covers legs and the knight can overlap Sella.
- `calm` field mean / worst 1%, desktop 4.27/16.3 → 3.58/17.9, phone 3.40/16.0 → 3.62/19.7. The moving archer contributes. Fine shimmer is still possible.
- 495/512 files. The fallback comparison differed by more than 8 on 0.05% of pixels in tents, 0.02% in herd and 0.13% in boss1.
- Results depend on take order. With real after far4 and farmeet in a separate run, desktop real was 71.7/78.3 → 67.9/73.7. The take with the knight and Sella overlapping is sensitive to the frame sampled.
- Simulated phone light/colour, real 67.7/72.9 → 67.7/73.5, walk 85.8/78.7 → 95.0/84.7, rush 73.2/67.2 → 91.9/83.0, meet 58.1/59.0 → 71.4/68.7.
- Far 64.9/59.9 → 67.4/60.4, farmeet 38.8/46.4 → 35.2/46.6, far4 76.1/65.0 → 93.3/79.0. With farmeet first it scored 63.4/60.4 → 80.3/74.2 instead. Area falls in real, rush, tents, far and far4. See `phone5.txt`.
- 400 rule comparisons and four complete games matched. Both builds won three and lost one.
- Desktop ms/frame at 2332 × 1458, better of two runs, real 10.6 → 8.4, walk 11.1 → 8.9, rush 11.2 → 9.0, meet 11.3 → 9.3.
- Far 11.7 → 9.3, farmeet 11.1 → 8.9, far4 12.2 → 9.9, boss1 14.9 → 12.9, boss2 13.2 → 12.2. All nine used fewer draw calls and triangles.
- Simulated WebKit phone, ms/frame, finest/fine/simple, today → round 12. Full speed portal 4/5/5.5 → 4.5/4/5, city 5/5/5.5 → 4/5/5.5.
- Slowed portal 15/15/15 → 15.5/15.5/15.5, city 19/19/18.5 → 18.5/19/18. The phone used fewer draw calls and triangles throughout.
- Timings vary. Against round 11 the largest regression was slowed city finest, 13.5 → 18.5 ms, also 18.5 in the first round 12 run. Slowed portal simple and city fine each cost 1 ms more than round 11.
- The phone benchmark covers portal and city. Physical phone crossing times remain unmeasured. See `out/r12/checks.txt` and `recheck.txt` for both runs.
