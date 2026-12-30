#!/bin/bash
# bundle.sh PACKED ENTRY OUT : scripts of the page into a few files, everything else as it is
set -e; P=$1; E=$2; O=$3; rm -rf $O; cp -r $P $O; cd $O
npx --yes esbuild@0.28.2 $E --bundle --splitting --format=esm --charset=utf8 --legal-comments=none --minify-whitespace --alias:three=$P/vendor/three.module.min.js --external:*.bin.js $X --outbase=. --outdir=/tmp/elevenfold-bout-$$ --chunk-names=view/[name]-[hash] --log-level=error
KEEP="$4"; mkdir -p /tmp/elevenfold-keep-$$; for f in $KEEP; do mkdir -p /tmp/elevenfold-keep-$$/$(dirname $f); cp $f /tmp/elevenfold-keep-$$/$f; done
rm -rf view water title elf air vendor js coop rules tape thin; rm -f *.js
cp -r /tmp/elevenfold-bout-$$/. .; cp -r /tmp/elevenfold-keep-$$/. .; sed -i '/<script type="importmap">/d' index.html
rm -rf /tmp/elevenfold-bout-$$ /tmp/elevenfold-keep-$$; find . -type f | wc -l
