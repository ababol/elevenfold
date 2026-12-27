# Elevenfold 01 • eleventh rendering review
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
## Round 11 • five picture rounds
Both paths use the existing lights and passes. No new source files, textures or draw calls. Shader work is included in whole-frame timings.
Forest • mat.js uses surface direction and light within each tuft to limit sky fill. Glasshouse fronds catch the sun through the panes. Floor squares respond to the existing shadow map. screen.js moves forest haze and weaker rays behind the near plants.
Phone film • original → final light steps at 1.7 s, palm 113 → 123 and orange 96 → 94. At 3 s, palm 145 → 143 and orange 102 → 110. Two steps are 2 points short. At 0 s the orange step is 82 → 99.
Dark share at 1.7 s • orange 40% → 32%, young trees 46% → 36%, crowns 23% → 14%, ivy 20% → 22%. The forest wall still has fewer dark patches. At 4.3 s portal bushes are 20% → 15%.
Phone leaf sun/shade, original → round 10 → final, measured with tone.py
- Forest 127/60 → 128/56 → 109/40. The broad crowns are darker. Flood 190/84 → 188/85 → 188/81.
- Town 180/106 → 178/101 → 177/95. Portal 181/84 → 186/80 → 185/70. The portal itself stays at 157/177 for P75/P90. Dusk holds 107/57.
Boss • flat.js deepens folds on the spring model before attack and hit effects. sky.js and screen.js soften distant spring scenery. levels/01/view/world.js quiets the pink lawn. The boss dominated both blurred and phone-width comparisons.
Feel boxes • background mean 153.5 → 150.7, colour 22.6 → 16.9, spread 40.2 → 34.7. Combined background P75/P90 189/209 → 178/186 including sky. Boss colour 93.8 → 90.3, lead 4.15× → 5.34×.
Read • boss light/colour phone 52.2/54.6 → 51.7/55.9, desktop 77.6/84.0 → 78.1/87.4. Phone light is down 0.5 and below round 10’s 64.7. All other spots beat the original on both measures on both paths.
Title • core/title/title.js and mat.js warm the panes, steps, flowers, lawn and reflection. In feel, glass light 138 → 140, roof 93 → 96, bushes 89 → 97, bank 73 → 76, water 80 → 80. Golden water pixels 10% → 10%. Bushes are still brighter than the reference.
Against round10/title-phone and title-computer the left 52% matches exactly. The top 38% matches on phone. Desktop differs at 56 pixels by 1/255 above the dome. The full title comparison is expected to change.
Blend flags • sharp joints on portal towers and arch, flood pillar and winter glasshouse. Low shade variation on portal road and boss towers, which also stand out more.
All nine shots on each renderer completed without errors. Added out/page/forest_2-{today,astra}.jpg from forest frame 54 at 1.8 s, scaled together to page size. All six changed modules passed node --check.
Film peaks, round 10 → final • day4 1.9 → 1.8, night4 3.5 → 3.0, boss2 2.0 → 2.0, winter 2.1 → 1.8, rift1 4.2 → 4.5, forest 5.4 → 4.7, flood 3.4 → 4.1, garden 4.2 → 3.9. Portal frame 44 and flood frame 104 exceed round 10.
Desktop ms, day4 / forest / night4 / rift1 / boss2 • original 14.7/15.6/15.5/19.6/19.4 → 11.5/10.9/12.3/16.3/15.7. Only forest met 11 ms. Round 10 omitted desktop timing. All five are below round 9’s recorded times, under a different load.
Phone simulation ms • finest/fine/simple. Round 10 full portal 7/7/7.5, city 5.5/5.5/5. Slowed portal 16.5/17/17 and city 18.5/19/17.5.
First run original → final • full portal 9/9/7.5 → 7.5/9/8.5, city 6/8/6.5 → 6/6/7. Slowed portal 15.5/13.5/14 → 15.5/16/15.5, city 19.5/19/18 → 17/16/16.5.
Slowed portal fine was 18.5% over this run’s reference. Slowed city finest used 213 vs 209 draw calls. Full-speed results were slower than round 10. The reference times shifted too.
Rules • 384 comparisons and four complete games matched. ESLint was unavailable so the helper skipped its names check.
Timing repeat, original → final • full portal 8.5/9/8.5 → 7/8/8.5, city 5.5/6/8 → 5.5/6/6.5. Slowed portal 15.5/15/16.5 → 17.5/16/16.5, city 17.5/15.5/13 → 16/17/16.
Repeat draw calls were equal or lower. Slowed city simple was 23% over the new reference. Neither the 15% ceiling nor round 10 timing was met consistently.
