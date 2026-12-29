// ElevenFold, "Defend this page". The page is the level: every letter, rule, picture and button is ground to stand on, a target or loot.
// Part 1 (this file, top) is the paper: time of day from scrollY, letters, pictures, sound. It works without WebGL.
// Part 2 (play.js) puts the game's own figures on it.
import {createSong} from './live/song.js';
export const $ = (q, e = document) => e.querySelector(q), $$ = (q, e = document) => [...e.querySelectorAll(q)];
export const root = document.documentElement, calm = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(pointer: coarse)').matches;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ramp = (v, a, b) => clamp((v - a) / (b - a)), soft = t => t * t * (3 - 2 * t), rnd = (a = 1, b = 0) => b + Math.random() * (a - b);

/* ---------- where things are ---------- */
export const V = {w: 0, h: 0, y: 0, light: 0, siege: 0, p: 0, war: false, dawn: false, inStage: false, S: 62, phone: false};
const el = {build: $('#build'), floors: $('#floors'), castle: $('.castle'), dusk: $('#dusk'), siege: $('#siege'), stage: $('.stage'), bar: $('#bar'), sun: $('#day i'), pic: $('#pic'), told: $('.told'), fort: $('.fort')};
const world = $('#world'), topOf = e => { let y = 0; for (; e && e !== document.body; e = e.offsetParent) y += e.offsetTop; return y; };
let stops = [], at = {}; export const onMeasure = [];
export function measure() {
  V.w = world.clientWidth; V.h = innerHeight; V.phone = V.w <= 760; V.S = V.phone ? clamp(V.w / 390 * 41, 34, 56) : clamp(V.w / 1440 * 68, 48, 92);
  const h = V.h, b = topOf(el.build), f = topOf(el.floors), c = topOf(el.castle), d = topOf(el.dusk), s = topOf(el.siege), n = el.siege.offsetHeight - h; at = {b, f, c, d, s, n};
  // [scrollY, paper, light: 0 day, 1 dusk, 2 night]
  stops = [[0, '#f8ecd6', 0], [b - h * .3, '#fbf3e1', 0], [f - h * .5, '#fdf1d4', 0], [c, '#fbe7b9', .12], [d - h * 1.1, '#f8d38a', .4], [d, '#f4b566', .8], [d + (s - h - d) * .4, '#ec9450', 1], [d + (s - h - d) * .75, '#cf5f3e', 1.15], [s - h * .95, '#8a3340', 1.35], [s - h * .5, '#2c2350', 1.75], [s - h * .1, '#0b2452', 2],
    [s + n * .4, '#081f4b', 2], [s + n * .7, '#0e2a5e', 2], [s + n * .735, '#b9503d', 1.4], [s + n * .775, '#f0995a', 1], [s + n * .85, '#fbd394', .5], [s + n * .95, '#fdeccb', .2], [s + n + 1, '#fdeccb', .2]];
  const heaven = $('.heaven'); if (heaven) heaven.style.bottom = el.stage.offsetHeight - (el.fort.offsetTop + el.fort.offsetHeight) + 'px';
  for (const m of onMeasure) m(); look(true);
}
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const rise = $('.rise'); let paper = '', active = null; const cap = $('#pic figcaption'), SAYS = {'07': 'Shoot it: hoops send an arrow out somewhere else.', '08': 'Shoot it: bubbles carry an arrow.', '09': 'Shoot it: magnets bend an arrow.', '06': 'Shoot it: cormorants bring the arrow back.', sky: 'Here the clouds rise under your feet.'};
function look(force) {
  const y = V.y = scrollY; let i = 1; while (i < stops.length - 1 && stops[i][0] < y) i++; const A = stops[i - 1], B = stops[i], k = ramp(y, A[0], B[0]), a = hex(A[1]), b = hex(B[1]), c = a.map((v, j) => Math.round(Math.sqrt(mix(v * v, b[j] * b[j], k))));
  V.light = mix(A[2], B[2], k); const css = `rgb(${c})`; if (css !== paper) { root.style.setProperty('--paper', paper = css); const lum = (c[0] * .3 + c[1] * .59 + c[2] * .11) / 255; root.classList.toggle('dark', lum < .5); }
  const max = document.documentElement.scrollHeight - V.h, day = ramp(y, 0, max); el.sun.style.transform = `translateX(${(day * V.w).toFixed(1)}px)`; el.bar.classList.toggle('on', y > V.h * .62);
  const p = V.p = ramp(y, at.s, at.s + at.n); V.inStage = y > at.s - V.h * .75; V.war = p > .012 && p < .705; V.dawn = p > .725;
  if (V.inStage || force) stage(p);
  if (y < V.h * 1.3 && !calm) rise.style.transform = `translateY(${(y * .42).toFixed(1)}px)`;
  // the picture shows the floor that stands in the middle of the window
  if (force || y > at.c - V.h && y < at.d) { const mid = y + (V.phone ? V.h * .66 : V.h * .5); let best = rows[0]; for (const r of rows) if (r.y < mid) best = r; if (best && best !== active) { rows.forEach(r => r.img.classList.toggle('was', r === active)); active?.img.classList.remove('now'); active = best; V.floor = best.f; cap.textContent = SAYS[best.f] || 'Shoot the picture.'; show(best.img); best.img.classList.remove('was'); best.img.classList.add('now'); rows.forEach(r => r.li.classList.toggle('on', r === best)); } }
  if (y > at.d - V.h && y < at.s + V.h) { const k = ramp(y, at.d - V.h * .15, at.s - V.h), c = $('#dusk img'); $('#dusk .disc').style.transform = `translateY(${(k * k * V.h * 1.02).toFixed(1)}px)`; c.style.transform = calm ? '' : `translateY(${((.5 - k) * V.h * .07).toFixed(1)}px)`; c.style.filter = `brightness(${mix(1.04, .42, ramp(k, .45, 1)).toFixed(3)}) saturate(${mix(1, .8, k).toFixed(2)})`; }
  mood();
}
export const rows = $$('#rows li').map(li => ({li, f: li.dataset.f, n: +li.dataset.n, img: $(`.shots img[data-f="${li.dataset.f}"]`), y: 0}));
onMeasure.push(() => rows.forEach(r => r.y = topOf(r.li)));
const show = img => { if (img.dataset.src) { img.src = img.dataset.src; delete img.dataset.src; } };
new IntersectionObserver((e, o) => { if (e.some(x => x.isIntersecting)) { o.disconnect(); rows.forEach(r => show(r.img)); } }, {rootMargin: '120% 0px'}).observe(el.castle);

