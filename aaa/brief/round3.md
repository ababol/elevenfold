pictures: out/pairs-computer/title.jpg out/pairs-phone/title.jpg out/pairs-computer/sheet.jpg
# Round 3: the title screen

Arnaud asked on top (19:09 UTC): "could you also apply the aaa graphic to title screen". It is the first thing one sees, so it has to be the best picture of the game. The attached pairs show today above and yours below. The scene, the place of everything and what Sella does stay as they are; the lettering and the menu are redesigned elsewhere: leave them alone, and keep the calm dark sky on the left where they stand. Work in `core/view/title.js`, `core/title/` (picture, not letters) and the passes you have.

1. **Moonlight** that models: a cool bright edge on Sella's hair, scarf and shoulder, on the crown of the big tree, on bushes, grass tips and the castle's towers, and soft long shadows on the grass. A sky with layered clouds lit from the moon, a fine halo, many small stars of different brightness, a trace of the Milky Way far from the letters.
2. **The glasshouse is a lantern**: panes with thickness, plants as shapes inside, warm light through the panes on path, steps, hydrangeas, trunk and grass, falling off naturally, a little light in the damp air round it, a warm edge on Sella's right side against the cool one on her left.
3. **The canal**: the clear mirror image of glasshouse, castle, moon, tree and Sella, long broken paths of light, fine ripples, a wet bank with reeds that catch light, thin mist over the water in the distance.
4. **Surfaces near the camera** (Sella's face, hair, cloth and boots, the logs, the banjo, the iron bowl, flowers): materials one can name at full size. Her face stays as it is and clearly lit.
5. **Depth**: three planes of hills and trees with air between them.
6. **Phone**: the same picture with cheap means, lying AND upright: `./look.sh shots phone title` shows it lying; the upright layout is in core/title/title.js (`wide()`).

Nothing may flicker or jump when "Play" is pressed (the history is thrown away at the change). Three strict rounds, then `shots` and `shots phone` once for all nine spots to prove that nothing else changed. Update NOTES.md, answer in at most 8 lines.
