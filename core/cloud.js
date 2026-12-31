// Where a saved game goes besides this browser. On claude.ai: the page's own database. On our own site: our little service (server/saves/), in builds with --online. Anywhere else: nowhere.
// The leaderboard is asked for on our own site and, in builds with --scores ADDRESS, from the Mac and iPhone apps too: those send no saved games, only how far a journey is.
// There is no account. This browser makes up a key of 128 random bits; the personal link holds it, and whoever opens the link has the same saved games. The link names the player, not a moment: it always leads to the newest one, and a lost game stays lost.
const wait = s => new Promise(ok => setTimeout(ok, s * 1000)); export const late = (p, s) => Promise.race([p, wait(s).then(() => { throw Error('no answer'); })]);
const get = k => { try { return localStorage.getItem(k); } catch { return null; } }, put = (k, v) => { try { localStorage.setItem(k, v); } catch {} }, KEY = 'elevenfold-key', LINKED = 'elevenfold-key-linked';
export const OURS = !!NAMES.online && !window.claude?.use, ANY = OURS || !!window.claude?.use, BOARD = OURS || !!NAMES.scores && !window.claude?.use;

let key = BOARD ? get(KEY) : null; if (BOARD) {
  const m = OURS && /^#resume-([\w-]{22})$/.exec(location.hash); if (m) { if (m[1] !== key) { key = m[1]; put(KEY, key); put(LINKED, '1'); } try { history.replaceState(null, '', location.pathname + location.search); } catch {} } // out of the address bar, so that nobody shares it by accident
  if (!key) { key = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16)))).replace(/\+/g, '-').replace(/\//g, '_').slice(0, 22); put(KEY, key); }
}
/** what this browser had saved before it opened somebody's link stays, under its own name */
export const place = OURS && get(LINKED) ? '-' + key.slice(0, 6) : '';
export const personalLink = () => `${location.origin}${location.pathname}#resume-${key}`;

async function ask(what, s = 12) {
  const body = JSON.stringify(what.do === 'board' ? what : {key, ...what}), r = await late(fetch(OURS ? 'api/online' : NAMES.scores, {method: 'POST', headers: {'content-type': OURS ? 'application/json' : 'text/plain'}, /* plain text: from an app the browser would ask for leave first, and not while a page closes */ body, keepalive: body.length < 60000}), s); // keepalive: it still arrives when the page is closed right now
  if (!r.ok) throw Object.assign(Error(`the service says ${r.status}`), {status: r.status, code: r.status < 500 && r.status !== 429 ? 'refused' : 'unavailable'}); return r.json();
}
/** the store of one level's saved game: get() gives the text or null, set(text) gives {lost}, {newer} or nothing. null: there is none here */
let mails = false; export const mailLink = () => mails ? to => ask({do: 'mail', to, path: location.pathname}, 20) : null; // our service can send the personal link, if it has a key for that
export async function openStore(level) {
  if (OURS) return {every: 60, get: async () => { const a = await ask({do: 'load', level}); mails = !!a.mail; return a.text; }, set: text => ask({do: 'save', level, text}, 20)};
  const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]), id = await user?.id?.(); if (!db || !id) return null; const doc = db.doc(`data/users/${id}/save`);
  return {every: 30, set: text => late(doc.set({text}), 20), async get() { for (let i = 0; ; i++) { const s = await late(doc.get(), 12); if (s.exists) return s.data().text; if (!s.metadata?.fromCache) return null; if (i > 1) throw Error('not sure'); await wait(2); } }};
}
/* ---------- the journey tells how far it is (server/saves/api/_game.js says why). RUN: this start of the program; it stays the same from floor to floor and ends when the game is closed ---------- */
const RUN = (() => { let id = null; try { id = sessionStorage.getItem('elevenfold-run'); } catch {} if (!id) { id = Date.now().toString(36) + Math.random().toString(36).slice(2, 10); try { sessionStorage.setItem('elevenfold-run', id); } catch {} } return id; })();
// Only for players who said yes (Apple's rule 5.1.1 and the law in Europe). on: null as long as nobody has asked them
const CHOICE = 'elevenfold-board'; export const choice = BOARD ? {get on() { return {1: true, 0: false}[get(CHOICE)] ?? null; }, set(yes) { put(CHOICE, yes ? '1' : '0'); }, /** no more, and everything this player has there is deleted */ async forget() { choice.set(false); drop(); watch.last = null; await watch.told(); await ask({do: 'forget'}); }} : null;
export const watch = BOARD ? (() => {
  let next = null, busy = null, at = 0, last = '', timer = 0; const me = {out: null, away: false, every: 30, tell, told};
  const send = async () => { clearTimeout(timer); timer = 0; const m = next; next = null; try { const a = await ask({do: 'seen', ...m}); me.away = false; me.out = a.counts ? null : a.why; } catch (e) { if (e.code === 'refused') return console.warn('The journey is not followed', e); me.away = true; next ||= m; timer = setTimeout(go, 10000); } }, go = () => busy = send().finally(() => { busy = null; if (next && !timer) go(); });
  /** state: {journey, from, level, deaths, days, time, two, test}. now: the page may close, so it doesn't wait for an answer that is still on its way */
  function tell(state, now = false) { if (!choice.on) return; const text = JSON.stringify(state); if (text === last) return; last = text; at = Math.max(at + 1, Date.now()); next = {run: RUN, at, ...state}; me.last = next; if (now && busy) { const m = next; ask({do: 'seen', ...m}).catch(() => {}); } if (!busy) go(); }
  /** once the newest has arrived; false: it could not */
  async function told() { for (let i = 0; i < 40 && (busy || next); i++) { if (me.away) return false; await wait(0.25); } return !next; }
  return me;
})() : null;
/** the leaderboard for everybody */
const CLAIM = 'elevenfold-claim', drop = () => { try { localStorage.removeItem(CLAIM); } catch {} }; // a score that could not be sent yet: {last: the journey's last news, score}
async function claim(c) { try { await ask({do: 'seen', ...c.last}); const a = await ask({do: 'score', ...c.score}); drop(); return a; } catch (e) { if (e.code === 'refused') drop(); throw e; } }
export const boardOnline = BOARD ? {
  rows: async () => (await ask({do: 'board'})).rows, report: id => ask({do: 'report', id}),
  add({journey, name, kills, device, version, made}) { const c = {last: watch.last, score: {journey, name, kills, device, version, made}}; put(CLAIM, JSON.stringify(c)); return claim(c); },
} : null;
if (BOARD && choice.on) try { const c = JSON.parse(get(CLAIM)); if (c?.score && c.last) claim(c).catch(() => {}); } catch {}
