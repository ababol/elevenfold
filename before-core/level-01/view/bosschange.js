// Both houses are already posed. Work in bind space so skinning, ink and
// shadows all get the same silhouette. The clock can run backwards or jump.
import * as T from 'three';
const sat = x => Math.max(0, Math.min(1, x));
const smooth = t => t * t * (3 - 2 * t);
const ease = (x, a, b) => smooth(sat((x - a) / (b - a)));
const bloom = t => smooth(t) + 5.72 * t ** 3 * (1 - t) ** 2;
const cache = new WeakMap();

// Weld the copies at hard edges. A coarser weld joins the opposite petals
// at the back of the head, which must be able to turn independently.
function pieces(f, geometry) {
  if (cache.has(geometry)) return cache.get(geometry);
  const {position: at, _kj: kj} = geometry.attributes, h = at.array.slice(), n = at.count;
  const parent = new Int32Array(n), first = new Map(), index = geometry.index.array;
  function root(i) {
    while (i !== parent[i]) i = parent[i] = parent[parent[i]];
    return i;
  }
  for (let i = 0; i < n; i++) {
    const p = i * 3, key = h[p] * 731.17 + h[p+1] * 29.37 + h[p+2] + kj.getY(i) * 21113;
    let j = first.get(key);
    if (j === undefined) first.set(key, j = i);
    parent[i] = j;
  }
  for (let i = 0; i < index.length; i += 3) {
    const a = root(index[i]);
    parent[root(index[i+1])] = a;
    parent[root(index[i+2])] = a;
  }
  const groups = new Map();
  for (let i = 0; i < n; i++) {
    const r = root(i);
    let list = groups.get(r);
    if (!list) groups.set(r, list = []);
    list.push(i * 3);
  }
  const list = [];
  for (const offsets of groups.values()) {
    let l = 99, r = -99, b = 99, t = -99, back = 99, front = -99;
    for (const p of offsets) {
      l = Math.min(l,h[p]); r = Math.max(r,h[p]);
      b = Math.min(b,h[p+1]); t = Math.max(t,h[p+1]);
      back = Math.min(back,h[p+2]); front = Math.max(front,h[p+2]);
    }
    const i = offsets[0]/3, j = f.joints[kj.getY(i)].name;
    list.push({j, kind: kj.getX(i), offsets: Int32Array.from(offsets), l,r,b,t,back,front,
      x:(l+r)/2, y:(b+t)/2, z:(back+front)/2, seed: (list.length * .618034) % 1, last : 1});
  }
  const set = {at,h,list};
  cache.set(geometry,set);
  return set;
}

