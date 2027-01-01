// What only level 2 has in its picture: its land and monsters (Astra's single models), Old Barley and the Great Threshing, the red zones, the canal and the round wall of the castle around it all.
// core/view/view.js calls createLevel once and then these functions for every picture (see README.md).
import {today,margin} from './field.js';
import * as T from 'three';
import {S, X, Y, rnd, clamp01, lerp, smooth} from './kit.js';
import {FINE} from './mat.js';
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
  const air = new T.Color('#84a8cf');
  let daylight = 0;
  const chaff = makeChaff(scene), zones = makeZones(scene), fight = makeThreshing({scene, halo: o.halo, W, land, fixed: new Set([sky3.mesh, W.vault.group, W.motes, W.shafts, W.far, W.woods]), sun, sky, sky3, screen, camera, lights: () => o.lights}); W.keeps = fight.keeps;
  W.mirror = (renderer, c) => { c.updateMatrixWorld(); return W.canal.mesh.visible && W.canal.mirror(renderer, scene, c); };
  // Follow the light on the town. The red disc appears earlier.
  const moonLight = {value: 0};
  W.fieldAir?.(screen.last.uniforms, moonLight);
  // Keep the sky on its own exposure. Use the existing depth sample and
  // give sunlit gold a softer shoulder than the pale plaster and sails.
  const pass = screen.last, midtones = {value: 0};
  pass.uniforms.uPlainDay = o.shared.uPlainDay;
  pass.uniforms.uMidtones = midtones;
  const path = new T.Vector4();
  pass.uniforms.uPath = {value: path};
  const across = new T.Vector2();
  pass.uniforms.uAcross = {value: across};
  pass.uniforms.uStreetL = o.shared.uTownL;
  pass.uniforms.uStreetR = o.shared.uTownR;
  pass.fragmentShader = 'uniform float uPlainDay,uMidtones,uStreetL,uStreetR; uniform vec2 uAcross; uniform vec4 uPath;\n' + pass.fragmentShader
    .replace('c=mix(c*12.92', `
      if(uPlainDay>0.){
        // Calmer paint and straw under the open sky: sun-bleached, never grey.
        // The sky behind and the disc keep their own colour.
        float away=lin(texture2D(depth,v).r);
        float near=uPlainDay*(1.-smoothstep(90.,170.,away));
        // Wheat, stubble and the boards of the road keep their full gold.
        float beside=away-uPath.w;
        float up=uPath.x+away*(uPath.y+uPath.z*(v.y-.5));
        float along=uAcross.x+(v.x-.5)*uAcross.y*away;
        float street=smoothstep(uStreetL-1.,uStreetL,along)*(1.-smoothstep(uStreetR,uStreetR+1.,along));
        float boards=1.-smoothstep(.02,.10,up);
        // The tall wheat stands up to 2.2 m, also on the road itself inside the crossings.
        float wild=max(max(step(35.,along)*step(along,55.),step(61.,along)*step(along,86.)),max(step(139.,along)*step(along,164.),step(187.,along)*step(along,207.)));
        float straws=beside>0. ? (1.-street)*(1.-smoothstep(2.2,2.7,up)) : 1.-smoothstep(1.9,2.3,up);
        near*=1.-mix(mix(boards,straws,wild),straws,smoothstep(1.85,2.05,abs(beside)))*smoothstep(-.6,-.5,up)*.95;
        float grey=dot(c,vec3(.2126,.7152,.0722));
        float red=smoothstep(.10,.42,c.r-c.g)*smoothstep(-.02,.06,.09-abs(c.g-c.b));
        float straw=smoothstep(.06,.30,c.g-c.b)*smoothstep(.10,.34,c.r-c.b);
        c=mix(c,vec3(grey)*vec3(1.05,1.,.93),near*(.15+.15*red+.12*straw));
        c*=1.+near*.09*(1.-smoothstep(.45,.85,grey));
      }
      if(uPlainDay>0. && uMidtones>0.){
        float distanceZ=lin(texture2D(depth,v).r);
        float land=uPlainDay*(1.-smoothstep(70.,165.,distanceZ));
        float peak=max(c.r,max(c.g,c.b));
        float gold=smoothstep(.08,.34,c.g-c.b)*smoothstep(.10,.36,c.r-c.b);
        float light=dot(c,vec3(.2126,.7152,.0722));
        float shadeLift=1.-smoothstep(.01,.072,light);
        float gain=mix(uMidtones*(1.-smoothstep(.25,.85,peak)),.76+.89*uMidtones,shadeLift);
        // Bounce off the boards and the foot of the wall. Keep the deeper
        // folds above the path distinct from the wood behind them.
        float z=distanceZ-uPath.w;
        float h=uPath.x+distanceZ*(uPath.y+uPath.z*(v.y-.5));
        float low=1.-smoothstep(.05,1.55,h);
        float front=1.-smoothstep(1.05,2.1,abs(z));
        float bounce=low*smoothstep(-2.,-.8,z)*(1.-smoothstep(6.,12.,z));
        float yard=bounce*smoothstep(.9,2.2,z);
        gain+=(.2*bounce+.27*yard)*smoothstep(.04,.18,peak)*(1.-smoothstep(.35,.91,peak));
        float nearKey=front*smoothstep(.04,.20,h);
        gain=mix(gain,mix(-.42,.09,smoothstep(.11,.38,light)),nearKey);
        gain-=.105*(1.-low)*smoothstep(.06,.16,light)*(1.-smoothstep(.2,.48,light));
        c*=1.+land*(gain-.022*smoothstep(.65,1.,peak)-.17*gold);
        c.g*=1.-.075*land*gold;
        // Skylight on the open yard separates silhouettes without clipping the red channel.
        c+=land*yard*smoothstep(.11,.47,light)*max(vec3(.81,.69,.52)-c,0.)*vec3(.31,.42,.29);
      }
      $&`);
  // The town fade moves several metres past the road. Use the actual camera
  // distance for the light on either side of the road, even as the lens widens.
  if (FINE) {
    // The shafts add RGB only. Their transparent margins must leave the
    // screen's lamp mask (destination alpha) untouched.
    Object.assign(W.shafts.material, {
      blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneFactor,
      blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor
    });
    screen.last.uniforms.townL = o.shared.uTownL;
    screen.last.uniforms.townR = o.shared.uTownR;
    screen.last.uniforms.plainRed = o.shared.uBlood;
    screen.last.fragmentShader = 'uniform float townL, townR, plainRed;\n' + screen.last.fragmentShader;
  }
  // The strength of the sun rays (W.shafts) at each hour: day, evening, night.
  const RAYS = [1.3, 2.2, 1], rays = new T.Color();
  W.shafts.material.uniforms.uSunCol = {value: rays};
  let bull = null, sails = null; const body = () => { const g = barley(); scene.add(g.root); return g; };
  return {
    staged() {
      // A little more of the original sky light reaches the most distant props.
      if (W.fieldAir) screen.last.uniforms.apart_.value.y *= 1 + .046 * (1 - sky3.u.night.value);
      across.set(camera.position.x, 2 / camera.projectionMatrix.elements[0]);
      const e = camera.matrixWorld.elements;
      path.set(camera.position.y, -e[9], 2 * e[5] / camera.projectionMatrix.elements[5], camera.position.z);
    },
    hour(n) {
      // Hand the sky back before the evening palette starts at .85.
      // On an early change of hour, follow the game's gradual light change.
      if (clock.part === 'day') {
        const crossing = clock.t / (TUNE.day + TUNE.dusk);
        daylight = 1 - smooth(.80, .85, crossing);
        midtones.value = 0;
      }
      const u = sky3.u;
      const day = o.shared.uPlainDay.value = daylight * (1 - smooth(0, 1, clock.light)) * u.daySun.value.z;
      if (!day) return;
      // The town keeps its own light and air by day. Only around noon, when the sun
      // stands high, the direct beam eases so that straw and plaster don't burn out.
      const noon = smooth(.12, .55, Math.sin(Math.PI * (clock.part === 'day' ? clock.t : clock.part === 'dusk' ? TUNE.day + clock.t : TUNE.day + TUNE.dusk) / (TUNE.day + TUNE.dusk)));
      n.strength *= 1 - .30 * day * noon;
      u.daySunGlow.value.multiplyScalar(1 - .37 * day);
    },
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
    late(dt, now) { fight.late(dt, now); W.tracks?.(dt,o.actors); },
    flat: () => stage.on, // phones: the whole plain turns round the boss, so a stored picture of it (core/view/backdrop.js) showed mills and trees twice. Drawn directly it is about a fifth more triangles
    depth: stairDepth, eye: () => ({aside: stage.on}), behind: () => fight.figures[2]?.root.visible ? 28 : 0 /* the giant walks 6 to 18 metres behind the road */, deep: () => boss.mode === 'burst' ? 34 * smooth(0, 1.65, boss.t) : stage.on ? 34 : 0,
    near: () => boss.phase === 3 ? {x0: boss.x - 300, x1: boss.x + 300, y0: boss.y - 285, y1: boss.y} : {x0: boss.x - 130, x1: boss.x + 130, y0: boss.y - 175, y1: boss.y}, // on a phone: the ox with its horns; the giant with fist and scythe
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
    sky(n, L) {
      moonLight.value = n.red || 0;
      rays.copy(n.sun).multiplyScalar(n.strength * .3 * lerp(lerp(RAYS[0], RAYS[1], clamp01(L)), RAYS[2], clamp01(L - 1)));
      W.around(camera, n, clamp01((focus.x - X(START)) / X(WORLD.max - START)));
      W.day?.(L);
      for (const k in CANAL) mixed(W.canal.uniforms[k].value, CANAL[k], L);
    },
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
  // The cut, opaque breaker and loose debris all use this one warmed buffer.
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
  const earth = [.014,.005,.002], root = [.088,.023,.006], soil = [.032,.009,.003];
  const gold = [1.32,.52,.064], glint = [3.1,2.77,1.97], dust = [.28,.14,.069];
  // Sections from the tail through the overhang. Each has an underside, an
  // outside and the inner edge of the white straw. The face doubles back
  // under the lip, leaving air in front of the nearly black cut.
  const profile = [
    -3.32,0,  -3.32,.08, -3.32,.05,
    -2.72,0,  -2.71,.19, -2.71,.12,
    -2.18,0,  -2.16,.33, -2.14,.20,
    -1.72,0,  -1.73,.54, -1.64,.34,
    -1.27,0,  -1.36,.81, -1.23,.56,
    -.70,0,   -1.01,1.04,-.87,.80,
    -.09,0,   -.66,1.2,  -.56,.94,
    -.49,.17, -.32,1.235, -.29,1.01,
    -.72,.42, -.02,1.23, -.05,1.01,
    -.62,.64,  .26,1.18,  .16,.96,
    -.34,.80,  .47,1.03,  .36,.89,
     .08,.87,  .54,.82,   .54,.82,
     .54,.82,  .54,.82,   .54,.82
  ];
  const {sin,cos,PI} = Math;
  const seeds = new Float32Array(68*14);
  for (let i=0; i<68; i++) for (let j=0; j<14; j++) seeds[i*14+j] = rnd(i,j);
  const grain = (i,j) => seeds[i*14+j];
  let n;
  function point(x,y,z,c,a=1) {
    pos.setXYZ(n,x,y,z);
    col.setXYZW(n++,c[0],c[1],c[2],a);
  }
  function blade(x,y,z,dx,dy,w,c,a=1) {
    point(x-dx,y-dy,z,c,a);
    point(x-w*dy,y+w*dx,z,c,a);
    point(x+dx,y+dy,z,c,a);
    point(x+w*dy,y-w*dx,z,c,a);
  }

  // The cut stays in road space. Distance since the blade passed determines
  // the age of each clod, including the last ones after the front has gone.
  function track(d,elapsed) {
    const speed = X(TUNE.boss.waveSpeed);
    const first = Math.max(-4,Math.floor((d+speed*(elapsed-.6))/.4));
    for (let i=first; i*.4<d; i++) {
      const k = i+4, x = i*.4-d, end = Math.min(0,x+.4);
      const a = 1-smooth(.26,.6,elapsed-x/speed);
      const b = 1-smooth(.26,.6,elapsed-end/speed);
      const width = .42+.58*a;
      const lo = -(.83+.56*grain(k,1))*width, hi = (.69+.84*grain(k,2))*width;
      point(x,.105,lo,soil,a);
      point(x,.105,hi,earth,a);
      point(end,.105,hi+.09,earth,b);
      point(end,.105,lo-.08,soil,b);
      blade(x+.11,.13,hi,.34,.12,.68,earth,.95*a);
      blade(x,.14,-.38,.38,.07,.63,root,.85*a);
      if (i%2===0) blade(x-.1,.21,hi-.12,.31,.078,.16,grain(k,3)<.38 ? gold : dust,.84*a);
    }
  }

  // Face, warm cut, straw and a ridge of dark dirt just above the straw.
  const coats = [earth,root,gold,glint,soil];
  function breaker(d,length,h,fall) {
    // Large, separated silhouettes above the white line. No rotation.
    for (let i=0; i<9; i++) {
      const u = (i/9+d*.61)%1, a = sin(PI*u)*(1-fall);
      const x = .17-u*(1.12+grain(i,3)*1.41);
      const y = (1.14+.59*4*u*(1-u)-.36*u+grain(i,2)*.025)*h;
      const span = a*(.146+.084*grain(i,7));
      if (i%3) {
        blade(x,y,.23,span,.06*a,.78,earth);
        blade(x-.025*a,y+.05*a,.24,.72*span,.04*a,.5,dust);
      } else {
        blade(x-.22*a,y-.09*a,.2,.54*a,.205*a,.22,earth);
        blade(x-.22*a,y-.09*a,.2,.51*a,.195*a,.095,gold);
        for (let j=0; j<5; j++) {
          blade(x+.07*j*a,y+.028*j*a,.21,.106*a,(j%2 ? .11 : -.044)*a,.72,j%2 ? gold : glint);
        }
      }
    }
    for (let j=0; j<5; j++) {
      for (let k=0; k<profile.length-6; k+=6) {
        for (let corner=0; corner<4; corner++) {
          const i = corner<2 ? k : k+6, layer = j+(corner===1 || corner===2 ? 1 : 0);
          const outer = layer>=4;
          const u = layer===0 ? 0 : layer===1 ? .54 : layer===2 ? .82 : 1;
          const ripple = .027*sin(d*4.3+i*.14);
          const x = outer ? profile[i+2] : lerp(profile[i],profile[i+4],u);
          let y = outer ? profile[i+3] : lerp(profile[i+1],profile[i+5],u);
          if (layer===5) y += (.16+.063*grain(i/6,1))*sin(PI*i/(profile.length-6));
          // Let the back fold down into the track before the live edge breaks.
          const buckle = 1-fall*clamp01((.27-x)*1.24);
          point(x<0 ? x*length : x,.035+(y+ripple*u)*h*buckle,0,coats[j]);
        }
      }
    }
    // Frayed, two-tone roots on the flank, and short shocks of wheat
    // combed along the lip. Keep the centre of the white band intact.
    for (let i=0; i<10; i++) {
      const t = (grain(i,1)+d*.42)%1, a = sin(PI*t)*(1-fall);
      const x = (-2.96+2.17*t)*length, y = (.08+.51*t*t)*h;
      const dx = a*(.22+.25*grain(i,2)), dy = t*dx*.67;
      blade(x,y,.23,dx,dy,.31,root);
      blade(x-.06*a,y+.04*a,.24,.78*dx,.83*dy,.12,i%3 ? dust : gold);
    }
    for (let i=0; i<8; i++) {
      const t = (grain(i,2)+d*.46)%1, a = sin(PI*t)*(1-fall);
      const x = (-2.85+2.51*t)*length, y = (.2+.94*t*t)*h;
      blade(x,y,.41,.38*a,.26*t*a,.11,i%2 ? glint : gold);
    }
    // Broken roots below the white edge, with the loose ends trailing.
    for (let i=0; i<16; i++) {
      const u = (grain(i,4)+d*.37)%1, a = sin(PI*u);
      const y = (.06+.64*u**2)*grain(i,3)*h*(1-fall);
      blade((-3.05+2.32*u)*length,.08+y,.1,.39*a,.18*u*a*h,.16,i%6 ? root : dust,a);
    }
  }

  function run(w,d) {
    const left = X(w.reach-104)-d, grow = smooth(0,1,d);
    const fall = 1-smooth(0,2,left), sink = smooth(0,.48,left);
    const height = lerp(.73,1,grow)*(1-.29*fall**3);
    // Spill the back first. Each stalk comes to rest at a fixed spot in the
    // last two metres, while the finer straw still lifts over the live edge.
    if (left<2) for (let i=0; i<25; i++) {
      const seed = grain(i,13), drop = 1.94-.97*seed;
      const t = smooth(0,.84,drop-left);
      const x = -.08-1.19*grain(i,11) - t*(drop-left-.36);
      const angle = .62*(1-t)+.18*(grain(i,9)-.5);
      const y = (.12+.83*(1-t))*sink;
      blade(x,y,.16+.83*seed,.48*cos(angle),.48*sin(angle),i%3 ? .32 : .15,i%3 ? soil : glint,t*sink);
    }
    // A few long stalks torn clear on the upstroke.
    if (d<5) for (let i=0; i<25; i++) {
      const u = clamp01(d/(2.4+2.6*grain(i,8))), arc = 4*u*(1-u), seed = grain(i,7);
      const x = -d+u*(seed*2.7-.64)+grain(i,2)*.62-.42;
      const y = (.28+.5*seed)*(1-u)+arc*(.55+.81*grain(i,3));
      blade(x,y,1.2,.32*cos(i+4*u),.3*sin(i+4*u),.24,i%3 ? earth : glint,1-smooth(.6,1,u));
    }
    breaker(d,.57+.43*grow,height,fall);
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
  }
  let owner, lastWave, lastTime, distance;
  return function() {
    mesh.visible = false;
    n = 0;
    for (let i=0; i<waves.length; i++) {
      const w = waves[i];
      if (!w.chaff) continue;
      owner = boss;
      lastWave = w;
      lastTime = now;
      distance = X((w.x-w.from)*w.d-104);
      mesh.position.set(X(w.x),Y(floorAt(w.x)),0);
      mesh.scale.x = w.d;
      track(distance,0);
      run(w,distance);
      break;
    }
    if (!n) {
      if (!lastWave || owner!==boss || boss.phase!==1 || boss.mode==='roam' ||
          boss.mode==='fallen' || now<lastTime) {
        lastWave = null;
        return;
      }
      // Simulation may have advanced several ticks since the last picture.
      // Clip to the actual stop (including an early collision with a wall).
      const stop = Math.min(lastWave.reach,(lastWave.x-lastWave.from)*lastWave.d);
      const end = X(stop-104);
      mesh.position.x = X(lastWave.from+stop*lastWave.d);
      const age = now-lastTime-(end-distance)/X(TUNE.boss.waveSpeed);
      if (age>=.6) { lastWave = null; return; }
      track(end,Math.max(0,age));
    }
    mesh.visible = n>0;
    geo.setDrawRange(0,n*1.5);
    pos.needsUpdate = col.needsUpdate = true;
  };
}
