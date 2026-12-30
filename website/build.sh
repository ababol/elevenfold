#!/bin/bash
# build.sh : the public page from page/ into build/site (ignored by git). Needs Node, Python 3 and npx (esbuild 0.28.2).
set -e; cd "$(dirname "$0")"; B=$PWD/build; T=$PWD/tools; rm -rf $B; mkdir -p $B
python3 -I $T/copy.py page $B/copy
python3 -I $T/pack.py $B/copy $B/packed $T/order.json page/view/parts.js
bash $T/bundle.sh $B/packed page.js $B/site "rules/all-1.js coop/names.js coop/two.js coop/state.js tape/run.js"
python3 -I $T/hints.py $B/site
cp -r page/public/. $B/site/
if grep -rlE "\bNerys\b|\btwelve\b" $B/site --include=*.js --include=*.html; then echo "gives the story away"; exit 1; fi
echo "ready: $B/site, $(find $B/site -type f | wc -l) files"
