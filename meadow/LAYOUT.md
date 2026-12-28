# Wild meadow atlas

Rebuild from the repo root with `python3 meadow/make/meadow.py` using Pillow with WebP and NumPy.
`levels/01/tex/meadow.webp` is a 2048 × 2048 sRGB image with straight alpha.
Number the 512 px cells across from the top left, starting at zero.
Cells 0–14 use a 488 px square from (12,12) through (499,499). The foot is centred at (256,499).
Leave the 12 px gutters transparent. Cards may overlap in the world and can be mirrored.
Each cell gets its own colour bleed before encoding. Keep WebP `exact=True` to retain it.

| Cell | Base width × height in metres | Painted contents |
|---|---|---|
| 0–2 | 1.10 × 1.00 | Three arching tussocks |
| 3 | 1.00 × 1.23 | Oats and quaking grass |
| 4–6 | 0.82 × 1.30 | Poppies, ox-eyes, cornflowers |
| 7 | 0.82 × 1.30 | Ripe foxtails |
| 8–10 | 1.05 × 1.58 | Taller versions of 4–6 behind the road |
| 11 | 1.05 × 1.58 | Tall foxtails and oats |
| 12–13 | 0.92 × 0.62 | Fans of bank grass, one with an ox-eye |
| 14 | variable | Low turf on the bank and at field ends |
| 15 | 0.091–0.172 per piece | Two petals above two seeds, each centred in a 256 px quadrant |

These sizes precede growth and variation. The bank and the last few scattered plants use their own scale.
The shader trims empty sides on cells 3–10. Check the outer stems when repainting them.
Light, shadows, rim highlights and root shade are applied in the game. Night glow uses tip height and pigment,
with drifting patches of blue, teal and lavender and a stronger response to contact. No extra mask is needed.

| Key in `look` | Order or meaning |
|---|---|
| height, density, tint, shade | Meadow, forest, night garden. Tint is sRGB and shade is the foot light fraction. |
| depth | Height factors for back, road, front and low fringe |
| size, width | Tussocks, heads, flowers, back accents and fringe. Size has one extra cut height factor. |
| flowers, heads, accents | Share of drifts, seed heads among grasses, tall accents among back drifts |
| weights | Poppy, ox-eye, cornflower and ripe grass drifts |
| drift, ribbon | Drift length in metres and length to width ratio |
| wind | Strength, pace and wavelength in metres |
| rim, glow, touch | Sunlit edge, night glow and extra light on contact |
| flight | Number of pieces, petal fraction and size |
