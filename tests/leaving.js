// Phones: a page that is left lets go of all its big things at once, or iOS closes the next one (core/view/mat.js, empty()). Also: faces are unpacked only when they are needed, and still blink.
//   PHONE=1 ENGINE=webgpu node tests/leaving.js build/01
const {open} = require('./browser.js');
(async () => {
  const {page, bad} = await open(process.argv[2], {size: '480x270', before: () => { window.FORGE = 2; const c = window.createImageBitmap; window.PICTURES = []; window.createImageBitmap = async (...a) => { const b = await c.apply(window, a); PICTURES.push(b); return b; }; }});
  await page.waitForFunction('window.prepared===true', null, {timeout: 200000}); const cdp = await page.context().newCDPSession(page);
  const now = async () => { await cdp.send('HeapProfiler.collectGarbage'); const h = await cdp.send('Runtime.getHeapUsage'); return {arrays: h.backingStorageSize / 1048576, pictures: await page.evaluate(() => PICTURES.reduce((n, b) => n + b.width * b.height * 4 / 1048576, 0))}; };
  const say = (ok, text) => { console.log(ok ? 'OK' : 'WRONG', text); if (!ok) process.exitCode = 1; }, tell = x => `${x.arrays.toFixed(0)} MB of points, ${x.pictures.toFixed(0)} MB of pictures`;
  const menu = await now(); say(menu.pictures < 150, `in the menu: ${tell(menu)}`);
  const blink = await page.evaluate(async () => { const {newPerson, havePerson, FACES} = await import('./view/people.js'), name = FACES.map(f => 'archer-' + f).find(havePerson), one = newPerson(name), face = []; one.root.traverse(o => { if (o.material?.name === 'face') face.push(o.material); });
    const open = face[0].map; let shut = null; for (let i = 0; i < 400 && !shut; i++) { one.update?.(.05, {}); if (face[0].map !== open) shut = face[0].map; await new Promise(r => setTimeout(r, 2)); } return {name, shut: !!shut && shut.image.width > 0, hook: !!one.update}; });
  say(blink.shut, `${blink.name} blinks`);
  await page.evaluate(async () => { window.requestAnimationFrame = () => 0; (await import('./view/mat.js')).empty(); }); const left = await now(); say(left.arrays < 60 && left.pictures < 1, `once left: ${tell(left)}`);
  say(!bad.length, `errors: ${bad.slice(0, 3).join(' | ') || 'none'}`); process.exit();
})();
