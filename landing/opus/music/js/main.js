// They locked up the music. The page is one stage: the scroll moves the camera up the tower, a shot opens a lock, colour and an instrument come back.
import {ENV, PICS} from './data.js';
import {createSong} from './song.js';
const $ = (q, e = document) => e.querySelector(q), el = (t, c = '', h = '') => { const e = document.createElement(t); if (c) e.className = c; e.innerHTML = h; return e; };
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k, ease = t => { t = clamp(t); return t * t * (3 - 2 * t); }, TAU = Math.PI * 2;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, touch = matchMedia('(pointer:coarse)').matches, Q = new URLSearchParams(location.search);

/* ---------- the eleven floors with a musician, and one without ---------- */
// side: where the musician sits. tall: how high the figure is, in metres. big: how high it gets, as part of the picture. cut: which part of the picture is seen [zoom, x, y]. deep: what is nearer covers the letters. trace: see world.js
const FLOORS = [
  {floor: 'Ground floor', name: 'Glasshouse Gardens', who: 'Linnea', plays: 'guitar', line: 'Eleven floors, each with its own way to shoot.', note: 'string'},
  {floor: 'Floor 1', name: 'The Threshing Plain', who: 'Anselm', plays: 'accordion', note: 'breath'},
  {floor: 'Floor 2', name: 'The Sleeping Hills', who: 'Old Ivo', big: 'Ivo', plays: 'hand drums', line: 'Clouds that rise under your feet.', note: 'skin'},
  {floor: 'Floor 3', name: 'The Breathing Wood', who: 'Oona', plays: 'flute', note: 'breath'},
  {floor: 'Floor 4', name: 'Pearl Lowlands', who: 'Nuri', plays: 'handpan', note: 'bell'},
  {floor: 'Floor 5', name: 'Canyon of Twins', who: 'Ezra', plays: 'trumpet', line: 'Hoops that send an arrow out somewhere else.', note: 'breath'},
  {floor: 'Floor 6', name: 'Cormorant Night', who: 'Hanae', plays: 'koto', line: 'Cormorants that bring it back.', note: 'string'},
  {floor: 'Floor 7', name: 'Bubble Trench', who: 'Lorn', plays: 'double bass', line: 'Bubbles that carry it.', note: 'skin'},
  {floor: 'Floor 8', name: 'The Last Hunt', who: 'Rowan', plays: 'French horn', note: 'breath'},
  {floor: 'Floor 9', name: 'The Library of Silk', who: 'Madame Soie', big: 'Soie', plays: 'cello', note: 'breath'},
  {floor: 'Floor 10', name: 'Aurora Works', who: 'Clavis', plays: 'celesta', line: 'Magnets that bend it.', note: 'bell'},
  {floor: 'Floor 11', name: 'Night Meridian'},
];
const SET = [ // side, tall, big, cage radius, cage height, cut, phone cut x, depth of the letters, where the ground meets that depth in the picture, where the sound comes from (metres above the ground)
  {side: 1, tall: 1.2, big: .44, r: .74, h: 1.75, cut: [1.10, .5, .30], px: .40, deep: .66, gy: .763, bell: .6},
  {side: -1, tall: 1.75, big: .54, r: .78, h: 2.1, cut: [1.06, .42, .30], px: .62, deep: .57, gy: .69, bell: 1.1},
  {side: 1, tall: 1.1, big: .41, r: .96, h: 1.7, cut: [1.04, .6, .1], px: .60, deep: .565, gy: .69, bell: .7},
  {side: -1, tall: 1.2, big: .45, r: .84, h: 1.75, cut: [1.08, .6, .3], px: .60, deep: .55, gy: .713, bell: .95},
  {side: 1, tall: 1.2, big: .45, r: .88, h: 1.75, cut: [1.10, .3, .3], px: .42, deep: .545, gy: .713, bell: .72},
  {side: 1, tall: 1.3, big: .46, r: .78, h: 1.8, cut: [1.04, .4, .35], px: .32, deep: .56, gy: .713, bell: 1.02},
  {side: -1, tall: 1.05, big: .37, r: 1.0, h: 1.6, cut: [1.06, .5, .2], px: .26, deep: .56, gy: .652, bell: .35},
  {side: 1, tall: 2, big: .60, r: .82, h: 2.25, cut: [1.06, .5, .3], px: .12, deep: .55, gy: .713, bell: 1},
  {side: -1, tall: 1.3, big: .46, r: .86, h: 1.8, cut: [1.05, .5, .3], px: .30, deep: .56, gy: .68, bell: .85},
  {side: 1, tall: 1.55, big: .52, r: .80, h: 2.0, cut: [1.24, .0, .25], px: .22, deep: .55, gy: .713, bell: .8},
  {side: -1, tall: 1.5, big: .49, r: .98, h: 2.0, cut: [1.05, .55, .3], px: .50, deep: .55, gy: .674, bell: .9},
  {cut: [1.05, .5, .2], px: .5},
];
const HERO = 0, SCORE = 7, LAST = 13, END = 14, floorOf = j => j >= 1 && j <= 6 ? j - 1 : j >= 8 && j <= 13 ? j - 2 : -1, storeyOf = n => n < 6 ? n + 1 : n + 2;
const seats = [[-1.62, .43, -3.27], [1.09, 1.58, -5.15], [-3.32, 1.64, -4.63], [1.61, .43, -3.28], [-3.53, .43, -3.27], [3.62, .43, -3.29], [3.5, 1.64, -4.64], [-2.86, 2.95, -6.1], [2.91, 2.95, -6.39], [-1.59, 1.58, -4.8], [-.34, 2.85, -6.46]]; // the hall's own places, by instrument

/* ---------- the page around the canvas ---------- */
const buys = small => `<div class="buyset"><div class="buys${small ? ' small' : ''}"><button type="button" class="buy soon" data-os="steam" style="--i:url(../kit/brand/steam.svg)"><i></i><span>${small ? '<span class="long">Coming soon on </span>Steam<span class="short"> soon</span>' : 'Coming soon on Steam'}</span></button><button type="button" class="buy" data-os="windows" style="--i:url(../kit/brand/windows11.svg)"><i></i><span>${small ? '<span class="long">Download for </span>Windows' : 'Download for Windows'}</span></button><button type="button" class="buy" data-os="mac" style="--i:url(../kit/brand/apple.svg)"><i></i><span>${small ? 'Mac<span class="long"> App Store</span>' : 'Mac App Store'}</span></button></div><p class="say" aria-live="polite"></p></div>`;
const floorsBox = $('#floors'), S = []; // S: every storey, from the ground up
for (let j = 0; j <= END; j++) {
  const n = floorOf(j), F = FLOORS[n]; let d = j ? el('section', 'storey') : $('.hero');
  if (F) {
    const text = `<p class="no">${F.floor}</p><h2>${F.name}</h2>` + (F.who ? `<p class="who"><b>${F.who}</b>, ${F.plays}</p>` : '') + (F.line ? `<p class="line">${F.line}</p>` : '');
    d.setAttribute('aria-label', `${F.floor}, ${F.name}`); const rt = SET[n].side < 0 ? ' rt' : '';
    d.innerHTML = `<div class="layer ink"><div class="cap${rt}">${text}</div></div><div class="layer lit" aria-hidden="true"><div class="cap${rt}">${text}</div></div>` + (F.who ? `<button type="button" class="shoot" aria-label="Shoot the lock: free ${F.who}"></button>` : '');
    if (n === 11) { d.classList.add('last'); $('.lit', d).remove(); d.insertAdjacentHTML('beforeend', '<p class="q">???</p>'); }
    if (n === 0) d.insertAdjacentHTML('beforeend', `<p class="aimhint">${touch ? 'Tap' : 'Click'} to shoot the lock</p>`);
  } else if (j === SCORE) { d.classList.add('score'); d.innerHTML = '<h2></h2><p class="tale">Build by day. Hold by night. Wake the giant. Free one more.</p><canvas aria-hidden="true"></canvas><div class="rows"></div>'; }
  else if (j === END) { d.classList.add('finale'); d.innerHTML = `<h2 class="unseen">ElevenFold</h2><div class="front"><div><h3></h3><p class="free"><span style="white-space:nowrap">Free from start to end.</span> <span style="white-space:nowrap">No advertising and nothing to buy.</span></p></div>${buys(false)}<p class="miss" aria-live="polite"></p></div>`; }
  if (j) { d.dataset.j = j; floorsBox.append(d); } S.push({j, n, F, d, set: SET[n], ink: $('.ink', d), lit: $('.lit', d), seen: 0, clip: ''});
}
$('[data-buys]').outerHTML = buys(true); $('.tap').textContent = touch ? 'Tap' : 'Click';
const SAY = {steam: ['Soon. You will hear it coming.', 'Still soon. Lorn is carrying the bass up the stairs.'], windows: ['Not yet: the band is still tuning up.', 'Not yet: Ezra is on the wrong floor again.'], mac: ['Not yet: Clavis is counting the keys.', 'Not yet: Linnea has one string to go.']}, said = {steam: 0, windows: 0, mac: 0};
document.addEventListener('click', e => { const b = e.target.closest('.buy'); if (!b) return; const os = b.dataset.os, p = $('.say', b.closest('.buyset')); p.textContent = SAY[os][said[os]++ % 2]; clearTimeout(p.t); p.t = setTimeout(() => p.textContent = '', 6000); [0, 3, 1].forEach((i, k) => setTimeout(() => song.note(i, 'string', .2), k * 130)); });

