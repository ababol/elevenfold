// ElevenFold: one strip of paper, eleven folds. Everything below follows scrollY; nothing holds the scroll.
import * as T from 'three';
import {createSong} from './kit/audio/song.js';
import {FLOORS, cover, strip, grain, band} from './backs.js';

const $ = (q, a = document) => a.querySelector(q), $$ = (q, a = document) => [...a.querySelectorAll(q)];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, ramp = (x, a, b) => clamp((x - a) / (b - a)), smooth = x => x * x * (3 - 2 * x), sr = (x, a, b) => smooth(ramp(x, a, b));
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(pointer: coarse)').matches;

// ---------- the score: everything in screens of scroll ----------
const INTRO = .55, STEP = 1.5, LIFT = .07, OPEN = .46, S = k => INTRO + k * STEP, END = S(11) + 1.1, FOLD = END + 1.45, SHIP = FOLD + 1.25, U = SHIP + .55;
const FASCIA = .115, DEEP = .44, LANE = .352, FEET = .036, THICK = .0035, PERSON = .165; // in panel heights
document.documentElement.style.setProperty('--screens', U + 1);

// ---------- canvas ----------
const canvas = $('#stage'), renderer = new T.WebGLRenderer({canvas, antialias: true, powerPreference: 'high-performance'});
renderer.outputColorSpace = T.SRGBColorSpace; renderer.toneMapping = T.NoToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.VSMShadowMap;
const scene = new T.Scene(), camera = new T.PerspectiveCamera(24, 1, .1, 90), sun = new T.DirectionalLight('#fff', 2.3), air = new T.HemisphereLight('#fff', '#fff', 1.5);
sun.castShadow = true; const SM = +new URLSearchParams(location.search).get('s') || (touch ? 1024 : 2048); sun.shadow.mapSize.set(SM, SM); sun.shadow.bias = -.0004; sun.shadow.normalBias = .004; sun.shadow.radius = 5; sun.shadow.blurSamples = 14; scene.add(sun, sun.target, air);
let ratio = Math.min(devicePixelRatio || 1, touch ? 1.5 : 2);

// ---------- paper ----------
const grainTex = new T.CanvasTexture(grain()); grainTex.wrapS = grainTex.wrapT = T.RepeatWrapping; grainTex.anisotropy = 4;
const G = {uGrain: {value: grainTex}, uGlow: {value: 0}, uLamp: {value: new T.Color('#ffe6c6')}};
function paper(o = {}) {
  const {bend = false, len = 1, crease = 0, glow = 1, print = 1, scale = 1.6, ...rest} = o, m = new T.MeshLambertMaterial({shadowSide: T.DoubleSide, ...rest});
  m.u = {uBend: {value: 0}, uLen: {value: len}, uCrease: {value: crease}, uBack: {value: new T.Color(0, 0, 0)}, uG: {value: glow}, uPrint: {value: print}, uScale: {value: scale}, uFade: {value: 0}, uFadeTo: {value: new T.Color('#8f8a99')}};
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, G, m.u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vQ, vG; uniform float uBend, uLen;').replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nfloat tB = position.y / uLen; objectNormal = normalize(objectNormal + vec3(0., -2. * uBend * tB / uLen * objectNormal.z, 0.));').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.z += uBend * tB * tB; vQ = position.xy; vG = ' + (m.u.uHalo ? 'vec2(position.x, position.y - position.z)' : 'position.xy') + ';');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vQ, vG; uniform sampler2D uGrain; uniform float uLen, uCrease, uGlow, uG, uPrint, uScale, uFade; uniform vec3 uBack, uLamp, uFadeTo;' + (m.u.uHalo ? 'uniform float uHalo, uHaloY, uHaloT;' : ''))
      .replace('#include <map_fragment>', `#include <map_fragment>
        float gr = texture2D(uGrain, vG * uScale).r, gr2 = texture2D(uGrain, vG.yx * uScale * .23 + .37).r;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.985, .955, .9), .045 * uPrint);
        diffuseColor.rgb *= .9 + .13 * gr + .08 * (gr2 - .5);
        diffuseColor.rgb = mix(diffuseColor.rgb, uFadeTo * dot(diffuseColor.rgb, vec3(.3, .6, .1)) * 1.9, uFade);
        if (uCrease > 0.) { float e = min(vQ.y, uLen - vQ.y) + (gr2 - .5) * .006 + (gr - .5) * .003, c = 1. - smoothstep(.001, .007, e); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.97, .94, .88), c * .75 * uCrease); }`)
      .replace('#include <emissivemap_fragment>', (m.u.uHalo ? 'vec2 hq = vec2(vQ.x * .62, (vQ.y - uHaloY) * uHaloT); totalEmissiveRadiance += vec3(.5, .27, .1) * uHalo * (.5 * exp(-dot(hq, hq) * 2.1) + .02);' : '') + 'vec2 lq = vec2(vQ.x * .9, vQ.y / uLen - .5); totalEmissiveRadiance += diffuseColor.rgb * (uBack + uLamp * uGlow * uG * (.25 + 1.2 * exp(-dot(lq, lq) * 3.2)) * (.86 + .28 * gr2));');
  };
  m.customProgramCacheKey = () => 'paper' + (m.u.uHalo ? 1 : 0); return m;
}
const loadImg = u => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = u; });
const asTex = i => { const t = new T.Texture(i); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; return t; };
const tex = async u => { const i = await loadImg(u); try { await i.decode(); } catch {} return asTex(i); };
const cTex = c => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
const flat = (w, h, front = true) => { const g = new T.PlaneGeometry(w, h, 1, 14); g.translate(0, h / 2, 0); if (!front) { const i = g.index.array; for (let a = 0; a < i.length; a += 3) [i[a], i[a + 1]] = [i[a + 1], i[a]]; const n = g.attributes.normal, uv = g.attributes.uv; for (let a = 0; a < n.count; a++) { n.setZ(a, -1); uv.setY(a, 1 - uv.getY(a)); } } return g; };

// ---------- state ----------
const V = new T.Vector3(), T2 = new T.Vector3();
let vw = 1, vh = 1, wide = true, W0 = 1.72, V0 = 1.5, h = [], w = [], base = [], tower, nodes = [], ship, sky, moon, segs = [], built = 0;
const small = {}, big = {}, mateTex = {}, freed = new Set(), spring = () => ({x: 0, v: 0}), lids = Array.from({length: 11}, spring), pops = Array.from({length: 12}, spring);
const pt = {x: 0, y: 0, sx: 0, sy: 0, t: -9, on: false}, dirOf = k => k & 1 ? -1 : 1;
let u = 0, su = 0, time = 0, sellaTex, target = 0;
function pull(s, to, dt, k = 150, d = 15) { const n = Math.max(1, Math.ceil(dt / .008)), q = dt / n; for (let i = 0; i < n; i++) { s.v += ((to - s.x) * k - s.v * d) * q; s.x += s.v * q; } }

function free3(o) { o?.traverse(c => { c.geometry?.dispose(); }); o?.removeFromParent(); }
function build() {
  built++; [tower, ship?.root, sky].forEach(free3); nodes = [];
  const aspect = vw / vh; wide = aspect > .95; W0 = wide ? 1.72 : .9;
  for (let k = 0; k < 12; k++) { h[k] = 1 - .016 * k; w[k] = W0 * (1 - .026 * k); base[k] = k ? base[k - 1] + h[k - 1] : 0; }
  V0 = Math.max(1.5, W0 * (wide ? 1.16 : 1.13) / aspect);
  tower = new T.Group(); scene.add(tower); let parent = tower;
  const white = '#f6efe0';
  for (let k = 0; k < 12; k++) {
    const n = {k, node: new T.Group(), pop: new T.Group(), layers: [], mats: []}; parent.add(n.node); nodes.push(n); n.node.position.y = k ? h[k - 1] : 0;
    const face = n.face = new T.Mesh(flat(w[k], h[k]), paper({color: white, len: h[k], crease: .5, glow: .6})); face.receiveShadow = true; n.node.add(face);
    const back = n.back = new T.Mesh(flat(w[k], h[k], false), paper({color: k ? FLOORS[k - 1].bg : '#e07f3a', len: h[k], crease: .8, glow: .25, print: .15})); back.castShadow = back.receiveShadow = true; n.node.add(back);
    // the four sheets of the pop-up
    const ph = h[k] * (1 - FASCIA), f = clamp(w[k] / ph / (1536 / 712), 0, 1), cx = clamp((wide ? .5 : [.42, .52, .55, .55, .55, .48, .22, .62, .3, .68, .62, .7][k]), f / 2, 1 - f / 2);
    n.uf = f; n.ux = cx - f / 2; n.ph = ph; n.fb = FASCIA * h[k]; const D = [.0, .17, .3, DEEP];
    for (let i = 0; i < 4; i++) {
      const tall = i < 3 ? ph : ph * .1, g = new T.PlaneGeometry(w[k], tall); g.translate(0, tall / 2, 0); const uv = g.attributes.uv; for (let a = 0; a < uv.count; a++) uv.setX(a, cx + (uv.getX(a) - .5) * f);
      const m = paper({map: null, color: white, alphaTest: i ? .5 : 0, len: h[k], glow: [1.75, .85, .24, .12][i], side: T.DoubleSide}), q = new T.Mesh(g, m); q.castShadow = i > 0; q.receiveShadow = true; q.visible = false; q.d = D[i] * h[k]; q.i = i; q.position.z = .003 * i; n.layers.push(q); n.pop.add(q);
      if (i === 1 || i === 2) { const e = new T.Mesh(g, m.clone()); e.material = paper({color: '#d9cfbd', alphaTest: .5, len: h[k], glow: .1}); e.position.z = -.007; e.visible = false; q.add(e); q.edge = e; } // the sheet's thickness
    }
    n.shelf = new T.Mesh(flat(w[k], DEEP * h[k]), paper({color: FLOORS[k].bg, side: T.DoubleSide, glow: .3, len: 1})); n.shelf.receiveShadow = n.shelf.castShadow = true; n.shelf.position.y = n.fb; n.pop.add(n.shelf);
    n.strip = new T.Mesh(new T.PlaneGeometry(w[k], n.fb).translate(0, n.fb / 2, 0), paper({color: FLOORS[k].bg, side: T.DoubleSide, glow: .22, len: 1, print: .3})); n.strip.castShadow = n.strip.receiveShadow = true; n.pop.add(n.strip);
    n.node.add(n.pop); if (k < 11) mate(n); extras(n);
    parent = n.node;
  }
  skyAndDesk(); ship = makeShip(); path(); for (const k in small) dress(+k, small[k], 0); for (const k in inner) lining(+k); covers();
}
// ---------- the print on the sheet: only made when it is about to be seen ----------
const jobs = []; let backsDone = {};
function covers() {
  backsDone = {}; const b = built, px = Math.min(1500, Math.max(900, vw * ratio * (wide ? .72 : 1.05)));
  for (let k = 0; k < 12; k++) jobs.push([k, () => { if (b !== built) return; const n = nodes[k];
    n.strip.material.map = cTex(strip(k, Math.min(1800, px * 1.15), w[k] / n.fb, freed.has(k))); n.strip.material.color.set('#fff'); n.strip.material.needsUpdate = true;
    if (k < 11) { const m = nodes[k + 1].back.material; m.map = cTex(cover(k, px, w[k + 1] / h[k + 1])); m.color.set('#fff'); m.needsUpdate = true; if (ship) ship.print(k + 1, m.map); } else if (ship) ship.print(0, null); backsDone[k] = 1; }]);
  jobs.sort((a, b) => Math.abs(a[0] - su / STEP) - Math.abs(b[0] - su / STEP)); jobs.shift()?.[1](); jobs.shift()?.[1]();
}
function dress(k, set, sharp) { const n = nodes[k]; if (!n) return; n.layers.forEach((q, i) => { q.material.map = set[i]; q.material.color.set('#fff'); q.material.needsUpdate = !q.ready; q.ready = true; if (q.edge) { q.edge.material.alphaMap = null; q.edge.material.map = set[i]; q.edge.material.needsUpdate = true; q.edge.visible = true; } }); n.sharp = sharp; }
const id = (p, k, i) => `paper/${p}${String(k).padStart(2, '0')}-${i}.webp`;
async function getSmall(k) { if (small[k]) return; const s = await Promise.all([0, 1, 2, 3].map(i => tex(id('s', k, i)))); small[k] = s; if (!nodes[k]?.sharp) dress(k, s, 0); }
async function getBig(k) { if (big[k]) return; big[k] = 'wait'; try { const s = await Promise.all([0, 1, 2, 3].map(i => tex(id('f', k, i)))); big[k] = s; for (const t of s) { await frame(); renderer.initTexture(t); } dress(k, s, 1); } catch { delete big[k]; } }
function dropBig(k) { const s = big[k]; if (Array.isArray(s) && small[k]) { dress(k, small[k], 0); s.forEach(t => t.dispose()); delete big[k]; } }
const frame = () => new Promise(r => requestAnimationFrame(r));

