// How long a browser needs to make the game's drawing programs with WebGPU, and whether the picture stands still meanwhile. For core/gpu/gpu.js.
// In the page, once the title screen has stood for half a minute:   await PIPES()   or PIPES.start() and later PIPES.done
//   text: the program's text is read; first: its first pipeline; other: a second pipeline from the same modules, for a picture without smoothed edges; again: the same text once more; all in ms, middle and slowest of n
//   together: n new ones ordered at once, ms until the last is there; plain: how long an empty order takes, busy: the same while new ones are being made; sync: made the other way, until the next order is through
// seed: with the same number the texts are the same as last time, so a second start shows what the browser remembers
'use strict';
{
  const now = () => performance.now(), stat = l => { l = [...l].sort((a, b) => a - b); return `${l[l.length >> 1].toFixed(1)} / ${l.at(-1).toFixed(1)}`; };
  const PIPES = window.PIPES = async ({n = 10, seed = Math.random()} = {}) => {
    const {device, recipes, errors} = GPU, gl = (await import(new URL('view/view.js', document.baseURI).href)).debug.renderer.getContext(), texts = new Map([...gl.modules].map(([t, m]) => [m, t])), before = errors.length; let turn = 0;
    const big = recipes.filter(r => r.fragment && r.multisample.count > 1).sort((a, b) => texts.get(b.fragment.module).length - texts.get(a.fragment.module).length), pick = [...Array(n * 5).keys()].map(i => big[Math.floor(i * big.length / (n * 5))]).filter(Boolean), next = () => pick[turn++ * 7 % pick.length];
    const fresh = (r, hint) => { const k = (seed + turn * 0.001).toFixed(6), v = texts.get(r.vertex.module).replace(/const FLIP:f32=(-?1)\.0/, (_, a) => `const FLIP:f32=${a}.0000${k.slice(2)}`), f = texts.get(r.fragment.module).replace(/@fragment fn main\([^{]*\{/, a => `${a}if(dpdx(0.5)==${k}){discard;}`), make = code => device.createShaderModule({code, ...hint && {compilationHints: [{entryPoint: 'main', layout: r.layout}]}}); return {v, f, how: {...r, vertex: {...r.vertex, module: make(v)}, fragment: {...r.fragment, module: make(f)}}}; };
    const read = async q => Promise.all([q.vertex.module.getCompilationInfo(), q.fragment.module.getCompilationInfo()]), soft = q => ({...q, multisample: {count: 1}}), blank = async () => { const t = now(), e = device.createCommandEncoder(); device.queue.submit([e.finish()]); await device.queue.onSubmittedWorkDone(); return now() - t; };
    const T = {text: [], first: [], other: [], again: [], hintText: [], hintFirst: [], hintOther: [], plain: [], sync: []}, time = async (k, f) => { const t = now(); await f(); T[k].push(now() - t); };
    for (let i = 0; i < 8; i++) await time('plain', blank);
    for (let i = 0; i < n; i++) { let q; const r = next(); await time('text', () => (q = fresh(r), read(q.how))); await time('first', () => device.createRenderPipelineAsync(q.how)); await time('other', () => device.createRenderPipelineAsync(soft(q.how))); const m = code => device.createShaderModule({code}), w = {...q.how, vertex: {...q.how.vertex, module: m(q.v)}, fragment: {...q.how.fragment, module: m(q.f)}}; await time('again', () => device.createRenderPipelineAsync(w)); }
    for (let i = 0; i < n; i++) { let q; const r = next(); await time('hintText', () => (q = fresh(r, true), read(q.how))); await time('hintFirst', () => device.createRenderPipelineAsync(q.how)); await time('hintOther', () => device.createRenderPipelineAsync(soft(q.how))); }
    for (let i = 0; i < n; i++) { const q = fresh(next()); await read(q.how); await time('sync', async () => { device.createRenderPipeline(q.how); await blank(); }); }
    const list = [...Array(n)].map(() => fresh(next())); await Promise.all(list.map(q => read(q.how))); let t = now(), going = true; const all = Promise.all(list.map(q => device.createRenderPipelineAsync(q.how))).then(() => { going = false; return now() - t; }), busy = []; let gap = 0, last = now(); while (going) { busy.push(await blank()); await new Promise(ok => setTimeout(ok, 4)); gap = Math.max(gap, now() - last); last = now(); }
    return {n, made: recipes.length, ...Object.fromEntries(Object.entries(T).map(([k, l]) => [k, stat(l)])), together: Math.round(await all), busy: stat(busy), gap: Math.round(gap), errors: errors.slice(before).slice(0, 3)};
  };
  PIPES.start = (...a) => { PIPES.done = null; PIPES(...a).then(r => { PIPES.done = r; }, e => { PIPES.done = {error: e.stack || String(e)}; }); return true; };
}
