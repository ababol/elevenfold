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

## Written notes
Only core/title/notes.js is new. night.js passes the strokes and answering windows, guests.js supplies posed musicians.
One canvas atlas and one instanced draw serve the band and the river mirror. No extra light or water effect.
The banjo sends up cream and gold notes for 3.58 s. Height follows pitch. The coral drum notes last 1.7 s.
The moon covers much of the spire on phones, so those fourteen blue replies leave lower windows for 1.38 s.
Linnea’s orange notes leave her picking thumb on beats 0 and 2, using the supplied four-bar heights.
Other levels have their own colours and a provisional note per bar. A mate can supply notes and a note joint.
The song clock controls motion. A paused beat holds the notes and reduced motion gets two stationary glyphs.
The ink clears faces and the moon, menu and screen edges. The older round sparks on the strings are gone.
Test pages use the real Linnea. They project the drawn instances at 60 Hz and check the sources and disposal.
Two consecutive checks passed at 1280×720, 390×844 and 890×780, including a silent second round.
Each round had 97 banjo notes, 5 drum accents, 14 answers and 96 guitar notes. Maximum onset error was 0 ms at 60 Hz.
The largest origin error was 0.031 mm or less. At most 6 lead and 3 guitar notes showed together.
No face, menu or moon overlaps. Pausing, reduced motion and resource disposal passed.
The last check took 22.4 s alone, 81.5 s alongside filming. Earlier runs caught an unexpected camera flight and blank frames.
Reviewed solo and duet at 24, 36, 47, 60, 78 and 100 s and followed one stroke at 0.05 s intervals.
The clef is delicate on the phone. Linnea’s outermost notes can fade early near the edge.
Only the current lighting and Linnea’s rig were available to film. The deeper blue lighting is a reference.
