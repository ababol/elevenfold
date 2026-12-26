pictures: out/close-dusk.jpg out/close-portal.jpg out/close-town.jpg round7/phone/b_title.png
# Round 8: start here

Arnaud now prefers your version in all seven places they judged. Two were left open, dusk and portal, because of the shadows and the light from the buildings. Read both briefs, they belong together: `repo/aaa/brief/round8.md` (buildings step back, shadows, the jump of light) and `repo/aaa/brief/round8-light.md` (the title's light as the example, light from the buildings; its last part is the newest wish).

Attached, today above and round 7 below: dusk, portal, town at full size, then the title that is "perfect".

What I saw and measured on the Mac, in addition:
- **Town:** in today's picture soft shadows of trees fall across the chapel's front, the tower and the garden wall, and Sella throws a long soft shadow on the road. They tie houses, trees and ground together. In round 7 they are gone, and the stone shows stains and dark joints instead. Bring those cast shadows back; they are half of "blend in".
- **Portal:** the same on both pillars, under the beams, on the leaves (sunny and shaded sides) and under the knights' feet.
- **Dusk:** the tree crowns behind the wall are bright green and yellow, brighter than the houses and the people; roofs turned strong blue. Today the crowns are a dull grey green. Crowns darker and calmer, roofs closer to today's teal, burning sky stays.
- The forest's darkest tenth is now darker than today's (37 against 49), so there the shade needs lifting a little, not deepening.

New checks:
- `./look.sh blend` after `shots phone`: boxes on house fronts and road, joints (sharp fine detail), shade (soft light and dark patches), stand (difference from what surrounds it), today > now, with a word where it is off. Aim: no JOINTS TOO SHARP and no SHADOWS MISSING in day4, rift1, flood, night4. "STANDS OUT MORE" is allowed where a lit window or lamp causes it.
- `./look.sh film all`: the eight scenes in a row as Arnaud sees them (37 s), with the biggest jumps of light, today and now. The jumps to spread are night4 at pictures 162 to 169 (left -43) and garden at 164 (left +16). Aim: none above 5 there.
- `./look.sh title`: compares the title with round 7. Computer must say EXACTLY; on the phone 0.5 % of the points with a mean of 0.007 already differ from run to run, no more than that.
- The older ones: `read`, `read phone`, `shots`, `shots phone`, `time`, `time phone`, `rules`. Round 7's pictures are in round7/phone and round7/computer, its films' today in before-films.

Because of the light there may be five rounds of pictures. Order of importance: title untouched, figures readable, light from the buildings, shadows, blending, the rest. In NOTES.md one line per scene: what it took over from the title, what was left alone. Answer in at most 12 lines, with those lines in it.