// ---------- the locked musicians ----------
const cageCanvas = (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 560; const g = c.getContext('2d'); const bars = (col, x) => { g.strokeStyle = g.fillStyle = col; g.lineCap = 'round'; g.lineJoin = 'round'; for (let i = 0; i < 5; i++) { const X = 76 + i * 90, top = 48 + Math.abs(i - 2) ** 2 * 26; if (i === 2) continue; g.lineWidth = 15 + x; g.beginPath(); g.moveTo(X, top + 20); g.lineTo(X, 520); g.stroke(); } g.lineWidth = 26 + x; g.beginPath(); g.moveTo(58, 524); g.lineTo(454, 524); g.moveTo(66, 190); g.quadraticCurveTo(70, 40, 256, 34); g.quadraticCurveTo(442, 40, 446, 190); g.stroke(); g.beginPath(); g.moveTo(66, 400); g.lineTo(446, 400); g.stroke(); }; bars('#fdf8ec', 12); bars('#4b2c46', 0); g.strokeStyle = 'rgba(255,255,255,.12)'; return c; })();
const lockCanvas = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), d = (r, col, y = 150) => { g.fillStyle = col; g.beginPath(); g.arc(128, y, r, 0, 7); g.fill(); }; g.lineWidth = 48; g.strokeStyle = '#fdf8ec'; g.beginPath(); g.arc(128, 82, 44, Math.PI, 0); g.lineTo(172, 130); g.moveTo(84, 82); g.lineTo(84, 130); g.stroke(); d(98, '#fdf8ec'); g.lineWidth = 24; g.strokeStyle = '#0a2453'; g.beginPath(); g.moveTo(84, 130); g.lineTo(84, 82); g.arc(128, 82, 44, Math.PI, 0); g.lineTo(172, 130); g.stroke(); d(86, '#0a2453'); d(62, '#e07f3a', 153); d(44, '#f7ad4e', 156); d(27, '#ffdf98', 160); return c; })();
const cageTex = cTex(cageCanvas), lockTex = cTex(lockCanvas), noteTex = cTex((() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); const n = (s, col) => { g.strokeStyle = g.fillStyle = col; g.lineWidth = 9 + s; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.ellipse(44, 92, 15 + s / 2, 11 + s / 2, -.4, 0, 7); g.fill(); g.beginPath(); g.moveTo(57, 90); g.lineTo(57, 26); g.quadraticCurveTo(88, 34, 84, 62); g.stroke(); }; n(14, '#fdf8ec'); n(0, '#0a2453'); return c; })());
const SPAN = [2.1, 2.3, 2.6, 2.3, 2.4, 2.1, 2.7, 2.9, 2.4, 2.5, 2.8];
const cardUV = (g, i, cols, rows) => { const uv = g.attributes.uv, x = i % cols, y = i / cols | 0; for (const [a, X, Y] of [[0, 0, 1], [1, 1, 1], [2, 0, 0], [3, 1, 0]]) uv.setXY(a, (x + X) / cols, 1 - (y + 1 - Y) / rows); uv.needsUpdate = true; };
function mate(n) {
  const k = n.k, d = dirOf(k), p = PERSON * h[k] * (wide ? 1 : 1.06), s = SPAN[k] * p * 1.14, g = n.mate = new T.Group(); g.position.set(d * w[k] * (wide ? .2 : .22), n.fb + FEET * h[k], (LANE - .035) * h[k]);
  const q = n.doll = new T.Mesh(new T.PlaneGeometry(s, s).translate(0, s * .42, 0), paper({color: '#fff', alphaTest: .5, side: T.DoubleSide, len: 1, glow: .3, print: .3})); q.castShadow = q.receiveShadow = true; q.visible = false; q.scale.x = -d; g.add(q);
  const ch = 1.95 * p, cw = ch * 512 / 560 * [1, 1, 1.18, 1.05, 1.15, 1, 1.3, 1.1, 1.12, 1, 1.25][k], y = k === 7 || k === 1 ? 1.25 : 1;
  const c = n.cage = new T.Mesh(new T.PlaneGeometry(cw, ch * y).translate(0, ch * y / 2, 0), paper({map: cageTex, alphaTest: .5, side: T.DoubleSide, len: 1, glow: .12, print: .3})); c.castShadow = c.receiveShadow = true; c.position.set(0, -.012 * h[k], .035 * h[k]); g.add(c);
  const L = n.lock = new T.Mesh(new T.PlaneGeometry(.6 * p, .6 * p), paper({map: lockTex, alphaTest: .5, side: T.DoubleSide, len: 1, glow: .55, print: 0})); L.castShadow = true; L.home = new T.Vector3(0, ch * y * .27, .055 * h[k]); L.position.copy(L.home); g.add(L); n.pop.add(g);
  n.freeT = freed.has(k) ? 9 : 0; if (mateTex[k]) putMate(k);
}
const inner = {}; async function getInner(k) { if (inner[k]) return; inner[k] = 1; const t = await tex(`paper/c${String(k).padStart(2, '0')}.webp`), n = nodes[k]; inner[k] = t; lining(k); void n; }
function lining(k) { const t = inner[k]; if (!t?.image || !ship) return; const m = ship.gores[k].front.material; t.repeat.set(nodes[k].uf, -1); t.offset.set(nodes[k].ux, 1); m.map = t; m.color.set('#fff'); m.needsUpdate = true; }
async function getMate(k) { if (k > 10 || mateTex[k]) return; mateTex[k] = 'wait'; const t = await tex(`paper/m${String(k).padStart(2, '0')}.webp`); mateTex[k] = t; putMate(k); }
function putMate(k) { const n = nodes[k], t = mateTex[k]; if (t === 'wait') return; n.doll.material.map = t; n.doll.material.needsUpdate = true; n.doll.visible = true; n.fr = -1; }

