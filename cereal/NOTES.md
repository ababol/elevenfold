# The Threshing Plain · round 5
Level 02 defaults to the new field. Use `?field=today` for the original. The build has 512 files, up from 508.
- `levels/02/view/field.js` keeps round 4’s 1.48 m stands, mixed near and far paintings from 8–27 m, stubble and verge. Phones skip distant fill rows. Repaint with `cereal/make/ears.py` and `woods.py`.
- `level.js` restores the shared depth effect on props, with 4.6% more air by day. The sky blends toward its own horizon. Only grain compensates for the veil.
- Warm fill preserves detail in cloud shade. Far tip light falls by up to 39%. Highlights roll off above .69 linear red, keeping the colours proportional.
- `breeze` drives lean (.148) and light together. The main wave is about 9 m wide every 4.9 s. The ochre trough follows the gold crest.
- The 43–68 m crossing varies clearance at each root. The scrolling map stores pressure, direction and clearance or herd shade. Herd shade is brown. Tracks fade over 7.5 s. Planks take no prints.
- Reviewed all 16 pairs at full saved size on desktop and simulated phone. See `out/strip-herd-round5{,-phone}.jpg` for the gust.
- In the first 2.4 s of herd the darkest 60 px block moved from x≈460 to x≈700 on both, sampling y302–327 from x310 in the 1180 px films.

## Colour
`colour.py` measurements in order of HSV saturation %, OKLab chroma ×100, % above 250 and % below 5 in any channel. A and B are near and far wheat unless named. See `out/round5-colour.csv` for coordinates, including extra samples using `colour.m`.
Reference near 66.0/11.2/0.9/2.9. Mean luma in 600 × 200 crops (including figures in game) was 154.9 in r01 (75,800), 157.5 in herd (1000,740), down from 167.6, and 156.0 in wade (500,700).

| Scene or A / B | A today | A round 5 | B today | B round 5 |
|---|---|---|---|---|
| Wade | 59.7/11.4/0.0/0.4 | 61.4/10.3/0.0/0.1 | 29.3/5.3/0.0/0.0 | 53.7/9.3/0.0/0.0 |
| Herd | 54.3/10.9/0.0/0.3 | 57.8/10.7/0.0/0.1 | 25.7/4.7/0.0/0.0 | 51.9/9.1/0.0/0.0 |
| Dusk | 42.3/6.2/0.0/0.7 | 57.4/10.3/0.0/0.0 | 18.2/3.2/0.0/0.0 | 56.8/9.0/0.0/0.0 |
| Night | 30.0/4.5/0.0/0.2 | 23.8/3.0/0.0/0.0 | 16.6/2.3/0.0/2.2 | 20.5/2.9/0.0/1.4 |
| Red | 76.9/12.3/0.0/7.6 | 50.4/6.3/0.0/0.0 | 74.2/12.5/0.0/0.8 | 43.9/6.0/0.0/0.1 |
| Boss2 | 85.3/11.9/0.0/15.0 | 59.0/9.4/0.0/0.1 | 44.9/7.7/0.0/0.0 | 52.0/8.5/0.0/0.0 |
| Boss3 | 85.2/12.0/0.0/10.5 | 47.6/8.6/0.0/0.0 | 63.9/7.4/0.0/1.3 | 53.7/7.3/0.0/0.1 |
| Sky / low sky | 58.1/10.7/0.0/0.0 | 57.7/10.6/0.0/0.0 | 62.4/11.3/0.0/0.0 | 59.9/10.9/0.0/0.0 |
| Wade / herd leaves | 51.4/7.5/0.0/0.7 | 49.8/7.2/0.0/0.5 | 40.7/5.2/0.0/0.0 | 40.0/5.1/0.0/0.0 |
| Tent roof / mill | 37.9/6.7/0.0/0.0 | 37.7/6.5/0.0/0.0 | 19.2/2.8/0.0/0.0 | 18.1/2.6/0.0/0.0 |
| Planks / boss2 platform | 50.7/8.1/0.0/0.0 | 50.3/8.1/0.0/0.0 | 77.4/10.3/0.1/4.2 | 77.1/10.2/0.0/4.0 |
| Boss2 leaves / standard wheat crop | 92.9/8.9/0.0/61.2 | 92.7/8.9/0.0/60.5 | 58.8/9.9/0.0/2.0 | 54.3/8.6/0.0/0.0 |

## Checks and limits
- All 400 rule comparisons and four full games matched. The `?field=today` repeat showed 0.00% of pixels differing by over eight levels in tents, herd and boss1. Herd first measured 0.12%.
- Desktop readability passed at wade, herd and tents. Light went 71.1 → 73.8, 66.1 → 67.1 and 75.1 → 74.7.
- Phone herd passed. Wade and tents gained light contrast (49 → 62 and 54.8 → 68.1) but missed on figure area (2.23 → 1.73% and 2.50 → 2.04%).
- Mean to-and-fro for sky / field / front fell from 1.22 / 4.27 / 2.32 to 1.17 / 3.98 / 2.21 on desktop and 1.05 / 3.93 / 2.09 to 1.00 / 3.86 / 1.89 on phone.
- The 99th percentile fell in the field but rose in front (8.9 → 11.0 and 7.6 → 9.0) and sky (7.3 → 7.6 and 7.5 → 7.7).
- M3 Pro at 2332 × 1458, better of two medians. All scenes 1.0–2.8 ms faster. Wade 11.6 → 9.1, herd 12.3 → 9.5, portal slowest 16.0 → 14.9 ms.
- Simulated phone, finest / fine / simple in ms. All 12 met budget with fewer draws. See `out/round5-phone.csv`. No physical iPhone test.
- Full speed town 6.5 / 6.5 / 6 → 5 / 4.5 / 5 and portal 6 / 5.5 / 6.5 → 5.5 / 5 / 4.5.
- Slowed town 15 / 15.5 / 14.5 → 9.5 / 10 / 11 and portal 11 / 11.5 / 10 → 11 / 9.5 / 9.
- Some roots still form small steps near camp and the arena. Individual beards merge at phone size, especially in the brightest crests.
