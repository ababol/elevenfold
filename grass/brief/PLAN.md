# Who does what (for the Claude session on the Mac)

**One Astra run for each floor, all floors side by side**, each in its own clone, model gpt-6.3-astra, high effort. A floor's run makes all three looks. Order if there are not enough places: 03, 06, 08 (Arnaud's list calls them the best fits), then sky, 05, 07, 11. As soon as a place comes free the next floor starts. At most eight Astra runs in all threads together (Wild meadow for level 1 needs one or two).

## Scenes, the same for each floor (adapt x and monsters in grass/tools/scenes-NN.json)
- `run`: day, through the first stretch: she walks, then runs, jumps and dodges. FILM 8 s.
- `fight`: day, this floor's own monsters come through the growth, at least three kinds, she shoots. FILM 8 s.
- `walk` (she stands in the deepest growth, the main picture), `night` (third stretch, by night), `dusk`, `town` (after the second wall: cut inside, high outside): pictures only.
Every scene also as `today`: same second, camera, start values, so that sun and people stand in the same place. Arnaud: "its hard to compare" otherwise. Today's come first of all, they show Astra the floor.

## What I need on this branch, in grass/out-page/NN/
- `LOOK-SCENE.jpg` (a, b, c, today; 1600 x 736, JPEG quality 82, at most 400 KB) for all six scenes. The pictures of `run` and `fight` are good moments of the films.
- `LOOK-run.mp4`, `LOOK-fight.mp4` (1280 x 588, 60 pictures a second, H.264 yuv420p, +faststart, no sound, at most 3.2 MB each: one page of 256 MB carries all seven floors).
Push a floor's look as soon as it is good, don't wait for the others. Only finished films go into git, each if possible once.

## Checks before a floor is called finished
Fight picture beside today (all monsters there, clear to see); `tests/same.sh` old against new for the rules; without `?grass` the level is today's; time against today; no errors.
