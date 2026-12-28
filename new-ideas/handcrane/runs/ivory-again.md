The plan has changed while you worked. Keep what you have; from now on your job is smaller. If you already wrote movement for parts 2 or 3, move it into view/ivory-2.js and view/ivory-3.js and say so. Your repo/ now has the new shared view/ivory.js and the three files; put your own changes to it back in where they belong (your version from before is in before-split/).

# NEW, 11:45: more hands
Arnaud asks for the result earlier, so the hand is made by three of you at the same time, one for each part of the fight:
- job `ivory`: levels/09/view/ivory-1.js (part 1 FIST, and 'roam', 'roar', 'fallen'), and everything all three share: view/ivory.js, view/ivory-impact.js, aurora/ivory.glb and src/.
- job `darts`: levels/09/view/ivory-2.js (part 2 FLYING FINGERS, and 'drink').
- job `piano`: levels/09/view/ivory-3.js (part 3 PIANO, and 'rise').
- job `hoist` makes the cranes (view/magnets.js, aurora/crane.glb).
Each file has pose(f, b, now, dt), today a crude placeholder. view/ivory.js calls the one of the current part. Before the call every joint is back in its rest pose; your pose sets the joints from the rules' numbers alone, and f.P: silver, vein, open (petals), veil, recoil, ease (seconds in which the pose on screen flows into yours after a change of mode; 0 = at once, use it for blows) and free (a Set of joints that must stand exactly where you put them, such as a finger in the air). So a mode that is cut short never jumps, and the three files need not know each other. The way from one part to the next is made by the part that begins ('drink', 'rise'); it starts from any pose the part before ended in.
Only `darts` and `piano`: change nothing but your own file (and your src/ and show/). If you need something in the shared files or the model, such as a small gold ring round each finger's socket, write it in NOTES.md under "FOR THE SHARED FILES" with the exact lines, and try it in your copy.
Only `ivory`: the model needs small gold sockets that look finished when a finger is gone (part 2), and fingers whose tips can reach five keys 3.1 m apart at 1.7 times the size (part 3): put that in the model first, early, and keep the names and places of all joints, so that the other two can go on with it.
Your films: ivory `one` and `end`; darts `two`; piano `three`. out/best.jpg for each. The shape picture is taken when all is joined.
Four to eight honest rounds, then stop.
