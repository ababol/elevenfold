#!/bin/bash
# bash setup.sh, once, from the clone: elevenfold/paradise-portal/repo/portal-workshop/setup.sh. Astra works in elevenfold/paradise-portal itself.
set -e; W="$(cd "$(dirname "$0")/../.." && pwd)"; cd "$W"; rsync -a --exclude relay --exclude demo/portal.glb --exclude build --exclude pics repo/portal-workshop/ ./; (cd repo && node tools/build.js 12 --copy --out "$W/build" | tail -2)
[ -e node_modules ] || { for d in ../musicians-cage/node_modules ../music-hall/node_modules ../level-1-areas/node_modules; do [ -e "$d" ] && ln -s "$d" node_modules && break; done; }; ls
