// Pictures of a built level to look at, and every error the page gives.   node tests/look.js build/NN OUT.jpg [scenes=day1,night2 | all | title] [seconds=1,6] [part=0 of=1] [size=640x360] [do="code run after the jump"]
// All pictures come on one sheet, four in a row, with the name of the scene and the seconds played below each.
'use strict';
const fs = require('fs'), path = require('path'), {open} = require('./browser.js'), [, , DIR, OUT, ...rest] = process.argv, a = Object.fromEntries(rest.map(x => [x.slice(0, x.indexOf('=')), x.slice(x.indexOf('=') + 1)]));
(async () => {
  const {page, bad, close} = await open(path.resolve(DIR), {size: a.size || '640x360'}); await page.evaluate(q => V.quality.set(q), +(a.quality || 3));
  const all = await page.evaluate(() => JUMPS.map(j => j.id)), ids = (!a.scenes || a.scenes === 'all' ? ['title', ...all] : a.scenes.split(',')).filter((_, i) => i % +(a.of || 1) === +(a.part || 0));
  await page.evaluate(() => { window.SHEET = []; });
  for (const id of ids) await page.evaluate(async ([id, times, code]) => {
    const snap = text => { V.draw3(0.03, id === 'title'); HUD.drawHud?.(id !== 'title'); const c = document.getElementById('c'), h = document.getElementById('hud'), o = document.createElement('canvas'); o.width = c.width; o.height = c.height + 26; const g = o.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, o.width, o.height); g.drawImage(c, 0, 0); g.drawImage(h, 0, 0, c.width, c.height); g.fillStyle = '#000'; g.font = '18px sans-serif'; g.fillText(text, 6, c.height + 19); SHEET.push(o); };
    window.CLOCK = 1e6; seed(7); shake = 0; freeze = 0; if (id === 'title') { menu.open('title'); V.draw3(0.03, true); await new Promise(r => setTimeout(r, 300)); return snap('title'); }
    menu.close(); state = 'ready'; reset(); state = 'play'; devJump(id); views.snap = true; if (code) (0, eval)(code); let t = 0;
    for (const at of times) { for (; t < at; t += STEP) { p.hp = Math.max(p.hp, 3); step(STEP); CLOCK += 1000 / 120; if (Math.floor(t / 0.5) !== Math.floor((t + STEP) / 0.5)) V.draw3(0.1, false); } for (let i = 0; i < 3; i++) { CLOCK += 30; V.draw3(0.03, false); } snap(`${id} ${at}s`); }
  }, [id, (a.seconds || '1,6').split(',').map(Number), a.do || '']).catch(e => bad.push(id + ': ' + e.message.slice(0, 400)));
  const url = await page.evaluate(n => { const w = SHEET[0].width, h = SHEET[0].height, o = document.createElement('canvas'); o.width = w * Math.min(n, SHEET.length); o.height = h * Math.ceil(SHEET.length / n); const g = o.getContext('2d'); SHEET.forEach((s, i) => g.drawImage(s, i % n * w, Math.floor(i / n) * h)); return o.toDataURL('image/jpeg', 0.85); }, +(a.row || 4));
  fs.writeFileSync(OUT, Buffer.from(url.split(',')[1], 'base64')); console.log(OUT, bad.length ? [...new Set(bad)].join('\n') : 'no errors'); await close();
})().catch(e => { console.error(e.message); process.exit(1); });
