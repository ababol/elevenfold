// Starts everything: panels, keyboard, music, the menu, and the clock that ties the rules (rules/) to the 3D picture (view/).
import {draw3, views, quality, resize, titleReady, titleOn, prepare3, prepareLater, early, prepareTitle, rest, elf, intro, bringOpening, arriving, PHONE, WEBKIT} from './view/view.js';
import {createMenu} from './menu.js';
import {createGoal} from './goal.js'; // how far you are, on the pause screen
import {logo, mark, leave as flight} from './title/title.js'; // the picture behind the menu
import {drawHud, drawElf, pen} from './view/hud.js';
import {startSounds, hear} from './sound.js';
import {createCoop, invited} from './coop/play.js'; // two players: asleep until somebody plays with a friend
import {createSave, lost, wayTo, wayHere} from './save.js'; // the game saves itself
import {unroll, player} from './tape.js'; // phones: songs are unpacked piece by piece
import * as OWN from './own.js'; // the level's own music, words and extras (levels/NN/own.js)
const byId = id => document.getElementById(id), LEVEL_MUSIC = OWN.MUSIC, letters = {};
window.keyName = code => letters[code] || code.slice(3);
window.panel = (title, body, button) => { byId('panel').hidden = false; byId('next').hidden = true; if (state === 'dead') { save.died(); forget(); } byId('ptitle').textContent = title; byId('ptext').textContent = body; byId('go').textContent = button; byId('panel').dataset.state = state; };
/* ---------- from level to level (rules/march.js): the day, who comes along and the trail of the journey (save.js) stand behind the # of the next level's address, because every level is a page of its own:
   #came-<level they left>-<day>-<mounted knights>-<knights>-<archers>-<name of the game that was won>-<name of the journey>-<level it began in>-<deaths>-<days so far>-<seconds so far>-<what they wear>-<what player two wears>-with, if a friend has played along ---------- */
