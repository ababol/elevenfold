// node aaa/tools/flags.js BUILD OUTDIR     CHROME=1     Six seconds close to a flag, by day and at night. Nobody walks; every picture is drawn, 30 a second, 1770 x 812 cut out of a 2880 wide screen and made 2.9 times as big.
const path = require('path'), fs = require('fs'), {open} = require('../../tests/browser.js'), [, , DIR, OUT, only] = process.argv;
(async () => { for (const hour of only ? [only] : ['day', 'night']) {
  const {page, bad, close} = await open(path.resolve(DIR), {size: '2880x1326'}), dir = path.join(OUT, hour); fs.mkdirSync(dir, {recursive: true}); await page.evaluate(() => V.quality.set(0));
  await page.evaluate(hour => { window.KEEP = 1; window.CLOCK = 1e6; seed(7); shake = 0; freeze = 0; menu.close(); state = 'ready'; reset(); state = 'play'; devJump('day4'); window.HOLD = p.x;
    if (hour === 'night') { clock.part = 'night'; clock.t = 0; clock.light = 2; }
    window.TICK = n => { for (let k = 0; k < n; k++) { if (hour === 'night') clock.t = 0; p.x = HOLD; mobs = []; p.hp = Math.max(p.hp, 3); step(STEP); CLOCK += 1000 / 120; } };
    window.CUT = document.createElement('canvas'); CUT.width = 1770; CUT.height = 812; views.snap = true; for (let i = 0; i < 60; i++) { TICK(4); V.draw3(1 / 30, false); } }, hour);
  for (let i = 0; i < 180; i++) { const url = await page.evaluate(i => { seed(1e4 + i); TICK(4); seed(5e5 + i); V.draw3(1 / 30, false); const c = document.getElementById('c'), k = c.width / 2717;
      CUT.getContext('2d').drawImage(c, 1320 * k, 425 * k, 620 * k, 284.4 * k, 0, 0, 1770, 812); return CUT.toDataURL('image/jpeg', .95); }, i);
    fs.writeFileSync(path.join(dir, String(i).padStart(4, '0') + '.jpg'), Buffer.from(url.split(',')[1], 'base64')); }
  console.log(hour, bad.length ? 'ERRORS ' + [...new Set(bad)].join('\n').slice(0, 1500) : 'no errors'); await close(); }
})().catch(e => { console.error('FAILED', e.message.slice(0, 1500)); process.exit(1); });
