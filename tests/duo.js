// Opens a built level twice, in two browsers, joined by a real WebRTC line. The meeting server is our own, on this computer.  const {A, B} = await duo('build/01', {jump, late, loss, size})
// at: with a whole site as the folder (tools/build.js all --site --two), the floor to open, such as '02/'.
// servers: more of SERVERS in core/coop/line.js, such as {relay, only: 'relay'}.
// ENGINE=webgpu: both draw with WebGPU, else with WebGL.
// Needs Playwright and, for the meeting server, the npm package `peer` (PEER=folder of it).
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'); let pw; for (const at of [process.env.PW, 'playwright', '/opt/node22/lib/node_modules/playwright']) try { pw ||= at && require(at); } catch {}
const {PeerServer} = require(process.env.PEER || 'peer'), GPU = process.env.ENGINE === 'webgpu', sleep = exports.sleep = s => new Promise(d => setTimeout(d, s * 1000));
const TYPE = {js: 'text/javascript', html: 'text/html', css: 'text/css', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', json: 'application/json', mp3: 'audio/mpeg', ogg: 'audio/ogg'};
exports.duo = async (folder, {jump = '', late = 0, loss = 0, size = [960, 540], sizeB = size, phoneB = false, more = '', at = '', servers = {}} = {}) => {
  const P1 = 8000 + Math.random() * 900 | 0, P2 = P1 + 1000, bad = [];
  const web = http.createServer((q, r) => { const f = path.join(folder, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, {'content-type': TYPE[f.split('.').pop()] || 'application/octet-stream'}); r.end(b); }); }).listen(P1, '127.0.0.1');
  PeerServer({port: P2, host: '127.0.0.1', path: '/'});
  const open = async (name, [width, height], phone) => {
    const b = await pw.chromium.launch({args: [...(GPU ? ['--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--enable-features=Vulkan', '--use-vulkan=swiftshader', '--use-angle=vulkan', '--disable-vulkan-surface'] : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']), '--disable-features=WebRtcHideLocalIpsWithMdns', '--autoplay-policy=no-user-gesture-required']}), c = await b.newContext({viewport: {width, height}, hasTouch: phone, isMobile: phone, ...(phone && {deviceScaleFactor: 1})}), p = await c.newPage();
    p.on('pageerror', e => { bad.push(name + ' ' + e.stack.slice(0, 500)); console.log(name, 'ERROR', e.stack.slice(0, 500)); }); p.on('console', m => /error|warning/.test(m.type()) && !/GPU stall|swiftshader|fallback|ERR_FAILED/i.test(m.text()) && console.log(name, m.text().slice(0, 300)));
    await p.addInitScript(([late, loss, port, servers]) => {
      window.KEEP = true; if (late || loss) { const send = RTCDataChannel.prototype.send; RTCDataChannel.prototype.send = function (d) { if (this.label === 'fast' && Math.random() * 100 < loss) return; setTimeout(() => { try { send.call(this, d); } catch {} }, late * (this.label === 'fast' ? 0.8 + Math.random() * 0.5 : 1)); }; }
      window.ELEVENFOLD_SERVERS = {meeting: {host: '127.0.0.1', port, path: '/', secure: false}, ice: [], relay: '', ...servers}; try { localStorage.setItem('elevenfold-no-opening', '1'); } catch {}
      const real = performance.now.bind(performance); window.CLOCK = null; performance.now = () => CLOCK ?? real(); // CLOCK: a time of our own, for films
    }, [late, loss, P2, servers]);
    await p.addInitScript(gpu => { if (gpu) window.GPU_ALONE = true; else window.ENGINE = 'webgl'; }, GPU);
    await p.route('**/fonts.g*/**', r => r.abort());
    /** the game without its picture: a beat of our own, so that a slow computer doesn't slow the game down. window.bot() may press keys. more: code that runs in both, for scenes of our own (JUMPS.push) */
    p.load = async u => { await p.goto(u); await p.waitForFunction('window.coop && window.menu?.mode', null, {timeout: 120000}); await p.evaluate(() => { let was = performance.now(); auto = false; setInterval(() => { const t = performance.now(), dt = Math.min(0.2, (t - was) / 1000); was = t; if (window.auto) return; if (window.CLOCK !== null) return; if (coop.on) coop.frame(dt); window.bot?.(); }, 8); }); if (more) await p.evaluate(more); };
    p.b = b; await p.load(`http://localhost:${P1}/${at}`); return p;
  };
  const [A, B] = await Promise.all([open('A', size, false), open('B', sizeB, phoneB)]);
  const join = async () => { const link = await A.inputValue('#menu .link'); await B.goto('about:blank'); await B.load(link); await B.click('#menu .start'); await B.click('#menu .view[data-view=card] .go'); await B.waitForFunction('coop.on && !menu.mode', null, {timeout: 20000}); return link; };
  const invite = async () => { await A.click('#menu .start'); await A.evaluate(j => { coop.jump = j; }, jump); await A.click('#menu [data-do=two]'); await sleep(0.4); await A.click('#menu .view[data-view=card] .go'); await A.waitForSelector('#menu .link'); };
  return {A, B, bad, invite, join, url: `http://localhost:${P1}/${at}`, close: async () => { await A.b.close(); await B.b.close(); web.close(); }};
};