// ---------- what every floor does ----------
const ringTex = cTex((() => { const c = document.createElement('canvas'); c.width = 160; c.height = 256; const g = c.getContext('2d'); g.translate(80, 128); g.fillStyle = '#8fdbe8'; g.beginPath(); g.ellipse(0, 0, 50, 98, 0, 0, 7); g.fill(); g.fillStyle = '#b9ecf2'; g.beginPath(); g.ellipse(6, 6, 24, 58, 0, 0, 7); g.fill(); for (const [l, col] of [[44, '#fdf8ec'], [30, '#8a5a1c'], [22, '#f0b445'], [6, '#fff0b8']]) { g.lineWidth = l; g.strokeStyle = col; g.beginPath(); g.ellipse(0, 0, 50, 98, 0, 0, 7); g.stroke(); } return c; })());
const bubbleTex = cTex((() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#fdf8ec'; g.beginPath(); g.arc(128, 128, 122, 0, 7); g.fill(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(128, 128, 82, 0, 7); g.fill(); g.globalCompositeOperation = 'source-over'; g.lineWidth = 22; g.strokeStyle = '#7fd4e6'; g.beginPath(); g.arc(128, 128, 102, 0, 7); g.stroke(); g.lineWidth = 12; g.lineCap = 'round'; g.strokeStyle = '#fff'; g.beginPath(); g.arc(128, 128, 102, 3.5, 4.5); g.stroke(); return c; })());
const magnetTex = cTex((() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); const u2 = (l, col, a, b) => { g.lineWidth = l; g.strokeStyle = col; g.beginPath(); g.moveTo(70, a); g.lineTo(70, 128); g.arc(128, 128, 58, Math.PI, 0, true); g.lineTo(186, b); g.stroke(); }; u2(78, '#fdf8ec', 12, 12); u2(56, '#d8432e', 22, 22); g.fillStyle = '#e9ecef'; g.fillRect(42, 22, 56, 42); g.fillRect(158, 22, 56, 42); return c; })());
const cloudTex = cTex((() => { const c = document.createElement('canvas'); c.width = 384; c.height = 192; const g = c.getContext('2d'), P = [[70, 112, 40], [122, 84, 50], [190, 70, 54], [256, 84, 50], [312, 112, 40], [190, 118, 60], [122, 122, 44], [262, 122, 44]]; for (const [e, col] of [[13, '#fdf8ec'], [0, '#c4d6ef']]) { g.fillStyle = col; for (const [x, y, r] of P) { g.beginPath(); g.arc(x, y, r + e, 0, 7); g.fill(); } } g.fillStyle = '#eaf1fb'; for (const [x, y, r] of P) { g.beginPath(); g.arc(x - 3, y - 7, r - 9, 0, 7); g.fill(); } return c; })());
const card = (t, x, y, o = {}) => { const q = new T.Mesh(new T.PlaneGeometry(x, y), paper({map: t, alphaTest: .5, side: T.DoubleSide, len: 1, glow: .3, print: .2, ...o})); q.castShadow = q.receiveShadow = true; return q; };
function pinwheel(r, cols) { const g = new T.Group(); for (let i = 0; i < 4; i++) { const b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute([0, 0, .02, r, 0, 0, r * .72, r * .72, 0, 0, 0, .02, r * .72, r * .72, 0, r * .3, r * .55, .13 * r], 3)); b.setAttribute('uv', new T.Float32BufferAttribute(new Array(12).fill(0), 2)); b.computeVertexNormals(); const q = new T.Mesh(b, paper({color: cols[i % 2], side: T.DoubleSide, len: 1, glow: .2})); q.rotation.z = i * Math.PI / 2; q.castShadow = true; g.add(q); } const c = new T.Mesh(new T.CircleGeometry(r * .13, 16), paper({color: '#0a2453', len: 1})); c.position.z = .05; g.add(c); return g; }
function origamiBird(s = 1) { // a cormorant, folded from a square: body, neck, two wings, tail
  const g = new T.Group(), tri = (p, c) => { const b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute(p.map(x => x * s), 3)); b.setAttribute('uv', new T.Float32BufferAttribute(new Array(p.length / 3 * 2).fill(0), 2)); b.computeVertexNormals(); const q = new T.Mesh(b, paper({color: c, side: T.DoubleSide, len: 1, glow: .35})); q.castShadow = true; return q; }, A = '#f6efe0', B = '#9fb6d8', C = '#f7ad4e';
  g.add(tri([-.5, .02, 0, .32, -.02, .05, 0, .13, 0, -.5, .02, 0, .1, -.13, 0, .32, -.02, .05], A), tri([.2, .03, .03, .34, -.03, .02, .62, .26, 0], B), tri([.62, .26, 0, .56, .2, 0, .84, .22, 0], C), tri([-.45, .02, 0, -.78, .1, .08, -.76, -.04, -.06], B));
  g.wings = [1, -1].map(m => { const q = tri([-.24, .05, 0, .22, .05, 0, -.08, .1, m * .72], m > 0 ? A : B); g.add(q); return q; }); return g;
}
let bird;
function extras(n) {
  const k = n.k, H = h[k], d = dirOf(k), z = LANE * H, y = n.fb; n.x = {}; const add = (o, X, Y, Z) => { o.position.set(X, Y, Z); n.pop.add(o); return o; };
  if (k === 1) { n.x.pin = [[-.38, .5, .15, ['#e8543a', '#fdf8ec']], [.4, .56, .19, ['#1e7f86', '#ffdf98']]].map(([X, Y, r, c]) => { const stick = new T.Mesh(new T.PlaneGeometry(.014, Y * H).translate(0, Y * H / 2, 0), paper({color: '#fdf8ec', side: T.DoubleSide, len: 1})); stick.castShadow = true; add(stick, X * w[k], y, z - .06); return add(pinwheel(r * H, c), X * w[k], y + Y * H, z - .035); }); }
  if (k === 2) n.x.cloud = add(card(cloudTex, .3 * H, .15 * H), 0, y, z + .012);
  if (k === 5) { n.x.in = add(card(ringTex, .19 * H, .3 * H), -d * w[k] * .03, y + .52 * H, z); n.x.out = add(card(ringTex, .19 * H, .3 * H), d * w[k] * .31, y + .7 * H, z); }
  if (k === 7) { n.x.bub = [0, 1, 2, 3].map(i => add(card(bubbleTex, .2 * H, .2 * H), 0, 0, z + .01)); n.x.catch = add(card(bubbleTex, .3 * H, .3 * H), 0, y + .3 * H, z + .012); }
  if (k === 10) n.x.mag = [[-.02, .72, 0], [.42, .5, 0]].map(([X, Y]) => add(card(magnetTex, .19 * H, .19 * H), d * w[k] * X, y + Y * H, z));
}

// ---------- backdrop, desk, paper moon ----------
let backdrop; const teal = new T.Color('#0b7672');
function skyAndDesk() {
  if (!backdrop) { const p = []; for (let i = 0; i <= 14; i++) p.push([14 - i * 1.0, 0]); for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI / 2; p.push([-.25 - Math.sin(a) * .62, .62 - Math.cos(a) * .62]); } for (let i = 1; i < 30; i++) p.push([-.87, .62 + i * .9]);
    const g = new T.PlaneGeometry(1, 1, 1, p.length - 1), pos = g.attributes.position; for (let r = 0; r < p.length; r++) for (let c = 0; c < 2; c++) pos.setXYZ(r * 2 + c, c ? 44 : -44, p[r][1], p[r][0]); g.setIndex(Array.from({length: p.length - 1}, (_, r) => [r * 2, r * 2 + 1, r * 2 + 2, r * 2 + 1, r * 2 + 3, r * 2 + 2]).flat()); g.computeVertexNormals();
    backdrop = new T.Mesh(g, paper({color: '#0b7672', side: T.DoubleSide, len: 1, glow: 0, print: 0, scale: .7})); backdrop.material.u.uHalo = {value: 0}; backdrop.material.u.uHaloY = {value: 0}; backdrop.material.u.uHaloT = {value: 1}; backdrop.receiveShadow = true; scene.add(backdrop); }
  sky = new T.Group(); scene.add(sky); moon = new T.Mesh(new T.CircleGeometry(1, 96), paper({color: '#f2d56c', len: 2, glow: 0, print: 0})); moon.castShadow = moon.receiveShadow = true; sky.add(moon);
  const cut = (pts, col, z) => { const s = new T.Shape(); s.moveTo(...pts[0]); s.bezierCurveTo(...pts[1]); s.bezierCurveTo(...pts[2]); const m = new T.Mesh(new T.ShapeGeometry(s, 40), paper({color: col, side: T.DoubleSide, len: 2, glow: 0, print: 0})); m.castShadow = m.receiveShadow = true; m.position.z = z; return m; };
  const st = new T.Shape(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + Math.PI / 2, q = i & 1 ? .3 : 1; st[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } sky.stars = new T.InstancedMesh(new T.ShapeGeometry(st), paper({color: '#ffe9b8', len: 2, glow: 0, print: 0}), 46); sky.stars.castShadow = true; sky.stars.frustumCulled = false; { let sd = 7; const rn = () => (sd = sd * 16807 % 2147483647) / 2147483647, m4 = new T.Matrix4(), e = new T.Euler(); for (let i = 0; i < 46; i++) { const x = (rn() - .5) * (wide ? 19 : 9), r0 = .035 + .06 * rn() ** 2; m4.makeRotationFromEuler(e.set(0, 0, rn())); m4.scale(T2.set(r0, r0, 1)); m4.setPosition(Math.abs(x) < 1.1 ? x + Math.sign(x) * 1.3 : x, 1.6 + rn() * 11, -.8); sky.stars.setMatrixAt(i, m4); } } sky.add(sky.stars);
  sky.clouds = [-1, 1].flatMap(m => [[.42, 0, '#f0785a', 1], [.2, -.2, '#f7b58a', .82], [.02, -.34, '#f0785a', .6]].map(([y, o, c, l], i) => { const q = cut([[0, .16], [.5, .2, 1.1, .02, 1.75, 0], [1.1, -.06, .4, -.02, 0, -.07]], c, .06 + i * .05); q.scale.set(-m * l * 1.5, l * 1.1, 1); q.home = [m, y, i]; sky.add(q); return q; }));
}

