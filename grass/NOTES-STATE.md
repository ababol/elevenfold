# High grass on seven floors: state on 28 December 2026, 19:28

Look with `?grass=a`, `b`, `c` (floor 05 also `d`, `e`) on the page of a floor. Without it nothing should change: not yet proven for the final code, see below.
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

## Open
- Fern sea: a little more variation in height and tone, and cheaper: the fight cost up to 1.6 ms a picture more, the limit is 1.5. No redesign. The picked files are the ones of commit 5585054; levels/03 here must still look like them.
- 05 d: larger lettuce leaves, longer red ribbons, wet highlights. 05 e: larger corals in fewer groups, same colours and calm.
- 08 b: broader, softer leaves by day. sky b: taller. sky c: lighter leaves at night.
- Speed: measured only for look a of 03, 05 and 06, on earlier states. All other looks have to be measured (limit 1.5 ms).
- Rules: all seven floors played like today on earlier states; 07 and 11 each had one different result before that. Run it again on the final code.
- Without `?grass` each floor must give exactly today's pictures: not checked on the final code.
- The newest main has to be joined before the last push.
- Films made before the last repaint can be replaced: see the dates of the commits.
