# Elevenfold 01 • tenth rendering review
Paths are relative to repo/core/view unless marked levels/ or aaa/. Only level 1 was targeted.
Costs marked ~ are estimated ms per frame on desktop / phone at full speed. The helper measures whole frames. Shared passes prevent reliable per-effect attribution.
1. Both • sky.js, mat.js, title.js • four RGBE panoramas sampled in solar coordinates and blended for time, biome and sky tint before PMREM. ~0.1 / 0.1 amortized. Regeneration can spike.
2. Both • mat.js, ink.js, recruit-banners.js, levels/01/view/world.js • triplanar albedo, slopes, wear, roughness, metalness, cavity, translucent leaves, glazed roofs, vertical grain, wet earth, snow and frost. Base HDR scene with MSAA ~7–11 / 4–6.
3. Both • ink.js, flat.js, people.js • rest-space cloth, leather, bright metal, lacquer and separate soft skin response. Included in scene cost. Phone stickers.js uses spare atlas space for small figures.
4. Both • mat.js, view.js, screen.js • staggered shadows with blocker-sensitive PCF on desktop, four shadow taps on phone, foot projections and half-size AO with two vertical phone taps. ~1.2 / 0.7.
5. Both • sky.js, screen.js, backdrop.js, levels/01/view/areas.js • height haze, aerial perspective, canopy light, luminous mist, sunset clouds. Desktop also traces through depth for shafts. ~0.4 / 0.1.
6. Both • levels/01/view/world.js • planar water, wave-normal Fresnel, glints, reflected warm pools, wet bank, layered ice and fractures. Glass and brass use PMREM in mat.js. ~2 / 0.5.
7. Both • screen.js • hourly exposure, luminance shoulder, grade, vignette and two bloom scales. Six bloom draws on desktop, three on phone. ~0.9 / 0.5.
8. Desktop • temporal.js, ink.js, screen.js • 4× MSAA, eight jitter phases, previous bones and arrow positions, camera reprojection, depth rejection, neighbourhood clipping, bounded sharpening. ~1.4. Phone uses 4× MSAA alone.
9. Desktop • temporal.js • short velocity shutter in the same resolve, up to 2.6 pixels per side, 1.2 on actors. Mixed coverage skips history and blur. ~0.3.
10. Desktop • view.js and temporal.js • reset on snap, title switch, resize, quality or camera jump. ~0.01.
Quality in view.js reduces grass, geometry, shadows and AO. Desktop first drops shutter blur. HDR resolution caps at 1.56 MP for up to 3.4 MP output. Phone caches the backdrop.
New repo files are core/view/temporal.js, aaa/make/surfaces.py, aaa/tools/read.js and levels/01/tex/{park,sunset,night,sky}.png (Poly Haven CC0). The script regenerates core/tex/detail.png. NOTES.md is outside repo.
## Round 10 • three picture rounds
Only mat.js and levels/01/view/world.js changed. Both renderers use the existing daylight and clearing weights. No new files, passes, texture fetches or lamps. Shader cost is part of the frame time below.
Green leaves absorb more blue. Lower sprays get stronger green fill than distant crowns. Marble bounce stays in the ivy. On the verge the grass keeps its colour through shadow.
Road light now follows the material and cast shadows. Removed the additive yellow wash, cooled stone, deepened damp joints and kept the earth brown. Dusk lighting, people, water and title code stayed untouched.
| Surface | Sun RGB today → final | Shade RGB today → final | Light change in sun / shade |
|---|---|---|---|
| Portal paving | 147/148/125 → 147/149/126 | 88/95/86 → 83/92/81 | +0.5% / −4.5% |
| Earth | 155/141/100 → 158/141/105 | 105/96/67 → 105/96/65 | +1.0% / −0.9% |
| Flood paving | 140/142/120 → 147/150/126 | 64/84/47 → 72/89/61 | +5.0% / +9.5% |
Town paving also shifted in round 9. On the 1311-wide page, sun RGB is 173/159/144 against round 8’s 172/158/143, shade 102/94/85 against 101/93/83.
Colour strength in sun/shade, original → round 9 → final. The left crowns are 68/53 → 58/45 → 69/54 and arch bush 62/66 → 40/40 → 64/67.
Right bush 80/64 → 68/44 → 78/66, portal verge 87/90 → 71/74 → 86/89, flood verge 102/90 → 81/72 → 103/88. Some samples remain 1–2 points low.
Other colour limits • trees behind 84/50 → 86/45 → 94/52 and flood tree box 25/41 → 40/41 → 47/47 exceed the upper sun target. The pillar box including stone is 59/58 → 51/44 → 51/63.
Tone • portal leaf step 106 versus round 9’s 109, flood 103 versus 105. Portal 75th/90th levels 163/194, crowns 188/199, portal itself 157/177. Buildings 181/201 still outside 169–177/205–213, arches 131/173 one low at the 75th. Road 131/181.
Blend • all three roads pass. Portal tower and arch fine detail still flagged at 24.3 and 17.3 against 23.6 and 16.8. Existing winter glasshouse and boss tower flags remain.
Read phone • light/colour separation round 8 → final. Portal 58.3/63.3 → 61.5/65.8, flood 49.6/49.4 → 50.4/50.1, town 61.9/66.0 → 61.8/66.0. All nine above the original and within the 3% limit versus round 8.
Dusk leaf sun/shade held at 107/57. Mean maximum channel difference against round 9 was 0.006/255 on phone and 0.00002/255 on desktop. All nine shots ran on both renderers without page errors.
Title • full shots matched round 9 exactly on both. The separate title check matched round 7 on desktop. Its phone capture varied by 6.45% of pixels against round 7 and 16.98% against round 9.
Film peaks • day4 1.9, night4 3.5, boss2 2.0, winter 2.1, rift1 4.2, forest 5.4, flood 3.4, garden 4.2. Only forest exceeded 5, on the right at frame 45.
Phone simulation ms • finest / fine / simple, original → final. Full portal 8/7.5/8 → 7/7/7.5, city 5.5/7.5/6 → 5.5/5.5/5. Slowed portal 19/16.5/16.5 → 16.5/17/17 and city 19/19.5/17.5 → 18.5/19/17.5.
Largest time increase was 3%. Slowed city finest drew 210 orders versus 208 original. The other eleven drew fewer. Desktop time last measured in round 9.
Rules matched in 384 comparisons and four full games. The helper skipped the name check because ESLint was unavailable. Both changed files passed node --check.
