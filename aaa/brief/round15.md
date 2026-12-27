# Round 15: your graphics onto the current level 1, as a test version

The look of round 14 is finished and frozen: this is **not** a design round. Meanwhile the game itself has moved on (musicians, a new title lettering, a drawing path for phones that is much quicker). Your graphics have to stand on that version, so that Arnaud can try them on their iPhone. It is a test; nothing is published.

**The merge is already begun in `repo/`** (I do git; you cannot and need not touch .git). 7 files hold conflict markers, 25 places: `core/view/backdrop.js mat.js screen.js sky.js stickers.js view.js` and `levels/01/view/world.js`. HEAD = yours (round 14), origin/main = the current game. Join them so that both sides live on. The rest joined by itself; read it too where main changed what your shaders are given (lean.js, groundsheet.js, blades.js, nearest.js, band.js, mate.js, warm.js, models.js, people.js, arrow.js, areas.js, level.js are new or changed). `git diff`, `git show origin/main:FILE`, `git show HEAD:FILE`, `git log -p 15fbb3a..origin/main -- FILE` help.

**Read `repo/aaa/brief/fit-main.md` first**: it explains each clash and what belongs where. It is part of this order. Two references:
- **look** = round 14 (`round14/phone computer page film`, also `./look.sh look [phone]`);
- **everything else** = main (`main/01`, `git show origin/main:…`): rules, musicians, controls, menus, title lettering, and the phone drawing path, which stays main's: your light goes into it, not beside it.

This round you may also change other files in `core/view/` and `levels/01/view/` where the join needs it, as few as possible. Not the rules (`core/rules`), menus, sounds, letterings, tests.

## New checks
`./look.sh look [phone] [spots]` beside round 14 · `cost [fights|boss]` phone times and orders, main > now (about 4 min) · `late` programs made during play, main > now · `safari` standstills, main > now · `rules` now against main · `others` levels 2 and 5 against main. The old words still compare with the level before all of this (15fbb3a): `read phone`, `film all`, `contrast`, `feel`, `fit`. People may stand elsewhere than in round 14: main changed some of the play.

## Order of work
1. All markers gone, level builds and starts without errors on both paths (`shots phone`, `shots`).
2. Look: phone and computer beside round 14, field by field.
3. Musicians and everything new on main in your light: day, dusk, night. Correct only what looks foreign.
4. Phone: `cost`. Aim at most 10 % more time and orders than main. If a part of yours costs more, make it cheaper or name it with its cost and what it gives. No new pass, no second shadow look-up.
5. The other levels: what of yours changes them goes behind one switch per level (`FINE` in `levels/NN/view/areas.js`, on only for level 1), if that costs little; `others` must then say THE SAME. If it is a lot of work, write down in NOTES.md what would be needed and leave it.
6. `look`, `look phone`, `read phone` (within 3 % of round 14), `film all`, `late`, `safari`, `rules`, `cost`, `cost boss`.

No limit on picture rounds, but do not polish beyond round 14. NOTES.md: what was joined how, what is weaker than round 14, costs beside main. Answer in at most 10 lines, with honest numbers.
