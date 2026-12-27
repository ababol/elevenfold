# Axe and firewood

Arnaud: "then after eating she can cut some wood to put it in the fire and make it bigger". On the title screen Sella splits a log on a stump beside her campfire, at night, seen from 4 to 6 m. Style, colours and way of working: PROPS.md; the rod, the pot and the banjo are the sisters of these pieces.

| file | size | origin | triangles |
|---|---|---|---|
| axe.glb | 62 cm long: end of the handle at y -.14, top of the head at y .48 | where her lower hand holds it; handle along +Y, the MIDDLE OF THE HEAD at y .42, the blade's edge towards +Z | < 1500 |
| log.glb | 28 cm high, about 16 cm thick | the middle of its bottom, standing upright | < 900 |
| log-half.glb | the half of the same log on the +X side, flat split face towards -X, lying in the plane x = 0 | the same as the log | < 700 |

No joints: `Prop()`. Two halves, one turned 180 degrees about Y, must together look like the whole log: so the log's outline has to be the same after a turn of 180 degrees about Y (bark planes, knots none or in pairs), the outlines on the plane x = 0 must meet, and the rings on the cut ends too. Make the half from the log's own numbers (one file wood.py writes both).
Hard limit for the hands: from y -.12 to .30 the handle is a bare round bar, 2.8 to 3.4 cm across, straight, nothing sticks out, because both hands slide on it. Only the last 2 cm below may be a slightly thicker knob.

The ideas (yours to improve, not to replace by something generic):
- **axe**: a small gardener's axe, not a weapon: pale ash handle, a plum cord with a brass band just under the head (between y .32 and .37), the head in dark iron with one broad bevel that gets lighter towards a clean pale edge, the back a small flat hammer. A soft curve below the blade, so that its shape is recognised as an axe from the side in one second. Head thick and simple: about 15 cm from the back to the edge, blade 11 cm high, 3.2 cm thick at the handle.
- **log**: birch like the garden's wood pile would be boring grey: take warm brown bark in 9 to 11 broad flat planes with a crisp edge, pale honey cut ends set in by a few millimetres with two or three drawn rings, one short clean crack from the middle.
- **log-half**: the split face pale honey, slightly warmer in the heart, with three or four long shallow fibre planes, no splinters flying about. Must be readable as split wood when it falls over.
Not orange in the garden's light, not teal or coral.

Pictures: `node props/show.js wood pictures/wood.jpg` takes props/out/axe.glb, log.glb, log-half.glb (first example4.py for plain stand-ins): Sella with the axe before the log, the axe from four sides, the log, the two halves put together, the half from three sides; then the game's distance by day and night.
