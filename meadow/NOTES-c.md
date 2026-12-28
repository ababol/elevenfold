# Rose feather grass

Run `python3 meadow/make/c.py` with Pillow and NumPy to rebuild `levels/01/tex/meadow-c.png`.
The flower selector groups the plumes in rose and copper drifts. Only cells 3, 5 and 11 carry cosmos.
The sparse heads slot puts one old rose cosmos here and there. Wine red grows singly and the high sprays carry trios.
Olive blades, closed buds and straw fill the gaps. The bank has a few small plumes and the cut lawn is green.
Use these settings inside the shared LOOK c markers.

```js
  c: {
    picture:'meadow-c.png', height:[1,.96,1], density:[1,1,1],
    tint:['#eff8ff','#c2ceff','#80d7ff'], shade:[.39,.35,.37],
    depth:[1,.94,.87,1], fill:[1,1,1,1],
    size:[.91,1.21,1.08,1.04,.88,.9], width:[1.02,1.19,1.23,1.08,.86,.82],
    flowers:.38, heads:.079, accents:.21, weights:[3,.65,3,3.35],
    group:.91, drift:6.14, ribbon:.94, clump:.84,
    wind:[.41,.63,20,1.16], rim:.35, glow:.33, touch:.32, flight:[1,.19,1],
  },
```
The shared wind controls tip bend. A true time lag at the tips needs a separate phase in the shared vertex shader.
