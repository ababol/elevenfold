# House of the Moon
A gold telescope watches the sleepers. The waxing moon marks each upgrade.
The arched entrance stays put as the balcony, stair tower and armillary rings appear.
Try `?hall=b`. The loader and animation live in `levels/sky/view/hall-b.js`.
`levels/sky/hills/hall-b-{0,1,2,3}.glb` use one fixed mesh and one moving shutter per stage.
Both share the solid material. The door and moon use the existing light batch.
Run `bash townhall/make/b/build.sh --joints` from the repo to build, measure and pack.
`build.py` paints the vertices in Blender. `measure.py` checks the sweep. `pack.mjs` uses meshopt.
Heights in metres are 6.18, 7.28, 8.31 and 9.76. Widths are 5.86, 6.12, 7.78 and 8.00.
Triangle counts are 6,884, 9,010, 11,706 and 14,410. The four files total 1,072,820 bytes.
The three rows of coins cover the half moon while the last upgrade prompt is open.
