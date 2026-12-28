// node film.js BUILD OUTDIR SIZE run [SECONDS] [RATE] [FROM]      single pictures OUTDIR/run/0000.jpg ..., 60 (or RATE) a second, from second FROM of the scene. "calm": nobody moves and the camera stands, to look for flicker.
const {start, SCENES, write, said} = require('./stage.js'), [, , DIR, OUT, size, take, sec = '6', rate = '60', from = '0'] = process.argv;
(async () => { const {page, bad, close} = await start(DIR, size), sc = SCENES[take], n = Math.round(sec * rate);
  await page.evaluate(sc => play(sc), {...sc, wait: take === 'calm' ? sc.wait : +from});
  for (let i = 0; i < n; i++) write(`${OUT}/${take}/${String(i).padStart(4, '0')}.jpg`, await page.evaluate(r => { go(r); return document.getElementById('c').toDataURL('image/jpeg', .95); }, +rate));
  await page.evaluate(() => over()); said(bad); await close(); })().catch(e => { console.error('FAILED', e.message.slice(0, 2500)); process.exit(1); });
