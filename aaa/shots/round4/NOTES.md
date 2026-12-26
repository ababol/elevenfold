# Elevenfold 01 • fourth rendering review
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
Round 4 • core/title/title.js decouples lunar cloud falloff from the type mask, skips reflected stars and retains hair detail. mat.js shades tufts and small pads, cools tower glass, reduces paving glare and softens spring pinks.
## Verification
Desktop “all” at 3.4 MP in ms, original → new. day4 14.5 → 11.8, forest 15.1 → 11.4, night4 15.4 → 12.6, rift1 19.9 → 16.5, boss2 19.3 → 16.2. All faster, all over 11 ms.
Two rounds on both paths, five targeted scenes and then all nine, no shader or page errors. See out/pairs-phone/sheet.jpg and out/pairs-computer/sheet.jpg. Node syntax checks passed.
Rules matched across 384 comparisons and four complete games. The helper skipped the name check because ESLint was unavailable. Play was checked in code. The six-frame Rift check was in round 3.
Phone simulation • One paired run after the shader changes. Finest / fine / simple in ms and draw counts. All 12 used fewer draws, largest slowdown 7.5%. Physical iPhone untested.
Full portal 7.5/7.5/7 → 7/6.5/7.5, draws 198/184/182 → 177/182/177. Full city 5.5/5.5/6 → 5/5/5.5, draws 221/221/219 → 191/188/177.
Slowed portal 20/22/20 → 17.5/17/18, draws 159/180/176 → 135/131/125. Slowed city 19.5/20/18.5 → 20/21.5/18, draws 209/207/205 → 179/179/168.
## Remaining limits
Desktop redraws the cropped planar mirror every frame. Full-quality phone normally refreshes it every sixth frame, so moving objects can step. Both stagger shadow updates. The title uses a broad wave slope to fit the high moon into the reflection.
Glass and brass reflect the environment probe. It lacks nearby objects. The directional caster is elevated above the visible disc to clear hills.
Single-pixel details still shimmer. Wind and particles rely on history rejection without individual velocities. Some clothing and shell distinctions use vertex colour.
