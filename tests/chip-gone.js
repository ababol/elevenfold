// Phones with WebGPU: the graphics chip is taken away (iOS closes Safari's graphics process when memory is short).  node tests/chip-gone.js build/01 [1 or 2]
// 1: once while the game loads: it loads again by itself and draws with WebGPU. Then the page is left: everything on the chip is given back, without loading again; and brought back: it loads again.   2: twice: the third time it draws with WebGL
process.env.PHONE = '1'; process.env.ENGINE = 'webgpu'; process.env.START ||= '200000';
const {open} = require('./browser.js'), [, , dir, many = '1'] = process.argv, say = (ok, text) => { console.log(ok ? 'OK' : 'WRONG', text); if (!ok) process.exitCode = 1; };
(async () => {
  const {page, close} = await open(dir, {size: '320x180', before: `{const n = +(sessionStorage.getItem('test-loads') || 0) + 1; sessionStorage.setItem('test-loads', n); if (n <= ${+many}) { const t = setInterval(() => { if (!window.GPU) return; clearInterval(t); setTimeout(() => GPU.device.destroy(), 1500); }, 5); }}`});
  const now = () => page.evaluate(() => ({loads: +sessionStorage.getItem('test-loads'), gpu: !!window.GPU, menu: window.menu?.mode, quality: quality.level, alert: document.querySelector('[role=alert]')?.textContent || null})), a = await now(); console.log(JSON.stringify(a));
  say(a.loads === +many + 1 && a.menu === 'title' && !a.alert, `the title screen after ${a.loads} loadings`); say(a.gpu === (many === '1'), a.gpu ? 'with WebGPU' : `with WebGL, quality ${a.quality}`);
  if (many === '1') {
    const b = await page.evaluate(async () => { let lost = 0; GPU.device.lost.then(i => { lost = i.reason; }); dispatchEvent(new PageTransitionEvent('pagehide', {persisted: true})); await new Promise(r => setTimeout(r, 2500)); return {lost, loads: +sessionStorage.getItem('test-loads'), workers: GPU.forge?.workers.length}; }); say(b.lost === 'destroyed' && b.loads === 2, `left: the chip is free, no new loading ${JSON.stringify(b)}`);
    await Promise.all([page.waitForRequest(r => r.isNavigationRequest(), {timeout: 10000}), page.evaluate(() => { dispatchEvent(new PageTransitionEvent('pageshow', {persisted: true})); }).catch(() => {})]).then(() => say(true, 'brought back: it loads again'), e => say(false, 'brought back: ' + e.message.slice(0, 80)));
  }
  await close(); process.exit();
})().catch(e => { console.log('WRONG', e.message.slice(0, 500)); process.exit(1); });