/* ---------- what is free ---------- */
const song = createSong('kit/audio/'), free = Array(11).fill(false), freedAt = Array(11).fill(-1e9), muted = Array(11).fill(false); let solo = -1, soundOn = false, clock0 = performance.now(), now = 0, wantFX = [];
const beat = () => song.running ? song.beat() : (performance.now() - clock0) / 1000 * 1.5;
const env = ENV.map(s => Uint8Array.from(atob(s), c => c.charCodeAt(0))), loud = (n, b) => { const p = ((b * 12) % 768 + 768) % 768, i = p | 0; return mix(env[n][i], env[n][(i + 1) % 768], p - i) / 255; };
const plays = n => free[n] && !muted[n] && (solo < 0 || solo === n), many = () => free.filter(Boolean).length, WORD = ['None', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven'];
const minis = FLOORS.slice(0, 11).map((F, n) => { const b = el('button', 'mini'); b.type = 'button'; b.dataset.n = n; $('#minis').append(b); return b; });
let clickT = 0;
function mixer(e) { // one click: mute; two: only this one; a locked one: go there
  const b = e.target.closest('[data-n]'); if (!b) return; const n = +b.dataset.n; if (!free[n]) return goFloor(n);
  if (e.detail > 1) { solo = solo === n ? -1 : n; muted[n] = false; } else if (solo >= 0 && solo !== n) solo = n; else if (solo === n) solo = -1; else muted[n] = !muted[n]; sheet(); tune(); if (!soundOn) sound(true);
}
$('#minis').addEventListener('click', mixer);
$('#minis').addEventListener('pointerover', e => { const b = e.target.closest('.mini'); if (b) tip(+b.dataset.n); }); $('#minis').addEventListener('pointerleave', () => tip(-1)); $('#minis').addEventListener('focusin', e => tip(+e.target.dataset.n)); $('#minis').addEventListener('focusout', () => tip(-1));
function tip(n) { $('#tip').textContent = n < 0 ? '' : !free[n] ? `${FLOORS[n].who} is locked up on ${n ? FLOORS[n].floor : 'the ground floor'}` : `${FLOORS[n].who}, ${FLOORS[n].plays}. Click to mute, twice for a solo`; }
function sheet() {
  const k = many(); const p = free.filter((f, n) => plays(n)).length; $('#count').textContent = p ? `${p} of 11 playing` : 'Nobody playing'; minis.forEach((b, n) => { b.classList.toggle('free', free[n]); b.classList.toggle('off', free[n] && !plays(n)); b.setAttribute('aria-label', free[n] ? `${FLOORS[n].who}, ${FLOORS[n].plays}: ${plays(n) ? 'playing, click to mute' : 'muted, click to hear'}` : `${FLOORS[n].who} is locked up. Go to ${FLOORS[n].floor}`); });
  $('.score h2').innerHTML = k ? `${WORD[k]} playing. <br>${k < 11 ? WORD[11 - k] + ' to go.' : 'That is everyone.'}` : 'Nobody playing. <br>Eleven to go.'; rows.forEach((r, n) => { r.b.setAttribute('aria-label', minis[n].getAttribute('aria-label')); });
  const miss = free.map((f, n) => f ? -1 : n).filter(n => n >= 0); $('.front h3').innerHTML = k === 11 ? 'The band is back together.' : 'Get the band back together.';
  $('.miss').innerHTML = !miss.length ? '' : miss.length > 5 ? `${WORD[miss.length]} are still locked up. Shoot their locks from here, or <a href="#floor-${miss[0]}">walk back down</a>` : 'Still locked up: ' + miss.map(n => `<a href="#floor-${n}">${FLOORS[n].who}, ${FLOORS[n].floor}</a>`).join(' ');
}
function tune() { if (!soundOn || !song.running) return; for (let n = 0; n < 11; n++) if (free[n] || song.parts[n]) song.set(n, plays(n) ? 1 : 0, 0, .12).catch(() => {}); }
async function sound(on, fromLock) {
  if (on === soundOn) return; soundOn = on; const b = $('#sound'); b.setAttribute('aria-pressed', on); $('span', b).textContent = on ? 'Sound on' : 'Sound off'; $('#nudge').classList.remove('on'); hush = 1; if (heroOpen < 0) $('#hint span').innerHTML = `<b>${touch ? 'Tap' : 'Click'}</b> the orange&nbsp;O.` + (on ? '' : '<br>It turns the sound&nbsp;on.');
  try { if (on) { const at = beat(); await song.start(at); if (!soundOn) return; song.air(many() ? .05 : .16); tune(); ahead(); } else song.sleep(true); } catch (e) { console.warn(e); }
  if (on && !many() && !fromLock) nudge('Nothing to hear yet.');
}
$('#sound').addEventListener('click', () => sound(!soundOn)); document.addEventListener('visibilitychange', () => { if (soundOn) song.sleep(document.hidden); });
const ahead = () => { if (soundOn && song.running) { const n = free.findIndex(f => !f); if (n >= 0) song.load(n).catch(() => {}); const m = floorOf(Math.round(c)); if (m >= 0 && m < 11) song.load(m).catch(() => {}); if (m >= 0 && m < 10) song.load(m + 1).catch(() => {}); } };
let hush = 0, nudgeT = 0; function nudge(t, ms = 5000) { const p = $('#nudge'); p.textContent = t; p.classList.add('on'); clearTimeout(nudgeT); nudgeT = setTimeout(() => p.classList.remove('on'), ms); }

/** The lock of musician n is open. how: 'shot' = with all that belongs to it, 'late' = the page has gone past already */
function release(n, how = 'shot') {
  if (free[n]) return; free[n] = true; freedAt[n] = how === 'late' ? now - 1e3 : now; const s = S[storeyOf(n)]; s.d.classList.add('free'); minis[n].style.transitionDelay = how === 'late' ? '0s' : '.5s';
  if (soundOn && song.running) { if (how !== 'late') { song.sfx('arrow-hit-1', .7); song.sfx('wall-break', .22, 1.5); }
    if (n === 5 && how === 'shot' && many() > 1) { const w = song.jump(13); song.set(5, 1, song.now() + w, .03).catch(() => {}); } // the trumpet: everybody holds their breath, and the song starts again at its entry
    else song.set(n, plays(n) ? 1 : 0, how === 'late' ? 0 : song.now() + song.next(), .05).catch(() => {}); song.air(.05); }
  else if (!hush && how === 'shot') { hush = 1; setTimeout(() => nudge(`${n === 2 ? 'Those were' : 'That was ' + (n === 1 ? 'an' : 'a')} ${FLOORS[n].plays}. Turn the sound on.`, 9000), 1500); }
  sheet(); ahead();
}

/* ---------- where everything is ---------- */
let W = 1, H = 1, phone = false, sheetH = 96, V = 1, TH = 96, track = [], total = 1, hw = 520; const trackEl = $('#track'), stage = $('#stage');
const HOLD = j => j === HERO ? .3 : j === SCORE ? .75 : j === LAST ? .4 : j === END ? .12 : phone ? .84 : .95, GO = .62;
trackEl.innerHTML = S.map(s => `<i id="${s.j === 0 ? 'top' : s.n >= 0 ? 'floor-' + s.n : s.j === END ? 'download' : 'score'}"></i>`).join('');
function layout() {
  const w = stage.clientWidth, h = stage.clientHeight; if (touch && w === W && Math.abs(h - H) < 130 && H > 1) return; const kept = total > 1 ? scrollY / total : 0; W = w; H = h; phone = W < 720; const low = !phone && H < 560, mid = !phone && !low && W < 1100; stage.classList.toggle('low', low); stage.classList.toggle('mid', mid); sheetH = phone ? 80 : 96; TH = phone ? 64 : 92; V = H - sheetH;
  document.documentElement.style.setProperty('--sheet', sheetH + 'px'); const m = phone ? 20 : Math.max(48, W * .034); S.m = m;
  // the headline: four lines, all as wide as each other
  hw = phone ? Math.min(W - 40, (H - 490) / 1.06) : low ? Math.min(W * .40, (H - 182) / 1.06) : Math.min(W * .40, (H - (mid ? 390 : 330)) / 1.06); document.documentElement.style.setProperty('--hw', hw + 'px'); document.documentElement.style.setProperty('--htop', (phone ? 58 : low ? 62 : Math.max(92, H * .115)) + 'px');
  S[HERO].h = phone ? H - 172 : low ? H - 78 : mid ? H - 180 : H - 124; S[END].h = phone ? Math.round(H * .545) : low ? H - 116 : mid ? H - 226 : Math.round(H * .79); for (const s of S) if (s.j && s.j !== END) s.h = V;
  let b = 0; for (const s of S) { s.th = !s.j ? 0 : s.j === END ? H - s.h : TH; b += s.th; s.base = b; s.line = s.h; s.cam = b - (H - s.line); b += s.h; s.d.style.height = s.h + 'px'; }
  let y = 0; track = S.map(s => { const a = y; y += (HOLD(s.j) + GO) * H; return a; }); total = track[END] + HOLD(END) * H; if (document.body.classList.contains('plain')) return still(); trackEl.style.height = total + H + 'px';
  [...trackEl.children].forEach((e, j) => { e.style.top = (j ? track[j] + H * (j === END ? HOLD(j) : .06) : 0) + 'px'; });
  const f = $('.first'); f.style.top = S[HERO].h + (phone || low ? 14 : mid ? 24 : 34) + 'px'; $('.front').style.top = S[END].h + (phone ? 18 : low ? 14 : 28) + 'px';
  if (kept && Math.abs(scrollY - kept * total) > 2) scrollTo(0, kept * total);
  if (world) { fit(); } else still(); scoreFit();
}
function still() { const i = $('.still'), b = castleBox(); Object.assign(i.style, {left: b[0] + 'px', top: b[1] + 'px', width: b[2] + 'px', height: b[3] + 'px'}); hintAt(); }
const castleBox = () => { const h = phone ? Math.min(H * .36, W * .86) : Math.min(S[HERO].h * .97, W * (W < 1100 ? .52 : .60)), w = h * 1341 / 1540; return phone ? [W * .655 - w / 2, S[HERO].h - h * .97, w, h] : [W * .735 - w / 2, S[HERO].h * .515 - h * .5, w, h]; };
function hintAt() { const o = $('#lock').getBoundingClientRect(), box = S[HERO].d.getBoundingClientRect(), p = $('#hint'), r = $('.hero h1').getBoundingClientRect(); lockAt = [o.left + o.width / 2 - box.left, o.top + o.height / 2 - box.top, o.width / 2]; p.style.left = (phone ? 20 : r.right + 26) + 'px'; p.style.top = (phone ? r.bottom - box.top + 12 : lockAt[1] - 32) + 'px'; }
let lockAt = [0, 0, 1];
/** scroll -> how high we are, in storeys */
function climb(y) { let j = 0; while (j < END && y >= track[j + 1]) j++; const p = y - track[j], h = HOLD(j) * H, t = clamp((p - h) / (GO * H)); return {at: j + (j < END ? t : 0), hold: clamp(p / h), j}; }
let c = 0, cam = 0, way = 0; const top = s => H - (s.base + s.h - cam), ground = s => H - (s.base - cam);
function goFloor(n) { const j = storeyOf(n); scrollTo({top: track[j] + H * .06, behavior: 'auto'}); }

/* ---------- the figures ---------- */
let world, st, SH, T, sella, sellaHome, lockTex, cageM, castle, last, scoreFlat, frontFlat, cloud, bubble, lift = 0, head = [], titleL = [], arrows = [], M = [], cx = 0, cy = 0, focal = 4000, camY = 0;
const wx = (x, z = 0) => (x - cx) * (40 - z) / focal, wy = (y, z = 0) => camY + (cy - y) * (40 - z) / focal, ws = (px, z = 0) => px * (40 - z) / focal; // page -> metres
const place = (o, x, y, z = 0) => o.position.set(wx(x, z), wy(y, z), z);
const musicPx = s => V * s.set.big / s.set.tall * (phone ? .73 : 1), sellaPx = () => phone ? (c > 13 ? mix(92, 58, ease(c - 13)) : c < 1 ? mix(80, 92, c) : 92) : Math.min(150, V * .165); // pixels for a metre
const musicX = s => s.set.side > 0 ? W * (phone ? .69 : s.set.r > .9 ? .785 : .80) : W * (phone ? .31 : s.set.r > .9 ? .215 : .20), sellaX = s => s.j === HERO ? W * (phone ? .20 : .515) : s.j === END ? (phone ? W * .5 : W * .815) : s.j === SCORE ? W * (phone ? .86 : .93) : s.set?.side ? (s.set.side > 0 ? W * (phone ? .20 : .27) : W * (phone ? .80 : .73)) : W * .5;
const lockOf = s => s.j === HERO ? [lockAt[0], lockAt[1] + top(s), lockAt[2]] : [musicX(s), ground(s) - s.set.h * (s.n === 6 ? .85 : .56) * musicPx(s), Math.max(phone ? 30 : 38, musicPx(s) * .17)];

function fit() {
  hintAt(); const ratio = Math.min(devicePixelRatio || 1, phone ? 1.5 : 2) * sharp; world.resize(W, H, Math.max(ratio, Math.min(1, devicePixelRatio || 1)));
  const g = [...document.querySelectorAll('.hero h1 svg > g')].filter(e => e.firstChild), box = S[HERO].d.getBoundingClientRect(); head.forEach((h, i) => { const r = g[i].getBoundingClientRect(), k = r.height / (g[i].getBBox().height || 100), w = h.g.w * k; h.at = [r.left - box.left + r.width / 2, r.top - box.top + r.height / 2]; const bb = g[i].getBBox(); h.at = [r.left - box.left + (h.g.w / 2 - bb.x) * k, r.top - box.top + (50 - bb.y) * k]; h.size = [h.g.k[0] * 100 * k, h.g.k[1] * 100 * k]; });
  for (const s of S) if (s.world) letters(s);
}
function letters(s) { // the name, as wide as the page; on a phone in two lines
  const L = s.world.letters, n = L.length, rows = phone && n > 3 ? [L.slice(0, Math.ceil(n / 2)), L.slice(Math.ceil(n / 2))] : [L], wide = W - 2 * S.m, most = (phone ? .22 : .43) * V, units = r => r.reduce((a, l) => a + l.g.w + 11, -11), uh = V / (1080 * Math.max(W / 1920, V / 1080) * s.set.cut[0]), base = (s.set.gy - Math.min((1 - uh) * (s.set.cut[2] + .5), 1 - uh)) / uh + (phone ? .03 : .045);
  const cap = $('.cap', s.d), room = base * V - (cap ? cap.offsetTop + cap.offsetHeight : 0) - (phone ? 16 : 22), hs = rows.map(r => Math.min(most, wide / units(r) * 100, room / rows.length / 1.06)); let y = V * base; for (let i = rows.length - 1; i >= 0; i--) { const k = hs[i] / 100, u = units(rows[i]) * k; let x = rows.length > 1 || !s.set.side ? (W - u) / 2 : s.set.side > 0 ? S.m : W - S.m - u; for (const l of rows[i]) { l.at = [x + l.g.w * k / 2, y - hs[i] / 2]; l.size = [l.g.k[0] * hs[i], l.g.k[1] * hs[i]]; l.wide = l.g.w * k; l.high = hs[i]; x += (l.g.w + 11) * k; } y -= hs[i] * 1.09; }
}
let sharp = 1;
async function begin() {
  const {createStage, T: three, arrow} = await import('../kit/live/stage.js'); const {createWorld, lockPicture} = await import('./world.js'); T = three;
  st = await createStage($('#gl'), {base: 'kit/live/', light: 'day', alpha: true}); st.size = () => {}; world = createWorld(st, 'kit/'); if (calm) world.post.uCalm.value = 1;
  st.renderer.localClippingEnabled = true; castle = world.special('castle', 'img/castle.webp'); last = world.special('last', 'img/hall.webp'); castle.fetch(); scoreFlat = world.flat('#0a1626'); frontFlat = world.flat('#041439'); cloud = world.cut('img/cloud.webp'); bubble = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({map: bubblePicture(), transparent: true, toneMapped: false, depthTest: false})); bubble.renderOrder = 10; bubble.visible = false; st.scene.add(bubble);
  for (const s of S) if (s.n >= 0) s.world = world.floor(s.n, (s.F.big || s.F.who || '').toUpperCase(), {deep: s.set.deep || .5});
  head = [...'THEYLOCKEDUPTHEMUSIC'].map(ch => world.head(ch)); head[5].lock(true); titleL = [...'ELEVENFOLD'].map(ch => world.title(ch)); lockTex = lockPicture(); world.resize(stage.clientWidth, stage.clientHeight, 1);
  sella = await st.sella(); arrows = Array.from({length: 3}, () => { const g = arrow(0xff7a2c); g.visible = false; st.scene.add(g); return {g, live: false}; });
  for (const s of S) if (s.F?.who) s.cage = cage(s.set);
  for (let n = 0; n < 11; n++) { const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({map: lockTex, transparent: true, toneMapped: false, depthTest: false})); m.visible = false; m.renderOrder = 9; st.scene.add(m); seatLocks.push(m); }
  layout(); fit(); requestAnimationFrame(t => { was = t; frame(t); requestAnimationFrame(() => { document.body.classList.add('live'); }); setTimeout(() => document.body.classList.add('more'), 1200); });
}
const seatLocks = [];
function bubblePicture() { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = g.createRadialGradient(128, 128, 60, 128, 128, 118); r.addColorStop(0, '#bff4ff00'); r.addColorStop(1, '#bff4ff88'); g.fillStyle = r; g.beginPath(); g.arc(128, 128, 118, 0, 7); g.fill(); g.lineWidth = 8; g.strokeStyle = '#14171b'; g.stroke(); g.lineWidth = 4; g.strokeStyle = '#f4fdff'; g.stroke(); g.lineWidth = 9; g.lineCap = 'round'; g.strokeStyle = '#ffffff'; g.beginPath(); g.arc(128, 128, 92, 3.5, 4.4); g.stroke(); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; }
let floorCut; function cage({r, h}) { // thin bars of cold light, a ring above and below, and the lock
  const g = new T.Group(), light = new T.MeshBasicMaterial({color: '#f6f8ff', toneMapped: false, transparent: true, clippingPlanes: [floorCut ||= new T.Plane(new T.Vector3(0, 1, 0), 0)]}), dark = new T.MeshBasicMaterial({color: '#14171b', side: T.BackSide, toneMapped: false, transparent: true, clippingPlanes: [floorCut ||= new T.Plane(new T.Vector3(0, 1, 0), 0)]}), bars = [], N = 9;
  const pair = (a, b) => { const o = new T.Group(); o.add(new T.Mesh(a, light), new T.Mesh(b, dark)); g.add(o); return o; };
  for (let i = 0; i < N; i++) { const q = (i + .5) / N * TAU, o = pair(new T.CylinderGeometry(.013, .013, h, 6), new T.CylinderGeometry(.021, .021, h, 6)); o.userData = {q, i}; bars.push(o); }
  const rings = [.02, h].map(y => { const o = pair(new T.TorusGeometry(r, .017, 6, 60).rotateX(Math.PI / 2), new T.TorusGeometry(r, .026, 6, 60).rotateX(Math.PI / 2)); o.position.y = y; return o; });
  const lock = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({map: lockTex, transparent: true, toneMapped: false, depthTest: false, clippingPlanes: [floorCut]})); lock.renderOrder = 9; st.scene.add(lock); lock.visible = false; g.visible = false; st.scene.add(g);
  return {g, bars, rings, lock, light, dark, r, h, pose(open, t, back) { const e = 1 - (1 - open) ** 2; light.opacity = dark.opacity = 1 - ease(open * 1.15); for (const o of bars) { const {q, i} = o.userData, a = q + Math.sin(t * .25) * .12, k = r * (1 + e * (.9 + (i % 3) * .5)); o.position.set(Math.sin(a) * k, h / 2 + e * (.4 + (i % 4) * .2), Math.cos(a) * k); o.rotation.set(Math.cos(a) * e * 1.3, 0, -Math.sin(a) * e * 1.3); o.visible = back === null || (Math.cos(a) < -.05) === back; } rings.forEach((o, i) => { o.visible = back === null || (back ? false : true); o.scale.setScalar(1 + e * (i ? .7 : 1.5)); o.position.y = i ? h + e * .5 : .02; }); }};
}
function bring(n) { // a musician comes when their floor is near
  if (M[n]) return; const m = M[n] = {ready: false, kept: []}; st.musician(n).then(a => { a.root.visible = false; m.a = a; m.ready = true; m.joints = []; a.root.traverse(o => { if (o.isBone) m.joints.push(o); }); }).catch(() => { M[n] = null; });
}
function perform(n, b, dt) { // locked, then one pose melts into the other, then playing
  const m = M[n], age = now - freedAt[n]; if (!free[n]) { m.a.locked(now * .75, dt); m.was = m.joints.map(j => [j.position.clone(), j.quaternion.clone()]); return; }
  m.a.play(plays(n) || !free[n] ? b : m.rest ?? b, dt); if (plays(n)) m.rest = b; if (m.was && age < .9) { const k = 1 - ease(age / .9); m.joints.forEach((j, i) => { j.position.lerp(m.was[i][0], k); j.quaternion.slerp(m.was[i][1], k); }); } else m.was = null;
}

