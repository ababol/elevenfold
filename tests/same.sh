#!/bin/bash
# The whole comparison in four parts at the same time:  tests/same.sh OLD NEW [seeds=.. seconds=.. games=..]
cd "$(dirname "$0")"; bad=0; pids=(); for i in 0 1 2 3; do node same.js "$@" part=$i of=4 > /tmp/same-$i.txt 2>&1 & pids+=($!); done
for i in 0 1 2 3; do wait ${pids[$i]} || bad=1; grep -v '^heard' /tmp/same-$i.txt; done; [ $bad = 0 ] && echo "ALL THE SAME" || echo "NOT THE SAME"; exit $bad
