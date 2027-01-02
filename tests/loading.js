// Opens a built level over a bad connection.   node tests/loading.js build/01 [only=halfway]
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'); let pw; for (const at of [process.env.PW, 'playwright', '/opt/node22/lib/node_modules/playwright', '/opt/node-tools/node_modules/playwright']) try { pw ||= at && require(at); } catch {}
const [dir, ...rest] = process.argv.slice(2), {only} = Object.fromEntries(rest.map(a => a.split('='))), TYPE = {js: 'text/javascript', html: 'text/html', css: 'text/css', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', json: 'application/json'};
const loose = f => /\.(glb|json|webp|jpg|png)$/.test(f);
const RULES = /^rules\/(all-1|game)\.js$/; // a build packs the rules into one file
// what the server does with the n-th request for a file: 'stop' sends a script that ends with an error, 'cut' closes the line at once, 'half' in the middle of the file, 'still' never answers, 503 says it is busy, 404 that it isn't there
const CASES = {
  'nothing lost': {how: () => 0, starts: true},
  'every file cut twice': {how: (f, n) => loose(f) && n <= 2 && 'cut', starts: true},
  'every file cut halfway': {how: (f, n) => loose(f) && n <= 1 && 'half', starts: true},
  'a busy server': {how: (f, n) => loose(f) && n <= 1 && 503, starts: true},
  'a file that stands still': {how: (f, n) => f === 'people/sella.glb' && n <= 1 && 'still', starts: true},
  'a script of the rules lost': {how: (f, n) => RULES.test(f) && n <= 1 && 'half', starts: true, opened: 2},
  'a module lost': {how: (f, n) => f === 'view/view.js' && n <= 1 && 'half', starts: true, opened: 2},
  'the game itself stops once': {how: (f, n) => f === 'view/view.js' && n <= 1 && 'stop', starts: true, opened: 2}, // as on an iPhone whose graphics process ends just then
  'the game itself stops every time': {how: f => f === 'view/view.js' && 'stop', starts: false, opened: 3},
  'a style lost': {how: (f, n) => f === 'menu.css' && n <= 1 && 'half', starts: true, opened: 2},
  'a script lost for ever': {how: f => RULES.test(f) && 'cut', starts: false, opened: 3},
  'the high plants lost for ever': {how: f => /^tex\/(grass|meadow)\.webp$/.test(f) && 'cut', starts: true}, // the floor without them
  'the connection gone, then back': {how: (f, n, back) => !back && f.endsWith('.glb') && 'cut', starts: false, back: true},
};
(async () => {
  const b = await pw.chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']}); let wrong = 0;
  for (const [name, k] of Object.entries(CASES)) {
    if (only && !name.includes(only)) continue; const asked = new Map(); let opened = 0, back = false, most = 0;
    const web = http.createServer((q, r) => {
      const f = decodeURIComponent(q.url.split('?')[0]).slice(1) || 'index.html', n = (asked.get(f) || 0) + 1, how = k.how(f, n, back); asked.set(f, n); most = Math.max(most, n); if (f === 'index.html') opened++;
      if (how === 'cut') return q.socket.destroy(); if (how === 'still') return; if (how === 'stop') { r.writeHead(200, {'content-type': TYPE.js, 'cache-control': 'no-store'}); return r.end('await 0; throw Error("stopped for the test");'); } if (how === 503) { r.writeHead(503); return r.end(); }
      fs.readFile(path.join(dir, f), (e, d) => { r.writeHead(e ? 404 : 200, {'content-type': TYPE[f.split('.').pop()] || 'application/octet-stream', 'cache-control': 'no-store', ...e ? {} : {'content-length': d.length}}); if (how === 'half' && !e) return r.write(d.subarray(0, d.length >> 1), () => setTimeout(() => q.socket.destroy(), 20)); r.end(e ? '' : d); });
    }).listen(0); await new Promise(ok => web.once('listening', ok));
    const p = await b.newPage({viewport: {width: 640, height: 360}}), from = Date.now(), url = `http://localhost:${web.address().port}/#join=abcdef123`; let note = '';
    await p.route('**/fonts.g*/**', r => r.abort()); await p.addInitScript(() => { window.KEEP = true; }); await p.goto(url).catch(() => {});
    const begun = () => p.waitForFunction('window.menu?.mode === "title" && !document.getElementById("wait")', null, {timeout: 120000}), said = () => p.waitForSelector('#again', {timeout: 120000});
    try {
      if (k.starts) await begun(); else { await said(); note = await p.textContent('#wait [role=alert]'); if (process.env.SHOT) await p.screenshot({path: process.env.SHOT}); if (k.back) { back = true; await p.click('#again'); await begun(); note += ' Then it started.'; } }
      if (k.opened && opened !== k.opened) throw Error(`opened ${opened} times, not ${k.opened}`); if (!p.url().endsWith('#join=abcdef123')) throw Error('the invitation got lost');
      console.log('ok   ', name, `${((Date.now() - from) / 1000).toFixed(1)} s, opened ${opened}, one file asked for at most ${most} times.`, note);
    } catch (e) { wrong++; console.log('WRONG', name, e.message.slice(0, 200), await p.textContent('#wait').catch(() => '')); }
    await p.close(); web.closeAllConnections(); web.close();
  }
  await b.close(); console.log(wrong ? `${wrong} WRONG` : 'LOADING WORKS'); process.exit(wrong ? 1 : 0);
})();