// Project each vertex onto a polyline through the centres of the rings.
// Behind the growing tip the stem stays put. Ahead of it all rings meet
// at one moving point, even when the path doubles back over the roof.
function trace(q,h,path) {
  const d = new Float32Array(q.offsets.length);
  for (let i = 0; i < d.length; i++) {
    const p = q.offsets[i];
    let best = Infinity;
    for (let j = 0; j < path.length-3; j += 3) {
      const x = h[p]-path[j], y = h[p+1]-path[j+1], z = h[p+2]-path[j+2];
      const u = path[j+3]-path[j], v = path[j+4]-path[j+1], w = path[j+5]-path[j+2];
      const a = sat((x*u+y*v+z*w)/(u*u+v*v+w*w));
      const dist = (x-a*u)**2 + (y-a*v)**2 + (z-a*w)**2;
      if (dist < best) { best = dist; d[i] = j/3 + a; }
    }
  }
  q.path = path; q.distance = d;
}
function grow(q,h,a,s) {
  const path = q.path, n = path.length/3-1, lead = s*(n+1.6), tip = Math.min(n,lead);
  const j = Math.min(n-1,Math.floor(tip))*3, f = tip-j/3;
  const x = path[j]+(path[j+3]-path[j])*f, y = path[j+1]+(path[j+4]-path[j+1])*f, z = path[j+2]+(path[j+5]-path[j+2])*f;
  for (let i = 0; i < q.offsets.length; i++) {
    const p = q.offsets[i], width = smooth(sat((lead-q.distance[i])/1.6));
    a[p] = x+(h[p]-x)*width; a[p+1] = y+(h[p+1]-y)*width; a[p+2] = z+(h[p+2]-z)*width;
  }
}
function stem(q,h) {
  const {j,x,t,offsets} = q, side = Math.sign(x), path = [];
  if (j === 'body') {
    if (q.b>10) {
      // The two locks share a root. Lead them around the parapet before
      // letting the flowers hang over its edge.
      return trace(q,h,[-2.31,13.63,-3.48, -3.43,12.85,-3.38, -4.84,11.86,-3.15,
        -6.4,11.43,-2.12, -6.4,11.33,.45, -6.4,11.62,2.14, -5.38,11.43,2.94, -4.92,10.64,3.13]);
    }
    if (t > 13) path.push(.49,4.15,1.54, 1.21,6.18,1.96, 2.55,7.21,2.24, 4.39,7.96,2.41, 5.82,9.16,2.51, 7.36,9.91,1.86,
      8.23,10.42,.45, 8.36,10.54,-1.06, 8.46,10.97,-3.41, 8.5,11.94,-5.3, 8.12,13.4,-5.94, 7.27,13.85,-6.37, 6.49,13.29,-6.86);
    else if (t > 10) path.push(1.38,5.97,1.57, 2.89,6.97,2.52, 4.1,8.09,2.62, 5.66,9.31,2.17, 7.25,9.66,1.56, 8.22,10.35,.48, 8.33,10.64,-1.05);
    else path.push(2.61,4.03,.74, 3.36,5.36,1.37, 3.62,7.4,1.89, 4.16,8.61,1.73, 5.26,9.26,1.63);
    for (let i = 0; i < path.length; i+=3) path[i] *= side;
  } else if (j.startsWith('sleeve')) {
    // Identify the bottom strand by its nearest ring centre.
    let phase = 0, best = Infinity;
    for (let i = 0; i < 3; i++) {
      const angle = i*2*Math.PI/3;
      for (const p of offsets) {
        const d = (h[p]*side-5.6-.588*Math.sin(angle))**2+(h[p+1]-3.74)**2+(h[p+2]+1.3-.588*Math.cos(angle))**2;
        if (d < best) { best = d; phase = angle; }
      }
    }
    for (let i = 0; i <= 14; i++) {
      const u = i/14, angle = phase+u*4.99, r = .588+.122*Math.sin(Math.PI*u);
      path.push(side*(5.6+r*Math.sin(angle)),3.74+4.061*u,-1.3+r*Math.cos(angle));
    }
  } else {
    // Follow the root along the ground, then round the bend at the ankle.
    const sx = j === 'footL' ? -2 : 2;
    let length = 0;
    for (const p of offsets) length = Math.max(length,Math.hypot(h[p]-sx,h[p+2]+1.45));
    for (let i = 0; i <= 8; i++) {
      let X=0,Y=0,Z=0,W=0;
      for (const p of offsets) {
        const d = Math.hypot(h[p]-sx,h[p+2]+1.45)/length-i/8, w = 1/(.0002+d**4);
        X += h[p]*w; Y += h[p+1]*w; Z += h[p+2]*w; W += w;
      }
      path.push(X/W,Y/W,Z/W);
    }
  }
  trace(q,h,path);
}

