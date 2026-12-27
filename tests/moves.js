// One move of a boss as a strip of pictures.   node tests/moves.js build/NN OUT.jpg part=1 move=idle [from=0] [to=3] [every=0.2] [size=480x270] [row=5] [quality=3] [at=-200] [near=1]
// at: where Sella stands, seen from the boss, in rules px. near=1: the camera goes closer. The moves of a level are in tests/bosses/NN-moves.js: MOVES = {name: () => {...sets the boss up...}}. shoot=1: what the file calls SHOOT happens while it runs (Sella shoots).
'use strict';
const fs = require('fs'), path = require('path'), {open} = require('./browser.js'), [, , DIR, OUT, ...rest] = process.argv, a = Object.fromEntries(rest.map(x => x.split('=')));
(async () => {
  const id = path.basename(path.resolve(DIR)), {page, bad, close} = await open(path.resolve(DIR), {size: a.size || '480x270'}); page.setDefaultTimeout(0);
  await page.evaluate(q => V.quality.set(q), +(a.quality || 3)); await page.addScriptTag({content: 'var MOVES, SHOOT = null;\n' + fs.readFileSync(path.join(__dirname, 'bosses', id + '-moves.js'), 'utf8')});
  const o = {part: +(a.part || 1), move: a.move || 'idle', from: +(a.from || 0), to: +(a.to || 3), every: +(a.every || 0.2), row: +(a.row || 5), at: +(a.at || -200), near: !!a.near, shoot: !!a.shoot};
  const got = await page.evaluate(async o => {
    if (!MOVES[o.move]) throw Error('moves: ' + Object.keys(MOVES).join(' ')); const dice = Math.random, list = []; let n = 5; const made = () => { n = n * 16807 % 2147483647; return n / 2147483647; }, draw = dt => { Math.random = made; CLOCK += dt * 1000; V.draw3(dt, false); Math.random = dice; };
    window.CLOCK = 1e6; seed(5); shake = 0; freeze = 0; menu.close(); state = 'ready'; reset(); state = 'play'; views.snap = true; devJump('boss' + o.part); mobs = []; const calls = TUNE.boss.calls; TUNE.boss.calls = [999, 999, 999];
    if (boss.mode === 'roam') { devBoss(o.part); } boss.call = 999; p.x = boss.x + o.at; const go = dt => { mobs = []; units.length = 0; p.hp = K.maxHp; step(dt); }; for (let i = 0; i < 40; i++) { boss.mode = 'idle'; boss.t = 2; for (let j = 0; j < 4; j++) go(STEP); draw(1 / 30); } // it settles first
    const snap = (at) => { const c = document.getElementById('c'), k = document.createElement('canvas'); draw(0.001); const w = o.near ? c.width * 0.62 : c.width, h = o.near ? c.height * 0.62 : c.height; k.width = c.width; k.height = c.height + 20; const g = k.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 9999, 9999); g.drawImage(c, (c.width - w) / 2, (c.height - h) * 0.75, w, h, 0, 0, c.width, c.height); g.fillStyle = '#000'; g.font = '15px sans-serif'; g.fillText(`${at.toFixed(2)}  ${boss.mode} ${(+boss.t).toFixed(2)}  part ${boss.phase}`, 5, c.height + 15); list.push(k); };
    MOVES[o.move](); let next = o.from; for (let u = 0, d = 0; u <= o.to + 1e-6; u += STEP) { if (o.shoot) SHOOT?.(u); if (u >= d) { d += 1 / 30; draw(1 / 30); } if (u >= next - 1e-6) { next += o.every; snap(u); } go(STEP); } TUNE.boss.calls = calls;
    const w = list[0].width, h = list[0].height, s = document.createElement('canvas'); s.width = w * o.row; s.height = h * Math.ceil(list.length / o.row); const g = s.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 99999, 99999); list.forEach((c, i) => g.drawImage(c, i % o.row * w, Math.floor(i / o.row) * h)); return s.toDataURL('image/jpeg', 0.86);
  }, o);
  fs.writeFileSync(OUT, Buffer.from(got.split(',')[1], 'base64')); console.log(OUT, bad.length ? [...new Set(bad)].join('\n') : 'no errors'); await close();
})().catch(e => { console.error(e.message); process.exit(1); });
