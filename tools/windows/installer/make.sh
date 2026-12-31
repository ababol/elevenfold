#!/bin/bash
# bash make.sh PROGRAM_FOLDER_OR_ZIP OUT.exe 1.0.0 17      needs: nsis, unzip, and in MODS the packages resedit@3.1.1 pe-library@2.0.3 png-to-ico@3.0.2
set -euo pipefail; here=$(cd "$(dirname "$0")" && pwd); w=$(mktemp -d); cp "$here"/{stamp.js,installer.nsi} "$w/"; if [ -d "$1" ]; then mkdir "$w/z"; cp -r "$1" "$w/z/ElevenFold"; else unzip -q "$1" -d "$w/z"; fi; node "$w/stamp.js" "$w/z/ElevenFold" "$3" "$4"
( cd "$w/z/ElevenFold"; for f in *; do [ "$f" = resources ] && continue; w32=${f//\//\\}; [ -d "$f" ] && { (cd "$f" && find . -type f -printf '%P\n') | while read -r g; do echo "Delete \"\$INSTDIR\\$f\\${g//\//\\}\""; done; echo "RMDir \"\$INSTDIR\\$w32\""; } || echo "Delete \"\$INSTDIR\\$w32\""; done ) > "$w/remove.nsh"
out=$(realpath -m "$2"); cd "$w"; makensis -V2 -DSRC="$w/z/ElevenFold" -DOUT="$out" -DVERSION="$3" -DBUILD="$4" -DKB="$(du -sk z/ElevenFold | cut -f1)" installer.nsi; ls -l "$out"; sha256sum "$out"; rm -r "$w"
