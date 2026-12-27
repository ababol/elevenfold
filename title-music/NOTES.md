# Sella’s evening · music in the air
The song and the silent clock both run for 128 s at 90 bpm. Times below are seconds after begin().
0–3.09 Walk to the fire. Kneel and kindle at 2.65.
3.09–4.59 Turn into the seat with one hand braced against the grass.
5.04–7.12 Close a hand around the neck, wait, then lift out of the fork.
7.12–17.98 Pluck, turn a peg below her chin with eyes closed, listen and nod. Repeat on another string.
18–21.33 Tap a boot and count in with four nods on beats 28–31.
21.33–40.79 Play and sing through the first verse.
40.79–42.51 Lay the banjo back against the fork, releasing the neck last.
42.45–51.54 Take the mallets, alternate eleven strokes from 43.33 to 50.67 and park both heads.
51.53–53.23 Recover the banjo. Both gloves are back before the next note and the word at 54.37.
53.33–72.88 Sing, lowering her eyelids and softening the strokes at 64.
72.88–83.85 Dampen the strings. Look up, breathe and sway. Smile after the third of fourteen answers.
84–116 Ease back into the melody on banjo, with the fullest strokes from 96.
116–128 Let the neck sink, look up once more, set it down over 121.2–123.25 and warm both hands.
Repeats start seated. Take the instrument at 5.25–7.33 and check just one string.
Rest on beats 62, 64, 77 and 78 for the exchanges. The recording is unchanged.

## Stage and files
Wide has fire left and neck right, tall the reverse. The drum stays beside the fire-side knee, with the mallets across its top.
The title’s private cloth copy also needed the bow removed. It was following the glove across her face.
Keep both scarf tails down the back. The two metal buttons turn in the banjo mesh.
The musicians sit in two rows wide, three tall. A mossy stump lifts a returning player in a raised row.
places.js stores level order and converts projected spacing to world metres. Lamps stay on the lawn in front of the nearest knees.
The unlit paper is dark blue grey. Lamp changes are polled every 0.75 s and take 1.52 s to fade in.
Added core/title/places.js, night.js, props/drum.glb, props/lamp.glb and tests/title-check.js in the original evening.
Edited alive.js, banjo.js, props.js and song.js. Kept fishing.js, title.js and level 12’s wildcard.
Deleted wood.js, river.js and the rod, float, stick, fish, fish-raw, fish-cooked, fish-bitten, fish-bones, axe, log-half and log GLBs.
Rebuild both with sh kit/mk.sh drum, then node kit/pack.mjs drum and node kit/pack.mjs lamp.
Drum 2,868 triangles and 106,196 bytes. Lamp 580 triangles and 24,568 bytes.

## Written notes with the full band
Only core/title/notes.js and tests/title-check.js changed in this pass.
Each part repeats every 16 beats. The table keeps selected attacks from the twelve play functions.
Heights use Linnea’s supplied pitches and the other players’ fingerings, valves, registers and stroke positions.
They are relative heights where the animation gives no exact pitch.
The sources are offsets measured on the bound GLBs, carried by each instrument’s moving joints.
Nerys launches from her lips. The visible flag starts beside her cheek so it clears her face.
A note picks a gap at the attack, rises small past the players, then opens and drifts above them.
The three players below the wide menu have less room to climb. They stay under its lower edge.
One canvas atlas and one instanced mesh serve the whole scene, including the river mirror.
Pausing holds the notes and reduced motion gets two stationary ones.
The check runs 1280×720, 390×844 and a silent second round at 890×780 with all twelve real rigs.
512 launches per round at 60 Hz. 396 guests, 97 banjo, 5 drum accents, 14 castle replies. Worst onset error 0 ms.
Maximum guest source error 1.80 cm against the rig landmarks. The edge of the phone moved the flute ink by up to 2.35 cm.
4–9 guest notes at once, at most 2 per guest and 6 for Sella. All thirteen faces, the menu and the moon clear.
The check passed in 9.0 s. The largest mean CPU time across the three pages was 0.0112 ms per frame for notes.
Reviewed full bars at 0.25 s steps, wide and tall, solo, with Linnea and with everyone under the new light.
Close views at 0.1 s show the trumpet, cello, voice and bass attacks. See out/band-{nw,nt,brass,voice,bass}.jpg.
