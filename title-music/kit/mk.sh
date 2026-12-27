#!/bin/sh
# sh mk.sh NAME : runs NAME.py with Blender's Python (has numpy) -> out/NAME.glb, tells size and triangles
cd "$(dirname "$0")"; blender -b --python-exit-code 1 -P b.py -- "$1" 2>&1 | grep -v "^Blender \|quit\|^$" | tail -30
