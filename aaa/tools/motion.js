// node aaa/tools/motion.js BUILD OUT.jpg "rift1@3"   Sella runs right, jumps and shoots at 60 pictures a second: six pictures in a row, cut out around her at full size, then the whole last one. Shows ghosts, smears and flicker.
const path = require('path'), fs = require('fs'), {open} = require('../../tests/browser.js'), [, , DIR, OUT, scene] = process.argv, [id, sec = '1'] = scene.split('@');
(async () => {
  const {page, bad, close} = await open(path.resolve(DIR), {size: '1280x590'}); await page.evaluate(() => V.quality.set(0));
  const url = await page.evaluate(([id, sec]) => { window.KEEP = 1; window.CLOCK = 1e6; seed(7); shake = 0; freeze = 0; const c = document.getElementById('c'), o = document.createElement('canvas'), g = o.getContext('2d'); o.width = 1560; o.height = 1380;
    menu.close(); state = 'ready'; reset(); state = 'play'; devJump(id); views.snap = true; for (let t = 0; t < sec; t += STEP) { p.hp = Math.max(p.hp, 3); step(STEP); CLOCK += 1000 / 120; }
    held.add('KeyD'); press('KeyD'); const n = 54; for (let i = 0; i < n; i++) { if (i === 20 || i === 40) press('KeyW'); if (i === 30 || i === 44) { press('ArrowRight'); } p.hp = Math.max(p.hp, 3); step(STEP); step(STEP); CLOCK += 1000 / 60; V.draw3(1 / 60, false);
      const k = i - (n - 6); if (k >= 0) g.drawImage(c, 380, 180, 520, 330, k % 3 * 520, (k / 3 | 0) * 330, 520, 330); } held.delete('KeyD'); g.drawImage(c, 0, 0, 1280, 590, 0, 660, 1560, 719); return o.toDataURL('image/jpeg', .9); }, [id, +sec]);
  fs.writeFileSync(OUT, Buffer.from(url.split(',')[1], 'base64')); console.log(bad.length ? 'ERRORS:\n' + [...new Set(bad)].join('\n').slice(0, 2500) : 'no errors'); await close();
})().catch(e => { console.error('FAILED', e.message.slice(0, 2500)); process.exit(1); });
