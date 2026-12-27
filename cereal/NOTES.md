# The Threshing Plain · round 8
Level 02 defaults to the new field. `?field=today` keeps the original plants, ground, road, canal, background and camera.
`field.js` shares `crossing` with `world.js` and `level.js`. The two spans are 36–54 m and 187–211 m. The camp and chest approach stay open.
Fixed roots run from the back rows over the road and buried canal. The transition grows over 3.7 m with jitter. Scaled channel bridges cap the water at both ends.
The existing level view hook raises the side camera by up to 4.8 m over 7 m, preserving viewing distance. No change to core, C view, guides, controls, figures or rules.
Farms, tower sites and props use the static clearing texture. Drops, arrows, soldiers, reins and active warnings press local patches. Yearlings part the crop ahead. Heavy bodies press a wider path.

## Motion and tuning
- `tracks` scrolls in whole cells. Desktop stores 64 × 12 m at four cells/m, phone 40 × 12 at three. R loses 34/255 per second, GB hold the two directions of lean, A clears quickly.
- Each tuft reconstructs a damped spring from contact age. `rock` follows the first brush. `pitch` swings past upright after 3.85–4.58 s at 7.9 rad/s with damping 1.68/s. A full imprint closes by 6.75 s. Running makes a longer print, jumping stops body pressure.
- The player stamp is 1.04 × 1.66 m in radii. Pace changes pressure and reach. `gait` follows facing at 11/s and adds a foot impulse from distance travelled.
- `wall` keeps dark stems and a bright fringe 1.54 m behind Sella. The opening leads by 0.53 m. `curl` catches the cloak. The near rim bends under the bow.
- `burst` spreads a 4.7 m dodge fan or a 2.6 m landing ring. Spray fades by 0.85 s. Up to 48 spinning pieces of straw stay aloft for up to 1.48 s.
- Phone uses `bunch` for two indexed layers and the arena, one quad per tuft and the same spring equations. Quality trims optional rows. The merged sheet numbering and shared roof fixes remain.
- The existing `breeze` drives lean and highlights. At low angles it moves the nearest overlapping cards less. No retuning of the accepted light or palette.

## Review and measurements
- `./look.sh strip walk 9 18`, `strip rush 0 4`, `strip meet 0 5` and phone equivalents. 60 fps, six samples/s beside the reference. Reviewed entry, recovery, reversal, dash, landing and charge over more than six passes.
- Only the walk film slows the pace and removes the escort and raid so the 8 s out, 2 s pause and 8 s return stay visible. The meet film stages two yearlings and a bull. The meet still uses the stock herd.
- Each new film checks torso projection, forward aim direction and label height on every frame. No physical touch test.
- Desktop 2332 × 1458 medians in ms, today → now. Walk 11.7 → 9.5, rush 12.8 → 10.6, meet 11.6 → 9.2. Orders 299 → 271, 445 → 416, 307 → 289.
- Simulated WebKit phone, finest/fine/simple in ms. City 5.5/5/6 → 5/4.5/5.5. Portal 4.5/4/5 → 6/5/4.
- Slowed city 19.5/18/17.5 → 16/15.5/14.5. Slowed portal 15/15/14.5 → 18/15.5/15. The finest portal is slower despite 145 → 125 calls and 285k → 200k triangles at full speed.
- The stock phone benchmark covers those two views. No physical iPhone or direct phone crossing timing. Raw results in `out/r8/phone.txt`.
- `read` compares all figures together. Desktop light/colour, walk 67.1/67.0 → 76.7/77.1, rush 82.3/71.1 → 85.6/74.3, meet 45.1/52.7 → 47.8/55.2.
- Simulated phone light/colour, walk 23.9/23.3 → 34.9/37.1, rush 79.1/67.4 → 80.2/69.2, meet 60.9/62.0 → 64.9/64.6.
- Extra meet film samples group changed pixels by nearest projected body horizontally. Overlapping effects can enter these groups. Desktop light at 1 s, Sella 56.7 → 62.6, yearlings 60.4 → 60.7 and 38.0 → 64.6, bull 76.6 → 83.5.
- At 2.33 s Sella dipped from 58.2 to 54.8 and the bull from 101.3 to 93.1 alongside the calf fragments. Bull colour fell from 94.8 to 81.0.
- On phone at 0.60 s, Sella 57.3 → 63.6, surviving yearling 46.9 → 60.7, entering bull 74.7 → 68.8. In the crop at 2.33 s the bull rose from 49.8 to 54.7.
- Figure area falls in several shots. Phone walk 1.03 → 0.40% in this run. The mask varies between runs and includes other figures. The near ears deliberately cover Sella’s legs.
- `calm` field/front p99, computer 16.3/8.9 → 15.0/5.8, phone 15.9/7.1 → 15.6/6.5. Phone means rose from 3.40/1.87 to 3.70/1.96. An archer crosses during the test.
- Checked dusk, night, red and boss2 after the lighting merge. Wide hue/saturation, dusk 28°/52%, night field 56°/30%, red arch 12°/70%, boss2 far 36°/59%. Round 7 data remains in `out/round7-wide.csv`.
- 494 files of 512. All 400 rule comparisons and four full games matched. Switch pixels differing by more than 8 in tents, herd and boss1 were 0.50%, 1.62% and 1.58%.
- Against the video, the side view keeps Sella smaller to show approaching threats. The horizon is busier. Some bent ears move in visible groups and the furrow breaks up sooner behind overlapping bodies.
