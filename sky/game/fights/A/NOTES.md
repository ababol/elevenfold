# A · The beard
Run through Zeus and shoot back at each gold ring after its lock attacks. Two cuts per part, six in all.
1. He lifts a lock for 2.45 s. Clear the red patch (44 px either side) or jump the 222 px sweep (0.88 s).
2. He combs the four locks upright. The spark travels for the last 1.10 s of 2.85 s. Jump before it lands.
The jump cloud stops both 23 px waves, which otherwise travel up to 360 px each at 250 px/s.
Spent rings hang for 4 s. A miss costs a 1.20 s return. He recoils for 2.55 s after the first cut.
3. He hides behind two curls. Follow the three-column gap across him in steps of 208 px, starting on your side.
Each of three rows warns for 1.29 s and falls for 0.34 s. Spacing is 104 px and strike radius is 27 px.
He peeks after 0.55 s. Shoot either ring in 5 s. He covers up for 0.53 s and tries again with the last curl.
He checks his reflection, hides his face and grows one curl. After 7.6 s walk onto the open palm and hold E.
Wake takes 2.4 s. Changes take 5 and 5.4 s. Including changes, some gaps between shots exceed 6 s.
Manual and assisted tests reached the last cut in 49.2 and 46.9 s with zero hearts lost, faster than the target.
Casual passed 12/12, losing 0, 0 and 2 hearts per part. Co-op matched. All 102 programs were ready before play.
Save and restore matched in all parts and the ending. Crossed +521 px in each part. Walked onto the palm and won.
The three existing king meshes have 26,730 / 11,134 / 3,593 triangles. Budget with effects is about 29.9k / 13k / 5k.
Eleven visual files including the unchanged GLBs total 1,611,134 bytes. Only zeus-locks.js is new at runtime.
Mac full frames before / during / after each change measured 7.2 / 7.6 / 7.0 ms and 7.8 / 7.0 / 6.3 ms. Worst was 12.1 ms.
Workshop “ours” timings were 2.2 / 2.5 / 2.5 ms and 2.8 / 2.9 / 2.7 ms. No matched baseline to verify the +1 ms limit.
No physical iPhone timing or novice playtest. The casual player takes two hits when it ignores the walking gap.
Existing sounds cover play. Bespoke gold snaps, a rising static comb and a tiny plop would help.
Files include sky rules/zeus.js, boss-sounds.js, view/zeus*.js, view/danger.js, tests/bosses/sky*.js and the sky line of tests/casual.js.
The only extra edit replaces obsolete hand, ball and sun references in the sky entry of core/elf/boss-hints.js.
fight.patch and the whole files are merged onto 19cb624 (new land, shader rule); all five tests passed again there. Seven code/film-*.js scripts drive the workshop recordings.
Use 1.52 s in part1, 10.05 s in part2 and 1.46 s in part3 for the 1600 × 900 stills. The all edit runs 25 s.
