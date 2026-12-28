// Plays one scene of show/scenes.js in the REAL level and takes pictures of it.
//   node scene.js TESTS BUILD PLAY.js,SCENES.js NAME still OUT.jpg TIMES(1,2.5) [big] [phone] [near]
//   node scene.js TESTS BUILD SCENES.js NAME film OUTDIR            1280x720, 30 pictures a second -> 0000.jpg ...
'use strict';
const fs = require('fs'), path = require('path'), [, , TESTS, DIR, FILE, NAME, KIND, OUT, ...rest] = process.argv, {open} = require(path.join(path.resolve(TESTS), 'browser.js')), film = KIND === 'film', flag = x => rest.includes(x);
(async () => {
  const {page, bad, close} = await open(path.resolve(DIR), {size: film ? '1280x720' : flag('phone') ? '844x390' : flag('big') || flag('near') ? '1600x900' : '960x540'}); page.setDefaultTimeout(0);
  await page.evaluate(q => V.quality.set(q), film ? 0 : +(process.env.QUALITY || (flag('phone') ? 3 : 0))); for (const f of FILE.split(',')) if (fs.existsSync(f)) await page.addScriptTag({content: fs.readFileSync(f, 'utf8')});
  if (film) { fs.mkdirSync(OUT, {recursive: true}); await page.exposeFunction('PUT', (n, d) => fs.writeFileSync(path.join(OUT, String(n).padStart(4, '0') + '.jpg'), Buffer.from(d, 'base64'))); }
  const got = await page.evaluate(async ([name, film, times, near]) => {
    const S = window.SCENES?.[name]; if (!S) throw Error('no such scene; there are: ' + Object.keys(window.SCENES || {}).join(' ')); if (!(S.seconds > 0 && S.seconds <= 34)) throw Error('seconds of a scene: more than 0, at most 34');
    const dice = Math.random, c = document.getElementById('c'); let n = 5; const made = () => { n = n * 16807 % 2147483647; return n / 2147483647; }, draw = dt => { Math.random = made; CLOCK += dt * 1000; V.draw3(dt, false); Math.random = dice; };
    window.CLOCK = 1e6; seed(7); shake = 0; freeze = 0; menu.close(); state = 'ready'; reset(); state = 'play'; views.snap = true; devJump(S.jump || 'boss2'); S.start?.(); // jump: a scene of the developer menu to begin with
    for (let i = 0; i < (film ? 90 : 18); i++) { S.hold?.(); draw(film ? 1 / 30 : 1 / 6); } // the white fade and the big day number go by while nothing moves
    const list = []; let k = 0, next = 0; if (!film) times.sort((a, b) => a - b);
    for (let u = 0, i = 0; u < S.seconds - 1e-6; i++, u = i * STEP) {
      if (u >= next - 1e-6) { const soon = film || times.some(t => t > u - 0.1 && t < u + 0.35) || !times.length, every = soon ? 1 / 30 : 0.5; /* a still needs all pictures only just before it */ draw(every); if (film) await PUT(k++, c.toDataURL('image/jpeg', 0.93).slice(23)); next += every;
        if (!film) while (list.length < times.length && times[list.length] <= u + 1e-6) { const f = near ? 0.42 : 1, w = c.width * f, h = c.height * f, o = document.createElement('canvas'); o.width = w; o.height = h + 24; const g = o.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 9999, 9999); const x = near ? Math.max(0, Math.min(c.width - w, (S.near ?? 0.5) * c.width - w / 2)) : 0; g.drawImage(c, x, near ? c.height * 0.46 : 0, w, h, 0, 0, w, h); g.fillStyle = '#000'; g.font = '17px sans-serif'; g.fillText(name + '  ' + u.toFixed(2) + ' s', 5, h + 18); list.push(o); } }
      S.step?.(u, STEP); if (freeze > 0) freeze = 0; step(STEP); if (state !== 'play') throw Error('the scene ended at ' + u.toFixed(2) + ' s: ' + state + ' (is Sella dead? set p.hp in step)');
      if (!film && list.length === times.length || S.until?.()) break;
    }
    if (film) return k; const row = near || list.length < 3 ? 2 : list.length > 8 ? 4 : 3, w = list[0].width, h = list[0].height, s = document.createElement('canvas'); s.width = w * Math.min(row, list.length); s.height = h * Math.ceil(list.length / row); const g = s.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 99999, 99999); list.forEach((q, i) => g.drawImage(q, i % row * w, Math.floor(i / row) * h)); return s.toDataURL('image/jpeg', 0.88).slice(23);
  }, [NAME, film, film ? [] : rest[0].split(',').map(Number), flag('near')]);
  if (!film) fs.writeFileSync(OUT, Buffer.from(got, 'base64')); console.log(film ? got + ' pictures' : 'taken', bad.length ? [...new Set(bad)].slice(0, 6).join('\n') : 'no errors'); await close();
})().catch(e => { console.error('FAILED', String(e.message).slice(0, 1500)); process.exit(1); });
