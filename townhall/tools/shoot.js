// node shoot.js BUILD OUTDIR SIZE wade,herd      one picture of each scene: OUTDIR/wade.png
const {start, SCENES, names, write, said} = require('./stage.js'), [, , DIR, OUT, size, list] = process.argv;
(async () => { const {page, bad, close} = await start(DIR, size);
  for (const s of names(list)) { const url = await page.evaluate(async sc => { await play(sc); over(); return document.getElementById('c').toDataURL('image/png'); }, SCENES[s]).catch(e => { bad.push(s + ': ' + e.message.slice(0, 1500)); return null; }); if (url) write(`${OUT}/${s}.png`, url); }
  said(bad); await close(); })().catch(e => { console.error('FAILED', e.message.slice(0, 2500)); process.exit(1); });
