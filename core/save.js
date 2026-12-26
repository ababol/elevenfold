// Saves the game by itself, so that you can close it and go on later (Arnaud, 2026-12-26). There is one save for each level's page, always the newest moment: nobody can go back to an older one.
// Dying ends it ("when you die i want to lose army yes"): what stays then is only the trail, how often you died and how many days and hours you have played, which the ranking counts.
// It holds the whole world of the rules (world.pack in coop/state.js), about 30 KB, in two places:
// - this browser, every few seconds and whenever play stops. On claude.ai the page stands in a frame, and Safari forgets what a frame keeps as soon as it is closed;
// - so there it also goes into the page's own database, to a place only this player can read. That one also reaches their other devices.
// Not saved: a game for two, and scenes of the developer menu. A saved game stays as it was while you try those.
const N = LEVEL.number, KEY = `elevenfold-save-${String(N).padStart(2, '0')}`, LOST = 'elevenfold-lost', EVERY = 5, ONLINE = 30; // seconds between two saves: in this browser, in the database
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6), wait = s => new Promise(ok => setTimeout(ok, s * 1000)), late = (p, s) => Promise.race([p, wait(s).then(() => { throw Error('no answer'); })]);
const read = k => { try { return localStorage.getItem(k); } catch { return null; } }, write = (k, v) => { try { localStorage.setItem(k, v); return true; } catch { return false; } };
const parse = t => { try { const r = JSON.parse(t); return r && r.at && r.trail ? r : null; } catch { return null; } };

/** games that ended in death: neither an old address nor a second window brings them back */
export const lost = id => !!id && (read(LOST) || '').split(' ').includes(id);
const lose = id => { if (id && !lost(id)) write(LOST, [...(read(LOST) || '').split(' ').filter(Boolean), id].slice(-40).join(' ')); };
/** a journey from its first level on. from: the level it began in, 0 when it doesn't count. days, time: what earlier levels and lost lives took */
const newTrail = (from = N) => ({id: newId(), from, deaths: 0, days: 0, time: 0});

