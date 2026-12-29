// The musician of a level (rules/band.js): locked up in a cage, the flying castle in small, on the way to the gate, then free, with their lamp lit, playing.
// The flame and the notes are only light. The figure is a level's own once Arnaud has picked it: people/mate.glb, and view/mate.js with play(J, b, H), and locked(J, b, H) for how they sit in the cage; view/level.js says export * as MATE from './mate.js'. Until then a wanderer in travelling clothes stands in.
import * as T from 'three';
import {solid} from './mat.js';
const BACK = -1.35, NOTES = 7, BEAT = 1.5; // how far behind the middle of the road; notes in the air at once; beats a second (90 a minute)
const clamp01 = v => Math.min(1, Math.max(0, v)), ease = t => { t = clamp01(t); return t * t * (3 - 2 * t); };
const drawn = paint => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.fillStyle = g.strokeStyle = '#fff'; g.lineWidth = 5; g.lineCap = 'round'; paint(g); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; };
const head = (g, x, y) => { g.save(); g.translate(x, y); g.rotate(-0.35); g.beginPath(); g.ellipse(0, 0, 9.5, 7, 0, 0, 7); g.fill(); g.restore(); };
const quaver = g => { head(g, 24, 49); g.beginPath(); g.moveTo(32, 46); g.lineTo(32, 12); g.quadraticCurveTo(36, 24, 47, 30); g.stroke(); }, two = g => { head(g, 15, 50); head(g, 43, 45); g.beginPath(); g.moveTo(23, 47); g.lineTo(23, 16); g.lineTo(51, 11); g.lineTo(51, 42); g.stroke(); g.lineWidth = 9; g.beginPath(); g.moveTo(24, 18); g.lineTo(50, 13); g.stroke(); };

// What play() and locked() are written with: J the joints of the figure, b the beats since they are free, H these.
const TAU = Math.PI * 2, part = (b, n, late) => { const q = (b - late) / n; return q - Math.floor(q); };
export const H = {
  /** soft swing, -1 to 1, once in n beats */
  wave: (b, n = 4, late = 0) => Math.sin((b - late) / n * TAU),
  /** a pluck, stroke or tap that lands on the beat, every n beats: rises before it, falls fast, 0 to 1, 0 = the moment of touching the string */
  pluck: (b, n = 1, late = 0) => { const q = part(b, n, late), k = Math.min(1, q * n / 0.55); return k < 0.22 ? k / 0.22 : q > 0.7 ? Math.sin((1 - q) / 0.3 * Math.PI) * 0.55 : Math.max(0, 1 - (k - 0.22) / 0.78) ** 2 * 0.8; },
  /** there and back with short turns (a bow, a bellows), -1 to 1, one whole way there and back in n beats */
  bow: (b, n = 4, late = 0) => { const q = part(b, n, late), t = q < 0.5 ? q * 2 : 2 - q * 2, s = t * t * (3 - 2 * t); return (s * 0.7 + t * 0.3) * 2 - 1; },
  /** 1 on the beat, falling off: a nod, a shake */
  hit: (b, n = 1, late = 0, fall = 5) => Math.exp(-part(b, n, late) * n * fall),
  /** a calm choice that changes every n beats and is always the same for the same beat: 0 to 1 */
  pick: (b, n = 4, seed = 0) => { const at = i => { const x = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453; return x - Math.floor(x); }, i = Math.floor(b / n), k = b / n - i, s = Math.min(1, k * n / 0.6), e = s * s * (3 - 2 * s); return at(i - 1) + (at(i) - at(i - 1)) * e; },
};
const kept = []; // the pose they hold in the cage, joint by joint
/** The level's own musician: locked up, playing, and the first second in between, where one pose melts into the other. Without locked() they hold still with their instrument until they are free.
 * The last one (LEVEL.traitor) can kneel and get up: kneel(J, b, H, look) and rise(J, u, H), u from 0 to 1 in LEVEL.rises seconds, then play() begins. look: {lift, mouth, here}, how far the head is up and the mouth open, and whether anybody is to be seen yet (levels/12/view/nerys.js). */