// Times below refer to the 4.6 second change. The same spring pieces
// have different hinges and cues when the fire comes through.
function score(q,h,model,fire,comes) {
  const {j,x,y,z,l,r,b,t,front,back,kind,seed} = q, X = Math.abs(x), side = Math.sign(x), n = q.offsets.length;
  const delay = (side > 0 ? .022 : 0) + seed*.023;
  const cue = (type,start,length,ax=x,ay=y,az=z) => {
    q.type=type; q.start=start; q.length=length; q.ax=ax; q.ay=ay; q.az=az;
  };
  // Coincident surfaces (deck, stone face, core) must have exactly one
  // owner at every instant, including when seeking across the cue.
  const shared = at => cue('shared',at,0);
  const vine = (start,length) => {
    if (!q.path) stem(q,h);
    cue('vine',start,length);
  };
  if (j.startsWith('foot')) {
    if (model === 'boss-spring' && n>180) return vine(fire ? .355+delay*1.65 : .012+delay,fire ? .188 : .105);
    if (fire && comes && back < -4) return vine(.375+delay,.25);
    return cue('trunk',(fire ? .397 : .022)+delay,fire ? .17 : .101,side*2,.76,-1.45);
  }
  if (/^(shin|leg)/.test(j)) return cue('trunk',(fire ? .333+y*.031 : .033+y*.01)+delay,fire ? .16 : .082,side*2.22,y,-1.1);
  if (j === 'swing') return cue('fold',(fire ? .19 : .05)+delay,fire ? .15 : .082,0,3.3,-1.35);
  if (j.startsWith('fist')) {
    if (fire && comes && side>0 && kind===14) return cue('glass',.258+seed*.116,.423);
    const finger = kind===14 && r-l<2.6;
    if (!fire) {
      // Work across each hand, from the thumb to the outside edge.
      const lag = side>0 ? .022 : 0;
      if (!finger) return cue('claw',(kind===14 ? .173 : .253)+lag,.112,side*5.6,3.32,-1.3);
      if (comes) {
        const rank = X<4.8 ? 0 : X<5.1 ? 1 : X<5.6 ? 2 : X<6.35 ? 3.5 : X<6.65 ? 4 : 5;
        return cue('close',.074+lag+.026*rank+(b>3 ? .033 : t<3.1 ? .019 : 0),.143,side*5.6,3.84,-1.3);
      }
      const rank = X<4.55 ? 0 : X<5.3 ? 1 : X<6.25 ? 2 : X<6.87 ? 3 : 4;
      return cue('finger',.134+lag+.026*rank,.104,side*5.6,3.52,-1.3);
    }
    if (model === 'boss-spring' && finger)
      return cue('bud',(side>0 ? .216 : .166)+delay+seed*.061,.212,side*5.6,3.84,-1.3);
    const start = finger ? .127+(t-2.8)*.047+seed*.035 : .214;
    return cue('claw',start+delay+.049,.167,side*5.6,3.32,-1.3);
  }
  if (j.startsWith('sleeve')) {
    if (fire && comes) return cue('glass',.305+seed*.119,.34);
    if (model === 'boss-spring' && n>250) return vine((fire ? .272 : .275)+delay,fire ? .218 : .126);
    return cue('sleeve',(fire ? .32+.022*(y-4) : .284+.009*(y-4))+delay,fire ? .15 : .089,side*5.6,7.92,-1.3);
  }
  if (/^(fore|arm)/.test(j)) return cue('fold',(fire ? .285 : .303)+delay+(j.startsWith('arm') ? .047 : 0),fire ? .17 : .092);
  if (j === 'fan') return cue('fold',(fire ? .38 : .612)+delay,fire ? .17 : .103,-5.6,7.86,z);
  if (j === 'head' || j === 'jaw') {
    if (model === 'boss-spring' && n>340 && back < -3.6 && front < -3.5) {
      q.angle = Math.round(Math.atan2(x+1.2,y-13.41)/.541);
      const rank = 3-Math.abs(q.angle), lag = q.angle>0 ? .014 : 0;
      return cue('fan',(fire ? .57 : .729)+rank*(fire ? .028 : .031)+lag,fire ? .113 : .134,-1.2,13.41,z);
    }
    if (b>11.94 && b<12.02 && r-l>3 && t>14.86) return shared(fire ? .752 : .791);
    if (!fire && b>13.7 && (t>14.4 || front< -2.63)) return cue('lock',(comes ? .727 : .765)+delay,.115,-1.2,14.22,-3.18);
    // The stone mask, chin and nose are cut to the same profile.
    if (l > -2.41 && r < .01 && t<14.8 && front > -2.55) {
      if (b>12.26 && t<12.83 && front > -2.32) return cue('lips',fire ? .648 : .811,.137,-1.2,12.53,-2.27);
      if (kind===13 && fire && comes && t<13.32) return cue('fold',.71+delay,.1);
      return shared(fire ? (b>13.6 ? .713 : .657) : .784);
    }
    if (model==='boss-autumn' && t>14.85) {
      if (front > -3.65 && (l < -4.7 || r>3) && b>13.3) {
        if (r-l>4) {
          if (!q.path) {
            const path=[.94,1.6,.41, 2.19,2.1,.79, 3.09,2.03,.86, 4.27,2.95,.77,
              5.46,3.29,.5, 6.22,4.37,.38, 6.07,5.24,.12, 6.97,6.37,-.43];
            for (let i=0; i<path.length; i+=3) {
              path[i]=path[i]*(side>0 ? 1.15 : -.92)-1.2;
              path[i+1]+=side>0 ? 12.1 : 12.37; path[i+2]-=3.45;
            }
            trace(q,h,path);
          }
          return cue('vine',.716,.147);
        }
        const span=Math.abs(x+1.2)/(side>0 ? 1.15 : .92);
        const sprig=n>108, start=span<5 ? .778 : span<6.9 ? .809 : .832;
        return cue('fold',start+(sprig ? .026 : 0)+seed*.009,.062,
          sprig ? x : (side>0 ? l : r),sprig || span<5 ? b : y,z);
      }
      if (n===214 || n===68) return cue('lock',.675,.098,-1.2,13.47,-3.95);
      return cue('flame',.788+(t-14.8)*.007+seed*.011,.129,-1.2,13.47,-3.95);
    }
    // Pull temple locks back to the temples, clear of the eyes.
    const temple = Math.sign(x+1.2);
    return cue('lock',(fire ? (comes ? .554 : .604)+Math.max(0,y-12)*.032 : comes ? .708 : .736)+delay,fire ? .174 : .109,
      -1.2+temple*1.14,13.84,-3.58);
  }
  if (j!=='body') return shared(.626);
  if (b>9.89 && t<=11.01 && r-l>12) return shared(.58+(y-10)*.05);
  if (b>=10.99 && x>3 && x<6 && back< -2) return fire ? cue('stack',.586,.145,x,11,z) : shared(.615);
  if (b>=10.99 && X<1.4 && t<13) return shared(.65);
  if (model==='boss-spring') {
    if (b>3.7 && b<6 && front>2 && t>9.24 && n>190 && n<700 && X>2)
      return fire ? vine(.358+delay+(b>5 ? .087 : 0),t>13 ? .393 : .237)
                  : vine(.325+delay*.64+(b>5 ? .043 : 0),t>13 ? .174 : .132);
    if (back>2 && X<3 && t<9.5) {
      const upper = y>6.14;
      return cue('pane',fire ? .261+(upper ? .115 : 0)+(side>0 ? .053 : 0)
                              : .434+(upper ? .081 : 0)+(side>0 ? .04 : 0),fire ? .227 : .108,
        side*(upper ? .819 : .81),upper ? 6.537 : 4.115,upper ? 2.597 : 2.257);
    }
    if (n>600 && b>10.5) return vine(fire ? .566 : .704,fire ? .181 : .129);
    if (l< -3 && X<7.6 && (b>10.51 || front>3.12)) {
      const along = sat((z+2.6)/5.8);
      return cue('trailing', (fire ? .652-.1*along : .728+.05*along) + .022*(12-y)+seed*.013,
        fire ? .119 : .085, x, t-.16, z-.3);
    }
    if (X>4 && b<5 && t>8.5) return cue('ruffle',(fire ? .37 : .616)+delay,fire ? .249 : .11,side*5.6,10.28,-1.3);
    if ((front>2 && X>3) || X>7 || (b>6 && t<10 && front< -3.95)) {
      const late = X>8 && z< -3 ? .547 : .384+.027*(y-7);
      return cue('leaf',(fire ? .873-late : .619+.29*(late-.384))+delay,fire ? .119 : .077);
    }
  }
  // Common winter/spring wall courses remain solid behind the moving glass.
  if (!fire && b>=3 && (t>4 || r-l>6) && t<10.3 && front<1.13 && X<3.6) return shared(.48+.012*y);
  if (model==='boss') {
    if (t<3.75) return cue('drop',.04+delay,.102);
    if (X>3.8) return cue('fold',.62+delay+.005*(y-6),.094,side*5.6,9,-1.3);
    if (r-l>10) return cue('fold',.624+delay,.091,0,10.41,z);
    // Reel the vertical leads up behind the opening sashes. Keep each
    // crossbar until the framed panes on both sides have reached it.
    if (back>1.46 && front<1.6 && n===114) {
      if (t-b>1) return cue('upright',.514+x*.018,.108,x,t,z);
      return cue('cross',.507+.018*(y-5),.05);
    }
    if (kind===13 && r-l>3) return cue('glazing',.521,.105,0,10.06,1.422);
    if (t>10 && r-l>3) return cue('rim',.53,.1,0,10.06,1);
    return cue('bar',.444+.021*(y-4)+delay,.088,0,y,1);
  }
  if (model==='boss-autumn') {
    if (kind===13 && X<2 && t<9.2) return cue('heart',.248,.193,0,6.68,-1.34);
    if (X>4.5) return cue('fold',.346+delay,.178,side*5.6,9.72,-1.52);
    return cue('rib',.192+delay+.023*(y-3),.207,0,6.93,-1.35);
  }
  if (!fire && X<1.6 && front>1.13 && t<10.5) {
    if (r-l>3) return cue('inset',.482,.107,0,7,1);
    if (b>7) return cue('fold',.541,.071,0,8.2,1.53);
    if (b>6.5) return cue('inset',side<0 ? .53 : .57,.085,x,y,1.38);
    return cue('fold',b<4 ? .431 : .477,.092,0,y,1.45);
  }
  if (fire) return cue('ash',.26+.025*(y-3)+delay,.182,0,6.93,-1.35);
  cue('fold',(X>4 ? .627 : .46+.022*(y-4))+delay,.097,X>4 ? side*5.6 : 0,y,X>4 ? -1.3 : 1.13);
}

