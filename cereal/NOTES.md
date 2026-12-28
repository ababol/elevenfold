# The Threshing Plain · round 9
Level 02 starts in the new field. `?field=today` restores the old road, canal, plants, background and camera.
`field.js`, `world.js` and `level.js` share two crossings at 36–54 and 62–85 m. The grove has its road again. The portal and mown land interrupt the possible third span.
At each join the last boards sink at different angles. A broken fringe grows between them. The bank overlaps the reused bridge at each canal mouth.
The camp, merchant and chest have local clearings. Once town expands beyond a crossing, the back rows give way to buildings. Wheat stays across the buried canal and road as an inner garden around the lamps.

## Motion and tuning
- `cereal/make/ears.py` draws four groups of upright stems with grain heads in the unused space above the stubble tiles. Each rooted group keeps its tile throughout a pass.
- In the hollow the front stems fold away, exposing the standing rank in shade. `wall` follows facing at 11/s with a 0.53 m lead. `brush` bends the nearer heads below the bow.
- Rows at the road are 0.27 m apart on desktop and 0.34 m on phone. Over the buried canal the ears grow to 1.67× their width with more space between groups. `breeze` drives lean and the travelling light.
- `tracks` moves in whole cells, 64 × 12 m at four cells/m on computer and 40 × 12 at three on phone. R holds crush, G spring deflection, B lateral fall, A short-lived clearance shared by overlapping bodies.
- Each cell retains full-precision angle and velocity. The brush loads it at 26/s. Free motion at 10.4 rad/s with damping 1.82/s crosses upright after 0.17 s and rebounds every 0.60 s.
- A wide, light brush excites both shoulders. Overlapping escorts share the maximum pressure with a gentler falloff (1.08 against 1.56). Only the narrow centre holds a full print. R loses 34/255 per second, so the visible crease recedes from the oldest end over roughly 4–6 s.
- Travel adds foot impulses and scatters 3 or 6 pieces every 3.55 m. Dodge and landing throw 22. The 4.7 m fan or 2.6 m ring flashes straw gold, fading by 0.85 s.
- Both platforms use the same springs. Phone bakes the quads into indexed batches with `bunch`. Quality trims optional rows. The sheet numbering and shared roof fixes remain.
- The level view hook eases in over 7 m, raising the eye 0.46 m, lowering the target 0.44 m and multiplying distance by 0.832. It widens for heavy enemies and looks up to 1.56 m their way, independent of facing.
- No changes to core, behind view, guides, controls, figure lighting or rules.

## Checks
- Kept the first unmodified `real` take under `out/r9/round8`. Reviewed real, walk and meet at 60 fps via six-per-second strips and enlarged sequences. For the final desktop and phone sheets see `out/r9/13` and `out/r9/p13` respectively.
- Only the walk film slows Sella and clears escorts and raids for the pause and return. Meet stages two yearlings and a bull. Real retains game speed and companions. The films check projected torso, aim direction and label height.
- Full-speed yearling, edge to Sella’s x at fixed player position, measured with `project` at half animal height during real. Minimum left/right 1.978/1.975 → 1.614/1.611 s, loss 18.5%. A projected 1.4 m rises from 10.45% to 12.38% of frame height.
- 494 files of 512. All 400 rule comparisons and four complete games matched. Switch pixels differing by more than 8 in tents, herd and boss1 were 0%, 0.03% and 0%.
- The phone timing harness covers city and portal only. Previous WebKit results in ms, finest/fine/simple, city 5.5/5/6 → 5/4.5/5.5 and portal 4.5/4/5 → 6/5/4. No physical iPhone, touch or phone crossing timing.
- At frame 114 of real, the field meets the wood at about 42% of the height. The long crossing looks over tents and mills. Some blades still cross the top of the frame.
- Across 20 walk frames the shaded stalks ahead averaged RGB 132/92/51, light 97, fifth percentile 52. Sprint light was 92. Walk foreground saturation was 0.568.
- Correlation tracking of five rim patches over walk frames 493–552 gave maximum single-frame shifts of 1.11, 1.20, 1.29, 1.58 and 1.50 pixels at 1600 wide. See `out/r9/tips.jpg`. Patches can include overlapping ears.
- The reference still has more independent motion within a clump. Several ears here share a root and move together, especially on the phone. The merchant clearing briefly interrupts the long furrow.
- `read` measures all changing figure pixels together. In the four-scene run, light contrast improved throughout. It cannot certify each monster separately.
- Computer light/colour, walk 90.8/83.8 → 94.4/84.2, real 71.8/78.5 → 76.1/77.5, rush 94.1/87.2 → 98.9/89.0, meet 44.9/52.7 → 56.7/59.4.
- Simulated phone light/colour, walk 57.4/52.4 → 63.7/57.5, real 67.1/72.3 → 69.8/70.1, rush 72.3/66.4 → 88.2/79.9, meet 57.7/58.4 → 73.1/71.2.
- Real still loses colour contrast and visible figure area. Legs are deliberately in the wheat. Real area 1.61 → 1.12% desktop and 1.82 → 1.27% phone. Phone rush also fell from 3.32 to 3.06%.
- `calm` field/front mean, desktop 4.27/2.32 → 4.23/2.02, phone 3.40/1.87 → 4.38/1.93. Worst hundredth 16.3/8.9 → 17.6/5.6 and 15.9/7.1 → 20.1/6.8 respectively.
- The stationary camera still sees an archer run across. A frame-difference map (`out/r9/idle.jpg`, earlier pass) shows the strongest changes along her path. Residual shimmer is hardest to rule out there.
- In isolation phone real scored 67.9/73.0 → 70.3/72.1 at 1.82 → 1.24% area. The measure varies between runs. On the preceding pass real scored 54.2/54.5 in the group and 70.4/72.1 alone.
- Final desktop frame times in ms at 2332 × 1458, walk 12.3 → 9.4, real 11.2 → 8.9, rush 12.3 → 9.4, meet 12.2 → 9.9. Drawing orders fell by 25–33.
- Timing varied on the shared Mac. The preceding pass took 17.9 ms in real and 18.4 ms in rush, then 8.6 and 9.2 ms on the same build. Both runs are in `out/r9/12`.
- Reproduce with `./look.sh strip real 0.8 8`, `strip walk 9 18` and `strip meet 0 4`, adding `phone` after `strip` for the small view. The last three seconds of real are also in each final folder as `return.jpg`.
