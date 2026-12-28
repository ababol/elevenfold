import * as T from 'three';
import {X, rnd} from './kit.js';
import {M} from './models.js';

// Seconds either side of the downbeat. Local +Z points along the road.
const {sin, cos, min, max, abs, PI} = Math;
function ease(t, a, b) {
  const x = min(1, max(0, (t-a)/(b-a)));
  return x*x*(3-2*x);
}
const mix = (a,b,k) => a+(b-a)*k;

export function windPose(t, b, key, wings, legs) {
  const fill = ease(t,-.91,-.25);
  const shake = ease(t,-.8,-.4)*ease(t,-.25,-.36)*sin(t*47);
  const hit = ease(t,-.094,0), rest = ease(t,.024,.172);
  key.fill(0);
  key[0] = mix(.34+.12*fill,-.55+.34*rest,hit);
  key[1] = mix(-.31,.04-.075*rest,hit);
  key[3] = mix(-.42,.32,hit)*(1-rest);
  key[5] = mix(-.13-.1*fill,.03,hit);
  key[7] = mix(.04,.51+.33*rest,hit);
  key[8] = mix(-.13,-.11,hit);
  key[9] = mix(.28,-.32,hit);
  key[162] = .34*hit*(1-rest);
  key[11] = .08+.13*fill*(1-hit);
  key[12] = rest;
  key[13] = b.headY ?? 2.8;
  key[15] = .26+.32*hit*(1-rest);
  key[17] = -.56;
  key[18] = -.75;
  // Keep the near wrist clear of the page-turn bank during the stroke.
  key[23] = b.face;
  for (const l of legs) {
    key[l.i+2] = l.front ? .31-.56*hit : -.25;
    if (l.front) {
      key[l.i] = -.45*ease(t,-.015,.082)*(1-rest);
      key[l.i+1] = .16*(1-hit);
    }
  }
  for (const w of wings) {
    const i = w.b, near = w.s === -b.face;
    const beat = ease(t,-.084,0), rebound = ease(t,.045,.18);
    const snap = t > 0 ? sin(34*t)*Math.exp(-12*t) : 0;
    key[i] = mix(near ? 1.32 : 1.49, near ? 1.22-.30*rebound : 1.39-.3*rebound, beat);
    key[i+1] = mix(near ? -.15 : .54,near ? -1.6+2.05*rebound : .63-.22*rebound,beat);
    key[i+2] = mix((near ? .86 : 1.035)+.1*fill+.021*shake,near ? 1.53-1.64*rebound : 2.29-2.04*rebound,hit);
    key[i+3] = mix(near ? -.15 : .05,near ? -.63+.35*rebound : -.48+.2*rebound,beat);
    key[i+4] = mix(-.1,(near ? 1.51-1.52*rebound : .2-.21*rebound)-.08*snap,ease(t,-.083,0));
    key[i+8] = -.23;
    for (let j=0;j<7;j++) {
      const a = i+10+j*3;
      key[a] = .04*shake+.21*snap;
      key[a+1] = (.11-.03*j)*(1-hit)-.04*snap;
    }
  }
}

// Pull towards the breast, then a travelling kick and a damped return.
// TURN in pages.js means positive local flap alone moves the hem left.
export function silkWind(b,g) {
  if (b.phase !== 1) return 0;
  if (b.mode === 'gustWarn') return -b.face * (1.32-.28*g.i) * ease(b.t,1.15,.25)*ease(b.t,0,.085);
  if (b.mode !== 'idle') return 0;
  for (const w of waves) if (w.gust) {
    const age = (abs(w.x-w.from)-60)/265;
    const t = max(0,age-.045*g.i);
    return w.d * (mix(0, 2.85, ease(t,0,.14)) *
      cos(10*max(0,t-.14))*Math.exp(-4.4*max(0,t-.14)) + .56*ease(t,0,.2)*ease(t,1,.4));
  }
  return 0;
}

