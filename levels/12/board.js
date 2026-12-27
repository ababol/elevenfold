// The leaderboard of paradise: who reached the top of the castle, ranked by the fewest deaths, then the fewest days, then the fastest time (Arnaud, 2026-12-26). All three count the whole journey, lost lives too (core/save.js).
//   const board = createBoard();  await board.load();  board.rows;  const id = await board.add({name, deaths, day, time, kills, test, device});
// On our own site one board for everybody (online/). On claude.ai the names are kept in the page's own database, so everyone who can open the game sees the same board. Where there is none (the files opened on a computer), they stay in this browser.
// device: what it was played to the end on, 'desktop', 'mobile' or 'tablet' (Arnaud, 2026-12-27); null for names from before that.
// Runs in which the developer menu was used carry test: true and stand below the real ones.
import {boardOnline} from './cloud.js';
const KEY = 'elevenfold-paradise', MOST = 200, DEVICES = ['desktop', 'mobile', 'tablet'], clean = r => ({id: String(r.id || ''), name: nameOf(r.name) || 'Someone', deaths: Number.isFinite(r.deaths) ? Math.max(0, Math.min(999, Math.round(r.deaths))) : null, /* null: written down before deaths were counted */ day: Math.max(1, Math.min(999, Math.round(+r.day) || 1)), time: Math.max(0, Math.min(1e6, Math.round(+r.time) || 0)), kills: Math.max(0, Math.round(+r.kills) || 0), test: !!r.test, device: DEVICES.includes(r.device) ? r.device : null});
/** the kind of device this is, as the controls see it */
export const deviceNow = () => ({phone: 'mobile', tablet: 'tablet'})[window.controls?.glass] || 'desktop';
export const nameOf = s => String(s ?? '').replace(/[\p{C}<>]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16);
const order = (a, b) => a.test - b.test || (a.deaths ?? 1e4) - (b.deaths ?? 1e4) || a.day - b.day || a.time - b.time, late = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(Error('no answer')), ms))]);
export function createBoard() {
  let runs = null, asked = null; const me = {rows: [], shared: false, load, add, onChange: null};
  const local = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } }, show = list => { me.rows = list.map(clean).sort(order); me.onChange?.(me.rows); };
  async function connect() { if (runs || !window.claude?.use) return runs; try { const db = await late(window.claude.use('db'), 12000); if (!db) return null; runs = db.collection('runs'); me.shared = true; runs.limit(MOST).onSnapshot?.(s => show(s.docs.map(d => ({...d.data(), id: d.id}))), e => console.warn('Leaderboard not live', e)); } catch (e) { console.warn('No shared leaderboard', e); } return runs; }
  function load() { return asked ||= (async () => { if (boardOnline) { me.shared = true; try { return show(await boardOnline.rows()); } catch (e) { console.warn('Leaderboard not read', e); return show(local()); } } const c = await connect(); if (!c) return show(local()); try { const s = await late(c.limit(MOST).get(), 10000); show(s.docs.map(d => ({...d.data(), id: d.id}))); } catch (e) { console.warn('Leaderboard not read', e); show(local()); } })().finally(() => { asked = null; }); }
  async function add(run) {
    const r = clean({...run, id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7)}), {id, ...data} = r; show([...me.rows, r]);
    if (boardOnline) try { if (r.test) return {id, saved: false}; await window.save?.sent(); const a = await boardOnline.add({...run, name: r.name}); if (!a.counted) return {id, saved: false}; await load(); return {id: a.id, saved: true}; } catch (e) { console.warn('Name not saved', e); return {id, saved: false}; } // our own service has seen the journey grow and knows its numbers
    const c = await connect(); if (c) try { await late(c.doc(id).set(data), 10000); return {id, saved: true}; } catch (e) { console.warn('Name not saved', e); return {id, saved: false}; }
    try { localStorage.setItem(KEY, JSON.stringify([...local(), r].slice(-MOST))); return {id, saved: true}; } catch { return {id, saved: false}; }
  }
  return me;
}