// Turn all the glass, leading and highlights on a sash about the SAME
// hinge. Reverse the two installation angles to lay it flat in the arch.
function pane(q,h,a,s,fire) {
  const {ax,ay,az} = q, side = Math.sign(ax), upper = ay>5, u = 1-s;
  const yaw = side*(upper ? .454 : .855)*(fire ? -.94*u : u);
  const tilt = side*(upper ? .681 : 1.152)*(fire ? -1.32*u : u);
  const c=Math.cos(yaw), d=Math.sin(yaw), e=Math.cos(tilt), f=Math.sin(tilt);
  const width = fire ? 1-u*u : .5+.5*s, height = fire ? 1-u*u*u : .72+.28*s;
  const X = ax+side*(fire ? 2.1*u : .01*u), Y = ay-(fire ? 4.72*u*u : 0), Z = az+((fire ? 1.2 : 1.39-az)*u);
  for (const p of q.offsets) {
    const x=h[p]-ax,y=h[p+1]-ay,z=h[p+2]-az;
    const v=c*x+d*z, w=c*z-d*x;
    a[p]=X+width*(e*v-f*y); a[p+1]=Y+height*(e*y+f*v);
    a[p+2]=Z+w*s+(fire ? .15*u*s*(x*x+y*y) : 0);
  }
}
function corolla(q,h,a,s,fire) {
  const {ax,ay,az,angle} = q, u=1-s, sign=angle<0 ? -1 : 1;
  const base=angle*.541, c=Math.cos(base), d=Math.sin(base);
  const spread=fire ? base+sign*u*1.14 : base*(.16+.84*s);
  const e=Math.cos(spread), f=Math.sin(spread);
  for (const p of q.offsets) {
    const x=h[p]-ax, y=h[p+1]-ay, z=h[p+2]-az;
    const r=d*x+c*y, width=(c*x-d*y)*s*(1-.63*u);
    const bend=r*.34*u, reach=r*(fire ? 1-u*u : s)*(1-.29*bend*bend);
    a[p]=ax+e*width+f*reach+(fire ? sign*4.2*u : 0);
    a[p+1]=ay-f*width+e*reach-(fire ? 4.1*u*u : 0);
    a[p+2]=az+z*s-reach*bend*.64+(fire ? u*2 : 0);
  }
}

