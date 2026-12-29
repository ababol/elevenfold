// Turns the Mac game made for Steam (steam/windows/pack.js ... mac) into the one for the Mac App Store. Steam's own files are only read.
//   node adapt.mjs GAME_FOLDER store|test
// Every change must be found exactly once; if Steam's program changed, this stops instead of shipping something half done.
import fs from 'node:fs'; import path from 'node:path'; import {fileURLToPath} from 'node:url';
const [dir, mode] = process.argv.slice(2), here = path.dirname(fileURLToPath(import.meta.url)), {version} = JSON.parse(fs.readFileSync(path.join(here, 'store.json'), 'utf8'));
const f = path.join(dir, 'main.js'); let t = fs.readFileSync(f, 'utf8');
const swap = (from, to) => { const n = t.split(from).length - 1; if (n !== 1) throw Error(`main.js: found ${n} times, expected once: ${from.slice(0, 90)}`); t = t.replace(from, () => to); };
swap("{app, BrowserWindow, protocol, ipcMain, Menu, screen}", "{app, BrowserWindow, protocol, ipcMain, Menu, screen, dialog, powerMonitor}");
swap('if (!app.requestSingleInstanceLock()) app.quit();\n', ''); // macOS opens an app once by itself, and the lock's socket is not sure to work in the sandbox
swap("{role: 'windowMenu'}])", "{role: 'windowMenu'}, {role: 'help', submenu: [{label: 'Privacy Policy', click: () => dialog.showMessageBox(win, {type: 'none', message: 'Privacy Policy', detail: PRIVACY, buttons: ['OK']})}]}])"); // Apple's rule 5.1.1: the policy must be easy to find inside the app
swap("let win = null;", `const PRIVACY = ${JSON.stringify(fs.readFileSync(path.join(here, 'privacy.txt'), 'utf8').trim())};\nlet win = null;`);
swap("app.on('window-all-closed', () => app.quit());", "app.on('window-all-closed', () => app.quit());\nlet calm = false; powerMonitor.on('shutdown', () => { calm = true; }); app.on('before-quit', e => { if (calm || !win || win.isDestroyed()) return; calm = true; e.preventDefault(); win.webContents.executeJavaScript(\"dispatchEvent(new Event('blur'))\").catch(() => {}); setTimeout(() => app.quit(), 250); });"); // a controller shakes on after the program is gone unless it is told to stop: 'blur' stops it in core/controls, and the message needs a moment
if (mode === 'store') { // no door for our tests in the version Apple gets
  swap("  if (process.env.LOOK) require(process.env.LOOK)(win); // only for our own tests\n", ''); swap("devTools: !!process.env.LOOK", "devTools: false"); swap(" && !process.env.WINDOWED", '');
} else { swap("require(process.env.LOOK)(win)", "require(process.env.TOWER ? './tower.js' : './look.js')(win)"); swap("ok = MEETING.includes(u.host) &&", "ok = u.host === process.env.MEETING || MEETING.includes(u.host) &&"); swap("() => win.show()", "() => process.env.HIDDEN || win.show()"); swap("let win = null;", "let win = null; if (process.env.HIDDEN) { app.commandLine.appendSwitch('mute-audio'); app.dock?.hide(); }"); // HIDDEN=1: a test without window, sound or place in the Dock, for when somebody works on that Mac
  for (const f of ['look.js', 'tower.js']) fs.copyFileSync(path.join(here, f), path.join(dir, f)); } // the sandbox lets the app read only its own folder
fs.writeFileSync(f, t); const p = path.join(dir, 'package.json'); fs.writeFileSync(p, JSON.stringify({...JSON.parse(fs.readFileSync(p, 'utf8')), version}));
console.log(`adapted for the Mac App Store (${mode}), version ${version}`);
