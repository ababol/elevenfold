#!/bin/bash
# ./look.sh shots | motion | time | rules | read (people and monsters against what is behind them, today > now) | film forest (six seconds of play, sudden jumps of light) | film all (eight scenes in a row, as in the films) | blend (buildings and shadows against today, needs shots phone first) | tone (contrast and light on plants, needs shots phone first) | title (still exactly as in round 7?) ... [phone] : asks the helper outside the sandbox and waits for the answer
cd "$(dirname "$0")"; n="$$-$RANDOM"; printf '%s\n' "$@" > "orders/$n.tmp"; mv "orders/$n.tmp" "orders/$n.order"
for i in $(seq 6000); do [ -f "orders/$n.done" ] && { cat "orders/$n.done"; rm "orders/$n.done"; exit; }; sleep .3; done; echo "no answer: is helper.py running?"
