# Elevenfold 01 • fifth rendering review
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
## Readability • original → round 5
Four rounds. Daylight returns to the original front light and haze. The path gets diffuse fill, pale iron and calmer joints. Shafts fade above it. At dusk, warm spill falls by a third. core/title/title.js dims the moon halo, clouds and reflected lights.
./look.sh read and read phone compare frozen MSAA renders with and without people, monsters and arrows. No temporal jitter. At changed scene pixels, measure absolute Rec.709 luma and mean absolute RGB differences in final 8-bit colour. Exclude bloom and AO outside the figures.
| Scene | Phone light | Phone RGB | Desktop light | Desktop RGB |
|---|---|---|---|---|
| title | 58.1→73.7 | 61.4→75.9 | 60.3→74.5 | 62.8→77.1 |
| day4 | 54.1→61.2 | 58.5→65.6 | 56.8→65.7 | 61.4→69.8 |
| forest | 44.0→45.1 | 47.8→49.6 | 46.2→48.9 | 50.0→52.9 |
| flood | 45.4→47.5 | 47.5→47.9 | 50.3→51.7 | 50.5→51.3 |
| garden | 48.8→53.8 | 52.3→61.0 | 50.0→55.8 | 53.7→62.6 |
| winter | 96.1→99.0 | 94.1→102.3 | 100.4→106.3 | 98.4→109.6 |
| night4 | 50.9→60.1 | 54.5→64.9 | 53.7→63.6 | 57.2→68.3 |
| rift1 | 53.3→57.5 | 57.2→61.7 | 59.6→63.5 | 62.8→67.4 |
| boss2 | 52.2→64.5 | 54.6→69.7 | 77.6→83.3 | 84.0→88.7 |
Phone bands.py on 844-wide JPEG pairs • play light day4 108→109, flood 121→125, rift1 113→114. Water fine contrast in table order 8→4, 12→8, 11→6, 17→9, 8→7, 12→9, 12→9, 15→9, 16→9.
Phone read.py nine-scene means • water spread .106→.064, busy 4.79→2.97, light .392→.343. Play busy 7.43→8.07 including stronger figures, especially on title 4.4→6.3.
Extra route checks • garden x3050 RGB 42.3→41.2 and winter x4760 light 79.6→76.9 fell short. Passing the fence can partly hide Sella. See out/route-844x390 and the 20-frame fights in out/fight-1280x590.
## Timing and checks
Desktop all ms, day4 / forest / night4 / rift1 / boss2. Original 22.3/24.2/23.7/30.6/30.4 → 16.7/16.0/18.1/24.2/25.7. Round 4 measured 11.8/11.4/12.6/16.5/16.2 against a much faster original 14.5/15.1/15.4/19.9/19.3.
Repeat original 22.4/23.3/23.5/28.9/29.8 → 17.2/17.7/17.8/26.0/24.6. Both paired tests improved, but missed 11 ms. Round 4 speed parity is unverified.
Phone simulation ms, finest / fine / simple. Full portal 13/13/11 → 12.5/12.5/9, city 11.5/12/11.5 → 11/8.5/8.5. Portal fine and simple draws increased 187→198 and 185→192. The other ten counts fell.
Slowed portal 20.5/19.5/18.5 → 16.5/16.5/15, city 19.5/17.5/15 → 16.5/17/16. Full-speed round 4 baselines were 5.5–7.5 ms. Slowed round 4 results were 17.5/17/18 and 20/21.5/18.
Both nine-spot sheets and motion rift1@2 had no reported errors. Rules matched in 384 comparisons and four full games. Node syntax passed. The helper skipped the name check because ESLint was unavailable.
Limits • Glass and brass use distant probes. Desktop updates the mirror every frame. Phone usually refreshes every sixth frame and reprojects camera travel, so moving objects can step. Thin particles can shimmer. Physical iPhone untested.