// ---------- Sella, a paper doll ----------
const FR = Object.fromEntries(['stand', ...Array.from({length: 12}, (_, i) => 'run' + i), 'up', 'down', 'flip0', 'flip1', 'flip2', 'flip3', 'flip4', 'flip5', 'aim0', 'aim1', 'aim2', 'aim3', 'aim4', 'loose', 'cheer', 'sit', 'catch'].map((n, i) => [n, i]));
const sella = {g: new T.Group(), turn: spring(), face: 1, frame: -1, shot: -9, joy: -9, x: 0, y: 0, z: 0, run: 0, moving: false};
sella.card = new T.Mesh(new T.PlaneGeometry(1, 1).translate(0, .5 - .1815, 0), paper({alphaTest: .5, len: 1, glow: .3, print: .2, side: T.DoubleSide})); sella.card.castShadow = sella.card.receiveShadow = true; sella.edge = new T.Mesh(sella.card.geometry, paper({color: '#cfc4b0', alphaTest: .5, len: 1, side: T.DoubleSide, print: 0})); sella.edge.position.z = -.012; sella.g.add(sella.card, sella.edge); scene.add(sella.g); sella.g.visible = false;
function path() {
  const feet = k => base[k] + (FASCIA + FEET) * h[k], z = k => LANE * h[k], at = (k, x) => [x * w[k], feet(k), z(k)]; segs = []; let p = [w[0] * .3, h[0] + .012, .02]; const go = (type, a, b, to, face) => { segs.push({type, a, b, from: p, to, face}); p = to; };
  go('sit', -9, .1, p, -1); go('jump', .1, .42, [-w[0] * .5 - (wide ? .3 : .02), 0, wide ? .3 : .62], -1); go('stay', .42, S(0) + .38 * STEP, p, 1);
  for (let k = 0; k < 12; k++) { const d = dirOf(k), s = q => S(k) + q * STEP; go('jump', s(.38), s(.54), at(k, -d * .36), d); go('run', s(.54), s(.66), at(k, k < 11 ? -d * .2 : 0), d); if (k === 11) break; go('stay', s(.66), s(.94), p, d); go('run', s(.94), s(1.16), at(k, d * .36), d); go('stay', s(1.16), s(1.38), p, d); }
  go('stay', S(11) + .66 * STEP, FOLD + .08, p, 1); go('jump', FOLD + .08, FOLD + .95, () => ship.seat(), 1); go('ride', FOLD + .95, 99, () => ship.seat(), 1);
}
function moveSella(dt) {
  let s = segs.find(s => su < s.b) || segs.at(-1); const q = s.b > 90 ? 1 : ramp(su, s.a, s.b), res = p => typeof p === 'function' ? p() : p, A = res(s.from), B = res(s.to), was = sella.x; let x = lerp(A[0], B[0], q), y = lerp(A[1], B[1], q), z = lerp(A[2], B[2], q), fr = 'stand';
  const k = floorAt(), H = h[clamp(k, 0, 11)], size = PERSON * 2.7 * H * (wide ? 1 : 1.06); let lift = 0;
  if (s.type === 'jump') { y += Math.sin(q * Math.PI) * (s.b === .42 ? .26 : .34) + (s.to === s.from ? 0 : 0); fr = q <= 0 ? 'stand' : q < .22 ? 'up' : q > .74 ? 'down' : calm ? 'up' : 'flip' + clamp(Math.floor((q - .22) / .52 * 6), 0, 5); if (q >= 1) fr = 'stand'; z += Math.sin(q * Math.PI) * .2; }
  if (s.type === 'run') { const e = smooth(q); x = lerp(A[0], B[0], e); }
  if (k === 2 && s.type === 'stay') lift = .11 * H * smooth(ramp(su, s.a, s.a + .12) * (1 - ramp(su, s.b - .12, s.b)));
  const dx = x - was; sella.run += Math.abs(dx); const moving = Math.abs(dx) > .0006 * (dt * 60);
  if (s.type === 'run') { fr = moving || !calm && Math.abs(target - su) > .004 ? 'run' + Math.floor(sella.run / (size / 2.7) / 3.83 * 12 * 1.15) % 12 : 'stand'; }
  if (s.type === 'jump' || moving) { sella.face = s.type === 'jump' && Math.abs(B[0] - A[0]) < .3 ? s.face : Math.sign(dx) || sella.face; } else sella.face = s.face;
  if (s.type === 'sit') fr = 'sit';
  const quiet = !moving && (s.type === 'stay' || s.type === 'run'), aimed = pt.on && time - pt.t < 4 && k >= 0;
  if (quiet || s.type === 'ride') { if (aimed && s.type !== 'ride') { const a = aimAt(pt.wx - x, pt.wy - (y + lift + size * .4)); sella.face = pt.wx < x ? -1 : 1; fr = a; } }
  if (time - sella.shot < .42) { fr = time - sella.shot < .16 ? aimAt(sella.aim[0], sella.aim[1]) : 'loose'; sella.face = Math.sign(sella.aim[0]) || sella.face; } else if (quiet && time - sella.joy < 1.5 && time > sella.joy) fr = 'cheer'; else if (quiet && time - sella.got < .5) fr = 'catch';
  if (s.type === 'ride') fr = 'stand'; if (k === 11 && s.type === 'stay' && su > S(11) + .74 * STEP && !aimed) fr = 'sit';
  const n = FR[fr]; if (n !== sella.frame) { sella.frame = n; cardUV(sella.card.geometry, n, 8, 4); }
  if (calm) sella.turn.x = sella.face < 0 ? Math.PI : 0; else pull(sella.turn, sella.face < 0 ? Math.PI : 0, dt, 210, 21);
  sella.x = x; sella.y = y + lift; sella.z = z; sella.size = size; sella.lift = lift; sella.g.position.set(x, y + lift, z); sella.g.scale.setScalar(size * (s.type === 'ride' ? ship.k : 1)); sella.g.rotation.y = sella.turn.x; sella.edge.position.z = sella.turn.x > Math.PI / 2 ? .012 : -.012;
  sella.card.material.u.uBend.value = 0; sella.g.visible = !!sellaTex && !(s.type === 'ride' && ship.k < .05);
}
const aimAt = (dx, dy) => { const a = Math.atan2(dy, Math.abs(dx)) * 180 / Math.PI; return 'aim' + clamp(Math.round((75 - a) / 25), 0, 4); };
const floorAt = () => { for (let k = 11; k >= 0; k--) if (su >= S(k) + .34 * STEP) return k; return -1; };

// ---------- the airship: the same strip, bent at its eleven folds until it closes ----------
function makeShip() {
  const root = new T.Group(); root.visible = false; scene.add(root); const cy = (base[11] + h[11]) / 2, L = wide ? 1.95 : 1.5, hz = wide ? .235 : .215, NX = 30, gores = [];
  const skin = new T.Group(); root.add(skin);
  for (let j = 0; j < 12; j++) { const g = new T.PlaneGeometry(1, 1, NX, 2), i = g.index.array.slice(), back = new T.Mesh(g, paper({color: j ? FLOORS[j - 1].bg : '#e07f3a', side: T.BackSide, len: 1, glow: .12, print: .2, scale: 2.2})), front = new T.Mesh(g, paper({color: '#f6efe0', side: T.FrontSide, len: 1, glow: .3})); void i; back.castShadow = back.receiveShadow = front.receiveShadow = true; back.frustumCulled = front.frustumCulled = false; skin.add(back, front); gores.push({g, back, front, uv0: g.attributes.uv.array.slice()}); }
  const tri = (p, c) => { const b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute(p, 3)); b.setAttribute('uv', new T.Float32BufferAttribute(new Array(p.length / 3 * 2).fill(0), 2)); b.computeVertexNormals(); const q = new T.Mesh(b, paper({color: c, side: T.DoubleSide, len: 1, glow: 0, print: .2})); q.castShadow = q.receiveShadow = true; return q; };
  const fins = [['#eeb03f', 0], ['#cf5533', 1], ['#2c6a5f', 2]].map(([c, i]) => { const q = tri([0, 0, 0, -.42, 0, 0, -.5, .3, 0, 0, 0, 0, -.5, .3, 0, -.3, .3, 0], c); q.i = i; root.add(q); return q; });
  // a paper boat under it
  const boat = new T.Group(), a = wide ? .46 : .42, b = .1, t = .16; boat.add(tri([-a, t, 0, a, t, 0, a * .55, 0, b * .5, -a, t, 0, a * .55, 0, b * .5, -a * .55, 0, b * .5], '#fdf3dc'), tri([-a, t, 0, -a * .6, t * .55, b * 1.25, a * .6, t * .55, b * 1.25, -a, t, 0, a * .6, t * .55, b * 1.25, a, t, 0], '#0a2453'), tri([-a, t, 0, a * .55, 0, -b * .5, a, t, 0, -a, t, 0, -a * .55, 0, -b * .5, a * .55, 0, -b * .5], '#d9cfbd'), tri([-a * .55, 0, b * .5, a * .55, 0, b * .5, a * .6, t * .55, b * 1.25, -a * .55, 0, b * .5, a * .6, t * .55, b * 1.25, -a * .6, t * .55, b * 1.25], '#f6e6c4')); root.add(boat);
  const ropes = [-1, 1].flatMap(x => [-1, 1].map(z => { const m = new T.Mesh(new T.CylinderGeometry(.0035, .0035, 1, 5), paper({color: '#fdf3dc', len: 1})); m.x = x; m.z = z; root.add(m); return m; }));
  const O = {root, gores, cy, L, hz, k: 0, a, t, boat, fins, riders: [], y: 0,
    print(j, map) { const m = gores[j].back.material; m.map = cTex(band(j, j === 1 ? 1300 : 800, L / hz)); m.color.set('#fff'); void map; m.needsUpdate = true; },
    seat() { return [root.position.x + a * .42 * O.k, root.position.y + boat.position.y + t * .45 * O.k, root.position.z + .02]; }};
  return O;
}
function moveShip(dt) {
  const p = ramp(su, FOLD, SHIP), on = p > .16; ship.root.visible = on; if (!on) { ship.k = 0; if (!ship.root.position.y) ship.root.position.set(0, ship.cy, .4); return; }
  const c = smooth(ramp(p, .16, .62)), sh = smooth(ramp(p, .18, .6)), tp = smooth(ramp(p, .5, .82)), sp = smooth(ramp(p, .5, .9)), kk = ramp(p, .74, .98), pop = kk <= 0 ? 0 : 1 - Math.pow(2, -9 * kk) * Math.cos(kk * 8.5) * (calm ? 0 : 1), {L, hz, gores} = ship;
  const dl = c * Math.PI / 6, HH = gores.map((_, j) => lerp(h[j], hz, sh)), R = hz / 2 / Math.sin(Math.PI / 12) * .97, cz = lerp(0, R, c); let y = 0, z = 0; const rows = []; // walk along the strip, starting in its middle so it bends evenly
  const half = (from, step) => { let py = 0, pz = 0; for (let j = from; j >= 0 && j < 12; j += step) { const th = (j - 5.5) * dl, dy = Math.cos(th) * HH[j] * step, dz = Math.sin(th) * HH[j] * step; rows[j] = step > 0 ? [[py, pz], [py + dy, pz + dz]] : [[py + dy, pz + dz], [py, pz]]; py += dy; pz += dz; } }; half(6, 1); half(5, -1); void y; void z;
  const spin = -sp * .84, cs = Math.cos(spin), sn = Math.sin(spin), NX = 30;
  gores.forEach((o, j) => { const P = o.g.attributes.position, uv = o.g.attributes.uv, [a, b] = rows[j], part = 1, v0 = 0; for (let r = 0; r < 3; r++) { const t = 1 - r / 2; for (let i = 0; i <= NX; i++) { const X = i / NX * 2 - 1, ww = lerp(w[j], L, sp), xs = X * ww / 2, q = X > 0 ? Math.pow(1 - Math.pow(X, 2.3), .62) : Math.pow(1 - Math.pow(-X, 1.9), .8), f = lerp(1, q * .985 + .015, tp); let yy = lerp(a[0], b[0], t), zz = lerp(a[1], b[1], t) - cz; if (r === 1) { const m = lerp(1, .985, tp); yy *= m; zz *= m; } yy *= f; zz *= f; P.setXYZ(r * (NX + 1) + i, xs, yy * cs - zz * sn, yy * sn + zz * cs); uv.setXY(r * (NX + 1) + i, .5 + X * .5, 1 - (v0 + t * part)); } } P.needsUpdate = uv.needsUpdate = true; o.g.computeVertexNormals(); });
  const bob = calm ? 0 : Math.sin(time * 1.1) * .018 * kk; ship.k = pop; ship.root.position.set(lerp(0, wide ? 0 : .045, sp), ship.cy + bob, cz + lerp(0, .1, sp)); ship.root.rotation.z = calm ? 0 : Math.sin(time * .8) * .012 * kk;
  ship.fins.forEach(q => { const k = clamp(pop * 1.15 - q.i * .05, 0, 1.2), s = R * 1.9; q.scale.set(s, s * k, s); q.position.set(-L * .3, [R * .5, -R * .5, 0][q.i], [0, 0, R * .55][q.i]); q.rotation.set([0, Math.PI, Math.PI / 2 - .5][q.i], 0, 0); q.visible = k > .01; });
  const by = -R - .36 * pop; ship.boat.position.set(0, by, 0); ship.boat.scale.setScalar(Math.max(.001, pop)); ship.boat.visible = pop > .01; ship.y = by;
  let i = 0; for (const m of ship.root.children) if (m.x !== undefined) { const x = m.x * ship.a * .8, y0 = by + ship.t * pop * .9, y1 = -R * .8; m.position.set(x, (y0 + y1) / 2, m.z * .04); m.scale.set(1, Math.max(.001, Math.abs(y1 - y0)), 1); m.visible = pop > .05; i++; }
  // whoever is free comes along
  const who = [...freed].sort((a, b) => a - b); who.forEach((k, i) => { let q = ship.riders[k]; if (!q && mateTex[k]?.image) { const s = SPAN[k] * .1; q = ship.riders[k] = card(mateTex[k], s, s, {glow: 0}); q.geometry.translate(0, s * .42, 0); ship.root.add(q); } if (q) { q.position.set(lerp(-ship.a * .74, ship.a * .24, who.length < 2 ? .5 : i / (who.length - 1)), by + ship.t * .74, -.012 * (i % 2)); q.scale.setScalar(Math.max(.001, pop)); q.visible = pop > .05; const f = Math.floor((beat() * 2 + k) % 16); if (q.f !== f) { q.f = f; cardUV(q.geometry, f, 6, 3); } } });
}

