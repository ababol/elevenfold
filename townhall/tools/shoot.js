// node shoot.js BUILD OUTDIR SIZE wade,herd      one picture of each scene: OUTDIR/wade.png.  "hud" in a scene: with hearts, purse and the coin slots, which lie on a second canvas
const {start, SCENES, names, write, said} = require('./stage.js'), [, , DIR, OUT, size, list] = process.argv;
(async () => { const {page, bad, close} = await start(DIR, size);
  for (const s of names(list)) { const url = await page.evaluate(async sc => { const hud = sc.hud && await import('./view/hud.js'); await play(sc); over(); const c = document.getElementById('c'); if (!hud) return c.toDataURL('image/png');
      hud.drawHud(true); const both = document.createElement('canvas'), h = document.getElementById('hud'); both.width = c.width; both.height = c.height; const g = both.getContext('2d'); g.drawImage(c, 0, 0); g.drawImage(h, 0, 0, c.width, c.height); return both.toDataURL('image/png'); }, SCENES[s]).catch(e => { bad.push(s + ': ' + e.message.slice(0, 1500)); return null; }); if (url) write(`${OUT}/${s}.png`, url); }
  said(bad); await close(); })().catch(e => { console.error('FAILED', e.message.slice(0, 2500)); process.exit(1); });
