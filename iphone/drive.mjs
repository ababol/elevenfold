// Our tests' hand on the test version of the iPhone app (build.sh ... sim or phone). open() gives a page like mac-app-store/build/webkit/drive.mjs does, so that tower.mjs and two.mjs can use it.
//   DEVICE=<simulator's udid>            the simulated iPhone, already booted; the app is installed anew unless KEEP=1
//   PHONE=<identifier for devicectl>     the real one; the app is installed already, and starts with nothing kept unless KEEP=1
import {execFile, spawn} from 'node:child_process'; import {promisify} from 'node:util'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const run = promisify(execFile), sleep = s => new Promise(d => setTimeout(d, s * 1000)), {DEVICE, PHONE, KEEP} = process.env, ID = 'com.elevenfold.try', big = {maxBuffer: 1 << 28};
// silent, and no real controller of the Mac reaches it
const QUIET = `(() => { navigator.getGamepads = () => []; const join = AudioNode.prototype.connect, none = new WeakMap(); AudioNode.prototype.connect = function (to, ...r) { if (!(to instanceof AudioDestinationNode)) return join.call(this, to, ...r); let g = none.get(to); if (!g) { g = this.context.createGain(); g.gain.value = 0; join.call(g, to); none.set(to, g); } join.call(this, g); return to; }; window.QUIET = true; })();`;
export async function open(app, {init = '', fresh = true, loud = false} = {}) {
  if (!DEVICE === !PHONE) throw Error('DEVICE or PHONE'); const heard = {error: [], close: []}, before = (loud ? '' : QUIET) + init; let n = 0, gone = false, kid, door;
  if (DEVICE) {
    await run('xcrun', ['simctl', 'terminate', DEVICE, ID]).catch(() => {}); if (fresh && !KEEP) await run('xcrun', ['simctl', 'uninstall', DEVICE, ID]).catch(() => {}); if (!KEEP) await run('xcrun', ['simctl', 'install', DEVICE, app]);
    door = path.join((await run('xcrun', ['simctl', 'get_app_container', DEVICE, ID, 'data'])).stdout.trim(), 'Documents/door'); fs.rmSync(door, {recursive: true, force: true}); fs.mkdirSync(door, {recursive: true}); fs.writeFileSync(path.join(door, 'init.js'), before);
    kid = spawn('xcrun', ['simctl', 'launch', '--console-pty', DEVICE, ID]);
  } else {
    door = null; const t = fs.mkdtempSync(path.join(os.tmpdir(), 'door-')); fs.mkdirSync(path.join(t, 'door')); fs.writeFileSync(path.join(t, 'door/init.js'), before);
    await run('xcrun', ['devicectl', 'device', 'copy', 'to', '--device', PHONE, '--domain-type', 'appDataContainer', '--domain-identifier', ID, '--source', path.join(t, 'door'), '--destination', 'Documents/door', ...KEEP ? [] : ['--remove-existing-content', 'true']], big); // that takes away everything the app keeps, saves and the phone's cache of drawing programs too: every start is then the first after installing. KEEP=1: a start like a player's second one
    kid = spawn('xcrun', ['devicectl', 'device', 'process', 'launch', '--console', '--terminate-existing', '--device', PHONE, ID]);
  }
  let rest = ''; const ready = new Promise((ok, no) => { setTimeout(() => no(Error('not ready in 60 s: ' + rest.slice(-400))), 60000).unref(); heard.ready = ok; kid.on('exit', c => { gone = true; for (const f of heard.close) f(c); no(Error('closed at the start ' + c + ' ' + rest.slice(-400))); }); });
  const line = l => { const m = /^@(\w+) (.*?)\r?$/.exec(l); if (!m) { rest += l + '\n'; return; } const v = JSON.parse(m[2]); if (m[1] === 'ready') heard.ready(v); else if (m[1] === 'error') for (const f of heard.error) f(String(v)); };
  for (const s of [kid.stdout, kid.stderr]) { let part = ''; s.on('data', d => { const l = (part + d).split('\n'); part = l.pop(); l.forEach(line); }); }
  let turn = Promise.resolve(); const ask = o => turn = turn.catch(() => {}).then(() => one(o)); // one after the other: a real phone's files are slow
  async function one(o) {
    if (gone) throw Error('the app is closed'); const me = ++n, q = `ask-${me}.json`, a = `answer-${me}.json`, end = Date.now() + 120000; let t, send, again = 0;
    if (door) { fs.writeFileSync(path.join(door, q + '.new'), JSON.stringify(o)); fs.renameSync(path.join(door, q + '.new'), path.join(door, q)); }
    else { t = fs.mkdtempSync(path.join(os.tmpdir(), 'ask-')); fs.writeFileSync(path.join(t, q), JSON.stringify(o)); send = () => run('xcrun', ['devicectl', 'device', 'copy', 'to', '--device', PHONE, '--domain-type', 'appDataContainer', '--domain-identifier', ID, '--source', path.join(t, q), '--destination', 'Documents/door/' + q], big).then(() => 0, () => Date.now() + 8000); again = await send(); } // an error can also mean that the app was quicker and has taken the question away already: ask again only if no answer comes
    for (; Date.now() < end;) {
      let text; if (door) { const f = path.join(door, a); if (fs.existsSync(f)) { text = fs.readFileSync(f, 'utf8'); fs.rmSync(f); } }
      else if (await run('xcrun', ['devicectl', 'device', 'copy', 'from', '--device', PHONE, '--domain-type', 'appDataContainer', '--domain-identifier', ID, '--source', 'Documents/door/' + a, '--destination', path.join(t, a)], big).then(() => 1, () => 0)) text = fs.readFileSync(path.join(t, a), 'utf8');
      if (text) { if (t) fs.rmSync(t, {recursive: true}); const v = JSON.parse(text); if ('error' in v) throw Error(v.error); return JSON.parse(v.value); } if (gone) throw Error('the app is closed'); if (again && Date.now() > again) again = await send(); await sleep(door ? 0.05 : 0.3);
    } throw Error('no answer in 120 s');
  }
  const code = (f, a) => typeof f === 'function' ? `(${f})(${JSON.stringify(a ?? null)})` : f, evaluate = (f, a) => ask({js: code(f, a)}), info = await ready;
  const page = {kid, info, evaluate, on: (e, f) => (heard[e] ??= []).push(f), load: u => ask({load: u}), privacy: () => ask({press: 'privacy'}), closeSheet: () => ask({press: 'close'}), close: () => { DEVICE ? run('xcrun', ['simctl', 'terminate', DEVICE, ID]).catch(() => {}) : kid.kill(); },
    async waitForFunction(f, a, {timeout = 30000, polling = 250} = {}) { for (const end = Date.now() + timeout; Date.now() < end;) { if (await evaluate(`!!(${code(f, a)})`).catch(e => { if (gone) throw e; return false; })) return; await sleep(polling / 1000); } throw Error(`not after ${timeout / 1000} s: ${code(f, a).slice(0, 160)}`); },
    keyboard: {press: k => evaluate(`(() => { const to = document.activeElement || document.body, o = {key: ${JSON.stringify(k)}, code: ${JSON.stringify(/^[a-z]$/i.test(k) ? 'Key' + k.toUpperCase() : k)}, bubbles: true, cancelable: true}; to.dispatchEvent(new KeyboardEvent('keydown', o)); to.dispatchEvent(new KeyboardEvent('keyup', o)); })()`)},
    // the glass itself, with the camera's notch: only on a simulated iPhone; the page alone on a real one
    async screenshot({path: to} = {}) { let b; if (DEVICE) { const f = path.join(os.tmpdir(), `sim-${process.pid}-${DEVICE.slice(0, 8)}.png`); await run('xcrun', ['simctl', 'io', DEVICE, 'screenshot', f]); b = fs.readFileSync(f); fs.rmSync(f); } else b = Buffer.from(await ask({picture: 1}), 'base64'); if (to) fs.writeFileSync(to, b); return b; }};
  return page;
}
