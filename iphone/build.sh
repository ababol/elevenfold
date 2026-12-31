#!/bin/bash
# ElevenFold for the iPhone. On a Mac with Xcode:
#   bash build.sh GAME_FOLDER WORK sim      for the simulated iPhone, with the door for drive.mjs: WORK/sim/ElevenFold.app. Needs nothing from Apple's account
#   bash build.sh GAME_FOLDER WORK phone    for Arnaud's own iPhone over the cable, with the door: WORK/phone/ElevenFold.app. TRY=1: without the door, exactly the store's code
#   bash build.sh GAME_FOLDER WORK store    an archive for App Store Connect (signing and upload: later, nothing is sent)
# GAME_FOLDER: what mac-app-store/build/game/pack.js SITE OUT mac has written (the folder with levels.json).
# UDID=<the iPhone's own number>: needed the first time, Xcode registers only an iPhone it is told by name (hardwareProperties.udid in devicectl list devices --json-output).
# phone signs through Xcode with the upload key: ASC_KEY=/path/AuthKey_X.p8 ASC_KEY_ID=X ASC_ISSUER=Y. That makes a development certificate and registers the iPhone in Apple's account: only with Arnaud's yes.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd); from=$(cd "$1" && pwd); mkdir -p "$2"; work=$(cd "$2" && pwd); mode=$3; cd "$work"
read -r version build < <(python3 -c "import json;j=json.load(open('$here/store.json'));print(j['version'],j['build'])")
rm -rf src "$mode"; mkdir src; cp -R "$here"/{ElevenFold.xcodeproj,Assets.xcassets,main.swift,Info.plist,PrivacyInfo.xcprivacy,privacy.txt} src/; node "$here/adapt.mjs" "$from" src/game "Version ${version%.0}, build $build"
common=(-project src/ElevenFold.xcodeproj -scheme ElevenFold -configuration Release -derivedDataPath "$work/derived" MARKETING_VERSION="$version" CURRENT_PROJECT_VERSION="$build")
test=(SWIFT_ACTIVE_COMPILATION_CONDITIONS=TESTING PRODUCT_BUNDLE_IDENTIFIER=com.elevenfold.try); [ -z "${TRY:-}" ] || test=(PRODUCT_BUNDLE_IDENTIFIER=com.elevenfold.try)
case $mode in
sim) xcodebuild "${common[@]}" "${test[@]}" -destination 'generic/platform=iOS Simulator' ARCHS=arm64 CODE_SIGN_IDENTITY=- CODE_SIGN_STYLE=Manual DEVELOPMENT_TEAM= build -quiet; built=derived/Build/Products/Release-iphonesimulator;;
phone) to=generic/platform=iOS; [ -z "${UDID:-}" ] || to="platform=iOS,id=$UDID"; xcodebuild "${common[@]}" "${test[@]}" -destination "$to" -allowProvisioningUpdates -allowProvisioningDeviceRegistration -authenticationKeyPath "$ASC_KEY" -authenticationKeyID "$ASC_KEY_ID" -authenticationKeyIssuerID "$ASC_ISSUER" build -quiet; built=derived/Build/Products/Release-iphoneos;;
store) xcodebuild "${common[@]}" -destination 'generic/platform=iOS' -archivePath "$work/store/ElevenFold.xcarchive" CODE_SIGNING_ALLOWED=NO archive -quiet; du -sh store/ElevenFold.xcarchive; exit;;
*) sed -n 2,8p "$0"; exit 1;; esac
mkdir "$mode"; mv "$built/ElevenFold.app" "$mode/"; app=$mode/ElevenFold.app
diff -rq src/game "$app/game" && echo "every game file is in it, unchanged"; rm -rf src/game # the disk of the Mac is small
plutil -p "$app/Info.plist" | grep -E 'Identifier"|ShortVersion|MinimumOS|DTSDKName'; du -sh "$app"
