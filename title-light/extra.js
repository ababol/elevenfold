// node extra.js speed OLD NEW            time of a title picture and drawing orders, old and new in turns, computer and PHONE path
// node extra.js leave BUILD OUT.jpg [SIZE]   every 0.15 s from just before Play until the level stands there
'use strict';
const fs = require('fs'), path = require('path'), [, , what, A, B, size = '1280x720'] = process.argv, repo = process.env.REPO || path.join(__dirname, 'repo'), {open} = require(repo + '/tests/browser.js');
const hook = `window.KEEP=true;window.JOINED=[1];window.ORDERS=0;for(const k of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){const f=WebGL2RenderingContext.prototype[k];WebGL2RenderingContext.prototype[k]=function(...a){if(window.SKIP)return;ORDERS++;f.apply(this,a)}}`;
const begin = page => page.evaluate(() => { window.CLOCK = 1e6; window.SONG = null; window.menuBeat = () => SONG === null ? null : SONG * 1.5 % 192; menu.mode === 'title' || menu.open('title'); V.quality.set(3); });
const run = (page, s) => page.evaluate(s => { const n = Math.round(s * 60); for (let i = 0; i < n; i++) { SKIP = i < n - 6; if (SONG !== null) SONG += 1 / 60; CLOCK += 1000 / 60; V.draw3(1 / 60, true); } SKIP = false; }, s);
const start = async page => { await begin(page); await run(page, 0.3); await page.evaluate(() => { SONG = 0; V.titleOn('begin'); }); await run(page, 30); };
const some = (page, n) => page.evaluate(n => { const c = document.getElementById('c'), g = c.getContext('webgl2'), px = new Uint8Array(4), t = [], o = []; for (let i = 0; i < n; i++) { ORDERS = 0; SONG += 1 / 60; CLOCK += 1000 / 60; const s = REAL(); V.draw3(1 / 60, true); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); t.push(REAL() - s); o.push(ORDERS); } return {t, o}; }, n);
const mid = a => a.sort((x, y) => x - y)[a.length >> 1], mean = a => a.reduce((x, y) => x + y, 0) / a.length;
(async () => {
  if (what === 'speed') for (const phone of ['0', '1']) {
    process.env.PHONE = phone; const two = []; for (const d of [A, B]) { const p = await open(path.resolve(d), {size: phone === '1' ? '390x844' : '1280x720', before: 'window.REAL=()=>Performance.prototype.now.call(performance);' + hook}); await start(p.page); two.push(p); }
    const got = [{t: [], o: []}, {t: [], o: []}]; for (const p of two) await some(p.page, 12); for (let i = 0; i < 6; i++) for (const k of i % 2 ? [1, 0] : [0, 1]) { const r = await some(two[k].page, 12); got[k].t.push(...r.t); got[k].o.push(...r.o); }
    const [o, n] = got.map(g => ({ms: mid(g.t), orders: mean(g.o)})); console.log(`${phone === '1' ? 'phone' : 'computer'}: ${o.ms.toFixed(1)} -> ${n.ms.toFixed(1)} ms (${((n.ms / o.ms - 1) * 100).toFixed(0)} %), drawing orders ${o.orders.toFixed(0)} -> ${n.orders.toFixed(0)}`); for (const p of two) await p.close();
  } else {
    const {page, bad, close} = await open(path.resolve(A), {size, before: 'window.REAL=()=>Performance.prototype.now.call(performance);' + hook}), pics = []; await start(page);
    const shot = async name => pics.push([name, await page.evaluate(() => document.getElementById('c').toDataURL('image/jpeg', 0.85))]);
    await shot('before'); await page.evaluate(() => V.titleOn('play')); for (let i = 1; i <= 16; i++) { await page.evaluate(() => { for (let k = 0; k < 9; k++) { SKIP = k < 8; CLOCK += 1000 / 60; V.draw3(1 / 60, true); } SKIP = false; }); await shot((i * 0.15).toFixed(2) + ' s'); }
    await page.evaluate(() => { menu.close(); state = 'ready'; reset(); state = 'play'; views.snap = true; for (let i = 0; i < 12; i++) { CLOCK += 1000 / 60; V.draw3(1 / 60, false); } }); await shot('level, first'); await page.evaluate(() => { for (let i = 0; i < 40; i++) { CLOCK += 1000 / 60; V.draw3(1 / 60, false); } }); await shot('level, later');
    const url = await page.evaluate(async pics => { const all = await Promise.all(pics.map(async ([, d]) => { const i = new Image(); i.src = d; await i.decode(); return i; })), w = 480, h = Math.round(480 * all[0].height / all[0].width), o = document.createElement('canvas'); o.width = w * 4; o.height = h * Math.ceil(all.length / 4); const g = o.getContext('2d'); g.font = '18px sans-serif'; all.forEach((p, i) => { g.drawImage(p, i % 4 * w, (i >> 2) * h, w, h); g.fillStyle = '#f33'; g.fillText(pics[i][0], i % 4 * w + 8, (i >> 2) * h + 20); }); return o.toDataURL('image/jpeg', 0.88); }, pics);
    fs.writeFileSync(B, Buffer.from(url.split(',')[1], 'base64')); console.log(pics.length, 'pictures in', B, bad.length ? [...new Set(bad)].join('\n') : 'no errors'); await close();
  }
})().catch(e => { console.error('stopped:', e.message.slice(0, 600)); process.exit(1); });
