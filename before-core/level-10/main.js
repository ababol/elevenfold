// Starts everything: panels, keyboard, music, the menu, and the clock that ties the rules (rules/) to the 3D picture (view/).
import {draw3, views, quality, resize, titleReady, titleOn, rest, elf} from './view/view.js';
import {createMenu} from './menu.js';
import {logo, mark, leave as flight} from './title/title.js'; // the picture behind the menu
import {drawHud, drawElf} from './view/hud.js';
import {startSounds, hear} from './sound.js';
const byId = id => document.getElementById(id), LEVEL_MUSIC = { // one song for exploring, one for night attacks, one for the boss. Quiet, behind the sounds of the game; the menu's music is louder (Arnaud). To swap a song, change its line. files: the first one the browser can read is used
  explore: {files: [{file: 'music/level-10.ogg', from: 0, loop: 37.321313}, {file: 'music/level-10.mp3', from: 0.15, loop: 37.321313}], volume: 0.2}, // The Library of Silk, F (Arnaud, 2026-12-24)
  fight: {files: [{file: 'music/fight.ogg', from: 0, loop: 64}, {file: 'music/fight.mp3', from: 0.15, loop: 64}], volume: 0.22}, // the nights: Lux in Tenebris (Arnaud, 2026-12-23)
  boss: {files: [{file: 'music/boss-10.ogg', from: 0, loop: 51.216854}, {file: 'music/boss-10.mp3', from: 0.15, loop: 51.216854}], volume: 0.22, fresh: true}, // The Binding Griffin, F (Arnaud, 2026-12-24). fresh: starts from its beginning each time
}, letters = {};
window.keyName = code => letters[code] || code.slice(3);
window.panel = (title, body, button) => { byId('panel').hidden = false; byId('ptitle').textContent = title; byId('ptext').textContent = body; byId('go').textContent = button; byId('panel').dataset.state = state; };
function won() {
  const n = SLOTS.filter(s => run.gear[s] !== undefined).length, min = Math.floor(stats.time / 60), sec = Math.round(stats.time % 60);
  panel('Level 10 complete', `You beat the Binding Griffin on day ${clock.day}, in ${min} min ${sec} s, with ${stats.kills} enemies beaten and ${n} of 5 gear slots filled. The tenth floor of the castle comes next.`, 'Play again');
}
window.won = won;
function play() { startMusic(); if (state !== 'paused') { reset(); views.snap = true; } held.clear(); state = 'play'; byId('panel').hidden = true; byId('go').blur(); }
function pause() { held.clear(); if (state === 'play') state = 'paused'; }

/* ---------- music: one song by day, one for night attacks, one for the boss ---------- */
let songs, playing;
async function loadSong({files}, to) { // a song is ready when it has a start()
  for (const {file, from, loop} of files) try {
    const b = await audio.decodeAudioData(await (await fetch(file)).arrayBuffer()); let s;
    to.start = () => { s?.stop(); s = audio.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = from; s.loopEnd = Math.min(from + loop, b.duration); s.connect(to.gain); s.start(0, from); }; to.start(); return;
  } catch (e) { console.warn('This browser could not play', file, e); }
}
function startMusic() {
  try {
    audio ||= new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); startSounds(audio).catch(e => console.error('No sounds', e)); if (songs) return; songs = {};
    for (const [name, song] of Object.entries(LEVEL_MUSIC)) {
      const gain = audio.createGain(); gain.gain.value = 0; gain.connect(audio.destination); loadSong(song, songs[name] = {gain});
    }
  } catch (e) { console.error('No sound', e); }
}
function mixMusic() {
  if (!songs) return; const on = soundOn && !menu.mode && /play|ending|won/.test(state), next = awake() ? 'boss' : clock.part === 'night' ? 'fight' : 'explore';
  if (on && next !== playing) { playing = next; if (LEVEL_MUSIC[next].fresh) songs[next].start?.(); }
  for (const [name, {gain}] of Object.entries(songs)) gain.gain.setTargetAtTime(on && name === next ? LEVEL_MUSIC[name].volume : 0, audio.currentTime, on ? 0.9 : 0.4);
}