const NEXT = byId('next').getAttribute('href'), onward = () => NEXT && march && (!coop.on || /^\.\.\//.test(NEXT)) /* two go up together where all floors stand side by side */ ? ` Day ${march.day} begins on the next floor.${comesAlong(march) ? ` ${comesAlong(march)} come${march.rider + march.knight + march.kip === 1 ? 's' : ''} along.` : ''}` : '';
const BELOW = [TOWER[placeOf() - 2], LEVEL.number - 1]; // from where one comes here. The second: before 2026-12-28 the levels stood in the order of their numbers, and somebody may still be on the way
let arrived = null; { const at = location.hash || wayHere() /* closed while this floor was loading: they still come from below */, m = /^#came-(\d{1,2})-(\d{1,4})-(\d)-(\d{1,2})-(\d{1,2})-(\w+)(?:-(\w+)-(\d{1,2})-(\d{1,4})-(\d{1,5})-(\d{1,7})(?:-(g\w{7}))?(?:-(g\w{7}))?(-with)?)?$/.exec(at), most = (n, k) => Math.min(+n, k);
  if (m && BELOW.includes(+m[1]) && !lost(m[6]) && +m[2] > 0) { const knight = most(m[4], MARCH.others); came = {level: placeOf() - 1, day: +m[2], rider: most(m[3], MARCH.riders), knight, kip: most(m[5], MARCH.others - knight), kit: kitOf(m[12]), friend: kitOf(m[13])}; arrived = {pass: m[6], trail: {id: m[7] || m[6], from: +(m[8] || 0), deaths: +(m[9] || 0), days: +(m[10] || 0), time: +(m[11] || 0), ...m[14] ? {two: true} : {}}}; } } // who lost doesn't get them back by loading the page again
const save = createSave({arrived, two: () => coop.on && !coop.host, changed: () => menu.refresh()});
function forget() { if (/^#came-/.test(location.hash)) try { history.replaceState(null, '', location.pathname + location.search); } catch {} }
const above = () => { const t = save.total(), way = `#came-${LEVEL.number}-${march.day}-${march.rider}-${march.knight}-${march.kip}-${save.name}-${t.id}-${t.from}-${t.deaths}-${t.days}-${t.time}${(two.on ? two.kits : [run]).map(k => '-' + kitCode(k)).join('')}${t.two ? '-with' : ''}`; wayTo(nextLevel(), way); return NEXT + way; };
byId('next').addEventListener('click', e => { if (coop.on) { e.preventDefault(); return coop.onward(); } byId('next').href = above(); audio?.suspend(); if (PHONE && BESIDE) { e.preventDefault(); goTo(above()); } }); // the page they leave falls silent, should it stay open beside the new one
// The next floor starts by itself (Arnaud, 2026-12-30: "do we really need this title screen when switching to next floor ? i think we should play it right away no?"): the picture goes white, and the next page comes out of it.
// The panel is left where no floor follows, where the next one is not beside this page (a private page may open another one only at a click), and for whoever comes back here with the browser's button.
// Phones: the next floor takes this one's place. Else Safari keeps this page for its Back button, with 300 to 700 MB, and then the floor after the next one no longer fits (iPhone 16 Pro, 30 December 2026).
// "New game" further up goes back to the ground floor, where every journey begins (Arnaud, 2026-12-31). Only where all floors stand side by side.
const downTo = () => NAMES.ground && placeOf() > 1 ? NAMES.ground : '';
const goTo = url => PHONE ? location.replace(url) : location.href = url;
let going = false; const BESIDE = window.upAtOnce = /^\.\.\//.test(NEXT);
function ascend() { if (going) return; going = true; byId('panel').hidden = true; document.documentElement.dataset.leaves = ''; setTimeout(() => { if (coop.on) return coop.onward(); audio?.suspend(); goTo(above()); }, 450); }
addEventListener('pageshow', e => { if (!e.persisted || !going) return; going = false; delete document.documentElement.dataset.leaves; menu.refresh(); if (state === 'won') won(true); });
function won(stays = false) {
  if (coop.on && window.paradise) return void setTimeout(() => coop.finish()); // each on their own screen: the party is for one
  if (BESIDE && onward() && stays !== true) { save.keep(true); return ascend(); }
  const n = SLOTS.filter(s => run.gear[s] !== undefined).length, min = Math.floor(stats.time / 60), sec = Math.round(stats.time % 60);
  panel(`${floorName().replace(/^./, c => c.toUpperCase())} complete`, `You beat ${LEVEL.boss.replace(/^The /, 'the ')} on day ${clock.day}, in ${min} min ${sec} s, with ${stats.kills} enemies beaten and ${n} of 5 gear slots filled. ${LEVEL.done ? words(LEVEL.done) : comesNext()}${mate?.free != null ? ` ${window.band.says('join')} your band.` : ''}${onward()}`, 'Play again'); byId('next').hidden = !onward(); if (!onward()) save.finish(); else { save.keep(true); byId('next').focus({preventScroll: true}); }
}
window.won = won;
function play(how) { // how: 'anew' when the player gives the saved game up
  if (coop.on) return coop.waits ? coop.resume() : coop.again(); startMusic(); if (state !== 'paused') { save.begin(how === 'anew'); if (how === 'anew') forget(); reset(); views.snap = true; } held.clear(); state = 'play'; byId('panel').hidden = true; byId('go').blur(); }
function pause() { if (coop.on) { coop.pause(); return save.keep(true); } held.clear(); if (state === 'play') { state = 'paused'; save.keep(true); } }
function goOn() { // the saved game
  startMusic(); let same = save.load(); if (same) try { draw3(0.016, false); } catch (e) { console.error('The saved game can not be drawn', e); same = false; reset(); }
  views.snap = true; held.clear(); if (state === 'won') return won(); state = 'play'; byId('panel').hidden = true; if (!same) say(p.x, p.y - 58, 'The game has changed since your save, so this floor starts again', '#ffd766');
}

/* ---------- music: one song by day, one for night attacks, one while the boss fights you ---------- */
// with: {files, volume()}: a second part of a song, exactly as long, that goes along with it and may be heard without it (level 12: the voice inside the dragon).
let songs, played = ''; const fit = ({files}) => PHONE ? [...files].sort((a, b) => /mp3$/.test(b.file) - /mp3$/.test(a.file)) : files, unpack = async (bytes, from) => PHONE && await unroll(audio, bytes, from) || audio.decodeAudioData(bytes), loud = g => () => g.gain.value > 0.0005;
async function loadSong(song, to, first) { // first: the song this one goes along with
  for (const {file, from, loop} of fit(song)) try {
    const b = await unpack(await song.data || await (await fetch(file)).arrayBuffer(), from), begin = () => { song.source?.stop(); const s = song.source = player(audio, b); s.heard = loud(to); s.loop = true; s.loopStart = from; s.loopEnd = Math.min(from + loop, b.duration); s.connect(to); if (first) s.start(audio.currentTime, from + (audio.currentTime - first.since) % loop); else { song.since = audio.currentTime; s.start(0, from); song.with?.begin?.(); } };
    song.begin = begin; begin(); if (song.with) { const g = song.with.gain = audio.createGain(); g.gain.value = 0; g.connect(audio.destination); loadSong(song.with, g, song); } return;
  } catch (e) { console.warn('This browser could not play', file, e); }
}
function startMusic() {
  try {
    audio ||= new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); startSounds(audio).catch(e => console.error('No sounds', e)); if (songs) return; songs = {};
    for (const [name, song] of Object.entries(LEVEL_MUSIC)) {
      const gain = audio.createGain(); gain.gain.value = 0; gain.connect(audio.destination); songs[name] = gain; if (!PHONE || name === 'explore') loadSong(song, gain); else for (const {file} of fit(song).slice(0, 1)) song.data = fetch(file).then(r => r.arrayBuffer()).catch(() => null); // phones: the other songs wait until they are needed (mixMusic)
    }
  } catch (e) { console.error('No sound', e); }
}
// The portal (Arnaud, 2026-12-25): heard from the press of Play until the garden appears. It has its own file, loaded with the title screen, so that it never comes late (sounds/portal.mp3, made by tools/eye_sounds.py).
let portal = fetch('sounds/portal.mp3').then(r => r.arrayBuffer()).catch(() => null);
async function throughPortal() {
  if (!soundOn) return; const from = performance.now();
  try {
    audio ||= new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); const file = await portal; if (!file) return; if (file instanceof ArrayBuffer) portal = audio.decodeAudioData(file);
    const s = audio.createBufferSource(), g = audio.createGain(), late = (performance.now() - from) / 1000; s.buffer = await portal; g.gain.value = 0.5; s.connect(g).connect(audio.destination); if (soundOn) { s.start(0, late); window.portalPlayed = (window.portalPlayed || 0) + 1; }
  } catch (e) { console.warn('No portal sound', e); }
}
// Come up from the floor below: no title screen, the game begins (see ascend). Some browsers allow sound only after a key or a click on this page: then it comes with the first one.
function arriveHere() {
  play(); save.keep(true); menu.close(); arriving(); const from = performance.now(); audio?.resume().then(() => { if (performance.now() - from < 800) throughPortal(); }, () => {});
  const on = ['keydown', 'pointerdown', 'touchend'], wake = () => { if (audio && audio.state !== 'running') audio.resume().catch(() => {}); if (!audio || audio.state === 'running') for (const k of on) removeEventListener(k, wake, true); }; for (const k of on) addEventListener(k, wake, true);
}
window.throughPortal = throughPortal; // the way into the castle sounds and feels like the way into the level (rules/port.js)
// The voice of the opening shot (opening/opening.js): fetched with the title screen, so that it never comes late.
let story = null; const fetchStory = () => story ||= fetch('opening/voice.mp3').then(r => r.arrayBuffer()).then(b => audio.decodeAudioData(b)); if (intro.wanted()) fetch('opening/voice.mp3').catch(() => {});
intro.voice = {
  now: null,
  async play(from) {
    if (!soundOn || !audio) return; const at = performance.now(); this.want = true;
    try { const b = await fetchStory(), late = from + (performance.now() - at) / 1000; if (!this.want || late >= b.duration) return; const s = audio.createBufferSource(), g = audio.createGain(); s.buffer = b; s.connect(g).connect(audio.destination); s.start(0, late); this.now = {s, g}; } catch (e) { story = null; console.warn('No voice', e); }
  },
  stop() { this.want = false; if (PHONE) story = null; /* 10 MB, and most play it once */ if (!this.now) return; const {s, g} = this.now; this.now = null; try { g.gain.setTargetAtTime(0, audio.currentTime, 0.06); s.stop(audio.currentTime + 0.4); } catch {} },
};
window.showOpening = () => { if (audio) fetchStory().catch(() => {}); intro.start(); };
addEventListener('pointerdown', () => intro.skip());
// The pause screen says what to do now, and how far the road to the castle is built (goal.js).
const openPause = () => { goal.show({say: typeof goalLine === 'function' ? goalLine() : goalText(), where: floorName(LEVEL.number).replace(/^./, c => c.toUpperCase()), day: clock.day, ground: LEVEL.number === 1, walls: town.walls.filter(w => w.hp > 0).length, of: LINES.length, boss: gate ? 'beaten' : awake() ? 'awake' : 'asleep'}); menu.open('pause'); };
// The band in the music hall (rules/hall.js) is heard near it, instead of the level's song: the menu's song with everybody who was free when you came to this level. It goes on while nobody hears it, so whoever comes back finds it further on.
let hall = null; const HALL_SONG = {volume: 0.5, under: 0.04, loop: 128}; // under: what is left of the level's song right in front of the hall
window.hallBeat = () => hall?.source && audio.state === 'running' ? Math.max(0, audio.currentTime - (audio.outputLatency || 0) - hall.since) % hall.source.loopEnd * 1.5 : null; // where the song is, in beats: the players keep to it (view/band.js)
const bandSong = n => Promise.resolve(window.menuSong?.(n) || fetch(`music/band-${String(n).padStart(2, '0')}.mp3`).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(b => unpack(b)));
function hearHall(near) {
  if (hall) return hall.gain.gain.setTargetAtTime(near * HALL_SONG.volume, audio.currentTime, 0.5); if (!near) return;
  const n = placeOf() - 1, me = hall = {gain: audio.createGain()}; me.gain.gain.value = 0; me.gain.connect(audio.destination);
  bandSong(n).then(b => {
    const s = player(audio, b); s.heard = loud(me.gain); s.loop = true; s.loopEnd = Math.min(HALL_SONG.loop, b.duration); s.connect(me.gain); me.since = audio.currentTime; s.start(me.since); me.source = s;
  }).catch(e => { console.warn('The band can not be heard', e); setTimeout(() => { if (hall === me) hall = null; }, 20000); });
}
function mixMusic() {
  if (!songs) return; const on = soundOn && !menu.mode && /play|ending|won/.test(state) && !(solo && !solo.stays), playing = awake() ? 'boss' : clock.part === 'night' && LEVEL_MUSIC.fight ? 'fight' : 'explore', near = on ? hallNear() : 0;
  hearHall(near); const beside = solo?.source ? bandNear() : 0, under = (hall?.source ? 1 - near * (1 - HALL_SONG.under) : 1) * (1 - beside * (1 - HALL_SONG.under)) * (LEVEL.tells?.() ? 0.35 : 1); // the level's song makes room only once the band can really be heard
  if (on && playing !== played) { if (LEVEL_MUSIC[playing].data) { loadSong(LEVEL_MUSIC[playing], songs[playing]); LEVEL_MUSIC[playing].data = null; } else if (LEVEL_MUSIC[playing].fresh && songs[playing].gain.value < 0.01) LEVEL_MUSIC[playing].begin?.(); played = playing; }
  for (const [name, gain] of Object.entries(songs)) gain.gain.setTargetAtTime(on && name === playing ? LEVEL_MUSIC[name].volume * under * intro.song : 0, audio.currentTime, on ? 0.9 : 0.4);
  for (const {with: part} of Object.values(LEVEL_MUSIC)) part?.gain?.gain.setTargetAtTime(on ? part.volume() : 0, audio.currentTime, on ? 0.7 : 0.4);
}

// The freed musician (rules/band.js) plays: alone, then with everybody who is free. The level's song waits meanwhile.
// Then the menu's song goes on with all of them, where that piece of it ended, for as long as you are near them and until you have left through the gate (Arnaud, 2026-12-28: "make the musician play his / her song and join me at the portal").
let solo = null, soloFile = null; const STAY = {volume: 0.5, bar: 40, full: 520, hears: 900}, /* bar: where freed-NN.mp3 ends in the song; full, hears: px from the musician */ bandNear = () => LEVEL.guest && state === 'ending' ? 0 /* the flight has its own sounds */ : clamp((STAY.hears - Math.abs(p.x - mate.x)) / (STAY.hears - STAY.full), 0, 1), FREED = `music/freed-${String(placeOf()).padStart(2, '0')}.mp3`;
function hearBand() {
  if (!mate || state === 'paradise') { if (solo) { solo.gain.gain.setTargetAtTime(0, audio.currentTime, 0.3); solo.source?.stop(audio.currentTime + 1.5); solo = null; } return; }
  if (audio) soloFile ||= fetch(FREED).then(r => r.arrayBuffer()).then(b => unpack(b, 0)).catch(e => { console.warn('The musician can not be heard', e); return null; }); // while they still wait
  if (mate.free !== null) window.band.keep(); if (solo) { solo.gain.gain.setTargetAtTime(!soundOn || menu.mode || !/play|ending|won/.test(state) ? 0 : solo.stays ? STAY.volume * bandNear() : 0.6, audio.currentTime, solo.stays ? 0.4 : 0.1); return; }
  if (mate.free === null || mate.free < (LEVEL.rises || 0) || !audio) return; if (mate.free > 1.5 + (LEVEL.rises || 0)) return stays(audio.currentTime, bandSong(window.band.joined().length)); // a saved game, or the piece is over
  const me = solo = {gain: audio.createGain()}; me.gain.connect(audio.destination); mixMusic(); if (hall?.source) { hall.source.stop(); hall = null; } const song = bandSong(window.band.joined().length); song.catch(() => {}); // on a computer 45 MB each: the hall gives its song back
  soloFile.then(b => { if (!b || solo !== me) { if (solo === me) solo = null; return; } const s = me.source = player(audio, b); s.connect(me.gain); s.onended = () => { me.gain.disconnect(); if (solo === me) { solo = null; if (mate) stays(ends, song); } }; s.start(); const ends = audio.currentTime + MATE.solo; if (window.KEEP) (window.heard ||= {})[FREED] = 1; });
}
function stays(from, song) {
  const me = solo = {gain: audio.createGain(), stays: true}; me.gain.gain.value = 0; me.gain.connect(audio.destination);
  song.then(b => { if (solo !== me) return; const s = me.source = player(audio, b), t = audio.currentTime; s.heard = loud(me.gain); s.loop = true; s.loopEnd = Math.min(HALL_SONG.loop, b.duration); s.connect(me.gain); s.start(t, (STAY.bar * 8 / 3 + Math.max(0, t - from)) % s.loopEnd); }).catch(e => { console.warn('The band can not be heard', e); });
}
/* ---------- menu and keyboard. Keys go by position, so AZERTY plays on ZQSD ---------- */
const menu = createMenu(byId('menu'), {logo, mark, leave: flight, on(event, i) { titleOn(event, i); if (event === 'begin' ? !save.info : document.querySelectorAll('#menu .items button')[i]?.dataset.do === 'anew' && event === 'commands') bringOpening(); /* its band and hall come while the title screen is open, as soon as a new game is likely */ if (event === 'play') { throughPortal(); window.feel?.('enter'); } }, saved: save, onPlay(how) { if (how === 'anew') { window.band.reset(); if (NAMES.ground) save.fresh(); if (downTo()) { going = true; document.documentElement.dataset.leaves = ''; audio?.suspend(); return setTimeout(() => goTo(`${downTo()}#new`), 450); } } state = 'ready'; if (how === 'continue') goOn(); else play(how); menu.close(); const film = how !== 'continue' && intro.wanted(); whenReady(() => { if (film) showOpening(); hold(); }); }, onResume() { play(); menu.close(); }, onMute(muted) { soundOn = !muted; }, jumps: JUMPS, helps: HELPS, two: NAMES.offered ? {name: 'Play as two', first: invited, on: () => coop.on, open: () => coop.on ? coop.leave() : coop.open()} : null, onJump(id) { // the developer menu, rules/dev.js
  startMusic(); held.clear(); state = 'play'; const h = HELPS.find(o => o.id === id); if (h) h.act(); if (!h || id === 'came') save.leave(); else save.spoil(); if (!h) { devJump(id); views.snap = true; } menu.close(); whenReady(() => {});
}});
const coop = createCoop({menu,
  begun(again, live, trail) { if (coop.host) { if (!live) save.begin(); save.together(); } else save.leave(trail); intro.stop(); startMusic(); if (!again) throughPortal(); byId('panel').hidden = true; byId('go').blur(); views.snap = true; },
  over() { save.leave(); byId('panel').hidden = true; held.clear(); reset(); state = 'ready'; views.snap = true; menu.open('title'); },
  resume() { play(); },
  alone() { last = performance.now(); owed = 0; if (!save.on) save.begin(); },
  keep() { save.keep(true); }, save,
  up(host) { audio?.suspend(); goTo(host ? above() : `${NEXT}#two`); }, // who came to help has no army and no journey of their own here: the friend brings both
  paradise() { window.paradise(); },
});
const goal = createGoal(byId('menu')); byId('go').addEventListener('click', play);
const USED = /^(Key[WASDEC]|Space|Arrow(Left|Right|Up|Down))$/;
try { navigator.keyboard?.getLayoutMap?.().then(m => m.forEach((key, code) => { if (/^Key/.test(code)) letters[code] = key.toUpperCase(); }), () => {}); } catch {}
const seatOf = e => e.seat ?? (e.isTrusted ? undefined : 0); // two at one computer: whose controller it was (controls.js). A real key belongs to whoever has the keyboard
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || menu.mode) return;
  if (/^Key/.test(e.code) && /^\p{L}$/u.test(e.key)) letters[e.code] = e.key.toUpperCase();
  if (intro.on) { e.preventDefault(); if (!e.repeat) intro.skip(); return; } // any key skips the opening shot
  if (e.code === 'Escape') { if (state === 'play') { pause(); openPause(); } else if (/dead|won/.test(state)) { if (coop.on) return coop.leave(); byId('panel').hidden = true; state = 'ready'; reset(); menu.open('title'); } return; }
  if (/dead|won/.test(state)) { if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat && document.activeElement !== byId('go')) { if (byId('next').hidden) { e.preventDefault(); play(); } else if (document.activeElement !== byId('next') || e.code === 'Space') { e.preventDefault(); byId('next').click(); } } return; }
  if (coop.shared && e.code !== 'KeyC' ? coop.press(e.code, seatOf(e)) : false) return e.preventDefault();
  if (state !== 'play' && !(coop.on && state === 'ending') || !USED.test(e.code)) return;
  e.preventDefault(); if (e.repeat) return; if (e.code === 'KeyC') { views.behind = !views.behind; return; }
  if (coop.on) coop.press(e.code, seatOf(e)); else { press(e.code); held.add(e.code); }
});
addEventListener('keyup', e => coop.on ? coop.release(e.code, seatOf(e)) : held.delete(e.code));
const leave = () => { if (coop.mode === 'online') return coop.letGo(); intro.stop(); if (state === 'play') { pause(); openPause(); } held.clear(); };
addEventListener('blur', leave); addEventListener('pagehide', () => save.keep(true)); document.addEventListener('visibilitychange', () => document.hidden && leave());

