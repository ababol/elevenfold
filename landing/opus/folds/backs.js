// The back of the sheet: the colours, a pattern for every floor, printed by code. And the fascia strip under every floor.
import {word, width} from './letters.js';
export const FLOORS = [
  // back colour, pattern ink, letters, sentence ink
  {name: 'Glasshouse Gardens', lines: ['Glasshouse', 'Gardens'], who: 'Linnea, guitar', bg: '#0a2453', ink: '#133370', type: '#ffedcc', text: 'A castle of eleven floors, folded small.', wall: '#7fc4b0'},
  {name: 'The Threshing Plain', lines: ['The', 'Threshing', 'Plain'], who: 'Anselm, accordion', bg: '#eeb03f', ink: '#d9932a', type: '#3a1f10', text: 'They locked up the music.', wall: '#86c0c4'},
  {name: 'The Sleeping Hills', lines: ['The', 'Sleeping', 'Hills'], who: 'Old Ivo, hand drums', bg: '#f3aebb', ink: '#fbd0d3', type: '#4c1d4a', text: 'Clouds that rise under your feet.', wall: '#a8d3e4'},
  {name: 'The Breathing Wood', lines: ['The', 'Breathing', 'Wood'], who: 'Oona, flute', bg: '#2c6a5f', ink: '#235a51', type: '#ffedcc', text: 'Build by day.', wall: '#9fc3b4'},
  {name: 'Pearl Lowlands', lines: ['Pearl', 'Lowlands'], who: 'Nuri, handpan', bg: '#9fd6cf', ink: '#bfe6e0', type: '#123c4c', text: 'Hold by night.', wall: '#eebf8e'},
  {name: 'Canyon of Twins', lines: ['Canyon', 'of Twins'], who: 'Ezra, trumpet', bg: '#cf5533', ink: '#bc4527', type: '#ffedcc', text: 'Hoops that send an arrow out somewhere else.', wall: '#f7d58c'},
  {name: 'Cormorant Night', lines: ['Cormorant', 'Night'], who: 'Hanae, koto', bg: '#1c2a66', ink: '#27387e', type: '#ffedcc', text: 'Cormorants that bring it back.', wall: '#142663'},
  {name: 'Bubble Trench', lines: ['Bubble', 'Trench'], who: 'Lorn, double bass', bg: '#f08a5d', ink: '#f7a37c', type: '#2c1650', text: 'Bubbles that carry it.', wall: '#132a66'},
  {name: 'The Last Hunt', lines: ['The', 'Last Hunt'], who: 'Rowan, French horn', bg: '#7c2a21', ink: '#93372a', type: '#ffd98f', text: 'Wake the giant.', wall: '#1d1d59'},
  {name: 'The Library of Silk', lines: ['The Library', 'of Silk'], who: 'Madame Soie, cello', bg: '#e9d9ee', ink: '#d9c1e2', type: '#4a1a5e', text: 'Get the band back together.', wall: '#1f1a56'},
  {name: 'Aurora Works', lines: ['Aurora', 'Works'], who: 'Clavis, celesta', bg: '#0f5b4a', ink: '#177159', type: '#ffdf98', text: 'Magnets that bend it.', wall: '#102c55'},
  {name: 'Night Meridian', lines: ['Night', 'Meridian'], who: '???', bg: '#2b46b5', ink: '#3b57c9', type: '#ffedcc', text: '', wall: '#13246a'},
];
const rnd = s => () => ((s = Math.imul(s ^ s >>> 15, 1 | s), s ^= s + Math.imul(s ^ s >>> 7, 61 | s), (s ^ s >>> 14) >>> 0) / 4294967296);
const P = {
  0(g, W, H, u) { // crease lines of a folded sheet
    g.lineWidth = u * .004; for (let i = -12; i < 40; i++) { g.beginPath(); g.moveTo(i * u * .16, 0); g.lineTo(i * u * .16 + H, H); g.moveTo(i * u * .16, 0); g.lineTo(i * u * .16 - H, H); g.stroke(); } },
  1(g, W, H, u) { const s = u * .125; for (let y = -1; y < H / s / 1.5 + 1; y++) for (let x = -1; x < W / s + 1; x++) { g.save(); g.translate((x + (y & 1) / 2) * s, y * s * 1.5); g.lineWidth = u * .005; g.beginPath(); g.moveTo(0, s * 1.4); g.quadraticCurveTo(s * .05, s * .6, 0, 0); g.stroke(); for (let i = 0; i < 4; i++) for (const m of [-1, 1]) { g.beginPath(); g.ellipse(m * s * .13, s * (.12 + i * .2), s * .065, s * .15, m * .55, 0, 7); g.fill(); } g.restore(); } },
  2(g, W, H, u) { const r = u * .13; g.lineWidth = u * .011; for (let y = -1; y < H / r * 2 + 3; y++) for (let x = -1; x < W / r / 2 + 2; x++) { const cx = (x * 2 + (y & 1)) * r, cy = y * r * .5; g.fillStyle = g.back; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); for (const k of [.94, .64, .34]) { g.beginPath(); g.arc(cx, cy, r * k, 0, 7); g.stroke(); } } },
  3(g, W, H, u) { const R = rnd(7); g.lineWidth = u * .012; for (let x = 0; x < W * 1.05; x += u * .036) { const a = R() * 9, k = u * (.004 + .012 * R()); g.beginPath(); for (let y = 0; y <= H; y += u * .02) g.lineTo(x + Math.sin(y / u * 5 + a) * k, y); g.stroke(); } },
  4(g, W, H, u) { const s = u * .1; for (let y = 0; y < H / s + 1; y++) for (let x = 0; x < W / s + 1; x++) { g.beginPath(); g.arc((x + (y & 1) / 2) * s, y * s * .87, s * (.12 + .2 * (.5 + .5 * Math.sin(x * .7 + y * 1.1))), 0, 7); g.fill(); } },
  5(g, W, H, u) { g.lineWidth = u * .012; for (const [x, y] of [[W * .97, H * .1], [W * .12, H * .98]]) for (let i = 1; i < 22; i++) { g.beginPath(); g.arc(x, y, i * u * .05, 0, 7); g.stroke(); } },
  6(g, W, H, u) { g.lineWidth = u * .008; for (let y = 0; y < H / u / .045 + 1; y++) { g.beginPath(); for (let x = 0; x <= W + 9; x += u * .012) g.lineTo(x, y * u * .045 + Math.sin(x / u * 14 + (y & 1) * Math.PI) * u * .012); g.stroke(); } },
  7(g, W, H, u) { const R = rnd(23), done = []; g.lineWidth = u * .009; for (let i = 0; i < 900 && done.length < 90; i++) { const r = u * (.018 + .075 * R() ** 2), x = R() * W, y = R() * H; if (done.some(d => Math.hypot(d[0] - x, d[1] - y) < d[2] + r + u * .012)) continue; done.push([x, y, r]); g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); g.beginPath(); g.arc(x, y, r * .66, 3.5, 4.5); g.stroke(); } },
  8(g, W, H, u) { const R = rnd(5), s = u * .13; for (let y = 0; y < H / s + 1; y++) for (let x = 0; x < W / s + 1; x++) { g.save(); g.translate((x + (y & 1) / 2) * s, y * s * .9); g.rotate(R() * 6.3); g.beginPath(); g.moveTo(0, -s * .36); g.quadraticCurveTo(s * .3, 0, 0, s * .3); g.quadraticCurveTo(-s * .3, 0, 0, -s * .36); g.fill(); g.restore(); } },
  9(g, W, H, u) { const R = rnd(11); for (let x = -u * .02; x < W;) { const w = u * (.012 + .045 * R()); g.fillRect(x, 0, w, H); x += w + u * (.012 + .03 * R()); } },
  10(g, W, H, u) { g.lineWidth = u * .008; const c = [W * .7, H * .5]; for (const m of [-1, 1]) for (let i = 1; i < 16; i++) { g.beginPath(); g.ellipse(c[0] + m * u * .045 * i, c[1], u * .045 * i, u * .062 * i, 0, 0, 7); g.stroke(); } },
  11(g, W, H, u) { const R = rnd(3); for (let i = 0; i < 170; i++) { const r = u * (.002 + .008 * R() ** 3); g.beginPath(); g.arc(R() * W, R() * H, r, 0, 7); g.fill(); } },
};
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
function pattern(g, k, W, H, own) { const f = own ? {bg: own[0], ink: own[1]} : FLOORS[k]; g.fillStyle = g.back = f.bg; g.fillRect(0, 0, W, H); g.save(); g.fillStyle = g.strokeStyle = f.ink; P[k](g, W, H, Math.min(H, W) * (own !== undefined ? 3.6 : W > H * 1.3 ? 1 : .86)); g.restore(); }
/** bottom = where the last line stands */
function sentence(g, t, x, bottom, size, max) { g.font = `600 ${size}px Figtree, sans-serif`; g.textBaseline = 'alphabetic'; const L = []; let line = ''; for (const w of t.split(' ')) { if (line && g.measureText(line + ' ' + w).width > max) { L.push(line); line = w; } else line = line ? line + ' ' + w : w; } L.push(line); L.forEach((l, i) => g.fillText(l, x, bottom - (L.length - 1 - i) * size * 1.2)); }
/** cover k lies on floor k until its fold opens */
export function cover(k, px, aspect) {
  const W = px, H = Math.round(px / aspect), c = canvas(W, H), g = c.getContext('2d'), f = FLOORS[k], wide = aspect > 1.3, m = H * .085; pattern(g, k, W, H); g.fillStyle = f.type;
  const box = (x, y, w, h) => { g.fillStyle = f.bg; g.fillRect(x, y, w, h); g.fillStyle = f.type; };
  if (k === 0) {
    const w = W * (wide ? .8 : .84), h = w / width('Elevenfold') * 100; let y;
    if (wide) { y = H * .5 - h * .62; word(g, 'Elevenfold', (W - w) / 2, y, h, f.type); g.textAlign = 'center'; sentence(g, f.text, W / 2, y + h * 1.8, H * .062, W); }
    else { const w1 = W * .72, h1 = w1 / width('Eleven') * 100; y = H * .5 - h1 * 1.36; word(g, 'Eleven', (W - w1) / 2, y, h1, f.type); const h2 = w1 / width('Fold') * 100; word(g, 'Fold', (W - w1) / 2, y + h1 * 1.22, h2, f.type); g.textAlign = 'center'; sentence(g, f.text, W / 2, y + h1 * 1.22 + h2 + H * .175, H * .054, W * .72); }
  } else {
    const n = String(k), longest = Math.max(...f.lines.map(width)), size = H * .068;
    if (wide) { const h = H * (k > 9 ? .6 : .8), x = W * .055, w = word(g, n, x, H * .9 - h, h, f.type); g.fillStyle = f.type; const x2 = x + w + W * .06, cap = Math.min(H * .118, (W * .95 - x2) / longest * 100), top = H * .1; f.lines.forEach((l, i) => word(g, l, x2, top + i * cap * 1.34, cap, f.type)); sentence(g, f.text, x2, H * .895, size, W * .9 - x2); }
    else { const three = f.lines.length === 3, h = H * (three ? .31 : .37); word(g, n, m, m, h, f.type); g.fillStyle = f.type; const cap = Math.min(H * .09, (W - 2 * m) / longest * 100), y = H * (three ? .455 : .56); f.lines.forEach((l, i) => word(g, l, m, y + i * cap * 1.32, cap, f.type)); sentence(g, f.text, m, H * .945, H * .052, W - 1.6 * m); }
    // the folding sign: this one opens upwards
    g.strokeStyle = f.type; g.lineWidth = H * .008; g.lineCap = 'round'; const s = H * .085, x = W - m - s * .1, y = wide ? H * .9 : m + s * 1.3; g.beginPath(); g.moveTo(x - s * .5, y); g.quadraticCurveTo(x + s * .35, y - s * .55, x - s * .25, y - s * 1.2); g.moveTo(x - s * .28, y - s * .78); g.lineTo(x - s * .27, y - s * 1.24); g.lineTo(x + s * .15, y - s * 1.1); g.stroke();
  }
  g.strokeStyle = f.type; g.globalAlpha = .55; g.lineWidth = H * .0045; g.setLineDash([H * .026, H * .017]); g.beginPath(); g.moveTo(0, H * .022); g.lineTo(W, H * .022); g.stroke(); return c;
}
/** the strip under floor k: its name, and who plays there */
export function strip(k, px, aspect, free) {
  const W = px, H = Math.round(px / aspect), c = canvas(W, H), g = c.getContext('2d'), f = FLOORS[k], wide = aspect > 11; pattern(g, k, W, H); g.fillStyle = f.bg; g.globalAlpha = .55; g.fillRect(0, 0, W, H); g.globalAlpha = 1; g.fillStyle = f.type; g.textBaseline = 'middle';
  const m = W * .022, cap = H * (wide ? .36 : .3), y = (H - cap) / 2, no = k ? String(k) : ''; let x = m; if (no) x += word(g, no, x, y, cap, f.type) + cap * .8;
  word(g, wide ? f.name : f.name.replace(/^The /, ''), x, y, cap, f.type); g.font = `600 ${H * (wide ? .36 : .32)}px Figtree, sans-serif`; g.textAlign = 'right'; g.fillText(wide ? f.who : f.who.split(',')[0], W - m, H * .53);
  if (k < 11) { const tw = g.measureText(wide ? f.who : f.who.split(',')[0]).width, s = H * .17, X = W - m - tw - s * 1.9, Y = H * .56; g.strokeStyle = f.type; g.lineWidth = s * .34; g.beginPath(); g.arc(X + (free ? s * .95 : 0), Y - s * .55, s * .5, Math.PI, 0); g.moveTo(X - s * .5 + (free ? s * .95 : 0), Y - s * .58); g.lineTo(X - s * .5 + (free ? s * .95 : 0), Y); g.stroke(); if (!free) { g.beginPath(); g.moveTo(X + s * .5, Y - s * .58); g.lineTo(X + s * .5, Y); g.stroke(); } g.beginPath(); g.arc(X, Y + s * .3, s * .84, 0, 7); g.fill(); g.fillStyle = free ? f.bg : '#e07f3a'; g.beginPath(); g.arc(X, Y + s * .3, s * .4, 0, 7); g.fill(); } // locked, until set free
  g.fillStyle = '#fdf8ec'; g.fillRect(0, 0, W, H * .035); return c;
}
/** grain of the paper: r = height for the relief, g = flecks */
export function grain(n = 512) {
  const c = canvas(n, n), g = c.getContext('2d'), d = g.createImageData(n, n), R = rnd(99), lay = s => { const m = n / s | 0, v = Float32Array.from({length: m * m}, R); return (x, y) => { const X = x / s, Y = y / s, i = X | 0, j = Y | 0, a = X - i, b = Y - j, q = (p, r) => v[(r % m) * m + p % m]; return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b; }; }, A = lay(2), B = lay(8), C = lay(64);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4, f = R(), v = A(x, y) * .4 + B(x, y) * .25 + f * .2 + C(x, y) * .15; d.data[i] = d.data[i + 1] = d.data[i + 2] = v * 255; d.data[i + 3] = 255; } g.putImageData(d, 0, 0);
  g.lineWidth = .8; for (let i = 0; i < 420; i++) { const x = R() * n, y = R() * n, a = R() * 6.3, l = 5 + R() * 16; g.strokeStyle = R() > .5 ? 'rgba(255,255,255,.22)' : 'rgba(0,0,0,.2)'; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * .6, y + Math.sin(a) * l * .6, x + Math.cos(a + .5) * l, y + Math.sin(a + .5) * l); g.stroke(); } return c;
}
/** one of the gores of the airship: the title on the first, a number on the others */
export function band(j, px, aspect) {
  const W = px, H = Math.round(px / aspect), c = canvas(W, H), g = c.getContext('2d'), k = Math.max(0, j - 1), f = FLOORS[k]; pattern(g, k, W, H, j ? null : ['#e07f3a', '#e88f50']);
  if (j === 1) { const w = W * .56; word(g, 'Elevenfold', W * .52 - w / 2, H * .5 - w / width('Elevenfold') * 50, w / width('Elevenfold') * 100, '#ffedcc'); }
  if (j > 1) { const h = H * .46, t = String(k); word(g, t, W * .2 - width(t) * h / 200, (H - h) / 2, h, f.type); } return c;
}
