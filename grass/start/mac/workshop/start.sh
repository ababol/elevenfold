#!/bin/bash
# start.sh PART [ROUND]: waits until fewer than 8 Astra runs are active on the Mac and 4 GB are free, starts the run, ends when it has ended
cd "$(dirname "$0")"; n=0
until [ $n -ge 2 ]; do if [ "$(pgrep -f '^codex exec' | wc -l)" -lt 8 ] && [ "$(df -k . | awk 'END{print $4}')" -gt 4200000 ]; then n=$((n+1)); else n=0; fi; sleep 3; done
caffeinate -i python3 -u run.py "$@" >> "run-$1.log" 2>&1; tail -3 "run-$1.log"
