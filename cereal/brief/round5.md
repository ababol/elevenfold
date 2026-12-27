pictures: ref/r01-4s.jpg ref/motion-2s-6-pictures-a-second.jpg out/cut-compare-round4.jpg out/big/wade-now.jpg out/big/wade-today.jpg out/big/herd-now.jpg repo/cereal/shots/round3/herd.jpg out/strip-herd.jpg

Round 5. The ears of round 4 are right: single grain heads, one height, one field, ragged front row, clean feet. Keep all of that. Two things are left: light and colour. Work on tones only, not on shapes, except point 4.

1. DEPTH OF THE FIELD. Round 4 turned the field into one bright yellow sheet from the road to the horizon (herd-now, dusk). Round 3 (cereal/shots/round3/herd.jpg) had the depth: calm ochre far off, a warmer band near, soft darker patches. Take that depth back with round 4's ears: the far field a little darker and calmer than the near tips, soft broad cloud shade in warm brown ochre, brown between the clusters. The reference's near mean brightness is 155, herd is 168.
2. WIND BANDS are gone in strip-herd.jpg. Bring round 3's broad bands back (6 to 12 m wide, one every 3 to 5 s, bend plus lighter gold followed by deeper ochre), without the small trembling: calm numbers stay at or under today's.
3. COLOUR STRENGTH, see below.
4. TRAMPLED WHEAT next to the bulls is now rust red (herd x 1560-1750 y 800-900): use warm brown, less red. And the pressed area ends in straight vertical edges (wade x 1020 and x 1640 y 830-930): a ragged soft edge.

COLOUR STRENGTH. Arnaud on the new pictures: "since it's a bit too much saturated i feel we lose a bit of details, could you refine ... to be a bit less saturated". Measured with colour.py in this folder (run it with the Python that has Pillow; it reads out/big and ref):
- tent roof: saturation 38 today, 78 now; leaves 51 -> 86 and 41 -> 80, a third to two fifths of the leaf points have an EMPTY channel (today under 1 %); mill 19 -> 44; sky 58 -> 69.
- wheat near 66-70, reference 66; chroma 12.2-12.4, reference 11.2; but 5 % of the points near and 12-13 % far have a FULL channel (reference 1-2 %, today 0). There the ears lose their drawing. At dusk wheat far 18 -> 64.
Cause: the second pass took the daytime depth veil away for everything. Bring everything that is NOT the field (sky, tents, leaves, mills, castle, hills) back to today's saturation or slightly below, area by area, with today's tones; do that by giving the props today's depth and light back, not by a grey filter over the picture. No white haze over the field itself.
Wheat: the reference's calmer ochre gold, saturation at most 66, chroma at most 11.2, near and far, full channel under 2 %, empty under 3 %. Depth comes from light and warm brown shade, not from saturation. Ears must keep their drawing in sun and in shade.
Check with colour.py in day, dusk, night, red, boss2, boss3; put the table in NOTES.md.

Do not lose: readability passes on the computer, calm under today's, phone times within 10 %, 512 files, ?field=today the same as today's build, 400 rule comparisons.
Look at every scene yourself at full size before you finish, beside today's picture, also on the phone. Update cereal/NOTES.md.
