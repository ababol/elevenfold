// node programs.mjs OUT.js COMPUTER.json PHONE.json (each may be several, with commas) : the texts of all programs that tools/play.js heard, each line once, in the order the visitor meets them. See view/programs.js
import fs from 'fs'; import zlib from 'zlib';
const [,, out, ...files] = process.argv, lines = new Map, all = new Map, HOLD = 8;
const port = e => /define TONE_MAPPING|linearToOutputTexel[^}]*sRGBTransferOETF/.test(e.fs), cloud = e => /vec3 noon=/.test(e.fs), stageOf = e => e.pre === 0 || e.pre === 1 && port(e) ? 0 : port(e) || cloud(e) ? 1 : e.pre === 1 || typeof e.d === "number" && e.d <= HOLD ? 2 : typeof e.d === "number" ? 3 : 4; // the port and the flight draw straight to the screen: their programs end in sRGB
files.forEach((f, i) => { const L = f.split(',').flatMap(f => JSON.parse(fs.readFileSync(f))); let unused = 0; for (const e of L) { if (e.pre === undefined && e.d === undefined && !e.w) { unused++; continue; } // built and never drawn with
    const first = (e.bi || []).find(b => b[0] === 0)?.[1] || '', k = first + '\0' + e.vs + '\0' + e.fs, s = stageOf(e), n = [e.name || (e.fs.match(/SHADER_TYPE (\w+)/) || [])[1] || '?', e.d ?? 'load'].join('@'), q = all.get(k); if (q) { q.kinds |= 1 << i; q.stage = Math.min(q.stage, s); } else all.set(k, {kinds: 1 << i, stage: s, n, first, vs: e.vs, fs: e.fs}); }
  console.log(f, L.length, 'built,', unused, 'never drawn'); });
const runs = t => { const ids = t.split('\n').map(l => { if (!lines.has(l)) lines.set(l, lines.size); return lines.get(l); }), o = []; for (const i of ids) if (o.length && o.at(-2) + o.at(-1) === i) o[o.length - 1]++; else o.push(i, 1); return o; };
const list = [...all.values()].sort((a, b) => a.stage - b.stage).map(q => [q.kinds, q.stage, q.n, q.first, runs(q.vs), runs(q.fs)]);
const body = '// Written by tools/programs.mjs. Do not change by hand: {lines, list}, packed\nexport default "' + zlib.gzipSync(JSON.stringify({lines: [...lines.keys()].join('\n'), list}), {level: 9}).toString('base64') + '";\n'; fs.writeFileSync(out, body);
const n = (k, s) => list.filter(q => q[0] & k && q[1] === s).length; for (const k of [1, 2]) console.log(k === 1 ? 'computer' : 'phone', [0, 1, 2, 3, 4].map(s => 'stage ' + s + ': ' + n(k, s)).join(', '));
console.log(Math.round(body.length / 1000), 'KB, packed', Math.round(zlib.gzipSync(body, {level: 9}).length / 1000), 'KB');
