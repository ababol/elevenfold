pictures: out/pairs-computer/day4_2.jpg out/pairs-computer/flood_1.jpg out/pairs-computer/rift1_1.jpg out/pairs-computer/title.jpg out/pairs-computer/night4_3.jpg out/pairs-computer/garden_1.jpg
# Round 5: easier to read

Arnaud compared today's game with your version, scene by scene, in films on a phone. What he wrote (21:56 UTC), word for word:

> Most of time today is more readable which is important, but some environment like night garden looks better on aaa Astra or the first sun shaft through cross, but careful when too much light it become not readable. Be really careful also about reflection in water it's great but sometimes too much réflexion cuz less readable env. Same for title screen a bit too much light and reflection on the water

His picks. Yours is better: forest, night garden, dusk, winter, boss, title. Today's is better: **the town by day (day4), the flooded garden (flood), the portal (rift1)**.

So keep the style and the technique, and make every scene at least as easy to read as today's. "Readable" means: on a phone, at a glance, one sees Sella, the people, the monsters, the arrows and the coins first; then the path and the buildings; the trees, the hills and the water stay behind.

What I measured on your last pictures with `aaa/tools/read.py` (today > now; run it with the Python with Pillow named in TASK.md, on out/computer or out/phone; "spread" = contrast, "busy" = fine detail):

| water | spread | busy |
|---|---|---|
| day4 | .09 > .17 | 4.3 > 6.7 |
| flood | .13 > .17 | 6.1 > 6.7 |
| night4 | .10 > .16 | 4.1 > 6.4 |
| garden | .09 > .16 | 2.9 > 5.7 |
| winter | .10 > .17 | 4.1 > 7.0 |
| title | .11 > .20 | light .14 > .21 |

And the band where people walk is busier than today in day4 (8.7 > 10.0), flood (6.6 > 7.9), forest (5.7 > 7.0) and the title (4.0 > 6.4).

1. **Water, everywhere**: keep the mirror, Arnaud loves it, but quiet: a soft, darker, slightly blurred image in the water's own colour, with less contrast than the land above it, fading towards the viewer. No white or bright yellow patches of mirrored sky. Reeds and lily pads darker and duller than the path's edge. Aim: spread at most 1.15 times today's, busy at most 1.1 times today's, and never lighter than today.
2. **Light, everywhere**: less of it. No area of trees, grass, stone or sky that glares; highlights only on small edges. Sun shafts stay (he likes the one in the forest) but thin, and they never lie over Sella, people, monsters or coins with more than a breath. Haze must not lift the black of figures. Coloured, never whitish.
3. **People first**: Sella, people, monsters, arrows and coins stand out from what is behind them at least as clearly as today, in light and in shade, by day and at night: calm down what is behind them (grass tips, stone joints, leaves, spots of light, hard shadow stripes on the path) before you touch the figures. A fine rim on figures is welcome, no glow. Check it by cutting out the band of the path from both pictures and looking at them at half phone size, and in grey.
4. **day4, flood, rift1** need the most work: he prefers today's. Look at what makes today's easier: even light on the path, calm grey-green trees behind, clear pale buildings in front of them, quiet water. Get that order of light and dark back and keep your materials, contact shadows and depth. The yellow-green crowns behind the wall draw the eye away from the town: calmer, further back.
5. **title**: less light round the moon and on Sella and the bushes, and the water much quieter: the moon and the glasshouse may shimmer in it, softly; the tree and the clouds almost not. Dark and calm.
6. forest, garden, night4, winter, boss2: he likes them, keep their mood and colours. Only points 1 to 3.

Speed must not get worse. Rules stay the same. Work in at most five rounds of pictures; after each one run read.py and compare at phone size. At the end `shots` and `shots phone` for all nine, `motion rift1@2`, `time`, `time phone`, `rules`. Update NOTES.md, answer in at most 8 lines, with the numbers of read.py for water and people before and after.
