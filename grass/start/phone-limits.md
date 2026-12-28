# Phone limits for the picked look (from "Keep graphics sharp on iPhone", 28 Dec 2026, 15:34 UTC)
PHONE only. Measured on the real iPhone 16 Pro: 50,000 triangles in the picture about 2 ms, 100 more drawing orders 1 ms or less, 16.7 ms a picture; level 1's last boss still 52 to 55 fps for stretches. The limits are that thread's judgement, not measured with grass.
- At most about 15,000 more triangles and 5 more orders in view, counted after today's grass there is taken out: plant instead of today's grass, not on top of it.
- One card with several stems, never single stalks. No blade thinner than one point of the picture: about 23 points a metre by day and in the first boss part, 12 to 13 in the last two. Far rows fewer and wider.
- bunch() and bladeSheet (core/view/blades.js) as in levels/02/view/field.js: one order for many cards, light once per card, rows sorted near to far.
- Texture first, then discard right after it, then the colour work. No see-through blending, no shadows cast by grass, not in the river's mirror.
- Nothing built during play, all behind the loading bar: PHONE=1 node tests/late.js build/01.
- Boss area stays as today.
Level 2's wheat has not been timed on the iPhone yet; its numbers may change these limits.
