// What a picture really costs, whatever the screen can show: the same moments of play, drawn one after the other as fast as they go, each one waited for until the graphics chip has finished it. For comparing WebGPU with WebGL (core/gpu/gpu.js).
// In the page, once the title screen is up:   await CHIP(['day1', 'night8', 'boss3'])   or CHIP.start([...]) and later CHIP.done
//   answers for each scene, in ms for one picture: code (our own code and the orders), whole (until the chip has finished), slow (1 in 20 takes longer than this), and per second what the screen would get at most
'use strict';
{
  const G = s => (0, eval)(s), wait = ms => new Promise(ok => setTimeout(ok, ms)), mean = l => l.reduce((a, b) => a + b, 0) / l.length, round = v => +v.toFixed(2);
  const CHIP = window.CHIP = async (scenes, {pictures = 240, level = 0, first = 90} = {}) => {
    const v = await import(new URL('view/view.js', document.baseURI).href), {renderer} = v.debug, gl = renderer.getContext(), px = new Uint8Array(4), out = [], was = window.auto; await v.rest.catch(() => {}); window.auto = false; v.quality.set(level);
    const finished = async () => { if (window.GPU) return GPU.device.queue.onSubmittedWorkDone(); gl.bindFramebuffer(gl.FRAMEBUFFER, null); renderer.state.reset?.(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); };
    for (const id of scenes) {
      G('held').clear(); window.menu.close(); document.getElementById('panel').hidden = true; G('state = "play"'); G('devJump')(id); G('views').snap = true; const code = [], whole = [];
      for (let n = -first; n < pictures; n++) { // the first ones make what is still missing
        const t = performance.now(); G('if (state === "play") { p.hp = K.maxHp; for (const w of town.walls) if (w.hp > 0) w.hp = Math.max(w.hp, w.max * .5); town.hall.hp = town.hall.max; }'); G('step(STEP); step(STEP)'); v.draw3(1 / 60, false); window.GPU?.flush(); const mid = performance.now(); await finished(); const end = performance.now(); if (n >= 0) { code.push(mid - t); whole.push(end - t); } if (n % 30 === 0) await wait(0);
      }
      const all = [...whole].sort((a, b) => a - b); out.push({scene: id, engine: window.GPU ? 'WebGPU' : 'WebGL', size: `${renderer.domElement.width}x${renderer.domElement.height}`, level: v.quality.level, code: round(mean(code)), whole: round(mean(whole)), middle: round(all[all.length >> 1]), slow: round(all[Math.floor(all.length * 0.95)]), perSecond: Math.round(1000 / mean(whole)), calls: renderer.info.render.calls, errors: window.GPU?.errors.length || 0});
    }
    window.auto = was; return out;
  };
  CHIP.start = (...a) => { CHIP.done = null; CHIP(...a).then(r => { CHIP.done = r; }, e => { CHIP.done = {error: e.stack || String(e)}; }); return true; };
}
