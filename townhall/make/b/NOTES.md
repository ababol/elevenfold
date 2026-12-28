# House of the Moon
A gold telescope watches the sleepers. The waxing moon marks each upgrade.
The arched entrance stays put as the balcony, stair tower and armillary rings appear.
Try `?hall=b`. The loader and animation live in `levels/sky/view/hall-b.js`.
`levels/sky/hills/hall-b-{0,1,2,3}.glb` use one fixed mesh and one moving shutter per stage.
Both share the solid material. The door and moon use the existing light batch.
Run `bash townhall/make/b/build.sh --joints` from the repo to build, measure and pack.
`build.py` paints the vertices in Blender. `measure.py` checks the sweep. `pack.mjs` uses meshopt.
Heights in metres are 6.18, 7.28, 8.03 and 9.76. Widths are 5.86, 6.12, 7.98 and 8.00.
Triangle counts are 6,952, 9,106, 12,702 and 16,430. The four files total 1,117,848 bytes.
In hall-2 the half moon sits on the raised right end of the ring. The telescope aims lower.
At 1280 × 590 the last price reaches y = 158. The model projects at least 7 px clear during the turn.
All 432 gameplay comparisons matched in round one. Only the hall-2 GLB changed in round two.
Without the switch the mills remain. The comparison frames differ in sail and character positions.
Checked stage3, pay, pay1, pay3 and red. The moon sits off centre at stage 3 and both tips clear the last price.