/** arrived: {pass, trail} from the address of the page. pass: the name of the game that was won in the level before; it opens this level once. two(): a game for two is running. changed(): the menu should look again */
export function createSave({arrived = null, two = () => false, changed = () => {}}) {
  let game = null, pass = arrived?.pass || null, trail = arrived?.trail || newTrail(), stored = parse(read(KEY)), works = true, seen = '', since = 0; // game: the name of the one that is being saved, null: what is played now is not
  let store = null, asking = !!window.claude?.use, next = null, sending = false, sentAt = -1e9; // the database: its document, whether it may still hold something newer, what goes there next
  const live = () => stored && !stored.over && !lost(stored.game) && (!arrived || stored.pass === arrived.pass) ? stored : null; // who arrives on a new journey begins this level anew
  const total = () => ({...trail, from: game ? trail.from : 0, days: trail.days + dayHere(), time: Math.round(trail.time + stats.time)});
  const spent = (t, r) => ({...t, days: t.days + (r.spent?.days || 0), time: t.time + (r.spent?.time || 0)});

  /* ---------- the database of a page on claude.ai ---------- */
  const ready = (async () => {
    if (!asking) return; try {
      const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]), id = await user?.id?.(); if (!db || !id) return; const doc = db.doc(`data/users/${id}/save`); let s = null;
      for (let i = 0; i < 4; i++) try { if (i) await wait(2 * i); s = await late(doc.get(), 12); if (s.exists || !s.metadata?.fromCache) break; } catch (e) { s = null; console.warn('Saved game not read', e); } if (!s) return; // nothing certain: then nothing is written over it either
      const found = s.exists ? parse(s.data().text) : null; store = doc; if (!found || stored && found.at <= stored.at) return;
      stored = found; next = null; write(KEY, JSON.stringify(found));
      if (found.over && arrived && found.pass === arrived.pass) { lose(arrived.pass); arrived = pass = null; if (!game) came = null; } // lost on another device
      if (live() && live().game !== game) game = null; // a game had already begun before the answer came: the saved one counts
    } catch (e) { console.warn('No saved games online', e); } finally { asking = false; changed(); flush(true); }
  })();
  async function flush(now) {
    if (!store || sending || !next || !now && performance.now() - sentAt < ONLINE * 1000) return; const text = next; next = null; sending = true; sentAt = performance.now(); let again = 0;
    try { await late(store.set({text}), 20); } catch (e) { console.warn('Not saved online', e); if (e.code && !/unavailable|resource/.test(e.code)) { store = next = null; changed(); } else { next ||= text; again = 6000; } }
    sending = false; if (next && state !== 'play') setTimeout(() => flush(true), again); // while you play, the next save sends it
  }
  function put(r, now) { stored = r; const text = JSON.stringify(r); works = write(KEY, text); next = text; flush(now); }

  /** writes down this moment. now: at once in the database too, because play stops */
  function keep(now = false) {
    if (!game || two() || !/^(play|paused|won)$/.test(state)) return; if (lost(game)) { game = null; return; }
    const mark = `${stats.time} ${state === 'won'}`; if (mark === seen) { if (now) flush(true); return; } seen = mark; since = 0;
    put({at: Math.max(Date.now(), (stored?.at || 0) + 1), game, pass, level: N, build: NAMES.build, day: clock.day, won: state === 'won', came, trail, spent: {days: dayHere(), time: Math.round(stats.time)}, names: [...NAMES.lets, ...NAMES.consts], world: world.pack(true)}, now);
  }
  function over(more) { seen = ''; lose(game); lose(pass); const was = pass; game = pass = arrived = null; put({at: Math.max(Date.now(), (stored?.at || 0) + 1), over: true, pass: was, trail, ...more}, true); }

  return {
    ready, keep, total, get info() { return live(); }, get on() { return !!game; }, get trail() { return trail; }, get name() { return game || newId(); },
    /** a new game starts, just before reset(). anew: the player gives the saved one up. Without it a saved game is never replaced, and this one is not saved */
    begin(anew = false) {
      const old = live(); seen = ''; if (old && !anew && old.game !== game) { game = null; return; }
      if (old && anew) { lose(old.game); lose(old.pass); trail = N === 1 ? newTrail() : {...spent(old.trail, old), deaths: old.trail.deaths + 1}; arrived = pass = came = null; } // level 1 is where every journey begins; further up, giving up is losing
      else if (state === 'won') trail = N === 1 ? newTrail() : total(); // the same level once more
      else if (state === 'ready' && !arrived) trail = N > 1 && stored?.over && !stored.done ? stored.trail : newTrail();
      else if (state === 'play') trail = newTrail(0); // begun for two, played on alone
      game = newId();
    },
    /** lost: the save is gone, the trail counts it */
    died() { if (game) { trail = {...total(), deaths: trail.deaths + 1}; over(); } },
    /** the journey ends here: paradise, or the last level there is on this site. The trail goes to the ranking */
    finish() { const t = total(); if (game) over({done: true}); return t; },
    /** what is played now is not saved: a scene of the developer menu, a game that began for two */
    leave() { game = null; seen = ''; },
    tick(dt) { if ((since += dt) < EVERY || state !== 'play') return; since = 0; keep(); },
    /** puts the saved game back. False: it came from an older version of the game and could not be opened; then this level has begun anew, with who came along */
    load() {
      const r = live(); game = r.game; pass = r.pass; trail = r.trail; seen = ''; came = r.came; reset(); if (r.build === NAMES.build) { world.unpack(r.world, null, true); settle(); return true; }
      try { world.unpack(r.world, r.names, true); settle(); attempt(); return true; } catch (e) { console.warn('The saved game is from another version', e); came = r.came; reset(); trail = spent(trail, r); return false; }
    },
    /** what the pause menu says about it */
    get note() {
      if (two() || !/^(play|paused)$/.test(state)) return ''; if (!game) return live() ? `This game isn't saved. Your saved game, on day ${live().day}, is still there.` : 'This game isn\'t saved.';
      return asking ? '' : (window.claude?.use ? store : works) ? 'Your game is saved. You can close it and continue later.' : 'Your game can\'t be saved here. It ends when you close this page.';
    },
  };
}
function settle() { // coins that were on their way into something go back into the purse; you stand in the garden, not in a portal or looking at the town
  if (pay) run.coins += pay.coins.length; pay = guide = hold = trip = null; held.clear(); shake = 0; bits = []; p.safe = Math.max(p.safe || 0, 2); window.dressHero?.(SLOTS.map(s => run.gear[s] ?? -1));
}
function attempt() { // two seconds of the old world with the new rules, unseen: if something breaks, it breaks here
  const before = world.save(), real = {panel: window.panel, won: window.won, feel: window.feel}, sound = soundOn, was = state; let broke = null; soundOn = false; window.panel = window.won = window.feel = () => {}; if (was === 'paused') state = 'play';
  try { for (let i = 0; i < 240 && state === 'play'; i++) step(STEP); for (const v of [p.x, p.y, cam, clock.t, run.coins, town.hall.hp]) if (!Number.isFinite(v)) throw Error('a number got lost'); } catch (e) { broke = e; }
  Object.assign(window, real); soundOn = sound; if (broke) throw broke; world.back(before); bits = []; state = was;
}
