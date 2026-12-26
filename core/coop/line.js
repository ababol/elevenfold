// The connection between the two computers: WebRTC, straight from one browser to the other.
// A small "meeting" server only introduces them, with a random code; the game itself never passes through it.
// To play.js this is a "line": {code, open, trouble, silent, key(o), tell(o), road(), stop()} and what it calls: on.key(o), on.tell(o), on.open(), on.shut(). Steam's network can offer the same later.

/** Change these to use your own servers. Left empty: PeerJS's free public meeting server and its default helpers. */
export const SERVERS = {meeting: {}, ice: null, ...window.ELEVENFOLD_SERVERS};
const NAME = 'elevenfold-', LETTERS = 'abcdefghjkmnpqrstuvwxyz23456789', FAST = 100, PART = 5000; // PART: letters in one message at most, a browser refuses very long ones
const newCode = () => [...crypto.getRandomValues(new Uint8Array(10))].map(v => LETTERS[v % LETTERS.length]).join('');
/** the code in the address of an invited friend */
export const invited = () => /^#join=([a-z0-9]{6,20})$/.exec(location.hash)?.[1] || '';
export const inviteLink = code => location.href.split('#')[0] + '#join=' + code;
let lib, code = '';
const library = () => lib ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'vendor/peerjs.min.js'; s.onload = () => ok(window.peerjs.Peer); s.onerror = () => { lib = null; no(new Error('peerjs did not load')); }; document.head.append(s); });
const REASONS = {'peer-unavailable': 'nobody', 'browser-incompatible': 'browser'};

/** With a code: join that friend. Without: open a game and wait. Gives {failed: why} when that doesn't work. */
export async function createLine(join, on) {
  const Peer = await library().catch(() => null); if (!Peer) return {failed: 'network'}; const options = {debug: 0, ...SERVERS.meeting}; if (SERVERS.ice) options.config = {iceServers: SERVERS.ice};
  let peer, friend = null, stopped = false, trouble = '', dialled = 0;
  const open = id => new Promise(done => {
    const q = id ? new Peer(id, options) : new Peer(options), late = setTimeout(() => { q.destroy(); done('network'); }, 12000);
    q.on('open', () => { clearTimeout(late); peer = q; done(''); }); q.on('error', e => { clearTimeout(late); if (peer === q) { if (e.type === 'peer-unavailable') trouble = 'nobody'; } else { q.destroy(); done(e.type); } });
    q.on('disconnected', () => { if (!stopped && !q.destroyed) setTimeout(() => { if (!stopped && !q.destroyed && q.disconnected) q.reconnect(); }, 1500); }); // only the meeting server is gone, a running game does not need it
    q.on('connection', c => { if (join) c.close(); else if (friend && friend.c.peer !== c.peer && performance.now() - friend.at < 2500) c.on('open', () => { c.send({s: JSON.stringify({full: 1})}); setTimeout(() => c.close(), 800); }); else welcome(c); }); // a friend who came back has a new name; the old one has gone quiet by then
  });
  if (join) trouble = await open(''); else for (let i = 0; i < 3; i++) { code ||= newCode(); trouble = await open(NAME + code); if (trouble !== 'unavailable-id') break; code = ''; }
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
  const dial = () => { dialled = performance.now(); welcome(peer.connect(NAME + join, {serialization: 'json', reliable: true})); }, quiet = () => friend ? (performance.now() - friend.at) / 1000 : Infinity;
  const beat = setInterval(() => { if (join && !peer.disconnected && performance.now() - dialled > 6000 && quiet() > 5) dial(); if (friend?.c.open) friend.c.send({beat: 1}); }, 1000); // keep calling while there is no answer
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
