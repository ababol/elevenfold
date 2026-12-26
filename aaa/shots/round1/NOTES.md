# Elevenfold 01 • final rendering notes
Paths below start in repo/core/view unless they start with levels or aaa.
Times marked ~ are engineering budgets in ms per frame, desktop / phone. The helper measures entire frames, not individual shaders. Shared work is counted once.
1. Both • sky.js, mat.js and title.js decode four RGBE panoramas before PMREM, rotate the bright lobes and blend with hour, biome and sky tint. ~0.1 / 0.1 amortized, rebuilds can spike.
2. Both • mat.js, ink.js, levels/01/view/world.js. Triplanar slopes, roughness, cavity, moss, transmission, snow, damp paving, figure weave and lacquer. Base scene with image lighting ~6 / 4.
3. Both • mat.js, view.js and screen.js. Blocker-dependent PCF on desktop, four taps on phone, foot projections and half-size bilateral AO. ~1.2 / 0.7 with staggered shadows.
4. Both • sky.js, screen.js and backdrop.js. Height and distance haze, canopy light, desktop depth rays. ~0.4 / 0.1.
5. Both • levels/01/view/world.js. Planar canal, Schlick Fresnel, wave slope filtering, sun glitter, wet banks and ice. Glass and brass use PMREM in mat.js. ~1 / 0.6 including mirror.
6. Both • screen.js. HDR shoulder, hourly exposure, bloom at two scales, vignette and sRGB. Three bloom draws on phone, six on desktop. ~0.9 / 0.5.
7. Desktop • temporal.js, ink.js and view.js. Eight jitter phases, matrix reprojection, previous bones and arrow positions, clipped history with depth rejection, final sharpening. ~1.4.
8. Desktop • temporal.js. Camera and actor velocity in the same resolve, centred shutter up to 2.6 pixels each way, 1.2 on actors. ~0.3. Phone retains 4× MSAA instead of temporal effects.
9. Desktop • view.js and temporal.js invalidate on snap, title switch, resize, quality, camera position, rotation or FOV jump. ~0.01.
Quality steps in view.js reduce drawing work, resolution, shadows and AO. Desktop resolves up to 2.16 MP HDR then grades at up to 3.4 MP output. Phone caches the backdrop and uses stickers.
New files in repo are core/view/temporal.js, aaa/make/surfaces.py and levels/01/tex/{park,sunset,night,sky}.png (Poly Haven CC0). The script replaces core/tex/detail.png. NOTES.md is outside repo.
## Five reviews of the nine pairs
1. Flat daylight, weak night glow, aliased silhouettes. Backlit trees and roofs, opened the bloom threshold and adjusted depth rejection.
2. Snow clipping, buried faces, soft signs. Lowered winter exposure, added fill and reduced history softness.
3. Flat moonlight, smeared canal, grey garden. Aligned the title moon, narrowed reflection filtering and cooled the night garden.
4. Dense forest shadows, white winter haze, overbright faces. Added canopy lighting, cooled snow shadows and controlled skin fill.
5. Shaft stripes on sky, blown lamps, dull boss plates. Bounded scattering, reduced dusk bloom and added lacquer highlights.
## Verification
Desktop before → after, median ms including GPU at 2332 × 1458 output
day4 15.2 → 9.6, forest 16.5 → 10.3, night4 15.8 → 10.1, rift1 20.4 → 12.0, boss2 21.5 → 13.1.
Two final WebKit phone simulations with unchanged settings, before → after, finest quality, median ms
Portal 12.5 → 7 and 7 → 7.5. City 6 → 5 and 6.5 → 5. Slowed portal 15.5 → 17.5 and 15.5 → 14.5. Slowed city 18.5 → 17.5 and 16 → 16.5.
Finest draw calls fell in both trials, e.g. portal 196 → 172 and city 218 → 189. Both trials met the 15% time ceiling at finest.
Lower tiers varied. First trial exceeded 15% on city simple (5 → 7), slowed portal fine (13.5 → 17.5) and simple (11 → 15.5).
Repeat met the time ceiling throughout, but full-speed portal fine and simple used 197 vs 187 and 192 vs 186 draws. No guarantee across every preset.
The helper found no render or shader errors in the final nine pairs on either path. Inspected full-size crops and six consecutive rift1 frames. See out/pairs-computer, out/pairs-phone and out/motion-rift1_2.jpg.
Rules matched in 384 comparisons and four complete games. ESLint was absent so the helper skipped name validation. Node syntax checks passed.
## Remaining limits
Rift and boss miss 11 ms. Finer moving contours can still alias. Depth rejection covers wind and particles without individual vectors. Thin cards and outlines can shimmer.
Reflections on buildings use the photographic environment, so nearby objects are missing there. The canal uses the actual scene. Shadow light is raised above the visible disc to clear hills.
Mirror and shadow maps refresh every fourth desktop frame and every sixth at full phone quality. This saves orders but can cause stepping. Some actor material choices rely on vertex colour.
