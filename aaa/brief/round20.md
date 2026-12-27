pictures: out/flags20.png out/flag-arnaud.png
# Round 20: the linen flags, darker, with your folds

Arnaud marked the mix "good" in nine of ten scenes. Only the flags (`core/view/recruit-banners.js`) change now. Their words, with the second picture (your flag in the forest by day): "the flag also could be a bit darker like the today version, but i like the fact it's slightly corrugated on the mix".

First picture, three pairs, main left and yours right: knight, healer (town by day), wall (snow). Mean light of the flag from 0 to 255, main > yours: knight 132 > 152, healer 135 > 157, snow 130 > 124. By day yours is pale yellow and glows from inside (`emissiveIntensity` .48 also by day, the factor 1.11), so the shadows that fall on main's flag nearly disappear.
1. By day the cloth is as dark and as calm in colour as main's (each flag within 4 of main's mean light, no more yellow than main's), and the soft shadows of trees and roofs lie on it again as on main.
2. Your folds stay, at least as easy to see as now at 2880 wide. By day they are weaker than in the snow: when the cloth gets darker they must not vanish. Soft rolls of cloth, not stripes; the emblem stays clear.
3. Dusk, night, night garden, snow, red night: the flag must stay easy to read and must not be brighter than now, nor glow like a lamp. Snow is good now: keep it. No jump of its light during the evening or in the passages.
4. Every flag: all jobs, the dyed ones, the small paid ribbons, and the phone. Levels 2 and 5 stay as on main.
5. Nothing else in any picture changes. No other file, unless a value must come from there.

Look at the flags close: `big day4@2 forest@1 forest@0 winter@1 garden@1 night4@3`, then crop out/big/SCENE-mix.jpg and SCENE-today.jpg yourself. `out/big18` holds round 18's pictures.

## Proof
`big`, `day`, `evening`, `turn night`, `others`, `rules`, one `day phone`. No files in the top folder of repo. NOTES.md: three lines at most.
**Answer point by point 1 to 5: done, or what is still to be seen, with the light of the flags main > now.** At most 10 lines.
