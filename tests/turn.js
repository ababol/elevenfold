// The sky from the hour it is to the red moon, picture by picture, after the first portal has fallen (core/view/redmoon.js: redTurn).   node tests/turn.js build/NN OUT.jpg [from=day|morning|evening|night] [size=480x270] [times=0,1,2] [row=5]
// The portal really closes, with the developer menu's town. Below each picture: seconds since then, and how many of the wave are out. PHONE=1: as a phone.
'use strict';
const fs = require('fs'), path = require('path'), {open} = require('./browser.js'), [, , DIR, OUT, ...rest] = process.argv, a = Object.fromEntries(rest.map(x => x.split('=')));
(async () => {
  const {page, bad, close} = await open(path.resolve(DIR), {size: a.size || '480x270'}), every = Array.from({length: 20}, (_, i) => i ? +(i * 0.3).toFixed(1) : -0.1);
  await page.evaluate(q => V.quality.set(q), +(a.quality || 2));
  const url = await page.evaluate(async ([from, times, row]) => {
    window.CLOCK = 1e6; seed(7); menu.close(); state = 'ready'; reset(); state = 'play'; devJump('red'); clock.red = null; views.snap = true;
    const at = {morning: ['day', 5, 0], day: ['day', 32, 0], evening: ['dusk', 5, 0.9], night: ['night', 14, 2]}[from], hold = () => { [clock.part, clock.t, clock.light] = at; clock.queue = []; }, sheets = []; if (from === 'night') clock.wave = 9;
    hold(); cam = p.x - VIEW.w / 2; for (let i = 0; i < 90; i++) { CLOCK += 33; hold(); V.draw3(0.1, false); } // until sky, light and the title's white veil have come to rest
    let t = -0.1, n = 0; for (const until of times) {
      for (; t < until - 1e-6; t += 1 / 30) { if (!n++) hold(); if (n === 4) riftCloses(rifts[0]); for (let i = 0; i < 4; i++) { p.hp = K.maxHp; step(STEP); } CLOCK += 1000 / 30; V.draw3(1 / 30, false); }
      V.draw3(0.001, false); HUD.drawHud?.(true); const c = document.getElementById('c'), h = document.getElementById('hud'), o = document.createElement('canvas'); o.width = c.width; o.height = c.height + 24; const g = o.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, o.width, o.height); g.drawImage(c, 0, 0); g.drawImage(h, 0, 0, c.width, c.height); g.fillStyle = '#000'; g.font = '17px sans-serif'; g.fillText(`${until} s   ${clock.part}${clock.turn != null ? ', the sky turns' : ''}   wave: ${mobs.filter(m => m.wave).length}`, 6, c.height + 18); sheets.push(o);
    }
    const w = sheets[0].width, h = sheets[0].height, o = document.createElement('canvas'); o.width = row * w; o.height = h * Math.ceil(sheets.length / row); const g = o.getContext('2d'); sheets.forEach((s, i) => g.drawImage(s, i % row * w, Math.floor(i / row) * h)); return o.toDataURL('image/jpeg', 0.85);
  }, [a.from || 'day', a.times ? a.times.split(',').map(Number) : every, +(a.row || 5)]);
  fs.writeFileSync(OUT, Buffer.from(url.split(',')[1], 'base64')); console.log(OUT, bad.length ? [...new Set(bad)].join('\n').slice(0, 1500) : 'no errors'); await close();
})().catch(e => { console.error(e.message.slice(0, 1500)); process.exit(1); });
