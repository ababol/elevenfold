// node read.js BUILD SIZE wade,herd      how clearly figures stand out: the same picture with and without them; only points a figure covers count. area: how much of the picture they cover (less than today: the wheat hides them).
const {start, SCENES, names, said} = require('./stage.js'), [, , DIR, size, list] = process.argv;
(async () => { const {page, bad, close} = await start(DIR, size), out = {};
  for (const s of names(list)) out[s] = await page.evaluate(async sc => {
    const D = V.debug, screen = D.screen, render = screen.render, canvas = document.getElementById('c'), tmp = document.createElement('canvas'), w = tmp.width = canvas.width, h = tmp.height = canvas.height, g = tmp.getContext('2d', {willReadFrequently: true}); await play(sc); let r = null;
    const grab = () => { g.drawImage(canvas, 0, 0); return g.getImageData(0, 0, w, h).data; };
    screen.render = function (scene, camera, ...rest) { render.call(this, scene, camera, ...rest); if (r) return; const {before, keepShadows} = this; this.before = null; this.keepShadows = true;
      const one = only => { const hidden = []; render.call(this, scene, camera, ...rest); const a = grab(); scene.traverseVisible(o => { if (only(o)) hidden.push(o); }); for (const o of hidden) o.visible = false; render.call(this, scene, camera, ...rest); const b = grab(); for (const o of hidden) o.visible = true;
        let n = 0, light = 0, rgb = 0; for (let i = 0; i < a.length; i += 4) { const x = a[i] - b[i], y = a[i + 1] - b[i + 1], z = a[i + 2] - b[i + 2], d = (Math.abs(x) + Math.abs(y) + Math.abs(z)) / 3; if (d < 6) continue; light += Math.abs(.2126 * x + .7152 * y + .0722 * z); rgb += d; n++; } return n ? {area: 100 * n / (w * h), light: light / n, colour: rgb / n} : null; };
      r = {all: one(o => 'friend' in o.userData || o.geometry?.attributes.cut || o.material?.name === 'foe' || o.userData.hull && o.geometry?.attributes._sn)}; Object.assign(this, {before, keepShadows}); };
    try { go(120); } finally { screen.render = render; over(); } return r?.all; }, SCENES[s]).catch(e => { bad.push(s + ': ' + e.message.slice(0, 600)); return null; });
  if (bad.length) said(bad); console.log(JSON.stringify(out)); await close(); })().catch(e => { console.error('FAILED', e.message.slice(0, 2000)); process.exit(1); });