/* ---------- building the headline: 'by scroll' is the least, coins go faster ---------- */
export const bricks = $$('#build h2 .l'); export let built = 0; let next = 0;
export const build = n => { while (built < Math.min(n, bricks.length)) { bricks[built].classList.add('up'); built++; } };
export const due = () => Math.floor(ramp(V.y, topOf(el.build.querySelector('h2')) - V.h * .62, topOf(el.build.querySelector('h2')) + V.h * .16) * bricks.length + .001);

/* ---------- the night and the morning ---------- */
export const NIGHT = $$('.night .l'), MORNING = $$('.morning .l'), GONE = [.15, .27, .39, .51, .62];
$('.stage .night').querySelectorAll('.l'); const moon = $('.moon'); let come = 0, last = 0; MORNING[4].classList.add('odd');
{ const h = document.createElement('div'); h.className = 'heaven'; moon.replaceWith(h); h.append(moon); }
function stage(p) {
  el.stage.classList.toggle('war', V.war); el.stage.classList.toggle('dawn', V.dawn);
  const w = moon.offsetWidth || 1, cx = moon.offsetLeft + w / 2, cy = moon.offsetTop + w / 2, floor = moon.parentNode.offsetHeight, k = V.w * (V.phone ? .92 : .5) / w, up = soft(ramp(p, .765, .93));
  moon.style.transform = p < .72 ? `translateY(${(ramp(p, 0, .7) ** 2 * (floor - cy + w * .6)).toFixed(1)}px)` : `translate(${(V.w * .5 - cx).toFixed(1)}px,${(floor + w * k * mix(.6, V.phone ? -.6 : -.02, up) - cy).toFixed(1)}px) scale(${k})`;
  moon.classList.toggle('sun', p >= .72);
}
export function tick(t) { // what has to come one after the other, also when the visitor jumps
  if (t - next > (calm ? 0 : .11)) { const d = due(); if (built < d) { build(built + 1); next = t; } }
  const want = V.dawn ? Math.floor(ramp(V.p, .735, .82) * 7 + .01) : 0; if (want < come) { come = want; MORNING.forEach((l, i) => l.classList.toggle('in', i < come)); } else if (want > come && t - last > (calm ? 0 : .1)) { MORNING[come++].classList.add('in'); last = t; if (come === 7 || V.p > .8) sfx('build-done', .3); else sfx('hammer-1', .4); }
  V.come = come;
}

