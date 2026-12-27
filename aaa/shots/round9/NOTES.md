# Elevenfold 01 • ninth rendering review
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
## Round 9 • four picture rounds on the Mac
Both renderers reuse the direct diffuse light, leaf normals and shadow visibility in mat.js and levels/01/view/world.js. view.js and sky.js carry the clearing light through the last pergola and ease the pond transitions. screen.js reduces near haze. No new files, passes or lamps. Cost is included in the frame times below.
| Scene | Changes and checks | Phone light/RGB | Computer light/RGB |
|---|---|---|---|
| rift1 | Warmer crown tips over cool hollows, marble bounce on vines, brighter violet centre and spill. Leaf step 75 → 109, original 97. | 58.3/63.3 → 61.9/66.0 | 64.5/68.8 → 69.4/72.6 |
| flood | Same sun direction across the pond and pergolas. Leaf step 95 → 105, original 106. Middle 75th/90th rose from 128/159 to 147/181 against 144/178. | 49.6/49.4 → 53.6/52.4 | 53.7/52.6 → 58.3/55.7 |
| day4 | A smaller lift on the sunlit stone and path. Middle 75th/90th rose from 140/176 to 147/181 against 148/182. | 61.9/66.0 → 62.1/66.2 | 66.3/70.0 → 66.5/70.2 |
| night4 | Warm edges fade with sunset. Cool sky fill picks out the dark leaves, oranges, palm and knights’ paving. Leaf sun/shade 84/46 → 107/57. Shade is two above target. Kept window and lamp intensities. | 61.6/64.8 → 60.3/63.5 | 64.3/67.6 → 63.2/66.4 |
Read compares round 8 → round 9 actor separation at changed pixels. All nine scenes stay within the 3% limit on both renderers. The other five match round 8 to one decimal.
Contrast at 1311×603 • rift1 2nd/10th and 75th/90th percentiles. Low reference is round 8, high reference is the original, with up to 8 above allowed.
| Region | Low reference → now | High reference → now |
|---|---|---|
| Whole | 41/65 → 40/66 | 163/189 → 166/196 |
| Trees | 71/92 → 60/92 | 182/197 → 190/201 |
| Buildings | 29/66 → 29/67 | 169/205 → 182/202 |
| Arches | 42/65 → 45/63 | 132/173 → 131/173 |
| Portal | 27/74 → 28/70 | 157/177 → 157/177 |
| Road | 19/44 → 20/43 | 137/175 → 131/181 |
Blend still flags rift1 towers 23.6 → 24.4 and low arch 16.8 → 17.7 for sharp detail. Boxes include actors. Town wall and flood pillar are 0.2 and 0.3 above original. Existing boss tower shade and winter glasshouse detail flags remain.
Films • peak absolute steps day4 2.2, night4 3.0, boss2 2.1, winter 1.8, rift1 4.2, forest 4.9, flood 3.9, garden 4.1. No shader or page errors in films or shots. Rules matched in 384 comparisons and four games. The helper skipped the name check because ESLint was unavailable.
Title, water and actor code stayed untouched. Reflected scenery follows the lighting. Desktop title, forest and garden match round 8 exactly. Winter and boss differ on 0.13% and 0.28% of pixels. Phone forest, garden, winter and boss differ by 0.021, 0.002, 0.051 and 0.054 mean absolute RGB units out of 255.
Title • desktop identical to rounds 7 and 8. Phone misses exactness. Dedicated capture differs on 0.60% from round 7 and 6.40% from round 8. Full shots phone differs on 16.98% from round 8. The two current captures differ on 15.46%, mean maximum channel difference 0.416/255.
Desktop ms • day4 / forest / night4 / rift1 / boss2. Same run original 17.1 / 18.4 / 18.1 / 22.9 / 23.5 → 13.6 / 12.8 / 14.6 / 18.5 / 18.0. All above 11 ms and round 8’s 10.8 / 10.3 / 11.8 / 15.8 / 15.1. The original also ran slower this time.
Phone simulation ms • finest / fine / simple, original → final. Full portal 9/8/7 → 8.5/8.5/7, city 7/6.5/7 → 7/6/6. Round 8 full portal was 6.5/6.5/6.5, city 5/5/5 under different load.
Slowed portal 15/17.5/15.5 → 14.5/13.5/17, city 28/28/23.5 → 20/17/18.5. All within 15% this run. Full portal fine drew 197 vs 190 orders and slowed city finest 210 vs 209. Other ten drew fewer.
