#!/bin/bash
# Orders pictures from the helper outside the sandbox and waits. NAMES are scenes of repo/cereal/tools/scenes.json: town tents wade trail yard herd mown grove portal dusk night red boss1 boss2 boss3 title
# ./look.sh shots [phone] NAMES   1280 wide (phone 844): out/computer/NAME.png, today above now: out/pairs-computer/NAME.jpg (phone: out/phone, out/pairs-phone). No names: all
# ./look.sh big NAMES             2880 wide, as Arnaud sees it: out/big/NAME-now.jpg, NAME-today.jpg, NAME-quarter1..4.jpg (top left, top right, bottom left, bottom right; today above now, no scaling)
# ./look.sh film [phone] NAME     6 seconds of play: 12 moments, today left, now right: out/film-NAME.jpg
# ./look.sh strip [phone] NAME [FROM] [SECONDS]   film at 60 a second, 1600 wide, and 3 seconds of it from second FROM (6 pictures a second) beside the video's own strips: out/strip/NAME-fromFROM-away.jpg and -side.jpg, ours left, and out/strip/NAME.mp4. Single pictures are taken out of that film: python3 repo/cereal/tools/frames.py NAME [phone] FIRST STEP COUNT -> out/strip/NAME/0095.jpg SECONDS: 12, at most 20
# ./look.sh calm [phone]          nobody moves, 1.5 s at 60 a second: does the field flicker? numbers against today
# ./look.sh switch                ?field=today in the new build against today's build, point by point
# ./look.sh read [phone] NAMES    how clearly figures stand out, today > now
# ./look.sh time NAMES            ms a picture on the computer, today > now.   ./look.sh time phone: tests/cost.js as an iPhone, also slowed down (5 minutes)
# ./look.sh rules                 do both builds play exactly the same?   ./look.sh count: files in the built level
cd "$(dirname "$0")"; n="$$-$RANDOM"; printf '%s\n' "$@" > "orders/$n.tmp"; mv "orders/$n.tmp" "orders/$n.order"
for i in $(seq 9000); do [ -f "orders/$n.done" ] && { cat "orders/$n.done"; rm "orders/$n.done"; exit; }; sleep .3; done; echo "no answer: is helper.py running?"
