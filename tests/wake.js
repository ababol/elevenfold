// How the Eye wakes the boss, as a strip of pictures.   node tests/wake.js build/NN OUT [from=0] [to=10] [every=0.4] [size=640x300] [row=5] [quality=2] [fps=5] [break=T] [night=1]
// Everything is won but the boss: the last wall stands, every portal is closed, she stands beside the last wall and has just paid. 0 = the beam begins to charge. The words below a picture: seconds, what the Eye does, how awake the boss is (boss.lit), its mode and clock.
// close=1: the camera of the test stands on the boss instead of where the game puts it. break=T: at T seconds the run is started again; the last picture must look like the first one before the beam. night=1: at night, as it is once every portal is closed.
'use strict';
const fs = require('fs'), path = require('path'), {open} = require('./browser.js'), [, , DIR, OUT, ...rest] = process.argv, a = Object.fromEntries(rest.map(x => x.split('=')));
(async () => {
  const id = path.basename(path.resolve(DIR)), {page, bad, close} = await open(path.resolve(DIR), {size: a.size || '640x300'}); page.setDefaultTimeout(0);
  const o = {from: +(a.from ?? 0), to: +(a.to ?? 10), every: +(a.every ?? 0.4), row: +(a.row || 5), quality: +(a.quality || 2), close: !!a.close, cut: +(a.break || 0), night: !!+(a.night || 0), smooth: 1 / (a.fps || 5)};
  const got = await page.evaluate(o => {
    V.quality.set(o.quality); window.CLOCK = 1e6; const list = [];
    const ready = () => { seed(7); menu.close(); devJump('day8'); for (const r of rifts) { r.open = false; r.hp = 0; } DEV_TOWNS.push({...DEV_TOWNS[5], lines: LINES.length}); devTown(DEV_TOWNS.pop()); mobs = []; units = units.filter(u => !u.follow); clock.t = 6; clock.wave = 0; if (o.night) Object.assign(clock, {part: 'night', t: 1, light: 2, queue: []}); if (o.night) LEVEL.jumped?.(); orb.x = front(1); orb.mode = 'idle'; orb.t = 5; p.x = orb.x + EYE.stand; p.y = standAt(p.x, p); p.face = 1; run.coins = 40; cam = p.x - VIEW.w / 2; views.snap = true; for (let i = 0; i < 30; i++) { step(STEP); mobs = []; } };
    const draw = dt => { CLOCK += dt * 1000; if (o.close) { const was = p.x; V.draw3(dt, false); } else V.draw3(dt, false); };
    const snap = t => { draw(0.001); const c = document.getElementById('c'), k = document.createElement('canvas'); k.width = c.width; k.height = c.height + 22; const g = k.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 9999, 9999); g.drawImage(c, 0, 0); g.fillStyle = '#000'; g.font = '15px sans-serif'; g.fillText(`${t.toFixed(2)}  eye ${orb.mode} ${orb.t.toFixed(1)}  lit ${(boss.lit || 0).toFixed(2)}  boss ${boss.mode} ${(+boss.t).toFixed(2)}`, 5, c.height + 16); list.push(k); };
    ready(); for (let i = 0; i < 28; i++) V.draw3(0.05, false); const goal = orbGoal(), facts = {goal, eye: orb.x, reach: EYE.reach, boss: boss.x, half: GOLEM.half}; if (goal !== 'boss') return {facts}; orb.on = 'boss'; orbTurn('charge');
    let due = o.from, pic = 0, woke = null; for (let t = 0; t <= o.to + 1e-6; t += STEP) {
      if (t >= pic) { pic += o.from > t + 0.6 ? 0.4 : o.smooth; draw(Math.min(0.1, o.smooth)); } if (t >= due - 1e-6) { due += o.every; snap(t); }
      p.hp = K.maxHp; mobs = []; step(STEP); if (woke === null && boss.mode !== 'roam') woke = t; if (o.cut && t >= o.cut) { ready(); for (let i = 0; i < 10; i++) draw(0.1); snap(0); break; }
    }
    const w = list[0].width, h = list[0].height, s = document.createElement('canvas'); s.width = w * o.row; s.height = h * Math.ceil(list.length / o.row); const g = s.getContext('2d'); list.forEach((c, i) => g.drawImage(c, i % o.row * w, Math.floor(i / o.row) * h)); return {facts, woke, url: s.toDataURL('image/jpeg', 0.85)};
  }, o);
  if (got.url) fs.writeFileSync(`${OUT}.jpg`, Buffer.from(got.url.split(',')[1], 'base64')); delete got.url; console.log(id, JSON.stringify(got), bad.length ? [...new Set(bad)].join('\n') : 'no errors'); await close();
})().catch(e => { console.error(e.message); process.exit(1); });
