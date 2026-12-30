// Where a saved game goes besides this browser. On claude.ai: the page's own database. On our own site: our little service (server/saves/), in builds with --online. Anywhere else: nowhere.
// There is no account. This browser makes up a key of 128 random bits; the personal link holds it, and whoever opens the link has the same saved games. The link names the player, not a moment: it always leads to the newest one, and a lost game stays lost.
const wait = s => new Promise(ok => setTimeout(ok, s * 1000)); export const late = (p, s) => Promise.race([p, wait(s).then(() => { throw Error('no answer'); })]);
const get = k => { try { return localStorage.getItem(k); } catch { return null; } }, put = (k, v) => { try { localStorage.setItem(k, v); } catch {} }, KEY = 'elevenfold-key', LINKED = 'elevenfold-key-linked';
export const OURS = !!NAMES.online && !window.claude?.use, ANY = OURS || !!window.claude?.use;

let key = OURS ? get(KEY) : null; if (OURS) {
  const m = /^#resume-([\w-]{22})$/.exec(location.hash); if (m) { if (m[1] !== key) { key = m[1]; put(KEY, key); put(LINKED, '1'); } try { history.replaceState(null, '', location.pathname + location.search); } catch {} } // out of the address bar, so that nobody shares it by accident
  if (!key) { key = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16)))).replace(/\+/g, '-').replace(/\//g, '_').slice(0, 22); put(KEY, key); }
}
/** what this browser had saved before it opened somebody's link stays, under its own name */
export const place = OURS && get(LINKED) ? '-' + key.slice(0, 6) : '';
export const personalLink = () => `${location.origin}${location.pathname}#resume-${key}`;

async function ask(what, s = 12) {
  const body = JSON.stringify({key, ...what}), r = await late(fetch('api/online', {method: 'POST', headers: {'content-type': 'application/json'}, body, keepalive: body.length < 60000}), s); // keepalive: it still arrives when the page is closed right now
  if (!r.ok) throw Object.assign(Error(`the service says ${r.status}`), {status: r.status, code: r.status < 500 && r.status !== 429 ? 'refused' : 'unavailable'}); return r.json();
}
/** the store of one level's saved game: get() gives the text or null, set(text) gives {lost}, {newer} or nothing. null: there is none here */
let mails = false; export const mailLink = () => mails ? to => ask({do: 'mail', to, path: location.pathname}, 20) : null; // our service can send the personal link, if it has a key for that
export async function openStore(level) {
  if (OURS) return {every: 60, get: async () => { const a = await ask({do: 'load', level}); mails = !!a.mail; return a.text; }, set: text => ask({do: 'save', level, text}, 20)};
  const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]), id = await user?.id?.(); if (!db || !id) return null; const doc = db.doc(`data/users/${id}/save`);
  return {every: 30, set: text => late(doc.set({text}), 20), async get() { for (let i = 0; ; i++) { const s = await late(doc.get(), 12); if (s.exists) return s.data().text; if (!s.metadata?.fromCache) return null; if (i > 1) throw Error('not sure'); await wait(2); } }};
}
/** the leaderboard for everybody, on our own site */
export const boardOnline = OURS ? {rows: async () => (await ask({do: 'board'})).rows, add: run => ask({do: 'score', journey: run.journey, name: run.name, kills: run.kills, device: run.device, version: run.version, made: run.made})} : null;
