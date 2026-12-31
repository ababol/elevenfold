#!/bin/bash
# The store's archive, signed for the App Store: OUT/ElevenFold.ipa. On Arnaud's Mac only. Nothing here talks to Apple.
#   KEYS=.../mac-app-store/keys bash sign-store.sh ARCHIVE.xcarchive PROFILE.mobileprovision OUT
# The certificate is the one the Mac version was signed with (Apple Distribution covers both), in its own keychain file. The same way of opening it, and of putting the list of keychains back, as mac-app-store/build/sign-store.sh: no window, no password on a command line.
set -euo pipefail; umask 022
K=$(cd "$KEYS" && pwd); KC=$K/store.keychain-db; TEAM=6YV3NT47G3; ID=com.elevenfold.game; archive=$1; profile=$2; mkdir -p "$3"; out=$(cd "$3" && pwd)
sec() { security -i >/dev/null; }; before=$(security list-keychains -d user); work=$(mktemp -d)
back() { eval "security list-keychains -d user -s $(echo "$before" | tr '\n' ' ')"; security lock-keychain "$KC" 2>/dev/null || true; rm -rf "$work"; [ "$(security list-keychains -d user)" = "$before" ] || echo "THE LIST OF KEYCHAINS IS NOT AS BEFORE"; }; trap back EXIT
echo "unlock-keychain -p $(cat "$K/password") \"$KC\"" | sec; who=$(security find-identity -v "$KC" | sed -nE 's/.*"(Apple Distribution: .*)"/\1/p' | head -1); [ -n "$who" ] || { echo "no Apple Distribution certificate"; exit 1; }
eval "security list-keychains -d user -s \"$KC\" $(echo "$before" | tr '\n' ' ')"
cp /usr/bin/true "$work/t"; perl -e 'alarm 10; exec @ARGV' codesign -f -s "$who" --keychain "$KC" "$work/t" || { echo "the key can't be used without a window"; exit 1; } # a tiny file first
/usr/bin/openssl smime -inform der -verify -noverify -in "$profile" -out "$work/profile.plist" 2>/dev/null; plutil -extract Entitlements xml1 -o "$work/rights.plist" "$work/profile.plist"
[ "$(plutil -extract application-identifier raw "$work/rights.plist")" = "$TEAM.$ID" ] && [ "$(plutil -extract get-task-allow raw "$work/rights.plist")" = false ] || { echo "not the store's profile for $ID"; exit 1; }
plutil -remove keychain-access-groups "$work/rights.plist" 2>/dev/null || true # the app keeps nothing in the keychain
rm -rf "$out/Payload" "$out/ElevenFold.ipa"; mkdir "$out/Payload"; A=$out/Payload/ElevenFold.app; cp -cR "$archive/Products/Applications/ElevenFold.app" "$A" 2>/dev/null || cp -R "$archive/Products/Applications/ElevenFold.app" "$A"
[ "$(plutil -extract CFBundleIdentifier raw "$A/Info.plist")" = $ID ] || { echo "another app is in the archive"; exit 1; }
[ "$(strings -a "$A/ElevenFold" | grep -c door)" = 0 ] || { echo "the test door is in it"; exit 1; }
cp "$profile" "$A/embedded.mobileprovision"; xattr -cr "$A"; chmod -R a+rX,u+w "$A" # Apple refuses files that only their owner can read (90255)
[ -z "$(find "$A" \( -name '*.dylib' -o -name '*.framework' -o -name '*.appex' \) -print -quit)" ] || { echo "there is more than one program in it: sign those first"; exit 1; }
codesign -f -s "$who" --keychain "$KC" --entitlements "$work/rights.plist" --generate-entitlement-der "$A"; codesign --verify --strict --deep "$A"; codesign -dvv "$A" 2>&1 | grep -E '^(Identifier|TeamIdentifier|Authority=Apple)'; codesign -d --entitlements - --xml "$A" 2>/dev/null | plutil -convert json -o - -; echo
(cd "$out" && zip -qry -1 ElevenFold.ipa Payload && rm -rf Payload && ls -la ElevenFold.ipa)
