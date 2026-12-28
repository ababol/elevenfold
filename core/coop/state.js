// The whole world of the rules as one thing: save it, put it back, compare it, send it to the friend. For two players (two.js, sync.js), and for the saved game of one (core/save.js).
// It knows no level: NAMES (made by tools/build.js) lists every `let` of the rules, and every `const` list or object. NAMES IN CAPITALS are tables that never change: they are not saved, only pointed at.
const world = (() => {
  const {lets, consts, tables} = NAMES, all = [...lets, ...consts], get = new Function(`return [${all.join()}]`), put = new Function('v', lets.map((n, i) => `${n} = v[${i}]`).join(';')), n = lets.length;
  const plain = v => { const q = Object.getPrototypeOf(v); return q === Object.prototype || q === null || Array.isArray(v) || v instanceof Set || v instanceof Map; }; // anything else (a mesh the picture hung on something) is only pointed at
  let fixed = null; const table = () => { // object of a table -> where it is, so that it can be named to the other computer
    if (fixed) return fixed; fixed = new Map(); const go = (v, at) => { if (!v || typeof v !== 'object' || fixed.has(v) || !plain(v) || v instanceof Set || v instanceof Map) return; fixed.set(v, at); for (const k of Object.keys(v)) go(v[k], `${at}\n${k}`); };
    const v = new Function(`return [${tables.join()}]`)(); tables.forEach((name, i) => go(v[i], name)); return fixed;
  };

  /** Everything as it is now. It keeps the objects themselves, so after back() everybody who points at one still points at the right one */
  function save() {
    const T = table(), v = get(), list = [], seen = new Set(), todo = [...v, two.kits[0], two.kits[1], two.duo];
    while (todo.length) {
      const o = todo.pop(); if (o === null || typeof o !== 'object' || seen.has(o) || T.has(o) || !plain(o)) continue; seen.add(o);
      if (Array.isArray(o)) { const c = o.slice(); list.push(o, null, c); for (const x of c) if (x !== null && typeof x === 'object') todo.push(x); }
      else if (o instanceof Set) { const c = [...o]; list.push(o, null, c); for (const x of c) if (x !== null && typeof x === 'object') todo.push(x); }
      else if (o instanceof Map) { const c = [...o]; list.push(o, null, c); for (const e of c) for (const x of e) if (x !== null && typeof x === 'object') todo.push(x); }
      else { const k = Object.keys(o), c = new Array(k.length); for (let i = 0; i < k.length; i++) { const x = c[i] = o[k[i]]; if (x !== null && typeof x === 'object') todo.push(x); } list.push(o, k, c); }
    }
    return {v, list};
  }
  function back(s) {
    const {v, list} = s; put(v);
    for (let i = 0; i < list.length; i += 3) {
      const o = list[i], k = list[i + 1], c = list[i + 2];
      if (k) { for (let j = 0; j < k.length; j++) o[k[j]] = c[j]; const now = Object.keys(o); if (now.length !== k.length) for (const q of now) if (!k.includes(q)) delete o[q]; }
      else if (Array.isArray(o)) { o.length = c.length; for (let j = 0; j < c.length; j++) o[j] = c[j]; }
      else if (o instanceof Set) { o.clear(); for (const x of c) o.add(x); } else { o.clear(); for (const [a, b] of c) o.set(a, b); }
    }
  }
  // Before the first game everything is as the scripts left it. A game for two starts from there, so that nothing left over from an earlier one makes the two worlds differ.
  const first = {v: get(), list: []}; { const seen = new Set(), go = o => { if (!o || typeof o !== 'object' || seen.has(o) || !plain(o) || table().has(o)) return; seen.add(o); const list = first.list; if (Array.isArray(o) || o instanceof Set || o instanceof Map) { const c = [...o]; list.push(o, null, c); c.forEach(go); } else { const k = Object.keys(o), c = k.map(x => o[x]); list.push(o, k, c); c.forEach(go); } }; first.v.forEach(go); }
  two.fresh = () => back(first);

  /** a short number that is only the same when both worlds are */
  const buffer = new Float64Array(1), bytes = new Int32Array(buffer.buffer);
  function mark() {
    let h = two.duo.dice; const add = x => { buffer[0] = +x || 0; h = Math.imul(h ^ bytes[0], 0x01000193) ^ Math.imul(bytes[1], 0x5bd1e995); h ^= h >>> 13; };
    for (const {p: q} of two.kits) for (const k of ['x', 'y', 'vx', 'vy', 'hp', 'arrows', 'help']) add(q[k]); for (const b of two.kits) add(b.coins);
    for (const l of [mobs, units, folk, arrows, shots, coins, beasts]) { add(l.length); for (const o of l) add(o.x); } for (const x of [now, clock.t, clock.day, boss.x, boss.t, boss.hits, boss.phase, orb.t, town.hall.hp, stats.kills]) add(x); for (const w of town.walls) add(w.hp); return h;
  }

  /* ---------- to the friend's computer and back ---------- */
  /** solo: for the saved game of one player, without what belongs to two */
  function pack(solo) {
    const T = table(), nodes = [], ids = new Map(), val = x => {
      if (x === undefined) return {u: 1}; if (typeof x === 'number') return Number.isFinite(x) && !Object.is(x, -0) ? x : {n: Object.is(x, -0) ? '-0' : String(x)}; if (typeof x === 'function') return {f: 1}; if (x === null || typeof x !== 'object') return x;
      if (T.has(x)) return {t: T.get(x)}; if (!plain(x)) return {u: 1}; if (ids.has(x)) return {r: ids.get(x)}; const i = nodes.length; ids.set(x, i); nodes.push(null);
      nodes[i] = Array.isArray(x) ? ['a', x.map(val)] : x instanceof Set ? ['s', [...x].map(val)] : x instanceof Map ? ['m', [...x].map(e => e.map(val))] : ['o', Object.keys(x), Object.values(x).map(val)]; return {r: i};
    };
    const v = get(), roots = [...v, ...solo ? [] : [two.kits[0], two.kits[1], two.duo]].map(val); return {roots, nodes};
  }
  /** names: what the rules held when it was packed, if that was another version of the game. What has come since stays as reset() left it */
  function unpack({roots, nodes}, names = null, solo = false) {
    const T = new Map([...table()].map(([o, at]) => [at, o])), known = at => { if (names && !T.has(at)) throw Error(`${at.replaceAll('\n', '.')} is no longer there`); return T.get(at); }, made = nodes.map(([k]) => k === 'a' ? [] : k === 's' ? new Set() : k === 'm' ? new Map() : {});
    const val = x => x === null || typeof x !== 'object' ? x : 'r' in x ? made[x.r] : 't' in x ? known(x.t) : 'n' in x ? Number(x.n) : 'f' in x ? NOTHING : undefined;
    nodes.forEach(([k, a, b], i) => { const o = made[i]; if (k === 'a') for (const x of a) o.push(val(x)); else if (k === 's') for (const x of a) o.add(val(x)); else if (k === 'm') for (const e of a) o.set(...e.map(val)); else a.forEach((name, j) => { o[name] = val(b[j]); }); });
    const got = roots.map(val), old = get(), v = names ? all.map((name, i) => { const at = names.indexOf(name); return at < 0 ? old[i] : filled(got[at], old[i]); }) : got; lets.forEach((name, i) => { if (v[i] === NOTHING) v[i] = old[i]; }); put(v);
    consts.forEach((name, i) => { const o = old[n + i], q = v[n + i]; if (o === q) return; if (o instanceof Set || o instanceof Map) { o.clear(); for (const x of q) o instanceof Set ? o.add(x) : o.set(...x); } else { for (const k of Object.keys(o)) if (!(k in q)) delete o[k]; Object.assign(o, q); } });
    if (!solo) [two.kits[0], two.kits[1], two.duo].forEach((o, i) => Object.assign(o, v[all.length + i])); again(solo);
  }
  // An object from an older version gets what it doesn't know yet from the new one
  const simple = o => o !== null && typeof o === 'object' && plain(o) && !Array.isArray(o) && !(o instanceof Set) && !(o instanceof Map);
  function filled(q, o) { if (q === undefined) return o; if (simple(q) && simple(o) && !table().has(q) && !table().has(o)) for (const k of Object.keys(o)) q[k] = k in q ? filled(q[k], o[k]) : o[k]; return q; }
  // What happens once a builder is done, or somebody hired arrives, is a function and can't be sent. The rules are asked for it again: spots() names every order and every hiring.
  const NOTHING = () => {};
  function again(solo) {
    const was = {folk, mobs, waitlist, gate, build: town.build, p, K}, q = asks = new Map(); try { folk = []; mobs = []; waitlist = []; gate = null; town.build = 0; if (!solo) two.show(0); spots(); } catch (e) { console.warn('Could not ask for the orders again', e); } finally { asks = null; ({folk, mobs, waitlist, gate} = was); town.build = was.build; }
    const of = k => q.get(k) || (console.warn('Nobody knows what comes of', k), NOTHING); jobs = jobs.filter(j => !j.tree || !farTree(j)); /* ordered before the tree became background */ for (const j of jobs) j.done = of(j.key); for (const w of waitlist) w.done = of(w.x); for (const f of folk) if (f.task) f.task.done = of(f.task.x);
  }
  return {save, back, mark, pack, unpack};
})();
