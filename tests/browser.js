// Opens one built level in a browser without a clock: every random number and every moment is the same each time.  open(folder, {size}) gives {page, bad, close}
// CHROME=1: the installed Chrome with the real graphics card, on a Mac; much faster.
'use strict';
const fs = require('fs'), path = require('path'); let pw; for (const at of [process.env.PW, 'playwright', '/opt/node22/lib/node_modules/playwright', '/opt/node-tools/node_modules/playwright']) try { pw ||= at && require(at); } catch {}
const TYPES = {'.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp'};
exports.open = async (folder, {size = '960x540', sounds = false} = {}) => {
  const [width, height] = size.split('x').map(Number), b = await pw.chromium.launch(process.env.CHROME === '1' ? {channel: 'chrome', args: ['--use-angle=metal', '--ignore-gpu-blocklist']} : {args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']}), page = await b.newPage({viewport: {width, height}}), bad = [];
  page.on('pageerror', e => bad.push(e.stack.slice(0, 400))); page.on('console', m => { if (/error|warning/.test(m.type()) && !/GPU stall|swiftshader|fallback|ERR_FAILED/i.test(m.text())) bad.push(m.text().slice(0, 400)); });
  await page.route('**/*', r => { const u = new URL(r.request().url()); if (u.host !== 's.test') return r.abort(); const f = path.join(folder, decodeURIComponent(u.pathname === '/' ? '/index.html' : u.pathname)); if (!fs.existsSync(f)) { bad.push('missing ' + u.pathname); return r.fulfill({status: 404, body: ''}); } r.fulfill({path: f, contentType: TYPES[path.extname(f)] || 'application/octet-stream'}); });
  await page.addInitScript(() => {
    let a = 1; window.seed = n => { a = n; }; Math.random = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    window.CLOCK = null; const real = performance.now.bind(performance), day = Date.now(); performance.now = () => CLOCK ?? real(); Date.now = () => CLOCK === null ? day : day + CLOCK;
    try { localStorage.setItem('elevenfold-opening', '1'); } catch {}
  });
  if (sounds) await page.addInitScript(() => { // a made up audio device that writes down what is played, how loud and how fast
    window.HEARD = []; const say = (...x) => HEARD.push(x.map(v => typeof v === 'number' ? +v.toFixed(4) : v).join(' ')); let n = 0;
    const param = (who, k) => { let v = 1; const set = (x, how) => { v = x; say(who.id, k, how, x); }; return {get value() { return v; }, set value(x) { if (x !== v) set(x, '='); }, setValueAtTime: x => set(x, 'at'), linearRampToValueAtTime: x => set(x, 'line'), exponentialRampToValueAtTime: x => set(x, 'curve'), setTargetAtTime: x => set(x, 'to'), cancelScheduledValues() {}}; };
    const node = kind => { const o = {id: kind + n++, get context() { return DEVICE; }}; for (const k of ['gain', 'frequency', 'Q', 'pan', 'playbackRate', 'detune', 'delayTime', 'threshold', 'ratio', 'knee', 'attack', 'release', 'positionX', 'positionY', 'positionZ']) o[k] = param(o, k); return Object.assign(o, {connect(to) { say(o.id, '->', to?.id); return to; }, disconnect() {}, start(...x) { say(o.id, 'start', o.buffer?.name ?? o.type ?? '', o.loop ? 'loop' : ''); }, stop() { say(o.id, 'stop'); }, addEventListener() {}}); };
    window.AudioContext = window.webkitAudioContext = class { constructor() { window.DEVICE = this; this.destination = node('out'); this.state = 'running'; this.sampleRate = 48000; } get currentTime() { return (CLOCK ?? 0) / 1000; } resume() { return Promise.resolve(); } suspend() { return Promise.resolve(); } decodeAudioData(b) { return Promise.resolve({name: 'file' + b.byteLength, duration: b.byteLength / 16000, length: b.byteLength, numberOfChannels: 1, sampleRate: 48000, getChannelData: () => new Float32Array(8)}); } createBuffer(c, l, r) { const d = new Float32Array(l); return {name: 'made' + l, duration: l / r, length: l, getChannelData: () => d}; } };
    for (const k of ['Gain', 'BufferSource', 'Oscillator', 'BiquadFilter', 'StereoPanner', 'Delay', 'DynamicsCompressor', 'WaveShaper', 'Convolver', 'Panner', 'Analyser']) AudioContext.prototype['create' + k] = () => node(k);
  });
  await page.goto('http://s.test/'); await page.waitForFunction('window.draw3 && window.menu?.mode', null, {timeout: +(process.env.START || 60000)}).catch(e => { throw Error('the page did not start: ' + (bad.join(' | ') || e.message)); });
  await page.evaluate(async () => { auto = false; const v = await import('/view/view.js'); window.V = v; window.HUD = await import('/view/hud.js'); await v.rest; await new Promise(r => setTimeout(r, 1500)); });
  return {page, bad, close: () => b.close()};
};
