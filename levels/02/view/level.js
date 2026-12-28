// What only level 2 has in its picture: its land and monsters (Astra's single models), Old Barley and the Great Threshing, the red zones, the canal and the round wall of the castle around it all.
// core/view/view.js calls createLevel once and then these functions for every picture (see README.md).
import {today,margin} from './field.js';
import * as T from 'three';
import {S, X, Y, rnd, clamp01, lerp, smooth} from './kit.js';
import {MAT, have, still as model} from './models.js';
import {loadLand, loadBase, loadBoss, SAILS} from './world.js';
import {barley, poseBarley} from './foes.js';
import {loadThreshing, makeThreshing} from './threshing.js';
import {frameChange, stairDepth} from './change.js';
import {makeZones} from './zones.js';
import {STAIR_FILES} from './stairs.js';
export * as MATE from './mate.js'; // the musician to free here (people/mate.glb)

export const BUILT = ['hall', 'gate-wall', 'town-wall', 'archer-tower']; // Astra's own for this level, loaded by loadBase
export const first = loadLand, later = async () => { for (const level of [1, 2, 3]) await loadBase(level); await loadBoss(); await loadThreshing(); return ['bull', 'calf', 'ox', 'barley']; };
export const LAMPS = 2; // the most lamps of its own that shine at once (view/own-lamps.js)
export const SOON = STAIR_FILES, IN_FRONT = true, INSIDE = true, PERCH = [-2.1, -1.1];
export const rock = () => { const g = new T.Group(), sheaf = model('l2-sheaf'); sheaf.position.y = -0.67; g.add(sheaf); g.scale.setScalar(1.6); return g; }; // Old Barley throws sheaves
const CANAL = {deep: ['#1f5f78', '#4a4658', '#0c1f36'], sky: ['#8fc4dc', '#e0a583', '#2c4a72'], tint: ['#d6ecf4', '#ffd0a0', '#7f9fd0']}; // the water by day, dusk and night

