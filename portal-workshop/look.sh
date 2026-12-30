#!/bin/sh
# sh look.sh KIND     (a helper outside the sandbox takes the pictures)
cd "$(dirname "$0")"; mkdir -p orders; o=orders/$$-$(date +%s); printf '%s %s\n' "$1" "$2" > $o.tmp; mv $o.tmp $o.order; i=0
while [ ! -f $o.done ]; do sleep .5; i=$((i+1)); [ $i -gt 2400 ] && echo "no answer after 20 minutes" && exit 1; done; cat $o.done; rm -f $o.done
