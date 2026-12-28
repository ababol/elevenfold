// What a boss sends along the ground as an attack of its own, as a strip of pictures: the griffin's wind (10), Old Barley's wave of straw (02), the White Archer's wave of leaves (11).   node tests/wind.js build/NN OUT [side=1 or -1] [far=230] [from=0] [to=3.2] [every=0.1] [size=480x270] [row=6] [quality=3] [slow=60: pictures a second]
// Seconds count from the start of the warning. Sella stands `far` px in front of it and jumps over the wind. OUT.jpg. It also says what the rules did.
'use strict';
const fs = require('fs'), path = require('path'), {open} = require('./browser.js'), [, , DIR, OUT, ...rest] = process.argv, a = Object.fromEntries(rest.map(x => x.split('=')));
(async () => {
  const {page, bad, close} = await open(path.resolve(DIR), {size: a.size || '480x270'}); page.setDefaultTimeout(0); await page.evaluate(q => V.quality.set(q), +(a.quality || 3));
  const got = await page.evaluate(o => {
    window.CLOCK = 1e6; seed(5); menu.close(); state = 'ready'; reset(); state = 'play'; views.snap = true; devJump('boss1'); held.clear(); units = []; const list = [], log = [], A = {2: ['ploughWarn', 2], 10: ['gustWarn', 2], 11: ['sweepWarn', 4]}[LEVEL.number], runs = () => [...waves, ...(typeof rolls === 'undefined' ? [] : rolls)], each_ = Math.max(1, Math.round(120 / o.slow)); let n = 0, t = -9, next = o.from, jumped = false, mode = '';
    const draw = dt => { CLOCK += dt * 1000; V.draw3(dt, false); }, go = () => { mobs = []; boss.call = 99; step(STEP); if (++n % each_ === 0) draw(each_ * STEP); };
    const snap = () => { draw(0.0001); const c = document.getElementById('c'), k = document.createElement('canvas'); k.width = c.width; k.height = c.height + 20; const g = k.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 9999, 9999); g.drawImage(c, 0, 0); g.fillStyle = '#000'; g.font = '14px sans-serif'; g.fillText(`${t.toFixed(2)}  ${boss.mode}${runs().length ? '  wave ' + Math.round(runs()[0].x - boss.x) : ''}`, 6, c.height + 15); list.push(k); };
    if (boss.mode === 'roam') { boss.lit = 1; wakeBoss(); } while (boss.mode !== 'idle') go();
    p.x = boss.x - o.side * o.far; boss.face = -o.side; if (typeof bossPages === 'function') for (const g of bossPages()) g.x = boss.x + boss.face * g.off; p.hp = K.maxHp; boss.leaf = 99; boss.bows = true; boss.t = 1.2; boss.turn = A[1]; for (let i = 0; i < 8; i++) draw(0.4);
    for (let i = 0; i < 3000 && next <= o.to + 1e-6; i++) {
      if (!jumped && runs().some(w => Math.abs(w.x - p.x) < 55)) { jumped = true; press('KeyW'); held.add('KeyW'); }
      go(); if (boss.mode === A[0] && t < 0) t = 0; else if (t >= 0) t += STEP; if (boss.mode !== mode) { mode = boss.mode; log.push(`${Math.max(0, t).toFixed(2)} ${mode}`); } if (t >= next - 1e-6) { next += o.every; snap(); }
    }
    log.push('hearts lost ' + (K.maxHp - p.hp)); if (!list.length) return null; const w = list[0].width, h = list[0].height, s = document.createElement('canvas'); s.width = w * o.row; s.height = h * Math.ceil(list.length / o.row); const g = s.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 99999, 99999); list.forEach((k, i) => g.drawImage(k, i % o.row * w, Math.floor(i / o.row) * h)); return {url: s.toDataURL('image/jpeg', 0.88), log};
  }, {side: +(a.side || 1), far: +(a.far || 230), from: +(a.from || 0), to: +(a.to || 3.2), every: +(a.every || 0.1), row: +(a.row || 6), slow: +(a.slow || 60)});
  if (!got) bad.push('the wave never came'); else { fs.writeFileSync(`${OUT}.jpg`, Buffer.from(got.url.split(',')[1], 'base64')); console.log(`${OUT}.jpg   ${got.log.join(', ')}`); }
  console.log(bad.length ? [...new Set(bad)].join('\n') : 'no errors'); await close();
})().catch(e => { console.error(e.message); process.exit(1); });
