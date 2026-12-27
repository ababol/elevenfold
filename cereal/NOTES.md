# The Threshing Plain
Run level 02 normally, or add `?field=today` for the previous road, crop, castle and sky.
The prototype lives in levels/02/view. No core, rules, figure, sound or control edits.
Run cereal/make/ears.py and woods.py from repo with Python and Pillow to repaint the three PNGs.
field.js and the PNGs bring the build from 508 to 512 files. No reference material ships.

## Picture and controls for tuning
- loadField loads the paint. plant supplies W.grass, thick, graze, roundField and tracks.
- row sets the height, width and atlas cell of each band. There are loose ears, dense sheaves and wide distant clumps.
- The near and far batches split at 12 m for the phone backdrop. The boss ring turns with the plain.
- bladeSheet samples shared lighting and shadows once per clump. Dark roots give way to gold at the ear.
- breeze sets wave speed and recoil. The same pulse exposes the pale side and moves the highlights.
- crossing is 43–68 m, between the siege shop and merchant. The last 3.5 m are hard, with a cooler soil tint.
- Only the appearance of the road changes. All existing pinning, heights, camp, chest and wall rules still apply.
- The 256 × 48 RGBA map (160 × 48 on phones, refreshed about 30 times per second) follows the camera in 25 cm steps. Red is pressure, green and blue encode direction.
- Stamps combine by maximum pressure. Widths are in feet() and stamp() calls. Decay is 47/255 per second.
- The near lip keeps some height. Arrows, coins, chests and the camp get clearings. Hooves flatten wider lanes.
- chaff reserves 48 particles for impacts, charges, dodges and landings. No game random numbers are consumed.
- distance layers three painted banks, thins the iron roof and changes the visible day sky. Night lighting stays shared.
- Phones use four corners per card, fewer rows and hard cutouts. Desktop uses six corners and multisample coverage.
- Quality removes fill rows before the loose ears. All materials exist when the level warms up.

## Checks and limitations
- The rules helper reported ALL THE SAME. Switch deltas above 8 were initially 0.00% in all views, then tents 0.16%, herd 0.12%, boss1 0.00%.
- Enabling the old field skips the texture loads. Two existing files originally shared inodes with before/02. Their edits were reversed and the working copies detached.
- M3 Pro, 2332 × 1458, best of two 60-frame medians before the last footprint tuning. All 16 entries improved by 0.3–2.9 ms.
- The crossing went from 12.3 to 9.4 ms, portal from 16.0 to 15.7 ms, final boss from 15.3 to 14.5 ms. Medians cannot guarantee every frame.
- The big order requested 2880 × 1326. The saved frames are 2717 × 1251 here. The title entry after boss3 shows the last fight. The standalone title rendered correctly.
- Compared native crops and the two films. Reworked flat bands, covered guests, repeated crossings, loose ears, shadows and the near lip.
- Phone simulation on M3 Pro, latest timing pass before final soil and footprint adjustments. Times below are finest / fine / simple in ms.
- Portal full speed 8.5 / 8 / 7.5 → 6 / 5.5 / 5.5. Slowed 10.5 / 9.5 / 8.5 → 14.5 / 13.5 / 13.5.
- Town full speed 7 / 8 / 7 → 7.5 / 6 / 6.5. Slowed 17.5 / 16 / 15.5 → 17 / 16.5 / 13.
- Orders fell by 12–20. Timings varied widely between runs. The slowed portal missed the 10% limit. No physical iPhone test.
- Calm pass before final footprint tuning, desktop field 4.27 → 4.09, foreground 2.31 → 2.53. Phone field 3.93 → 3.94, foreground 2.09 → 2.43. Lower is steadier.
- The near bank still shimmers more than the baseline. Clusters share one light sample, so shadows can step across them.
- Readability still trails the baseline around the crossing, herd and second boss phase. At the crossing, measured light contrast went from 70.7 to 63.4 and figure area from 1.44% to 1.41%.
- The field parts up to the hips, with a much lower edge at the feet. Deep tracks close over roughly five seconds and vanish if the camera leaves the map.
- Use out/big/wade-now.jpg and out/big/trail-now.jpg for stills. The films show earlier passes. No manual end-to-end playthrough or device validation.