export function createLevel(o) {
  const {scene, camera, screen, W, focus, land, seen, behindRoad, quality3, sun, sky, sky3, mixed} = o;
  const chaff = makeChaff(scene), zones = makeZones(scene), fight = makeThreshing({scene, halo: o.halo, W, land, fixed: new Set([sky3.mesh, W.vault.group, W.motes, W.shafts, W.far, W.woods]), sun, sky, sky3, screen, camera, lights: () => o.lights}); W.keeps = fight.keeps;
  W.mirror = (renderer, c) => { c.updateMatrixWorld(); return W.canal.mesh.visible && W.canal.mirror(renderer, scene, c); };
  // Follow the light on the town. The red disc appears earlier.
  const moonLight={value:0};
  W.fieldAir?.(screen.last.uniforms,moonLight);
  let bull = null, sails = null; const body = () => { const g = barley(); scene.add(g.root); return g; };
  return {
    boss(dt) {
      const b = boss, near = seen(b.x, 60) && b.mode !== 'fallen'; if (near && !bull && have('barley')) bull = body(); if (bull) bull.root.visible = near;
      if (near && bull && !stage.on) { bull.lod(Math.min(1, quality3.coarse)); const shakes = b.mode === 'roar' || b.onTop > TUNE.boss.topTime - 0.9 ? Math.sin(now * 60) * 0.1 : 0; bull.root.position.set(X(b.x) + shakes, Y(b.y), 0); behindRoad(bull.behind.value); poseBarley(bull, b, now, dt); bull.flash.w = b.flash > 0 ? 0.5 : 0; }
      if (fight.boss(dt, now, behindRoad, bull) && bull) bull.root.visible = false;
      if (bull) bull.hurt.value = o.fresh ? bossHurt() : bull.hurt.value + (bossHurt() - bull.hurt.value) * (1 - Math.exp(-dt * 5));
      zones(dt);
    },
    glow(add) { if (boss.mode !== 'burst' && awake() && boss.shut <= 0) add(boss.x + GOLEM.coreX, 12, 0.6, '#ffb84d', 1); },
    lit(one) { one(bull, 5, 9); for (const f of fight.figures) one(f, 5, 9); },
    // The sails of the great halls turn in the wind.
    dressed(slot, level) { if (slot.kind !== 'hall') return; sails = null; const part = SAILS[level]; if (!part) return; sails = new T.Mesh(part.geometry, MAT.solid); sails.name = 'sails'; sails.castShadow = true; sails.position.set(...part.at); slot.model.add(sails); },
    things(dt, now) { chaff(); if (sails) sails.rotation.z = -now * 0.35; },
    // the fight on the loose stone: the whole plain turns, and the eye sees the stone from the side and a little higher
    set(dt) { const loose = fight.set(dt); if (loose) { fight.field(stage.turn); if (loose === true) W.stand(focus.x, 60); } return loose; },
    // A little more of the original sky light reaches the most distant props.
    staged() {
      if (W.fieldAir) screen.last.uniforms.apart_.value.y *= 1 + .046 * (1 - sky3.u.night.value);
    },
    late(dt, now) { fight.late(dt, now); W.tracks?.(dt,o.actors); },
    depth: stairDepth, eye: () => ({aside: stage.on}), behind: () => fight.figures[2]?.root.visible ? 28 : 0 /* the giant walks 6 to 18 metres behind the road */, deep: () => boss.mode === 'burst' ? 34 * smooth(0, 1.65, boss.t) : stage.on ? 34 : 0,
    view(at, eye, dt, snap) {
      // Keep the distant wood above the heads. Aim and labels share this eye.
      if(!today && !stage.on && state==='play' && !guide){
        const rise=smooth(-1,6,margin(eye.px))*(1-smooth(0,.45,eye.close))*(1-eye.far)*(1-eye.globe);
        if(rise>0){
          // A charging ox and its long rein need the full side view.
          let left=0,right=0,wide=0;
          for(const enemy of mobs)if(enemy.kind==='redmane'||enemy.kind==='drumox'){
            const dx=X(enemy.x)-eye.px;
            const weight=1-smooth(15,25,Math.abs(dx));
            wide=Math.max(wide,weight);
            if(dx<0)left=Math.max(left,weight*smooth(0,8,-dx));
            else right=Math.max(right,weight*smooth(0,8,dx));
          }
          // Reveal the horns before they cross the frame. Equal threats
          // to either side cancel. Turning Sella around has no effect.
          const follow=snap?1:1-Math.exp(-dt*5);
          eye.herd=(eye.herd??0)+(wide-(eye.herd??0))*follow;
          eye.reach=(eye.reach??0)+(right-left-(eye.reach??0))*follow;
          const space=1-eye.herd;
          at.cx+=1.56*rise*eye.reach;
          at.high+=.46*rise*space;
          at.dist*=1-.168*rise*space;
          at.cy-=.44*rise*space;
        }
      }
      eye.stage = (eye.stage ?? 0) + ((stage.on || stage.after && boss.crumble > 0 ? 1 : 0) - (eye.stage ?? 0)) * (snap ? 1 : 1 - Math.exp(-dt * 1.7)); const k = smooth(0, 1, eye.stage); if (k <= 0) return at; if (stage.on || stage.after) eye.sx = X(stage.x);
      return frameChange(boss, {cx: lerp(at.cx, eye.sx + (eye.px - eye.sx) * 0.12, k), cy: lerp(at.cy, 5.3 + eye.py * 0.1, k), high: lerp(at.high, 2.7, k), dist: lerp(at.dist, 40, k)}, k);
    },
    // Inside the castle you rise towards the open ceiling.
    leave(camera, t) { const k = smooth(1.2, 8, t); camera.fov = 50; camera.position.set(focus.x - 6 + k * 6, 5 + k * 34, 26); camera.lookAt(focus.x + 8, 10 + k * 62, -120); camera.updateProjectionMatrix(); screen.last.uniforms.white.value = 1 - smooth(1.2, 2.4, t); },
    sky(n, L) { moonLight.value=n.red||0; W.around(camera, n, clamp01((focus.x - X(START)) / X(WORLD.max - START))); W.day?.(L); for (const k in CANAL) mixed(W.canal.uniforms[k].value, CANAL[k], L); },
    lamps(all) { W.canal.glow(all.slice(0, 8).map(l => ({x: l[0], y: l[1], z: l[2], colour: l[3], strength: l[4] * 0.9}))); },
    water(dt, pastimes) { W.wet(dt, focus.x, pastimes?.lines); },
    sharp(level) { W.canal.setQuality(level > 2 ? 'low' : 'medium'); }, // 'high' looks the same and costs twice as much
    get golem() { return bull; }, get fight() { return fight; },
  };
}
export const FAR_LAND = 12; // phones: the gusts run through the wheat up to 12 m behind the road, and in the far picture (view/backdrop.js) they would run in steps

