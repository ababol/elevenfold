# The Sling Ring
Shoot through the green wheel and four coils light up behind your arrow as it races round the rim.
The ring turns, kicks back and flings it through the nearest enemy with a tail of northern light.

The foot stays planted. A lap takes 0.53 s and ends with a short spray of light along the shot.
Pairs circle half a turn apart, trios a third. They leave together in parallel and share one damage line.
Each arrow flies at twice its incoming speed, deals double damage through armour and pierces the line.
Without prey within 530 px it skips the lap and accelerates straight ahead. Sella’s arrows always come home.
Wall archers use the same ring. The first shot splits the Hand’s petals and knocks it back. The next hits the amber heart.

The models in repo/levels/09/aurora are sling.glb (3,896 triangles) and sling-foot.glb (96), built with python3 src/ring.py.
The ring uses 4,584 triangles including effects, plus 252 per pooled arrow tail. No new lights, shaders or textures.
Level files include rules/{level,magnets,hand,tide}.js, view/{art,magnets,level,world,hand}.js and own.js.
The six low gears now recede into the blue city behind the rings. The arena wheel sits farther right.
Run node src/play.cjs test for volley spacing, damage, returns and all three boss phases at 30, 60 and 120 Hz.
The films use show/scenes.js. The road’s three anvils start at four of five health so a pair can finish them.
Four or more simultaneous arrows have less space between shafts. Frame rate on phone hardware is untested.
