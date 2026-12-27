# Elevenfold 01 • twelfth rendering review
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
## Round 12 • spring boss • three picture rounds
Both renderers use the same light and shadow maps as before. No new draws, buffers or textures. The estimates above include shader work.
sky.js and levels/01/view/areas.js • the spring sun shines from the front through the dome ribs. Light blue sky, cream clouds and pink trees keep their local colours.
screen.js • soften the distant landscape beyond the lawn. On phone the cached backdrop has no individual depths, so it receives the distant light as one layer.
flat.js • direct sunlight controls the deep red petal shadows. Vines and legs keep dark recesses. Attack indicators and hit flashes are applied afterwards.
levels/01/view/world.js and ink.js • a quieter green lawn behind the road, clear faces and armour, deeper cloth folds in spring.
Feel • background original → round 11 → final. Light 153.5 → 150.7 → 150.6, colour 22.6 → 16.9 → 21.0, spread 40.2 → 34.7 → 35.9. Drawing 12.2 → 10.5 from original to final.
Boss colour 94.3, lead 4.49×. Solo phone read light/colour 52.7/55.5 → 56.4/64.2. The three light readings were 51.1, 57.7 and 56.4. Read measures the entire group including the boss.
All nine spots exceeded the original on both read measures. Boss in the full run, phone 52.2/54.6 → 58.7/66.8 and desktop 77.6/84.0 → 82.7/92.3.
Film peaks • day4 1.7, night4 3.5, boss2 4.0 at frame 58 (original 4.6), winter 2.1, rift1 4.6, forest 5.1, flood 3.7 and garden 4.1.
Title • look.sh compares with round 7. Direct comparison with round 11 matched the feel JPEG, feel PNG and desktop PNG exactly. Separate phone PNG differed at 17.42% of pixels, mean maximum channel difference 0.511/255.
Forest • no change to the shading formula. The film frames varied between runs. Palm/orange sun to shade steps at 1.7 s were 121/97 vs 123/94 in round 11.
Speed • phone simulation in ms per frame, finest/fine/simple. The helper measures the original and the current build. Round 10 and 11 comparisons use saved timings.
Round 10 full portal 7/7/7.5, city 5.5/5.5/5. Slowed portal 16.5/17/17, city 18.5/19/17.5.
First isolated pair • full portal 8/8/6.5 and 7/9/8, city 6.5/6.5/7 and 8/7/6.5. Slowed portal 16/18.5/17.5 and 16/15.5/15, city 20.5/17.5/16.5 and 19/18.5/15.5.
mat.js skips forest fill outside the woods. After the first timing pair, ground cover and crowns reuse the forest weight. areas.js and world.js skip inactive season calculations and two procedural flower patterns outside spring and autumn.
Final pair ran sequentially with no concurrent jobs. Each row gives original → final in ms, finest/fine/simple.
Run 1 full • portal 8/7/7 → 8/9/7, city 6/6.5/6 → 8/6.5/8.5. Slowed • portal 11/16/15 → 14.5/16/15.5, city 20/17.5/17 → 18/16.5/16.
Run 2 full • portal 7.5/7.5/8.5 → 7/7.5/8.5, city 6/5.5/7 → 5.5/5.5/7.5. Slowed • portal 16/16.5/16 → 11.5/15.5/15.5, city 17.5/19/17.5 → 13.5/14/13.5.
Limits • run 1 exceeded 15% for full portal fine, city finest and simple, and slowed portal finest. Run 2 stayed within 15%. Slowed city finest used 211 vs 208 and 210 vs 208 draws. Full portal fine used 187 vs 186 on run 2.
Round 11 adds per-leaf arithmetic. No repeatable frame cost can be attributed specifically to it. Removing all instanced plants saved 2.5 ms then cost 1.5 ms vs full city finest. The benchmark changes poses and counts between samples.
Full city simple remains slower than round 10 in both final runs despite the skipped work. Both slowed runs beat round 10 on all tiers. The helper does not isolate a single shader or time boss2 on phone.
All seven changed JS modules passed node --check. After the arithmetic shortcuts, both read suites still beat the original and the boss scores held. Rules matched in 384 comparisons and four complete games. ESLint was unavailable for the names check.
