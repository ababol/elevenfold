// Every program (shader) of the page is started here as soon as there is a renderer, long before the models are here: all at once, so that the
// graphics driver builds them side by side, and nobody ever waits for one. Their texts are in ../programs.js, written down by tools/programs.js, which plays the page and listens.
// three.js asks adopt() before it builds a program (tools/three.py). A text that is not in the list is built as ever.
// Stages: 0 the port, 1 the flight, 2 what the page draws up to the place where it waits for more models, 3 the rest of the way, 4 only somebody who took over
const DONE = 0x91B1; // COMPLETION_STATUS_KHR: the only question that never makes the page wait
export function startPrograms(R, phone) {
  const gl = R.getContext(), here = new Map, later = [], stage = [0, 1, 2, 3, 4].map(() => { let ok; const p = new Promise(r => { ok = r; }); p.done = ok; return p; });
  const P = {stage, starting: false, list: [], used: 0, others: [], get left() { return P.list.filter(q => !q.done).length; }, report: () => ({list: P.list.length, used: P.used, left: P.left, others: P.others, notUsed: [...here.values()].map(q => q.n)})};
  R.debug.checkShaderErrors = /[?&]debug\b/.test(location.search); // the three questions after every program, each a wait for the graphics process
  let soon = () => null; // a program that is asked for before its turn: it is started now and leaves the queue, or it would be built twice
  R.adopt = (vs, fs, first) => { const k = first + '\0' + vs + '\0' + fs, q = here.get(k) || soon(vs, fs, first); if (!q) { P.others.push(fs.slice(0, 160).replace(/\s+/g, ' ') + ' ' + vs.length + '/' + fs.length); return null; } here.delete(k); P.used++; return q; };
  const free = () => { for (const p of stage) p.done(); };
  const next = () => new Promise(r => { const c = new MessageChannel; c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); });
  const textOf = (runs, L) => { const o = []; for (let i = 0; i < runs.length; i += 2) o.push(L.slice(runs[i], runs[i] + runs[i + 1]).join('\n')); return o.join('\n'); };
  function start(q, L) { const text = runs => { const o = []; for (let i = 0; i < runs.length; i += 2) o.push(L.slice(runs[i], runs[i] + runs[i + 1]).join('\n')); return o.join('\n'); }, shader = (kind, t) => { const s = gl.createShader(kind); gl.shaderSource(s, t); gl.compileShader(s); return s; };
    q.begun = true; const [, , n, first, a, b] = q, vs = text(a), fs = text(b), o = {n, vs: shader(gl.VERTEX_SHADER, vs), fs: shader(gl.FRAGMENT_SHADER, fs), program: gl.createProgram(), done: false}; P.starting = true; gl.attachShader(o.program, o.vs); gl.attachShader(o.program, o.fs); if (first) gl.bindAttribLocation(o.program, 0, first); gl.linkProgram(o.program); P.starting = false; here.set(first + '\0' + vs + '\0' + fs, o); P.list.push(o); return o; }
  (async () => {
    if (!gl.getExtension('KHR_parallel_shader_compile')) return free(); // without it nobody can tell when one is ready: three.js builds them one by one as ever
    const {default: packed} = await import('../programs.js'), D = await new Response(new Blob([Uint8Array.from(atob(packed), c => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))).json(), L = D.lines.split('\n'), mine = phone ? 2 : 1, all = D.list.filter(q => q[0] & mine).sort((a, b) => a[1] - b[1]), of = [0, 1, 2, 3, 4].map(s => all.filter(q => q[1] === s)), going = of.map(() => []);
    let way = []; soon = (vs, fs, first) => { for (const s of [1, 2, 3, 4]) for (const q of of[s]) if (!q.begun && (q[3] || '') === (first || '') && textOf(q[5], L) === fs && textOf(q[4], L) === vs) { const o = start(q, L); going[s].push(o); way.push(o); gl.flush(); return o; } return null; };
    const wait = async s => { for (const o of going[s]) while (!built(o)) { if (gl.isContextLost()) return; await new Promise(r => setTimeout(r, 12)); } stage[s].done(); };
    // Never more than eight under way: the browser's own drawing needs the graphics process too, and stood behind all of them in the queue (a still picture for five seconds)
    const built = o => o.done ||= gl.getProgramParameter(o.program, DONE) !== false, begin = async s => { let t = performance.now(); for (const q of of[s]) { if (q.begun) continue; const o = start(q, L); going[s].push(o); way.push(o); gl.flush(); while ((way = way.filter(o => !built(o))).length >= 8) { if (gl.isContextLost()) return; await new Promise(r => setTimeout(r, 6)); t = performance.now(); } if (performance.now() - t > 7) { await next(); t = performance.now(); } } };
    await begin(0); gl.flush(); await wait(0); // the port first, it is on the screen before all others
    for (const s of [1, 2, 3, 4]) { await begin(s); wait(s); }
  })().catch(e => { console.warn('Programs', e); free(); });
  gl.canvas.addEventListener('webglcontextlost', () => { here.clear(); free(); });
  return P;
}
