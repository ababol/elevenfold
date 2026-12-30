// WebGPU: what came just before each stop of the picture. Run it before the page's own scripts (it waits for the engine), play, then: STOPS()
// Each stop: [s since the start, ms long, ms of it in our own code, programs still open, what was ordered in the 3 s before it: [ms before the stop's end, what, ms the call took, which]]
(() => {
  const log = [], stops = []; let last = 0, own = 0;
  const note = (what, began, which) => { const now = performance.now(); log.push([now, what, Math.round(now - began), which]); if (log.length > 400) log.splice(0, 200); };
  const around = (o, k, what, which) => { const was = o[k]; o[k] = function (...a) { const t = performance.now(); try { return was.apply(this, a); } finally { note(what, t, which?.(...a)); } }; };
  const look = setInterval(() => {
    const g = window.GPU, f = g?.forge; if (!f || f.stops) return; f.stops = true; clearInterval(look); const gl = f.gl, name = j => `${j.h.id} x${j.how.multisample.count}`;
    around(gl, 'build', 'build', name); around(f, 'done', 'helper done', n => n); around(f, 'hire', 'helpers hired');
    const first = gl.first; gl.first = function (...a) { this.starter && !this.starter.noted && (() => { const s = this.starter; this.starter = (...b) => { const t = performance.now(); s(...b); note('first use', t, `x${b[1].multisample.count}`); const q = performance.now(); g.device.queue.onSubmittedWorkDone().then(() => { if (performance.now() - q > 100) note('first use finished', q); }); }; this.starter.noted = true; })(); return first.apply(this, a); };
    for (const k of ['createRenderPipeline', 'createTexture', 'createShaderModule']) around(g.device, k, k, d => d.size ? `${d.size} ${d.format}` : '');
    const post = Worker.prototype.postMessage; Worker.prototype.postMessage = function (m, ...a) { if (m?.how) note('helper begins', performance.now(), `${m.n} x${m.how.multisample.count}`); return post.call(this, m, ...a); };
  }, 5);
  const ask = window.requestAnimationFrame; window.requestAnimationFrame = f => ask.call(window, t => { const b = performance.now(); f(t); own = Math.max(own, performance.now() - b); });
  const tick = () => { const now = performance.now(), gap = now - last; if (last && gap > 120) stops.push([+(now / 1000).toFixed(1), Math.round(gap), Math.round(own), window.GPU?.forge?.open.size, log.filter(l => l[0] > now - gap - 3000 && (l[2] > 2 || !/^create/.test(l[1]))).map(l => [Math.round(now - l[0]), ...l.slice(1)])]); own = 0; last = now; ask.call(window, tick); }; ask.call(window, tick);
  window.STOPS = all => JSON.stringify(all ? log.map(l => [Math.round(l[0]), ...l.slice(1)]) : stops); // STOPS(true): the last orders, stop or not
})();
