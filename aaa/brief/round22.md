pictures: out/flags22.jpg
# Round 22: the folds of the flags move with the wind, very slightly

Arnaud asked: "Nice does Astra make them corrugated with the wind? The flags", and then: "Really slightly". Today only the lower edge of the cloth lifts slowly (`move()` in `core/view/recruit-banners.js`); your folds are fixed light on the cloth (`fold` has no time in it).
1. The folds move a very little and slowly: you notice it when you look at a flag, never while you play. No gusts, no flutter, no stripes running over the cloth, no crawling pattern. Rather too little than too much.
2. Shape and shade belong together: the same wave that moves the cloth makes light and dark of the folds. Still at the bar, where it hangs on its loops, a little more towards the free lower edge.
3. The game's own wind and time (`uWind`, `uTime`): it stands still when the game pauses and with "reduced motion" (`still`). Every flag has its own rhythm. No jump, also when a game starts again.
4. The emblem stays easy to read in every moment. By day and in the snow the mean light of the flags stays as in round 20 in every moment, within 3 %.
5. The cloth never cuts through the pole, the bar, the wall or the paid ribbons. Its shadow and its mirror image move along.
6. Phone: as cheap as now. The movement belongs in the shader, not in more work per picture in JavaScript; if the shader does it all, take the work out of `move()`.
7. First a correction of round 21. The new colours after dark are right: cloth in the light around it. But the mean light went too far down, darker than main's own flag (night 76 against main's 100, dusk 60 against 96, red moon 55 against 88), and Arnaud's words are "a bit darker like the today version". Bring it up, in the same colours, to about: dusk 85, night 90, red moon 75, night garden 80. The dark hours then stay in every moment within 3 % of that.
8. Beside a street lamp at night (picture, last row; main's in the row above) the cloth is salmon pink, like skin, and the folds are almost gone. There it must be warm linen: cream to honey in the lamp light, as light as main's or a little darker (main 137, yours 130), with folds as clear as by day.
Only the flags change.

New order: `./look.sh flags`: six seconds close to a flag by day and six at night, nobody moves, main and now: single pictures `out/flags-now/day/0000.jpg` ... `night/0179.jpg` (main: `out/flags-today/`), and `out/flags-moments.jpg` with six moments of the flag side by side (main above, now below; day, then night).

## Proof
`flags`, looked at picture by picture; `big day4@2 forest@1 winter@1`, the four dark places of round 21, `cost`, `others`, `late`, `rules`.
**Answer point by point 1 to 8: done, or what is still to be seen.** At most 8 lines.