/* ---------- menu and keyboard. Keys go by position, so AZERTY plays on ZQSD ---------- */
const menu = createMenu(byId('menu'), {logo, mark, leave: flight, on: titleOn, onPlay() { state = 'ready'; play(); menu.close(); }, onResume() { play(); menu.close(); }, onMute(muted) { soundOn = !muted; }, jumps: JUMPS, helps: HELPS, onJump(id) { // the developer menu, rules/dev.js
  startMusic(); held.clear(); state = 'play'; const h = HELPS.find(o => o.id === id); if (h) h.act(); else { devJump(id); views.snap = true; } menu.close();
}});
byId('go').addEventListener('click', play);
const USED = /^(Key[WASDEC]|Space|Arrow(Left|Right|Up|Down))$/;
try { navigator.keyboard?.getLayoutMap?.().then(m => m.forEach((key, code) => { if (/^Key/.test(code)) letters[code] = key.toUpperCase(); }), () => {}); } catch {}
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || menu.mode) return;
  if (/^Key/.test(e.code) && /^\p{L}$/u.test(e.key)) letters[e.code] = e.key.toUpperCase();
  if (e.code === 'Escape') { if (state === 'play') { pause(); menu.open('pause'); } else if (/dead|won/.test(state)) { byId('panel').hidden = true; state = 'ready'; reset(); menu.open('title'); } return; }
  if (/dead|won/.test(state)) { if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat && document.activeElement !== byId('go')) { e.preventDefault(); play(); } return; }
  if (state !== 'play' || !USED.test(e.code)) return;
  e.preventDefault(); if (e.repeat) return; if (e.code === 'KeyC') { views.behind = !views.behind; return; }
  press(e.code); held.add(e.code);
});
addEventListener('keyup', e => held.delete(e.code));
const leave = () => { if (state === 'play') { pause(); menu.open('pause'); } held.clear(); };
addEventListener('blur', leave); document.addEventListener('visibilitychange', () => document.hidden && leave());

/* ---------- running, and a simpler picture on slower computers ---------- */
let last = 0, owed = 0, ticks = 0; window.auto = !window.KEEP;
// The picture gets simpler when it runs slowly, and finer again when there is time to spare. Judged by the middle one of the last 1.5 s of pictures, so a short hitch or a file that loads changes nothing.
const SLOW = 0.0235, GOOD = 0.019, pace = {ready: false, list: [], sum: 0, skip: 1, from: null, was: 0, good: 0, need: 8, rest: 0};
rest.catch(() => {}).then(() => { pace.ready = true; pace.skip = 2; });
function follow(dt) {
  if (!pace.ready || document.hidden || dt > 1.5) return; if (pace.skip > 0) { pace.skip -= dt; return; } pace.rest = Math.max(0, pace.rest - dt);
  pace.list.push(dt); pace.sum += dt; if (pace.sum < 1.5) return; const m = pace.list.sort((a, b) => a - b)[pace.list.length >> 1], span = pace.sum, to = n => { quality.set(n); pace.skip = 0.5; pace.good = 0; }; pace.list = []; pace.sum = 0;
  if (m > SLOW) {
    if (pace.raised) { pace.need = Math.min(240, pace.need * 2); pace.raised = false; } pace.good = 0; if (pace.rest > 0) return;
    if (pace.from === null) { pace.from = quality.level; pace.was = m; }
    if (quality.level < 3) return to(quality.level + 1); if (m > pace.was * 0.85 && pace.from < 3) { to(pace.from); pace.rest = 120; } pace.from = null; // simpler didn't help, so the picture isn't what is slow (a computer that saves power shows 30 a second, whatever we draw): back to the fine one
  } else { pace.from = null; pace.good = m < GOOD ? pace.good + span : 0; if (pace.good > 6) pace.raised = false; if (pace.good >= pace.need && quality.level > 0) { to(quality.level - 1); pace.raised = true; } }
}
function frame(t) {
  requestAnimationFrame(frame); if (!window.auto) { last = t; return; }
  const dt = (t - last) / 1000; last = t; owed = Math.min(owed + dt, 0.1);
  if (menu.mode !== 'title' && state !== 'paused') while (owed >= STEP) { step(STEP); owed -= STEP; } else owed = 0;
  hear(dt);
  draw3(dt, menu.mode === 'title'); drawHud(menu.mode !== 'title'); if (menu.mode !== 'title') drawElf(elf()); byId('hud').style.opacity = 1 - (views.white || 0);
  if (++ticks % 15 === 0) mixMusic();
  follow(dt);
}
reset(); state = 'ready'; draw3(0.016, false); // once behind the loading bar, so that pressing Play doesn't have to wait for it
await titleReady(); draw3(0.016, true); menu.open('title'); byId('wait').remove(); Object.assign(window, {menu, play, views, draw3, drawHud, quality, resize});
requestAnimationFrame(t => { last = t; frame(t); });
