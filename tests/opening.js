// The opening shot of level 1 comes with every new game started from the title screen, and not on Continue or on another try after dying.   node tests/opening.js build/01
'use strict';
const path = require('path'), fs = require('fs'), DIR = process.argv[2]; let pw; for (const at of [process.env.PW, 'playwright', '/opt/node22/lib/node_modules/playwright', '/opt/node-tools/node_modules/playwright']) try { pw ||= at && require(at); } catch {}
const TYPES = {'.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp'}; let bad = 0; const ok = (what, yes, more = '') => { if (!yes) bad++; console.log(yes ? 'ok   ' : 'WRONG', what, more); };
(async () => {
  const b = await pw.chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']}), ctx = await b.newContext({viewport: {width: 640, height: 300}}), errors = [];
  await ctx.addInitScript(() => { if (!sessionStorage.fresh) { sessionStorage.fresh = 1; localStorage.setItem('elevenfold-opening', '1'); } }); // what earlier versions left behind once the shot had been seen
  const open = async () => {
    const p = await ctx.newPage(); p.on('pageerror', e => errors.push(e.message));
    await p.route('**/*', r => { const u = new URL(r.request().url()); if (u.host !== 's.test') return r.abort(); const f = path.join(DIR, decodeURIComponent(u.pathname === '/' ? '/index.html' : u.pathname)); fs.existsSync(f) ? r.fulfill({path: f, contentType: TYPES[path.extname(f)] || 'application/octet-stream'}) : r.fulfill({status: 404, body: ''}); });
    await p.goto('http://s.test/'); await p.waitForFunction('window.menu?.mode === "title"', null, {timeout: 90000}); await p.evaluate(() => { auto = false; quality.set(3); if (document.querySelector('#menu').dataset.view === 'start') menu.begin(); }); return p;
  };
  const film = p => p.evaluate(() => document.documentElement.dataset.film === '1'), run = (p, n) => p.evaluate(n => { for (let i = 0; i < n; i++) { step(STEP); draw3(0.09, false); } }, n), entries = p => p.evaluate(() => [...document.querySelectorAll('.items button')].filter(b => !b.hidden).map(b => b.textContent.trim()).join(' / '));
  const press = (p, name) => p.evaluate(n => [...document.querySelectorAll('#menu button')].find(b => !b.hidden && b.offsetParent && b.textContent.trim().startsWith(n)).click(), name), start = async (p, name) => { await press(p, name); await p.waitForFunction('!menu.mode', null, {timeout: 20000}); await p.evaluate(() => { auto = false; }); };
  const key = async p => { await p.keyboard.press('KeyD'); await run(p, 8); }, keep = p => p.evaluate(() => dispatchEvent(new KeyboardEvent('keydown', {code: 'Escape', key: 'Escape', bubbles: true})));
  let p = await open(); await start(p, 'Play'); ok('Play: the opening shot', await film(p)); await run(p, 20); ok('it goes on', await film(p)); await key(p); ok('any key ends it, and the game runs', !await film(p) && await p.evaluate(() => state === 'play')); await p.evaluate(() => { for (let i = 0; i < 480; i++) step(STEP); }); await keep(p); await p.close();
  p = await open(); ok('a saved game', /^Continue/.test(await entries(p)), await entries(p)); await start(p, 'Continue'); ok('Continue: no opening shot', !await film(p)); await keep(p); await p.close();
  p = await open(); await press(p, 'New game'); await p.waitForTimeout(500); await start(p, 'Start a new game'); ok('New game: the opening shot again', await film(p)); await run(p, 20); await key(p); ok('skipped', !await film(p));
  await p.evaluate(() => { lose('You fell'); }); await p.waitForTimeout(300); await p.evaluate(() => document.querySelector('#go').click()); await p.waitForFunction('state === "play"', null, {timeout: 9000}); ok('another try after dying: straight into play', !await film(p)); await p.evaluate(() => { lose('You fell'); }); await p.close();
  p = await open(); await start(p, 'Play'); ok('Play once more: the opening shot again', await film(p)); ok('no errors', !errors.length, errors.join(' | ').slice(0, 300));
  console.log(bad ? `${bad} WRONG` : 'ALL GOOD'); await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('stopped:', e.message.slice(0, 400)); process.exit(1); });
