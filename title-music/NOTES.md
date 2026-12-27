# Sella’s evening
One turn takes 128 s, or 192 beats at 90 bpm. If the song is silent she keeps time herself.
0–4.30 Walk to the fire, kneel, kindle at 2.65 and settle on the bank.
4.30–5.68 Take the neck and lift the banjo over her knee.
5.68–16.30 Pluck at 6.70, listen, turn a peg and check at 9.74. Repeat five seconds later.
16.30–21.33 Tap a boot and nod on beats 28–31.
21.33–41.33 Pick the melody and sing. The last stroke is on beat 62.
41.38–42.66 Lay down the banjo and turn to the hollow log.
42.67–52 Alternate 14 strokes, lifting higher for the accents.
52–53.33 Settle the mallets on the drum and recover the neck.
53.33–72.88 Sing again. From 64 the strokes soften and her eyelids lower.
72.88–83.85 Still the strings, look up and smile. Fourteen windows answer.
84–96 Ease back in on banjo, leaving the drum as a single interlude.
96–116 Play the fullest verse. Let the last note ring.
116–128 Lower the neck, look up, park the banjo at 121.5–123.2 and warm both hands.
Later rounds start seated. Warm through 3, turn back, take the banjo at 5.25 and tune one string.

## Places and light
Wide has fire left and neck right. Tall reverses both. places.js is in level order.
Twelve dark lamps, one instanced flame batch and flat pools of light. Poll every .75 s and fade up over 1.52 s.
No extra point lights, water edits or changes to title.js. The optional hare stayed out.
The two rows were filmed with 1.6 m wide seated cones before scaling, at 1280×720, 1560×720 and 390×844, then the cones were removed.

## Files
Added core/title/places.js, night.js, props/drum.glb and props/lamp.glb, plus tests/title-check.js.
Build both with sh kit/mk.sh drum from kit/drum.py. Drum 2,784 triangles, 52.9 cm. Lamp 580 triangles, 21.3 cm.
Edited alive.js, banjo.js, props.js and song.js. Kept fishing.js for villagers and left level 12’s wildcard alone.
Deleted wood.js, river.js and the rod, float, stick, fish, fish-raw, fish-cooked, fish-bitten, fish-bones, axe, log-half and log GLBs.

## Review and measurements
1. The changeovers dropped notes. Retimed both grips, led with the eyes and solved the boots through the crouch.
2. The rear seats overlapped and the phone clipped the ends. Staggered the projected centres and checked the cones again.
3. The drum read end-on and the quiet verse looked frozen. Turned the shell, raised the mallets and eased the lids down.
Reviewed 0.05–0.10 s close-ups at 1280×720, 390×844 and 890×780, plus the loop, wide and tall sheets.
node --check passed. sh look.sh check passed in 7.1 s at 60 Hz with three pages including a silent second round.
Each round had 98 plucks, 14 drum hits and 14 replies. Peak timing error was 0 frames on this clock.
Maximum measured glove-to-grip gap below 0.001 cm. Unheld motion below 0.001 mm and 0.00001 rad.
Sole clearance 0.58–1.80 cm. At most seven sparks. No frame exits. Lamp 12 lit after a live join.
The camera reached the glasshouse from singing, the drum pickup and listening.

## Still weak
The phone needs small players (0.17–0.27 scale). Some low lamps blend into grass. Recheck silhouettes with real instruments.
The 52 s changeover is the quickest gesture. The helper’s phone flag forced landscape, so portrait checks used the actual 390×844 viewport without that flag.
