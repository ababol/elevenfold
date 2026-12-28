# The Threshing Plain · round 13
Level 02 starts in the field. `?field=today` restores the old wheat, canal, background and camera. Round 13 changes only `levels/02/view/field.js` and these notes.

## Planting and movement
- `crossing` lists 36–54, 62–85, 140–163 and 188–206 m. The camp joins the first two covered canal sections. `margin` drives the camera and contact. `cover` drives the banks, bridges and road in `world.js`.
- Portals and chests stay clear. Farm beds and towers have clearings. From the 213 m wall to the arena there are only 6 m.
- `W.tracks` reads wall age. The harvest sweeps out in 1.55 s and staggers the last 1.5 m by root. Loaded towns start cut. Broken walls still count towards the game's town boundary.
- Inside the wall the road clears, rear rows leave room for buildings and the front falls to 10–30 cm stubble with scattered heads and three tied sheaves per crossing. Chaff stops in town.
- A sliding grid spans 64 × 12 m at four cells/m on desktop and 40 × 12 at three on phone. Red stores pressure, green spring displacement, blue side fall or escort pressure and alpha clearance.
- `lay` holds the direction of travel while pressure fades by 34 units/s. The visible bend eases out between 251 and 176. The springs retain 11.7 rad/s ±15% with damping 1.20/s.

## Stalks, light and soil
- `culm_` measures projected height, position along the clump, distance from Sella's sight line and nearby pressure. The rear rank grades from russet to ochre between 0.58 and 1.95 m. The outer half metre leans back into the sun.
- Fine ridges follow each clump. Shade stays close to the head and chest. Sella blinks when hurt, so `recovery` eases the shadow away once through that interval. Live pressure fades independently of the golden track.
- `windPhase` drives bending and a second harmonic that turns the pale side of each tuft into view. At the mean slope a light crest passes every 10.6 m and moves about 4.3 m/s. Both device paths use it.
- `sheaf_` combines wave and tuft weights of 0.194 and 0.585. `face` rolls off bright kernels. The husk shifts from warm brown to yellow. Night and red moon modulate the local light. `bounce_` protects the clearings. Actor lighting is unchanged.
- Near the road the atlas cuts out the roots. Behind the boards extra mixed-height clumps and short fringe cover the sill. The solid underlayer fades in from 4.5 to 8 m back.
- Dry ground over the canal skips the bank material. Cut rows arc and slant over a patchy straw bed and shorten where pairs of wheel tracks cross them.
- `W.graze` culls each crossing outside the camera span plus 3 m. The light sheet skips hidden meshes. Wrapped plants and the turning plain skip the hollow shader. The contact grid sleeps when entirely inside the harvest.
- Desktop folds the bottom half of buried cards onto the middle joint. Roots remain visible around contacts, openings and the front lip.

## Checks
- Reviewed more than ten passes of walk, real, far and rush, full views and crops beside `out/j9/video.jpg`, plus moving far strips. Checked all eight ends and the camp. See `out/r13` for the sheets and logs, especially 18.jpg, comp.jpg, mob.jpg, desk18, phone16, life18 and time18.
- `hollow.py` boxes in walk, real, far, far4 averaged 113, 123, 122, 107 with 4%, 0%, 0%, 1% under 50 rounded. A few dark points remain above the foot, including clothing. The contact shade can look strong behind two overlapping heads.
- Light from top to foot was 147/127/100/77, 155/121/111/103, 149/133/111/94 and 131/113/102/82. The far film at frames 159–239 shows gold returning as the bull passes.
- `life.py` real .30 .50 .44 9, excluding the archer at .56 and .63, gave a distant spread of 61 then 97/101/107/103/87/98. In those six slices tufts were 13.5–15.5, strokes 12.5–17.7 and gusts 4.8–15.1.
- These slices had p95 ≤204, mean hue 38–40 and <0.1% white. Real full-width means were 156/162/167/158/158/149/147/148/148.
- Far .68 .92 .52 9 includes scenery in the first two slices. Below it spread was 56–89 and gusts 4–14. Some bright tufts are too even. Full-width steps reached 16 including the bull and cart.
- Desktop `read` light matched or beat today in all 14 scenes. Real light/colour rose 71.0/77.5 → 75.4/80.7. Colour fell in walk 84.6 → 82.2 and red 57.9 → 57.3. Visible figure area fell in real (1.65% → 1.08%) and tents (1.76% → 1.49%).
- Phone real rose 67.7/72.9 → 70.0/75.8. Farmeet light fell 46.4 → 44.9 and red colour 54.8 → 53.6. Area warnings remain in real, rush, farmeet, far4 and tents. Overlap changes with the take.
- `calm` field mean / worst 1% against today on desktop 4.27/16.3 → 4.03/19.7 and phone 3.40/16.0 → 4.02/21.3. Less tip travel helped, but fine shimmer remains possible.
- All 400 rule comparisons and four full games matched, three wins and one loss. The level has 495 of 512 files. The fallback check reported 0.00% of pixels differing by more than 8 in tents, herd and boss1.
- Desktop ms/frame in real, walk, rush, meet, far, farmeet, far4, boss1, boss2 at 2332 × 1458 were 9.0/9.2/9.3/9.7/9.9/9.3/10.4/12.9/12.1. All beat today by 1.1–2.1 ms. Crossings cost 0.3–0.6 ms more than round 12.
- Simulated WebKit phone, finest/fine/simple in ms, today → round 13. Full speed portal 4/4/5 → 5/5/5.5 and city 4.5/5.5/6 → 4.5/6/6.
- Slowed portal 16/16/16 → 16/14.5/15 and city 19.5/19/18.5 → 18.5/20/18.5. Fewer orders and triangles throughout. Up to 1 ms slower than round 12. This benchmark skips crossings and physical devices.
- Slowed city finest at x = 0 took 19.5 then 18.5 ms. Round 11 varied from 13.5 to 20. Both round 12 and the repeat used 174 orders and 171k triangles. The distant batches are outside even the 99 m free view.
- Of the 5 ms difference from the fastest round 11 take, 4.5 ms was in the code timer (9 → 13.5). No evidence that drawing offscreen crossings caused it. See `phone` and `cost16`.
