pictures: out/big/red-today.jpg out/big/red-now.jpg out/big/boss2-today.jpg out/big/boss2-now.jpg out/big/boss3-now.jpg out/big/night-now.jpg out/pairs-phone/red.jpg out/pairs-phone/boss2.jpg

Round 7: short, only the colour of the wheat in coloured light. Everything else is accepted: day scenes, shapes, ragged arena edge, wind, trails, figures, times. Touch nothing else. Do not repeat the timing series; one final run of rules, count, switch and calm is enough.

Arnaud said today about calmer pictures in another level: "I told you i want less saturation but i dont want to have grey color instead". Round 6 improved the small cut-outs, but in the whole picture the wheat is still pale and dusty beside the lit road and trees:
- Red night: salmon ash, worst in the verge and front row and on the phone. It must glow like embers: deep orange red tips, dark red brown roots. Today it does.
- Boss2 and title: the far field on the right is beige grey, the left and near part pale straw. It must be sunset gold through to the horizon, also at the back.
- Boss3: the far half is mauve grey. It must be dark burnt gold.
- Night: moonlit olive gold, not grey green; the front row at the water is the greyest part.
Cause is partly that the pale tips are too bright and too little coloured. Glow comes from coloured light on tips and dark warm roots, not from pale tips.

Measure with cereal/tools/wide.py (reads out/big; wide areas, not small crops). Now, and what is wanted:
area                     light now   sat now   wanted light   wanted sat   hue
red behind arch          84          60        66-74          68-72        10-16
red verge                77          67        72-78          76-84        15-19
night field              102         18        90-100         27-33        52-60
night verge              94          28        88-100         30-36        52-60
night front              79          14        55-70          24-30        55-75
boss2 right far          138         41        128-140        56-62        31-36
boss2 right near         128         66        112-124        72-78        34-37
title right far          147         44        135-147        55-60        32-37
title right near         136         69        120-132        72-77        36-39
boss3 right far          88          53        78-88          64-70        28-33
boss3 right near         125         71        112-122        74-80        34-37
No full or empty channel above 3 %. Ears keep their drawing. Values of wade, herd and dusk in the same table must not change by more than 2.
The figures must keep exactly today's light and colours (cereal/tools/figures.py says so now; do not touch their light).
The computer and the phone must both reach it, at all three phone qualities. Smooth from day to dusk to night to red, and as the storm of the boss fight grows.

Look at red, night, boss2, boss3 and title as whole pictures beside today's, on both, and ask: does the wheat look lit by the same light as the road beside it? Only then finish. Update cereal/NOTES.md.
