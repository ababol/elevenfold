# Elevenfold 01 • seventh rendering review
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
## Original → round 7 on phone • two film passes
levels/01/view/world.js now lights the inland pond bed by hour and filters its planar reflection separately from the canal. view.js and mat.js ease in high foliage fill as the key turns at the forest exit. No extra passes.
read phone (round 7) and read (desktop round 6) compare frozen MSAA renders with and without actors. Values are mean absolute luma and RGB differences at changed scene pixels in 8-bit colour. No jitter. All phone values exceed the original.
| Scene | Phone light | Phone RGB | Desktop light | Desktop RGB | Phone water ratios L / spread / busy / colour |
|---|---|---|---|---|---|
| title | 58.1→73.7 | 61.4→75.9 | 60.3→74.5 | 62.8→77.1 | 0.930 / 0.890 / 0.613 / 0.967 |
| day4 | 54.1→61.3 | 58.5→65.7 | 56.8→65.7 | 61.4→69.8 | 0.836 / 0.916 / 0.869 / 1.041 |
| forest | 44.1→45.1 | 47.8→49.9 | 46.2→48.9 | 50.0→53.3 | 0.942 / 0.774 / 0.908 / 1.060 |
| flood | 45.4→47.4 | 47.5→48.8 | 50.3→51.6 | 50.5→52.0 | 0.885 / 0.801 / 0.771 / 1.001 |
| garden | 48.7→53.8 | 52.2→61.0 | 50.0→55.8 | 53.7→62.6 | 0.897 / 0.868 / 0.944 / 1.059 |
| winter | 96.1→99.0 | 94.1→102.3 | 100.4→106.3 | 98.4→109.6 | 0.909 / 0.820 / 0.803 / 0.985 |
| night4 | 50.9→60.1 | 54.5→64.9 | 53.7→63.6 | 57.2→68.3 | 0.978 / 0.831 / 0.845 / 1.008 |
| rift1 | 53.3→57.8 | 57.3→62.5 | 59.6→63.5 | 62.8→67.5 | 0.924 / 0.887 / 1.007 / 1.062 |
| boss2 | 52.2→64.5 | 54.6→69.7 | 77.6→83.3 | 84.0→88.7 | 0.888 / 0.831 / 0.843 / 1.022 |
Water ratios are round 6 divided by the original, using read.py on PNGs. The canal shader path, daylight greens and projected shafts are unchanged in round 7.
Film • peak absolute change left / middle / right, original → final. Forest 3.5/2.6/2.2 → 2.3/2.4/1.8. Night4 7/11.3/8.2 → 4.4/4/3.3. Flood 1/1.7/2.6 → 0.9/2.4/2.7. Garden 9.3/2.3/2.7 → 8.7/2.9/3.1.
All 12 regions within original +1. Forest left at 46→47 fell from +4.36 in round 6 to +1.19. Flood frame 0 pond samples measured 69 and 90 luma vs grass 85 and 96. Reflections can still exceed shaded grass. Night4 frame 150 pond 49 and 60 vs grass 72.
## Timing and checks
Round 6 desktop all ms, day4 / forest / night4 / rift1 / boss2. Original 23.5/26.2/26.7/32.2/21.8 → 12.3/11.6/13.4/16.3/16.5. Round 5 recorded 16.7/16.0/18.1/24.2/25.7. System load varied. Still above 11 ms.
Round 7 phone simulation ms, finest / fine / simple, original → final. Portal full 8/7.5/6.5 → 7.5/7/6.5, slowed 15/16.5/14.5 → 14/15/15.5.
City full 6.5/6/5.5 → 5.5/6/5.5, slowed 15.5/17.5/17 → 14/14.5/16.5. Worst slowdown 6.9% at slowed portal on simple. Fewer draw calls in every measured configuration.
Round 6 phone repeat, portal full 8/8/7, slowed 15/16/16. City full 5.5/5.5/5, slowed 14/16/16. These are separate runs with varying system load.
All nine shots on each renderer reported no errors. Rules matched in 384 comparisons and four full games. Node syntax passed. The helper skipped the name check because ESLint was unavailable.
Limits • Glass and brass use distant probes. Desktop updates the mirror every frame. Phone usually refreshes every sixth frame and reprojects camera travel, so moving objects can step. Thin particles can shimmer. Physical iPhone untested.
