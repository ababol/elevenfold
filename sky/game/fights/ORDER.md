# Three new fights against Zeus, one of which Arnaud picks

You are GPT 6.3 Astra (high), game designer, animator and programmer of ElevenFold. Arnaud has played the fight and writes, 28 Dec 2026, 01:50 UTC: **"zeus i cannot access his right, block by invisbel wall, also I am not veryu please by his mefchnics, could you improve it a lot, play with thunder, his bear, suggest me a couple of variants with screen recording to choose from with astera 6.3 high"** ("his bear" = his beard).

This run makes ONE of the three, completely: rules, poses, effects, films. Its letter is in your start line. It must be playable from the waking to the open hand, not a mock-up.

Read first: sky/game/COMMON.md, sky/game/zeus.md, sky/game/ZEUS-NOTES.md; levels/sky/rules/zeus.js (the fight of today), swell.js (a jump raises a small cloud: the rule of this floor), core/rules/boss.js (what a boss must bring), core/rules/game.js where it asks for the boss, tests/boss.js, tests/bosses/sky.js, tests/casual.js. How other floors do a boss one can climb: levels/01/rules, levels/03/rules.

## What is wrong today
- An invisible wall 74 px before his middle (`overHer`, `ZEUS.stop`): the right half of his land can't be reached.
- One waits, answers one gesture with one jump, and may then shoot at a small sun for five seconds. The thunder is decoration, the beard does nothing at all, although all the hills of this land are his beard.

## What holds for all three
1. **Both sides are open.** She can walk behind him to the right as far as x = BOSS_HOME + 520, in front of him all the time, without a wall. Being on the right side must be worth something, and his attacks come to both sides. He turns head, eyes and shoulders to wherever she is.
2. **Thunder and beard carry the rules**, not only the picture.
3. **One look explains it.** Arnaud, on earlier bosses: a phase must be clear without a word; a red zone where an attack lands, no coloured hint where to shoot; not too many things at once; easier rather than harder in the last phase. Every blow is announced for at least 0.9 s by a movement of his whole body.
4. Three parts, each looks clearly different from far away and turns into the next one by a movement of his (no cut, no flash that hides it). Six hits in all as today, or six things to be broken: what he loses must be SEEN on him.
5. Something to shoot at nearly all the time. No waiting longer than 6 s for the next chance. A good player needs 60 to 90 s, a new one 3 minutes.
6. It works by jumping, dodging, shooting only, on a phone too: `aims`, `aim()`, `warns` and tests/casual.js, where she shoots by herself. Her cloud from a jump stays useful.
7. Two players (tests/coop.js: both worlds the same; nothing random outside the shared rules), army behind her, saving, developer menu parts 1 to 3.
8. Humour. A king from a fairy tale: vain, curious, offended. Nobody is hurt; no blood.
9. The end stays: he lies down and opens his hand, the way to the next floor. He also turns into the way on by a movement, not by a cut.
10. Frame time: not more than 1 ms above today's fight on the Mac, no new drawing program in the middle of play (tests/late.js), the number of lamps never changes.

## A. "The beard" (one shaves the king)
His beard is his strength and his pride. It hangs down to the road, thick as a forest, in six great locks, each held by a gold ring.
- **Part 1, it reaches for her.** Locks lift off the ground, swing (red zone) and slam down left or right of him, or sweep along the road just high enough to be jumped. A lock that has slammed lies there for 4 s, heavy, twitching with small sparks: its gold ring can be shot from both sides. The ring bursts, the lock turns into loose cloud and is gone from his chin for good.
- **Part 2, it is loaded with thunder.** He strokes the rest of it, it stands on end. Light runs from his chin down through a lock into the road (one sees it travel for a second), then the place where the tip touches is struck and lightning runs left and right. Her cloud keeps her above it. A lock that has just let its lightning out hangs limp: shoot the ring. Between two locks there is always a safe gap, sometimes on his other side.
- **Part 3, he is offended.** With the last two locks he covers his face, the torn-off cloud of the four others gathers above the road as his thundercloud, and it rains strands: thin columns of beard with a bolt inside, in a slow row with a gap that walks from one side to the other, passing him. When he peeps out between the locks to see whether she is still there, both rings are bare.
- **End:** clean-shaven. He feels his bare chin, looks into the water, is appalled, hides behind one hand, and with the other shows her the way: just go. A tiny first curl grows back on his chin with a "plop".

