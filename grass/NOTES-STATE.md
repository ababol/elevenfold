# High grass on seven floors: state on 28 December 2026, 19:55

**Picked by the owner on 28 December 2026:** sky a, 03 a, 05 b, 07 c, 08 a, 11 c, and floor 06 stays as it is. The last commit that holds all 23 looks, their leaves and the `?grass=a` to `e` switch is **cf886a6**. From here on only the picked look is in the code, on by default on computers, and `?grass=today` shows the floor without it. The leaves are `tex/grass.webp` (quality 88, from the png in cf886a6).


Look with `?grass=a`, `b`, `c` (floor 05 also `d`, `e`) on the page of a floor. Without it every floor looks and plays exactly as before (checked, see below).
Pictures and films: `grass/out-page/NN/LOOK-SCENE.jpg` and `LOOK-run.mp4`, `LOOK-fight.mp4`. `READY-NN.md`: Astra's own notes for each floor. Scripts that paint the leaves: `grass/make/`.

| Floor | a | b | c | d, e |
|---|---|---|---|---|
| 03 The Breathing Wood | Fern sea, PICKED as in commit 5585054 | bluebells | foxgloves | |
| 05 Pearl Lowlands | reeds | pearl grass | sea lavender | algae garden, coral garden |
| 06 Cormorant Night | silver pampas | iris water | autumn flowers (pink bush clover) | |
| 07 Canyon of Twins | dry golden grass | desert after rain | blue sage and yucca, wine red plumes | |
| 08 Bubble Trench | seagrass | golden kelp | feather garden (coral fans) | |
| 11 The Last Hunt | heather | bracken | cream umbels | |
| sky The Sleeping Hills | white star flowers | moon grass | pale meadow with pink bells | |

## Checked on the code joined with main 5e99c70
- Rules: all seven floors ALL THE SAME (`tests/same.js`).
- Without `?grass`: the pictures of all seven floors are today's. On 07, 08, 11 and sky today's own game has two chance states (rays and moving shadows), ours has the same two: compare several runs, never one against one.
- Films: every look has `run` and `fight`.
- Red moon (scene `red` of `grass/tools`, for floor 03 also `blood`): the plants follow the trees of their floor. The highest value of uBlood differs: 03 .74, 05 .58, 06 .74, 08 .62, sky .8, 07 .72, 11 .74.

## Open
- The owner picks one look for each floor. Fern sea is picked for 03. No more repaints before that.
- Speed of every look on the final code (limit 1.5 ms a picture more). Fern sea: +0.6 fight, +0.3 walk, +0.1 night, measured by its maker.
- 07 and 11 were finished before the red moon task: look at their red moon pictures first.
- After a pick: take the other looks, their leaves and the `?grass` switch out, make the phone version, join the newest main.
