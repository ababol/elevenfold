# How the high grass of level 1 was made, to do the same for another floor

GPT 6.3 Astra makes the plants, the look and the motion. A Claude session prepares, orders, checks, joins and films.

## Folders
These scripts expect to lie one folder above the clone, not here. For a new floor, with FLOOR as its name:

    elevenfold/FLOOR-field/            a folder of your own beside the others; copy all files of this folder into it
      repo/                            your clone, on your branch
      before/NN/                       the level as it is today, built once:  cd repo && node tools/build.js NN --copy --out ../before
      ws/PART/                         one workshop per Astra run; the run may write only here
        repo/                          a clone of its own (git clone -l ../../repo repo)
        TASK.md                        its brief; round2.md, round3.md for further rounds
        look.sh                        copy of ../../look.sh, how Astra orders pictures
        out/ orders/ runs/ see/        pictures, orders, logs, pictures you hand in

Change in the copies: the level number (`'01'` in helper.py and final.py, `levels/01` in join.py and sync.sh), `ME='meadow-field'` in helper.py and `h.ME` in final.py and pure.py (your own names), the branch in save.sh, `?meadow=` in meadow/tools/stage.js, and the scenes in meadow/tools/scenes.json (id = a jump of the developer menu, x = pixels, 20 to a metre). `ls ../title-screens/node_modules/playwright` must exist; it drives the installed Chrome.

## Astra
`run.py` starts exactly this, with ws/PART as its folder and only there allowed to write:

    codex exec -m gpt-6.3-astra -c model_reasoning_effort="high" -c service_tier="default" --skip-git-repo-check --json -s workspace-write

- First round: `./start.sh PART`. It waits until fewer than 8 Astra runs are active on the Mac and more than 4 GB are free, twice in a row.
- Next round, same conversation (`codex exec resume`): write ws/PART/round2.md, then `./start.sh PART round2`. A first line `pictures: see/x.jpg out/y.jpg` hands pictures in.
- The guard in run.py: does not start from 92 % of the weekly allowance, stops the run at 93 %, as soon as the paid credit balance changes, or after 3 hours. Leave it as it is.
- Logs: run-PART.log and ws/PART/runs/ (PART-last1.txt is the final answer). Don't commit them.
- Astra does not read notes laid down during a run. Corrections go into the next round.

## Pictures, films, timing
Start once, in the background, from the folder with the scripts: `python3 -u helper.py >> helper.log 2>&1`. It ends when a file `stop-helper` exists (delete that file before the next start). Astra's sandbox cannot open a browser, so look.sh lays an order into orders/ and the helper answers. The same orders work for you from a workshop of your own (ws/mine with repo linked to ../../repo).

    ./look.sh shots walk run        1280 wide, today above now
    ./look.sh big walk night        2880 wide, whole and in quarters: judge here before calling anything good
    ./look.sh shots phone walk      as an iPhone in its simplest quality
    ./look.sh film run              60 pictures a second, and 12 moments of it
    ./look.sh read | calm | time | rules | same | count

`meadow/tools/stage.js` is why today and new can be compared: both builds get the same clock, the same random numbers (seeded again at each step), the same keys and the same place, and every picture on the way is drawn at 30 or 60 a second, so the field's memory is the same too. shoot.js, film.js, read.js and time.js all use it. Always take all scenes of both builds in the same order, otherwise small differences come from the order alone; pure.py measures that.

Timing: `look.sh time` runs today, new, new, today (a warm Mac slows both), 2332x1458, medians of 60 pictures, gl.readPixels to wait for the graphics card, always alone on the card. Limit here: 1.5 ms over today.

Delivery into meadow/out-page/, with the Python that has Pillow and numpy:

    ~/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/bin/python3 -u final.py a,today both
    ... final.py a films run,night      only some

Pictures 1920x884 JPEG 86; films 1600x736, 60 a second, H.264 yuv420p, tv range, bt709, faststart, no sound, two passes to 6.5 MB.

## The graphics card: elevenfold/MEASURING
One file for all jobs on this Mac. Create it exclusively (open mode x), write your own name into it, hold it at most 4 minutes, then leave it free for at least 60 seconds. If it exists, wait. Remove it only if it holds your name. helper.py and final.py do this by themselves: HOLD, REST and take()/give(); at most two browsers at once, timing always alone.

## Order of steps that worked
1. Build before/, scenes, start the helper, pictures of today.
2. One run for the shared code, with a plain stand-in plant picture. It fixes the picture layout in its first minutes (meadow/LAYOUT.md). At the same time the plant painters, one per look, each with a script in meadow/make/ that draws its own picture.
3. As soon as the shared code runs: join.py brings code and plants together in repo/, sync.sh hands the joined state to all workshops, one run per look tunes only its own numbers and picture.
4. Look at walk, run, fight, night and the edges at 2880 wide, name the three weakest things, write round N, repeat. We needed three rounds.
5. rules (the game must play exactly the same), read (figures as clear as today), calm (no flicker), time, then final.py and save.sh.

What cost us time: a level that exports `first` takes over loading its monsters (load the plant picture in world.js instead); pale patches in front of figures from lightening too much; dark hollows at night; hard edges at camp and walls; a bare strip between field and river.
