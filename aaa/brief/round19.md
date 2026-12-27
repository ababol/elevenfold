pictures: out/spots19-day.jpg out/spots19-night.jpg
# Round 19: the red moon in the mix

Round 18 passed: all nine scenes are good at 2880 wide. **Leave them exactly as they are.** While you worked, main got something new, made by another Astra run and live: when the first portal falls, the sun sets within five seconds and a big red moon rises, whatever the hour, then a red night (`core/view/redmoon.js`: `redTurn`, `hour`, `reflect`; `clock.turn`, `clock.bloody`). `repo` is now joined with it (main d4145d5). I joined `sky.js` and `view.js` by hand (`warm`, `hourOf`, `red3.reflect`, `red3.water`, `backdrop.swift`): look whether that is right.

Pictures: left main, right the mix, the same seconds. It runs without errors, but your look covers the red night:
1. **The red is gone.** On main the whole land turns red: sky deep crimson around the moon, trees copper, water dark red. In the mix the trees stay blue-green, the canal grey, the sky beside the moon pale lilac and washed out. Under the red moon (`red`, 0 to 1) your night (moonlit green, blue sky glow around the moon, blue fill, blue water) must give way to a red night as strong as main's, with your quality: clear people, warm windows and lamps, no torn dark patches in the trees, no pale lilac. A dark, rich red, trees between copper and dark wine, not brown mud.
2. **The turn itself**: it must run as smoothly as main's, from day, dusk and night: gold, fire, a short violet blue hour, red. `uFine` rises with `clock.light`, the sky by `clock.turn`: no jump, no double sunset (your `uEmber` glow and main's `warm` together), no moment that is darker than main's darkest.
3. When the red night ends in the morning, it goes back to today's day softly.
4. The red moon is also on the way through the passages and in the night garden and the snow: look at both under the red moon (main beside it), nothing may turn pale or blue again.
5. People and monsters at least as clear as on main under the red moon.
Nothing else may change: with `red` 0 and `clock.turn` null every picture is the same as in round 18.

New order: `./look.sh turn [phone] [day|evening|night]`: ten moments of the turn, left main, right now, in `out/turn-HOUR.jpg` (with `phone`: `out/turn-HOUR-phone.jpg`), 760 wide each. `main/` is the new main d4145d5, its pictures come again by themselves; `out/big18` holds round 18's nine pictures at 2880 wide.

## Proof
`turn` for all three hours, one also `phone`; `big` (the nine against out/big18: the same), `day`, `evening`, `late`, `rules`, `others`, `cost`. No files in the top folder of repo. NOTES.md short.
**Answer point by point 1 to 5: done, or what is still to be seen.** At most 10 lines.