// A single stream of triangle strips for the silk, its gold selvedge,
// scraps and motes. Reserve all storage before the scene is warmed.
const ivory = new T.Color('#fffbdf'), gold = new T.Color('#ffb344');
const sky = new T.Color('#a5faff');
function stream(root) {
  const geo = new T.BufferGeometry(), count = 1024;
  const pos = new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage);
  const rgba = new T.BufferAttribute(new Float32Array(count*4),4).setUsage(T.DynamicDrawUsage);
  const ix = new T.BufferAttribute(new Uint16Array(count*3),1).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('position',pos);
  geo.setAttribute('color',rgba);
  geo.setIndex(ix);
  const mat = new T.MeshBasicMaterial({vertexColors:true,transparent:true,side:T.DoubleSide,
    forceSinglePass:true,depthWrite:false,depthTest:false,fog:false,
    blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,
    blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor});
  const m = new T.Mesh(geo,mat);
  m.frustumCulled = false;
  m.renderOrder = 8;
  root.add(m);
  let n=0, end=0;
  function point(x,y,z,c,a) {
    pos.setXYZ(n,x,y,z);
    rgba.setXYZW(n++,c.r,c.g,c.b,a);
  }
  function pair(first,x,y,z,dx,dy,dz,c,a,c2=c,a2=a) {
    if (!first) {
      ix.setXYZ(end,n-2,n-1,n);
      ix.setXYZ(end+3,n,n-1,n+1);
      end+=6;
    }
    point(x,y,z,c,a);
    point(x+dx,y+dy,z+dz,c2,a2);
  }
  function finish() {
    geo.setDrawRange(0,end);
    pos.needsUpdate = rgba.needsUpdate = ix.needsUpdate = true;
    n = end = 0;
  }
  return {pair,finish};
}

// The front is at local X=0. Three streamlines climb from the carpet,
// flatten at the crest and spill forward. The lower edge stays open.
function breaker(pair,run,left,origin=0,birth=1) {
  const grow=ease(run,0,1), fray=ease(left,3,0);
  const reach=2.1+1.32*grow;
  const lift=.27*fray, fade=1-.78*fray;
  const crest=1+.026*sin(2.4*run);
  for (let j=2;j>=0;j--) {
    const z=.26+j*.06, height=crest*(1-.238*j);
    const length=reach-.13*j;
    for (let i=0;i<=48;i++) {
      const u=min(1,i/32), lip=max(0,(i-32)/16), v=1-lip;
      const phase=11*u+4*lip-2.85*run-.43*j;
      const swell=.5+.5*cos(phase);
      // A low accelerating back joins a forward-breaking cubic. Its
      // highest point is over w.x and the tip stops inside the front edge.
      const x=-(length-.56)*(1-u)-.56*v*v*v+.016*v*v*lip
        +2.015*v*lip*lip+.48*lip**3-.12*j*lip;
      const y=.055+lift+height*(.84*u**2.5+.09*u*(1-u)*sin(phase)
        +lip*(1.68-2.66*lip+.52*lip*lip));
      const strength=fade*(.58+.42*swell)*ease(u,0,.42);
      const width=(.066+.107*u+.08*swell)*u*(1+.36*lip)*(1-lip**4);
      const c=j===0 && lip>.19 ? gold : j===1 ? sky : ivory;
      pair(!i,origin+x,y*birth,z,-width*lip,-width*(1-lip)*birth,0,
        c,strength*birth,c,strength*.85*birth);
    }
  }
}