/* ---------- sound: silent until asked ---------- */
export const song = createSong('./kit/audio/'); export let loud = false; export const freed = new Set(); let was = '';
export const sfx = (n, g = .5, r = 1) => { if (loud) song.sfx(n, g, r); };
function mood(force) {
  if (!loud) return; const m = V.y < at.d - V.h * .1 ? 'day' : V.dawn ? 'dawn' : V.p > .005 ? 'night' : 'dusk'; if (m === was && !force) return; const from = was; was = m;
  song.on('bed', m === 'day' ? .7 : m === 'dusk' ? .35 : 0, 1.6); for (const n of freed) song.on(n, m === 'day' ? .85 : m === 'dusk' ? .3 : 0, 1.6);
  if (m === 'night') song.on('fight', .62, 1.2); else if (from === 'night') song.off('fight', 1.2); if (m === 'dawn') song.on('full', 1, 2.2); else if (from === 'dawn') song.off('full', 1);
  if (from && !force) { if (m === 'dusk' && from === 'day') sfx('night-falls', .6); if (m === 'night' && from === 'dusk') sfx('raid-horn', .5); if (m === 'dawn') sfx('dawn', .7); }
}
export const free = n => { freed.add(n); if (loud && was === 'day') song.on(n, .85, .4); };
let clock = 0; export const beat = () => loud && song.running ? song.beat() : performance.now() / 1000 * 1.5; void clock;
const btn = $('#sound'); btn.onclick = async e => { e.stopPropagation(); loud = !loud; btn.setAttribute('aria-pressed', loud); btn.textContent = loud ? 'Sound is on' : 'Sound is off'; try { localStorage.setItem('ef-sound', loud ? 1 : 0); } catch {} try { if (loud) { await song.start(); song.volume(1); mood(true); sfx('coin-pay-a-1', .5); } else { song.volume(0, .2); setTimeout(() => !loud && song.stop(), 400); } } catch { btn.textContent = 'No sound here'; } };
document.addEventListener('visibilitychange', () => { if (song.context()) document.hidden || !loud ? song.stop() : song.start(); });

/* ---------- small things of the paper ---------- */
for (const p of $$('.say')) { const walk = n => { for (const c of [...n.childNodes]) if (c.nodeType === 3) { const f = document.createDocumentFragment(); for (const part of c.data.split(/([ \n]+)/)) if (part.trim()) { const s = document.createElement('span'); s.className = 'w'; s.textContent = part; f.append(s); } else f.append(part); c.replaceWith(f); } else if (c.nodeType === 1 && c.id !== 'score') walk(c); }; walk(p); }
export const shake = (e, tilt = 4) => { if (!e) return; e.style.setProperty('--tilt', tilt + 'deg'); e.classList.remove('shot'); void e.offsetWidth; e.classList.add('shot'); };
document.addEventListener('animationend', e => e.target.classList?.contains('shot') && e.target.classList.remove('shot'));
const note = $('#note'), SAY = {steam: 'Not yet. The store page is still under lock and key, like the band.', win: 'Not yet. Sella keeps this gate shut until the castle is ready for you.', mac: 'Not yet. The zeppelin to the App Store hasn’t landed.'}; let hush = 0;
export function tell(b, x, y) { // a note, nailed to the button by her arrow
  const war = V.war && b.closest('.stage'); note.textContent = war ? 'Not now! Shoot the monsters, not the button.' : SAY[b.dataset.b]; note.classList.remove('on'); note.style.transform = 'none'; void note.offsetWidth; const w = note.offsetWidth, h = note.offsetHeight, top = y + h + 20 > V.y + V.h ? y - h - 14 : y + 8;
  note.style.transform = `translate(${clamp(x - w / 2, 16, V.w - w - 16)}px,${top}px) rotate(-2.2deg)`; note.classList.add('on'); clearTimeout(hush); hush = setTimeout(() => note.classList.remove('on'), 6500); sfx('build-start-1', .4);
}
export const quiet = () => { clearTimeout(hush); note.classList.remove('on'); };
let live = false; export const alive = v => live = v;
document.addEventListener('click', e => { const b = e.target.closest?.('[data-b]'); if (!b) return void quiet(); const r = b.getBoundingClientRect(), key = !e.detail; if (!live || key) tell(b, (key ? r.left + r.width / 2 : e.clientX), (key ? r.top + r.height * .6 : e.clientY) + scrollY); });

addEventListener('scroll', () => look(), {passive: true}); let wide = 0; addEventListener('resize', () => { if (innerWidth !== wide || !touch || Math.abs(innerHeight - V.h) > 140) { wide = innerWidth; measure(); } }); wide = innerWidth;
document.fonts?.ready.then(measure); addEventListener('load', measure); measure();
const slow = t => { if (!live) { tick(t / 1000); requestAnimationFrame(slow); } }; requestAnimationFrame(slow);
import('./play.js').then(m => m.start()).catch(e => { console.warn('The page without its game:', e); root.classList.add('flat'); document.body.classList.remove('live'); if (live) { live = false; requestAnimationFrame(slow); } });
