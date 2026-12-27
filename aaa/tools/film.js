// node aaa/tools/film.js BUILD OUTDIR SIZE "day4,winter" [EVERY]     PHONE=1: as a phone draws it. CHROME=1: the real graphics card
// Short films of the same moments for every build: same clock, same random numbers, same keys. 30 pictures a second. EVERY=20 draws only each 20th picture, to look at the takes.
// Random numbers start again before every step and every drawing, so a view that uses more of them cannot change what happens.
const path = require('path'), fs = require('fs'), {open} = require('../../tests/browser.js'), [, , DIR, OUT, size, scenes, every = '1'] = process.argv;
// wait: seconds before the film; len: its length; at: what Sella does, [second, key, held for]
const run = (len, ...at) => ({wait: 1, len, at: [[0, 'KeyD', len], ...at]});
const TAKES = {
  day4: {...run(6, [2.6, 'KeyW', 0]), wait: 2}, forest: run(6, [1.4, 'KeyW', 0], [3.6, 'KeyW', 0]), night4: {...run(6), wait: 3}, flood: run(6, [2, 'KeyW', 0]), garden: run(6, [2.6, 'KeyW', 0]),
  winter: {wait: 1, len: 6, at: [[.3, 'ArrowRight', .3], [1.2, 'ArrowRight', .3], [2.1, 'KeyW', 0], [2.3, 'ArrowRight', .3], [3.2, 'ArrowRight', .3], [4, 'KeyA', .8], [5, 'ArrowRight', .3]]},
  rift1: {wait: 1, len: 6, at: [[.3, 'KeyD', 1.4], [2, 'ArrowRight', .3], [2.8, 'ArrowRight', .3], [3.5, 'KeyW', 0], [3.7, 'ArrowRight', .3], [4.6, 'ArrowRight', .3]]},
  boss2: {wait: 2, len: 7, at: [[.3, 'ArrowRight', .3], [1.1, 'ArrowRight', .3], [1.8, 'KeyA', 1], [3, 'KeyW', 0], [3.2, 'ArrowRight', .3], [4, 'KeyD', .8], [5, 'KeyW', 0], [5.2, 'ArrowRight', .3], [6, 'ArrowRight', .3]]},
  title: {wait: 0, len: 6, at: []}};
(async () => {
  // A new page for every scene: the clock starts again, and in one page the light of the scene before would stay in the picture.
  for (const id of scenes.split(',')) { const {page, bad, close} = await open(path.resolve(DIR), {size}); await page.evaluate(() => V.quality.set(0)); const take = TAKES[id], dir = path.join(OUT, id), n = take.len * 30; fs.mkdirSync(dir, {recursive: true}); const t0 = Date.now();
    await page.evaluate(([id, take]) => { window.KEEP = 1; window.CLOCK = 1e6; seed(7); shake = 0; freeze = 0; window.FILM = {i: 0, id, take, down: new Map()}; if (id === 'title') { menu.open('title'); V.draw3(.03, true); return; }
      menu.close(); state = 'ready'; reset(); state = 'play'; devJump(id); views.snap = true; for (let t = 0; t < take.wait; t += STEP) { p.hp = Math.max(p.hp, 3); step(STEP); CLOCK += 1000 / 120; }
      views.snap = true; for (let i = 0; i < 16; i++) { CLOCK += 7.5; V.draw3(.0075, false); } }, [id, take]);
    for (let i = 0; i < n; i++) {
      const url = await page.evaluate(keep => {  const F = FILM, i = F.i++, title = F.id === 'title';
        if (title) CLOCK += 1000 / 30; else for (let k = 0; k < 4; k++) { const t = (i * 4 + k) / 120; seed(1e4 + i * 4 + k);
          for (const [at, key, long] of F.take.at) if (t >= at && t < at + 1 / 120 - 1e-9) { press(key); if (long) { held.add(key); F.down.set(key, at + long); } }
          for (const [key, end] of F.down) if (t >= end) { held.delete(key); F.down.delete(key); }
          p.hp = Math.max(p.hp, 3); step(STEP); CLOCK += 1000 / 120; }
        if (!keep) return null; seed(5e5 + i); V.draw3(1 / 30, title); return document.getElementById('c').toDataURL('image/jpeg', .95); }, i % +every === 0);
      if (url) fs.writeFileSync(path.join(dir, String(i).padStart(4, '0') + '.jpg'), Buffer.from(url.split(',')[1], 'base64')); }
    await page.evaluate(() => { for (const k of FILM.down.keys()) held.delete(k); }); console.log(id, n, 'pictures', ((Date.now() - t0) / 1000).toFixed(0) + ' s');
    console.log(bad.length ? 'ERRORS:\n' + [...new Set(bad)].join('\n').slice(0, 2500) : 'no errors'); await close(); }
})().catch(e => { console.error('FAILED', e.message.slice(0, 2500)); process.exit(1); });
