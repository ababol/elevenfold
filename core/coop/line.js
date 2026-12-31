// The connection between the two computers: WebRTC, straight from one browser to the other.
// A small "meeting" server only introduces them, with a random code; the game itself never passes through it.
// To play.js this is a "line": {code, open, trouble, silent, key(o), tell(o), road(), stop()} and what it calls: on.key(o), on.tell(o), on.open(), on.shut(). Steam's network can offer the same later.

/** Change these to use your own servers. meeting: left empty it is PeerJS's free public one. ice: helpers that find the way between two homes. relay: an address that gives out keys for a backup route, for homes without a direct way (server/relay/), '' for none. only: 'relay' tries the backup route alone, for a test */
export const SERVERS = {meeting: {}, ice: [{urls: 'stun:stun.cloudflare.com:3478'}], relay: 'https://elevenfold-relay.elevenfoldgame.workers.dev/ice', only: 'all', ...window.ELEVENFOLD_SERVERS};
/** the helpers for one connection, and how many seconds their key works. Without an answer in time the direct way is all there is */
async function helpers() { if (!SERVERS.relay) return {list: SERVERS.ice, lasts: 0}; try { const r = await fetch(SERVERS.relay, {signal: AbortSignal.timeout(4000)}), o = await r.json(); if (!r.ok || !Array.isArray(o.iceServers)) throw new Error(o.error || r.status); return {list: o.iceServers, lasts: o.lasts || 3600}; } catch (e) { console.warn('No backup route', String(e.message || e)); return {list: SERVERS.ice, lasts: 0}; } }
const NAME = 'elevenfold-', LETTERS = 'abcdefghjkmnpqrstuvwxyz23456789', FAST = 100, PART = 5000, CODE = 6; // PART: letters in one message at most, a browser refuses very long ones
// A code: one letter for the floor, then five at random (Arnaud, 2026-12-30: "6 letter/number should be enough like BN23LP"): 28 million for each floor. The meeting server refuses a code that is in use, and then another one is drawn (createLine). The floor is in it because every floor is a page of its own, and in the program for Steam and the Mac there is no address to send (play.js).
const secret = () => [...crypto.getRandomValues(new Uint8Array(CODE - 1))].map(v => LETTERS[v % LETTERS.length]).join(''), newCode = () => LETTERS[placeOf() - 1] + secret();
/** which floor a code belongs to (its place in the tower, from 1), 0 when it is none */
export const placeIn = code => code.length === CODE && [...code].every(c => LETTERS.includes(c)) ? LETTERS.indexOf(code[0]) + 1 : 0;
/** the same two on another floor */
export const codeAt = (code, place) => LETTERS[place - 1] + code.slice(1);
/** the code in the address of an invited friend */
export const invited = () => /^#join=([a-z0-9]{6,20})$/.exec(location.hash)?.[1] || '';
export const inviteLink = code => location.href.split('#')[0] + '#join=' + code;
let lib, code = '';
const library = () => lib ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'vendor/peerjs.min.js'; s.onload = () => ok(window.peerjs.Peer); s.onerror = () => { lib = null; no(new Error('peerjs did not load')); }; document.head.append(s); });
const REASONS = {'peer-unavailable': 'nobody', 'browser-incompatible': 'browser'};

