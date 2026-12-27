# Sella's small banjo

Arnaud: "she can also play music in rythm with the melody, like with a small guitar banjo, ask 6.3 astra to modelize it". On the title screen Sella sits by her campfire at the pond, at night, and plays in time with the menu's melody. Seen from 4 to 6 m, mostly from the front and from her side; it has to be recognised as a banjo in one second, and be pretty enough to look at for a minute.
Style, colours and the way of working: PROPS.md (the fishing rod and the soup pot are its sisters, look at props/rod.py). Thicker, simpler, rounder than a real one. Original design.

| file | size | origin | triangles |
|---|---|---|---|
| banjo.glb | 62 cm long in all: drum 26 cm across (r .13, so y -.13 to +.13), head's top at y .49; drum 6.5 cm deep | the middle of the drum's FACE (the skin is at z 0), neck along +Y, strings towards +Z, everything of the drum behind z 0 except bridge, strings, screws | < 3000 |

Joints, all children of base: `Prop(strum=('base',0,0,.02), fretB=('base',0,.19,0), fretA=('base',0,.35,0), string1=('base',-.0135,.17,.016), string2=('base',-.0045,.17,.016), string3=('base',.0045,.17,.016), string4=('base',.0135,.17,.016))`.
strum = where the right hand plays; fretA and fretB = the ends of the way of the left hand along the neck. string1 to string4: each string follows its joint with a weight that is 1 at y .17 and falls to 0 at the bridge and at the nut (the game shakes the joint a few millimetres sideways, so the string vibrates).
Hard limits for the hands: her fist is 8 cm wide. From y .15 to .39 the neck is a plain bar, 3.0 to 3.8 cm wide and 2.4 to 3 cm deep, nothing sticks out except flat frets. In front of the drum's face within 7 cm of (0, 0) nothing stands higher than 2 cm except the strings (max 2.2 cm).

The idea (yours to improve, not to replace by something generic):
- the drum: a hoop of steam bent pale wood with a brass tension ring and eight brass brackets evenly round it, a cream skin, slightly warmer and darker where the right hand plays. On the skin only one quiet painted mark: a thin ring or a simple wisteria spray low on one side in dusty plum, no letters, no symbols, no star;
- the back: closed by a shallow wooden bowl whose ribs meet in the middle like the glass dome of the garden's pavilion (brass centre);
- the neck: dark walnut, a paler flat fingerboard, five brass frets, two or three small round cream dots;
- the head: a clear silhouette of its own, a curled fern tip or a leaf that bends to one side, with four turned pegs, two on each side, thick enough to be seen (11 to 14 mm);
- strings: four, cream or pale brass, 2.5 to 3 mm wide so that they are visible from 5 m, material 'line' or 'metal', running from a small wooden bridge at y -.045 over the nut at y .405 into the head;
- one plum cord with a small tassel tied at the head, hanging about 8 cm: the only soft thing.
Not teal, not coral (Sella's clothes behind it are cream, navy and teal: the drum's skin has to stand out against her cream shirt, so its rim must be clearly darker than both).

Pictures: `node props/show.js music pictures/banjo-use.jpg props/out/banjo.glb` (in Sella's hands from four sides, alone from five sides, at the game's distance by day and night) and `node props/show.js drum pictures/banjo-large.jpg props/out/banjo.glb`.
