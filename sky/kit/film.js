// node film.js SKY SHOT SECONDS OUTDIR : plays the shot from t = 0 and saves every picture (1280 x 720, 30 a second) as OUTDIR/0000.jpg ...
const fs = require('fs'), path = require('path'), root = __dirname, [,, id, which, sec, out] = process.argv, pw = require(process.env.PLAYWRIGHT);
(async () => {
  setTimeout(() => { console.log('too slow, stopped'); process.exit(2); }, 420000).unref();
  const b = await pw.chromium.launch({executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist']});
  const p = await b.newPage({viewport: {width: 1280, height: 720}}); let bad = 0; p.on('pageerror', e => bad++ < 5 && console.log('ERROR', e.stack.slice(0, 600))); p.on('console', m => { if (m.type() === 'error' && bad++ < 5) console.log('console:', m.text().slice(0, 900)); });
  await p.route('http://s.test/**', r => { const f = path.join(root, decodeURIComponent(new URL(r.request().url()).pathname)); if (!fs.existsSync(f)) { console.log('missing', f); return r.fulfill({status: 404, body: ''}); } r.fulfill({path: f, contentType: f.endsWith('.js') ? 'text/javascript' : f.endsWith('.html') ? 'text/html' : 'application/octet-stream'}); });
  await p.goto('http://s.test/shoot.html'); await p.waitForFunction('window.S'); fs.mkdirSync(out, {recursive: true});
  await p.evaluate(async ([id, s]) => { const P = await import(`./pitches/${id}/shots.js`); if (!P.shots[s]) throw Error('no shot ' + s); await S.shoot(P.shots[s], P.look, 1280, 720); if (!S.tick) console.error('this shot has no stage.tick: only wind, water and people move'); S.begin(); }, [id, which]);
  const n = Math.round(sec * 30), t0 = Date.now(); let work = 0;
  for (let i = 0; i < n; i++) { const [d, ms] = await p.evaluate(i => { const a = performance.now(); S.frame(i / 30, i ? 1 / 30 : 0); return [S.canvas.toDataURL('image/jpeg', .92), performance.now() - a]; }, i); work += ms; fs.writeFileSync(path.join(out, String(i).padStart(4, '0') + '.jpg'), Buffer.from(d.split(',')[1], 'base64')); }
  console.log(id, which, n, 'pictures,', Math.round((Date.now() - t0) / 1000), 's,', (work / n).toFixed(1), 'ms each with saving'); await b.close(); process.exit(0);
})().catch(e => { console.log('FAILED', e.message.slice(0, 1200)); process.exit(1); });
