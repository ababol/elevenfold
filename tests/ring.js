// Level 12: an arrow in a ring of light leaves it after its second blow. Checks the rule, and takes a strip of pictures of the breaking.   node tests/ring.js build/12 OUT.jpg [from=-0.1] [to=1.1] [every=0.1] [size=640x360] [row=4] [quality=3] [at=low|side|high|two] [zoom=1] [film=FOLDER] [fps=60] [rules=0]
// 0 = the second blow. at: where on the ring it lands; two: a second arrow keeps circling in the same ring. zoom=1: only the part round the ring, twice as large. film=: every picture as a numbered file, for ffmpeg. rules=0: only the pictures; without OUT only the rule.
'use strict';
const fs = require('fs'), path = require('path'), {open} = require('./browser.js'), [, , DIR, OUT, ...rest] = process.argv, a = Object.fromEntries(rest.map(x => x.split('=')));
(async () => {
  const {page, bad, close} = await open(path.resolve(DIR), {size: a.size || '640x360'}); page.setDefaultTimeout(0);
  // The scene: a road by night without anyone, one ring, one arrow shot into it. hitAt: the angle on the ring where a monster stands in its way.
  await page.evaluate(q => {
    V.quality.set(q); window.CLOCK = 1e6; window.AT = {low: Math.PI / 2, side: 0.35, high: -Math.PI / 2 + 0.3, two: Math.PI / 2};
    window.scene12 = (where = 'low', kind = 'mantis') => {
      seed(7); menu.close(); devJump('ring'); for (const r of rifts) { r.open = false; r.hp = 0; } mobs = []; beasts = []; units = []; folk = []; shake = 0; freeze = 0; views.snap = true; const g = rings.find(g => g.x === 3080); p.x = g.x - 150; p.y = standAt(p.x, p); p.face = 1; arrows = []; p.cooldown = 0; p.arrows = K.quiver; shoot({x: 1, y: 0});
      for (let i = 0; i < 400 && arrows[0]?.mode !== 'orbit'; i++) step(STEP); const a = arrows[0]; if (where === 'two') { p.cooldown = 0; for (let i = 0; i < 20; i++) step(STEP); shoot({x: 1, y: 0}); for (let i = 0; i < 400 && arrows[1]?.mode !== 'orbit'; i++) step(STEP); }
      p.x = g.x - 100; p.y = standAt(p.x, p); for (let i = 0; i < 120; i++) step(STEP); mobs = []; return {g, a};
    };
    // One blow: a monster put right where the arrow is, taken away again afterwards.
    window.blow = (a, kind = 'beetle') => { const n = a.left; spawnMob(kind, a.x, {awake: true}); const m = mobs.at(-1); m.hp = m.max = 99; m.y = a.y + 10; m.mode = 'stun'; m.t = 9; a.seen.delete(m); LEVEL.arrow(a, STEP); mobs = mobs.filter(o => o !== m); return n - a.left; };
    window.until = (a, at) => { const d = () => Math.abs(Math.atan2(Math.sin(a.at - at), Math.cos(a.at - at))); for (let i = 0; i < 400 && d() > 0.06; i++) step(STEP); };
  }, +(a.quality || 3));
  /* ---------- the rule ---------- */
  const facts = a.rules === '0' ? [] : await page.evaluate(() => {
    const out = [], ok = (what, yes, more = '') => out.push(`${yes ? 'ok  ' : 'FAIL'} ${what} ${more}`), all = () => p.arrows + arrows.filter(a => !a.gone && !a.ghost).length;
    for (const where of ['low', 'side', 'high']) {
      const {g, a} = scene12(where), had = all(); until(a, AT[where]); ok(`${where}: first blow counts`, blow(a) === 1); ok('  and it stays in the ring', a.mode === 'orbit'); for (let i = 0; i < 60; i++) step(STEP); until(a, AT[where]); blow(a); ok('  second blow: it breaks out', a.mode === 'break', a.mode); ok('  the ring is free again', ((() => { for (let i = 0; i < 12; i++) step(STEP); })(), !g.on.includes(a)));
      const from = a.x; let t = 0, low = -1e9, far = 0; while (a.mode !== 'stuck' && t < 4) { step(STEP); t += STEP; low = Math.max(low, a.y - standAt(a.x)); far = Math.max(far, Math.abs(a.x - g.x)); if (arrows.every(o => o !== a)) break; }
      ok('  it lands on the road and waits there', a.mode === 'stuck' && !a.gone, `after ${t.toFixed(2)} s, ${Math.round(a.x - g.x)} px from the middle of the ring`); ok('  never under the road', low < 3, low.toFixed(1)); ok('  not back in a ring', !rings.some(g => g.on.includes(a)));
      const n = p.arrows; p.x = a.x; p.y = a.y; p.vy = 0; for (let i = 0; i < 60; i++) step(STEP); ok('  she picks it up', p.arrows === n + 1 && all() === had, `${all()} of ${had}`); ok('  the ring has healed', g.cracks.length === 0 || (() => { for (let i = 0; i < 240; i++) step(STEP); return !g.cracks.length; })());
    }
    { const {a} = scene12(); blow(a); for (let i = 0; i < 60; i++) step(STEP); blow(a); for (let i = 0; i < 120 * 23; i++) { p.hp = 9; mobs = []; step(STEP); } ok('left lying, it flies back to her', p.arrows === K.quiver, `${p.arrows} of ${K.quiver}`); }
    { const {g, a} = scene12('two'), b = arrows[1]; blow(a); for (let i = 0; i < 60; i++) step(STEP); blow(a); for (let i = 0; i < 60; i++) step(STEP); ok('the second arrow keeps circling', b.mode === 'orbit' && g.on.includes(b) && g.on.length === 1); shoot({x: 1, y: 0}); for (let i = 0; i < 120; i++) step(STEP); ok('and the ring takes a new one', g.on.length === 2, g.on.length); }
    { const {a} = scene12(); let t = 0; const had = all(); a.age = 0; while (a.mode === 'orbit' && t < 60) { p.hp = 9; mobs = []; step(STEP); t += STEP; } ok('without a hit it drops out after 15 s', Math.abs(t - 15) < 0.1, `${t.toFixed(2)} s, ${a.mode}`); for (let i = 0; i < 240; i++) { mobs = []; step(STEP); } ok('  it lies on the road or is back with her', (a.mode === 'stuck' || a.gone) && all() === had, `${a.gone ? 'back' : a.mode}, ${all()} of ${had}`); }
    return out;
  });
  console.log(facts.join('\n'));
  /* ---------- the pictures ---------- */
  if (OUT) {
    const o = {from: +(a.from ?? -0.1), to: +(a.to ?? 1.1), every: +(a.every ?? 0.1), row: +(a.row || 4), at: a.at || 'low', zoom: !!+(a.zoom || 0), film: !!a.film, fps: +(a.fps || 60)};
    if (a.film) fs.mkdirSync(a.film, {recursive: true}); let n = 0; await page.exposeFunction('keep', url => fs.writeFileSync(path.join(a.film, String(n++).padStart(5, '0') + '.jpg'), Buffer.from(url.split(',')[1], 'base64')));
    const url = await page.evaluate(async o => {
      const {g, a} = scene12(o.at), list = [], draw = dt => { CLOCK += dt * 1000; V.draw3(dt, false); }; for (let i = 0; i < 25; i++) draw(0.1); /* the first pictures are milky */ blow(a); for (let i = 0; i < 40; i++) { step(STEP); if (i % 4 === 0) draw(4 * STEP); } until(a, AT[o.at] - a.turn * 9 * Math.max(0.02, -o.from)); 
      const c = document.getElementById('c'), snap = t => { const k = document.createElement('canvas'), z = o.zoom ? 0.5 : 1; k.width = c.width; k.height = c.height + 20; const x = k.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 9999, 9999); const w = c.width * z, h = c.height * z, sx = o.zoom ? c.width * 0.36 : 0, sy = o.zoom ? c.height * 0.24 : 0; x.drawImage(c, sx, sy, w, h, 0, 0, c.width, c.height); x.fillStyle = '#000'; x.font = '15px sans-serif'; x.fillText(`${t.toFixed(2)} s  ${a.gone ? 'gone' : a.mode} ${Math.round(a.x - g.x)}, ${Math.round(a.y)}`, 5, c.height + 15); list.push(k); };
      let t = o.from, due = o.from, pic = o.from, hit = false; const step1 = o.film ? 1 / o.fps : Math.min(o.every, 1 / 30);
      for (; t <= o.to + 1e-6; t += STEP) { if (!hit && t >= 0) { hit = true; blow(a); } if (t >= pic - 1e-6) { pic += step1; draw(step1); if (o.film) await keep(c.toDataURL('image/jpeg', 0.92)); if (t >= due - 1e-6) { due += o.every; if (!o.film) snap(t); } } p.hp = 9; step(STEP); }
      if (o.film) return ''; const w = list[0].width, h = list[0].height, s = document.createElement('canvas'); s.width = w * o.row; s.height = h * Math.ceil(list.length / o.row); const x = s.getContext('2d'); list.forEach((k, i) => x.drawImage(k, i % o.row * w, Math.floor(i / o.row) * h)); return s.toDataURL('image/jpeg', 0.88);
    }, o);
    if (url) fs.writeFileSync(OUT, Buffer.from(url.split(',')[1], 'base64'));
  }
  console.log(bad.length ? [...new Set(bad)].join('\n') : 'no errors'); await close(); if (bad.length || facts.some(f => f.startsWith('FAIL'))) process.exitCode = 1;
})().catch(e => { console.error(e.message); process.exit(1); });
