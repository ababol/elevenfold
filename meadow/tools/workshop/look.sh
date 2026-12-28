#!/bin/bash
# Orders pictures from the helper outside the sandbox and waits (other jobs use the graphics card too: some minutes are normal). LOOK = a b c d (none: a). NAMES are scenes of repo/meadow/tools/scenes.json: run walk fight night forest town outside dusk nightmeadow camp portal red flood winter boss1 boss2 title
# ./look.sh shots LOOK.. NAMES   1280 wide, today above now: out/shots/LOOK/NAME.jpg. Several looks and names in one order save much waiting.  shots phone: as a phone, out/shots-phone
# ./look.sh big LOOK.. NAMES     2880 wide, as Arnaud sees it: out/big/LOOK/NAME-now.jpg, NAME-today.jpg, NAME-quarter1..4.jpg (top left, top right, bottom left, bottom right; today above now, no scaling)
# ./look.sh film LOOK NAME [FROM] [SECONDS]   film at 60 a second, 1600 wide: out/film/LOOK-NAME.mp4 and 12 moments of it in LOOK-NAME.jpg. Single pictures: ffmpeg -ss SECOND -i FILM -frames:v 1 x.jpg
# ./look.sh calm LOOK            nobody moves, 1.5 s at 60 a second: does the field flicker? numbers against today
# ./look.sh same [NAMES]         without ?meadow: is it exactly today's level?
# ./look.sh read LOOK [NAMES]    how clearly figures stand out, today > now
# ./look.sh time LOOK [NAMES]    ms a picture on the computer, today > now
# ./look.sh rules                do both builds play exactly the same?   ./look.sh count: files in the built level
cd "$(dirname "$0")"; mkdir -p orders; n="$$-$RANDOM"; printf '%s\n' "$@" > "orders/$n.tmp"; mv "orders/$n.tmp" "orders/$n.order"
for i in $(seq 9000); do [ -f "orders/$n.done" ] && { cat "orders/$n.done"; rm "orders/$n.done"; exit; }; sleep .3; done; echo "no answer: is helper.py running?"