/* ---------- shooting ---------- */
let ptr = null, fresh = false, held = 0, drawn = 0, cheer = 0, misses = 0, heroOpen = -1e9, sellaAt = [0, 0], face = 1, lookAt = [0, 0], turnFlash = [];
/** the way of an arrow on this floor: a list of pieces, each a curve through three points */
function route(s, A, B) {
  const D = Math.hypot(B[0] - A[0], B[1] - A[1]), arc = (a, b, k = .14) => [a, [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) * .5 + (a[1] + b[1]) * .25 - Math.hypot(b[0] - a[0], b[1] - a[1]) * k], b], n = s.n, t = top(s), at = (u, v) => { const r = s.world.u, R = r.uRect.value, U = r.uUv.value; return [R.x + (u - U.x) / U.z * R.z, R.y + (v - U.y) / U.w * R.w]; };
  if (n === 5) { const a = at(.0585, .655), b = at(.459, .39); if (!phone) return [arc(A, a, .05), arc(b, B, .06)]; const q = [W * .5, t + V * .30]; return [arc(A, [W * .06, t + V * .5], .04), arc(q, B, .02)]; }
  if (n === 4) { const w = ground(s) - V * .10, m = mix(A[0], B[0], .38), o = mix(A[0], B[0], .68); return [arc(A, [m, w], .10), arc([m, w], [o, w], .22), arc([o, w], B, .12)]; } // it skips over the water
  if (n === 3) { const m = [mix(A[0], B[0], .45), t + V * .30]; return [[A, [mix(A[0], B[0], .30), A[1]], m], [m, [mix(A[0], B[0], .62), t + V * .12], B]]; } // the wood breathes in
  if (n === 10) { const m = [mix(A[0], B[0], .52), t + V * .34]; return [[A, [mix(A[0], B[0], .1), t + V * .30], m], [m, [mix(A[0], B[0], .98), t + V * .33], B]]; } // bent
  if (n === 7) { const m = [mix(A[0], B[0], .30), A[1] - V * .10]; return [arc(A, m, .05), [m, [mix(A[0], B[0], .55), t + V * .34], B]]; }
  return [arc(A, B)];
}
const on3 = (p, u) => { const v = 1 - u; return [v * v * p[0][0] + 2 * u * v * p[1][0] + u * u * p[2][0], v * v * p[0][1] + 2 * u * v * p[1][1] + u * u * p[2][1]]; };
function shoot(s, to, hit) { // hit: () => what happens there, or null
  if (!sella) return; const a = arrows.find(a => !a.live) || arrows[0], bend = hit && s.n >= 0 && s.j !== END, k = sellaPx(), from = f => [sellaAt[0] + f * k * .45, sellaAt[1] - k * 1.18], f = (bend ? route(s, from(0), to)[0][1] : to)[0] >= sellaAt[0] ? 1 : -1, A = from(f), way = bend ? route(s, A, to) : [[A, [(A[0] + to[0]) / 2, (A[1] + to[1]) / 2 - Math.hypot(A[0] - to[0], A[1] - to[1]) * .10], to]];
  const len = way.map(p => { let l = 0, q = p[0]; for (let i = 1; i <= 8; i++) { const r = on3(p, i / 8); l += Math.hypot(r[0] - q[0], r[1] - q[1]); q = r; } return l; }), speed = Math.max(900, W * 1.25) * (s.n === 7 && hit ? .42 : 1);
  Object.assign(a, {live: true, way, len, all: len.reduce((x, y) => x + y, 0), t: 0, speed, hit, base: cam, stuck: 0, s, bubble: s.n === 7 && hit}); face = f; drawn = 0; song.sfx('bow-shot-' + (1 + (Math.random() * 3 | 0)), .5); twang = 1; sing[s.n === 0 ? 0 : 1] = 1;
}
let twang = 0; const sing = [0, 0];
function openHero() { heroOpen = now; head[5].lock(false); $('#hint span').innerHTML = 'Sound on.<br>Nothing to hear yet.<br>Go up.'; sound(true, true).then(() => { song.sfx('arrow-hit-1', .6); song.sfx('catch-chime-1', .5); }); }
/** a click or tap at a point of the page */
function fire(x, y) {
  const s = S[Math.round(c)]; if (!s || !sella || Math.abs(c - s.j) > .4) return;
  if (s.j === HERO) { const l = lockOf(s), near = Math.hypot(x - l[0], y - l[1]) < l[2] * 2.2; if (heroOpen < 0 && near) return shoot(s, l, openHero); return shoot(s, [x, y], null); }
  if (s.j === END) { let best = -1, d = phone ? 46 : 70; seatLocks.forEach((m, n) => { if (!free[n] && m.at) { const e = Math.hypot(m.at[0] - x, m.at[1] - y); if (e < d) { d = e; best = n; } } }); if (best >= 0) { const n = best; bring(n); return shoot(s, seatLocks[n].at, () => release(n, 'seat')); } const who = seatLocks.findIndex((m, n) => free[n] && m.at && Math.hypot(m.at[0] - x, m.at[1] - y) < (phone ? 26 : 46)); if (who >= 0) { muted[who] = !muted[who]; if (solo >= 0) { solo = -1; } sheet(); return tune(); } return shoot(s, [x, y], null); }
  if (s.n < 0 || s.n > 10) return; const l = lockOf(s), k = musicPx(s);
  if (!free[s.n]) { const room = Math.max(phone ? 130 : 110, s.set.r * k * 1.25), inside = Math.abs(x - l[0]) < room && Math.abs(y - l[1]) < Math.max(room, s.set.h * k * .62); if (inside || misses > 1) { misses = 0; return shoot(s, l, () => release(s.n)); } misses++; song.sfx('arrow-ground-1', .3); return shoot(s, [x, y], null); }
  const i = letterAt(s, x, y); if (i >= 0) pluck(s, i); shoot(s, [x, y], null);
}
function letterAt(s, x, y) { if (!s.world) return -1; y -= top(s); return s.world.letters.findIndex(l => l.at && Math.abs(x - l.at[0]) < l.wide / 2 + 4 && Math.abs(y - l.at[1]) < l.high / 2); }
function pluck(s, i) { const l = s.world.letters[i]; if (l.pull > .75) return; l.pull = 1; s.world.pulls[i % 7] = 1; song.note(i, s.F.note); }
stage.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; const x = e.clientX, y = e.clientY, s = S[Math.round(c)]; if (s?.n >= 0 && s.n < 11 && free[s.n] && ptr) { const n = Math.min(8, Math.ceil(Math.hypot(x - ptr[0], y - ptr[1]) / 24)); let old = letterAt(s, ptr[0], ptr[1]); for (let k = 1; k <= n; k++) { const i = letterAt(s, mix(ptr[0], x, k / n), mix(ptr[1], y, k / n)); if (i >= 0 && i !== old) pluck(s, i); old = i; } } ptr = [x, y]; fresh = true; });
stage.addEventListener('pointerleave', () => { ptr = null; });
stage.addEventListener('pointerdown', e => { if (e.button || e.target.closest('a,button:not(.shoot)')) return; if (e.pointerType !== 'touch') { held = 1; fresh = true; ptr = [e.clientX, e.clientY]; song.sfx('bow-draw-1', .25); } });
stage.addEventListener('click', e => { if (e.target.closest('a,button:not(.shoot)')) { held = 0; return; } held = 0; if (e.target.closest('.shoot') && !e.clientX && !e.clientY) { const s = S[Math.round(c)], l = lockOf(s); return fire(l[0], l[1]); } fire(e.clientX, e.clientY); });
addEventListener('pointerup', () => { held = 0; });

