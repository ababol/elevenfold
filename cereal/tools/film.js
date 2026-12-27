// node film.js BUILD OUTDIR SIZE wade [SECONDS] [RATE]      single pictures OUTDIR/wade/0000.jpg ..., 30 (or RATE) a second. Films start before the moment of the still picture, so that one sees her come in; "calm": nobody moves and the camera stands, to look for flicker.
const {start, SCENES, write, said} = require('./stage.js'), [, , DIR, OUT, size, name, sec = '6', rate = '30'] = process.argv;
const TAKE = {
  wade: {keys: [[0, 'KeyD', 2.6], [2.9, 'KeyW', 0], [3.1, 'KeyD', 1.2], [4.4, 'KeyA', 1.6]], wait: 0}, trail: {wait: 0}, town: {keys: [[0.4, 'KeyD', 3.5], [2.2, 'KeyW', 0]], wait: 0.5}, tents: {keys: [[0.3, 'KeyD', 2.5], [3.2, 'ArrowRight', 0.3], [4, 'KeyA', 1]], wait: 0.5},
  yard: {keys: [[0.4, 'KeyD', 3], [2, 'KeyW', 0]], wait: 0.5}, mown: {keys: [[0.4, 'KeyD', 3]], wait: 0.5}, herd: {keys: [[1, 'ArrowRight', 0.3], [2, 'ArrowRight', 0.3], [3, 'KeyA', 0.8]], wait: 0.8}, calm: {id: 'camp', x: 1240, wait: 1.5},
  boss1: {keys: [[1, 'KeyD', 1], [2.5, 'KeyW', 0], [2.7, 'ArrowRight', 0.3]]}, boss2: {keys: [[1, 'ArrowRight', 0.3], [2, 'KeyA', 1], [3.4, 'KeyW', 0]]}, boss3: {keys: [[1, 'ArrowRight', 0.3], [2, 'KeyA', 1], [3.4, 'KeyW', 0]]}};
(async () => { const {page, bad, close} = await start(DIR, size), sc = {...SCENES[name], ...TAKE[name]}, n = Math.round(sec * rate); if (name === 'calm') sc.x = SCENES.wade.x; if (sc.wait) sc.keys = (sc.keys || []).map(([a, k, l]) => [a + sc.wait, k, l]);
  await page.evaluate(sc => play(sc), sc);
  for (let i = 0; i < n; i++) write(`${OUT}/${name}/${String(i).padStart(4, '0')}.jpg`, await page.evaluate(r => { go(r); return document.getElementById('c').toDataURL('image/jpeg', .95); }, +rate));
  await page.evaluate(() => over()); said(bad); await close(); })().catch(e => { console.error('FAILED', e.message.slice(0, 2500)); process.exit(1); });
