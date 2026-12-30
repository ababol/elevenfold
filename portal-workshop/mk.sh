#!/bin/sh
# sh mk.sh : builds build.py with Blender into portal.glb (demo: sh mk.sh demo/build.py)
cd "$(dirname "$0")"; F="${1:-build.py}"; rm -f portal.tmp; export PYTHONDONTWRITEBYTECODE=1
if [ -n "$BPY" ]; then "$BPY" "$F"; else "${BLENDER:-/opt/homebrew/bin/blender}" -b --factory-startup --python-exit-code 1 -P "$F"; fi 2>&1 | grep -v "^Blender \|^$\|Read prefs\|Color management\|^Fra:\|quit\|INFO" | tail -30