/* ---------- running, and a simpler picture on slower computers ---------- */
let last = 0, owed = 0, ticks = 0; window.auto = !window.KEEP;
// The picture gets simpler when it runs slowly, and finer again when there is time to spare. Judged by the middle one of the last 1.5 s of pictures, so a short hitch or a file that loads changes nothing.
// Phones and tablets aim at 60 pictures a second (Arnaud, 26 December 2026: "Can we target 60fps mini 30?"). A phone that is warm slows itself down; if it can't hold 60 even with the simplest picture, it shows a steady 30, which is half the work, cools down, and tries 60 again later.
// On a Mac with Safari's engine (the App Store app) the picture stays at its finest (Arnaud, 30 December 2026: "i dont want the picture simpler to hold 60"). Only a Mac that stays under about 42 pictures a second for 6 s gets a simpler one: a busy moment of another program doesn't count.
const SLOW = PHONE ? 0.0205 : 0.0235, GOOD = PHONE ? 0.0182 : 0.019, pace = {ready: false, list: [], sum: 0, skip: 1, from: null, was: 0, good: 0, need: PHONE ? 60 : 8, slow: 0, soft: 0, rest: 0, weak: 0, again: 5};
rest.catch(() => {}).then(() => { pace.ready = true; pace.skip = 2; });
function follow(dt) {
  if (!pace.ready || document.hidden || dt > 1.5) return; if (pace.skip > 0) { pace.skip -= dt; return; } pace.rest = Math.max(0, pace.rest - dt);
  pace.list.push(dt); pace.sum += dt; if (pace.sum < (PHONE ? 0.8 : 1.5)) return; /* a warm phone slows down within 3 s */ const L = pace.list.sort((a, b) => a - b), k = L.length >> 3, m = PHONE ? L.slice(k, -k || undefined).reduce((a, b) => a + b, 0) / (L.length - 2 * k) /* a screen shows a picture after 17 or 33 ms: the middle one alone says nothing */ : L[L.length >> 1], span = pace.sum, to = n => { quality.set(n); pace.skip = 0.5; pace.good = 0; }; pace.list = []; pace.sum = 0;
  if (PHONE) return window.GPU?.forge?.busy && !GPU.plays() ? undefined : followPhone(m, span, L.filter(d => d > 0.025).length / L.length); /* while drawing programs are still being made, slow says nothing about the picture */
  if (WEBKIT && (pace.weak = m > SLOW ? pace.weak + 1 : 0) % 4) return; if (m > SLOW) {
    if (pace.raised) { pace.need = Math.min(240, pace.need * 2); pace.raised = false; } pace.good = 0; if (pace.rest > 0) return;
    if (pace.from === null) { pace.from = quality.level; pace.was = m; }
    if (quality.level < 3) return to(quality.level + 1); if (m > pace.was * 0.85 && pace.from < 3) { to(pace.from); pace.rest = 120; } pace.from = null; // simpler didn't help, so the picture isn't what is slow (a computer that saves power shows 30 a second, whatever we draw): back to the fine one
  } else { pace.from = null; pace.good = m < GOOD ? pace.good + span : 0; if (pace.good > 6) pace.raised = false; if (pace.good >= pace.need && quality.level > 0) { to(quality.level - 1); pace.raised = true; } }
}
// Steps: 0 to quality.most at 60 pictures a second, one more: the simplest picture 30 times a second. With WebGPU it begins with the finest one. With WebGL it begins with the simplest one, because one hardly sees the difference, and goes to a finer one after a minute of 60 pictures. The first time that is too much, it stays with the simplest: each change while playing can be felt.
// The steady 30 is the very last resort, after more than 3 s below 37 pictures with the simplest picture, and is left again after 5 s (10, 20, 40 when that fails): an iPhone with little to do halves its own speed, so 30 pictures kept it slow, and the trial of 60 woke it up (Arnaud's speed test of 27 December 2026).
// A warm iPhone that has to draw the finest picture gives its processor only half the speed, so the city stays at 50 to 55 for minutes (2 January 2027). The middle pictures (m) don't show that, because each fifth one or so comes late. late: that share.
// More than one in twelve for 4 s of the last few: one step simpler, where the processor is fast again.
function followPhone(m, span, late) {
  const step = quality.level + (quality.steady ? 1 : 0), last = quality.most + 1, to = n => { quality.set(Math.min(n, quality.most), n === last); window.cap = n === last ? 30 : 60; pace.skip = 0.5; pace.good = 0; };
  if (quality.steady) { pace.good += span; if (pace.good >= pace.again) { to(quality.most); pace.raised = true; pace.again = Math.min(40, pace.again * 2); } return; }
  if (window.GPU && step < quality.most && (pace.soft = late > 0.08 ? pace.soft + 1 : Math.max(0, pace.soft - 1)) > 4) { pace.soft = 0; pace.raised = false; pace.need = Math.min(480, pace.need * 2); return to(step + 1); }
  pace.weak = m > 0.027 ? pace.weak + 1 : 0;
  if (window.GPU && step < quality.most && (pace.slow = m > SLOW ? pace.slow + 1 : 0) % 4) return; // with WebGPU an iPhone holds the finest picture, so only 3 s in a row are a reason to give it up, as on the Mac: a busy moment right after Play took it away for two minutes
  if (m > SLOW) { pace.raised = false; if (step < quality.most) { pace.need = window.GPU ? Math.min(480, pace.need * 2) : Infinity; to(m > 0.028 ? Math.min(quality.most, step + 2) : step + 1); } else if (pace.weak > 3) { pace.weak = 0; to(last); } return; }
  pace.good = m < GOOD && !(window.GPU && late > 0.05) ? pace.good + span : 0; if (pace.good > 6) { pace.raised = false; pace.again = 5; } if (pace.good >= pace.need && step > 0) { to(step - 1); pace.raised = true; }
}
window.cap = PHONE ? 60 : 0; window.painted = 0; // pictures a second at most, 0: as many as the screen shows
// Play was pressed before the programs of what is seen first are there: the loading screen comes back until they are. PATIENCE: s at most
// The opening shot is gone through behind it, a moment every 0.4 s, so that nothing is missing in it later (intro.quiet: without its voice).
const missing = () => GPU.count.skipped - (GPU.count.wet || 0); // but for the water's mirror
const PATIENCE = 40; let curtain = null, cover = null;
if (PHONE && window.GPU) GPU.plays = () => state === 'play' && menu.mode !== 'title' && !intro.on && !gate && !curtain; // then the helpers leave the phone to the game
if (PHONE && window.GPU) GPU.loads = () => !!byId('wait');
const ranked = (rank, ...a) => { helpers.rank = rank; try { draw3(...a); } finally { helpers.rank = 0; } }; // only what this picture itself needs is urgent, not what is prepared in the background meanwhile
function hold() {
  if (!helpers || helpers.quick || coop.on) return; const n = missing(); ranked(2, 0, false); const film = intro.on && window.prepared === false; if (missing() === n && !film) return;
  curtain = {since: performance.now(), most: 1, calm: 0, film}; if (film) { intro.quiet = true; curtain.at = 0; intro.bring().then(() => { if (curtain) curtain.at = 0.01; }, () => { if (curtain) curtain.film = false; }); } document.body.append(cover); byId('bar').style.width = '0%';
}
// Phones show the title screen before everything is prepared (view.js, early). Play was pressed sooner than that: the loading screen stands in front until the rest is done, and only then it goes on.
let gate = false; async function whenReady(then) {
  if (!early || early.over) return then(); gate = true; document.body.append(cover); const bar = byId('bar'); bar.style.width = '0%';
  await Promise.race([early.finish(v => { bar.style.width = `${Math.max(parseFloat(bar.style.width) || 0, 95 * v)}%`; }).catch(e => console.warn('Not prepared', e)), new Promise(ok => setTimeout(ok, PATIENCE * 1000))]); early.end(); gate = false; cover.remove(); then();
}
function behind() { // one picture behind the loading screen; true while it stays
  const c = curtain, n = missing(), over = performance.now() - c.since > PATIENCE * 1000 || coop.on || menu.mode === 'title' || state !== 'play'; let done = false;
  if (c.film && !over) { if (c.at) { if (c.at < intro.TIME) { intro.time = c.at; c.at += 0.4; } ranked(2, 0, false); if (missing() > n) c.missing = true; if (c.at >= intro.TIME && !helpers.left(2)) { if (!c.missing) done = true; c.missing = false; c.at = 0.01; } } }
  else { ranked(2, 0, false); c.calm = missing() === n ? c.calm + 1 : 0; done = c.calm > 2; }
  const left = helpers.left(2), bar = byId('bar'); c.most = Math.max(c.most, left); if (c.at !== 0) bar.style.width = `${Math.max(parseFloat(bar.style.width) || 0, 95 * (1 - left / c.most))}%`; if (!done && !over) return true;
  curtain = null; intro.quiet = false; if (c.film && intro.on) intro.start(); cover.remove(); views.snap = views.fresh = true; return false;
}
function frame(t) {
  requestAnimationFrame(frame); if (!window.auto) { last = t; return; } if (window.cap && t - last < 1000 / window.cap - 6) return; const begun = performance.now(); window.painted++;
  const dt = (t - last) / 1000; last = t; if (gate || curtain && behind()) return; if (early && !early.over && coop.on && state === 'play') early.end(); /* a friend is already waiting: what is missing comes while they play, as on a computer */ owed = Math.min(owed + dt, 0.1);
  if (coop.on) { owed = 0; coop.frame(dt); } else if (menu.mode !== 'title' && state !== 'paused') while (owed >= STEP) { step(STEP); owed -= STEP; } else owed = 0;
  if (!coop.on || coop.host) save.tick(dt); hear(dt); hearBand();
  if (!intro.on) follow(dt); // before the drawing: a finer or simpler picture changes the canvas, and a canvas that changes its size is empty until it is drawn
  if (helpers?.open.size) ranked(1, dt, menu.mode === 'title'); else draw3(dt, menu.mode === 'title'); drawHud(menu.mode !== 'title' && !intro.on); if (menu.mode !== 'title') { drawElf(elf()); intro.draw(pen); } byId('hud').style.opacity = 1 - (views.white || 0);
  if (++ticks % 15 === 0) mixMusic();
  window.work = (window.work ?? 0) * 0.9 + (performance.now() - begun) * 0.1; // ms of our own work in a picture, shown by rules/fps.js: the next recording then says what is slow
}
reset(); state = 'ready'; await prepare3(!!arrived); if (!early) draw3(0.016, false); // once behind the loading bar, so that pressing Play doesn't have to wait for it
// WebGPU: helpers make the drawing programs, and what has none yet is not drawn (Forge in gpu/gpu.js). That takes long only at the first start on a computer. The title picture's come first; the loading screen goes when it is really there.
const helpers = window.GPU?.forge, title = async () => { if (!helpers) return; for (let i = 0; i < 5; i++) { const n = GPU.count.skipped; ranked(1, 0.016, true); if (GPU.count.skipped === n) break; await helpers.settled(v => window.onLoading?.(0.7 + 0.3 * v), 1); } GPU.flush(); await Promise.race([GPU.device.queue.onSubmittedWorkDone(), new Promise(ok => setTimeout(ok, 3000))]); };
const known = Promise.race([save.ready, new Promise(ok => setTimeout(ok, 5000))]); if (arrived) await known; const straight = arrived && !save.info; // whoever comes back to a floor they have begun gets the title screen, with "Continue"
if (!straight) { await titleReady(); await prepareTitle(); draw3(0.016, true); prepareLater(); await title(); await known; } const both = coop.arrive(); cover = byId('wait'); cover.remove(); if (both) ; else if (straight) { arriveHere(); hold(); } else menu.open('title', !!arrived || !!window.band?.back); early?.show(); window.loaded?.(); Object.assign(window, {menu, coop, save, play, views, draw3, drawHud, quality, resize});
requestAnimationFrame(t => { last = t; frame(t); });
if (/[?&]speed\b/.test(location.search)) rest.catch(() => {}).then(() => import('./speedtest.js')).then(m => m.speedtest()); // the speed test for a phone
