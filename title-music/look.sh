#!/bin/sh
# sh look.sh film FROM TO STEP NAME [SIZE] [x,y,w,h] [joined=1,2,3] [phone]      a helper outside the sandbox builds level 1, films the title screen and writes out/NAME.jpg
# sh look.sh check      runs tests/title-check.js
cd "$(dirname "$0")"; o=orders/$$-$(date +%s); printf '%s\n' "$@" > $o.tmp; mv $o.tmp $o.order; i=0
while [ ! -f $o.done ]; do sleep .5; i=$((i+1)); [ $i -gt 2000 ] && echo "no answer after 16 minutes" && exit 1; done; cat $o.done; rm -f $o.done