export function ownPose({play, locked, walk, kneel, rise, look, STEP = 1.6}, m, now) {
  const late = m.age !== undefined && LEVEL.rises || 0, free = m.free ?? 0, b = Math.max(0, free - late) * BEAT, up = rise && late ? free / late : 1, lit = ease(free / 0.6), k = rise ? 1 : locked ? ease(free / 0.9) : 1, runs = walk ? ease(m.walk || 0) : 0, flies = walk ? 0 : ease(m.walk || 0); // flies: without walk() they become their flame on the way, and themselves again where they stop.
  // walk(J, b, H): on the way, b counts pairs of steps, STEP metres each
  const home = f => { for (const j of f.joints) { const J = f.J[j.name]; J.position.fromArray(j.at); J.rotation.set(0, 0, 0); J.scale.setScalar(1); } };
  return {time: now, wind: 1, pose(f) {
    const keep = () => f.joints.forEach((j, i) => { const J = f.J[j.name], o = kept[i] ||= {p: J.position.clone(), q: J.quaternion.clone(), s: J.scale.clone()}; o.p.copy(J.position); o.q.copy(J.quaternion); o.s.copy(J.scale); }), melt = part => f.joints.forEach((j, i) => { const J = f.J[j.name], o = kept[i]; J.position.lerp(o.p, part); J.quaternion.slerp(o.q, part); J.scale.lerp(o.s, part); }); // melt: this part of the pose that was kept
    if (kneel && m.free === null || up < 1) { const from = 1 - ease(free / 0.3); if (from > 0) { home(f); kneel(f.J, now * BEAT * 0.5, H, look); if (m.free !== null) keep(); } if (m.free !== null) { home(f); rise(f.J, up, H); if (from > 0) melt(from); } }
    else if (k < 1) { home(f); locked(f.J, now * BEAT * 0.5, H); keep(); }
    if (k > 0 && runs < 1 && up >= 1 && !(kneel && m.free === null)) { home(f); play(f.J, b, H); if (k < 1) melt(1 - k); }
    if (runs > 0) { if (runs < 1) keep(); home(f); walk(f.J, (m.way || 0) / STEP, H); if (runs < 1) melt(1 - runs); }
    if (f.J.flame) { const w = Math.sin(now * 4.7) * 0.5 + Math.sin(now * 11 + 1) * 0.3; f.J.flame.scale.set(1 + w * 0.05, 1 + w * 0.12, 1 + w * 0.05).multiplyScalar(Math.max(0.001, lit)); f.J.flame.rotation.z = w * 0.07; }
    f.root.scale.setScalar(m.free === null && look?.here === false ? 0.001 : Math.max(0.001, 1 - flies)); f.root.userData.flies = flies;
    f.root.rotation.y = (LEVEL.traitor && m.age !== undefined ? 0.35 * (1 - ease(free / 0.9)) : 0) + 1.45 * runs;
  }};
}

// The cage of light all floors have until Arnaud has picked one for them (thread "Redesign musicians' cage"). The ground floor has the castle's cage already, cracked, as its opening leaves it (LEVEL.cracked). Same calls as createCages().
function lightCage({halo, beamMat, LIGHTEN, still, wide}) {
  const BARS = 9, WIDE = 0.78, HIGH = 2.5, root = new T.Group(), cage = new T.Group(); root.add(cage); cage.scale.set(wide, 1, wide);
  const cold = new T.MeshBasicMaterial({color: '#9db8ff', transparent: true, depthWrite: false, fog: false, ...LIGHTEN}), bar = new T.CylinderGeometry(0.018, 0.018, HIGH, 5), ring = new T.TorusGeometry(WIDE, 0.022, 6, 40).rotateX(Math.PI / 2), bars = [];
  for (let i = 0; i < BARS; i++) { const m = new T.Mesh(bar, cold); m.position.set(Math.sin(i / BARS * 6.2832) * WIDE, HIGH / 2, Math.cos(i / BARS * 6.2832) * WIDE); bars.push(m); cage.add(m); }
  const rings = [0.04, HIGH].map(y => { const m = new T.Mesh(ring, cold); m.position.y = y; cage.add(m); return m; }), veil = new T.Mesh(new T.CylinderGeometry(WIDE, WIDE, HIGH, 20, 1, true).translate(0, HIGH / 2, 0), beamMat('#6f8dff', {a: 0.5})), chill = halo('#7f9cff', 3.4); chill.position.y = 1.1; cage.add(veil, chill);
  return {root, done() {}, set(_, {shown, open: free, now}) {
    const open = ease(free / 0.9), here = 1 - open; cage.visible = free < 0.95; if (!cage.visible) return;
    cold.opacity = (0.55 + 0.2 * Math.sin(now * 2.1)) * here * shown; veil.material.uniforms.a.value = 0.42 * here * shown; chill.material.opacity = 0.3 * here * shown; cage.rotation.y = still ? 0 : now * 0.15;
    bars.forEach((b, i) => { const k = 1 + open * (0.9 + (i % 3) * 0.4), q = i / BARS * 6.2832; b.position.set(Math.sin(q) * WIDE * k, HIGH / 2 + open * 0.5, Math.cos(q) * WIDE * k); b.rotation.z = -Math.sin(q) * open * 0.8; b.rotation.x = Math.cos(q) * open * 0.8; });
    rings.forEach((r, i) => r.scale.setScalar(1 + open * (i ? 0.7 : 1.6))); veil.scale.set(1 + open * 0.6, 1, 1 + open * 0.6);
  }};
}

