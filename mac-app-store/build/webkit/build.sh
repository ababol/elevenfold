#!/bin/bash
# The Mac App Store program on macOS's own web engine. ../build.sh calls this with ENGINE=webkit; alone, with a game folder that steam/windows/pack.js ... mac has made:
#   APP_ID=com.elevenfold.try ARCH=arm64 bash build.sh GAME_FOLDER OUT ICON.icns test       NAME="ElevenFold to try 5" names the file, not the program
#   PROFILE=x.provisionprofile bash build.sh GAME_FOLDER OUT ICON.icns store "CERTIFICATE" TEAM
# test: signed with Developer ID (or CERTIFICATE), same sandbox, with the door for drive.mjs. try: the same without that door, exactly the code of the store. store: Apple Distribution and the profile.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd); game=$(cd "$1" && pwd); mkdir -p "$2"; out=$(cd "$2" && pwd); icon=$3; mode=$4; id=${5:-}; team=${6:-}; ID=${APP_ID:-com.elevenfold.game}
[ "$mode" != store ] || [ "$ID" = com.elevenfold.game ] || { echo "the store version keeps its own name"; exit 1; }
app="$out/${NAME:-ElevenFold}.app"; [ ! -e "$app" ] || { echo "$app is already there"; exit 1; }; C="$app/Contents"; mkdir -p "$C/MacOS" "$C/Resources/game"
flags=(-O -swift-version 5 -framework AppKit -framework WebKit); [ "$mode" = test ] && flags+=(-D TESTING); bins=(); tmp=$(mktemp -d)
for a in $([ "${ARCH:-universal}" = universal ] && echo arm64 x86_64 || echo "$ARCH"); do xcrun swiftc "${flags[@]}" -target "$a-apple-macos14.0" "$here/main.swift" -o "$tmp/$a"; bins+=("$tmp/$a"); done; lipo -create "${bins[@]}" -output "$C/MacOS/ElevenFold"; strip -x "$C/MacOS/ElevenFold"; rm -r "$tmp"
rsync -a --exclude /main.js --exclude /preload.js --exclude /package.json --exclude /look.js --exclude /tower.js "$game/" "$C/Resources/game/"; cp "$icon" "$C/Resources/icon.icns"; cp "$here/../privacy.txt" "$C/Resources/privacy.txt"
read -r version build < <(python3 -c "import json;j=json.load(open('$here/../store.json'));print(j['version'],j['build'])"); sed -e "s/@ID@/$ID/" -e "s/@VERSION@/$version/" -e "s/@BUILD@/$build/" "$here/Info.plist" > "$C/Info.plist"; plutil -lint -s "$C/Info.plist"
ent=$(mktemp); cp "$here/entitlements.plist" "$ent"
if [ -n "${PROFILE:-}" ]; then cp "$PROFILE" "$C/embedded.provisionprofile"; /usr/libexec/PlistBuddy -c "Add :com.apple.application-identifier string $team.$ID" -c "Add :com.apple.developer.team-identifier string $team" "$ent"; fi
[ -n "$id" ] || id=$(security find-identity -v -p codesigning | sed -n 's/.*"\(Developer ID Application: .*\)"/\1/p' | head -1); [ -n "$id" ] || { echo "no certificate, signed for this Mac only"; id=-; }
xattr -cr "$app"; codesign --force --sign "$id" --entitlements "$ent" "$app"; codesign --verify --deep --strict --verbose=1 "$app"; rm "$ent"
lipo -archs "$C/MacOS/ElevenFold"; du -sh "$app"; otool -L "$C/MacOS/ElevenFold" | grep -v ':$' | grep -vE '^\s+(/System/Library|/usr/lib)/' && { echo "something in it is not from macOS"; exit 1; } || echo "every library in it is macOS's own"
