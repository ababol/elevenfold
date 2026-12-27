# The mix: today's daylight, Astra's evening, night and snow

Arnaud, 27 Dec, 02:54 UTC, on rounds 13/14: "wtf the graphic... i told you to get back to me once you are sure". Seen at the size they see it (about 1440 points wide, Retina), this is true:
- **Better than today**: title, dusk, snow, night garden (a little); the flags and their symbols.
- **Worse than today**: boss (loud red, dull pink-brown petals, beige sky, muddy brown shade in the pink trees, hard lime stripe of grass, no pink flowers), forest (dots all over the leaves, grey green, pale bluish trunks, stained tiles).
- **No gain**: portal, flooded garden, town by day.
So no more rounds for daylight. The mix is offered to Arnaud on a card and recommended; they have not answered yet. Work on it, keep it on the trial branch.

## One number decides: `uFine` (0 = today's graphics, 1 = Astra's look)
| where / when | uFine |
|---|---|
| day: town, forest, portal, flooded garden, boss's garden | **0** |
| dusk and night, all these places | rises with the hour, soft, from the first evening colour until the sun is at the horizon; back the same way in the morning |
| night garden, snow garden, at every hour | 1, soft change inside the passages (root cave, glass gallery), where light and season change anyway |
| boss's garden | 0 at day; in the evening as the rest, but look at it: the boss must not become loud. If in doubt 0 |
| title | its own scene, 1 |
| flags and symbols | Astra's always |

- **0 means today's picture, point for point** (at most 1 of 255 apart, without the flags). That is the test that matters most: for each daylight scene, computer and phone, `same.py` against today's build. So today's shader lines must all still be there, and ours stand behind the number; branch on the uniform, don't work out both for nothing. Occlusion, film curve, haze, glow, shadows, sun direction, mirror in the water, exposure, grass amount and heights, water, sizes of shadow map and mirror: all belong behind the number. What cannot change softly (grass places, shadow map size, number of lines) stays as today.
- **1 means round 14** for title, dusk, night garden, snow. Weak spot to repair: the open night after dusk (night4 film from second 3) is greyer and mistier than today's; less grey veil on hill and glasshouse, greens as deep as today, moonlight kept.
- **Between**: no jump. Film a whole evening standing in the town, and walks through both passages, day and night. Light steps under those of today's film.
- Temporal smoothing and motion blur on computers: only if they do not soften the daylight picture; else off at 0.

## Base
Build it straight on the current main (fit-main.md holds the 25 places): main's drawing is the base, ours is added behind the number. That is also easier than the full join: by day the phone path is main's own, with main's speed. Other levels: number 0 and no cost (`FINE` in levels/NN/view/areas.js switches the code in), pictures the same as main.

## Checks, at the size Arnaud sees
Pictures of the computer path at 2880 wide, nine scenes, today beside mix, JPG 90, in aaa/shots/mix/big, and films of all nine. Look at each at full size and in crops of a quarter: dots, stripes, stains, loud colours, veils. In every scene the mix must be today's or clearly better. Rules and phones as in fit-main.md.
Report what you would NOT stand behind, scene by scene. I look at all of them again before anything goes to Arnaud.
