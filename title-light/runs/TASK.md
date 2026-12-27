pictures: refs/goal-wide.jpg refs/goal-tall.jpg refs/look-wide.jpg refs/now-wide.jpg refs/look-tall-round4.jpg refs/now-tall.jpg
# Your title light, in the game

You are gpt-6.3-astra and you made both of these. **The first two pictures are the goal**, wide and tall: your light in the new scene, from a test build of mine (see "A head start"). Third picture: the title screen of your level 1 graphics trial (branch `origin/claude/project-thread-ih4us7`, commit d904674; Arnaud: "The menu title is actually perfect", and after round 11 still your version). Fourth picture: the title screen of the game now, with the new scene about music, which Arnaud calls perfect too, and asks: "please just pick the graphism from" your trial. So bring that look to this scene.

`repo/` is a clone on the newest scene. Read `git show origin/claude/project-thread-ih4us7:aaa/brief/round11.md` (part 3) and `git diff 15fbb3a origin/claude/project-thread-ih4us7 -- core levels/01` for what you did. The branch started from an older main: a plain merge has conflicts in backdrop, mat, screen, sky, stickers, view and world, and main has become much lighter on phones since. Main's way wins there.

## A head start
The local branch `joined-look` (commit a692f7f) is a full join of your trial with this scene and with main's phone work (soft light sheets, painted ground, painted grass, plants in one picture only). It runs without errors, `sh look.sh check` passes on it, and the goal pictures were filmed from it with all the light (BEST=1). It breaks the hard rule below, because there the whole level changes too, so do not take it over as it is. Use it as the exact target and as the place to copy from: `git diff HEAD joined-look -- core levels/01` shows what each file needs on top of today's main, `git show joined-look:core/view/screen.js` and so on. Your work is to make these changes hold on the title alone.
Films here use the best quality, as a player with a good computer sees it.

## The one hard rule
**Only the title screen changes.** The level itself and levels 2 to 12 look exactly as they do now: Arnaud has not chosen the other scenes yet, you are still working on them on the other branch. So everything you bring over is either only loaded and used by the title (title.js, a material or a pass of its own), or sits behind the switch that you already have in the shaders (`uHouse > 0`, 0 everywhere else, put back at the end). The film curve, the haze, the glow, the sky with its photographs, the leaf shading, the ground, the detail picture `core/tex/detail.png` (keep main's; if the title needs yours, only the title may load it): all of it for the title alone. When Play is pressed the camera flies through the glasshouse door into the white and the level comes: at that moment everything is put back, no flash, no leftover.
Prove it: `sh look.sh same` compares this build with the one before your work in every scene of level 1 (computer and phone) and in level 2; no picture may differ except `title-0`, the title screen itself.

## What must be there
- Sky: the deep blue with real stars, the lit clouds round the moon, the violet band, the moon with its plains and its cool ring of light. Far ridges and the woods in the haze.
- Trees and bushes with their depth, moonlit edges and warm side to the house, flowers, reeds on the bank; the big trees at the left as in the third picture as far as main's garden has them.
- The glasshouse with its creamy golden heart, the golden pool on path and steps, the dark blue water with the golden shimmer below, calm elsewhere.
- Sella, Linnea and their things in the same light: cool edge from the moon, warm from fire and house, with your cloth, hair and banjo finish; the faces stay clean. The banjo part of your props.js is to be carried over, the logs are gone.
- **The fire is new here** and is the heart of the scene. In your picture it was not lit. It must light the grass, the drum, Sella and Linnea and the bank warmly, with its own reflection in the water, beside the light of the house, and stay the brightest warm spot at the left. The twelve small lamps: unlit ones are dark blue grey shapes one can just see, lit ones warm.
- They have to be easy to see: Sella's face, the banjo and the hands at least as clear against what is behind them as now. Arnaud, on graphics in general: "careful when too much light it become not readable", and on your water once "a bit too much light and reflection".
- Behind the name and menu it stays quiet and dark: wide from 5 to 40 % of the width and 8 to 45 % of the height; tall from 8 to 73 % of the width between 8 and 22 % of the height, then the left 43 % down to 35 %. The first menu entry can soon read "Continue, level 3, day 5". Moon and castle stay where they are now in both windows.

## Limits
- Level 1 may have 512 files, it has 504 now: at most 5 new ones, 1.2 MB together. No new library.
- Speed: on this Mac a title picture takes at most 10 % longer than now (`sh look.sh speed`), and on a phone (PHONE=1) no more drawing orders than now plus 5 %, no extra full-size pass. Phones may leave out what one does not see there.
- Do not touch core/title/night.js, notes.js, guests.js, alive.js, song.js and tests/title-check.js more than a line or two: you add music notes there at the same time in another run.
- `sh look.sh check` must pass, no error in the page.

## Looking
`sh look.sh film FROM TO STEP NAME [1280x720] [x,y,w,h] [joined=1] [phone]` writes out/NAME.jpg. With `phone` take a lying size such as 844x390 (a phone held upright gets the same picture turned by a quarter, so an upright size leaves the film mostly black); tall is 390x844 without `phone`. Compare with the goal pictures again and again, side by side, wide, tall and as a phone; also 26, 47, 78 and 122 s, with joined=1, close up on Sella and the fire, and the way through the door after Play (`sh look.sh leave NAME`). When you think you are done, ask: would Arnaud say that this is the perfect title light, with the fire in it? If not, go on.

Write NOTES.md here (what sits where, how it is switched off, measured numbers, weak spots) and answer in at most 15 lines. Do not commit; no installs, no network.