/** join: the code of the friend's game. '': open a game of your own and wait. again: with this code, because the friend already knows it. Gives {failed: why} when that doesn't work. */
export async function createLine(join, on, again = '') {
  const Peer = await library().catch(() => null); if (!Peer) return {failed: 'network'}; const way = await helpers(), config = {iceServers: way.list, iceTransportPolicy: SERVERS.only}, options = {debug: 0, config, ...SERVERS.meeting};
  let renews = performance.now() + way.lasts * 700; const renew = async () => { renews = Infinity; const w = await helpers(); if (w.lasts) config.iceServers = w.list; renews = performance.now() + (w.lasts * 700 || 60000); }; // a key ends after some hours; the next connection of this game then has a new one
  let peer, friend = null, stopped = false, trouble = '', dialled = 0;
  const open = id => new Promise(done => {
    const q = id ? new Peer(id, options) : new Peer(options), late = setTimeout(() => { q.destroy(); done('network'); }, 12000);
    q.on('open', () => { clearTimeout(late); peer = q; done(''); }); q.on('error', e => { clearTimeout(late); if (peer === q) { if (e.type === 'peer-unavailable') trouble = 'nobody'; } else { q.destroy(); done(e.type); } });
    q.on('disconnected', () => { if (!stopped && !q.destroyed) setTimeout(() => { if (!stopped && !q.destroyed && q.disconnected) q.reconnect(); }, 1500); }); // only the meeting server is gone, a running game does not need it
    q.on('connection', c => { if (join) c.close(); else if (friend && friend.c.peer !== c.peer && performance.now() - friend.at < 2500) c.on('open', () => { c.send({s: JSON.stringify({full: 1})}); setTimeout(() => c.close(), 800); }); else welcome(c); }); // a friend who came back has a new name; the old one has gone quiet by then
  });
  if (join) trouble = await open(''); else for (let i = 0; i < (again ? 12 : 3); i++) { if (again) { if (i) await new Promise(ok => setTimeout(ok, 1500)); /* the page before had it a moment ago */ code = again; } code ||= newCode(); trouble = await open(NAME + code); if (trouble !== 'unavailable-id') break; code = ''; }
  if (trouble) return {failed: REASONS[trouble] || 'network'};

  function welcome(c) {
    const f = {c, fast: null, at: performance.now(), parts: []};
    c.on('open', () => {
      if (stopped) return c.close(); const old = friend; friend = f; if (old && old !== f) old.c.close(); trouble = ''; f.at = performance.now();
      // Keys go over a channel that never repeats a lost message: the next one carries them again.
      f.fast = c.peerConnection.createDataChannel('fast', {negotiated: true, id: FAST, ordered: false, maxRetransmits: 0}); f.fast.onmessage = e => { if (friend !== f) return; f.at = performance.now(); let o; try { o = JSON.parse(e.data); } catch { return; } on.key(o); };
      on.open();
    });
    c.on('data', o => { if (friend !== f || !o || typeof o !== 'object') return; f.at = performance.now(); if (typeof o.s !== 'string') return; f.parts.push(o.s); if (o.more) return; const all = f.parts.join(''); f.parts = []; let m; try { m = JSON.parse(all); } catch { return; } on.tell(m); });
    c.on('close', () => { if (friend === f) { friend = null; on.shut(); } }); c.on('error', () => c.close());
  }
  const dial = () => { dialled = performance.now(); trouble = ''; welcome(peer.connect(NAME + join, {serialization: 'json', reliable: true})); }, quiet = () => friend ? (performance.now() - friend.at) / 1000 : Infinity;
  const beat = setInterval(() => { if (way.lasts && performance.now() > renews) renew(); if (join && !peer.disconnected && performance.now() - dialled > (trouble === 'nobody' ? 2500 : 6000) && quiet() > 5) dial(); if (friend?.c.open) friend.c.send({beat: 1}); }, 1000); // keep calling while there is no answer
  if (join) dial();
  return {
    get code() { return code; }, get open() { return !!friend?.c.open; }, get trouble() { return friend ? '' : trouble; }, /** seconds since the last word from the friend */ get silent() { return quiet(); },
    key(o) { const f = friend?.fast; if (f?.readyState === 'open' && f.bufferedAmount < 60000) f.send(JSON.stringify(o)); },
    tell(o) { if (!friend?.c.open) return; const s = JSON.stringify(o); for (let i = 0; i < s.length; i += PART) friend.c.send({s: s.slice(i, i + PART), more: i + PART < s.length ? 1 : 0}); },
    stop() { stopped = true; clearInterval(beat); setTimeout(() => peer.destroy(), 200); },
    /** {ms, relayed}: how far away the friend is, and whether a helper has to pass everything on */
    async road() { if (!friend) return null; const all = await friend.c.peerConnection.getStats(), t = [...all.values()].find(s => s.type === 'transport'), pair = all.get(t?.selectedCandidatePairId) || [...all.values()].find(s => s.type === 'candidate-pair' && s.nominated && s.state === 'succeeded'); if (!pair) return null; return {ms: Math.round((pair.currentRoundTripTime || 0) * 1000), relayed: [pair.localCandidateId, pair.remoteCandidateId].some(i => all.get(i)?.candidateType === 'relay')}; },
  };
}
