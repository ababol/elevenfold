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
- A wide, light brush excites both shoulders. Only the narrow centre holds a full print. R loses 34/255 per second, so the visible crease recedes from the oldest end over roughly 4–6 s.
- Travel adds foot impulses and scatters 3 or 6 pieces every 3.55 m. Dodge and landing throw 22. The 4.7 m fan or 2.6 m ring flashes straw gold, fading by 0.85 s.
- Both platforms use the same springs. Phone bakes the quads into indexed batches with `bunch`. Quality trims optional rows. The sheet numbering and shared roof fixes remain.
- The level view hook eases in over 7 m, raising the eye 0.46 m, lowering the target 0.44 m and multiplying distance by 0.832. It widens for heavy enemies and looks up to 1.56 m their way, independent of facing.
- No changes to core, behind view, guides, controls, figure lighting or rules.

## Checks
- Kept the first unmodified `real` take under `out/r9/round8`. Reviewed real, walk and meet at 60 fps via six-per-second strips and enlarged sequences. Each numbered folder in `out/r9` includes the hollow and wake.
- Only the walk film slows Sella and clears escorts and raids for the pause and return. Meet stages two yearlings and a bull. Real retains game speed and companions. The films check projected torso, aim direction and label height.
- Full-speed yearling, edge to Sella’s x at fixed player position, measured with `project` at half animal height during real. Minimum left/right 1.978/1.975 → 1.614/1.611 s, loss 18.5%. A projected 1.4 m rises from 10.45% to 12.38% of frame height.
- 494 files of 512. All 400 rule comparisons and four complete games matched. Switch pixels differing by more than 8 in tents, herd and boss1 were 0%, 0.03% and 0%.
- The phone timing harness covers city and portal only. Previous WebKit results in ms, finest/fine/simple, city 5.5/5/6 → 5/4.5/5.5 and portal 4.5/4/5 → 6/5/4. No physical iPhone, touch or phone crossing timing.
