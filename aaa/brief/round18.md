pictures: out/spots18-dusk-whole.jpg out/spots18-dusk.jpg out/spots18-garden.jpg out/spots18-night.jpg out/big/title-today.jpg
# Round 18: the last flaws, on the newest game

Round 17 was a big step: smooth people, soft bank, clear canal, calm snow. Snow is done, leave it. Pictures: today above or left, the mix below or right; spots18-night is your night4 film from second 1.8, two pictures a second.

## 0. Joined with the newest main (dd5c3f0). First make it run
- `repo` is now main dd5c3f0 plus your work. **The title belongs to main**: `core/title/`, `core/view/title.js`, `levels/01/title/` are main's files (your title light lives there now as `levels/01/title/light.js`, with music and new things). **Do not change these.** What was yours for the title in the old files is gone on purpose.
- Joined by hand: `ink.js` (`finish` returns early, key 'moon'/'look') and `sky.js` (`mirror(..., probe)`). Look whether that is right.
- **Broken now**: on the title the drawing programs fail: `'uSunCol' : redefinition`, `'uHouse' : redefinition`. `light.js` and your code in `mat.js`/`ink.js` declare the same names. Repair on our side. On the title uFine is 0 and nothing of ours may be seen: `big title` must be main's picture point for point, without errors. Remove what only served the old title (uHouse and so on).
- `main/` now holds the newest main (old one: `main-29f6153/`), its pictures are made again by themselves.

## 1. Dusk and open night: the trees are noon green
In round 17 the front trees, the ivy, palm, orange tree and lily pads became bright spring green. By day that is right, against a burning sky and at night it looks lit by another lamp. **Dusk**: a deeper, warmer green (darker and less loud than now, between today's olive and yours), a warm orange rim only towards the sun, shade a little violet. Trees far away stay softer than near ones. **Open night**: moonlit green, deep blue-green, brightness clearly below now; lily pads blue-green, not lit from inside. The people and monsters must stay the brightest and clearest things, windows and lamps the warmest. Never back to grey-brown or torn patches.
The bank below the grass at dusk and night is nearly black: a little of the sky's colour in it, stones to be made out.

## 2. Night garden: the rock by the cave became plastic
The rounded rock and the wall behind the mushrooms lost their stone surface and are smooth blue balls with hard corners. Give them back a stone structure as fine as today's (today's picture above), without a pattern that repeats. The roots are good.

## 3. Weight
`levels/01/tex/finish.png` is 6.2 MB; people download that. Now that the fine structure is off people and quiet elsewhere: do without it (main's own textures) or bring it below 400 KB. All five new pictures together below 1.3 MB. Remove `core/view/temporal.js` and other files nobody uses.

## 4. Speed
Evening in the town, slowed phone: 22 against 20 ms in the middle of three runs. Bring it to at most 21.5, or say what each part costs so that I can decide. On the full speed no slower than main.

## 5. A small repair for the title's owner, not into our code
On main's title Sella still has your old finish: traces of the knitted pattern in hair and blouse, and hard grey-blue strips down trousers and boots (last picture). Write the change to `levels/01/title/light.js` that gives her the smooth look of round 17 as a patch into `aaa/title-people.diff` (tested, then taken out again), with a picture before/after at 2880 wide in `aaa/shots/mix/title-people.jpg`.

## Proof
Keep the present pictures as `out/big17`. At the end: `day`, `day phone` (THE SAME except flags, orb and persons as before), `big` for all nine, `evening`, `walk` (also `phone`), `read phone night4@3 garden@1 winter@1`, `film all`, `late`, `rules`, `others`, `cost` three times, `cost boss`. New pairs and films into `repo/aaa/shots/mix/`, no files in the top folder of repo.
**Answer point by point 0 to 5: done, or what is still to be seen.** At most 14 lines.
