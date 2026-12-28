# Rose feather grass

Run `python3 meadow/make/c.py` with Pillow and NumPy to rebuild `levels/01/tex/meadow-c.png`.
Copper and rose plumes grow in both the grass and head cells. Cosmos stand above them in cells 4–11.
The slow 21 m wave and bent tips carry the motion. The fringe is mostly olive and the cut lawn is green.

Use this entry between the LOOK c markers in the current shared meadow.js.
```js
  c: {
    picture:'meadow-c.png', height:[1,.96,1], density:[1.06,1,1.05],
    tint:['#ebf3ff','#c6dfff','#79ceff'], shade:[.35,.32,.38],
    depth:[1,.92,.94,1.08], fill:[1,1,1,1],
    size:[.94,.97,1.24,1.13,.97,.91], width:[1.03,1.13,1.22,1.15,.94,.82],
    flowers:.095, heads:.42, accents:.56, weights:[3,1,3,2],
    group:.86, drift:4.7, ribbon:1.9, clump:.7,
    wind:[.4,.7,21,1.06], rim:.23, glow:.36, touch:.39, flight:[1,.26,1.1],
  },
```
Keep the shared bank taper, hero clearance and night emission. No extra texture or shader branch needed.
Some bank roots still end abruptly where the slope cuts through a clump. Blend them into the soil in the shared shader.