/* ---------- the score ---------- */
const rows = FLOORS.slice(0, 11).map((F, n) => { const b = el('button', '', `${F.who}<small>${F.plays}</small>`); b.type = 'button'; b.dataset.n = n; $('.score .rows').append(b); return {b, y: 0}; }); let sc, sg; $('.score .rows').addEventListener('click', mixer); $('.score .rows').addEventListener('pointerover', e => { const b = e.target.closest('button'); tip(b ? +b.dataset.n : -1); });
function scoreFit() { sc = $('.score canvas'); sg = sc.getContext('2d'); const a = phone ? 268 : H < 560 ? 136 : Math.max(270, V * .34), r = Math.min(devicePixelRatio || 1, 2), h = V - a - (phone ? 6 : 14); sc.style.top = a + 'px'; sc.style.height = h + 'px'; $('.score .rows').style.fontSize = Math.min(16, h / 11 * .78) + 'px'; sc.width = W * r; sc.height = h * r; sg.setTransform(r, 0, 0, r, 0, 0); $('.score .rows').style.top = a + 'px'; const k = h / 11; rows.forEach((o, n) => { o.y = k * (n + .5); o.h = k; Object.assign(o.b.style, {top: k * n + 'px', height: k + 'px'}); }); sc.h = h; }
function drawScore(b) { const x0 = phone ? 178 : S.m + 232, per = phone ? 34 : 64; sg.clearRect(0, 0, W, sc.h); sg.lineJoin = 'round';
  for (let n = 0; n < 11; n++) { const o = rows[n], x1 = o.y > sc.h - sellaPx() * 1.8 ? sellaX(S[SCORE]) - sellaPx() * (phone ? .45 : .78) : W, on = plays(n), A = Math.min(o.h * .46, 26); sg.beginPath(); sg.strokeStyle = free[n] ? (on ? '#ffedcc' : '#5d6a7c') : '#3a4656'; sg.lineWidth = on ? 1.7 : 1.4; o.b.style.color = on ? '#ffedcc' : '#76828f';
    if (!free[n]) { sg.moveTo(x0, o.y); sg.lineTo(x1, o.y); } else for (let x = x0; x <= x1; x += 2) { const q = b + (x - x0) / per, e = Math.pow(loud(n, q), 1.4) * (on ? 1 : .16) * Math.min(1, (x - x0) / 14 + .1), y = o.y + Math.sin((x + b * per) * (.62 + .05 * (n % 5))) * A * e; x === x0 ? sg.moveTo(x, y) : sg.lineTo(x, y); } sg.stroke();
    if (free[n]) { const e = on ? loud(n, b) : 0; sg.fillStyle = on ? '#f7ad4e' : '#5d6a7c'; sg.beginPath(); sg.arc(x0, o.y, 4 + e * (phone ? 5 : 8), 0, 7); sg.fill(); } else { for (const [r, f] of [[9, '#ffedcc'], [5.8, '#e07f3a'], [3.2, '#ffdf98']]) { sg.fillStyle = f; sg.beginPath(); sg.arc(x0, o.y, r, 0, 7); sg.fill(); } } } }
