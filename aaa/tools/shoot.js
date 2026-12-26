// node aaa/tools/shoot.js BUILD OUTDIR SIZE "day4@2,forest@1" [prefix]     PHONE=1: as a phone draws it. CHROME=1: the real graphics card
// Same places, same clock and same random numbers as the "before" pictures; 16 small pictures instead of 4, so that anything built up over time has settled.
const path = require('path'), fs = require('fs'), {open} = require('../../tests/browser.js'), [, , DIR, OUT, size, scenes, pre = 'b_'] = process.argv;
(async () => {
  const {page, bad, close} = await open(path.resolve(DIR), {size}); await page.evaluate(() => V.quality.set(0)); fs.mkdirSync(OUT, {recursive: true});
  for (const s of scenes.split(',')) { const [id, sec = '1', x] = s.split('@');
    const url = await page.evaluate(async ([id, sec, x]) => { window.KEEP = 1; window.CLOCK = 1e6; seed(7); shake = 0; freeze = 0; const c = document.getElementById('c');
      if (id === 'title') { menu.open('title'); V.draw3(.03, true); await new Promise(r => setTimeout(r, 300)); for (let i = 0; i < 16; i++) V.draw3(.002, true); return c.toDataURL('image/png'); }
      menu.close(); state = 'ready'; reset(); state = 'play'; devJump(id); if (x !== undefined) { p.x = +x; cam = p.x - VIEW.w / 2; } views.snap = true;
      for (let t = 0; t < sec; t += STEP) { p.hp = Math.max(p.hp, 3); if (x !== undefined) p.x = +x; step(STEP); CLOCK += 1000 / 120; }
      views.snap = true; for (let i = 0; i < 16; i++) { CLOCK += 7.5; V.draw3(.0075, false); } return c.toDataURL('image/png'); }, [id, +sec, x]).catch(e => { bad.push(id + ': ' + e.message.slice(0, 1500)); return null; });
    if (url) fs.writeFileSync(path.join(OUT, pre + s.replace(/@/g, '_') + '.png'), Buffer.from(url.split(',')[1], 'base64')); }
  console.log(bad.length ? 'ERRORS:\n' + [...new Set(bad)].join('\n').slice(0, 2500) : 'no errors'); await close();
})().catch(e => { console.error('FAILED', e.message.slice(0, 2500)); process.exit(1); });
