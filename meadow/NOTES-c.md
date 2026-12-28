# Rose feather grass

Run `python3 meadow/make/c.py` with Pillow and NumPy to rebuild `levels/01/tex/meadow-c.png`.
The flower selector groups the plumes in rose and copper drifts. Only cells 5 and 9–11 carry cosmos.
Cream and wine cosmos grow singly. The tallest stems carry old rose singles and mixed trios.
Olive blades, closed buds and straw fill the gaps. The bank has a few small plumes and the cut lawn is green.
Use these settings inside the shared LOOK c markers.

```js
  c: {
    picture:'meadow-c.png', height:[1,.96,1], density:[1,1,1],
    tint:['#eef6ff','#baceff',new T.Color(.43,1.52,2.6)], shade:[.52,.46,.93],
    depth:[1,.94,.87,.94], fill:[.91,1,.97,.88],
    size:[.92,1.02,1.09,1.07,.88,.9], width:[1.04,1.04,1.19,1.05,1.14,.82],
    flowers:.445, heads:.086, accents:.225, weights:[2.35,.8,3.55,3.3],
    group:.87, drift:6.15, ribbon:.87, clump:.58,
    wind:[.41,.72,18.5,1.11], rim:.365, glow:.42, touch:.36, flight:[1,.19,1],
  },
```
The shared wind controls tip bend. A true time lag at the tips needs a separate phase in the shared vertex shader.