function deform(q,h,a,s,fire,comes,beat) {
  const {type,ax,ay,az,seed,offsets} = q;
  if (s===0 || s===1 && type!=='heart') {
    for (const p of offsets) {
      a[p]=s ? h[p] : ax; a[p+1]=s ? h[p+1] : -60; a[p+2]=s ? h[p+2] : az;
    }
    return;
  }
  if (type==='vine') return grow(q,h,a,s);
  if (type==='pane') return pane(q,h,a,s,fire);
  if (type==='fan') return corolla(q,h,a,s,fire);

  const u=1-s, arc=4*u*s, side=Math.sign(q.x), drift=seed*2-1;
  let sx=s,sy=s,sz=s, X=ax,Y=ay,Z=az, angle=0, curl=0, flare=0;
  switch (type) {
    case 'trunk':
      sy=1-u**4; sx=sz=s+.13*arc; Y-=u*u*.54; break;
    case 'finger':
      sy=1-u*u; sx=sz=s; curl=.48*arc; break;
    case 'close':
      sx=sz=1-u**3; flare=.43*arc; break;
    case 'bud':
      flare=.69*arc;
      sy=1-u**3; sx=sz=s+.11*arc;
      Y-=2.2*u*u;
      break;
    case 'claw':
      sy=1-u*u; angle=side*.29*arc; break;
    case 'sleeve':
      sy=s*s; sx=sz=1-u**3; break;
    case 'ruffle':
      sx=sz=s+.086*arc; sy=1-u*u; curl=.067*arc; break;
    case 'glass': {
      // Splinters come free at the wrist, hang, then slot into the fist.
      const palm=q.j==='fistR', flight=ease(u,0,.55), burst=ease(s,0,.28);
      const spread=flight*burst;
      X+=(5.6-ax)*flight+(ax-5.3+drift)*1.37*spread;
      Y+=((palm ? 3.15 : 5.7)-ay)*flight+(palm ? .33 : 1.22)*spread+drift*spread;
      Z+=(-1.3-az)*flight+(palm ? 1.78 : 1.26)*spread;
      angle=drift*2.35*flight; sx=sz=burst*(1-.17*flight); sy=burst;
      break;
    }
    case 'upright':
      sx=sz=1-u**4; break;
    case 'cross':
      sy=sz=1-u**4; break;
    case 'inset':
      sx=sy=1; break;
    case 'rim':
    case 'glazing':
      sx=1-u**4; break;
    case 'bar':
      sy=1-u**3; Y-=u*u*.94; Z-=u*.44; angle=.12*drift*arc; break;
    case 'drop':
      Y-=3.66*u*u; X+=.52*drift*u; angle=drift*u*2; sx=sy=sz=1-u**3; break;
    case 'leaf':
      Y-=(fire ? 2.45 : .66)*u*u; angle=side*u*1.7; break;
    case 'ash':
      sy=1-u**3; Y+=1.83*u; angle=.12*drift*arc; break;
    case 'rib':
      sy=1-u**3; sx=sz=1-u*u; break;
    case 'heart':
      sx=sz=(1-u*u)*(1+.084*beat); sy=s*(1+.064*beat); break;
    case 'trailing':
      angle=drift*.51*arc; Y-=fire ? 2.45*u*u : 0; break;
    case 'lock':
      angle=side*.38*arc; Y-=fire && !comes ? 1.62*u*u : 0; break;
    case 'lips':
      sy=s*s; sz=1-u**3; break;
    case 'flame':
      angle=.17*arc; sx=sz=s+.14*arc; break;
    case 'stack':
      sy=1; Y+=comes ? .7*u : -.7*u; break;
  }
  const c=Math.cos(angle), d=Math.sin(angle);
  for (const p of offsets) {
    const x=h[p]-ax, y=h[p+1]-ay, z=h[p+2]-az;
    let w=sx, depth=sz;
    if (type==='bud'||type==='close') w=depth=sx+flare*sat(-y*.53);
    if (type==='finger') w=depth=sx*(1-curl*sat(-y*.55));
    if (type==='ruffle') {
      // The outside pleats open first. Keep the throat under the roof.
      w=depth=sx+curl*(-y-.7);
      sy=1-u*u+arc*.19*x*side;
    }
    a[p]=X+c*w*x-d*sy*y; a[p+1]=Y+d*w*x+c*sy*y; a[p+2]=Z+depth*z;
  }
}

