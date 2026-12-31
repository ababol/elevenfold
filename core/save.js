// Saves the game by itself, so that you can close it and go on later (Arnaud, 2026-12-26). There is one save for each level's page, always the newest moment: nobody can go back to an older one.
// Dying ends it ("when you die i want to lose army yes"): what stays then is only the trail, how often you died and how many days and hours you have played, which the ranking counts.
// It holds the whole world of the rules (world.pack in coop/state.js), about 30 KB, in two places:
// - this browser, every few seconds and whenever play stops. On claude.ai the page stands in a frame, and Safari forgets what a frame keeps as soon as it is closed;
// - so it also goes online, where only this player can read it, and where their other devices find it (cloud.js).
// A game for two is saved on the computer of the one who invited, as their own game: they can continue it alone, or let the friend step in again. Not saved: scenes of the developer menu. A saved game stays as it was while you try those.
import {openStore, place, personalLink, mailLink, ANY, OURS} from './cloud.js';
const N = LEVEL.number, KEY = `elevenfold-save-${LEVEL.key || String(N).padStart(2, '0')}${place}`, LOST = 'elevenfold-lost', WAY = n => `elevenfold-way-${n}${place}`, EVERY = 5; // seconds between two saves in this browser
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6), wait = s => new Promise(ok => setTimeout(ok, s * 1000));
const read = k => { try { return localStorage.getItem(k); } catch { return null; } }, write = (k, v) => { try { localStorage.setItem(k, v); return true; } catch { return false; } };
const parse = t => { try { const r = JSON.parse(t); return r && r.at && r.trail ? r : null; } catch { return null; } };

/** the castle is won and no new game has begun: floors are played again for fun, and nothing of that is saved or counted (rules/band.js) */
const finished = () => !!window.band?.finished;
/** games that ended in death: neither an old address nor a second window brings them back */
export const lost = id => !!id && (read(LOST) || '').split(' ').includes(id);
const lose = id => { if (id && !lost(id)) write(LOST, [...(read(LOST) || '').split(' ').filter(Boolean), id].slice(-60).join(' ')); };
/** The way up to a level, as it stands behind the # of its address. It is written down before the page of that level opens: a program that is closed while the next floor loads comes back without it, and the army and the gear would be gone. */
export const wayTo = (n, way) => { if (!finished()) write(WAY(n), way); }, wayHere = () => !finished() && read(WAY(N)) || '';
/** the saved games of all floors that stand beside this one, by their keys */
const ours = what => RegExp(`^elevenfold-${what}-[a-z0-9]+${place}$`), saves = () => { try { return Object.keys(localStorage).filter(k => ours('save').test(k)).map(k => [k, parse(read(k))]); } catch { return []; } };
/** forgets the saved games of all floors and the ways up to them. lose(): should one of them still lie online or in a second window, it is over there too. but: this one stays */
const wipe = but => { for (const [k, r] of saves()) if (k !== but) { lose(r?.game); try { localStorage.removeItem(k); } catch {} } try { for (const k of Object.keys(localStorage)) if (ours('way').test(k)) localStorage.removeItem(k); } catch {} };
/** a journey from its first level on. from: the level it began in, 0 when it doesn't count (played as a test, or begun for two). days, time: what earlier levels and lost lives took */
const newTrail = (from = N) => ({id: newId(), from, deaths: 0, days: 0, time: 0});

