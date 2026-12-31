// Where a saved game goes besides this browser. On claude.ai: the page's own database. On our own site: our little service (server/saves/), in builds with --online. Anywhere else: nowhere.
// The leaderboard is asked for on our own site and, in builds with --scores ADDRESS, from the Mac and iPhone apps too: those send no saved games, only a score whose player has typed a nickname.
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
/** The leaderboard for everybody. Nothing is sent before a player who has reached the top types a nickname (Arnaud, 2026-12-31: "You can choose to join leaderboard or not at the end"). Without internet the score waits here until there is some */
const WAITS = 'elevenfold-score', SENT = 'elevenfold-on-board', drop = k => { try { localStorage.removeItem(k); } catch {} };
async function send(score) { try { const a = await ask({do: 'score', ...score}); drop(WAITS); if (a.counted) put(SENT, '1'); return a; } catch (e) { if (e.code === 'refused') drop(WAITS); throw e; } }
export const boardOnline = BOARD ? {
  /** a season of it, the newest unless told; id: the score this player has just sent. Who has no score there says nothing about themselves */ see: (season, id) => ask({do: 'board', ...OURS || get(SENT) ? {key} : {}, season, id}), report: id => ask({do: 'report', id}),
  add({journey, from, deaths, day, time, name, kills, two, device, version, made}) { const score = {journey, from, deaths, days: day, time, name, kills, two: !!two, device, version, made}; put(WAITS, JSON.stringify(score)); return send(score); },
  /** did this player put a score there? */ get mine() { return !!get(SENT) || !!get(WAITS); }, async forget() { drop(WAITS); await ask({do: 'forget'}); drop(SENT); },
} : null;
const later = () => { try { const score = JSON.parse(get(WAITS)); if (score) send(score).catch(() => {}); } catch {} }; if (BOARD) { later(); addEventListener('online', later); }