// Paired shoots, chips of ice or sparks. No simulation to rewind. The
// shoots stay planted and the rest have short overlapping flights.
let motes;
const chip = new T.Object3D(), tint = new T.Color();
function scatter(f,k,fire) {
  if (!motes) {
    motes = new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial(),48);
    motes.frustumCulled=false;
    f.root.parent.add(motes);
  }
  motes.position.copy(f.root.position);
  let count=0;
  for (let i=0; i<48; i++) {
    const side=i%2 ? 1 : -1, seed=i*.618034%1;
    if (!fire && i<16) {
      const pair=i>>2, leaf=i&2 ? 1 : -1;
      const t=k*1.96-.032-pair*.034-(side>0 ? .023 : 0);
      if (t<=0 || t>=.193) continue;
      const s=ease(t,0,.088)*(1-ease(t,.101,.193));
      const angle=leaf*(.22+1.01*ease(t,.02,.165)), len=s*(.47+seed*.42);
      chip.position.set(side*(1.72+pair*.93)-len*Math.sin(angle),.19+len*Math.cos(angle),.45+pair*.31);
      chip.rotation.set(.19,0,angle); chip.scale.set(.31*s,len,.17*s);
      tint.setHex(leaf>0 ? 0xadc943 : 0x638d27);
    } else {
      const start=fire ? .082+i*.0168 : .225+(i-16)*.011;
      const t=(k+(fire ? .066*ease(k,.78,.96) : 0)-start)/(.079+.068*seed);
      if (t<=0 || t>=1) continue;
      const width=start<.19 ? 3 : start<.65 ? 7.6 : 5;
      const x=side*width*(.32+.71*seed), y=start*20-1.17-f.live.dip;
      const s=Math.sin(t*Math.PI)*(.06+.099*seed);
      chip.position.set(x+side*t*(1.11+seed)+.26*Math.sin(i+t*6),
        y+(fire ? t*(2.5+seed) : .69*t-5*t*t),start>.65 ? -.82 : 2.92);
      chip.rotation.set(i+t*4,0,i+t*5); chip.scale.set(s,s*(fire ? 1.39 : 2.24),s*.67);
      if (fire) tint.setRGB(3.9-3*t,.16+.9*(1-t),.032);
      else tint.setHex(i%3 ? 0xe9fafa : 0x9ec2db);
    }
    chip.updateMatrix(); motes.setMatrixAt(count,chip.matrix); motes.setColorAt(count++,tint);
  }
  motes.visible=!!count; motes.count=count;
  if (count) motes.instanceMatrix.needsUpdate=motes.instanceColor.needsUpdate=true;
}

