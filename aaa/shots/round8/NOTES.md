# Elevenfold 01 • eighth rendering review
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
## Round 8 • five picture rounds, no new passes or real lights
The scene table gives read mean light/RGB differences with and without actors on changed pixels, original → final. All exceed the original. Desktop round 7 read was not recorded in the previous notes.
| Scene | Light borrowed from the title and what stayed | Phone | Computer |
|---|---|---|---|
| title | Kept the moon, lantern, water and Sella untouched. Desktop matched exactly. Phone exceeded tolerance. | 58.1/61.4 → 73.7/75.8 | 60.3/62.8 → 74.5/77.1 |
| day4 | Kept daylight and door colours. Softer masonry lets cast shadows cross the chapel and road. | 54.1/58.5 → 61.9/66.0 | 56.8/61.4 → 66.3/70.0 |
| night4 | Warm window cores and lamp pools stand against cooler trees and teal roofs. Kept the burning sky. | 50.9/54.5 → 61.6/64.8 | 53.7/57.2 → 64.3/67.6 |
| rift1 | Violet spill meets warm doorways and cooler arch shadows. Kept attack colours and portal animation. | 53.3/57.3 → 58.3/63.3 | 59.6/62.8 → 64.5/68.8 |
| flood | Kept daylight and pond reflections. Added contrast on the road and softened glasshouse details. | 45.4/47.5 → 49.6/49.4 | 50.3/50.5 → 53.7/52.6 |
| forest | Lifted deep shade around the warm path. Kept the golden shafts. | 44.1/47.8 → 47.3/48.9 | 46.2/50.0 → 50.6/51.7 |
| garden | Plants light the lane and fade between lamp slots. Kept the blue canopy and mist. | 48.7/52.2 → 57.4/63.0 | 50.0/53.7 → 59.3/64.4 |
| winter | Kept blue snow shadows and bright tracks. Only shared building and light transitions apply. | 96.1/94.1 → 102.4/104.2 | 100.4/98.4 → 109.9/111.7 |
| boss2 | Kept pink blossoms, boss and warning colours. Only shared building and light transitions apply. | 52.2/54.6 → 64.7/69.7 | 77.6/84.0 → 83.8/89.0 |
Extra pools • night4 at 1440, 1550, 1640 and rift1 at 2680. Phone 60.1/62.1, 61.0/64.4, 62.4/64.9, 55.7/60.2. Desktop 63.1/65.2, 63.0/66.3, 65.4/68.0, 62.6/67.2. All above round 7.
view.js eases the garden weight over 1.6 s, fades competing plant lamps and extends foot shadows in the same draw. sky.js blends successive PMREMs for 1.5 s via mat.js, world.js and ink.js. Cuts take the new probe immediately.
film all • inspected every tenth night4 and garden frame. Peak absolute steps at 160–170 fell from 32.31 to 1.01 and 10.43 to 3.96 respectively. Whole takes peak at 3.7 and 4.0. Forest right still reaches 5.8.
blend • town and dusk pass joints and shade. Lit dusk tower stands out. Portal arch fine detail 16.8 → 18.5 includes two knights. Flood glasshouse shade 17.1 → 15.4. Boss tower shade and winter glasshouse joints also flagged.
Darkest tenth • day4 44.4 → 42.6, rift1 38.8 → 37.0, forest 48.7 → 45.9, flood 56.6 → 53.7, night4 36.9 → 31.0. Last three miss 5%.
Title • desktop exact twice. Phone title 15.45% changed, mean 0.417/255. Full shots phone 6.45%, mean 0.148. The two final phone captures differ from each other by 16.98%. Animation timing may contribute. Neither meets the pixel limit.
Desktop ms • day4 / forest / night4 / rift1 / boss2. Original 14.6 / 15.1 / 15.2 / 19.3 / 19.2 → 10.8 / 10.3 / 11.8 / 15.8 / 15.1. Last three over 11 ms. No matched desktop round 7 timing.
Phone simulation ms • finest / fine / simple, original → final. Portal full 7/6.5/7 → 6.5/6.5/6.5, city full 5.5/5/6 → 5/5/5. Round 7 recorded 7.5/7/6.5 and 5.5/6/5.5.
Slowed portal 19.5/21/20.5 → 19.5/20/20.5, city 23/22.5/22 → 21.5/22/20. Higher than round 7 (14/15/15.5 and 14/14.5/16.5), whose original ran in 14.5–17.5. City finest slowed drew 215 orders vs 210 original. Other 11 cases drew fewer.
All nine shots on each renderer and film all reported no errors. Node syntax passed. Rules matched in 384 comparisons and four full games. The helper skipped the name check because ESLint was unavailable.
Limits • The phone is simulated. Reflections can step between updates. The second probe costs extra texture samples during a transition. The phone refreshes distant scenery more often while its light changes.
