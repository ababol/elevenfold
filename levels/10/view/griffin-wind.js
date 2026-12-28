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
  key[0] = mix(.34+.12*fill,-.47+.26*rest,hit);
  key[1] = mix(-.31,.04-.075*rest,hit);
  key[3] = mix(-.42,.22,hit)*(1-rest);
  key[5] = mix(-.13-.1*fill,.03,hit);
  key[7] = mix(.04,.51+.33*rest,hit);
  key[8] = mix(-.13,-.11,hit);
  key[9] = mix(.28,-.32,hit);
  key[162] = .34*hit*(1-rest);
  key[11] = .08+.13*fill*(1-hit);
  key[12] = rest;
  key[13] = b.headY ?? 2.8;
  key[15] = .26;
  key[17] = -.56;
  key[18] = -.75;
  key[23] = b.face*(1-2*hit);
  for (const l of legs) {
    key[l.i+2] = l.front ? .31-.56*hit : -.25;
    if (l.front) {
      key[l.i] = -.29*ease(t,-.015,.082)*(1-rest);
      key[l.i+1] = .16*(1-hit);
    }
  }
  for (const w of wings) {
    const i = w.b, near = w.s === -b.face;
    const beat = ease(t,-.084,0), rebound = ease(t,.04,.176);
    const snap = t > 0 ? sin(34*t)*Math.exp(-12*t) : 0;
    key[i] = mix(near ? 1.32 : 1.49, .43+.28*rebound, beat);
    key[i+1] = mix(near ? -.15 : .54,-1.23+1.54*rebound,beat);
    key[i+2] = mix((near ? .86 : 1.035)+.1*fill+.021*shake,.23-.13*rebound,hit);
    key[i+3] = mix(near ? -.15 : .05,-.18,beat);
    key[i+4] = mix(-.1,-.53-.47*snap+.6*rebound,ease(t,-.06,.017));
    key[i+8] = -.23;
    for (let j=0;j<7;j++) {
      const a = i+10+j*3;
      key[a] = .04*shake+.21*snap;
      key[a+1] = (.11-.03*j)*(1-hit)-.41*snap;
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
const sky = new T.Color('#a5faff'), shade = new T.Color('#3477a6');
function stream(root) {
  const geo = new T.BufferGeometry(), count = 4096;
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

// A sheet rolls over the top towards +X. Its near cut end winds into a
// spiral. Keep the opaque part over the 22 by 20 px contact patch.
function scroll(pair,run,left) {
  const grow = ease(run,0,1), fray = ease(left,3,0);
  const height = 1.16 + .04*sin(run*3);
  const turn = run*1.95, depth = 1.48*(.36+.64*grow);
  for (let j=0;j<20;j++) {
    const z = j/10-1, rim = j===19 || j===0;
    const lace = sin(z*10+turn);
    const alpha = (rim ? .79 : .45)*(1-fray*.86);
    for (let i=0;i<=28;i++) {
      const u=i/28, a=PI*(1.02-1.56*u)+.14*lace;
      const r=.55+.05*sin(3*a+turn+z*2);
      const x=r*cos(a), y=height*(.51+.48*sin(a));
      const lit = .5+.5*cos(3*a+turn-z*2);
      pair(i===0,x,y+fray*.28,z*depth,0,0,depth*.102,
        rim ? gold : lit>.73 ? ivory : u>.55 ? sky : shade,
        alpha*ease(u,0,.32)*(.44+.56*lit));
    }
  }
  for (let k=0;k<3;k++) {
    for(let i=0;i<=56;i++) {
      const u=i/56, a=PI*(1.03-2.85*u)-.18*sin(turn);
      const r=.64-.54*u*u-.055*k+.033*sin(2*a+turn);
      const width=(k===0?.092:.125)*(1-u*.77);
      const x=r*cos(a), y=.59+r*sin(a);
      pair(!i,x,y+fray*.28,depth,-width*cos(a),-width*sin(a),0,
        k===0 ? gold : k===1 ? ivory : sky,(1-.64*fray)*ease(u,0,.22));
    }
  }
  // Trailing threads skim the carpet and vanish where the beat started.
  for(let j=0;j<7;j++) {
    const reach=min(run+1,4.5+3*rnd(j));
    for(let i=0;i<=24;i++) {
      const u=i/24, a=turn*.6+6*u+j, x=-.23-u*reach;
      const y=.18+.074*cos(a)+(.67*rnd(j,9)+.17*sin(a))*(1-u)**5;
      pair(!i,x,y,1.3*cos(j),0,(.052+.085*(1-u)**5)*(1-u),0,
        j%3===0 ? gold : sky,.48*(1-u)*(1-fray));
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
  function scrap(i,x,y,z,a,size,alpha) {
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
        j%2 ? ivory : i%2 ? gold : sky,alpha);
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
  // Sweeping pinions leave a fan of silk-thin wakes which converge
  // on the rolling edge. In the warning the origin is still the breast.
  function stroke(t,offset) {
    if(t<-.073 || t>.18) return;
    const sweep=ease(t,-.073,.012), fade=ease(t,.18,.018);
    for(let j=0;j<8;j++) {
      for(let i=0;i<=16;i++) {
        const u=i/16, k=u*sweep, spread=.28*j;
        const x=3.12-(3.5+spread)*(1-k)**1.55;
        const y=.32+.098*j+(3.4+.12*j)*(1-k)**2*fade;
        const a=sin(PI*u)*fade*sweep;
        pair(!i,x-offset,y,1.15+.16*j,0,(.07+.11*u)*a,0,
          j%3===0 ? gold : ivory,.84*a);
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
    stroke(run/13.25,3+run);
    scroll(pair,run,left);
    // Shed the upper layers first. Loose leaves slow, rise, then drop
    // behind the lip, which stays visible until the last live frame.
    for(let i=0;i<38;i++) {
      const u=(rnd(i,4)+run*.22)%1, a=7*i-run*2.15;
      const r=.36+.31*rnd(i);
      const x=r*cos(a)-u*u*(i<15 ? 2 : 5)-breakUp*u*2;
      const y=max(.08,.58+r*sin(a)+breakUp*(1.3*sin(PI*breakUp)-.49));
      const z=1.68-3*rnd(i,7), alpha=ease(u,1,.5)*ease(u,0,.12)*(1-breakUp);
      if (i<15) scrap(i,x,y,z,a,.2+.24*rnd(i,6),alpha);
      else {
        pair(true,x,y,z,0,.1,0,gold,alpha);
        pair(false,x-.32,y+.05*sin(a),z,0,.03,0,ivory,0);
      }
    }
    if (breakUp>0) for(let j=0;j<12;j++) {
      const t=ease(left,3-rnd(j),0), a=rnd(j,9)*6;
      scrap(j,-t*(1+3*rnd(j,1)),.51*(1-t)+sin(PI*t)*(1.2+rnd(j,5)),
        1.1*cos(a),a+5*t,.28+.37*rnd(j,2),sin(PI*t)**.5);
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
        j+u*7,.28+.16*rnd(j),h);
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
      stroke(-b.t,0);
    }
    feather.visible = feather.count>0;
    feather.instanceMatrix.needsUpdate = true;
    finish();
  };
}