// Keep references to the original attributes. By the time the change
// is interrupted the meshes may already point at a different LOD.
let before, after;
function prepare(f,fire,comes) {
  const set=pieces(f,f.mesh.geometry);
  for (const q of set.list) score(q,set.h,f.model,fire,comes);
  return {f,set};
}
function reset({f,set}) {
  const {at,h,list}=set;
  at.array.set(h); at.needsUpdate=true;
  for (const q of list) q.last=1;
  f.season.value.set(0,0,0);
}
function play({f,set},k,fire,comes,beat) {
  const {at,h,list}=set;
  f.season.value.set((comes ? 1 : -1)*(fire ? 2 : 1),k,ease(k,.315,.564)*(1+beat*.88));
  let changed=false;
  for (const q of list) {
    const t=q.length ? sat((k-q.start)/q.length) : +(k>=q.start);
    let s=comes ? smooth(t) : 1-smooth(t);
    if (comes && (q.type==='fan'||q.type==='flame')) s=bloom(t);
    // Spend more of the climb crossing the facade, less behind the roof.
    if (comes && !fire && q.type==='vine' && q.t>13 && q.b<5)
      s=.47*ease(t,0,.62)+.53*ease(t,.47,1);
    if (q.last===s && q.type!=='heart') continue;
    q.last=s; changed=true;
    deform(q,h,at.array,s,fire,comes,beat);
  }
  if (changed) at.needsUpdate=true;
}
export function change(old,now,k) {
  const fire=now?.model==='boss-autumn';
  if (before && (before.f!==old || after.f!==now ||
      before.set.at!==old.mesh.geometry.attributes.position || after.set.at!==now.mesh.geometry.attributes.position)) {
    reset(before); reset(after); before=after=null;
    motes.visible=false;
  }
  if (!old) return;
  if (!before) {
    before=prepare(old,fire,false);
    after=prepare(now,fire,true);
  }
  const beat=fire ? ease(k,.34,.51)*(1-ease(k,.82,.955))*(.5+.5*Math.cos((k-.558)*34))**3 : 0;
  play(before,k,fire,false,beat); play(after,k,fire,true,beat);
  scatter(now,k,fire);
}
