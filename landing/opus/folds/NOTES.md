**Idea.** One long strip of paper with exactly eleven folds. Closed, it is a small blue packet with the title on it; every scroll opens one fold and a floor of the castle pops up as cut paper (made from the game's own floor pictures).
**The end.** After Night Meridian the whole tower is seen once, then the same strip bends at its same eleven folds into the airship. The three download buttons hang from it as tags.
**How to play.** Scroll. On the ground floor and floors 1 to 10, click or tap the lock: Sella shoots, the arrow uses that floor's trick, and the freed musician rides in the airship at the end. Nothing has to be played to reach the buttons.
**Sound.** Off until the switch is clicked; then the menu song, and each freed musician adds their own part.
**Technics.** Native scroll only, one WebGL canvas (three.js), scene computed from the scroll position, calm version for reduced motion. `window.FOLDS` and `?s=512` (small shadows) are for tests.
**Weight.** About 2.5 MB in the first seconds, about 6 MB for the whole page without sound, about 5 MB more with all sound on.
**Weak: speed.** Never seen on a real graphics card or a real phone; 60 fps is not proven.
**Weak: ears.** Nobody has listened to it; the paper sounds are synthesised (tools/papersound.py), the rest is the kit's.
**Weak: pictures.** The layers are cut by depth maps, so some white edges run roughly around thin things; on wide screens the next cover is partly above the picture while a floor is open.
**Credits.** About 24 ElevenLabs credits for test sounds, none of them used. Run-time kit files: `kit-files.txt`; `tools/` is only for building.
