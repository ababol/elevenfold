// Phase 2, the Tower of Books (rules/tower.js): one paper griffin, one jointed mesh for all the books. Model and movement (tower-motion.js) by Astra 6.3 high.
//   const tower = makeTower({scene, shown, behindRoad});  await tower.load();  tower.bind(griffin);  each picture: tower.update(dt, now, change), true while it draws the griffin itself
import {smooth, lerp, clamp01} from './kit.js';
import {M, figure} from './models.js';
import {flat, prepare} from './flat.js';
import {loadGlb} from './glb.js';
import {towerMotion} from './tower-motion.js';

// A new wash on the same folded paper. Keep the bill and eyes in ordinary ink.
function paint(g) {
  const {position, color, _kj:kinds} = g.mesh.geometry.attributes;
  const col = color.clone(), paper = color.array.slice();
  const delay = new Float32Array(kinds.count), glow = new Uint8Array(kinds.count);
  for (let i = 0; i < kinds.count; i++) {
    // The bill leads. Stagger the gold seams too, from front to back.
    const z = position.getZ(i);
    delay[i] = .53*smooth(4,-4,z);
    const name = g.joints[kinds.getY(i)].name;
    const r = col.getX(i), v = col.getY(i), b = col.getZ(i);
    if (kinds.getX(i) === 13) {
      glow[i] = 1;
      if (b > r) col.setXYZ(i, .04, .009, .08);
      else col.setXYZ(i, 1.2, .51, .08);
    } else if (/^(prim|sec)/.test(name) && v < .32*r) {
      const t = .65 + r;
      if (r < .08) col.setXYZ(i, .75*t, .28*t, .15*t);
      else col.setXYZ(i, t, .85*t, .65*t);
    } else if (/^hind[LR]4$/.test(name)) {
      col.setXYZ(i,.51+r,.16+v,.07+b);
    } else col.setXYZ(i,r*1.35,v*1.4,b*1.4);
  }
  let last = 0;
  return amount => {
    const frame = Math.round(18*amount);
    if (frame === last) return;
    last = frame;
    let gold = false;
    for (let i=0, j=0; i<kinds.count; i++, j+=3) {
      const t = smooth(0,.47,frame/18-delay[i]);
      if (glow[i]) {
        const kind = t < .5 ? 13 : 0;
        if (kinds.getX(i) !== kind) { kinds.setX(i,kind); gold = true; }
      }
      for (let v=j; v<j+3; v++) color.array[v] = lerp(paper[v],col.array[v],t);
    }
    color.needsUpdate = true;
    if (gold) kinds.needsUpdate = true;
  };
}

export function makeTower({scene, shown, behindRoad}) {
  let library, move, wash, owner, mode, active = false, entering, leaving;
  return {
    async load() {
      await loadGlb({bindings: {url:'silk/tower.glb', exact:true, lift:1.12}});
      prepare(M.bindings);
      library = flat(figure('bindings'));
      library.root.visible = false;
      library.mesh.frustumCulled = false;
      scene.add(library.root);
    },
    bind(g) {
      move = towerMotion(g, library);
      wash = paint(g);
    },
    lit(one) { if (library) one(library, 3, 5); },
    update(dt, now, change) {
      const b = boss, g = shown();
      if (!g || !move) return false;
      const tower = onTower();
      if (owner !== b || mode !== b.mode) {
        // Only bridge consecutive poses of this animal. A menu jump
        // or a new fight should start in its own colours and pose.
        const from = owner === b ? mode : '';
        mode = b.mode;
        entering = mode === 's-stack' && (from === 'turnHall' || from === 's-rise');
        leaving = mode === 'lampsOut' && from === 's-last';
        if (entering || leaving) move.save();
        if (tower && (!active || owner !== b)) change(b); // release the page hinges
        if (active !== tower || (tower && owner !== b)) move.reset();
        owner = b;
        active = tower;
      }
      if (!tower) {
        const t = TUNE.boss.lampsOut-b.t;
        if (t >= 1) leaving = false;
        library.root.visible = leaving;
        wash(leaving ? clamp01((.71-t)/.62) : 0);
        if (!leaving) return false;
        // Start with the live lamp pose so the bill still snaps on cue.
        change(b);
        behindRoad(library.behind.value, -5.5, -.3, -1.54);
        move.escape(b,t,now);
        return true;
      }
      const t = entering ? clamp01((b.long-b.t)/.4) : 1;
      wash(b.round ? 1 : t);
      g.root.visible = library.root.visible = true;
      g.glow.visible = false;
      g.hurt.value = g.flash.w = 0;
      // Keep both meshes in the same narrow depth interval so the road
      // does not clip the bottom book and the player stays in front.
      behindRoad(library.behind.value, -5.5, -.3, -1.54);
      g.behind.value.copy(library.behind.value);
      move.update(b,dt,now,smooth(0,1,t));
      return true;
    },
  };
}
