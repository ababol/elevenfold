#!/bin/bash
# The picture comparison in two halves at the same time:  tests/same-pictures.sh OLD NEW [parts, e.g. "0 1 2 3 4 5"]   (6 parts in all; about a minute each)
cd "$(dirname "$0")"; bad=0; L=(${3:-0 1 2 3 4 5}); for ((i = 0; i < ${#L[@]}; i += 2)); do pids=(); for k in ${L[@]:i:2}; do START=100000 node same-pictures.js "$1" "$2" part=$k of=6 > /tmp/pictures-$k.txt 2>&1 & pids+=($!); done; for q in ${pids[@]}; do wait $q || bad=1; done; done
for k in ${L[@]}; do cat /tmp/pictures-$k.txt; done; [ $bad = 0 ] && echo "ALL PICTURES THE SAME" || echo "PICTURES NOT THE SAME"; exit $bad
