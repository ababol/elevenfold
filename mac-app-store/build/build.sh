#!/bin/bash
# ElevenFold for the Mac App Store. On a Mac, with steam/ and mac-app-store/ side by side:
#   bash mac-app-store/build/build.sh SCRATCH test     sandboxed like in the store, opens on this Mac only
#   bash mac-app-store/build/build.sh SCRATCH store    ElevenFold.pkg for App Store Connect (nothing is sent)
# store needs in the keychain "Apple Distribution" and "3rd Party Mac Developer Installer" (Mac Installer Distribution), and PROFILE=/path/to/ElevenFold_Mac_App_Store.provisionprofile
# ENGINE=webkit (the default since 30 December 2026): on macOS's own web engine, webkit/. ENGINE=electron: the one before, with a browser engine and encryption of its own, for which France wants a declaration
# APP_ID=com.elevenfold.try ARCH=arm64: a version to try, only for this kind of Mac, with saved games of its own
# game/ is steam/windows/pack.js and app/ as of 27 December 2026, changed for the new order of the floors (the folder "sky")
# REPO=/path uses that copy of the game's repository as it is; without it, the newest main is fetched.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd); steam=$(cd "$here/../../steam" && pwd); mode=${2:-test}; mkdir -p "$1"; work=$(cd "$1" && pwd); cd "$work"
repo=${REPO:-$work/repo}
if [ -z "${REPO:-}" ]; then if [ ! -d repo ]; then git clone -q --depth 1 git@github.com:ababol/elevenfold.git repo || git clone -q --depth 1 https://github.com/ababol/elevenfold.git repo; else git -C repo pull -q --ff-only; fi; fi
git -C "$repo" log --oneline -1
mkdir -p kit; cp "$here"/{adapt.mjs,pack-mas.mjs,look.js,tower.js,store.json,privacy.txt,entitlements.plist,entitlements-child.plist} kit/; [ -f kit/package.json ] || echo '{"private":true}' > kit/package.json
[ -d kit/node_modules/@electron/fuses ] || (cd kit && npm i --no-audit --no-fund @electron/packager@20.3.1 @electron/osx-sign @electron/fuses @fontsource/nunito-sans @fontsource/cinzel esbuild)
rm -rf "$work/site"; (cd "$repo" && node tools/build.js all --copy --site --two --out "$work/site" | tail -1)
MODS="$work/kit/node_modules" node "$here/game/pack.js" "$work/site" "$work/out" mac
rm -rf icon.iconset; mkdir icon.iconset; for s in 16 32 128 256 512; do sips -z $s $s "$steam/mac/icon-1024.png" --out icon.iconset/icon_${s}x$s.png >/dev/null; sips -z $((s*2)) $((s*2)) "$steam/mac/icon-1024.png" --out icon.iconset/icon_${s}x$s@2x.png >/dev/null; done; iconutil -c icns icon.iconset -o icon.icns
cert() { security find-identity -v ${2:-} | sed -n "s/.*\"\($1: .*\)\"/\1/p" | head -1; }
if [ "$mode" = store ]; then id=$(cert "Apple Distribution" "-p codesigning"); inst=$(cert "3rd Party Mac Developer Installer"); [ -n "$id" ] && [ -n "$inst" ] && [ -f "${PROFILE:-}" ] || { echo "store needs both certificates and PROFILE"; exit 1; }
else id=$(cert "Developer ID Application" "-p codesigning"); if [ -n "${PROFILE:-}" ]; then id=$(cert "Apple Development" "-p codesigning"); fi; fi
[ -n "$id" ] || { echo "no certificate in the keychain"; exit 1; }; team=$(echo "$id" | sed -n 's/.*(\([A-Z0-9]*\))$/\1/p'); team=${TEAM:-$team}
if [ "${ENGINE:-webkit}" = webkit ]; then rm -rf "$work/dist-webkit"; bash "$here/webkit/build.sh" out/app dist-webkit icon.icns "$mode" "$id" "$team"; app="$work/dist-webkit/${NAME:-ElevenFold}.app"
else node kit/adapt.mjs out/app "$mode"; node kit/pack-mas.mjs out/app dist icon.icns "$mode" "$team" "$id" ${PROFILE:+"$PROFILE"}
app="$work/dist/ElevenFold-mas-${ARCH:-universal}/ElevenFold.app"; fi; lipo -archs "$app/Contents/MacOS/ElevenFold"; du -sh "$app"
! xattr -r "$app" 2>/dev/null | grep -q com.apple.quarantine || { echo "a file carries com.apple.quarantine, Apple refuses that"; exit 1; }
if [ "$mode" = store ]; then productbuild --component "$app" /Applications --sign "$inst" ElevenFold.pkg; pkgutil --check-signature ElevenFold.pkg; ls -la ElevenFold.pkg; fi
