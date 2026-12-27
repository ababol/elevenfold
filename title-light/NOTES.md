# Title light

## Scope and handoff

Level 1 opens the shared garden title. Level 2 uses its own live scene behind the menu, and levels 3–12 supply their own title functions. Only the garden opener in `core/view/title.js` imports `levels/01/title/light.js`. It owns a local `uHouse` uniform, set to the door building's world X during the title and zeroed on exit. The materials that see it belong to the title. Gameplay compiles the original `core/view/mat.js` and uses the original `core/tex/detail.png`.

- `levels/01/title/light.js` gives the borrowed solid and leaf meshes temporary materials, with cool edges, shaded roots and warm light on the glasshouse side. It also supplies the musicians' and instruments' finish through an optional hook in `core/view/ink.js`. Faces skip the fibre samples. `core/title/props.js` adds the banjo skin and metal edge.
- The night photograph is the one RGBE exposure with nonzero weight at this hour in the trial. The title decodes it without colour conversion or premultiplication. `core/view/sky.js` accepts a material for the environment capture and puts the ordinary sky back immediately. The visible sky in `core/title/title.js` is procedural, including the star fields, clouds, violet band, mountains and treeline. The moon drives the halo and shadow bearing. The camera, moon and castle follow the original layout. `stars.js` keeps shooting stars away from the longer menu entry.
- `core/title/title.js` owns the glasshouse, local doorway glow, water, shore profile, grass and bank. The existing fire light follows the camp, including its reflection in the existing mirror. The only two edits to `alive.js` pass the finish to the instruments and lift the flame core. The twelve lamp states still follow the song.
- The title substitutes materials for bright extraction, contact shading and the final film curve. It uses the existing targets, blur draws and edge filter from `core/view/screen.js`. The doorway glow occupies a small quad until the camera approaches. There is no new full-size pass or temporal history.
- The normal white fade covers the changeover. On end, the original garden materials go back and removing the title group runs its cleanup. This restores the sky, post materials, ground, grass, water, mirror callback and size, lamps and transforms. The title disposes its own materials, geometry and photograph. The level's existing fresh lighting update replaces the environment, and the screen refreshes the mirror, bloom and shadows. Grass counts are restored even between title draws.

## Tradeoffs

The desktop title caps the mirror at 600 × 300, limits distant detail and draws at most 60% of the grass. The phone keeps main's mirror sizes, soft lighting and painted ground, uses a single reflection tap, and caps grass at 36%. Off-camera grass strips are skipped before Play. The original level quality settings stay in effect after the handoff.

Main's detail texture and antialiasing leave slightly different grain in the soil, hair and foliage from the joined build. The reflection is intentionally softer than the first port. Some material edits depend on shader strings in main, so recheck the garden and water if those shaders change.

## Measurements

- A local level 1 build contains 506 files against 504 in the baseline. The new files are `levels/01/title/light.js` (14,604 bytes) and `levels/01/tex/night.png` (343,705 bytes), 358,309 bytes together. No new dependencies.
- `sh look.sh speed` reported a desktop median of 7.9 → 8.6 ms (+9%) and 266 → 250 orders. The phone path on the Mac gave 5.3 → 4.8 ms (−9%) and 168 → 164 orders. This is close to the desktop limit, and timings vary. No physical phone was timed.
- `sh look.sh check` exited 0 at 1280 × 720, 390 × 844 and 890 × 780. All three pages had 108 strokes, 14 replies and zero reported errors.
- At 26 s in the 1920 × 1080 JPEG, 90th percentile luma on the window band (1360,570 to 1676,695) was 208 against the goal's 207. Under the house (1320,840 to 1660,1080) it was 168 against 163, and on the left water (10,840 to 1200,1080) it was 49 in both. The median behind the name was 33 in both. In portrait, median luma was 53 in both name areas and 46 in both lower menu areas. These are approximate 8-bit values using weights 54, 183 and 19 divided by 256.
- Films in `out/` include `wideFinal.jpg`, `portrait.jpg`, `pairFinal.jpg` (26 and 47 s), `pairC.jpg` (78 and 122 s), `tallFinal.jpg`, `phoneC.jpg`, `phoneFinal.jpg` and the 19 frames in `leaveC.jpg`. The flight passes through warm glass into white, then the ordinary garden. The film helper uses KEEP, so it skips the normal arrival fade.
- Final `sh look.sh same` on the unchanged build reported `NOTHING ELSE CHANGED`. Level 1 desktop and phone each had 59 same and 0 different. Level 2 desktop had 57 same and 0 different. The helper used its area comparison for moving details in level 2, with a largest whole-picture shift of 2.82 out of 255. This is the helper's tolerance test, not a byte-for-byte guarantee. Levels 3–12 were checked by code path only.
- Earlier runs were inconsistent. Two flagged different level 2 frames just beyond the area threshold. Others showed different positions or enemy counts, and one timed out starting three phone pages. A wide capture during overlapping tests was white. Repeating the same shot gave the normal title in `wideFinal.jpg`. The cause of the one white capture is unconfirmed. No test or tolerance was changed to obtain the passing run.

## Joined with the music notes, checked again (27 December)

- `sh look.sh check`: exit 0, 212 notes, 0 ms, none over a face, the menu or the moon. Level 1 has 507 files.
- `sh look.sh speed`: computer 7.9 to 8.3 ms (5 % more), 266 to 250 drawing orders; phone path on the Mac 5.8 to 5.1 ms (12 % less), 168 to 165 orders. No real phone was timed.
- Merged with the whole band at the fire and compared with the branch just before: level 1 is identical in 59 of 59 scenes on the computer; as a phone in 57 of 59, the other two (boss1-5, boss1-11) differ in at most 0.4 % of the points, sparks. Also the same right after a whole title evening (computer at low and best quality, phone at low).
- All twelve at the fire: `tests/title-band.js` finds all thirteen heads free, level 1 has 509 files (limit 510). The titles of levels 2 to 12 open as before.
- The comparison is only as steady as the level itself: levels 10 and 11 differ from themselves by more than from the new build, most of all when the Mac is busy. The lines changed in core/view (ink, screen, sky) do nothing unless the title asks for them.
- Twice the film of the title came out all white. Most likely cause: test pages saw the real controller of whoever played on this Mac, and its button starts Play; reproduced with a pretend controller (three presses, the same white). In the game the level follows the white; the film's hand-driven clock never lets it arrive. Tests no longer see a real controller (cb4c23d, 1dfb63d), and tests/title.js says so if a picture is white.
- Final state with the second round of notes (all twelve on their real strokes): title-check and title-band exit 0, 512 notes a round, 0 ms; computer 7.6 to 8.1 ms (266 to 250 drawing orders), phone path on the Mac 5.4 to 4.8 ms (168 to 163), measured with Linnea at the fire, not with all twelve. Pictures: title-music/shots-kept/light-*.jpg.
