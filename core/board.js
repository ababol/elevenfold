// The leaderboard of paradise: who reached the top of the castle, ranked by the fewest deaths, then the fewest days, then the fastest time (Arnaud, 2026-12-26). All three count the whole journey, lost lives too (core/save.js).
// The title screen shows it (menu.js) and paradise does (levels/12/view/party.js).
//   const board = createBoard();  await board.load();  board.rows;  const id = await board.add({name, deaths, day, time, kills, test, ...playedOn()});
// On our own site and in the Mac and iPhone apps one board for everybody (server/saves/), with nicknames (Arnaud, 2026-12-31). On claude.ai the names are kept in the page's own database, so everyone who can open the game sees the same board. Where there is none (the files opened on a computer), they stay in this browser.
// device: what it was played to the end on, 'desktop', 'mobile' or 'tablet' (Arnaud, 2026-12-27); null for names from before that.
// version, made: the version of the game (version.json) and the commit it was built from, such as '0.1' and '2026-12-27 1889081' (Arnaud, 2026-12-27: "just in case i edit it and we haave to see score by version"). It is the version the journey ended in.
// Only a journey that began on the ground floor counts, on every board (Arnaud, 2026-12-31: "no way to trick the leaderboard"). add() answers {id, saved, why}.
// Runs in which the developer menu was used carry test: true and stand below the real ones.
import {boardOnline} from './cloud.js';
const MUTED = 'elevenfold-muted', muted = () => { try { return (localStorage.getItem(MUTED) || '').split(' '); } catch { return []; } }; // scores whose nickname this player has reported
const word = (v, shape) => typeof v === 'string' && shape.test(v) ? v : null, KEY = 'elevenfold-paradise', MOST = 200, DEVICES = ['desktop', 'mobile', 'tablet'], clean = r => ({id: String(r.id || ''), name: nameOf(r.name) || 'Someone', deaths: Number.isFinite(r.deaths) ? Math.max(0, Math.min(999, Math.round(r.deaths))) : null, /* null: written down before deaths were counted */ day: Math.max(1, Math.min(999, Math.round(+r.day) || 1)), time: Math.max(0, Math.min(1e6, Math.round(+r.time) || 0)), kills: Math.max(0, Math.round(+r.kills) || 0), test: !!r.test, device: DEVICES.includes(r.device) ? r.device : null, version: word(r.version, /^[\d.]{1,12}$/), made: word(r.made, /^[\w +-]{1,24}$/), two: !!r.two});
/** what is played on: the kind of device, as the controls see it, and the version of the game */
export const playedOn = () => ({device: ({phone: 'mobile', tablet: 'tablet'})[window.controls?.glass] || 'desktop', version: NAMES.version, made: NAMES.made});
/** the versions that have names on the board, newest first */
export const versionsOf = rows => [...new Set(rows.map(r => r.version).filter(Boolean))].sort((a, b) => b.localeCompare(a, 'en', {numeric: true}));
export const nameOf = s => String(s ?? '').replace(/[\p{C}<>]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16);
const order = (a, b) => a.test - b.test || (a.deaths ?? 1e4) - (b.deaths ?? 1e4) || a.day - b.day || a.time - b.time, late = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(Error('no answer')), ms))]);
export function createBoard() {
  let runs = null, asked = null; const me = {rows: [], shared: false, load, add, report: boardOnline ? report : null, onChange: null};
  const local = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } }, show = list => { const off = muted(); me.rows = list.map(clean).map(r => off.includes(r.id) ? {...r, name: 'Player'} : r).sort(order); me.onChange?.(me.rows); };
  async function connect() { if (runs || !window.claude?.use) return runs; try { const db = await late(window.claude.use('db'), 12000); if (!db) return null; runs = db.collection('runs'); me.shared = true; runs.limit(MOST).onSnapshot?.(s => show(s.docs.map(d => ({...d.data(), id: d.id}))), e => console.warn('Leaderboard not live', e)); } catch (e) { console.warn('No shared leaderboard', e); } return runs; }
  function load() { return asked ||= (async () => { if (boardOnline) { me.shared = true; try { const rows = await boardOnline.rows(); me.missed = false; return show(rows); } catch (e) { me.missed = true; console.warn('Leaderboard not read', e); return show(local()); } } const c = await connect(); if (!c) return show(local()); try { const s = await late(c.limit(MOST).get(), 10000); show(s.docs.map(d => ({...d.data(), id: d.id}))); } catch (e) { console.warn('Leaderboard not read', e); show(local()); } })().finally(() => { asked = null; }); }
  /** a rude nickname: gone here at once, and for everybody once enough players have said so */
  async function report(id) { try { localStorage.setItem(MUTED, [...muted(), id].filter(Boolean).slice(-200).join(' ')); } catch {} show(me.rows); try { await boardOnline.report(id); } catch (e) { console.warn('Not reported', e); } }
  async function add(run) {
    if (run.from !== 1 && !run.test) return {id: null, saved: false, why: 'start'};
    const r = clean({...run, id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7)}), {id, ...data} = r; const before = me.rows; show([...me.rows, r]);
    if (boardOnline) try { if (r.test) return {id, saved: false}; const a = await boardOnline.add({...run, name: r.name}); if (!a.counted) { show(before); return {id: null, saved: false, why: a.why}; } await load(); return {id: a.id, saved: true}; } catch (e) { console.warn('Name not saved', e); return {id, saved: false}; } // our own service has seen the journey grow and knows its numbers
    const c = await connect(); if (c) try { await late(c.doc(id).set(data), 10000); return {id, saved: true}; } catch (e) { console.warn('Name not saved', e); return {id, saved: false}; }
    try { localStorage.setItem(KEY, JSON.stringify([...local(), r].slice(-MOST))); return {id, saved: true}; } catch { return {id, saved: false}; }
  }
  return me;
}
