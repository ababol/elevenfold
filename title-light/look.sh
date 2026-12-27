#!/bin/sh
# sh look.sh film FROM TO STEP NAME [SIZE] [x,y,w,h] [joined=1,2,3] [phone]      a helper outside the sandbox builds level 1, films the title screen and writes out/NAME.jpg
# sh look.sh check      runs tests/title-check.js
# sh look.sh same       every scene of level 1 (computer, phone) and of level 2 against the build before this work: must be the same (some minutes; pairs that differ: /tmp/same-pictures)
# sh look.sh speed      time and drawing orders of a title picture, before and now
# sh look.sh leave NAME [SIZE]      out/NAME.jpg: from Play through the door into the level
cd "$(dirname "$0")"; o=orders/$$-$(date +%s); printf '%s\n' "$@" > $o.tmp; mv $o.tmp $o.order; i=0
while [ ! -f $o.done ]; do sleep .5; i=$((i+1)); [ $i -gt 4000 ] && echo "no answer after 33 minutes" && exit 1; done; cat $o.done; rm -f $o.done
