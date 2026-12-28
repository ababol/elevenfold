# Wild meadow

Run `python3 meadow/make/a.py` with Pillow and NumPy to rebuild `levels/01/tex/meadow-a.png`.
Cells 4–7 are poppies, ox-eyes, cornflowers and a denser ox-eye drift. The same order repeats in 8–11.
Cells 0–2 carry some seeds too. The grass can still lead with 17% flowers and relatively few separate seed sprays.

Use this entry between the LOOK a markers in the current shared meadow.js.
```js
  a: {
    picture:'meadow-a.png', height:[1,.92,1], density:[1,1,1],
    tint:['#e4faff','#b5ddff','#64c2ff'], shade:[.35,.31,.4],
    depth:[.98,.96,1,1.12], fill:[1,1,1,1],
    size:[1.05,1.02,.98,.94,1,.9], width:[1.04,1.12,1.08,1.02,.92,.82],
    flowers:.17, heads:.19, accents:.24, weights:[2,3,4,1],
    group:.81, drift:3.74, ribbon:1.55, clump:.89,
    wind:[.24,.92,15,.93], rim:.12, glow:.49, touch:.43, flight:[1,.48,1],
  },
```
Keep the shared bank taper, hero clearance and night emission. No extra texture or shader branch needed.
Some bank roots still end abruptly where the slope cuts through a clump. Blend them into the soil in the shared shader.
