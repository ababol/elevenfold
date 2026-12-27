// node aaa/tools/change.js BUILD OUTDIR SIZE "evening,cave,cave-night,gallery,gallery-night"     PHONE=1, CHROME=1 as in film.js
// Where the light changes: a whole evening, night and morning standing in the town (20 s), and slow walks through the two passages by day and by night (8 s). 15 pictures a second; light.txt has the mean light of each picture and uFine if there is one.
const path = require('path'), fs = require('fs'), {open} = require('../../tests/browser.js'), [, , DIR, OUT, size, list] = process.argv;
const TAKES = {evening: {jump: 'day4', len: 20, clock: [[2, 'dusk'], [8, 'night'], [14, 'day']]}, cave: {jump: 'day8', len: 8, walk: [2760, 3460]}, gallery: {jump: 'day8', len: 8, walk: [4100, 4700]}};
for (const k of ['cave', 'gallery']) TAKES[k + '-night'] = {...TAKES[k], night: true};
(async () => { const {page, bad, close} = await open(path.resolve(DIR), {size}); await page.evaluate(() => V.quality.set(0));
  for (const id of list.split(',')) { const take = TAKES[id], dir = path.join(OUT, id), n = take.len * 15, light = []; fs.mkdirSync(dir, {recursive: true});
    await page.evaluate(([take]) => { window.KEEP = 1; window.CLOCK = 1e6; seed(7); shake = 0; freeze = 0; menu.close(); state = 'ready'; reset(); state = 'play'; devJump(take.jump); window.SET = part => { clock.part = part; clock.t = 0; clock.queue = []; clock.raids = 9; };
      if (take.night) { SET('night'); clock.light = 2; } if (take.walk) p.x = take.walk[0]; views.snap = true; for (let i = 0; i < 120; i++) { p.hp = Math.max(p.hp, 3); if (take.walk) p.x = take.walk[0]; mobs = []; clock.t = 0; step(STEP); CLOCK += 1000 / 120; }
      views.snap = true; for (let i = 0; i < 16; i++) { CLOCK += 7.5; V.draw3(.0075, false); } }, [take]);
    for (let i = 0; i < n; i++) { const url = await page.evaluate(([i, n, take]) => { for (let k = 0; k < 8; k++) { const t = (i * 8 + k) / 120; seed(1e4 + i * 8 + k); for (const [at, part] of take.clock || []) if (t >= at && t < at + 1 / 120 - 1e-9) SET(part);
          if (take.walk) p.x = take.walk[0] + (take.walk[1] - take.walk[0]) * t / take.len; mobs = []; clock.t = 0; p.hp = Math.max(p.hp, 3); step(STEP); CLOCK += 1000 / 120; if (k % 4 === 3) { seed(5e5 + i * 2 + (k > 4)); V.draw3(1 / 30, false); } }
        let f = null; try { f = V.debug.fine ?? null; } catch {} return [document.getElementById('c').toDataURL('image/jpeg', .92), f, clock.light]; }, [i, n, take]);
      fs.writeFileSync(path.join(dir, String(i).padStart(4, '0') + '.jpg'), Buffer.from(url[0].split(',')[1], 'base64')); light.push(`${i} ${url[2].toFixed(2)} ${typeof url[1] === 'number' ? url[1].toFixed(3) : url[1]}`); }
    fs.writeFileSync(path.join(dir, 'light.txt'), light.join('\n')); console.log(id, n, 'pictures'); }
  console.log(bad.length ? 'ERRORS:\n' + [...new Set(bad)].join('\n').slice(0, 2500) : 'no errors'); await close(); })().catch(e => { console.error('FAILED', e.message.slice(0, 2500)); process.exit(1); });