export function createBand({scene, halo, flame, beamMat, LIGHTEN, still, wide = 1}) { // wide: how much wider than for the stand-in the cage of light has to be
  const root = new T.Group(), cage = LEVEL.cracked ? createCages(1, {LIGHTEN, still}) : lightCage({halo, beamMat, LIGHTEN, still, wide}), light = new T.Group(); root.visible = false; root.add(cage.root, light); scene.add(root);
  // Their flame and the notes that rise from it.
  const fire = flame(), glow = halo('#ffb65c', 2.6), wave = new T.Mesh(new T.TorusGeometry(0.78, 0.022, 6, 40).rotateX(Math.PI / 2), new T.MeshBasicMaterial({color: '#ffd9a0', transparent: true, depthWrite: false, fog: false, ...LIGHTEN})); fire.geometry = new T.PlaneGeometry(0.3, 0.42); fire.position.set(0, 0, 0); wave.position.y = 0.12; light.add(fire, glow, wave);
  const maps = [quaver, two].map(drawn), notes = Array.from({length: NOTES}, (_, i) => { const s = new T.Sprite(new T.SpriteMaterial({map: maps[i % 2], color: ['#ffe9b0', '#ffc37a', '#fff6e0'][i % 3], transparent: true, depthWrite: false, fog: false})); s.renderOrder = 5; light.add(s); return s; });
  const hand = new T.Vector3();
  return {
    first: () => root,
    /** where a lamp should shine: [metres to the side, up, behind the road, colour, strength], or null */
    lamp: m => !m ? null : m.free === null ? LEVEL.traitor ? [0.6, 1.3, (m.z ?? BACK) + 1, '#ffe2b0', 0.8 * ease((m.age - 4.5) / 0.8)] : [0, 1.2, BACK + 0.5, '#8fa8ff', 0.7] : [0.5, 1.4, BACK + 1.1, '#ffb65c', 0.8 * ease(m.free)],
    back: BACK,
    /** m: the musician of the rules (mate), at: [x, y] in metres, or [x, y, z] when they are not in their place behind the road, a: the figure, posed already */
    show(m, at, a, dt, now) {
      root.visible = !!m; if (!m) return; root.position.set(at[0], at[1], at[2] ?? BACK); const free = m.free ?? -1;
      cage.root.visible = free < 1.6 && !LEVEL.traitor; if (cage.root.visible) { cage.set(0, {shown: clamp01(m.age * 1.2), crack: 99, open: free, now}); cage.done(); }
      light.visible = free >= 0; if (!light.visible) return; const lit = ease(free / 0.6), J = a?.J?.flame;
      if (J) root.worldToLocal(J.getWorldPosition(hand)); else hand.set(0.46, 1.12 + 0.03 * Math.sin(now * 1.7), 0.2); // the stand-in has no lamp: the flame floats beside their hand
      const flies = a?.root.userData.flies || 0; if (flies) hand.lerp({x: 0, y: 1.25 + 0.12 * Math.sin(now * 5), z: 0}, flies);
      fire.position.copy(hand).add({x: 0, y: 0.12, z: 0.06}); fire.visible = lit > 0.15 && (!J || flies > 0.4); fire.scale.setScalar(1 + flies * 0.9); glow.position.copy(fire.position); glow.material.opacity = 0.42 * lit * (0.92 + 0.08 * Math.sin(now * 11)); glow.scale.setScalar(0.7 + 0.8 * lit + 2.2 * Math.max(0, 1 - free * 1.4));
      wave.visible = free < 1.6; wave.scale.setScalar(1 + free * 5); wave.material.opacity = 0.7 * (1 - ease(free / 1.6));
      notes.forEach((s, i) => { const life = NOTES / BEAT, q = free - 0.5 - i / BEAT, k = q < 0 ? -1 : (q % life) / life; s.visible = k >= 0 && !still; if (!s.visible) return; s.position.set(hand.x + Math.sin(i * 2.4 + k * 5) * (0.2 + k * 0.55), hand.y + 0.35 + k * 2.3, hand.z + 0.15); s.scale.setScalar(0.34 * ease(k * 8)); s.material.opacity = ease(k * 8) * (1 - ease((k - 0.55) / 0.45)); });
    },
  };
}
/** The stand-in while they are locked up (sitting, head down) and once they are free: up, a cheer, then swaying on the beat with their lamp. */
export const matePose = (m, now) => m.free === null ? {mode: 'sit', time: now * 0.5, seed: 0.3, face: 1} : m.free < 1.9 ? {mode: 'cheer', time: now, seed: 0.2, face: 1} : {mode: 'talk', says: 1, time: m.free * BEAT * 3.1416 / 2.1, seed: 0, yaw: 0.28 * Math.sin(m.free * BEAT * 1.5708)};

/** Fetches the musicians of a build's band (loadBand() in people.js) and hands the pictures of these ones to the graphics card one by one, so that nothing stops when they are first seen. Gives {level: {play, locked}}. */
export async function bringBand({renderer, newPerson, loadBand}, levels) {
  const all = await loadBand(), seen = new Set(), pause = () => new Promise(ok => setTimeout(ok, 30));
  for (const n of levels) { const a = all?.[n] && newPerson(`mate-${n}`); a?.root.traverse(m => { for (const k of ['map', 'normalMap']) if (m.material?.[k]) seen.add(m.material[k]); }); await pause(); }
  for (const t of seen) { renderer.initTexture(t); await pause(); } return all;
}

