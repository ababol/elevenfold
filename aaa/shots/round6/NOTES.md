# Elevenfold 01 • sixth rendering review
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
## Original → round 6 • three picture passes
levels/01/view/world.js and core/title/title.js restore coloured reflections and depth at the bank. screen.js projects golden shafts behind actors on live and cached foliage. sky.js, mat.js and world.js restore daylight greens. No extra passes.
./look.sh read and read phone compare frozen MSAA renders with and without people, monsters and arrows. No temporal jitter. At changed scene pixels, measure absolute Rec.709 luma and mean absolute RGB differences in final 8-bit colour. Exclude bloom and AO outside the figures.
| Scene | Phone light | Phone RGB | Desktop light | Desktop RGB | Phone water ratios L / spread / busy / colour |
|---|---|---|---|---|---|
| title | 58.1→73.7 | 61.4→75.8 | 60.3→74.5 | 62.8→77.1 | 0.930 / 0.890 / 0.613 / 0.967 |
| day4 | 54.1→61.2 | 58.5→65.6 | 56.8→65.7 | 61.4→69.8 | 0.836 / 0.916 / 0.869 / 1.041 |
| forest | 44.0→45.1 | 47.8→49.9 | 46.2→48.9 | 50.0→53.3 | 0.942 / 0.774 / 0.908 / 1.060 |
| flood | 45.4→47.4 | 47.5→48.8 | 50.3→51.6 | 50.5→52.0 | 0.885 / 0.801 / 0.771 / 1.001 |
| garden | 48.8→53.8 | 52.3→61.0 | 50.0→55.8 | 53.7→62.6 | 0.897 / 0.868 / 0.944 / 1.059 |
| winter | 96.1→99.0 | 94.1→102.3 | 100.4→106.3 | 98.4→109.6 | 0.909 / 0.820 / 0.803 / 0.985 |
| night4 | 50.9→60.1 | 54.5→64.9 | 53.7→63.6 | 57.2→68.3 | 0.978 / 0.831 / 0.845 / 1.008 |
| rift1 | 53.3→57.5 | 57.2→62.0 | 59.6→63.5 | 62.8→67.5 | 0.924 / 0.887 / 1.007 / 1.062 |
| boss2 | 52.2→64.5 | 54.6→69.7 | 77.6→83.3 | 84.0→88.7 | 0.888 / 0.831 / 0.843 / 1.022 |
Water ratios are round 6 divided by the original, using read.py on PNGs. Phone mean spread rose from round 5’s .064 to .089 vs original .106. Land colour flood / rift1 / forest now .19 / .22 / .24 vs original .20 / .22 / .23.
Phone exceptions • forest spread below .80 and rift1 busy above 1. Desktop exceptions • forest / flood spread .729 / .792, night4 light 1.006. Desktop water colour and busy met both targets everywhere.
Compared with round 5, flood light lost 0.1 on both platforms and title RGB lost 0.1 on phone. Other readings held or improved. Round 5’s extra garden and winter gate tests were outside this round’s nine spots.
## Timing and checks
Desktop all ms, day4 / forest / night4 / rift1 / boss2. Original 23.5/26.2/26.7/32.2/21.8 → 12.3/11.6/13.4/16.3/16.5. Round 5 recorded 16.7/16.0/18.1/24.2/25.7. System load varied. Still above 11 ms.
Phone simulation ms, finest / fine / simple, original → run 1. Portal full 8/7/6.5 → 8/7.5/7, slowed 15/17.5/16.5 → 15.5/15/14.5. City full 7/6/6 → 6.5/6/7, slowed 15/16/17 → 16/18/17.
Repeat portal full 8/7.5/7 → 8/8/7, slowed 16.5/16.5/16 → 15/16/16. City full 7/5.5/6 → 5.5/5.5/5, slowed 16/18.5/17 → 14/16/16.
Round 5 portal full 12.5/12.5/9, slowed 16.5/16.5/15. City full 11/8.5/8.5, slowed 16.5/17/16. Slowed results varied up to 1 ms slower. Run 1 simple city exceeded 15% vs original. Repeat portal fine/simple used 10/8 extra draws vs original.
All nine shots on each renderer reported no errors. Rules matched in 384 comparisons and four full games. Node syntax passed. The helper skipped the name check because ESLint was unavailable.
Limits • Glass and brass use distant probes. Desktop updates the mirror every frame. Phone usually refreshes every sixth frame and reprojects camera travel, so moving objects can step. Thin particles can shimmer. Physical iPhone untested.
