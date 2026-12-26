// The part of the recorder that costs time: it holds the notes of the last minute, and packs notes and film, away from the game's own thread.
import {Muxer, ArrayBufferTarget} from './mp4-muxer.js';
let length = 60, fps = 6, groups = [], errors = 0, film = null, work = Promise.resolve();
async function open(width, height) { // an encoder for one film
  if (!self.VideoEncoder) throw new Error('this browser has no VideoEncoder');
  for (const hardwareAcceleration of ['prefer-hardware', 'no-preference']) for (const c of ['avc1.4d401f', 'avc1.42e01f', 'vp09.00.31.08']) {
    const o = {codec: c, width, height, bitrate: 450000, framerate: fps, latencyMode: 'realtime', hardwareAcceleration, ...(c[0] === 'a' ? {avc: {format: 'avc'}} : {})};
    try { if (!(await VideoEncoder.isConfigSupported(o)).supported) continue; } catch { continue; }
    const f = {width, height, name: `${c} ${hardwareAcceleration}`, codec: c[0] === 'a' ? 'avc' : 'vp9', pictures: [], config: null, wrong: null, n: 0, at: new Map()};
    f.encoder = new VideoEncoder({output: (chunk, meta) => { if (meta?.decoderConfig) f.config = meta; const data = new Uint8Array(chunk.byteLength); chunk.copyTo(data); f.pictures.push({data, type: chunk.type, at: f.at.get(chunk.timestamp)}); }, error: e => { f.wrong = e.message; }}); f.encoder.configure(o); return f;
  }
  throw new Error('no film format this browser can write');
}
async function add({strip, stride, cells}) { // about a second of small pictures, in order. The seconds themselves come newest first, so each starts with a whole picture and they are put in order at the end
  for (const [i, {x, at}] of cells.entries()) {
    const fake = Math.round(film.n++ * 1e6 / fps); film.at.set(fake, at); // an encoder wants its times to go up
    const wide = film.width * 4, own = new Uint8Array(wide * film.height); for (let y = 0; y < film.height; y++) own.set(strip.subarray(y * stride + x * 4, y * stride + x * 4 + wide), y * wide); // cut out here: the iPhone does not follow VideoFrame's `layout`, and makes stripes
    const f = new VideoFrame(own, {format: 'RGBX', codedWidth: film.width, codedHeight: film.height, timestamp: fake}); film.encoder.encode(f, {keyFrame: i === 0}); f.close();
  }
  while (film.encoder.encodeQueueSize > 2 && !film.wrong) await new Promise(done => setTimeout(done, 2)); if (film.wrong) throw new Error(film.wrong);
}
async function pack() {
  await film.encoder.flush(); film.encoder.close(); const {config, codec, width, height, name} = film, pictures = film.pictures.sort((a, b) => a.at - b.at); if (!pictures.length || !config) throw new Error('no picture came out');
  const target = new ArrayBufferTarget(), first = pictures[0].at, muxer = new Muxer({target, video: {codec, width, height}, fastStart: 'in-memory', firstTimestampBehavior: 'offset'}); // no frameRate here: it would round the times
  pictures.forEach((q, i) => muxer.addVideoChunkRaw(q.data, q.type, q.at, (pictures[i + 1]?.at ?? q.at + 1e6 / fps) - q.at, i ? undefined : config)); muxer.finalize(); return {film: target.buffer, filmFrom: first / 1e6, pictures: pictures.length, codec: name};
}
async function zip(text) {
  const b = new Uint8Array(await new Response(new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()), out = [];
  for (let i = 0; i < b.length; i += 150000) { let s = ''; const q = b.subarray(i, i + 150000); for (let k = 0; k < q.length; k += 8192) s += String.fromCharCode(...q.subarray(k, k + 8192)); out.push(btoa(s)); } return out;
}
const inTurn = fn => { work = work.then(async () => { if (!film?.failed) await fn(); }).catch(e => { film = {failed: String(e.message || e)}; }); return work; }; // the film's steps never overlap
self.onmessage = e => take(e.data).catch(err => postMessage({id: e.data.id, log: null, failed: String(err.stack || err)}));
async function take(d) {
  if (d.start) ({length, fps} = d);
  else if (d.film) { work = work.then(() => { film = null; }); inTurn(async () => { film = await open(d.width, d.height); }); }
  else if (d.strip) { await inTurn(() => add(d)); postMessage({id: d.id, strip: film?.failed ? null : d.strip}, film?.failed ? [] : [d.strip.buffer]); }
  else if (d.pack) { let out = {}; await inTurn(async () => { out = await pack(); }); postMessage({id: d.id, noFilm: film?.failed, ...out}, out.film ? [out.film] : []); film = null; }
  else if (d.lines) {
    for (const l of d.lines) { if (l.startsWith('["k"')) groups.push({from: JSON.parse(l.slice(0, l.indexOf(',{')) + ']')[1], lines: []}); (groups.at(-1) || groups[groups.push({from: 0, lines: []}) - 1]).lines.push(l); if (l.includes('"error"')) errors++; }
    while (groups.length > 1 && groups[1].from <= d.T - length) groups.shift(); // whole groups, each starts with the full state
  } else if (d.save) { const text = groups.map(g => g.lines.join('\n')).join('\n'); postMessage({id: d.id, log: text ? await zip(text) : null, from: groups[0]?.from ?? 0, errors, bytes: text.length}); errors = 0; }
}
