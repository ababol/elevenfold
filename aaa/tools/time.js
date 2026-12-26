// CHROME=1 node aaa/tools/time.js BUILD [SIZE]   ms for one picture on the real graphics card, at as many points as the Mac draws (3.4 million): our own code, and until the card has finished. Medians of 40.
const path = require('path'), {open} = require('../../tests/browser.js'), [, , DIR, size = '2332x1458'] = process.argv;
(async () => { const {page, bad, close} = await open(path.resolve(DIR), {size});
  console.log(await page.evaluate(() => { V.quality.set(0); const R = V.debug.renderer, gl = R.getContext(), one = new Uint8Array(4), mid = l => l.sort((a, b) => a - b)[l.length >> 1], out = [];
    for (const id of ['day4', 'forest', 'night4', 'rift1', 'boss2']) { menu.close(); state = 'ready'; reset(); state = 'play'; devJump(id); views.snap = true; const a = [], b = []; let calls = 0;
      for (let i = 0; i < 52; i++) { p.hp = Math.max(p.hp, 3); step(STEP); step(STEP); R.info.autoReset = false; R.info.reset(); const t = performance.now(); V.draw3(1 / 60, false); const o = performance.now() - t; gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one); if (i > 11) { a.push(o); b.push(performance.now() - t); calls = R.info.render.calls; } R.info.autoReset = true; }
      out.push(`${id.padEnd(7)} ours ${mid(a).toFixed(1)}  all ${mid(b).toFixed(1)} ms  ${calls} orders`); } return out.join('\n'); }));
  if (bad.length) console.log('ERRORS', bad.slice(0, 3).join('\n')); await close(); })().catch(e => { console.error('FAILED', e.message.slice(0, 2000)); process.exit(1); });
