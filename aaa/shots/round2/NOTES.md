# Elevenfold 01 • second rendering review
Paths are relative to repo/core/view unless marked levels/ or aaa/. Only level 1 was targeted.
Costs marked ~ are estimated ms per frame on desktop / phone at full speed. The helper measures whole frames. Shared passes prevent reliable per-effect attribution.
1. Both • sky.js, mat.js, title.js • four RGBE panoramas sampled in solar coordinates and blended for time, biome and sky tint before PMREM. ~0.1 / 0.1 amortized. Regeneration can spike.
2. Both • mat.js, ink.js, recruit-banners.js, levels/01/view/world.js • triplanar albedo, slopes, wear, roughness, metalness, cavity, translucent leaves, glazed roofs, vertical grain, wet earth, snow and frost. Base HDR scene with MSAA ~7–11 / 4–6.
3. Both • ink.js, flat.js, people.js • rest-space cloth, leather, bright metal, lacquer and separate soft skin response. Included in scene cost. Phone stickers.js uses spare atlas space for small figures.
4. Both • mat.js, view.js, screen.js • staggered shadows with blocker-sensitive PCF on desktop, four taps on phone, foot projections and half-size bilateral AO. ~1.2 / 0.7.
5. Both • sky.js, screen.js, backdrop.js, levels/01/view/areas.js • height haze, aerial perspective, canopy light, luminous mist, sunset clouds. Desktop also traces through depth for shafts. ~0.4 / 0.1.
6. Both • levels/01/view/world.js • planar water, wave-normal Fresnel, glints, reflected warm pools, wet bank, layered ice and fractures. Glass and brass use PMREM in mat.js. ~2 / 0.5.
7. Both • screen.js • hourly exposure, luminance shoulder, grade, vignette and two bloom scales. Six bloom draws on desktop, three on phone. ~0.9 / 0.5.
8. Desktop • temporal.js, ink.js, screen.js • 4× MSAA, eight jitter phases, previous bones and arrow positions, camera reprojection, depth rejection, neighbourhood clipping, bounded sharpening. ~1.4. Phone uses 4× MSAA alone.
9. Desktop • temporal.js • short velocity shutter in the same resolve, up to 2.6 pixels per side, 1.2 on actors. Mixed coverage skips history and blur. ~0.3.
10. Desktop • view.js and temporal.js • reset on snap, title switch, resize, quality or camera jump. ~0.01.
Quality in view.js reduces grass, geometry, shadows and AO. Desktop first drops shutter blur. HDR resolution caps at 1.92 MP for up to 3.4 MP output. Phone caches the backdrop.
New repo files are core/view/temporal.js, aaa/make/surfaces.py and levels/01/tex/{park,sunset,night,sky}.png (Poly Haven CC0). The script regenerates core/tex/detail.png. NOTES.md is outside repo.
## Picture reviews
The original five passes covered daylight, bloom, exposure, fog, snow, boss highlights, face fill and TAA. Round two rechecked every named scene on both paths after each treatment.
Sloped-surface stripes came from reconstructing AO positions on different rays than the sampled depth. Integer texel centres now agree. MSAA and signed coverage-safe velocity storage protect moving silhouettes.
Review 1 • Lit the shaded forest stall, reduced the bright spring reflection beneath the boss and gave the glowing garden plants light in the mist.
Review 2 • Reduced the blue mist, preserved green in bright foliage and enlarged small guards inside existing phone cells. Cropped the desktop mirror frustum to the visible strip.
Review 3 • Broke up the smooth sunset with cirrus, softened the brightest sprays and restored light on low lilies. Kept the courtyard pool calmer than the foreground canal.
Close checks • 400 × 300 gate, tower, road, forest and Sella pairs. Separate face response avoids classifying cheek colour as leather. Distant grass skips the bend joint and leaves reuse the sun shadow.
## Verification
Final desktop “all” times in ms for 3.4 MP output, original → new
day4 15.1 → 12.7, forest 16.1 → 12.5, night4 16.1 → 13.7, rift1 20.6 → 17.9, boss2 20.9 → 18.0. All faster, all over 11 ms.
Three final WebKit phone simulations with identical code. Each triplet is finest / fine / simple. Medians of the three runs, original → new, in ms followed by draw counts.
Full portal 7.5/7/7.5 → 7/7/6. Draws 190/187/185 → 171/187/178.
Full city 6/5.5/7 → 5.5/6/5.5. Draws 220/221/219 → 191/188/177.
Slowed portal 18/18/19 → 19/19.5/19.5. Draws 153/146/146 → 136/132/125.
Slowed city 20/20.5/20.5 → 19.5/19.5/18.5. Draws 209/207/205 → 179/179/168.
Largest median paired increase was 13.9%. No median draw count increased. These results do not guarantee the limit on a physical iPhone.
Run one exceeded 15% in 7 of 12 cases, worst full city finest at 6 → 9 ms. Slowed city with drawing disabled also rose from 2 to 5 ms.
Run two met the time ceiling but exceeded draws at slowed portal fine (146 → 163) and simple (146 → 153). Run three met both limits in all 12.
Both nine-scene sets had no shader or page errors. See out/pairs-phone/sheet.jpg and out/pairs-computer/sheet.jpg. Checked both out/motion-{rift1_2,night4_3}.jpg six-frame strips at 4×.
Rules matched in 384 comparisons and four complete games. Node syntax checks passed. The helper skipped the name check because ESLint was unavailable.
## Remaining limits
Desktop redraws the cropped planar mirror every frame. Full-quality phone normally refreshes it every sixth frame, so moving objects can step. Both stagger shadow updates.
Glass and brass reflect the environment probe. It lacks nearby objects. The directional caster is elevated above the visible disc to clear hills.
Single-pixel details still shimmer. Wind and particles rely on history rejection without individual velocities. Some clothing and shell distinctions use vertex colour.
