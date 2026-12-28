# The Eagle of Zeus
Two red crown feathers make a crescent above white cloud down. The gold-edged cloak opens into a 10.7 m span.
His beak flashes pink during the ordinary peck warning. The dive lights his pinions and sends a winged shadow after Sella.
The central strike throws up a cloud rim. Two lightning forks hit the outer marks. He bows, dazed.
Model source and GLBs here. Installed in levels/sky/models/elite.glb with levels/sky/view/elite-moves.js.
8,274 / 3,156 / 964 triangles, 22 joints, 325,432 bytes with meshopt. No textures or additional lights.
One dynamic effect mesh, 1,386 triangles at peak. Pose and effect averaged 0.04 ms in a local Node loop excluding rendering.
Red, day and phone previews checked. Physical iPhone frame rate unmeasured. Distant wings lose the fine gold shafts.
code/film-A.js directs 18 s. Two HP for this duel. Sella takes the peck and first dive, then jumps and shoots the stunned eagle.
The rule row had until 3.7 and time 4, so its place was lost at the end of the attack; corrected in 46dfe0c (until 4). Checked: 40 attacks, place known in all, dazed after each.
Workshop rules passed all boss parts and co-op agreement. The separate film simulation verified both hits, escape and loot at 30 and 60 fps.
After sh make/mk.sh copy make/sky-A/sky-A.glb over make/sky-A/elite.glb and repo/levels/sky/models/elite.glb.
That preserves the meshopt fallback buffer declaration dropped by pack.py. The installed files already include it.
In this folder: elite.glb, elite-moves.js (goes to levels/sky/view/), elite.patch (rule row, level.js, elite-moves.js, fits 2ac3534), build.py, film-A.js, A.mp4 (1280x720, 60 fps, 18 s), stills 1600x900.
