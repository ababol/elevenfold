# The Threshing Plain · round 6
Level 02 defaults to the new field. Use `?field=today` for the original. Repaint the atlas and woods with `cereal/make/ears.py` and `woods.py`.
- `levels/02/view/field.js` keeps 1.48 m stands, near and far paintings interleaved at 8–27 m and fewer distant rows on phones. The broad wind shifts lean and light together, about 9 m every 4.9 s.
- `level.js` feeds the grain the town’s red light. The shader blends in moonlight from 0.48 to 1 night strength and softens red highlights. Day colours and prop lighting stay as in round 5.
- At the arena, gold and ember gains follow storm strength and depth over 10–45 m. Splayed roots and shorter loose heads replace solid bases along the rim.
- In the 43–68 m crossing the scrolling pressure map parts wheat around people with a soft 0.81–1.94 m radius. Tracks fade over 7.5 s. A low outer row and softer filtering on short stems limit flicker.
- Reviewed all 16 pairs at full saved size on desktop and simulated phone. See `out/cut-light-round6.jpg` and `out/{dusk,red}-transition.png`. Both builds briefly dim across the scene around dusk frame 80.

## Colour
A and B are near and far wheat unless named. Each cell gives hue of mean RGB in degrees, mean HSV saturation %, OKLab chroma ×100, then % with any channel above 250 and below 5. Measurements use `colour.py`. Coordinates and round 5 values are in `out/round6-colour.csv`.
Wheat in the five relit scenes stayed within 5° of today's hue and below 3% clipping. I prioritised the stated near saturation targets where the relative reduction differed. Day luma in 600 × 200 crops was 155.4 at herd and 154.5 at wade against 154.9 in r01.

| Area A / B | A today | A round 6 | B today | B round 6 |
|---|---|---|---|---|
| Wade | 39.3/59.7/11.4/0.0/0.4 | 37.7/60.8/10.2/0.0/0.0 | 36.9/29.3/5.3/0.0/0.0 | 35.1/53.7/9.3/0.0/0.0 |
| Herd | 38.6/54.3/10.9/0.1/0.3 | 37.6/57.1/10.8/0.0/0.0 | 39.3/25.7/4.7/0.0/0.0 | 36.0/52.1/9.0/0.0/0.0 |
| Dusk | 49.9/42.3/6.2/0.0/0.7 | 32.5/57.4/10.3/0.0/0.0 | 42.5/18.1/3.2/0.0/0.0 | 30.6/56.8/8.9/0.0/0.0 |
| Night | 65.3/30.0/4.5/0.0/0.2 | 70.2/29.4/3.7/0.0/0.0 | 88.6/16.6/2.3/0.0/2.1 | 90.4/15.1/2.2/0.0/1.3 |
| Red | 13.4/76.9/12.3/0.0/7.6 | 15.0/67.4/10.2/0.0/0.1 | 13.4/74.2/12.5/0.0/0.8 | 15.5/63.7/8.7/0.0/0.2 |
| Night lamp / red arch | 62.8/26.2/4.6/0.0/1.2 | 59.4/28.4/4.1/0.0/2.2 | 15.0/76.8/12.8/0.0/1.2 | 14.9/63.4/11.3/0.0/0.5 |
| Boss2 | 35.1/85.3/11.9/0.0/15.0 | 33.5/65.4/10.1/0.0/0.4 | 24.6/44.9/7.7/0.0/0.0 | 25.4/39.9/6.2/0.0/0.0 |
| Title | 38.5/82.3/11.4/0.0/11.4 | 37.2/69.3/10.7/0.0/1.0 | 28.7/39.1/6.5/0.0/0.0 | 31.8/42.9/6.7/0.0/0.0 |
| Boss3 | 35.5/85.2/12.0/0.0/10.5 | 34.7/68.0/9.9/0.0/1.1 | 25.7/63.9/7.4/0.0/1.3 | 24.6/54.9/6.2/0.0/0.3 |
| Sky / low sky | 208.0/58.1/10.7/0.0/0.0 | 206.3/57.7/10.6/0.0/0.0 | 205.0/62.4/11.3/0.0/0.0 | 204.6/60.3/11.0/0.0/0.0 |
| Wade / herd leaves | 101.0/51.4/7.5/0.0/0.7 | 101.9/50.9/7.4/0.0/0.7 | 148.1/40.7/5.2/0.0/0.0 | 151.1/40.2/5.1/0.0/0.0 |
| Tent roof / mill | 333.6/37.9/6.7/0.0/0.0 | 330.7/37.7/6.5/0.0/0.0 | 309.1/19.2/2.8/0.0/0.0 | 3.1/19.2/3.0/0.3/0.0 |
| Planks / boss2 platform | 27.3/50.7/8.1/0.0/0.0 | 26.7/49.9/8.1/0.0/0.0 | 36.3/77.4/10.3/0.1/4.2 | 36.4/77.1/10.2/0.0/4.0 |
| Boss2 leaves / mixed wheat | 62.7/92.9/8.9/0.0/61.2 | 61.8/92.8/9.1/0.0/60.2 | 29.8/58.8/9.9/0.0/2.0 | 27.5/42.7/7.0/0.0/0.0 |

## Checks and limits
- 512 files. All 400 comparisons and four full games matched. Final `?field=today` test found 0.00% of pixels differing by over eight levels at tents, herd and boss1. Earlier repeats varied up to 1.70%.
- Desktop figure area at wade, herd and tents was 1.42 → 1.45%, 3.99 → 3.95% and 1.73 → 1.83%. All three passed.
- Phone area went 2.30 → 2.15%, 4.17 → 4.05% and 2.44 → 2.20%. All gained light and colour contrast. Tents clears 90% at 90.2%, below the tool’s 93% threshold.
- Mean movement in sky / field / front went 1.22 / 4.27 / 2.32 → 1.17 / 3.91 / 2.12 on desktop and 1.02 / 3.93 / 2.09 → 1.00 / 3.81 / 1.84 on phone.
- Front 99th percentile matched today at 8.9 desktop and 7.6 phone. Field fell 16.3 → 15.2 and 16.7 → 16.1. Sky rose 7.3 → 7.6 and 7.4 → 7.7.
- M3 Pro at 2332 × 1458, all 16 scenes 0.9–2.6 ms faster before skipping idle map scans, slowest portal 17.3 → 16.1 ms. Afterwards, town 13.5 → 11.2, wade 12.3 → 9.8, herd 12.6 → 10.1 and portal 15.4 → 13.0 ms.
- Simulated phone, wheat drawn after opaque props. Five-run medians in ms, finest / fine / simple. 9/12 within 10%. Slowed portal missed by quality (+20%, +16%, +17.4%). Fewer draws at all settings. High variance even with plants hidden. See `out/round6-phone.csv` and `round6-phone-order*.csv`. No physical iPhone test.
- Full speed town 5.5 / 7 / 6.5 → 5 / 6.5 / 5.5 and portal 6 / 6.5 / 5.5 → 5 / 5.5 / 5.
- Slowed town 18 / 15 / 14.5 → 13 / 13 / 12.5 and portal 12.5 / 12.5 / 11.5 → 15 / 14.5 / 13.5. Run four passed all 12. Slowed portal finest varied from 7.5 to 60.5 ms.
- After a group passes, the dark track stays quite open for a few seconds. Small steps remain by camp and the distant mill breaks up in the phone trail shot.