/** The band in the music hall: everybody who was free when you came to this level plays in their seat (rules/hall.js, view/hall.js). They keep to the song you hear (main.js: hallBeat). While the band is silent they come to rest with their instrument in their hands. */
export function createHallBand({actor, move, renderer, newPerson, loadBand, lightReady}) {
  const make = name => newPerson(name, false, true); // 55,000 triangles each, and they are never large on the screen here
  let all = null, busy = false, beat = 0, pace = 0; const keys = Array.from({length: 13}, (_, n) => ({n}));
  return {
    /** where they are in the song, in beats: the petals of the hall breathe with it */
    get beat() { return beat; },
    /** players: the levels whose musicians sit there. Called once everything the level itself needs has come */
    bring(players) { if (busy) return; busy = true; lightReady().then(() => bringBand({renderer, newPerson: make, loadBand}, players)).then(m => { all = m; }).catch(e => { console.warn('Band missing', e); setTimeout(() => { busy = false; }, 20000); }); },
    /** seat(n): {x, y, z, turn} in metres, plays: false while the band is silent */
    show(players, seat, plays, dt, now) {
      if (!all) return this.bring(players);
      pace += ((plays ? 1 : 0) - pace) * Math.min(1, dt * 2.5); beat += dt * BEAT * pace; const heard = plays && window.hallBeat?.();
      if (heard != null && heard !== false) { const off = ((heard - beat) % 192 + 288) % 192 - 96; beat += Math.abs(off) > 2 ? off : off * Math.min(1, dt * 3); } // 192 beats: the whole song
      for (const n of players) { const s = all[n] && seat(n), a = s && actor(keys[n], `mate-${n}`, () => make(`mate-${n}`)); if (!a) continue; a.root.position.set(s.x, s.y, s.z); a.root.rotation.y = s.turn || 0; const o = ownPose(all[n], {free: 128 + beat / BEAT}, now), pose = o.pose; o.pose = f => { pose(f); f.root.rotation.y = s.turn || 0; }; move(a, o, dt); }
    },
  };
}

