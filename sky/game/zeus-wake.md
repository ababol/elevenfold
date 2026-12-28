# Zeus wakes: the beam of the Eye must clearly wake him

You are GPT 6.3 Astra (high). Arnaud, 28 Dec 2026, 01:16 UTC, on all bosses: **"i just notice that for each boss the eye animation to wake them up is kinda shitty (except maybe ground floor?) the beam should clearly wake them up, could you ask astra 6.3 high to work on that too"**.

Read first: sky/game/COMMON.md, sky/game/zeus.md, sky/game/ZEUS-NOTES.md. Then core/rules/orb.js and what the shared part of main says about the waking (beam on one point of the boss, four knocks, the last one wakes it; the camera stays with the boss while its first 'roar' runs) and README "How the Eye wakes a boss" and core/view/eye.js: wakeOf(boss) gives the knocks, the shock of the last one and the time since waking; levels 2 and 12 (view/waking.js) are the best examples of the finished ones, approved by Arnaud. Look at the waking of the ground floor's boss: that one Arnaud finds the best.

## What one must see, without a word of text
While he sleeps `boss.mode` is 'roam'. While the beam burns, `boss.lit` runs from 0 to 1 in 4.5 s; if it breaks off, it falls slowly back. The knocks fall at `EYE.knocks`: 0.24, 0.5, 0.76 and 1. At 1 he wakes: mode 'roar', today 2.4 s; it may last up to 3 s if his rising needs it. `boss.woke` counts the seconds since then.
1. **Asleep, plainly.** Chin in his hand, eyes shut, the whole land lifts and sinks with his breath, his beard drifts out as he snores. The sun behind his hand is dim.
2. **First knock** (lit 0.24): the light hits him between the brows. His beard scatters where it hits, he twitches, screws up his face, goes on snoring.
3. **Second knock** (0.5): he waves at it with one hand as if at a fly; the cloud around the spot glows from inside and sparks run through his hair.
4. **Third knock** (0.76): the snoring stops. Silence, everything stands still for a moment.
5. **Awake** (1, roar): one eye opens, lightning in it, looks straight along the beam to the Eye. The other eye. Then he rises, cloud pours off his shoulders like water, his light goes over the land and the sleeping hills around him jump. Thunder at his full height.
Between the knocks he moves on softly; each reaction starts within 0.1 s of its knock. If the beam breaks off he settles back, no jump.

## Bounds
- Files: levels/sky/view/zeus*.js. Two exceptions in levels/sky/rules/zeus.js: `LEVEL.wakeAt()`, which returns {x, y, z}, the point the beam holds on to, between his closed eyes (x and y in rules pixels on the road, z metres in front of it), and the length of that first roar. No other rule or number, nothing in core.
- Nothing of the fight changes. At the end of 'roar' he is in the pose from which the fight begins today.
- Works by day, at night and under the red moon, also on a phone in upright format: the face stays in the picture.
- No new drawing program in the middle of play (tests/late.js), no more than 0.3 ms more a picture.

## What you hand over
The files, sky/game/zeus-wake-NOTES.md (times of the five moments for the sounds: snore stops, eye, thunder), and a film from the real game: `sky/game/progress/zeus-wake.mp4`, 1280 x 720, 60 pictures a second, h264, from 3 s before the beam to the first attack, under 8 MB.
Look at every picture yourself. Ask before you stop: does somebody who has never played see that the beam wakes him, and are they a little afraid of what they have done?

## Added on 28 December, 10:30 UTC
- Arnaud approved the ten other wakings this morning, with two wishes that may fit Zeus: the beam may move to a second spot between knocks two and three, and what has several heads wakes one by one. For Zeus: knocks one and two hit his beard, then the beam climbs to the spot between his eyes for three and four. Use it if it looks better than one spot; `LEVEL.wakeAt()` is asked in every picture.
- Three fights wait for Arnaud's pick (sky/game/fights/A, B, C, each a fight.patch that fits this version). The waking must work in all of them. So put it into ONE new file, levels/sky/view/waking.js, as levels 2 and 12 have it, with one or two lines in zeus.js or zeus-pose.js that call it, and touch no line that a fight.patch touches if you can help it. Hand over wake.patch against the branch without any fight, and check it with each of the three patches on top: `node tests/wake.js build/sky OUT` and `node tests/boss.js build/sky`.
- Film it in fight C: `sky/game/progress/zeus-wake.mp4`.
