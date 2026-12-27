# Round 16: the mix. By day exactly today's graphics, yours at the title, dusk, night, night garden and snow

The join of round 15 was stopped half way, not because of your work: Arnaud looked at rounds 13/14 at full size on their MacBook and decided (27 Dec, 02:57 UTC): "mix base on the choice of artifact and get back to me once you done". Their nine choices: **yours** = title, dusk, night garden, snow; **today's** = boss, forest, flooded garden, portal, town by day. And your flags with their signs everywhere.

**Read `repo/aaa/brief/mix.md` first; it is the main part of this order** (one number `uFine`, where it is 0 and where 1). `fit-main.md` tells what is new on main.

## Where things are now
- `repo/core`, `repo/levels/01` are now **main as it is** (29f6153, newest). By day nothing may change there, so this is the right base. Your own new files are already there but unused: `core/view/temporal.js`, `levels/01/tex/{park,sunset,night,sky}.png`.
- `round14/src/core`, `round14/src/levels`: your whole look, as delivered. Take from here.
- `joined/core`, `joined/levels`: your half finished join with main of round 15 (all 25 clashes solved, never tested). Useful for how your light goes into main's phone drawing.
- `git diff 15fbb3a..2951ca1 -- core levels/01` shows everything that was ever yours.

## How
Start from main's files and bring your look in **behind** the number; do not start from yours and try to rebuild main's. Main's shader lines all stay and are what runs at 0. Branch on the uniform, so that neither side is worked out for nothing. If blending two whole ways of drawing is simpler for some part (last pass, sky, water) than mixing numbers inside one, do that, as long as only the short change (dusk comes in about 4 seconds) costs both. Programs must not be made during play (`late`).
Put the present number on `V.debug.fine` (view.js), the checks read it.
`FINE` in `levels/01/view/areas.js` switches the code in; without it (all other levels) the drawing programs are main's, letter by letter.
You may change `core/view/`, `core/tex`, `levels/01/view`, `levels/01/tex`, `core/title/` (picture only, main's lettering stays), `aaa/`. Not rules, menus, sounds, tests.
The clock: `clock.light` 0 day, 1 dusk, 2 night. **The boss fight also stands at light 1**; it is one of today's scenes, so in the boss's garden the number stays 0 as long as the fight lasts (`boss2@2` must be main's picture).

## Order of work
1. **Structure and proof**: number, switch, all your parts wired in, number forced to 0 by day. `./look.sh day` and `day phone` must say THE SAME in all nine places (the flags may differ; `ways_1` and `day1_2` on the phone differ by up to 0.5 % even between two equal builds, because of a flying ball of light and a person). Only then go on.
2. **Look at 1**: `./look.sh look` and `look phone` with `title night4@3 garden@1 winter@1` beside round 14. Musicians and other new people in your light: look at them at dusk and night.
3. **The change**: `./look.sh evening` and `walk`, also `phone`: a whole evening, night and morning in the town, and walks through both passages by day and night, beside main. No jump bigger than main's own at the same place; the number itself moves softly.
4. **Weak spot of round 14**: the open night after dusk (night4 film from second 3) is greyer and mistier than today's. Less grey veil on hill and glasshouse, greens as deep as today's, moonlight kept.
5. **At the size Arnaud sees**: `./look.sh big` (2880 wide, with quarter crops in out/big, main above now). Look at every quarter of your four scenes as they would: dots on leaves, stripes, stains on tiles, loud colours, milky veils, hard edges. On rounds 13/14 they were angry about exactly such things. Repair what you see at 1; at 0 there is nothing of ours.
6. `read phone title night4@3 garden@1 winter@1`, `film all`, `late`, `safari`, `rules`, `others` (levels 2 and 5 THE SAME), `cost` and `cost boss`: by day as main within the noise, at night at most 10 % more time and orders than main; if more, say which part and what it gives.

No limit on picture rounds. NOTES.md: how the number works, what it costs, what is weaker. **Answer honestly, scene by scene: what would you not stand behind?** At most 14 lines.
