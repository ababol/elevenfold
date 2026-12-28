#!/bin/bash
# ./look.sh KIND NN : asks the helper outside the sandbox for a picture or a check and waits for it
cd "$(dirname "$0")"; n="$$-$RANDOM"; printf '%s\n' "$@" > "orders/$n.tmp"; mv "orders/$n.tmp" "orders/$n.order"
for i in $(seq 1800); do [ -f "orders/$n.done" ] && { cat "orders/$n.done"; rm "orders/$n.done"; exit; }; sleep .3; done; echo "no answer: is helper.py running?"