const dial = $('#sound canvas'), dg = dial.getContext('2d'); function drawDial(b) { dg.clearRect(0, 0, 84, 48); dg.strokeStyle = light ? '#ffedcc' : '#14171b'; dg.lineWidth = 4; dg.lineCap = 'round'; dg.beginPath(); let e = 0; if (soundOn) e = many() ? .25 + song.level() * .75 : .06; for (let x = 4; x <= 80; x += 2) { const y = 24 + Math.sin(x * .3 + b * 6) * Math.sin((x - 4) / 76 * Math.PI) * 19 * e; x === 4 ? dg.moveTo(x, y) : dg.lineTo(x, y); } dg.stroke(); }

/* ---------- every picture ---------- */
let was = 0, light = false, bound = '', smooth = 0, shown = 0, slow = 0, frames = 0, miniBeat = -1;
const LIGHT = j => j === END ? 'dusk' : 'day';
function frame(t) {
  requestAnimationFrame(frame); if (document.hidden) { was = t; return; } const raw = (t - was) / 1000; was = t; const dt = Math.min(.05, raw); now += Math.min(raw, .25); frames++;
  if (!Q.has('q') && frames > 30 && !document.hidden) { slow = mix(slow, raw > .024 ? 1 : 0, .02); if (slow > .75 && sharp > .5) { sharp *= .8; slow = 0; fit(); } }
  const goal = climb(scrollY), b = beat(), old = c, far = Math.abs(goal.at - smooth); smooth = calm ? goal.at : far > 1.5 ? goal.at + Math.sign(smooth - goal.at) * .35 : mix(smooth, goal.at, 1 - Math.exp(-raw * 16)); if (Math.abs(smooth - goal.at) < .0005) smooth = goal.at; c = smooth; way = mix(way, clamp((c - old) / Math.max(dt, .001) * .6, -1, 1), .3);
  const j = Math.min(END - 1, Math.floor(c)), k = c - j, e = mix(k, ease(k), .75); cam = mix(S[j].cam, S[j + 1].cam, e); const line = mix(S[j].line, S[j + 1].line, e), near = Math.round(c);
  const P = world.post; P.uT.value = now % 1000; P.uLine.value = line;
  // passing by: she never leaves anybody she has seen
  for (const s of S) { if (!s.F?.who) continue; const see = Math.abs(c - s.j); if (see < .7 && frames > 2) s.seen += raw; if (free[s.n]) continue;
    if (s.j === near && goal.j === s.j && see < .02 && goal.hold > .38) { s.wait = (s.wait || 0) + raw; if (s.wait > (M[s.n]?.ready ? .08 : 4) && !arrows.some(a => a.live && a.hit) && !held) { shoot(s, lockOf(s), () => release(s.n)); s.wait = -9; } } else if (see > .02) s.wait = 0;
    if (c > s.j + .16 && c < s.j + 1.2 && s.seen > .12 && !arrows.some(a => a.live && a.hit)) release(s.n, 'pass'); else if (c >= s.j + 1.2 && s.seen > .12) release(s.n, 'late'); }
  // the floors that can be seen
  const early = goal.at < .02 && now < 2.5 ? .5 : goal.at < .04 && now < 9 ? 1.1 : 2.3; let up = null, down = null; const energy = [];
  for (const s of S) { const y = top(s), on = y < line + 1 && ground(s) + s.th > 1 && Math.abs(s.j - c) < 1.25; s.on = on; s.d.style.visibility = on ? 'visible' : 'hidden'; if (on) { s.d.style.transform = `translate3d(0,${y.toFixed(1)}px,0)`; if (s.j && s.j !== END) { const cut = Math.max(0, y + s.h - line); if (cut !== s.cut) { s.cut = cut; s.d.style.clipPath = cut > .5 ? `inset(-200px 0 ${cut.toFixed(0)}px 0)` : 'none'; } } if (!down) down = s; else up = s; }
    if (s.world) { if (Math.abs(s.j - c) < early) s.world.fetch(); else if (Math.abs(s.j - c) > 4) s.world.drop(); s.world.show(on); if (on) dress(s, y, b, dt); } if (s.F?.who && s.j - c < early && s.j - c > -1.6) bring(s.n); }
  if (c > 11.2) { last.fetch(); for (let n = 0; n < 11; n++) if (free[n]) bring(n); }
  P.uSplit.value = up ? ground(up) + up.th : -1; [down, up].forEach((s, i) => { if (!s) return; flood(s, P.uF.value[i], b); const to = s.world?.tone; if (to) P.uTone.value[i].set(to[0] * .8, clamp(Math.log(.70) / Math.log(clamp((to[1] - to[0]) / (to[2] - to[0]), .05, .95)), .3, 1.6), to[2], s.set.side ? s.set.side : .5); else P.uTone.value[i].set(.12, 1, .92, 0); }); P.uTop.value.set(down ? top(down) : 0, up ? top(up) : 0);
  const show = (o, s, box) => { const v = o.m.visible = s.on; if (!v) return; const y = top(s), h = s.h + (s.j === HERO ? H : 0); o.m.position.set(0, y, 0); o.m.scale.set(W, h, 1); o.u.uRect.value.set(0, y, W, s.h); o.u.uBox.value.set(box[0], y + box[1], box[2], box[3]); o.u.uT.value = now; o.u.uShow.value = mix(o.u.uShow.value, o.ready ? 1 : 0, .15); };
  const bob = calm ? 0 : Math.sin(now * .55) * 5, cb = castleBox(); show(castle, S[HERO], [cb[0], cb[1] + bob, cb[2], cb[3]]); const hb = hallBox(); show(last, S[END], hb); let sum = 0; for (let n = 0; n < 11; n++) if (plays(n)) sum += loud(n, b); sum /= 11; last.u.uMoon.value.set(hb[0] + hb[2] * .5, top(S[END]) + hb[1] + hb[3] * (phone ? .34 : .36), hb[2] * (phone ? .44 : .50), 1); last.u.uEnv.value = calm ? 0 : sum * 2;
  scoreFlat.visible = S[SCORE].on; if (S[SCORE].on) { scoreFlat.position.set(0, top(S[SCORE]), 0); scoreFlat.scale.set(W, V + TH, 1); drawScore(b); }
  heading(b); naming(b); frontFlat.visible = S[END].on; if (S[END].on) { frontFlat.position.set(0, ground(S[END]), 0); frontFlat.scale.set(W, S[END].th, 1); }
  twang *= Math.exp(-dt * 3.2); P.uAmp.value = calm ? 0 : twang * 5 * Math.cos(now * 30) + (c > .5 ? sum * 9 : 0) * (1 - ease((c - 13) / .8) * .6);
  mixCol(P.uFill.value, line); mixCol(P.uEdge.value, line, true);
  // light side or paper side for what stands on top of the picture
  const head2 = up && P.uSplit.value > 50 ? up : down, li = !!head2 && isLight(head2); if (li !== light) { light = li; document.body.classList.toggle('lightside', light); }
  const sh = c < .8 ? 1 - ease((c - .25) / .5) : c > 13 ? ease((c - 13.1) / .5) : 0; $('#sheet').style.transform = `translate3d(0,${(sh * 110).toFixed(1)}%,0)`; if (near !== shown) { shown = near; fresh = false; minis.forEach((m, n) => m.classList.toggle('here', storeyOf(n) === near)); misses = 0; ahead(); }
  const mb = Math.floor(b * 2); if (mb !== miniBeat) { miniBeat = mb; minis.forEach((m, n) => { if (free[n]) { const f = plays(n) && !calm ? ((mb % 16) + 16) % 16 : 0; m.style.backgroundPosition = phone ? `${-f * 41 - (41 - W * .0909 + 1) * .5}px ${-n * 41}px` : `${-f * 64}px ${-n * 64}px`; } else m.style.backgroundPosition = phone ? `${-(41 - W * .0909 + 1) * .5}px ${-n * 41}px` : `0 ${-n * 64}px`; }); }
  if (soundOn) song.muffle(ease(1 - Math.abs(c - LAST) * 1.15)); drawDial(now);
  // figures
  const wantLight = LIGHT(c > 13.4 ? END : near); if (wantLight !== bound) { bound = wantLight; if (bound === 'dusk') st.setLight('day', 'dusk', .4); else st.setLight(bound); }
  if (c > 13) { const q = hallBox(), s = q[2] / 1391; world.look(q[0] + 668 * s, top(S[END]) + q[1] + 514 * s, focal = 4253.5 * s, camY = 4.2); cx = q[0] + 668 * s; cy = top(S[END]) + q[1] + 514 * s; } else { cx = W / 2; cy = H * .5; focal = 4000; camY = 0; world.look(cx, cy, focal, 0); }
  floorCut.constant = -wy(line - 1); const cast = [], cages = []; for (let n = 0; n < 11; n++) { const m = M[n], s = S[storeyOf(n)]; if (m?.a) m.a.root.visible = false; seatLocks[n].visible = seatLocks[n].want = false;
    if (c > 13) { seat(n, b, dt, cast); continue; } if (!s.on || !m?.ready) continue; const px = musicPx(s), y = ground(s); m.a.root.scale.setScalar(ws(px)); m.a.root.visible = true; place(m.a.root, musicX(s), y + 1, 0); m.a.turn = -s.set.side * (n === 5 ? .1 : .16); perform(n, b, dt); cast.push(m.a.root); }
  for (const s of S) { const g = s.cage; if (!g) continue; const age = now - freedAt[s.n], open = free[s.n] ? clamp(age / .85) : 0, on = s.on && c <= 13 && open < 1 && (!free[s.n] || age < 1); g.g.visible = false; g.lock.visible = false; if (!on) continue; const px = musicPx(s); g.g.scale.set(ws(px) * (phone ? .80 : 1), ws(px), ws(px) * (phone ? .80 : 1)); place(g.g, musicX(s), ground(s) - s.set.r * px * (ground(s) - cy) / focal - 5, 0); cages.push([g, open]); const l = lockOf(s); g.at = l; const sw = calm ? 0 : Math.sin(now * 1.7) * 2, hot = ptr && !touch && Math.hypot(ptr[0] - l[0], ptr[1] - l[1]) < l[2] * 1.6; g.big = mix(g.big || 1, hot || held ? 1.14 : 1 + (calm ? 0 : .04 * Math.sin(now * 3.2)), .2); place(g.lock, l[0] + sw, l[1], 1.6); g.lock.scale.setScalar(ws(l[2] * 2 * g.big, 1.6)); g.showLock = !free[s.n];
    const sb = $('.shoot', s.d), hy = l[1] - top(s); sb.style.left = l[0] + 'px'; sb.style.top = hy + 'px'; sb.style.width = sb.style.height = l[2] * 2.5 + 'px'; const ah = $('.aimhint', s.d); if (ah) { ah.style.left = l[0] + 'px'; ah.style.top = ground(s) - top(s) - s.set.h * px - 46 + 'px'; } }
  stage.classList.toggle('end', c > 13.4); stage.classList.toggle('aim', !!S[near] && (S[near].n >= 0 && S[near].n < 11 && !free[S[near].n]));
  hero(dt, b, j, k, e); fly(dt); const solos = st.figures.filter(f => f.a !== sella).map(f => f.a);
  world.draw(dt, () => { sella.root.visible = bubble.visible = false; for (const a of arrows) a.g.visible = false; for (const [g, o] of cages) { g.g.visible = true; g.pose(o, now, true); } }, () => { sella.root.visible = true; for (const a of arrows) a.g.visible = a.live && !a.gone; bubble.visible = !!bubble.at; for (const f of solos) f.root.visible = false; for (const [g, o] of cages) { g.pose(o, now, false); g.lock.visible = g.showLock; } for (let n = 0; n < 11; n++) seatLocks[n].visible = !!seatLocks[n].want; });
  for (const [g] of cages) { g.g.visible = false; g.lock.visible = false; } if (Q.has('q')) window.PAGE = {release, song, sound, c, free, frames, cam, M, P, S, now, freedAt, st, world};
}
const isLight = s => s.j === HERO ? false : s.j === SCORE ? true : s.j === LAST ? false : s.j === END ? s.full > .5 : free[s.n] && (s.dim ?? 1) > .5 && (calm || now - freedAt[s.n] > 1.9 || reachAll() * open01((now - freedAt[s.n]) / 1.8) > Math.hypot(phone ? W * .5 : Math.max(lockOf(s)[0], W - lockOf(s)[0]) * .8, lockOf(s)[1]) * .95);
const COLS = {[HERO]: ['#dfdfdb', '#14171b'], [SCORE]: ['#0a1626', '#ffedcc'], [END]: ['#041439', '#ffedcc'], x: ['#0b0f16', '#dfdfdb']}, parsed = {};
function mixCol(v, line, edge) { const j = Math.min(END - 1, Math.floor(c)), k = ease((c - j - .1) / .6), h = q => { const s = (COLS[q] || COLS.x)[edge ? 1 : 0]; return parsed[s] ||= new T.Color().setStyle(s, T.LinearSRGBColorSpace); }; v.copy(h(j)).lerp(h(j + 1), k); }
const reachAll = () => Math.hypot(W, H) * 1.12, open01 = a => { a = clamp(a); return a < .5 ? 2 * a * a * .9 + a * .1 : 1 - 2 * (1 - a) * (1 - a) * .9 - (1 - a) * .1; };
function flood(s, f, b) { // where the colour is on this storey: centre, radius, how strong
  if (s.j === HERO) { const a = now - heroOpen; f.set(lockOf(s)[0], lockOf(s)[1], a < 6 ? reachAll() * open01(a / 1.5) : 0, a < 6 ? -1 - reachAll() * 1.35 * open01((a - 1.3) / 2.4) : 1); return; }
  if (s.j === SCORE) { f.set(0, 0, 1e5, 1); return; } if (s.j === LAST) { f.set(W / 2, 0, 0, 1); return; }
  if (s.j === END) { const some = many() > 0; if (some && c > 13.55 && !s.start) s.start = now; if (!some) s.start = 0; const a = s.start ? now - s.start : 0, u = last.u.uMoon.value, R = s.start ? a > 2 ? 1e5 : reachAll() * open01(a / 1.9) : 0; s.full = a > .5 ? 1 : 0; f.set(u.x, u.y, calm && R ? 1e5 : R, 1); s.d.classList.toggle('pale', !s.full); clip(s, f); return; }
  const n = s.n, a = now - freedAt[n], l = lockOf(s), R = !free[n] ? 0 : a > 1.85 ? 1e5 : reachAll() * open01(a / 1.8); s.dim = mix(s.dim ?? 1, plays(n) || !free[n] ? 1 : 0, .12); if (s.dim > .994) s.dim = 1; f.set(l[0], l[1], calm && R ? 1e5 : R, s.dim); clip(s, f);
}
function clip(s, f) { if (!s.lit) return; const v = f.z > 9e4 ? (s.dim ?? 1) > .5 ? 'full' : 'none' : f.z < 1 ? 'none' : `circle(${Math.max(0, f.z * .96).toFixed(0)}px at ${f.x.toFixed(0)}px ${(f.y - top(s)).toFixed(0)}px)`; if (v === s.clip) return; s.clip = v; s.lit.style.visibility = v === 'none' ? 'hidden' : 'inherit'; s.lit.style.clipPath = v === 'full' || v === 'none' ? 'none' : v; s.ink.style.visibility = v === 'full' ? 'hidden' : 'inherit'; }
const hallBox = () => { const w = phone ? W * 1.22 : Math.min(W * .70, S[END].h * .75 * 1391 / 946), h = w * 946 / 1391; return [W * (phone ? .5 : .47) - w * .487, S[END].h - h + h * .012, w, h]; };
function heading(b) { const s = S[HERO], y = top(s), a = now - heroOpen, L = head; L.forEach((h, i) => { h.m.visible = s.on && !!h.at; if (!h.m.visible) return; const lock = i === 5, pop = lock && a < 1 ? Math.sin(a * 20) * Math.exp(-a * 5) * .16 : 0, d = Math.hypot(h.at[0] - lockAt[0], h.at[1] - lockAt[1]), t = a - d / 900, jump = !calm && t > 0 && t < 1.4 ? Math.sin(t * 16) * Math.exp(-t * 4) * 12 : 0; h.u.uAt.value.set(h.at[0], h.at[1] + y, h.size[0], h.size[1]); h.u.uMove.value.set(0, jump, 0, pop); h.u.uShow.value = 1; }); }
function naming(b) { // the title, as wide as the page, behind the petals of the hall
  const s = S[END], y = top(s), rows = [titleL]; let ty = phone ? 74 : 92; for (const r of rows) { const u = r.reduce((a, l) => a + l.g.w + 11, -11), k = (W - 2 * S.m) / u; let x = S.m; r.forEach((l, i) => { l.m.visible = s.on; const at = titleL.indexOf(l), e = calm ? 0 : Math.pow(at < 11 && plays(at) ? loud(at, b) : 0, 1.5); l.lift = mix(l.lift || 0, e, .3); l.u.uAt.value.set(x + l.g.w * k / 2, y + ty + 50 * k, l.g.k[0] * 100 * k, l.g.k[1] * 100 * k); l.u.uMove.value.set(0, -l.lift * (phone ? 5 : 9), 0, 0); x += (l.g.w + 11) * k; }); ty += 109 * k; } s.titleEnd = ty; }
