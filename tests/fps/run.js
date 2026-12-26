// Times levels in Chrome with the real graphics card, without a window, one after the other:   PW=path/to/playwright node tests/fps/run.js 01,02 [scenes, or all] [port] [name]      size=1728x1000 dpr=2
// The server (tests/fps/serve.js) has to run. A window that something covers is slowed down by macOS; this one can't be covered. Prints what is slow, and keeps all numbers in the folder of the server.
'use strict';
const pw = require(process.env.PW || 'playwright'), [, , levels, scenes = 'all', port = 8461, name = 'run', ...rest] = process.argv, a = Object.fromEntries(rest.map(x => x.split('='))), [width, height] = (a.size || '1728x1000').split('x').map(Number);
(async () => {
  const b = await pw.chromium.launch({channel: 'chrome', args: ['--use-angle=metal', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows']});
  for (const n of levels.split(',')) {
    const c = await b.newContext({viewport: {width, height}, deviceScaleFactor: +(a.dpr || 2)}), p = await c.newPage(), bad = new Set(); p.setDefaultTimeout(0); p.on('pageerror', e => bad.add(e.stack.slice(0, 300))); await p.goto(`http://localhost:${port}/${n}/?fps`);
    await p.evaluate(async ([ids, name]) => { if (ids === 'all') return FPS.all(name); await FPS.ready(); await FPS.run(ids.split(','), name); }, [scenes, name]);
    console.log(`== level ${n}, port ${port}, ${name}\n${await p.evaluate(all => FPS.table(all) + (FPS.error ? '\nERROR ' + FPS.error : ''), scenes !== 'all')}${bad.size ? '\npage errors: ' + [...bad].join(' | ') : ''}`); await c.close();
  }
  await b.close();
})().catch(e => { console.error(e.message); process.exit(1); });
