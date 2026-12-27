# Fishing set and campfire food

Arnaud: "if builder/lumberjack are doing nothing they can just fish in the base", "ask astra 6.3 to generate the fishing model", "on title screen she could make food, like marshmallow", "villagers when hiring them they could also make food".
So these things are seen (1) from 15 m in the level and (2) from 4 to 6 m on the title screen, in Sella's hands, by day and by night. Both must work: a clear shape and two or three clear colours from afar, a few well made details up close.

## The style (same hand as Sella, the chests, the animals)
Broad calm planes, soft bevels, crisp intended edges, matte painted colour, a thin line that the game adds. Slightly generous proportions (Sella's hands and head are large, so a real thin rod or spoon would vanish: thicker, simpler, rounder than real). Hand made by people who keep a glasshouse garden: turned wood, brass fittings, cord, cream paint. Few parts, each with a reason. No noise, no random bumps, no scattered specks, no realistic textures, no faces or smiles on food or fish, no symbols or letters.
Original designs: nothing copied from another game.
Colours: wood #80533d / #b98a5e / #5b3a2c, brass #c9a24a, cream #f4ead8, plum #5a3350, mustard #d3a13c, dusty rose #c9788a, leaf #6f8f4e, iron #46424e. Teal and coral belong to Sella: not as main colours. The garden's light makes colours stronger and more orange: keep browns and oranges a little greyer than wanted, and look at the picture, not at the hex value. The water is teal, the paving pale stone: things must stand out on both.

## The pieces (metres, y up; the limits are hard)
| file | size | origin | triangles | joints |
|---|---|---|---|---|
| rod.glb | 1.90 m from butt to tip | in the middle of the grip where the right hand holds it; tip along +Y (tip at y 1.70 to 1.76, butt at about y -0.16) | < 3000 | low (y .60), mid (1.05), top (1.45), end (exactly at the tip ring): `Prop(low=('base',0,.60,0), mid=('low',0,1.05,0), top=('mid',0,1.45,0), end=('top',x,y,z))`; every part above the grip goes through `q.bend(part, 'base','low','mid','top')` so it bends when a fish pulls; the end ring is on 'top' |
| float.glb | 8 cm high | on its waterline | < 1500 | end = its top ring |
| bucket.glb | 32 cm to the rim's top (handle and tail may stand higher), about 30 cm wide | on the ground, middle | < 1500 | none |
| fish.glb | 28 cm long | middle of the body; head along +X, back up +Y | < 1500 | tail: `Prop(tail=('base', -.05, 0, 0))`, soft weights so it can flap about Y |
| stick.glb | 90 cm | where the right hand holds it, tip along +Y (tip at y .78, end at y -.12) | < 900 | none |
| marshmallow.glb and marshmallow-toasted.glb | about 7 cm high, 6 cm wide | its middle; the stick runs through it along Y | < 700 | none. The SAME points in both files, only other colours |
| pot.glb | tripod 1.10 m high, feet inside a circle of 1.0 m across; pot about 38 cm wide, its bottom at y .42 to .46 | on the ground, middle | < 3000 | pot = ('base', 0, 1.0, 0): pot, chain and soup hang on it so it can swing a little |
| ladle.glb | 45 cm | where the hand holds it; bowl of the ladle along +Y, opening towards +Z | < 900 | none |
| bowl.glb | 14 cm wide, about 7 cm high | on the ground, middle | < 900 | none |
| skewer.glb | 42 cm | where the hand holds it, tip along +Y | < 1200 | none |

The hand is a closed fist about 8 cm wide: the grip of rod, stick, ladle and skewer is a round bar of 2.2 to 3.4 cm across from y -.05 to +.05, with nothing sticking out there.
The fishing line is drawn by the game from the rod's `end` to the float's `end`: do not model it (a short wound piece on the reel is fine).

## The idea of each piece (yours to improve, not to replace by something generic)
- **rod**: a tapering cane of pale wood in three lengths joined by brass sleeves, plum thread wound beside each sleeve and at the two or three line rings; a turned grip wrapped in cream cord; a small round brass reel under the grip that looks like a glasshouse rose window (rim, few spokes, one turned wooden knob), plum thread on it. The tip ring clear. Tip not thinner than 7 mm.
- **float**: a pear or acorn shape, cream above the water and dusty rose below, one plum band, short wooden stem with a brass ring on top. Seen from 15 m it is a bright dot on teal water.
- **fish**: a garden pond fish, deep bodied and friendly in shape but a real animal: cream belly, mustard flank, plum back in one clean sweep, large fan of a tail, a high back fin with 4 to 5 clear rays, gill plate as one crisp edge, a round dark eye with a small light. Lips closed. Scales only as three to five drawn arcs, if at all.
- **bucket**: eight or so bevelled staves, slightly wider at the top, two brass hoops, a cord handle fallen to one side, still water a little below the rim, and the same fish in it with the tail and a part of its back out of the water. Import the fish's shapes from fish.py (function `fish(scale, ...)` that returns the parts), simplified to fit the limit. The fish must read from the front and the side.
- **stick**: a real twig, peeled at the pointed end, bark on the lower two thirds, one small side stub and one leaf bud, very slightly bent. Tip pointed, about 9 mm thick below the point.
- **marshmallow**: a soft low cylinder with full rounded edges, slightly pressed where the stick goes in, warm white. Toasted: golden brown on the edges and one side, a few darker places, still cream in the middle, painted softly per point.
- **pot**: a round bellied iron pot with a thick rim, two small ears and a bow handle, hung by a short brass hook or three chain links from a tripod of three peeled poles tied with a cream cord; pumpkin soup inside (muted orange) with a few big pieces of vegetable and a leaf. It stands over a fire bowl that is 0.6 m wide and up to 0.35 m high, so nothing of it may be within the bowl's space, and the poles' feet stand outside of it.
- **ladle**: turned wood, one round bowl, a small hook or hole at the end, a plum cord loop.
- **bowl**: turned wooden bowl with a small foot, a cream painted rim, the same soup and pieces as the pot.
- **skewer**: a peeled stick with four big pieces from the garden's beds: a slice of pumpkin, a round onion, a red pepper or tomato, a mushroom, each lightly grilled (darker on the edges). Clear different shapes, clear gaps.

## How
`pk.py` has the kit: read its head and `example.py` (only a test of the kit, no design). One .py per piece in this folder, run with `python NAME.py`, writes out/NAME.glb and prints size and triangles.
Pictures: `node props/see.js look pictures/NAME.jpg props/out/NAME.glb` (one thing from all sides, then in the game by day and night) and `node props/see.js use pictures/use.jpg props/out/rod.glb props/out/float.glb ...` (in the hands of Sella, a builder and a villager).
Work in rounds: build, look at your own picture, write down what is weak, correct; at least two corrections. Ask of each picture: does it read in one second from 15 m? Is it thick enough beside Sella's hands? Is any part floating, cut, or inside another? Is there a detail nobody can see that costs triangles?