// THE CAGE, by Astra 6.3 (thread "Redesign musicians' cage"): the flying castle in small. view/band.js uses one, the opening of level 1 eleven at once, in two drawing orders.
// Everything is a pure function of what set() gets. It lives in this file because level 1's private page holds no further file.
export const createCages = (() => {
const {sin, cos, PI, min, max} = Math, TAU = 2 * PI;
const clamp = x => min(1, max(0, x));
function ease(x) { x = clamp(x); return x*x*(3-2*x); }

// Colour, material kind, and light caught by a polished edge.
const stone = [0x9d937f,3,0], slate = [0x36394a,3,0], chalk = [0xc3b38f,3,0],
  teal = [0x197e78,0,0], deep = [0x0d5252,0,0], gold = [0xe8a948,17,.025],
  brass = [0x966635,1,0], frost = [0x85a4dc,0,.51], iron = [0x171723,2,0],
  cliff = [0x41404a,8,0], copper = [0xb34b36,0,0], silk = [0xffdb79,0,0];
const BODY=0, FOOT=1, GATE=2, LANTERN=3, CHIP=4, SPARK=5, BEACON=6;
function model() {
  const block = () => ({position:[], color:[], _kj:[], damage:[], detail:[]});
  const keep = block(), light = block();
  let part = BODY, pivot = 0, cut = null, target = keep;
  const paint = new T.Color();
  function vertex(p, mat, u, v) {
    const [x,y,z] = p, q = cut ? cut(x,y,z) : p;
    target.position.push(x,y,z);
    target.color.push(...paint.setHex(mat[0]).toArray());
    target._kj.push(mat[1],part,pivot,mat[2]);
    target.damage.push(q[0],q[1],q[2],q[3] || 0);
    target.detail.push(u,v);
  }
  function face(m,a,b,c,d,window=false) {
    // Positive detail is a window bay, -1..-2 a rock face, -3..-4 a lip.
    const w=window===true ? 1 : 0, lo=window==='lip' ? -3 : 0, hi=lo ? -4 : w;
    vertex(a,m,-w,lo); vertex(b,m,w,lo); vertex(c,m,w,hi);
    if (d) { vertex(c,m,w,hi); vertex(d,m,-w,hi); vertex(a,m,-w,lo); }
  }
  // Turn a section bottom to top, with a flat centred on the front.
  function turn(x,z,n,r,y,rows) {
    const point = (r,y,i) => [x+r*sin((i-.5)*TAU/n),y,z+r*cos((i-.5)*TAU/n)];
    for (const [R,Y,m,win] of rows) {
      for (let j=0;j<n;j++) {
        const a=point(r,y,j), b=point(r,y,j+1), c=point(R,Y,j+1), d=point(R,Y,j);
        if (win==='soffit') {
          // Carry the rim just onto the underside for the low flight shot.
          vertex(a,m,0,-5); vertex(c,m,0,-6); vertex(d,m,0,-6);
        } else if (!r) face(m,a,c,d);
        else face(m,a,b,c,R ? d : null,win);
      }
      r=R; y=Y;
    }
  }
  function glow(x,y,z,w,h,m) {
    target=light;
    face(m,[x-w,y-h,z],[x+w,y-h,z],[x+w,y+h,z],[x-w,y+h,z],true);
    target=keep;
  }
  // A sealed, overhanging plinth. The rock pulls back immediately under
  // the lip so a bank can cut across it without exposing a skirt of rock.
  part=FOOT;
  const deck=keep.position.length;
  turn(0,0,16,0,-.091,[[1.27,-.091,slate,'soffit'],[1.33,-.055,deep,'lip'],[1.33,.012,stone,'lip'],[1.31,.026,brass],[0,.026,slate]]);
  for(let i=deck/3;i<keep.position.length/3;i++){
    keep.position[i*3]=keep.damage[i*4]=keep.position[i*3]*1.19;
    keep.position[i*3+2]=keep.damage[i*4+2]=keep.position[i*3+2]*.90;
  }
  const ridge=(j,k)=>{
    const a=TAU*(j%8)/8+.21*k;
    const r=k?.555+.104*sin(a*3):.865;
    return [r*sin(a),k?-.44+.113*cos(3*a):-.09,r*.49*cos(a)-.26];
  };
  for(let j=0;j<8;j++){
    const a=ridge(j,0),b=ridge(j+1,0),c=ridge(j+1,1),d=ridge(j,1);
    face(slate,[0,-.09,0],b,a);
    // The local u across a facet picks out just the two side arrises.
    const facet=(p,u,v=-1)=>vertex(p,j%2?cliff:slate,u,v);
    facet(d,-1); facet(c,1); facet(b,1);
    facet(d,-1); facet(b,1); facet(a,-1);
    facet([-.04,-1.099,.02],0,-2); facet(c,1); facet(d,-1);
  }
  part=BODY;
  // The hall has its own broad teal eave. Set the keep well back on it.
  turn(0,0,16,0,2.322,[[1.086,2.322,slate,'soffit'],[1.086,2.222,slate],[1.19,2.222,brass,'lip'],
    [1.19,2.27,deep,'lip'],[1.01,2.407,teal],[.736,2.424,deep],[0,2.424,slate]]);
  // All ledges share the same twelve seams. Each height gets its own
  // chipped edge, so the courses stay joined even on the cut side.
  cut=(x,h,z)=>{
    if(x<=0 || h>3.48)return [x,h,z];
    // Fold six bays back into the keep. The front jamb and the far
    // return survive, with a recessed, chipped reveal between them.
    const bay=Math.floor(Math.atan2(x,z)*6/PI);
    const step=h<2.48?.47:h<2.69?.345:h<2.77?.22:h<2.976?.012:h<3.08?.032:h<3.28?.16:.225;
    const tooth=sin(x*21+z*32+h*18);
    const lip=step+.058*tooth+.035*cos(z*24-h*27);
    const depth=[.03,.22,.46,.66,.85,1][bay]+.074*tooth;
    const X=bay===0 ? max(-x+.028,min(x,lip-.09)) : lip-.14*z-(bay===1?.14:bay>=3?.057:0);
    return [X,h+.032*tooth,z,max(.01,depth)];
  };
  let r=.736, y=2.424;
  for(const [R,Y,m] of [[.644,2.714,chalk],[.503,2.993,chalk],[.36,3.271,slate]]){
    turn(0,0,12,r,y,[[r,y+.048,teal,'lip'],[R,y+.065,deep],[R,Y,m,true],[R+.043,Y,slate]]);
    y=Y; r=R+.043;
  }
  turn(0,0,12,r,y,[[r,3.309,slate,'lip'],[.17,3.486,copper],[0,3.486,slate]]);
  cut=null;
  for(const i of [-1,0,1]){
    const h=i?3.656:3.797, a=i?.051:.078;
    turn(i*.123,0,6,a,3.428,[[a,h-.031,slate],[a+.009,h,gold],[0,h,iron]]);
  }
  // Left lamp and its break at the neck.
  turn(-1.39,.16,8,0,0,[[.18,0,slate]]);
  turn(-1.39,.16,8,.18,0,[[.12,1.9,stone],[.13,2.05,brass],[0,2.05,gold]]);
  part=LANTERN;
  turn(-1.39,.16,8,.12,2.05,[[.12,2.93,stone],[.2,3.02,slate],[.21,3.28,brass,true],[0,3.41,deep]]);
  part=BODY;
  for(const s of [-1,1]){
    const x=s*1.258,z=.367;
    turn(x,z,8,0,.01,[[.237,.01,deep],[.237,.14,stone],[.196,.195,brass],[.196,.56,chalk],
      [.2,.60,gold],[.2,.92,teal],[.193,.955,brass],[.193,1.31,chalk,true],
      [.245,1.348,brass],[.245,1.486,deep],[.224,1.602,teal],[.063,1.72,teal],[0,1.826,gold]]);
    // Ribs leave the far wall open.
    for(const a of [1.42,1.92,2.38,2.88]) {
      const t=a===2.38?.072:.031;
      turn(s*1.126*sin(a),1.126*cos(a),4,t,.02,[[t,2.245,t>.05?stone:iron]]);
    }
  }
  // A barrel vault, separate gold reveal and springers.
  const arch=(i,r,z)=>{
    const a=PI*(min(12,max(0,i))/12-.5);
    return [r*sin(a),i<0||i>12?0:1.335+.833*r*cos(a),z-.45*sin(a)**2];
  };
  for(let i=-1;i<13;i++){
    const strip=(r,z,R,Z,m)=>face(m,arch(i,r,z),arch(i+1,r,z),arch(i+1,R,Z),arch(i,R,Z));
    strip(.975,1.041,.975,1.11,slate);
    strip(.975,1.11,1.023,1.15,gold);
    strip(1.023,1.15,1.149,1.12,stone);
    strip(1.149,1.12,1.154,1.041,slate);
    strip(1.154,1.041,.975,1.041,slate);
  }
  // Sweep the shoulders of the arch back to the eave.
  const eave=i=>{
    const a=PI*(i/12-.5);
    return [1.124*sin(a),2.24+.07*cos(a),1.128*cos(a)];
  };
  for(let i=0;i<12;i++){
    face(slate,arch(i,1.149,1.12),arch(i+1,1.149,1.12),eave(i+1),eave(i));
  }
  // Rosette, in relief.
  const sun=(a,r,z)=>[r*sin(a),2.359+r*cos(a),z];
  for(let i=0;i<20;i++){
    const a=i*PI/10,b=a+PI/10,h=i%2?.102:.23,k=i%2?.23:.102;
    face(brass,sun(a,.294,1.045),sun(b,.294,1.045),sun(b,.283,1.245),sun(a,.283,1.245));
    face(gold,sun(b,.283,1.245),sun(a,.283,1.245),sun(a,.246,1.26),sun(b,.246,1.26));
    face(deep,sun(b,.246,1.26),sun(a,.246,1.26),sun(0,0,1.26));
    face(i%2?gold:silk,sun(b,k,1.273),sun(a,h,1.273),sun(0,0,1.31));
  }
  part=GATE;
  // Three short irons above and below the window. Four full-height
  // shafts flank it, all following the arch in plan.
  const gateZ=x=>1.083-.45*(x/.975)**2;
  const crown=x=>1.35+.833*Math.sqrt(max(0,.975**2-x*x));
  for(const x of [-.908,-.782,-.369,0,.369,.782,.908]){
    pivot=crown(x);
    const broken=x===.782, bent=x===.908, front=gateZ(x);
    const ends=Math.abs(x)<.4 ? [[.054,.553],[1.838,pivot]] :
      broken||bent ? [[.054,.58],[.58,1.02],[1.02,1.48],[1.48,pivot]] : [[.054,pivot]];
    for(const [lo,hi] of ends){
      cut=(a,b,c)=>{
        const bend=clamp(1-Math.abs(1.02-b)/.89);
        if(bent) return [a-.052*bend,b,c+.58*bend*bend];
        if(broken) return hi<=1.02 ? [a-.087*b,b*.63,c+.12*b] : [a-.146*bend,pivot-(pivot-b)*.51,c+.397*bend];
        return [a,b,c];
      };
      turn(x,front,4,.037,lo,[[.037,hi,iron]]);
      const p=(u,v)=>[x+u,v,front+.029], edge=x<0?.018:-.018;
      face(frost,p(edge-.006,lo),p(edge+.006,lo),p(edge+.006,hi),p(edge-.006,hi));
      glow(x+edge,(hi+lo)/2,front+.034,.034,(hi-lo)/2,[0x81a8ff,0,.14]);
    }
  }
  cut=null;
  for(const h of [.07,.55,1.86]){
    const span=h===.07?.949:.782;
    const p=(j,y,z=0)=>{
      const x=span*(j-2)/2;
      const rise=Math.abs(j-2)===2?(h===.07?0:h<1?.135:-.227):0;
      return [x,h+rise+y,gateZ(x)+z];
    };
    for(let i=0;i<4;i++){
      const segment=(y,z,Y,Z,m)=>{
        const a=p(i,y,z), b=p(i+1,y,z), c=p(i+1,Y,Z), d=p(i,Y,Z);
        pivot=crown(a[0]); vertex(a,m,0,0);
        pivot=crown(b[0]); vertex(b,m,0,0); vertex(c,m,0,0);
        vertex(c,m,0,0); pivot=crown(a[0]); vertex(d,m,0,0); vertex(a,m,0,0);
      };
      segment(-.024,.029,.024,.029,iron);
      segment(.024,.029,.024,-.017,h===.07?brass:iron);
      segment(.024,-.017,-.024,-.017,iron);
      segment(-.024,-.017,-.024,.029,iron);
    }
  }
  part=CHIP;
  for(let i=0;i<8;i++){
    pivot=i;
    turn(0,0,4,0,-.09,[[.081,0,i%2?stone:teal],[0,.11,i%3?slate:gold]]);
  }
  part=SPARK;
  glow(.153,2.876,.63,.31,.405,[0xffb65c,0,1]);
  part=BEACON;
  glow(0,1.25,1.31,1,1,[0xffb65c,0,1]);
  function finish(data){
    const g=new T.BufferGeometry();
    for(const name in data) g.setAttribute(name,new T.Float32BufferAttribute(data[name],name==='detail'?2:name==='damage'||name==='_kj'?4:3));
    g.computeVertexNormals();
    return g;
  }
  return [finish(keep),finish(light)];
}

// Use the same deformation in the depth pass, on the metal and on its light.
// motion = fracture, gate, rising walls, foot. energy = cold, spill, debris time, flare.
const motion = `
attribute vec4 motion,energy,damage;
attribute vec2 detail;
vec3 movePart(vec3 p){
  float id=_kj.y;
  vec3 v=mix(p,damage.xyz,motion.x);
  if(id==1.)return v*motion.w;
  if(id==2.){
    v.xz=mix(v.xz,p.xz,motion.y);
    v.y=mix(v.y,_kj.z,motion.y);
  }
  if(id==5. && energy.y==0.)return vec3(0.);
  if(id==6.)v.xy=vec2(0.,1.25)+(v.xy-vec2(0.,1.25))*energy.w;
  if(id==3.){
    vec3 base=vec3(-1.39,2.05,.16);
    float t=energy.z, a=3.9*t;
    vec3 arm=p-base;
    arm.xy=mat2(cos(a),sin(a),-sin(a),cos(a))*arm.xy;
    v=base+arm*(1.-t*t)+t*vec3(-1.3,1.5-3.1*t,.6);
  }
  if(id==4.){
    float t=energy.z, a=_kj.z;
    vec3 d=vec3(sin(12.*a),cos(19.2*a),sin(7.*a));
    v=p*(step(.001,t)*(1.-t*t))+vec3(.42,2.77,.42)+t*(vec3(.9,1.8,.34)+d*1.6)-vec3(0.,3.2*t*t,0.);
  }
  v.y+=motion.z;
  return v;
}`;
// Keep the level's lighting and grain, adding just the local illumination.
function deform(shader){
  shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed=movePart(position);')
    .replace('vec4 q_=vec4(position,1.)','vec4 q_=vec4(transformed,1.)');
}
function surface(shader){
  deform(shader);
  shader.vertexShader=shader.vertexShader.replace('void main()',motion+`
      varying vec4 vCell;
      void main()`)
    .replace('vec3 transformed=movePart(position);',`
      vec3 transformed=movePart(position);
      vCell=vec4(detail,energy.x*(_kj.w+.016*max(0.,-normal.y)+.38*step(.5,-detail.y)),damage.w*motion.x);
    `);
  shader.fragmentShader='varying vec4 vCell;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    // A little reflected light in the pigment's own hue keeps the materials
    // distinct at night. The cold light is confined to the cut edges.
    outgoingLight=outgoingLight*.55+vColor.rgb*(.33+.13*max(0.,vUp));
    if(ki==17)outgoingLight+=vec3(.36,.178,.028);
    // Even in the landing flash, keep the warm limestone pigment.
    if(ki==3 && vColor.r>.22)outgoingLight=min(outgoingLight,vColor.rgb*1.35);
    if(vCell.y>=0.)outgoingLight+=vec3(.26,.46,1.)*vCell.z;
    else {
      float edge=vCell.y<-4.5 ? smoothstep(5.93,6.,-vCell.y)
        : vCell.y<-2.5 ? smoothstep(3.4,3.9,-vCell.y)
        : .72*smoothstep(.91,1.,abs(vCell.x)-vCell.y-1.);
      if(vCell.y>-2.5)outgoingLight+=vec3(.018,.014,.009);
      outgoingLight+=vec3(.48,.74,1.26)*min(.36*sqrt(max(0.,vCell.z))+.22*vCell.z,.20)*edge*(.47+1.95*uNight);
    }
    if(vCell.y>0.){
      vec2 uv=vec2(vCell.x,max(0.,vCell.y-.57)*2.1);
      float arch=max(length(uv),(.18-vCell.y)*3.+.43);
      outgoingLight*=.14+.86*smoothstep(.60,.71,arch);
      outgoingLight+=vec3(1.,.57,.19)*(1.-smoothstep(.365,.43,arch))*(1.12+1.45*uNight);
    }
    if(vCell.w>.008){
      float d=vCell.w;
      vec3 chip=vec3(.39,.335,.245)*(.72+.28*max(0.,vUp));
      vec3 hollow=vec3(.026,.029,.045)+.048*max(0.,vUp);
      float seam=1.-smoothstep(.008,.028,abs(d-.345));
      outgoingLight=mix(chip,hollow,smoothstep(.087,.132,d))
        +seam*vec3(2.5,.87,.13);
    }
    #include <opaque_fragment>`);
}

/** count: how many there are at most. LIGHTEN: adds light without touching the outline (view.js) */
function createCages(count, {LIGHTEN, still = false} = {}) {
  const root=new T.Group(), [frame,shine]=model();
  const moves=new T.InstancedBufferAttribute(new Float32Array(count*4),4);
  const energy=new T.InstancedBufferAttribute(new Float32Array(count*4),4);
  const metal=solid({tag:'castleCage',detail:.31,patch:surface});
  const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});
  depth.onBeforeCompile=s=>{
    deform(s);
    s.vertexShader='attribute vec4 _kj;\n'+motion+'\n'+s.vertexShader;
  };
  const glow=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,...LIGHTEN,
    vertexShader:`
    attribute vec4 _kj;
    attribute vec3 color;
    varying vec3 tint;
    varying vec2 uvLight;
    `+motion+`
    void main(){
      vec3 p=movePart(position);
      tint=color*_kj.w*(_kj.y==6.?min(energy.w,3.):_kj.y==5.?energy.y:energy.x);
      uvLight=vec2(detail.x,_kj.y>=5.&&_kj.y<=6.?detail.y*2.-1.:0.);
      gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);
    }`,
    fragmentShader:`varying vec3 tint; varying vec2 uvLight;
    void main(){float a=max(0.,1.-length(uvLight)); gl_FragColor=vec4(tint*a*a,1.);}`});
  function batch(g,m){
    g.setAttribute('motion',moves);
    g.setAttribute('energy',energy);
    const mesh=new T.InstancedMesh(g,m,count);
    mesh.frustumCulled=false; mesh.count=0; root.add(mesh);
    return mesh;
  }
  const walls=batch(frame,metal), glints=batch(shine,glow);
  walls.castShadow=true; walls.customDepthMaterial=depth; glints.renderOrder=6;
  const pos=new T.Vector3(), scale=new T.Vector3(), rot=new T.Quaternion(), angles=new T.Euler();
  const matrix=new T.Matrix4(), transforms=new Float32Array(count*16), params=new Float32Array(count*8);
  const active=new Uint8Array(count);
  const hide=i=>{active[i]=0;};
  return {root, hide,
    /** cage i. x, y, z: the middle of its floor, in metres. size: 1 = as in the game. turn: round the upright axis. tilt: [round x, round z], tipped round its own middle, 1.25 m up. power: its cold light, 1 = calm, up to 2.5 at a blow.
     *  shown: 0 to 1, how far it is there when it appears by itself. crack: seconds since a blow has cracked it, -1 = whole. open: seconds since they are free, -1 = locked; gone after 1.6 s. now: seconds, for what lives in it */
    set(i, {x = 0, y = 0, z = 0, size = 1, turn = 0, tilt = null, power = 1, shown = 1, crack = -1, open = -1, now = 0}) {
      if(size<=0 || shown<=0 || open>=1.45) return hide(i);
      const broken=ease(crack/.14), t=clamp(crack/.8);
      // The gate catches once, then strikes the vault and takes the walls up with it.
      const tug=.074*ease((open-.028)/.029)-.044*ease((open-.057)/.023);
      const gate=max(1-ease((shown-.655)/.3),tug+.97*ease((open-.08)/.235));
      const lift=1-(1-clamp((open-.307)/1.143))**1.67;
      const drop=1-ease((shown/.646)**1.35)+.016*ease((shown-.646)/.069)*(1-ease((shown-.715)/.085));
      const recoil=.068*ease((open-.257)/.051)-.068*ease((open-.308)/.085);
      // Only scale while the lowest masonry is clear of the tallest instrument.
      const s=size*ease(shown/.275)*ease((1.45-open)/.79);
      if(s<=0) return hide(i);
      active[i]=1;
      rot.setFromEuler(angles.set(tilt?tilt[0]:0,turn,tilt?tilt[1]:0,'YXZ'));
      pos.set(0,-1.25*s,0).applyQuaternion(rot);
      pos.x+=x; pos.y+=y+1.25*size; pos.z+=z;
      matrix.compose(pos,rot,scale.setScalar(s)).toArray(transforms,i*16);
      const j=i*8, breath=still?1:1+.105*sin(now*1.55);
      params[j]=broken; params[j+1]=gate;
      params[j+2]=(lift*7.61+drop*3.6+recoil)*size/s;
      params[j+3]=ease((shown-.265)/.345)*(1-ease((open-.25)/.21));
      params[j+4]=power*breath*(1+.69*gate*(1-lift))*(1-.52*broken+broken*(1-t)*(still?1:1+.78*sin(47*crack)));
      // Only the impact has a free-standing flare. At .56 s its quad collapses.
      params[j+5]=broken*1.62*(1-ease(crack/.56))**3;
      params[j+6]=t; params[j+7]=ease((open-.98)/.33)*.58/max(.15,s/size);
    },
    /** after the last set() of a picture */
    done() {
      let n=0;
      for(let i=0;i<count;i++) if(active[i]){
        matrix.fromArray(transforms,i*16);
        walls.setMatrixAt(n,matrix); glints.setMatrixAt(n,matrix);
        const j=i*8;
        moves.setXYZW(n,params[j],params[j+1],params[j+2],params[j+3]);
        energy.setXYZW(n,params[j+4],params[j+5],params[j+6],params[j+7]);
        n++;
      }
      walls.visible=glints.visible=n>0;
      walls.count=glints.count=n;
      if(n) walls.instanceMatrix.needsUpdate=glints.instanceMatrix.needsUpdate=moves.needsUpdate=energy.needsUpdate=true;
    },
    end() {
      root.removeFromParent();
      walls.dispose(); glints.dispose(); frame.dispose(); shine.dispose();
      metal.dispose(); glow.dispose(); depth.dispose();
    },
  };
}
return createCages; })();
// (end of the cage)