// A single moving front in part one. Back to front in one transparent batch:
// a cut in the road, blowing dust, layered straw, then the ears crossing the lip.
function makeChaff(scene) {
  // 208 quads for the running wave, up to 45 for the throw or 25 for the fall.
  const geo = new T.BufferGeometry(), count = 256;
  const pos = new T.BufferAttribute(new Float32Array(count*12),3);
  const col = new T.BufferAttribute(new Float32Array(count*16),4);
  const index = [];
  for (let k=0; k<count*4; k+=4) index.push(k,k+1,k+2,k,k+2,k+3);
  geo.setIndex(index);
  geo.setAttribute('position',pos.setUsage(T.DynamicDrawUsage));
  geo.setAttribute('color',col.setUsage(T.DynamicDrawUsage));
  const mat = new T.MeshBasicMaterial({vertexColors:true,transparent:true,side:T.DoubleSide,depthWrite:false});
  mat.forceSinglePass = true;
  const mesh = new T.Mesh(geo,mat);
  mesh.visible = mesh.frustumCulled = false;
  mesh.renderOrder = 4;
  scene.add(mesh); // warm.js visits hidden meshes too
  const earth = [.03,.006,.003], husk = [.29,.051,.003], amber = [1.1,.29,.012];
  const gold = [2.15,1.04,.05], glint = [3.4,2.77,1.02], dust = [1.2,.65,.31];
  // Each pair runs from the stubble to the overhanging tip, in metres relative to w.x.
  const back = [-3.23,.035, -2.44,.19, -1.65,.42, -.91,.76, -.43,1.07, .02,1.18, .41,1.09, .55,.74];
  const face = [-3.23,.02, -2.44,.02, -1.65,.02, -.91,.02, .28,.025, -.19,.41, .12,.74, .55,.74];
  const layers = [earth,husk,amber,gold,glint], seam = [0,.34,.6,.77,.88,1];
  const {sin,cos,PI} = Math;
  const seeds = new Float32Array(68*14);
  for (let i=0; i<68; i++) for (let j=0; j<14; j++) seeds[i*14+j] = rnd(i,j);
  const grain = (i,j) => seeds[i*14+j];
  let n;
  function point(x,y,z,c,a) {
    pos.setXYZ(n,x,y,z);
    col.setXYZW(n++,c[0],c[1],c[2],a);
  }
  function blade(x,y,z,dx,dy,w,c,a=1) {
    point(x-dx,y-dy,z,c,a);
    point(x-w*dy,y+w*dx,z,c,a);
    point(x+dx,y+dy,z,c,a);
    point(x+w*dy,y-w*dx,z,c,a);
  }
  function run(w) {
    const travel = X((w.x-w.from)*w.d), d = travel-X(104), left = X(w.reach)-travel;
    const grow = smooth(0,1,d), fall = 1-smooth(0,2,left), sink = smooth(0,.48,left);
    const height = (.79+.21*grow)*(1-.94*fall**2)*sink;
    const lip = Math.max(height,X(w.tall)*smooth(0,.27,left));
    const scatter = smooth(.18,.92,fall);
    const length = .62+.38*grow, beat = d*4.4;
    mesh.position.set(X(w.x),Y(floorAt(w.x)),0);
    mesh.scale.x = w.d;
    n = 0;
    for (let i=0; i<5; i++) {
      const z = i*.42-1.08, x = -length*(2.5+.8*grain(i,7));
      point(x,.10,z,earth,0);
      point(x,.10,z+.52,earth,0);
      point(.54,.10,z+.46,earth,.92*sink);
      point(.35,.10,z,earth,.92*sink);
    }
    for (let i=0; i<18; i++) {
      const u = (grain(i,6)+d*.29)%1, puff = sin(PI*u);
      blade(-u*2.97*length,.19+.28*puff*grain(i,1),-.7,.45+puff*.55,.08,.54,dust,.13*puff*sink);
    }
    for (let j=0; j<layers.length; j++) {
      for (let k=0; k<back.length-2; k+=2) {
        for (let corner=0; corner<4; corner++) {
          const i = corner<2 ? k : k+2;
          const h = seam[j+(corner===1 || corner===2 ? 1 : 0)];
          const ripple = .046*sin(beat-i)*h;
          const x = lerp(face[i],back[i],h)*(i<8 ? length : 1);
          const y = lerp(face[i+1],back[i+1]+ripple,h);
          point(x,.045+y*height,-.12+.27*h,layers[j],sink*(1-.83*scatter));
        }
      }
    }
    // Long split stems ride up the back and spill forward, shorter grains lift off.
    for (let i=0; i<68; i++) {
      const seed = grain(i,1), u = (grain(i,5)+d*(.33+.13*seed))%1;
      const tip = smooth(.7,1,u), edge = u**2*(3-2*u);
      const x = (-3+3.1*u)*length+scatter*(seed-.5), z = .21+.57*grain(i,3);
      const y = (.06+edge*edge*(1.05-.26*tip**3))*(.42+.63*seed);
      const angle = (.12+.64*sin(u*PI)-.67*tip+(grain(i,2)-.5)*.8)*height;
      const span = (.15+.3*grain(i,4))*sin(u*PI)**.35;
      const dx = span*cos(angle), dy = span*sin(angle);
      const c = seed<.39 ? husk : seed<.68 ? amber : seed<.92 ? gold : glint;
      blade(x,.08+y*height,z,dx,dy,.16,c,sink);
      if (i%6===0) {
        const ey = .08+y*height;
        blade(x+dx*.79,ey+dy*.79,z,.48*dx,.48*dy,.42,gold,sink);
        blade(x+dx,ey+dy,z,.63*dx,.63*dy,.09,glint,sink);
      }
    }
    // A few whole ears ride up through the cut stems.
    for (let i=0; i<3; i++) {
      const t = (i/3+d*.57)%1, a = sin(PI*t)*sink;
      const x = (-2.32+2.35*t)*length, y = .11+(.12+.86*t)*height;
      const dx = .39*a, dy = (.4-.33*t)*height*a;
      blade(x-dx,y-dy,.81,dx,dy,.11,gold,a);
      for (let j=0; j<5; j++) {
        const side = j%2 ? 1 : -1;
        blade(x+j*dx*.18,y+j*dy*.18,.82,.22*dx-side*.1*dy,.26*dy+side*.13*dx,.51,j%2 ? gold : glint,a);
      }
    }
    // Short, lit awns turn over the dark hollow. Keep their tips inside the hit width.
    for (let i=0; i<10; i++) {
      const u = (i*.1+d*.64)%1, flick = sin(PI*u);
      const x = .06+.37*u, y = 1.04-.37*u*u;
      blade(x,.04+y*lip,.43,.22*flick*(1-u),-.28*flick*u*lip,.38,i%2 ? glint : gold,sink);
    }
    for (let i=0; i<30; i++) {
      const u = (grain(i,3)+d*.53)%1, arc = sin(PI*u), seed = grain(i,4);
      const x = (-.27+u*(.85-3.1*seed))*length;
      const y = (1-u)*.84+arc*(.49+.39*grain(i,6));
      blade(x,.085+y*lip,1.2*seed,.12*arc,(.15-u*.32)*height,.41,i%3 ? gold : glint,arc*sink);
    }
    // Spill the back first. Each stalk comes to rest at a fixed spot in the
    // last two metres, while the finer straw still lifts over the live edge.
    if (left<2) for (let i=0; i<25; i++) {
      const seed = grain(i,13), drop = 1.94-.97*seed;
      const t = smooth(0,.84,drop-left);
      const x = .04-1.19*grain(i,11) - t*(drop-left-.36);
      const angle = .62*(1-t)+.18*(grain(i,9)-.5);
      const y = (.12+.83*(1-t))*sink;
      blade(x,y,.16+.83*seed,.48*cos(angle),.48*sin(angle),.13,i%3 ? amber : glint,t*sink);
    }
    // A few long stalks torn clear on the upstroke.
    if (d<5) for (let i=0; i<25; i++) {
      const u = clamp01(d/(2.4+2.6*grain(i,8))), arc = 4*u*(1-u), seed = grain(i,7);
      const x = -d+u*(seed*5-1)+grain(i,2)-.5;
      const y = (.28+.5*seed)*(1-u)+arc*(1+2.8*grain(i,3));
      blade(x,y,1.2,.32*cos(i+4*u),.3*sin(i+4*u),.24,i%2 ? glint : gold,1-smooth(.6,1,u));
    }
    // His snort blows the last husks clear of the dipping horn.
    if (boss.mode==='idle' && d>2.9 && d<7.2) {
      const muzzle = X((boss.x-w.x)*w.d)+4.48;
      for (let i=0; i<20; i++) {
        const u = clamp01((d-3.1-grain(i,5)*.8)/3.1), puff = sin(PI*u);
        const x = muzzle+u*(1.9+1.6*grain(i,3));
        if (i<9) blade(x,2.38-u*1.52+u*grain(i,1),1.3,.51*puff,.02,.69,dust,.25*puff);
        else blade(x+1.2,3.54+u*grain(i,1)*1.6-u*u*3.1,1,.21*puff,.23*cos(i+u*5),.3,gold,puff);
      }
    }
    geo.setDrawRange(0,n*1.5);
    pos.needsUpdate = col.needsUpdate = true;
  }
  return function() {
    mesh.visible = false;
    for (let i=0; i<waves.length; i++) {
      const w = waves[i];
      if (!w.chaff) continue;
      mesh.visible = true;
      run(w);
      break;
    }
  };
}
