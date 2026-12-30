// Our tests' hand on the WebKit test version (webkit/build.sh ... test). open() gives a page that answers like Playwright's, as far as two.mjs and tower.mjs need it.
import {spawn} from 'node:child_process'; import {randomUUID} from 'node:crypto'; import {createInterface} from 'node:readline'; import fs from 'node:fs';
const sleep = s => new Promise(d => setTimeout(d, s * 1000));
export async function open(program, {store = randomUUID(), hidden = true, init = '', meet = '', size = '1280x720', talk = false} = {}) {
  const kid = spawn(program, [], {env: {...process.env, STORE: store, ...hidden && {HIDDEN: '1'}, WINDOWED: '1', SIZE: size, INIT: init, ...meet && {MEETING: meet}}, stdio: ['pipe', 'pipe', 'pipe']}), asks = new Map(), heard = {error: [], close: []}; let n = 0, folder = '', gone = false;
  const ready = new Promise((ok, no) => { heard.ready = [ok]; kid.on('error', no); kid.on('exit', (c, s) => { gone = true; for (const a of asks.values()) a[1](Error('the program is closed')); for (const f of heard.close) f(c ?? s); no(Error(`closed at the start: ${c ?? s}`)); }); });
  createInterface({input: kid.stdout}).on('line', l => { const m = /^@(\w+) (.*)$/.exec(l); if (!m) return void (talk && console.log(l)); const v = JSON.parse(m[2]); if (m[1] === 'ready') { folder = v.folder; heard.ready[0](v); } else if (m[1] === 'error') for (const f of heard.error) f(String(v)); else if (m[1] === 'answer') { const a = asks.get(v.n); asks.delete(v.n); if (a) 'error' in v ? a[1](Error(v.error)) : a[0](v.value === null ? undefined : JSON.parse(v.value)); } });
  createInterface({input: kid.stderr}).on('line', l => talk && console.log('  ', l)); kid.stdin.on('error', () => {});
  const ask = o => new Promise((ok, no) => { if (gone) return no(Error('the program is closed')); asks.set(++n, [ok, no]); kid.stdin.write(JSON.stringify({n, ...o}) + '\n'); setTimeout(() => { if (asks.delete(n)) no(Error('no answer in 120 s')); }, 120000).unref(); });
  const code = (f, a) => typeof f === 'function' ? `(${f})(${JSON.stringify(a ?? null)})` : f, evaluate = (f, a) => ask({js: code(f, a)});
  const info = await ready;
  const page = {kid, info, store, evaluate, on: (e, f) => (heard[e] ??= []).push(f), load: u => ask({load: u}), privacy: () => ask({press: 'privacy'}), close: () => { kid.stdin.end(); },
    async waitForFunction(f, a, {timeout = 30000, polling = 250} = {}) { for (const end = Date.now() + timeout; Date.now() < end;) { if (await evaluate(`!!(${code(f, a)})`).catch(e => { if (gone) throw e; return false; })) return; await sleep(polling / 1000); } throw Error(`not after ${timeout / 1000} s: ${code(f, a).slice(0, 160)}; ${await evaluate(`JSON.stringify({state: typeof state === 'string' ? state : '', menu: window.menu?.mode, url: location.href})`).catch(String)}`); },
    inputValue: s => evaluate(`document.querySelector(${JSON.stringify(s)}).value`),
    keyboard: { // the page's own events: a window that is never in front gets no real keys
      press: k => evaluate(`(() => { const to = document.activeElement || document.body, o = {key: ${JSON.stringify(k)}, code: ${JSON.stringify(/^[a-z]$/i.test(k) ? 'Key' + k.toUpperCase() : k)}, bubbles: true, cancelable: true}; to.dispatchEvent(new KeyboardEvent('keydown', o)); to.dispatchEvent(new KeyboardEvent('keyup', o)); })()`),
      type: t => evaluate(`(() => { const to = document.activeElement; if (!to || !('value' in to)) throw Error('no field to type in'); for (const c of ${JSON.stringify(t)}) { to.value += c; to.dispatchEvent(new InputEvent('input', {data: c, inputType: 'insertText', bubbles: true})); } })()`)},
    async screenshot({path} = {}) { const b = Buffer.from(await ask({picture: 1}), 'base64'); if (path) fs.writeFileSync(path, b); return b; }};
  return page;
}
