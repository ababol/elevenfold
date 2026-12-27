# Elevenfold 01 • fourteenth rendering review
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
## Round 14 • daylight at the portal and pond, two spring boss fixes
Five tuning rounds followed by final checks. Both renderers use the same maps and passes as round 13. No new lamps, programs or draws added to the design.
mat.js • use the original transmitted sunlight and leaf pigment in the clearing. Preserve light within each tuft, cool the last row, soften low foliage shade and separate lilac petals from vines. Only the transition needs both lighting models.
sky.js and levels/01/view/areas.js • slightly brighter daylight horizon through the trees. The existing glasshouse shafts stay behind the fighters. The town gets a small warm lift on distant foliage. Banner and sign materials unchanged.
mat.js and levels/01/view/world.js • warm marble, raised pads with translucent rims and pink flowers, quieter bright reflections. The pads bypass wet-stone shading.
flat.js • soften the depth comparison on upper spring petals, leaving the dome ribs visible. world.js • vary grass height and reach in clumps with bare patches between.
Daylight brief RGB • reference → final. Recalculated on out/page using the brightest 30% by .30R + .59G + .11B and darkest 30% for shaded bushes. The brief does not specify the fraction. All channels within 5 by this estimate.
Portal • big trees 160/197/142 → 162/197/143, far 199/216/147 → 197/213/146, beam 166/160/141 → 167/159/144.
Portal • bushes in shade 57/90/19 → 55/88/20, hill 171/178/129 → 175/179/131.
Flood • far trees 187/213/187 → 185/212/184, near 162/186/115 → 165/188/117, pads 140/149/110 → 137/151/109, water 156/166/111 → 154/166/110.
Contrast uses the brightest quarter and different pad crops. Portal left 10/50/90% 102/157/197 → 102/161/202, fine 9.4 → 9.6. Ivy low 73 → 71. Lilac arch 7.1 → 7.8%, glasshouse 15.6 → 16.7%.
Pad highlights portal 195/205/130 → 194/205/129, flood left 197/207/129 → 195/206/127. Centre flood green 192 → 199. The middle of the pond remains darker than the original. Compared both phone pairs in out/pairs-phone.
Read phone light/colour • rift1 53.3/57.2 → 62.4/66.9 and flood 45.4/47.5 → 50.4/50.0. Round 13 was 61.6/65.9 and 50.2/50.0.
Desktop • rift1 59.6/62.8 → 69.9/73.5 and flood 50.3/55.3 → 55.5/53.6. Boss lead 1.36/1.59/4.23 for spread, drawing, colour. Boss phone light 58.4 vs 58.7 last round, town 61.8 vs 61.9.
Read limits • unchanged phone forest colour 47.6 vs original 47.8. Forest light 45.4 vs 44.1. All other light and colour tests beat the original.
Compared to round 13 phone PNGs • title, dusk, winter, garden identical. Forest within one channel level. The flood banner centre differs by at most one level under the adjusted daylight.
Film all, round 13 → final • portal 4.5 → 4.2, flood 4.0 → 3.5, boss 4.8 → 4.1, town 1.8 → 1.7. No render errors.
Peaks over round 13 • dusk 3.0 → 3.5, winter 1.8 → 2.1, forest 4.3 → 4.5, garden 4.0 → 4.1. These peaks vary between captures. No changes made to chase them in protected scenes.
Phone simulation ms per frame • original → final, finest/fine/simple. Full run 1 portal 8.5/8/5.5 → 7.5/8/7.5, city 5.5/5.5/8 → 5.5/6/6.
Slowed run 1 • portal 17.5/16.5/16 → 15/16.5/17, city 18.5/17.5/17 → 19/16.5/13.5. Full portal simple exceeded 15%.
Full run 2 • portal 22/19/17.5 → 7.5/7.5/6.5, city 6/5.5/7 → 6/5.5/6. The baseline portal varied too much to claim a speedup.
Slowed run 2 • portal 15.5/16.5/15 → 15/16/18, city 18/16/17 → 20/18.5/19. Portal simple and city fine exceeded 15%. Slowed city finest used 210 then 213 draws vs 208.
All five changed modules passed node --check. Rules matched in 384 comparisons and four full games. The names check skipped because ESLint was unavailable.
