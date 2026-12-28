# What we learned from the high grass on Glasshouse gardens (28 Dec 2026)

Files here: TASK.md (the brief Astra got), PLAN.md (who does what, scenes, sizes of films and pictures), code/meadow.js (all four looks in one table, LOOKS, commit 4926fe1), code/hooks.diff (the lines that load it), page/ (source of the pick page), take.sh (copies films and pictures into the page), phone-limits.md.
mac/: film.js (films a look, or today, at the same moment), closeup.py, the scripts that paint each picture (a.py to d.py) and Astra's own notes (LAYOUT.md, NOTES-*.md). How Astra is started, with the exact command and guard: mac/workshop/README.md.

## What went wrong, so put it in your brief from the start
1. Monsters were missing. The first loading code switched off the stock loader: a level that exports `first` takes over loading the monsters too. Load the plants at the top of world.js instead (see hooks.diff). Check the fight picture first, next to today.
2. Dark nights. Leaves went black green and the flowers brown grey. Ask for separate night colours (blue teal leaves, cool flowers, a gentle glow on the tips). Not solved yet in ours.
3. Hollow round Sella. Pressed and shaded plants turned maroon or black, like burnt ground. Ask for the look's own green, only slightly darker. A later repair made whitish patches in front of the knight and the purple archer: look at those too.
4. Hard edges. The field ended in a straight step where the road opens at the camp and at walls. Let it thin out over 2 to 3 m with lower plants.
5. Patchy bank. Small single tufts on bare earth look like dark blocks. Fewer of them, soft feet, or grass running under them.
6. Steep hills in the back: plants there turned into flat dark slabs at night.
7. Colours. The first round was too strong (salmon red feather grass, orange foxgloves, too many poppies). Ask for calm colours at once. Arnaud: not too saturated, not whitish, not grey.
8. Flat fields. Plants need three depths: bank in front, the field round the road, more behind the trees.

## What worked
- One switch in the address (?meadow=a to d), today without it. Same start values, second and camera for every film, today included: the page can then switch looks while a film plays.
- Films 1600x736, 60 fps, H.264, no sound, 8 to 10 s, at most 7 MB; pictures 1920x884. Scenes: walk, run, fight, night (films), plus forest, town, evening (pictures).
- One look at a time on the page as soon as it is good. The first look online after about 40 minutes.
- The river mirrors the plants on computers. That adds a lot to the picture.
- Rule check after every join: tests/same.sh OLD NEW. Plants must never touch the rules.
- One publish call takes 64 MB: two looks with films at most.
- A page holds 512 files, and each picked look adds one code file and one picture.

## Pick
Arnaud, 28 Dec, 16:51 UTC, on Glasshouse gardens: "i like Wild meadow" (long green grass with loose drifts of poppies, ox-eyes and cornflowers). The others were lavender and lupins, rose feather grass, the garden gone wild. That is a pick for this floor, not a rule for the other floors.

## On the Mac
- Ours: Code/video-game/elevenfold/meadow-field. Please don't touch it, and don't push to branch claude/project-thread-setca1.
- Rules shared by all threads: at most eight Astra runs in all, nothing new under 4 GB free disk, graphics card through elevenfold/MEASURING (create with mode x and your own name, at most 4 minutes, then 60 seconds free), no paid Codex credits.