// ---------- arrows ----------
const arrowTex = cTex((() => { const c = document.createElement('canvas'); c.width = 512; c.height = 96; const g = c.getContext('2d'), dr = (e, a, b, t) => { g.lineJoin = 'round'; g.lineWidth = e; g.strokeStyle = '#fdf8ec'; const p = (pts, col) => { g.beginPath(); pts.forEach(q => g.lineTo(...q)); g.closePath(); g.fillStyle = col; if (e) g.stroke(); else g.fill(); }; p([[40, 43], [450, 43], [450, 53], [40, 53]], a); p([[440, 26], [500, 48], [440, 70]], b); p([[14, 18], [82, 18], [112, 48], [82, 78], [14, 78], [42, 48]], t); }; dr(18); dr(0, '#7a4a24', '#0a2453', '#1c8f8c'); return c; })());
const arrows = [], dotMat = paper({color: '#fdf8ec', len: 1, glow: .8, side: T.DoubleSide}), dots = new T.InstancedMesh(new T.PlaneGeometry(.03, .011), dotMat, 90), M = new T.Matrix4(), dotList = []; dots.count = 0; dots.frustumCulled = false; scene.add(dots);
const notes = [];
function shoot(px, py, k = floorAt()) {
  if (!sellaTex || k < 0 || su > FOLD) return false; k = clamp(k, 0, 11); const n = nodes[k], H = h[k]; if (n.open < .6) return false;
  const y0 = base[k], A = new T.Vector3(sella.x + .1 * H * Math.sign(px - sella.x || 1), sella.y + .185 * H, sella.z + .02), B = new T.Vector3(px, py, sella.z + .02); let hit = null;
  if (k < 11 && !freed.has(k)) { const L = n.lock.getWorldPosition(new T.Vector3()), c = n.mate.position; if (Math.hypot(px - L.x, py - L.y) < .3 * H || Math.abs(px - c.x) < .24 * H && py > y0 + .05 * H && py < y0 + .62 * H || (n.x.in && Math.hypot(px - n.x.in.position.x, py - y0 - n.x.in.position.y) < .2 * H) || k === 7 || k === 10) { hit = k; B.copy(L); } }
  let f = arc(A, B, .1 * H), dur = clamp(A.distanceTo(B) / H * .5, .22, .6), cut = 0; const d = dirOf(k), q = (x, y) => new T.Vector3(d * w[k] * x, y0 + y, A.z);
  if (hit === 5) { const I = n.x.in.position, O = n.x.out.position, i = new T.Vector3(I.x, y0 + I.y, A.z), o = new T.Vector3(O.x, y0 + O.y, A.z), a = arc(A, i, .02), b = arc(o, B, .12 * H, .5); f = t => t < .42 ? a(t / .42) : b((t - .42) / .58); cut = .42; dur = .95; }
  if (hit === 7) { const m = n.x.catch, p0 = q(.02, m.position.y - 0), top = q(.2, .82 * H), a = arc(A, p0, .02); m.catchT = time + .3; f = t => t < .16 ? a(t / .16) : t < .74 ? new T.Vector3().lerpVectors(p0, top, smooth((t - .16) / .58)).add(V.set(Math.sin((t - .16) * 16) * .035 * H, 0, 0)) : arc(top, B, 0, 0)(((t - .74) / .26) ** 1.6); dur = 1.9; }
  if (hit === 10) { const c = new T.CatmullRomCurve3([A, q(-.02, .56 * H), q(.16, .8 * H), q(.4, .7 * H), q(.42, .5 * H).add(V.set(-.02, 0, 0)), B], false, 'catmullrom', .5); f = t => c.getPoint(t); dur = 1.15; }
  if (hit === 9) dur *= 1.25;
  const m = card(arrowTex, .28 * H, .053 * H, {glow: .5}); m.geometry.translate(-.136 * H, 0, 0); scene.add(m); arrows.push({m, f, t0: time + .13, dur, cut, hit, k, H, last: 0, stuck: 0, silk: hit === 9}); while (arrows.length > 9) { const a = arrows.shift(); a.m.removeFromParent(); }
  sella.shot = time; sella.aim = [B.x - A.x, (f(.15).y - A.y) / Math.max(.05, Math.abs(f(.15).x - A.x)) * Math.abs(B.x - A.x)]; sfx('bow-shot-' + (1 + arrows.length % 3), .5); hint(false); return true;
}
const arc = (A, B, up, at = .5) => { const C = new T.Vector3().lerpVectors(A, B, at); C.y += up * 2 + Math.abs(B.x - A.x) * .06; return t => new T.Vector3().copy(A).multiplyScalar((1 - t) ** 2).addScaledVector(C, 2 * t * (1 - t)).addScaledVector(B, t * t); };
function moveArrows(dt) {
  for (const a of arrows) {
    const t = clamp((time - a.t0) / a.dur); a.m.visible = time > a.t0; if (!a.m.visible) continue;
    if (a.taken) { if (bird) { a.m.position.copy(bird.position).add(V.set(.1 * a.H, -.05 * a.H, .01)); a.m.rotation.z = Math.sin(time * 9) * .1; } continue; }
    if (t < 1) { const p = a.f(t), q = a.f(Math.min(1, t + .02)), o = a.f(Math.max(0, t - .02)); a.m.position.copy(p); if (!(a.cut && Math.abs(t - a.cut) < .03)) a.m.rotation.z = Math.atan2(q.y - o.y, q.x - o.x); let s = 1; if (a.cut) s = t < a.cut ? clamp((a.cut - t) / .09) : clamp((t - a.cut) / .09); if (a.hit === 7 && t > .16 && t < .74) a.m.rotation.z = Math.sin(time * 5) * .35; a.m.scale.set(Math.max(.01, s), 1, 1);
      const step = a.silk ? .022 : .05; while (a.last < t) { a.last += step; if (a.last > .04) { const at = a.f(Math.min(1, a.last)), nx = a.f(Math.min(1, a.last + .02)); dotList.push({p: at.add(V.set(0, 0, -.012)), r: Math.atan2(nx.y - at.y, nx.x - at.x), t: time, s: a.silk ? 1 : 0}); if (dotList.length > 88) dotList.shift(); } } }
    else if (!a.done) { a.done = time; if (a.hit !== null) { release(a.hit); a.drop = true; } else { a.wob = 1; sfx('arrow-ground-1', .4); a.m.position.z = nodes[a.k].layers[2].getWorldPosition(V).z + .012; a.m.position.y = a.f(1).y; a.far = a.m.position.y; } }
    if (a.done) { const e = time - a.done; if (a.drop) { a.m.position.y -= dt * (e * 3.2 - .3) * a.H; a.m.rotation.z -= dt * 5; if (a.k === 6 && !a.birdy) { a.birdy = true; callBird(a); } if (e > .8 && !a.birdy) { a.m.visible = false; a.t0 = 1e9; } } else { a.m.rotation.z += Math.sin(e * 46) * .05 * Math.exp(-e * 9); if (e > 5) { a.m.position.y -= dt * (e - 5) * 2 * a.H; if (e > 6.2) a.t0 = 1e9; } } }
  }
  let i = 0; const sc = new T.Vector3(), Q = new T.Quaternion(), E2 = new T.Euler(); for (const d of dotList) { const e = (time - d.t) / (d.s ? 1.6 : .9); if (e > 1) continue; const k = 1 - smooth(e); M.compose(d.p, Q.setFromEuler(E2.set(0, 0, d.r)), sc.set(d.s ? 1.7 : k, d.s ? 3.2 * k : k, 1)); dots.setMatrixAt(i++, M); } dots.count = i; dots.instanceMatrix.needsUpdate = true;
  for (const n of notes) { n.t += dt; const q = n.m; q.visible = n.t < 2.1; if (!q.visible) continue; n.vy *= Math.exp(-dt * .7); q.position.x += n.vx * dt; q.position.y += n.vy * dt; q.position.z += n.vz * dt; q.rotation.z += n.r * dt; q.rotation.y = Math.sin(n.t * 5 + n.r) * .9; q.scale.setScalar(clamp(n.t * 9) * (1 - ramp(n.t, 1.5, 2.1))); }
  if (bird) { const b = bird, e = (time - b.t0) / 2.6; b.visible = e < 1; if (b.visible) { const s = b.side, g = b.goal, from = b.from; const p = e < .42 ? new T.Vector3().lerpVectors(from.clone().add(V.set(s * 1.6, .7, .1)), from, smooth(e / .42)) : e < .8 ? new T.Vector3().lerpVectors(from, g, smooth((e - .42) / .38)) : new T.Vector3().lerpVectors(g, g.clone().add(V.set(-s * 1.7, .9, .1)), ((e - .8) / .2) ** 1.4); p.y += Math.sin(Math.min(1, Math.abs(e - .61) < .19 ? (e - .42) / .38 : 0) * Math.PI) * .14; b.position.copy(p); b.rotation.y = s > 0 ? Math.PI : 0; const fl = Math.sin(time * 15) * .75; b.wings[0].rotation.x = -fl; b.wings[1].rotation.x = fl; if (e > .38 && !b.has && b.arrow) { b.has = 1; b.arrow.taken = true; b.arrow.m.visible = true; b.arrow.t0 = time - 1; } if (e > .8 && b.arrow) { b.arrow.taken = false; b.arrow.t0 = 1e9; b.arrow.m.visible = false; b.arrow = null; sella.got = time; sfx('arrow-catch-1', .5); } } }
}
function callBird(a) { if (!bird) { bird = origamiBird(.34); scene.add(bird); } bird.t0 = time + .2; bird.has = 0; bird.arrow = a; bird.side = dirOf(a.k); bird.from = a.m.position.clone().add(V.set(0, .06, .06)); bird.goal = new T.Vector3(sella.x, sella.y + .42 * a.H, sella.z + .05); }
function release(k) {
  if (freed.has(k)) return; freed.add(k); const n = nodes[k]; n.freeT = 0; n.freeAt = time; sella.joy = time + .25; sfx('arrow-hit-1', .6); setTimeout(() => { sfx('coin-pay-a-1', .5); sfx('catch-chime-1', .5); }, 160);
  const c = n.lock.getWorldPosition(new T.Vector3()); for (let i = 0; i < 7; i++) { const s = .1 * h[k], m = notes.length < 14 ? (() => { const q = card(noteTex, .11, .11, {glow: .4}); scene.add(q); const o = {m: q}; notes.push(o); return o; })() : notes.sort((a, b) => b.t - a.t)[0]; m.m.position.copy(c); m.m.position.z += .05 + i * .006; Object.assign(m, {t: -i * .07, vx: (i - 3) * .13 + Math.sin(i * 7) * .05, vy: .42 + .16 * Math.sin(i * 3.7), vz: .1, r: Math.sin(i * 5) * .8}); void s; }
  const o = n.strip.material.map; n.strip.material.map = cTex(strip(k, o?.image.width || 1200, w[k] / n.fb, true)); o?.dispose(); if (song.running) song.on(k, .95, .4); else nudge(k); say(); $(`[data-free="${k}"]`)?.setAttribute('disabled', '');
}

