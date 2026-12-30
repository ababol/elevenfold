// The Eye's beam on the elite of the red moon: does it choose the elite, hold on to it and take the right amount of its life?   node tests/eye-elite.js build/NN [OUT] [from=0] [to=9] [every=0.4] [size=640x300] [row=5] [hour=night|day] [dist=330]
// One small monster stands between them and one beside the elite, no soldiers. With OUT also a strip of pictures: below each one the seconds since the beam was paid, what the Eye does, how far the beam is and the elite's life.
'use strict';
const fs = require('fs'), path = require('path'), {open} = require('./browser.js'), [, , DIR, ...rest] = process.argv, OUT = rest[0] && !rest[0].includes('=') ? rest.shift() : null, a = Object.fromEntries(rest.map(x => x.split('=')));
(async () => {
  const {page, bad, close} = await open(path.resolve(DIR), {size: a.size || '640x300'}); page.setDefaultTimeout(0);
  const got = await page.evaluate(async o => {
    V.quality.set(2); window.CLOCK = 1e6; const list = []; let failed = 0; const said = [], ok = (what, good, more = '') => { said.push(`${good ? 'ok  ' : 'BAD '} ${what} ${more}`); if (!good) failed++; };
    const ready = () => {
      seed(7); menu.close(); devJump('red'); clock.red = clock.turn = null; clock.queue = []; clock.due = []; clock.raids = 9; units = []; mobs = []; shots = []; if (o.hour === 'night') { clock.part = 'night'; clock.t = 5; clock.light = 2; clock.bloody = {x: rifts[0].x}; } else { clock.part = 'day'; clock.t = 5; clock.light = 0; }
      Object.assign(orb, {x: front(1), mode: 'idle', t: 5, on: null, last: null, lit: 0}); p.x = orb.x + EYE.stand; p.y = standAt(p.x, p); p.face = 1; p.hp = K.maxHp; run.coins = 40; cam = p.x - VIEW.w / 2; views.snap = true;
    };
    const elite = dist => { const x = orb.x + dist; spawnMob('elite', x, {elite: true, wave: true, awake: true, mode: 'walk', t: 0, wait: 3, hp: 40, max: 40}); return eliteNow(); };
    const small = () => { spawnMob(LETTER[[...wild()][0]], orb.x + 150, {awake: true, wave: true}); return mobs.at(-1); };
    // 1: the numbers
    ready(); let m = elite(o.dist), s = small(); ok('it wants the elite, not the nearer one', orbGoal() === 'elite', orbGoal()); const spot = spots().find(q => /^The Eye/.test(q.label)); ok('it can be paid', !!spot); (spot?.act || (() => {}))(); s.hp = s.max = 5; const by = small(); by.hp = by.max = 5;
    let knocks = [], t = 0, fired = null; for (; t < 14 && orb.mode !== 'spent'; t += STEP) { p.safe = 9; s.x = orb.x + (m.x > orb.x + 220 ? 60 : 420); by.x = m.x + 20; by.y = m.y; const was = m.hp; step(STEP); units = []; if (orb.mode === 'fire') fired ??= orb.on; if (m.hp < was) knocks.push(+(was - m.hp).toFixed(2)); }
    ok('the beam is for it', fired === 'elite', fired); ok('four knocks', knocks.length === EYE.knocks.length, knocks.join(' ')); ok('the hide does not count', knocks.every(k => Math.abs(k - EYE.elite) < 1e-6)); ok('one that is far from it keeps its life', s.hp === 5, s.hp); ok('one beside it is struck once', by.hp === 5 - EYE.dmg, by.hp); ok('it ends and recharges', orb.mode === 'spent' && orb.last === 'elite', `after ${t.toFixed(1)} s`);
    for (let r = 0; r < EYE.rest + 1; r += STEP) { p.safe = 9; step(STEP); units = []; if (orb.mode === 'idle') break; } ok('ready again', orb.mode === 'idle', orb.mode);
    // 2: it comes into reach while the Eye charges for others; 3: it falls while the Eye charges, or burns
    ready(); m = elite(EYE.reach + 20); s = small(); ok('out of reach: the others', orbGoal() === 'foe', orbGoal()); orb.on = 'foe'; orbTurn('charge'); m.x = orb.x + 300; while (orb.mode === 'charge') step(STEP); ok('it came into reach: the beam is for it', orb.on === 'elite', orb.on);
    ready(); m = elite(300); orb.on = 'elite'; orbTurn('charge'); for (let i = 0; i < 20; i++) step(STEP); mobs = []; while (orb.mode === 'charge') step(STEP); ok('gone before the beam: no boss is woken', orb.on !== 'boss' && orb.on !== 'elite', orb.on);
    ready(); m = elite(300); m.hp = 1.5; orb.on = 'elite'; orbTurn('charge'); while (orb.mode === 'charge') step(STEP); while (orb.mode === 'fire') step(STEP); ok('beaten by the beam: it stops', m.dead && orb.mode === 'spent' && downedElites.length === 1);
    // the pictures
    if (o.film) {
      const draw = dt => { CLOCK += dt * 1000; V.draw3(dt, false); }, snap = t => { draw(0.001); const c = document.getElementById('c'), k = document.createElement('canvas'); k.width = c.width; k.height = c.height + 22; const g = k.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 9999, 9999); g.drawImage(c, 0, 0); g.fillStyle = '#000'; g.font = '15px sans-serif'; g.fillText(`${t.toFixed(2)}  eye ${orb.mode} ${orb.t.toFixed(2)}  lit ${orb.lit.toFixed(2)}  elite ${m.mode} ${m.hp.toFixed(1)}`, 5, c.height + 16); list.push(k); };
      ready(); m = elite(o.dist); small(); for (let i = 0; i < 120; i++) { V.draw3(0.02, false); if (i % 20 === 0) await new Promise(r => setTimeout(r, 200)); } orb.on = 'elite'; orbTurn('charge'); let due = o.from, pic = 0;
      for (let t = 0; t <= o.to + 1e-6; t += STEP) { if (t >= pic) { pic += o.from > t + 0.6 ? 0.2 : 1 / o.fps; draw(1 / o.fps); } if (t >= due - 1e-6) { due += o.every; snap(t); } p.safe = 9; p.hp = K.maxHp; step(STEP); units = []; }
    }
    if (!list.length) return {said, failed}; const w = list[0].width, h = list[0].height, c = document.createElement('canvas'); c.width = w * o.row; c.height = h * Math.ceil(list.length / o.row); const g = c.getContext('2d'); list.forEach((k, i) => g.drawImage(k, i % o.row * w, Math.floor(i / o.row) * h)); return {said, failed, url: c.toDataURL('image/jpeg', 0.88)};
  }, {film: !!OUT, from: +(a.from ?? 0), to: +(a.to ?? 9), every: +(a.every ?? 0.4), row: +(a.row || 5), hour: a.hour || 'night', dist: +(a.dist || 330), fps: +(a.fps || 20)});
  if (got.url) fs.writeFileSync(OUT.replace(/\.jpg$/, '') + '.jpg', Buffer.from(got.url.split(',')[1], 'base64')); console.log(path.basename(path.resolve(DIR))); console.log(got.said.join('\n')); if (bad.length) console.log([...new Set(bad)].join('\n')); await close(); process.exit(got.failed || bad.length ? 1 : 0);
})().catch(e => { console.error(e.message); process.exit(1); });