export function makeWind(scene,W) {
  const root = new T.Group(), {pair,finish} = stream(root);
  const feather = new T.InstancedMesh(M.feather.solid[0],
    new T.MeshBasicMaterial({color:'#fff5cc',side:T.DoubleSide,fog:false}),12);
  const pose = new T.Object3D();
  feather.frustumCulled = false;
  root.add(feather);
  root.visible = false;
  scene.add(root);
  function scrap(i,x,y,z,a,size,alpha,edge=gold) {
    if (i%5===0 && feather.count<12) {
      pose.position.set(x,y,z);
      pose.rotation.set(.36*sin(a),a*.42,a+1.57);
      pose.scale.setScalar(size*3.6*alpha);
      pose.updateMatrix();
      feather.setMatrixAt(feather.count++,pose.matrix);
      return;
    }
    const dx=size*cos(a), dy=size*sin(a), tilt=.31*cos(a*1.7);
    for (let j=0;j<=4;j++) {
      const u=j/4-.5, v=tilt+.17*sin(j*1.2+a);
      pair(!j,x+dx*u-dy*v,y+dy*u+dx*v,z+size*u,
        dy*tilt*2,-dx*tilt*2,size*.31,
        j%2 ? ivory : i%2 ? edge : sky,alpha);
    }
  }
  function gather(t) {
    const breath = min(t,.96), shut = ease(t,1.105,1.2);
    for(let i=0;i<80;i++) {
      const u=(rnd(i,1)+breath*breath*.69)%1, a=8*u+i;
      const alpha=ease(u,0,.16)*ease(u,1,.85)*ease(t,0,.25)*(1-shut);
      const x=2.2+(1-u)*(8+9*rnd(i,3));
      const y=mix(.22+6*rnd(i,4),4.3,u)+.49*sin(a);
      const z=1.6+cos(a);
      if (i<23) scrap(i,x,y,z,a,.23+.34*rnd(i),alpha);
      else {
        const len=.13+.63*rnd(i,6);
        pair(true,x,y,z,0,.09,0,i%3 ? ivory : gold,alpha);
        pair(false,x+len,y-.09*cos(a),z,0,.018,0,sky,0);
      }
    }
  }
  function blow(w) {
    const run=X(abs(w.x-w.from)-60);
    let left=X(w.reach-60)-run;
    // A standing wall can end a leftward gust before its full range.
    if (w.d<0) for(const wall of town.walls) {
      if(wall.hp>0 && wall.x<w.x) left=min(left,X(w.x-wall.x-24));
    }
    const breakUp=ease(left,3,0);
    breaker(pair,run,left);
    // Each scrap crosses the lip once, stalls and falls into the wake.
    for(let i=0;i<7;i++) {
      const u=(rnd(i,4)+run*.26)%1;
      const x=.21-3.15*u*u;
      const y=.9+.71*sin(PI*u)-.8*u;
      const z=1.12-2*rnd(i,7), alpha=ease(u,1,.54)*ease(u,0,.15)*(1-breakUp);
      scrap(i,x,y+.22*rnd(i)*sin(PI*u),z,.46*sin(i+6*u)-u,.26+.15*rnd(i,6),alpha,sky);
    }
    if (breakUp>0) for(let j=0;j<12;j++) {
      const t=ease(left,3-rnd(j),0), a=rnd(j,9)*6;
      scrap(j,-t*(1+3*rnd(j,1)),.51*(1-t)+sin(PI*t)*(1.2+rnd(j,5)),
        1.1*cos(a),a+5*t,.28+.37*rnd(j,2),sin(PI*t)**.5,sky);
    }
    // The amber tongues in the hall lamps flatten briefly downwind.
    for (let i=0;i<W.lamps.length;i++) {
      const lamp = W.lamps[i], x = (lamp[0]-X(w.x))*w.d;
      if (x>1 || x< -5) continue;
      const gust=ease(x,1,-1)*ease(x,-5,-1);
      for (let j=0;j<3;j++) {
        const y=lamp[1]+.28*j, z=lamp[2]+.4;
        pair(true,x,y,z,0,.24,0,ivory,.58*gust);
        pair(false,x+.7*gust,y+.12,z,0,.13,0,gold,.78*gust);
        pair(false,x+1.68*gust,y+.29+.19*sin(run*5+j),z,0,0,0,gold,0);
      }
    }
    // A second, slower eddy picks up loose scraps beside the reader's feet.
    const gap=X(w.d*(w.x-p.x));
    for(let j=0;j<9;j++) {
      const u=(gap+1-2*rnd(j))/6;
      if(u<=0 || u>=1) continue;
      const h=sin(PI*u);
      scrap(j,-gap+3*u+.8*cos(j),.13+h*(.62+1.21*rnd(j,4)),1.6,
        j+u*7,.28+.16*rnd(j),h,sky);
    }
  }
  return function wind(b,w) {
    root.visible = b.phase===1 && b.mode!=='fallen' && (!!w || b.mode==='gustWarn');
    if (!root.visible) return;
    root.position.x = X(w ? w.x : b.x);
    root.scale.x = w ? w.d : b.face;
    feather.count = 0;
    if (w) blow(w);
    else {
      gather(TUNE.boss.gustWarn-b.t);
      // Compress the first fold against the road as the palms land.
      if (b.t<.033) breaker(pair,0,3,3,ease(b.t,.033,0));
    }
    feather.visible = feather.count>0;
    feather.instanceMatrix.needsUpdate = true;
    finish();
  };
}