// ---------- sound ----------
const song = createSong('kit/audio/'), sw = $('#sound'); let loud = false;
const beat = () => song.running ? song.beat() : time * 1.5;
const FX = {}; async function own(name, gain = .6, rate = 1) { const c = song.context(); if (!loud || !c) return; try { const b = await (FX[name] ||= fetch(`sound/${name}.mp3`).then(r => r.arrayBuffer()).then(b => c.decodeAudioData(b))), s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = gain; s.connect(g).connect(c.destination); s.start(); } catch { FX[name] = null; } }
const sfx = (n, g, r) => { if (loud) song.sfx(n, g, r); };
function nudge(k) { sw.querySelector('b').textContent = `Hear ${innerWidth < 520 ? FLOORS[k].who.split(',')[0].split(' ').pop() : FLOORS[k].who.split(',')[0]}`; sw.classList.remove('nudge'); void sw.offsetWidth; sw.classList.add('nudge'); }
sw.addEventListener('click', async () => { loud = !loud; sw.setAttribute('aria-pressed', loud); sw.querySelector('b').textContent = loud ? 'Sound on' : 'Sound off'; sw.classList.remove('nudge'); try { if (loud) { await song.start(); song.volume(1); song.on('bed', freed.size ? .35 : .6, 1.2); for (const k of freed) song.on(k, .95, .8); } else { song.volume(0, .2); setTimeout(() => loud || song.stop(), 350); } } catch {} });

// ---------- page words that depend on what you did ----------
const WORD = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven'];
function say() { const n = freed.size, left = 11 - n; $('#left').textContent = n === 0 ? 'Eleven musicians are still locked up. That part is the game.' : left ? `You freed ${WORD[n].toLowerCase()}. ${WORD[left]} still locked up: that part is the game.` : 'You freed the whole paper band. In the game, they have guards.'; }
const hintEl = $('#hint'); let hinted = false; function hint(on) { if (!on) hinted = true; hintEl.classList.toggle('on', on && !hinted); }

// ---------- pointer ----------
addEventListener('pointermove', e => { pt.x = e.clientX / vw * 2 - 1; pt.y = 1 - e.clientY / vh * 2; pt.on = e.pointerType === 'mouse'; pt.t = time; pt.in = e.target === canvas; }, {passive: true}); document.addEventListener('pointerleave', () => { pt.on = false; });
const ray = new T.Raycaster(); function world(x, y, z) { ray.setFromCamera({x, y}, camera); const o = ray.ray, t = (z - o.origin.z) / o.direction.z; return V.copy(o.direction).multiplyScalar(t).add(o.origin).clone(); }
canvas.addEventListener('click', e => { const x = e.clientX / vw * 2 - 1, y = 1 - e.clientY / vh * 2; pt.x = x; pt.y = y; pt.t = time; const p = world(x, y, sella.z || .35); if (!shoot(p.x, p.y)) { for (let k = 0; k < 11; k++) if ((nodes[k].open || 0) < .5) { lids[k].v += 5; own('crackle', .4, 1.2); break; } } });
$$('[data-free]').forEach(b => b.addEventListener('click', () => { const k = +b.dataset.free; scrollTo({top: (S(k) + .7 * STEP) * unit, behavior: 'instant'}); setTimeout(() => { const L = nodes[k].lock.getWorldPosition(new T.Vector3()); shoot(L.x, L.y, k); }, 700); }));

// ---------- the three tags ----------
$$('.tag').forEach(t => t.addEventListener('click', () => { const on = !t.classList.contains('turned'); $$('.tag.turned').forEach(o => o.classList.remove('turned')); t.classList.toggle('turned', on); if (on) { $('#said').textContent = $('.back', t).textContent; own('flip', .5); clearTimeout(t.w); t.w = setTimeout(() => t.classList.remove('turned'), 4200); } }));