/** a floor's picture, its letters, and what the instrument does with them */
function dress(s, y, b, dt) {
  const w = s.world, u = w.u, n = s.n, on = n < 11 && free[n], a = on ? now - freedAt[n] : 0, e = on && plays(n) && !calm ? Math.pow(loud(n, b), 1.3) * ease((a - .2) / .5) : 0, [zoom, ax, ay] = s.set.cut; s.e = Math.max(e, (s.e || 0) * Math.exp(-dt * 7)); const E = s.e;
  const scale = Math.max(W / 1920, V / 1080) * zoom, uw = W / (1920 * scale), uh = V / (1080 * scale); u.uRect.value.set(0, y, W, V); u.uUv.value.set((1 - uw) * (phone ? s.set.px : ax), Math.min((1 - uh) * (ay + .5), 1 - uh), uw, uh); const mx = ptr && !calm ? (ptr[0] / W - .5) : 0; s.mx = mix(s.mx || 0, mx, .06); u.uPar.value.set(s.mx * -.022, calm ? 0 : clamp((c - s.j), -1, 1) * .05);
  w.pic.position.set(0, y, 0); w.pic.scale.set(W, V, 1); w.slab.position.set(0, y + V, 0); w.slab.scale.set(W, TH, 1); w.trace.position.set(0, y, 0); w.trace.scale.set(W, V, 1); u.uT.value = now % 1000; u.uB.value = b; u.uShow.value = 1; const mode = on && !calm && n < 11 ? n : -1; u.uMode.value = mode; u.uCap.value = s.set.side || 1; if (n > 10) return;
  const swing = n === 1 ? .5 + .5 * bowed(b, 4) : n === 9 ? bowed(b, 4) : E; u.uEnv.value = mix(u.uEnv.value, swing * (on ? ease(a / .6) : 0), n === 1 || n === 9 ? .25 : 1); const px = musicPx(s); u.uFrom.value.set(musicX(s) + (n === 5 ? -.42 * px : 0), y + V - s.set.bell * px); w.sing.value = on ? ease((a - .55) / .7) * (s.dim ?? 1) : 0;
  for (let i = 0; i < 7; i++) w.pulls[i] *= Math.exp(-dt * 2.6);
  const N = w.letters.length, mid = W / 2; for (const l of w.letters) { l.pull *= Math.exp(-dt * 2.8); if (!l.at) continue; let dx = 0, dy = 0, r = 0, k = 0; const i = l.i, pop = on ? a - .12 - Math.hypot(l.at[0] - musicX(s), 0) / W * .8 : 0, born = on && pop > 0 && pop < 1.2 && !calm ? Math.sin(pop * 11) * Math.exp(-pop * 4.5) : 0; k = born * .10; if (mode >= 0) { const amp = ease((a - .5) / .6);
      if (n === 1) { dx = (l.at[0] - mid) * -.13 * (1 - swing) * amp; k -= .05 * (1 - swing) * amp; }
      if (n === 2) { const hit = Math.max(0, Math.sin(((b * 2 + i * .5) % 1) * Math.PI)); dy = -hit * E * 46 * amp * (i % 2 ? 1 : .6); r = (i % 2 ? 1 : -1) * E * .05 * hit; }
      if (n === 3) { dx = Math.sin(now * 1.1 + i) * 9 * amp; r = Math.sin(now * 1.4 + i * .9) * .05 * amp; dy = Math.cos(now * 1.2 + i * 1.3) * 8 * amp; }
      if (n === 5) { const q = ((b % 8) + 8) % 8, go = q < .5 ? ease(q / .5) : 1 - ease((q - 2.2) / 2.6), h = (i * 37 % 11) / 11 - .5; const f = Math.max(0, go) * amp; dx = -f * (W * .10 + W * .16 * (N - i) / N) * (1 - (N - 1 - i) * .1); dy = f * (h * 150 - 60) + E * -5; r = f * h * 2.2; }
      if (n === 8) k += E * .10 * (.5 + .5 * Math.sin(b * Math.PI - i * .9)); if (n === 7) dy = -E * 8;
      if (n === 10) { const lit = Math.floor(b * 2) % N === i ? 1 : 0; l.lamp = Math.max(lit * (.35 + .65 * E), (l.lamp || 0) * Math.exp(-dt * 4)); dy = -l.lamp * 26 * amp; l.u.uGlow.value = mix(1, .25 + .75 * l.lamp, amp); } }
    l.u.uAt.value.set(l.at[0], l.at[1] + y, l.size[0], l.size[1]); l.u.uMove.value.set(dx, dy, r, k); l.u.uPull.value = calm ? 0 : Math.max(l.pull, n === 0 ? E * .22 : 0); }
  const h2 = s.lit && $('h2', s.lit); if (h2 && on && !calm && a > 1) h2.style.fontWeight = Math.round(300 + 260 * E); // the floor's name takes a breath with every note
}
const bowed = (b, n) => { const q = ((b / n) % 1 + 1) % 1, t = q < .5 ? q * 2 : 2 - q * 2; return (t * t * (3 - 2 * t)) * 2 - 1; };
function seat(n, b, dt, cast) { // in the hall
  const [x, y, z] = seats[n], q = focal / (40 - z), sx = cx + x * q, sy = cy - (y - camY) * q, m = M[n], L = seatLocks[n]; L.at = [sx, sy - .75 * q]; L.want = !free[n] && S[END].on; if (L.want) { const r = (phone ? 13 : 22) * (1 + (calm ? 0 : .06 * Math.sin(now * 3 + n))), hot = ptr && Math.hypot(ptr[0] - L.at[0], ptr[1] - L.at[1]) < 40; L.scale.setScalar(ws(r * 2 * (hot ? 1.25 : 1), 2)); place(L, L.at[0], L.at[1], 2); }
  if (!free[n] || !m?.ready || !S[END].on) return; m.a.root.visible = true; const a = now - freedAt[n]; m.a.root.scale.setScalar(1.18 * (a < .6 ? ease(a / .5) * (1 + .15 * Math.sin(a * 9)) : 1)); m.a.root.position.set(x, y, z); m.a.turn = -x * .026; perform(n, b, dt); cast.push(m.a.root);
}
function hero(dt, b, j, k, e) { // Sella: on a floor she waits and aims, between two floors she jumps
  const s2 = S[storeyOf(2)], up2 = c < s2.j ? 0 : ease((climb(scrollY).at >= s2.j + .001 ? 1 : climb(scrollY).hold) / .34); lift = mix(lift, V * (phone ? .20 : .27) * up2, calm ? 1 : 1 - Math.exp(-dt * 7)); cloud.m.visible = s2.on; if (s2.j - c < 1.5) cloud.fetch(); if (s2.on) { const w = sellaPx() * 2.5; cloud.at(sellaX(s2) - w / 2, ground(s2) - lift - w * .035 + (calm ? 0 : Math.sin(now * 1.3) * 3), w, w * 92 / 452); }
  const s0 = S[j], s1 = S[Math.min(END, j + 1)], go = k > .02 && k < .98, x = mix(sellaX(s0), sellaX(s1), ease((k - .1) / .8)), y = mix(ground(s0) - ground(s0) + s0.line, s1.line, e) - (go ? Math.sin(k * Math.PI) * H * .16 : 0) - (s0.n === 2 ? lift * (1 - ease(k * 1.6)) - (k < .02 && !calm ? Math.sin(now * 1.3) * 3 : 0) : 0), s = S[Math.round(c)], px = sellaPx(); sellaAt = [x, y];   const z = c > 13 ? 3 : 1.2; sella.root.scale.setScalar(ws(px, z)); place(sella.root, x, y + 1, z); let to = null; const locked = s.j === HERO ? heroOpen < 0 : s.n >= 0 && s.n < 11 && !free[s.n], age = s.n >= 0 && s.n < 11 ? now - freedAt[s.n] : 99; drawn = mix(drawn, held ? 1 : locked && !go ? .55 : 0, 1 - Math.exp(-dt * (held ? 12 : 6)));
  if (!go && (locked || held)) to = ptr && fresh && !touch ? ptr : lockOf(s.j === END || s.n > 10 || s.n < 0 && s.j ? S[1] : s); if (s.j === END && held) to = ptr; const pose = {time: now, wind: .6, face};
  if (go) { const up = way >= -.05; face = sellaX(s1) >= sellaX(s0) ? 1 : -1; if (!up) face = -face; Object.assign(pose, {mode: 'air', face, vy: up && k < .72 ? -1 : 1, flip: calm || !up ? 0 : clamp(1 - (k - .22) / .5) * (k > .2 && k < .74 ? 1 : 0)}); }
  else if (to) { const A = [x, y - px * 1.2], dx = to[0] - A[0], dy = to[1] - A[1]; if (Math.abs(dx) > 20) face = dx > 0 ? 1 : -1; lookAt[0] = mix(lookAt[0], Math.abs(dx), .25); lookAt[1] = mix(lookAt[1], dy, .25); const n = Math.hypot(...lookAt) || 1; Object.assign(pose, {mode: 'stand', face, aim: [lookAt[0] / n, lookAt[1] / n], drawn}); }
  else if (age > .25 && age < 1.7) Object.assign(pose, {mode: 'cheer'}); else if (s.j === END && c > 13.98 && many() === 11) Object.assign(pose, {mode: 'sit', yaw: .5}); else { if (s.set?.side) face = s.set.side; Object.assign(pose, {mode: 'stand', yaw: s.j === END ? .45 : undefined}); }
  sella.update(dt, pose);
}
function fly(dt) {
  for (const a of arrows) { if (!a.live) continue; const g = a.g; if (a.stuck) { a.stuck += dt; if (a.stuck > .9) { a.live = false; continue; } const p = [a.end[0], a.end[1] + (cam - a.base) + a.stuck * a.stuck * 420]; place(g, p[0], p[1], 3); g.rotation.z += 0; continue; }
    a.t += a.speed * dt; let d = a.t, i = 0; while (i < a.way.length - 1 && d > a.len[i]) { d -= a.len[i]; i++; } const u = clamp(d / a.len[i]), p = on3(a.way[i], u), q = on3(a.way[i], Math.min(1, u + .02)), r = on3(a.way[i], Math.max(0, u - .02)), shift = cam - a.base, size = ws(sellaPx() * 1.02, 3), an = Math.atan2(-(q[1] - r[1]), q[0] - r[0]); if (i !== a.i && a.i !== undefined && a.s.n === 5) { song.sfx('portal', .3, 1.3); } a.i = i;
    place(g, p[0], p[1] + shift, 3); g.scale.setScalar(size); g.quaternion.setFromUnitVectors(FWD ||= new T.Vector3(0, 0, 1), DIR.set(Math.cos(an), Math.sin(an), 0)); g.userData.trail(clamp(a.t / 200)); if (a.bubble) { bubble.at = i ? [p[0], p[1] + shift] : null; bubble.scale.setScalar(ws(sellaPx() * 1.5 * clamp((a.t - a.len[0]) / 60), 3.4)); if (i) place(bubble, p[0], p[1] + shift, 3.4); if (a.t >= a.all) { bubble.at = null; song.note(6, 'bell', .2); } } if (a.t >= a.all) { a.i = undefined; g.userData.trail(0); if (a.hit) { a.live = false; a.hit(); a.hit = null; } else { a.stuck = .001; a.end = p; a.base = cam; } } }
}
let FWD; const DIR = {x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }};

/* ---------- go ---------- */
sheet(); layout(); addEventListener('resize', layout); document.fonts?.ready.then(() => { if (!world) still(); }); if ('scrollRestoration' in history) history.scrollRestoration = 'auto';
(Q.has('plain') ? Promise.reject('asked for') : begin()).catch(e => { // no live stage here (an old machine, no WebGL): the same story as a page of pictures
  console.warn('No live stage:', e); world = null; document.body.classList.add('plain'); trackEl.remove(); S.forEach(s => { s.d.removeAttribute('style'); if (s.n >= 0) { s.d.id = 'floor-' + s.n; s.d.style.backgroundImage = `url(kit/floors/${PICS[s.n]}.webp)`; } if (s.j === END) s.d.id = 'download'; });
  $('.first').style.top = $('.front').style.top = ''; still();
});
