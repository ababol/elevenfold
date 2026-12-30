// The program for the Mac App Store, Apple chip and Intel in one.
//   node pack-mas.mjs GAME_FOLDER OUT ICON.icns store|test TEAM_ID "CERTIFICATE NAME" [PROFILE.provisionprofile]
// store: "Apple Distribution: ..." and a Mac App Store profile. It opens on no Mac until Apple delivers it.
// test:  "Apple Development: ..." with a development profile, or "Developer ID Application: ..." without one. Same sandbox, opens on Arnaud's Mac.
import {packager} from '@electron/packager'; import {sign} from '@electron/osx-sign'; import {flipFuses, FuseVersion, FuseV1Options as F} from '@electron/fuses';
import fs from 'node:fs'; import path from 'node:path'; import {fileURLToPath} from 'node:url'; import {execFileSync} from 'node:child_process';
const [dir, out, icon] = process.argv.slice(2, 5).map(a => path.resolve(a)), [mode, team, identity, profile] = process.argv.slice(5), here = path.dirname(fileURLToPath(import.meta.url));
const {version, build} = JSON.parse(fs.readFileSync(path.join(here, 'store.json'), 'utf8')), arch = process.env.ARCH || 'universal', ID = process.env.APP_ID || 'com.elevenfold.game'; // APP_ID: a try-out version of its own, with its own saved games (com.elevenfold.try)
if (mode === 'store' && ID !== 'com.elevenfold.game') throw Error('the store version keeps its own name');
const [made] = await packager({dir, out, icon, name: 'ElevenFold', executableName: 'ElevenFold', platform: 'mas', arch, electronVersion: '45.8.2', asar: false, overwrite: true, prune: false,
  appBundleId: ID, appVersion: version, buildVersion: build, appCategoryType: 'public.app-category.action-games', darwinDarkModeSupport: true, appCopyright: '© 2026 Arnaud Babol', osxUniversal: {mergeASARs: false},
  extendInfo: {/* no ITSAppUsesNonExemptEncryption: App Store Connect then asks about encryption for each upload, and the answer depends on whether France is among the countries (to-do.md) */ ElectronTeamID: team, CFBundleDevelopmentRegion: 'en', NSAppTransportSecurity: {NSAllowsArbitraryLoads: false}, // the only address it opens is wss
    NSLocalNetworkUsageDescription: 'To play as two with a friend on the same network.',
    // Electron names these because its engine could; the game never asks for any of them, and a text must be there
    NSBluetoothAlwaysUsageDescription: 'For playing with a wireless game controller.', NSBluetoothPeripheralUsageDescription: 'For playing with a wireless game controller.', NSCameraUsageDescription: 'ElevenFold does not use the camera.', NSMicrophoneUsageDescription: 'ElevenFold does not use the microphone.', NSAudioCaptureUsageDescription: 'ElevenFold does not record sound.'}});
const app = path.join(made, 'ElevenFold.app'), C = path.join(app, 'Contents');
// The store lists every .lproj folder as a language of the game: only English is true.
for (const d of [path.join(C, 'Resources'), path.join(C, 'Frameworks/Electron Framework.framework/Versions/A/Resources')]) for (const f of fs.readdirSync(d)) if (f.endsWith('.lproj') && f !== 'en.lproj') fs.rmSync(path.join(d, f), {recursive: true});
fs.rmSync(path.join(C, 'Library'), {recursive: true, force: true}); // Electron's helper for starting at login: the game never does
await flipFuses(app, {version: FuseVersion.V1, resetAdHocDarwinSignature: false, [F.RunAsNode]: false, [F.EnableNodeOptionsEnvironmentVariable]: false, [F.EnableNodeCliInspectArguments]: false});
if (!identity) { console.log(app, 'NOT SIGNED'); process.exit(0); }
execFileSync('xattr', ['-cr', app]);
const own = path.join(made, 'entitlements.plist'), child = path.join(here, 'entitlements-child.plist'); fs.writeFileSync(own, fs.readFileSync(path.join(here, 'entitlements.plist'), 'utf8').replaceAll('@TEAM@', team).replaceAll('com.elevenfold.game', ID));
await sign({app, platform: 'mas', type: mode === 'store' || identity.startsWith('Developer ID') ? 'distribution' : 'development', identity, ...profile && {provisioningProfile: path.resolve(profile)}, preAutoEntitlements: !!profile, preEmbedProvisioningProfile: !!profile,
  ignore: f => f.startsWith(path.join(C, 'Resources/app') + path.sep), // pictures, sounds and models: the app's own signature seals them, none needs one of its own
  optionsForFile: f => ({hardenedRuntime: false, entitlements: path.resolve(f) === app ? own : child})});
execFileSync('codesign', ['--verify', '--deep', '--strict', '--verbose=1', app], {stdio: 'inherit'}); console.log(app);
