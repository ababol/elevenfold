# The Threshing Plain · round 10
Level 02 starts in the new field. `?field=today` restores the old road, canal, plants, background and camera.
The crossings remain at 36–54 and 62–85 m. Planks sink into stubble and the bank overlaps the bridge at each canal mouth. The grove keeps its road.
As town grows past a crossing, buildings replace the back rows. The crop over the buried canal and road becomes an inner garden around the lamps.
This pass keeps the camera, rules, controls, figure lighting and pace. Only the walk film slows Sella and clears escorts and raids for the pause and return.

## Motion and tuning
- In `levels/02/view/field.js`, `reachAt` brings contact in over 0.74 m at the crop and around the camp, merchant and chest. Jump height releases the stems.
- The shaded arc sits 1.01 m behind the road and 0.175 m towards the hands. Facing eases at 8/s, covering 93% of a turn in a third of a second.
- Rooted tufts keep their tile. The front folds out, the back fans open and longer ears bend in over the rim. Shade deepens from the crown to the foot of the stems.
- The near row holds up around knees until the party passes. `knees` sets its height and `brush` limits the final tip position in front of the bow.
- `tracks` follows whole world cells. Desktop covers 64 × 12 m at four cells/m, phone 40 × 12 m at three. Phone bakes fewer rows into indexed batches with `bunch`.
- R retains crush, losing 34/255 per second for a 4–6 s crease. G carries signed spring deflection. B stores escort pressure within 2 m of the road and lateral fall outside. A clears space for feet, beasts, loot and signals.
- Overlapping escort hollows take the largest pressure. Their shade follows the feet. Sunlit wheat beyond the rim stays in the field as the figures move.
- A light 0.65 × 4.24 m brush (radii) excites both shoulders. Cells keep angle, angular velocity and previous load. They load at 44/s and swing free as pressure falls.
- The period is 2π/11.7 s with ±15% variation across 23 modes fixed in world space. Damping is 1.20/s. `sweep` scales travel and `glint` lights the turning ears.
- `cereal/make/ears.py` paints five stems per near tuft, six pairs of faceted grains per head and fine awns. `nearHeads` deepens the gaps and brightens exposed kernels.
- Every 3.55 m the feet scatter 3 or 6 pieces of chaff. Dodge and landing throw 22. The 4.7 m fan or 2.6 m ring fades by 0.85 s.

## Evidence and limits
- 13 desktop passes in `out/r10`, each comparing real, walk and meet against the clip at 0.1 s intervals. Final sheets are in `13` and `p13` for the simulated phone.
- `./look.sh strip reel 0 6` runs the lead-ins at 60 fps, then records two seconds per take and exports the camera projections and walk spring samples. Add `phone` before `reel` for the small view.
- `fixed.jpg` follows the ground at 75.4 m for 16 frames spaced 0.1 s apart. `13/fixed-run.jpg` follows 43.77 m for 12 frames at game speed. `13/turn.jpg` samples the return every 1/30 s.
- `tips.png` and `tips.csv` give the projected horizontal spring component at five rooted ears (two back, three front). Wind, bow wave and camera translation are excluded.
- At 1600 px wide the first excursion was 29.8–34.1 px and the reverse 15.9–19.2 px. Phone first excursion was 26.8–32.8 px at equivalent width.
- Real foreground, middle half of the bottom fifth at frames 96, 108, 120 and 132, had luminance SD 26.2 after subtracting a 12 px Gaussian blur. Mean fifth percentile was 95.5.
- 494/512 files. All 400 rule comparisons and four full games matched. Switch pixels differing by more than 8 in tents, herd and boss1 were 0%, 0.03% and 0%.
- Desktop ms/frame at 2332 × 1458, better of two runs, walk 11.8 → 9.3, real 11.2 → 8.5, rush 11.9 → 9.3, meet 12.1 → 9.4. Draw calls fell by 23–33.
- The phone timing harness covers only city and portal. Earlier WebKit ms at finest/fine/simple were city 5.5/5/6 → 5/4.5/5.5 and portal 4.5/4/5 → 6/5/4. Crossing cost on a physical iPhone remains unmeasured.
- Desktop `read` light/colour, walk 90.8/83.8 → 94.7/85.6, real 71.8/78.5 → 75.6/79.0, rush 94.1/87.2 → 98.7/89.5, meet 44.9/52.7 → 54.7/59.9.
- Simulated phone light/colour, walk 57.3/52.4 → 63.0/57.2, real 67.0/72.3 → 71.8/73.6, rush 73.2/67.2 → 87.0/79.2, meet 58.4/59.4 → 69.4/68.3.
- `read` pools figure pixels. It flags area loss in real (1.61 → 1.04% desktop, 1.82 → 1.13% phone) and phone rush (3.33 → 2.98%). Wheat covers legs and the knight can overlap Sella.
- `calm` field mean and worst hundredth, desktop 4.27/16.3 → 3.88/18.4, phone 3.40/15.9 → 3.96/20.2. The archer still runs across this test. See `motion.jpg` and `motion-phone.jpg`.
- No whole tuft popped in the inspected turn. Fine shimmer remains possible along the archer’s route, especially on phone. Heads within a tuft move together, and the rear wheat can look smoother than the reference.
