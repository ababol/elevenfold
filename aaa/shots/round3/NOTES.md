# Elevenfold 01 • third rendering review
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
Quality in view.js reduces grass, geometry, shadows and AO. Desktop first drops shutter blur. HDR resolution caps at 1.92 MP for up to 3.4 MP output. Phone caches the backdrop.
New repo files are core/view/temporal.js, aaa/make/surfaces.py and levels/01/tex/{park,sunset,night,sky}.png (Poly Haven CC0). The script regenerates core/tex/detail.png. NOTES.md is outside repo.
## Picture reviews
The original five passes covered daylight, bloom, exposure, fog, snow, boss highlights, face fill and TAA. Round two rechecked every named scene on both paths after each treatment.
Sloped-surface stripes came from reconstructing AO positions on different rays than the sampled depth. Integer texel centres now agree. MSAA and signed coverage-safe velocity storage protect moving silhouettes.
Round 3 • Green shade with gold crown rims at dusk, blue tower glass, softer plaza, pink blossoms and red petals, softer boss reflection and stall, lighter lily pads and fewer dark motion outliers.
Phone budget • Trimmed mirror resolution, grass, near range and AO work in view.js, screen.js and levels/01/view/world.js. No extra light or post pass.
## Opening picture on both paths
core/title/title.js, title.js and mat.js • Reused scene, shadows, HDR and planar passes. Title-only shader costs are included in those passes. The helper does not isolate the title in ms.
Review 1 • Replaced skyline slope stripes with hillside shading, added lunar seas and smaller stars, controlled icy flowers and broke up reflected moonlight. Left sky kept quiet for type.
Review 2 • core/title/props.js uses rest-space bark, end grain, drum skin and hardware. Hair, boots and tunic catch cool and warm light. Grass instances form small groups of bank reeds.
Review 3 • Corrected the bowl material slot and bank coordinates. Lit damp ground and trunk, softened the lantern halo and reprojected the cached phone mirror during camera travel.
Play resets history. The title restores borrowed materials, geometry, lamps and mirror callback on exit. The menu, control rotation, poses and models are unchanged.
Portrait preview at out/phone-upright/b_title.png used a temporary 390 × 844 canvas. The controls normally rotate an upright phone to landscape. No size override remains.
## Verification
Desktop “all” at 3.4 MP in ms, original → new. day4 14.5 → 11.6, forest 15 → 11.3, night4 15.2 → 12.4, rift1 19.6 → 16.5, boss2 19.2 → 16.2. All faster, all over 11 ms.
Both nine-scene sets reported no shader or page errors. See out/pairs-phone/sheet.jpg and out/pairs-computer/sheet.jpg. Checked all six out/motion-rift1_2.jpg frames at 4×. Node syntax checks passed.
Rules matched across 384 comparisons and four complete games. The helper skipped the name check because ESLint was unavailable. Play was checked in code, not as a recorded transition.
Phone simulation • Three runs, paired within each run only. Times below are original → new ms in finest / fine / simple order. No averaging across different baselines.
Slowed portal with similar baselines in runs 1 and 3 measured 18.5/18.5/18 → 17/17/16.5 and 18/17.5/18.5 → 18/19/17.5. Full city finest was 5.5 → 5.5 all three times.
All slowed portal and full city settings stayed within +15%. Exceptions elsewhere were run 1 full portal simple 6.5 → 7.5 (+15.4%) and run 2 slowed city simple 16 → 19.5 (+21.9%). The latter baseline was 20 in both other runs.
Run 3 stayed within time limits but full portal fine drew 188 → 190 orders and simple 186 → 194. The other 34 paired draw counts fell. Physical iPhone performance remains unverified.
## Remaining limits
Desktop redraws the cropped planar mirror every frame. Full-quality phone normally refreshes it every sixth frame, so moving objects can step. Both stagger shadow updates. The title uses a broad wave slope to fit the high moon into the reflection.
Glass and brass reflect the environment probe. It lacks nearby objects. The directional caster is elevated above the visible disc to clear hills.
Single-pixel details still shimmer. Wind and particles rely on history rejection without individual velocities. Some clothing and shell distinctions use vertex colour.
