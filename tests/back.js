// How the White Archer's own arrow comes back to her and stuns her, as a strip of pictures.   node tests/back.js build/11 OUT [part=1] [side=1 or -1] [far=300] [from=0] [to=2.4] [every=0.1] [size=480x270] [row=6] [quality=3]
// Seconds count from the moment the two arrows meet. OUT.jpg. It also says what the rules did: when it hit her, how long she was stunned.
'use strict';
const fs = require('fs'), path = require('path'), {open} = require('./browser.js'), [, , DIR, OUT, ...rest] = process.argv, a = Object.fromEntries(rest.map(x => x.split('=')));
(async () => {
  const {page, bad, close} = await open(path.resolve(DIR), {size: a.size || '480x270'}); page.setDefaultTimeout(0); await page.evaluate(q => V.quality.set(q), +(a.quality || 3));
  const got = await page.evaluate(o => {
    window.CLOCK = 1e6; seed(5); menu.close(); state = 'ready'; reset(); state = 'play'; views.snap = true; devJump('boss' + o.part); held.clear(); const list = [], log = []; let n = 0, met = null, t = -9, next = o.from, last = '';
    const draw = dt => { CLOCK += dt * 1000; V.draw3(dt, false); }, go = () => { p.hp = K.maxHp; for (const m of mobs) m.dead = true; mobs = []; step(STEP); if (++n % 4 === 0) draw(4 * STEP); };
    const snap = () => { draw(0.0001); const c = document.getElementById('c'), k = document.createElement('canvas'); k.width = c.width; k.height = c.height + 20; const g = k.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 9999, 9999); g.drawImage(c, 0, 0); g.fillStyle = '#000'; g.font = '14px sans-serif'; g.fillText(`${t.toFixed(2)}  ${boss.mode} ${(boss.long - boss.t).toFixed(2)}${back ? '  back ' + back.t.toFixed(2) + ' of ' + back.long.toFixed(2) : ''}`, 5, c.height + 15); list.push(k); };
    if (boss.mode === 'roam') { boss.lit = 1; wakeBoss(); } while (boss.mode !== 'idle') go();
    for (let i = 0; i < 12000; i++) { // she stands still and her arrow is met half way
      if (met === null) { p.x = boss.x + o.side * o.far; p.vx = 0; p.dodge = 0; if (boss.mode === 'idle') { boss.turn = 0; boss.call = 9; boss.fled = true; } const s = shots.find(s => s.big); if (s && Math.abs(s.x - p.x) < Math.max(90, o.far * 0.4)) { const v = 400, w = s.a + Math.PI; arrows.push({x: s.x + Math.cos(s.a) * 40, y: s.y + Math.sin(s.a) * 40, vx: Math.cos(w) * v, vy: Math.sin(w) * v, a: w, age: 0.1, mode: 'fly', ghost: true}); } }
      const was = boss.mode; go(); if (met === null && back) { met = 0; t = 0; } else if (met !== null) t += STEP; if (met !== null && boss.mode !== was) log.push(`${t.toFixed(2)} ${boss.mode}`); if (met !== null && t >= next - 1e-6) { next += o.every; snap(); } if (t > o.to) break;
    }
    if (!list.length) return null; const w = list[0].width, h = list[0].height, s = document.createElement('canvas'); s.width = w * o.row; s.height = h * Math.ceil(list.length / o.row); const g = s.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 99999, 99999); list.forEach((c, i) => g.drawImage(c, i % o.row * w, Math.floor(i / o.row) * h)); return {url: s.toDataURL('image/jpeg', 0.86), log};
  }, {part: +(a.part || 1), side: +(a.side || 1), far: +(a.far || 300), from: +(a.from || 0), to: +(a.to || 2.4), every: +(a.every || 0.1), row: +(a.row || 6)});
  if (!got) bad.push('her arrow was never met'); else { fs.writeFileSync(`${OUT}.jpg`, Buffer.from(got.url.split(',')[1], 'base64')); console.log(`${OUT}.jpg   ${got.log.join(', ')}`); }
  console.log(bad.length ? [...new Set(bad)].join('\n') : 'no errors'); await close();
})().catch(e => { console.error(e.message); process.exit(1); });
