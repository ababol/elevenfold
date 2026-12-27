// The whole band at the fire on the title screen: is every head in the picture, free, and clear of the name and the menu?   node tests/title-band.js build/01 [out.jpg]
// The build has to know the band ("band": true in level.json, or --band). It asks rays from the camera to six points of each head, against all figures as they really sit and play, at five moments, in a wide and an upright window.
'use strict';
const fs = require('fs'), path = require('path'), {open} = require('./browser.js'), [, , DIR, OUT] = process.argv;
const all = '[1,2,3,4,5,6,7,8,9,10,11,12]', before = `window.KEEP=true;window.JOINED=${all};for(const k of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){const f=WebGL2RenderingContext.prototype[k];WebGL2RenderingContext.prototype[k]=function(...a){if(!window.SKIP)f.apply(this,a)}}`;
async function run(size) {
  const {page, bad, close} = await open(path.resolve(DIR), {size, before}), step = s => page.evaluate(s => { SKIP = true; for (let i = 0; i < s * 30; i++) { SONG += 1 / 30; CLOCK += 1000 / 30; V.draw3(1 / 30, true); } SKIP = false; }, s);
  await page.evaluate(() => { window.CLOCK = 1e6; window.SONG = 0; window.menuBeat = () => SONG * 1.5 % 192; if (menu.mode !== 'title') menu.open('title'); V.titleOn('begin'); }); await step(1); await page.waitForFunction(() => { SKIP = true; V.draw3(1e-6, true); return evening.friends.here.size === 12 && [...evening.friends.here.values()].every(a => a.root.visible); }, null, {timeout: 60000});
  const wrong = [], tall = +size.split('x')[1] > +size.split('x')[0];
  for (const t of [4, 26, 36, 40, 30]) { await step(t); wrong.push(...await page.evaluate(tall => {
    const {c, friends, J} = evening, {T, camera} = c, ray = new T.Raycaster(), v = new T.Vector3(), out = [], who = [[0, {root: c.sella.root, J}], ...friends.here]; ray.layers.enableAll(); camera.updateMatrixWorld(); for (const [, a] of who) a.root.updateMatrixWorld(true);
    const bodies = who.map(([n, a]) => { const m = []; a.root.traverse(o => { if (o.isMesh && o.visible && o.material.name !== 'line') { o.computeBoundingSphere?.(); m.push(o); } }); return [n, m]; });
    for (const [n, a] of who) { const k = a.root.scale.x, at = a.J.head.getWorldPosition(new T.Vector3()); at.y += 0.13 * k; let free = 0; const p = at.clone().project(camera), r = 0.2 * k / ((camera.position.z - at.z) * Math.tan(camera.fov * Math.PI / 360));
      if (Math.abs(p.x) + r / camera.aspect > 1.01 || Math.abs(p.y) > 1) out.push(`${n} is cut off at the side`); const x = (p.x + 1) / 2, y = (1 - p.y - r) / 2; if (tall ? x > .08 && x < .73 && y < .22 || x < .43 && y < .35 : x > .05 && x < .4 && y < .45) out.push(`${n} covers the name or the menu`);
      for (const [dx, dy] of [[0, 0], [0, .1], [.09, .03], [-.09, .03], [.06, -.06], [-.06, -.06]]) { v.copy(at); v.x += dx * k; v.y += dy * k; v.sub(camera.position); const far = v.length() - 0.35 * k; ray.set(camera.position, v.normalize()); ray.far = far; if (!bodies.some(([m, list]) => m !== n && ray.intersectObjects(list, false).length)) free++; }
      if (free < 5) out.push(`${n} is hidden by somebody, ${free} of 6 points of the head are free`); }
    return out.map(s => `${(SONG % 128).toFixed(0)} s: ${s}`); }, tall)); }
  if (OUT) await page.evaluate(() => { for (let i = 0; i < 6; i++) V.draw3(1e-6, true); return document.getElementById('c').toDataURL('image/jpeg', .9); }).then(d => fs.writeFileSync(OUT.replace(/\.jpg$/, `-${size}.jpg`), Buffer.from(d.split(',')[1], 'base64')));
  await close(); console.log(size, [...wrong, ...bad].length ? [...wrong, ...bad].join('\n  ') : 'all thirteen heads are free'); if (wrong.length || bad.length) process.exitCode = 1;
}
Promise.all(['1280x720', '390x844'].map(run)).catch(e => { console.error(e.message.slice(0, 600)); process.exit(1); });
