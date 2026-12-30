// WebGPU: the helpers that make drawing programs go when they have nothing to do, and come back for the next order.   ENGINE=webgpu node tests/helpers.js build/12
const {open} = require('./browser.js'); setTimeout(() => { console.log('TIMEOUT'); process.exit(1); }, 280000);
(async () => {
  const {page, bad} = await open(process.argv[2], {size: '320x180', before: () => { window.FORGE = 2; }}); const see = () => page.evaluate(() => ({workers: GPU.forge.workers.length, asleep: !!GPU.forge.asleep, open: GPU.forge.open.size, forged: GPU.count.forged, errors: GPU.errors.length, fail: GPU.forge.fail}));
  await page.waitForFunction('!GPU.forge.open.size', null, {timeout: 200000}); console.log('finished', await see()); await page.waitForFunction('GPU.forge.asleep', null, {timeout: 30000}); const a = await see(); console.log('after 20 s', a);
  await page.evaluate(async () => { const T = await import('three'), m = new T.Mesh(new T.BoxGeometry(2, 2, 2), new T.MeshPhongMaterial({color: 'red', flatShading: true})); m.frustumCulled = false; menu.close(); state = 'play'; V.debug.scene.add(m); V.draw3(.03, false); }); await page.waitForFunction(n => GPU.count.forged > n, a.forged, {timeout: 60000}); const b = await see(); console.log('new order', b);
  const ok = a.asleep && !a.workers && b.workers === 2 && b.forged > a.forged && !b.fail && !bad.length; console.log(ok ? 'OK' : 'WRONG', bad.slice(0, 2)); process.exit(ok ? 0 : 1);
})().catch(e => { console.log(e.message.slice(0, 600)); process.exit(1); });