/** arrived: {pass, trail} from the address of the page. pass: the name of the game that was won in the level before; it opens this level once. two(): a friend's game is running here. changed(): the menu should look again */
export function createSave({arrived = null, two = () => false, changed = () => {}}) {
  let game = null, pass = arrived?.pass || null, trail = arrived?.trail || newTrail(), stored = parse(read(KEY)), works = true, seen = '', since = 0, hearts = Infinity, ended = false; // game: the name of the one that is being saved, null: what is played now is not
  let store = null, asking = ANY, next = null, sending = false, sentAt = -1e9; // the copy online: where, whether it may still hold something newer, what goes there next
  const live = () => stored && !finished() && !stored.over && !lost(stored.game) && (!arrived || stored.pass === arrived.pass) ? stored : null; // who arrives on a new journey begins this level anew
  const total = () => ({...trail, from: game ? trail.from : 0, days: trail.days + dayHere(), time: Math.round(trail.time + stats.time)});
  const spent = (t, r) => ({...t, days: t.days + (r.spent?.days || 0), time: t.time + (r.spent?.time || 0)});

  /* ---------- the copy that is not in this browser (cloud.js) ---------- */
  function take(found) { // it holds something later than we do: from another device, or from before this browser forgot
    stored = found; next = null; write(KEY, JSON.stringify(found));
    if (found.over && arrived && found.pass === arrived.pass) { lose(arrived.pass); arrived = pass = null; if (!game) came = null; } // lost on another device
    if (game && (found.over || found.game !== game || state !== 'play')) game = null; // what is played here is no longer the saved game
  }
  async function look() { const found = parse(await store.get()); if (found && (!stored || found.at > stored.at)) take(found); }
  const ready = (async () => {
    if (!asking) return; let s = null; try {
      s = await openStore(N); if (!s) return; const t = store; store = s; for (let i = 0; ; i++) try { if (i) await wait(2 * i); await look(); break; } catch (e) { if (i === 3 || e.code === 'refused') { store = t; throw e; } } // nothing certain: then nothing is written over it either
    } catch (e) { console.warn('No saved games online', e); } finally { asking = false; changed(); flush(true); }
  })();
  let away = 0; document.addEventListener('visibilitychange', () => { if (document.hidden) { away = Date.now(); return; } if (!store || asking || sending || next || Date.now() - away < 30000) return; look().then(changed, () => {}); }); // meanwhile they may have played on another device
  async function flush(now) {
    if (!store || asking || sending || !next || !now && performance.now() - sentAt < store.every * 1000) return; const text = next; next = null; sending = true; sentAt = performance.now(); let again = 0;
    try { const a = await store.set(text); if (a?.lost) { lose(parse(text).game); game = next = null; await look(); changed(); } else if (a?.newer) { const at = parse(a.newer)?.at; if (stored && at > stored.at) stored.at = at; } }
    catch (e) { console.warn('Not saved online', e); if (e.code && !/unavailable|resource/.test(e.code)) { store = next = null; changed(); } else { next ||= text; again = 6000; } }
    sending = false; if (next && state !== 'play') setTimeout(() => flush(true), again); // while you play, the next save sends it
  }
  function put(r, now) { stored = r; const text = JSON.stringify(r); works = write(KEY, text); next = text; flush(now); }

  /** writes down this moment. now: at once in the database too, because play stops */
  function keep(now = false) {
    if (!game || two() || !/^(play|paused|won)$/.test(state)) return; if (lost(game)) { game = null; return; }
    const mark = `${stats.time} ${state === 'won'}`; if (mark === seen) { if (now) flush(true); return; } seen = mark; since = 0;
    put({at: Math.max(Date.now(), (stored?.at || 0) + 1), game, pass, level: N, build: NAMES.build, day: clock.day, won: state === 'won', came, trail, spent: {days: dayHere(), time: Math.round(stats.time)}, names: [...NAMES.lets, ...NAMES.consts], world: world.pack(true)}, now);
  }
  function over(more) { seen = ''; lose(game); lose(pass); const was = pass, ended = [game, pass].filter(Boolean); game = pass = arrived = null; put({at: Math.max(Date.now(), (stored?.at || 0) + 1), over: true, pass: was, ended, trail, ...more}, true); }

  return {
    ready, keep, total, get info() { return live(); }, get on() { return !!game; }, get trail() { return trail; }, get name() { return game || newId(); },
    /** a new game starts, just before reset(). anew: the player gives the saved one up. Without it a saved game is never replaced, and this one is not saved */
    begin(anew = false) {
      if (finished()) { game = null; trail = newTrail(0); return; }
      const old = live(); seen = ''; hearts = Infinity; if (old && !anew && old.game !== game) { game = null; return; }
      if (ended) { trail = newTrail(); ended = false; } // the last journey is over and written down
      else if (old && anew) { lose(old.game); lose(old.pass); trail = N === 1 ? newTrail() : {...spent(old.trail, old), deaths: old.trail.deaths + 1}; arrived = pass = came = null; } // level 1 is where every journey begins; further up, giving up is losing
      else if (state === 'won') trail = N === 1 ? newTrail() : total(); // the same level once more
      else if (state === 'ready' && !arrived) trail = N > 1 && stored?.over && !stored.done ? stored.trail : newTrail();
      else if (state === 'play' && !arrived) trail = newTrail(0); // begun for two
      game = newId();
    },
    /** lost: the save is gone, the trail counts it */
    died() { if (game) { trail = {...total(), deaths: trail.deaths + 1}; over(); } },
    /** the journey ends here: paradise, or the last level there is on this site. The trail goes to the ranking */
    finish() { const t = total(); if (game) { trail = t; ended = true; over({done: true}); if (NAMES.ground) wipe(KEY); } return t; },
    /** a journey of their own waits on some floor: whoever helped a friend to the top of the castle still has that one, and hasn't finished the game */
    get waits() { return saves().some(([, r]) => r && !r.over && !lost(r.game)); },
    /** a new game from the ground floor on: nothing of the last one stays, on no floor */
    fresh() { if (NAMES.ground) { wipe(); stored = next = null; } arrived = pass = came = game = null; ended = false; trail = newTrail(); },
    /** help from the developer menu: from here on the journey is a test, on every floor and after every pause */
    spoil() { trail = {...trail, from: 0, tested: true}; },
    /** a friend plays along: the leaderboard says so */
    together() { trail = {...trail, two: true}; },
    /** once everything has arrived online */
    async sent() { for (let i = 0; i < 60 && (sending || next && store); i++) await wait(0.25); },
    /** the link that opens the saved game on another device, null where there is none */
    get link() { return OURS && store && !asking && game ? personalLink() : null; },
    /** sends that link to an address, null where no email can be sent */
    get mail() { return this.link && mailLink(); },
    /** what is played now is not saved: a scene of the developer menu, or a friend's game, whose journey we count along */
    leave(theirs = null) { game = null; seen = ''; if (theirs) trail = theirs; },
    tick(dt) {
      if (state !== 'play') return; const hurt = p.hp < hearts; hearts = p.hp;
      if ((since += dt) < EVERY && !hurt) return; since = 0; keep(); // a lost heart is written down at once: switching the game off doesn't bring it back
    },
    /** puts the saved game back. False: it came from an older version of the game and could not be opened; then this level has begun anew, with who came along */
    load() {
      const r = live(); game = r.game; pass = r.pass; trail = r.trail; seen = ''; hearts = Infinity; came = r.came; reset(); if (r.build === NAMES.build) { world.unpack(r.world, null, true); settle(); return true; }
      try { world.unpack(r.world, r.names, true); settle(); attempt(); return true; } catch (e) { console.warn('The saved game is from another version', e); came = r.came; reset(); trail = spent(trail, r); return false; }
    },
    /** what the pause menu says about it */
    get note() {
      if (two() || !/^(play|paused)$/.test(state)) return ''; if (!game && finished()) return 'You have finished the game, so this isn\'t saved and doesn\'t count for the leaderboard. "New game" on the title screen starts a run that does.'; if (!game) return live() ? `This game isn't saved. Your saved game, on ${N === 1 ? 'the ' : ''}${floorName()}, day ${live().day}, is still there.` : 'This game isn\'t saved.';
      return asking ? '' : (store || works && !window.claude?.use) ? 'Your game is saved. You can close it and continue later.' : 'Your game can\'t be saved here. It ends when you close this page.';
    },
  };
}
function settle() { // coins that were on their way into something go back into the purse; you stand in the garden, not in a portal or looking at the town
  if (pay) run.coins += pay.coins.length; pay = guide = hold = trip = null; held.clear(); shake = 0; bits = []; for (const l of [coins, bags, arrows]) for (const o of l) delete o.of; p.inTrip = false; if (p.down) Object.assign(p, {down: false, help: 0, hp: 1}); /* saved while two played */ p.safe = Math.max(p.safe || 0, 2); window.dressHero?.(SLOTS.map(s => run.gear[s] ?? -1));
}
function attempt() { // two seconds of the old world with the new rules, unseen: if something breaks, it breaks here
  const before = world.save(), real = {panel: window.panel, won: window.won, feel: window.feel}, sound = soundOn, was = state; let broke = null; soundOn = false; window.panel = window.won = window.feel = () => {}; if (was === 'paused') state = 'play';
  try { for (let i = 0; i < 240 && state === 'play'; i++) step(STEP); for (const v of [p.x, p.y, cam, clock.t, run.coins, town.hall.hp]) if (!Number.isFinite(v)) throw Error('a number got lost'); } catch (e) { broke = e; }
  Object.assign(window, real); soundOn = sound; if (broke) throw broke; world.back(before); bits = []; state = was;
}
