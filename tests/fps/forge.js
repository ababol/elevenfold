// WebGPU: what each new drawing program costs on a first visit. Run it before the page's own scripts (it waits for the engine), play, then: FORGED()
// Each line: [s since the start, ms in the helper, ms from the order until it was there, 'text' a new program text or 'same' (only another picture kind, blending or number of samples), samples, rank, KB of text]
(() => {
  const lines = [], texts = new Set(), look = setInterval(() => {
    const g = window.GPU, f = g?.forge; if (!f?.done || f.logged) return; f.logged = true; clearInterval(look); const done = f.done;
    f.done = function (n, fail) { const o = this.open.get(n), now = performance.now(); if (o) { const j = o.jobs[0], text = j.v + j.f, fresh = !texts.has(text); texts.add(text); lines.push([+(now / 1000).toFixed(1), Math.round(now - (o.begun || o.at)), Math.round(now - o.at), fresh ? 'text' : 'same', j.how.multisample.count, o.rank, Math.round(text.length / 1024), ...fail ? [fail] : []]); } return done.call(this, n, fail); };
  }, 20), mid = l => l.sort((a, b) => a - b)[l.length >> 1];
  window.FORGED = (all = false) => { const of = k => { const l = lines.filter(x => x[3] === k); return {n: l.length, middle: mid(l.map(x => x[1])), sum: l.reduce((a, x) => a + x[1], 0)}; }, f = GPU.forge, open = [...f.open.values()]; return JSON.stringify({text: of('text'), same: of('same'), open: open.length, line: f.line.length, free: f.free.length, workers: f.workers.length, busy: open.filter(o => o.begun).map(o => Math.round(performance.now() - o.begun)), openRanks: open.map(o => o.rank).reduce((a, r) => (a[r] = (a[r] || 0) + 1, a), {}), tries: 0, count: GPU.count, lines: all ? lines : lines.slice(-20)}); };
})();
