# C · The Great Bell
One open square belfry calls the sleepers home. An arcade, wine banners and two pairs of smaller bells lead up to a winged crown.
Use `?hall=c`. Only the great bell swings, silently, five degrees each way every 5.15 seconds.
`levels/sky/view/hall-c.js` loads `levels/sky/hills/hall-c-{0,1,2,3}.glb` and reuses the bell from file 0.
Run `bash townhall/make/c/build.sh` from repo. Blender uses tower.py, finish.py and ../ref/bl.py. Node runs pack.mjs with ../ref/meshopt_encoder.mjs.
The four files total 974,872 bytes. Each stage draws one tower and one bell with the game's shared material.

Stage | Height × width (m) | Triangles with bell
--- | --- | ---
1 | 6.26 × 3.68 | 5,612
2 | 7.44 × 5.89 | 7,412
3 | 8.30 × 7.43 | 11,828
4 | 9.85 × 7.83 | 13,964

The three-row price still crosses the third canopy. A longer yoke keeps the bell visible below the coins.