## B. "Steal his thunder"
He throws real thunderbolts, heavy as trees, and they stay stuck in the cloud: whoever dares uses them against him.
- **Part 1.** He takes a bolt out of his beard (that is where he keeps them, the beard crackles when he reaches in) and throws it: red zone, impact, it stands there humming, as high as three people. An arrow that flies THROUGH a standing bolt becomes a thunder arrow: bright, fast, cracks when it hits. Ordinary arrows bounce off his gold; thunder arrows break it: one shoulder plate on the left, one on the right, so she has to change sides. A bolt hums faster after 5 s and bursts after 7 s (ring on the road, jump or cloud).
- **Part 2.** Without gold he stands up and throws two at a time; an arc of lightning hangs between them, low (jump over) or high (stay down). An arrow through both is twice as strong. He takes a bolt back when he needs it: when he bends down for it, his face is close to the road.
- **Part 3.** He sweeps the sun aside, it grows dark; only the thunder lights the land. He holds one gigantic bolt above his head with both hands and charges it with everything that still stands in the road, one bolt after the other flies up to him. The last one is hers: an arrow through it into the giant bolt, and it goes off in his hands. Hair and beard stand out in all directions, soot on his nose, he blows a small smoke ring. Twice.
- For who shoots by herself on a phone: when she stands behind a bolt, `aim()` aims through it.

## C. "Climb the king"
He is a mountain, so one climbs him. (Arnaud on the first boss: climbing it is fun and stays.)
- **Part 1.** He strikes the road with his fist, left or right (red zone, the whole body winds up). The fist sinks into the cloud and is stuck for 5 s; he tugs. Her way up: forearm, elbow, shoulder. On each shoulder sits a gold clasp with a thunder stone. Shoot it, up there or with a good shot from the top of her cloud. When he gets free he shakes himself: she slides down softly on his cloak, no harm. The right clasp needs the right arm: both sides count.
- **Part 2.** The cloak falls. His beard is now the way: locks as ledges that he moves slowly, from belt to moustache. He gets ticklish; before he laughs he breathes in, then thunder runs down through the locks (one sees which) and he shakes; whoever sits still in the deep part of the beard is safe. At the top, at his moustache, hang two bells of thunder: shoot each.
- **Part 3.** She stands on his head between the leaves of gold. He can't see her, he feels around for her, and slaps: a shadow and a red zone on his own hair. She dodges, he hits himself. Stars, he sways, the whole land tips a little to the other side. Twice, the second time with both hands. From the road it goes as well: his hand strikes there, too, and he bangs his head when he looks for her under the cloud.
- Falling off never costs a heart. The army shoots at his hands and holds the flock off.

## Your copy and what you hand over
Work in your own copy of the branch; land, foam, elites and monsters are made by others at the same time, so don't touch those files. Your game files: levels/sky/rules/zeus.js, levels/sky/view/zeus*.js, danger.js, models of Zeus, boss-sounds.js (use the sounds there are; write down which new ones are needed), tests/bosses/sky.js. Everything else only if it can't be done otherwise, and then listed in the notes.
Hand over as a patch AND as whole files in `sky/game/fights/A` (B, C), with NOTES.md: how it plays in ten lines, all numbers, what the tests say, weak spots.
Tests that must pass: tests/boss.js (all three parts, normal and simple=1), tests/casual.js, tests/coop.js, tests/late.js.

**Films** from the real game, 1280 x 720, 60 pictures a second, h264, with no sound, no developer signs, she plays well but like a person:
- `part1.mp4`, `part2.mp4`, `part3.mp4`: 12 to 16 s each: his attack, her answer, one hit on him. In each film she is on both sides of him.
- `change12.mp4`, `change23.mp4`, `end.mp4`: the whole movement, 6 to 10 s each.
- `all.mp4`: the best 25 s of everything, in order. This is the one Arnaud looks at first.
Each under 8 MB. And a still of each part, 1600 x 900.
Look at every picture yourself. Ask before you stop: would somebody who sees only `all.mp4` be able to say in one sentence how one beats him, and would they want to try?
