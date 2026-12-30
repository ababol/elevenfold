#!/bin/bash
# listen.sh [URL] : after any change of a shader, a material or a model: plays the page as a computer and as a phone (about 6 minutes each with software graphics, one after the other)
# and writes programs.js (view/programs.js) and thin/ (view/thin.js) anew. What is missing in them still works, only slower: then the page builds it itself.
set -e; export NODE_PATH=$(npm root -g) MESHOPT=${MESHOPT:-/tmp/y1/npm/node_modules/meshoptimizer/index.js}; H=$(cd "$(dirname "$0")/.." && pwd); U=${1:-http://localhost:8500/pages/m1-road/}; T=$(mktemp -d)
node $H/tools/play.js $U $T/computer.json 640 400 .5 '{"town":10.8,"win":1}'
node $H/tools/play.js $U $T/phone.json 390 700 .5 '{"town":10.8,"win":1,"thin":1}'
node $H/tools/programs.mjs $H/programs.js $T/computer.json $T/phone.json; node $H/tools/thin.mjs $H/thin $T/phone.json.thin.json; rm -r $T