// ---------- one picture ----------
let camF = 0, unit = 1, last = 0, slow = 0, seen = 0, hidden = false; const L1 = new T.Color(), L2 = new T.Color(), tgt = new T.Vector3(), warm = new T.Color('#ffd9a0');
const DAY = [['#fff6e2', 2.55, '#eef6ff', '#d8ccb0', 1.95], ['#ffe2b4', 2.8, '#f8e8e4', '#d2b09a', 1.7], ['#ffb988', 2.6, '#eccbd6', '#c49488', 1.6], ['#a9bfff', .8, '#93a6ee', '#4a55a4', 1.5]];
function light(k, dt) { // 0 day, 1 afternoon, 2 sunset, 3 night
  const a = Math.min(2, Math.floor(k)), f = k - a, A = DAY[a], B = DAY[a + 1]; sun.color.set(A[0]).lerp(L1.set(B[0]), f); sun.intensity = lerp(A[1], B[1], f); air.color.set(A[2]).lerp(L1.set(B[2]), f); air.groundColor.set(A[3]).lerp(L1.set(B[3]), f); air.intensity = lerp(A[4], B[4], f); void dt;
}
function openness(p) { return p <= 0 ? 0 : p >= 1 ? 1 : p < .16 ? .05 * smooth(p / .16) : .05 + .95 * smooth(ramp(p, .16, 1)); } // the paper resists, then gives way
let hold = 0; function draw(now) {
  if (hold !== 2) requestAnimationFrame(draw); if (hidden || hold === 1) { last = now; return; } const real = (now - last) / 1000; last = now; const dt = clamp(real, .001, .5); time += dt; seen++;
  if (seen > 20 && real > .026 && real < .4 && ratio > 1) { if (++slow > 45) { slow = 0; ratio = Math.max(1, ratio * .8); renderer.setPixelRatio(ratio); renderer.setSize(vw, vh, false); } } else slow = Math.max(0, slow - .5);
  target = scrollY / unit; su += (target - su) * (calm ? 1 : 1 - Math.exp(-dt * 17)); if (Math.abs(target - su) < .0004) su = target; u = su;
  // camera
  let f = 0; for (let k = 1; k < 12; k++) f += sr(su, S(k) - .24 * STEP, S(k) + .03 * STEP); const a = Math.floor(f), b = Math.min(11, a + 1), q = f - a, start = 1 - sr(su, .3, S(0) + .45 * STEP), back = sr(su, END, END + 1), gone = sr(su, FOLD + .02, SHIP - .4), hh = lerp(h[a], h[b], q);
  const total = base[11] + h[11], hero = wide ? 1.92 : W0 / .74 / (vw / vh), last1 = wide ? 2.5 : 1.72 / (vw / vh); let ty = lerp(base[a] + h[a] * (wide ? .57 : .7), base[b] + h[b] * (wide ? .57 : .7), q), v = V0 * hh; ty = lerp(ty, wide ? .74 : .58, start); v = lerp(v, hero, start); const vAll = Math.max(total * 1.12, W0 * 1.3 / (vw / vh)); ty = lerp(ty, total * .5, back); v = lerp(v, vAll, back); ty = lerp(ty, ship.cy - (wide ? .53 : .24 * last1), gone); v = v * Math.pow(last1 / v, gone);
  pt.sx += (pt.x - pt.sx) * (1 - Math.exp(-dt * 4)); pt.sy += (pt.y - pt.sy) * (1 - Math.exp(-dt * 4)); const sway = calm || touch ? 0 : 1, yawK = Math.cos(f * Math.PI) * (wide ? -.17 : -.12) * (1 - gone), yaw = lerp(yawK, wide ? .3 : .22, start * .9) * (1 - back * .1) + (back > 0 ? back * (1 - gone) * -.34 : 0) + pt.sx * .05 * sway, pitch = lerp(wide ? .085 : .07, .11, start) * (1 - back * .3) + pt.sy * -.025 * sway, dist = v / 2 / Math.tan(24 * Math.PI / 360);
  tgt.set(0, ty, .18 * (1 - back)); camera.position.set(tgt.x + Math.sin(yaw) * Math.cos(pitch) * dist, tgt.y + Math.sin(pitch) * dist, tgt.z + Math.cos(yaw) * Math.cos(pitch) * dist); let fov = 24;
  if (back > 0 && gone < 1) { // the finished tower, seen by someone small who stands in front of it
    const k = smooth(back) * (1 - gone), P = V.set(wide ? 1.9 : 1.1, .62, wide ? 9.6 : 11.5), d = Math.hypot(P.x, P.z), top = Math.atan2(total - P.y, d), low = Math.atan2(-.35 - P.y, d), mid = (top + low) / 2, full = (top - low) * 180 / Math.PI * 1.06; fov = lerp(24, full, k); const at = T2.set(0, P.y + Math.tan(mid) * d, 0); camera.position.lerp(P, k); tgt.lerp(at, k); }
  camera.fov = fov; camera.lookAt(tgt); camera.near = .3; camera.far = dist + 14; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  // day turns
  const dawn = sr(su, FOLD - .25, SHIP - .35), dark = sr(su, S(6) - .35, S(6)) * (1 - dawn), lamp0 = ramp(su, S(6) + .4, S(6) + .75), lamp = (lamp0 < 1 && lamp0 > 0 && !calm ? lamp0 * (Math.sin(lamp0 * 46) > -.2 ? 1 : .25) : lamp0) * (1 - dawn) ** 2; light(Math.max(sr(su, S(3) + .5, S(4)) + sr(su, S(4) + .7, S(5)) + dark, 0) * (1 - dawn) + dawn * .75); G.uGlow.value = lamp * .95; 
  backdrop.material.u.uHalo.value = lamp * (1 + back * .1); backdrop.material.u.uHaloY.value = lerp(ty, 4.4, back); backdrop.material.u.uHaloT.value = lerp(1, .16, back); // wall colour
  L1.copy(teal); if (su > INTRO - .2) { L1.lerp(L2.set(FLOORS[0].wall), sr(su, INTRO, S(0) + .6)); for (let k = 1; k < 12; k++) if (su > S(k) - .2) L1.lerp(L2.set(FLOORS[k].wall), sr(su, S(k) - .15, S(k) + .5)); } L1.lerp(teal, dawn); L2.set('#fff').lerp(L1, 0); backdrop.material.color.copy(L1).multiplyScalar(lerp(1, 1.35, dark));
  const l = V.set(-.62, .74, .92 - .1 * back).normalize(), span = v * Math.max(1, vw / vh) * .75 + 1.2, sc = sun.shadow.camera; sun.target.position.set(0, ty, 0); sun.position.copy(sun.target.position).addScaledVector(l, 14); sun.target.updateMatrixWorld(); if (Math.abs(sc.right - span) > .02) { Object.assign(sc, {left: -span, right: span, top: span, bottom: -span, near: 1, far: 30}); sc.updateProjectionMatrix(); } sun.shadow.radius = lerp(5, 2.5, back) ; const lx = l.x, ly = l.y, lz = l.z;
  // moon and clouds: first and last picture
  const m1 = start > .002, m2 = back > 0; sky.visible = m1 || m2; if (sky.visible) { const y = m2 ? lerp(total * .66, ship.cy + (wide ? .04 : .06), gone) : wide ? 1.0 : 1.08, r = m2 ? lerp(wide ? 2.9 : 2.3, wide ? .8 : .7, gone) : wide ? .63 : .6; moon.position.set(m2 ? 0 : wide ? .16 : 0, y, -.62); moon.scale.setScalar(r * (m2 ? .001 + smooth(back) : 1)); const side = (m2 ? v : hero) * vw / vh / 2, op = m2 ? gone : start; for (const c of sky.clouds) { const [m, cy, i] = c.home; c.visible = m2 ? gone > .3 : true; c.position.set(m * (side * (m2 ? 1.3 : 1.55) + (1 - op) * 2.2), (m2 ? ty - v * .36 : (wide ? -.02 : .06)) + cy * v * .24, -.5 + i * .07); } }
  sky.stars.visible = m2 && gone < .6; sky.stars.material.u.uBack.value.setRGB(.8 * dark, .8 * dark, .8 * dark);
  if (m2) moon.material.color.set('#f2d56c').multiplyScalar(lerp(.7, 1, dawn)); else moon.material.color.set('#f2d56c'); if (m2 && dark > 0) moon.material.u.uBack.value.setRGB(1.15 * dark, 1.12 * dark, 1.05 * dark); else moon.material.u.uBack.value.setRGB(0, 0, 0);
  // folds
  const fold = ramp(su, FOLD, SHIP), flatten = ramp(fold, 0, .17), swap = fold > .16; tower.visible = !swap; let abs = 0;
  for (let k = 0; k < 12; k++) {
    const n = nodes[k]; if (k) { const s = lids[k - 1], p = ramp(su, S(k - 1) + LIFT * STEP, S(k - 1) + OPEN * STEP); let to = openness(p); if (p <= 0 && k - 1 === Math.max(0, Math.ceil((su - INTRO) / STEP)) && pt.on && pt.in && !calm && time - pt.t < 6 && Math.abs(pt.x) < .5) to = .035; if (calm) { s.x = to; s.v = 0; } else pull(s, to, dt, 210, lerp(17, 12, sr(to, .7, 1))); const o = s.x, ang = Math.PI * (1 - o); nodes[k - 1].open = o; const pb = nodes[k - 1].bent || 0; n.node.rotation.x = Math.max(-.14, ang) + Math.atan(2 * pb); n.node.position.z = (12 - k) * THICK * clamp(1 - o) + pb * h[k - 1]; abs += n.node.rotation.x;
      const lag = clamp((to - o) * 1.6 + s.v * .02, -.2, .2), be = calm ? 0 : o < .01 && k > 1 ? -(nodes[k - 1].bent || 0) : lag * .9 + Math.sin(clamp(o) * Math.PI) * .07; for (const m of [n.face, n.back]) m.material.u.uBend.value = be * h[k]; n.bent = be;
      // light comes through the sheet when the sun is behind it
      const nz = Math.cos(abs), ny = -Math.sin(abs), dot = nz * lz + ny * ly, thr = clamp(dot) * .3, thf = clamp(-dot) * .34, show = o > .002 && o < .998 ? 1 : 0, dayl = (1 - dark * .75); n.back.material.u.uBack.value.set(warm).multiplyScalar(thr * show * dayl); n.face.material.u.uBack.value.set(warm).multiplyScalar(thf * show * dayl);
    }
    const near = k < 2 || su > S(k - 3), op = k < 11 ? lids[k].x : lids[10].x, target2 = smooth(ramp(op, k < 11 ? .3 : .62, k < 11 ? .8 : 1)) * (1 - smooth(flatten)); const ps = pops[k]; if (calm) ps.x = target2; else pull(ps, target2, dt, 190, 13); n.node.visible = k < 2 || su > S(k) - 3 * STEP || true; void near;
    const phi = clamp(ps.x, 0, 1.08) * Math.PI / 2, si = Math.sin(phi), vis = k === 11 ? lids[10].x > .3 : lids[k].x > .1; n.pop.visible = vis; n.bigOn = vis; if (!vis) continue;
    const breathe = calm ? 0 : k === 3 ? Math.sin(time * 1.25) : 0; n.layers.forEach((L, i) => { L.visible = L.ready; L.position.y = n.fb; L.rotation.x = i && i < 3 ? (1 - ps.x) * -.55 * Math.min(1, si * 1.6) : 0; L.position.z = .003 * (i + 1) + L.d * si; if (i === 1 || i === 2) { L.scale.y = 1 + breathe * .022 * i * si - .05 * (1 - si); L.position.x = calm ? 0 : Math.sin(time * .5 + i * 2 + k) * .0015; } }); n.layers[0].material.u.uBend.value = (n.bent || 0) * h[k]; if (k && Math.abs(n.bent) > .004 && op < .02) n.layers[0].position.z = .006;
    if (k === 4 && !calm) n.layers[3].position.y += Math.sin(time * .9) * .008; n.shelf.rotation.x = Math.PI / 2; n.shelf.scale.y = si + .001; n.strip.position.z = DEEP * h[k] * si + .016;
    if (n.mate) { const c = n.mate; c.visible = ps.x > .25; const up = smooth(ramp(ps.x, .45, 1)); c.rotation.x = (1 - up) * 1.3; c.position.z = (LANE - .035) * h[k] * si; const isFree = freed.has(k); if (isFree) n.freeT += dt; const e = n.freeT, fall = isFree ? clamp(ramp(e, .12, .55)) : 0, bounce = fall < 1 ? fall * fall : 1 - Math.exp(-(e - .55) * 9) * Math.abs(Math.sin((e - .55) * 16)) * .07; n.cage.rotation.x = bounce * 1.42; n.cage.visible = !(isFree && e > 2.4); if (isFree && e > 1.6) n.cage.scale.y = 1 - ramp(e, 1.6, 2.4) * .98; n.lock.visible = !(isFree && e > .9); if (isFree) { n.lock.position.set(n.lock.home.x + e * .25 * dirOf(k), n.lock.home.y + (.5 * e - 2.4 * e * e) * h[k], n.lock.home.z + e * .1); n.lock.rotation.z = -e * 5 * dirOf(k); } else { n.lock.position.copy(n.lock.home); n.lock.rotation.z = calm ? 0 : Math.sin(time * 1.8 + k) * .09; }
      n.doll.material.u.uFade.value = isFree ? 1 - ramp(e, .2, .7) : .3; const fr = isFree && !(calm && !loud) ? Math.floor(((beat() * 2) % 16 + 16) % 16) : isFree ? 2 : 16; if (n.fr !== fr && n.doll.visible) { n.fr = fr; cardUV(n.doll.geometry, fr, 6, 3); } n.doll.position.y = isFree && !calm ? Math.abs(Math.sin(beat() * Math.PI)) * .006 : 0; }
    const x = n.x; if (x.pin) x.pin.forEach((p, i) => { p.rotation.z -= calm ? 0 : dt * (1 + i * .5 + Math.min(14, Math.abs(target - su) * 90) + (n.freeAt ? 16 * Math.exp(-(time - n.freeAt) * .9) : 0)); }); if (x.cloud) { x.cloud.position.set(Math.abs(sella.x) < w[k] * .5 && floorAt() === 2 ? sella.x : -dirOf(k) * w[k] * .2, n.fb + FEET * h[k] + (floorAt() === 2 ? sella.lift || 0 : 0) - .035 * h[k], LANE * h[k] + .012); x.cloud.scale.set(si + .001, (.55 + .45 * clamp((sella.lift || 0) / (.11 * h[k]))) * si + .001, 1); } if (x.in) { x.in.scale.setScalar(ps.x); x.out.scale.setScalar(ps.x); x.in.rotation.y = calm ? 0 : Math.sin(time * 1.1) * .25; x.out.rotation.y = calm ? 0 : -Math.sin(time * 1.1) * .25; }
    if (x.bub) { x.bub.forEach((q, i) => { const t = calm ? .2 + i * .2 : (time * .07 * (1 + i * .23) + i * .27) % 1; q.position.set([-.42, .36, -.3, .44][i] * w[k] + Math.sin(time + i * 2) * .015, n.fb + (.06 + t * .8) * h[k], (LANE + .02 * i) * h[k]); q.scale.setScalar(clamp(t * 7) * clamp((1 - t) * 9) * [.55, .8, .4, .6][i] * si); }); const c = x.catch, d = dirOf(k), e = c.catchT ? (time - c.catchT) / 1.1 : -1; if (e >= 0 && e < 1.02) { const s = smooth(clamp(e)); c.position.set(d * w[k] * lerp(.02, .2, s) + Math.sin(s * .58 * 16) * .035 * h[k], n.fb + lerp(.3, .82 - n.fb / h[k], s) * h[k], (LANE + .035) * h[k]); c.scale.setScalar(1 + .04 * Math.sin(time * 14)); } else if (e >= 1.02 && e < 1.16) c.scale.setScalar(Math.max(.01, 1.3 - (e - 1.02) * 9)); else { c.position.set(d * w[k] * .02, n.fb + .3 * h[k] + (calm ? 0 : Math.sin(time * 1.3) * .012), (LANE + .035) * h[k]); c.scale.setScalar(e >= 1.16 && e < 2.4 ? clamp((e - 1.8) * 2) * si + .001 : si + .001); } }
    if (x.mag) x.mag.forEach((q, i) => { q.rotation.z = [2.6, -1.4][i] * dirOf(k) + (calm ? 0 : Math.sin(time * 1.4 + i) * .1); q.scale.setScalar(si + .001); });
  }
  moveShip(dt); pt.wx = 0; if (pt.on) { const p = world(pt.x, pt.y, sella.z); pt.wx = p.x; pt.wy = p.y; } moveSella(dt); moveArrows(dt); overlay(f); loads(camF = f);
  renderer.render(scene, camera); if (seen === 2) document.documentElement.classList.add('ready'); jobs.shift()?.[1]();
  if (Math.abs(target - su) > .001) creak();
}
let lastCreak = -1; function creak() { const k = Math.round((su - INTRO) / STEP - .25); const p = (su - S(k)) / STEP; if (k >= 0 && k < 11 && p > .08 && p < .45 && k !== lastCreak && target > su) { lastCreak = k; own(['fold1', 'fold2', 'fold3'][k % 3], .55, .94 + (k * 37 % 10) / 80); setTimeout(() => own('snap', .4, 1), 420); } if (p < -.1 || p > .6) if (k !== lastCreak) lastCreak = -1; if (su > FOLD && su < SHIP && lastCreak !== 99) { lastCreak = 99; own('crackle', .8); } }

