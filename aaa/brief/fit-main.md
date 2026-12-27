# Fit: Astra's graphics (68af553) on the current level 1

Goal: a TEST version of level 1 as it is on main now, with the graphics of round 14. Only for Arnaud's own private page, so that they can play it on the iPhone. **Nothing goes into main, level 1's page or Vercel.** The look is frozen: this is not a new round of design.

Two references:
- **look** = the round 14 pictures and films (aaa/shots/round13/page, 68af553). Both renderers must look like that.
- **everything else** = main (20febc6 or newer at the start): rules, mechanics, musicians, title lettering, controls, menus, phone drawing.

## How
Merge origin/main into the trial branch, no rebase. 7 files clash, 25 places; the rest joins by itself but must be read, too, because main changed what the shaders are given.

1. **core/view/mat.js** Keep main's `lean()`, the phone `tri` with `triLod` (one side of three most often), `WHOLE`, and `sunShade`. Bring ours into them: `finishMap` from the alpha of the same look-ups; `poolsGLSL`, `shared`, crown fill and `leafVisibility`: on phones take them from `sunShade`, no second shadow look-up. `blendSky` replaces `textureCubeUV( envMap,` by `gardenSky(`; on phones that function is now lean.js's flat sheet, so the successor `nextSky` needs its soft sheets as well (`softLight(renderer)(env)` after each new light, before it is bound).
2. **core/view/sky.js** `probes`, `softLight` and the 1.5 s blend together: call the soft sheets for `next` too, and after `refill`.
3. **core/view/screen.js** Main: `paintBlades(r, camera)` before the mirror, `back?.cut/uncut`, `joints.on`, the glow only in every second picture on phones, `edges` (smoothing in the last pass instead of 4x MSAA). Ours: temporal pass on computers, our occlusion, film curve, haze, canopy light, spring softness, two wide glow filters on phones. The `edges` smoothing replaces MSAA on phones as on main; check leaves and dome ribs with it.
4. **core/view/backdrop.js** Main keeps the distance in the picture's alpha (0 = sky) and follows in strips; there is no depth texture any more. Our `daylight` mix, `pool` and `mass` go into main's shader and use that `d`. `rest`, `spring` and `sceneZ` in screen.js: check that the far land is still told from the lawn.
5. **core/view/view.js** Main lights phones only in every third picture (`unlit`): our `advance(dt)`, `moodAt(x, dt)`, `footprints()` and the pools must get the whole time that passed. Keep main's stepped fog, `band3.lamp(mate)` (the musicians' light, in our warm tones), `backdrop.tiles` and `rear`, `coarse` 1/1/2/2. Our `LIGHT` was tuned for the old phone drawing: start with main's `sharp`, `cards`, `coarse`, `turns` and `backdrop.every`, ours for the look, and measure. Computers: our `turns` and 4x MSAA as in round 14.
6. **core/view/stickers.js** `reachOf` from main, our `LINE`. **View: arrows** `brightRim` as main has it (an arrow is one mesh now), and our `arrowMotion` must work with that one mesh.
7. **levels/01/view/world.js** The heaviest part. On phones the ground is painted once into a sheet (`HEAD`, `LOOK`, groundsheet.js) and each blade of grass is lit once (blades.js). What does not move (colours, stains, damp joints, wet bank, roughness) belongs into `LOOK`. What moves or follows the light (sun flecks, pools of warm light, violet light, crown fill, spring shade under the boss, daylight) belongs into the ground's own material after the look-up, as few lines as possible. Grass: our colours and shade into the blades' `body` and `glow`; the round 14 clumps and heights into `spots`. Computers keep our shader unchanged.
8. **Musicians, the page and other things new on main** have never been seen in our light: look at them by day, dusk and night, and only correct what looks foreign.
9. **Title**: take the lettering from main. Another thread is bringing this version's title to main (core/title/, core/view/title.js); if it has arrived when you start, take main's files, else ours for the scene.

The other levels use the same core. They are NOT part of the test. But write down in NOTES.md what of ours changes them, so that we can put it behind one switch per level (`FINE` in levels/NN/view/areas.js) if Arnaud says yes. If the switch costs little, do it now: `tests/same.sh` against main for two other levels, same pictures.

## Done when
- Pictures: nine scenes, phone and computer, beside round 14: no visible difference in light, colour, shade (contrast.py, `feel`, readability within 3 %). Small losses of fine drawing on phones are fine if that is how main draws it.
- Rules and saved games: same as main (`tests/same.sh`), controls and one full game with the boss on `simple`.
- Phones: `tests/cost.js` and drawing orders beside main at full speed and slowed. Aim: at most 10 % more time and orders than main. If a part of ours costs more, say which one and what it gives. `tests/late.js`: nothing new made during play. `tests/safari.js`: no new standstills.
- Films of forest, boss, portal and dusk in the new version, to compare with round 14.
- NOTES.md: what was joined how, what is weaker than round 14, costs beside main.