// ---------- words and little things over the picture ----------
const foot = $('.foot'), prof = $('#profile path'), count = $('#count'), strings = $('#strings'), ends = $$('.end .tag'), endBox = $('.end'); let lastLeft = -1;
function project(x, y, z) { V.set(x, y, z).project(camera); return [(V.x + 1) / 2 * vw, (1 - V.y) / 2 * vh]; }
function overlay(f) {
  let left = 0, x = 0, y = 0, a = 0, d = 'M0 0', fold = ramp(su, FOLD, SHIP); // the strip seen from the side, live
  const L = 5; for (let k = 0; k < 12; k++) { if (k && lids[k - 1].x < .97) left++; if (k) a += Math.PI * (1 - clamp(lids[k - 1].x)) * (k % 2 ? 1 : 1) + fold * Math.PI / 6; const X = x + Math.sin(a) * L * (1 - .3 * fold) + (1 - clamp(k ? lids[k - 1].x : 1)) * 1.7, Y = y - Math.cos(a) * L * (1 - .3 * fold); d += `L${X.toFixed(1)} ${Y.toFixed(1)}`; x = X; y = Y; } prof.setAttribute('d', d); { const k = lerp(2.1, 1, clamp((11 - left) / 7)) * lerp(1, 1.7, fold); prof.setAttribute('transform', `scale(${k.toFixed(2)})`); prof.style.strokeWidth = (1.9 / k).toFixed(2); }
  if (su > FOLD) left = 11 - Math.round(11 * ramp(fold, .16, .6)); const text = su > FOLD ? (left ? `folding again` : 'eleven folds') : left ? `${left} fold${left > 1 ? 's' : ''} left` : 'no folds left'; if (text !== lastLeft) { lastLeft = text; count.textContent = text; }
  foot.style.opacity = 1 - ramp(su, .16, .42); foot.style.visibility = su > .42 ? 'hidden' : ''; const h1 = su > S(0) + .56 * STEP && su < S(1) - .1 || su > S(1) + .56 * STEP && su < S(2) - .1; if (!hinted) { hint(h1); if (h1) { const k = su < S(1) + .2 ? 0 : 1, p = nodes[k].lock.getWorldPosition(new T.Vector3()), [px, py] = project(p.x, p.y + .3 * h[k], p.z); hintEl.style.transform = `translate(${px.toFixed(1)}px,${py.toFixed(1)}px)`; } }
  canvas.style.cursor = pt.on && floorAt() >= 0 && su < END ? 'crosshair' : '';
  const on = su > SHIP - .5; strings.style.display = on ? '' : 'none'; if (on) { const B = ship.root.position, by = B.y + ship.y + .01, hang = wide ? [-.62, 0, .62] : [0, 0, 0]; let path = '', prev; ends.forEach((t, i) => { const r = t.getBoundingClientRect(), ex = r.left + (wide ? r.width / 2 : 22), ey = r.top + (wide ? 13 : r.height / 2); let [sx, sy] = project(B.x + hang[i], hang[i] ? B.y - .27 * ship.k : by, B.z + (hang[i] ? .28 : .05)); if (!wide) { if (i) { sx = prev[0]; sy = prev[1]; } } const sag = clamp(1 - ship.k) * 60; path += `M${sx.toFixed(1)} ${sy.toFixed(1)}Q${((sx + ex) / 2).toFixed(1)} ${((sy + ey) / 2 + sag + (wide ? 14 * Math.abs(i - 1) : 0)).toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`; prev = [ex, ey]; }); $$('path', strings).forEach(p => p.setAttribute('d', path)); strings.style.opacity = ramp(ship.k, .3, .8); }
}
function loads(f) { const k = Math.round(f), wantBig = back => back; for (let i = 0; i < 12; i++) { const far = Math.abs(i - (su < END ? f : 11)); if (small[i] && far < 1.7 && su < END + .4) getBig(i); else if (far > 2.6) dropBig(i); if (far < 1.8) getMate(i); if (su > S(8)) getInner(i); } void wantBig; void k; }

// ---------- size ----------
function size() {
  const W = canvas.clientWidth, H = canvas.clientHeight, turn = !built || (W / H > .95) !== wide || Math.abs(W / H - vw / vh) > .25; vw = W; vh = H; renderer.setPixelRatio(ratio); renderer.setSize(W, H, false); camera.aspect = W / H; const was = unit; unit = Math.max(1, (document.documentElement.scrollHeight - innerHeight) / U); if (built && Math.abs(unit / was - 1) > .1) scrollTo({top: target * unit, behavior: 'instant'}); /* turned over: stay on the same floor */ if (turn) build(); else V0 = Math.max(1.5, W0 * (wide ? 1.16 : 1.13) / (vw / vh)); }
addEventListener('resize', size); document.addEventListener('visibilitychange', () => { hidden = document.hidden; if (loud) hidden ? song.stop() : song.start(); });

// ---------- start ----------
window.FOLDS = {hold: v => { hold = v ? 1 : 0; }, tick(dt) { hold = 2; draw(last + dt * 1000); hold = 1; }, S, STEP, END, FOLD, SHIP, U, lids, pops, freed, shoot: k => { const L = nodes[k].lock.getWorldPosition(new T.Vector3()); return shoot(L.x, L.y, k); }, go: x => scrollTo({top: x * unit, behavior: 'instant'}), get u() { return su; }, ready: () => seen > 3 && !!sellaTex && !jobs.length && Math.abs(target - su) < .003 && Math.abs(target - scrollY / unit) < .003 && lids.every(l => Math.abs(l.v) < .1) && pops.every(l => Math.abs(l.v) < .1) && nodes.every((n, k) => !n.pop.visible || n.layers[0].ready && (Math.abs(k - camF) > 1.5 || su > END || n.sharp))};
(async () => {
  try { await Promise.race([document.fonts.load('600 20px Figtree'), new Promise(r => setTimeout(r, 1200))]); } catch {}
  size(); su = target = scrollY / unit; lids.forEach((s, k) => { s.x = openness(ramp(su, S(k) + LIFT * STEP, S(k) + OPEN * STEP)); }); pops.forEach((s, k) => { s.x = k < 11 ? smooth(ramp(lids[k].x, .3, .8)) : 0; }); say(); requestAnimationFrame(t => { last = t - 16; draw(t); });
  tex('paper/sella.webp').then(t => { sellaTex = t; for (const m of [sella.card, sella.edge]) { m.material.map = t; m.material.needsUpdate = true; } });
  const at = clamp(Math.round(su / STEP), 0, 11), order = Array.from({length: 12}, (_, i) => i).sort((a, b) => Math.abs(a - at) - Math.abs(b - at)); for (const k of order) { try { await getSmall(k); } catch (e) { console.warn(e); } }
})();
