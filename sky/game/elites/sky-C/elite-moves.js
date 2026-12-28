// The White Bull carries the moon between his horns.
const rule = ATTACKS.sky, {sin, cos, PI, max, min} = Math, tau = PI*2;
export const size = {hw: 42, h: 74, aim: 41}, stride = 2.14;
export const hits = {strike: .7, special: rule.hits[0], drop: .9};
export const clips = {
  arrive: {time: 1.8}, idle: {time: 4, loop: true},
  walk: {loop: true, stride, speed: 2, time: stride/2},
  strike: {time: 1.2, blend: .1}, special: {time: rule.time, blend: .08},
  hurt: {time: .35, blend: .04}, dazed: {time: 2.4, loop: true}, fall: {time: 1.5, blend: .08}
};

function leg(hip, knee, foot, x, z, phase) {
  return {hip, knee, z, phase, sole:[x,0,z], goal:[x,0,z], options:{foot,pitch:0}};
}
const legs = [
  leg('foreL','kneeL','shoeL',.42,.75,0), leg('foreR','kneeR','shoeR',-.42,.75,.5),
  leg('hindL','hockL','heelL',.4,-1.26,.24), leg('hindR','hockR','heelR',-.4,-1.26,.74)
];
function pulse(t,a,b,c,d) {
  return ease((t-a)/(b-a))-ease((t-c)/(d-c));
}
function ease(t) { t = max(0,min(1,t)); return t*t*(3-2*t); }

export function pose(J, clip, t, s, H) {
  const phase = s.run/stride, beat = tau*phase;
  let dy=0, dz=0, pitch=0, neck=0, chin=0, tail=0, ear=0, rear=0, slam=0, paw=0, fold=0, sit=0;
  if (clip==='walk') {
    dy=-.105-.044*cos(beat*2-.55);
    pitch=.037*sin(beat*2);
    neck=.06*sin(beat*2-.5);
    chin=.05*sin(beat*2-1);
    tail=.18*sin(beat);
    J.body.position.x+=.04*sin(beat);
  } else if (clip==='idle') {
    dy=.022*sin(PI*t);
    chin=.04*sin(PI*t);
    ear=pulse(t,.85,.96,1,1.34);
    tail=.46*pulse(t,2,2.4,2.5,3.55);
  } else if (clip==='arrive' || clip==='strike') {
    const entry=clip==='arrive', hit=entry ? 1.14 : hits.strike;
    const gather=entry ? 1-H.ramp(t,.12,.55) : 0;
    rear=pulse(t,entry ? .24 : 0,hit-.27,hit-.18,hit);
    slam=pulse(t,hit-.16,hit,hit+.105,hit+(entry ? .59 : .49));
    const bump=H.ring(t-hit,30,9)*slam;
    pitch=-(entry ? .62 : .35)*rear+.26*slam;
    dy=(entry ? .5 : .23)*rear-.29*slam-.32*gather-.019*bump;
    dz=-.34*rear+.41*slam;
    neck=-.47*rear+.69*slam+.32*gather;
    chin=-.59*rear+.88*slam+.18*gather+.095*bump;
    tail=.54*slam-.28*rear;
    ear=-.38*rear+.59*slam;
  } else if (clip==='special') {
    if (rule.light(t)) { J.base.scale.setScalar(.00001); return; }
    const last=rule.hits[2], lower=pulse(t,0,.39,.94,1.08);
    const stamp=pulse(t,.22,.29,.31,.43)+pulse(t,.52,.59,.63,.74)+pulse(t,.81,.88,.92,1.04);
    paw=pulse(t,0,.16,.19,.29)+pulse(t,.31,.47,.49,.59)+pulse(t,.61,.77,.79,.88);
    slam=pulse(t,last-.06,last+.06,last+.18,last+.84);
    const snap=H.ramp(t,.91,1.12)*(1-H.ramp(t,1.15,last));
    const tremor=pulse(t,.58,.98,1.08,1.18)*sin(57*t);
    pitch=.15*lower+.2*slam-.39*snap;
    neck=.58*lower+.48*slam-.6*snap;
    chin=.88*lower+.4*slam-.58*snap+.042*tremor;
    dy=-.15*lower-.18*stamp+.15*paw-.37*slam+.22*snap;
    dz=-.22*lower+.19*stamp+.16*slam;
    ear=.65*lower;
    tail=.83*lower+.29*slam;
    rear=snap;
  } else if (clip==='hurt') {
    const recoil=pulse(t,0,.065,.09,.35);
    dy=-.14*recoil;
    dz=-.27*recoil;
    chin=-.35*recoil;
    J.head.rotation.y=.23*recoil;
  } else if (clip==='dazed') {
    const w=t*tau/2.4;
    dy=-.31+.075*sin(w*2);
    pitch=.19;
    neck=.6+.09*sin(w*2);
    chin=.62+.13*cos(w*2);
    J.head.rotation.z=.27*sin(w);
    J.head.rotation.y=.21*cos(w);
    ear=-.84;
  } else if (clip==='fall') {
    const back=pulse(t,0,.19,.24,.54);
    fold=H.ramp(t,.22,.59);
    sit=H.ramp(t,.52,.9);
    const bounce=pulse(t,.9,.98,.98,1.2);
    pitch=.31*(fold-sit);
    dy=-.33*fold-.61*sit+.09*bounce;
    neck=-.49*back+.56*fold-.42*sit;
    chin=-.63*back+.56*fold-.17*sit+.12*bounce;
    dz=-.24*back+.22*fold;
    tail=.8*pulse(t,.33,.59,.63,1.23)+.53*sit;
    ear=-.74*fold;
  }
  J.body.position.y+=dy;
  J.body.position.z+=dz;
  J.body.rotation.x=pitch;
  J.neck.rotation.x=neck-pitch;
  J.head.rotation.x=chin-neck;
  J.tail.rotation.x=tail-pitch;
  J.tuft.rotation.x=-tail*.55+(clip==='walk' ? .26*sin(beat-1.42) : 0);
  J.bell.rotation.x=-neck-1.42*fold+(clip==='walk' ? .18*sin(beat) : 0);
  const blink=clip==='idle' ? pulse(t,1.55,1.61,1.65,1.74) : fold;
  J.eyeL.scale.y=J.eyeR.scale.y=1-.93*blink;
  J.earL.rotation.x=J.earR.rotation.x=ear;

  for (let i=0;i<4;i++) {
    const l=legs[i], sign=i%2 ? -1 : 1;
    let step=sign*.15, lift=0, toe=0;
    if (clip==='walk') {
      const p=H.frac(phase+l.phase), duty=.61;
      if (p<duty) step=(duty*.5-p)*stride;
      else {
        const u=(p-duty)/(1-duty);
        step=(ease(u)-.5)*duty*stride;
        lift=.31*sin(PI*u);
        toe=lift*1.6*cos(PI*u);
      }
    }
    if (i<2) {
      lift+=.044*fold+(i ? 1.44 : 1.13)*rear;
      step+=.34*rear+.44*slam+.87*fold;
      toe+=.82*rear-.16*fold;
      if (!i) { lift+=.64*paw; step+=.39*paw; toe+=.69*paw; }
    } else step-=.08*slam+.5*sit;
    l.goal[1]=lift;
    l.goal[2]=l.z+step;
    l.options.pitch=toe;
    H.limb(l.hip,l.knee,l.sole,l.goal,l.options);
  }
  // At the last impact the player and bull share the same road position.
  // Leave the near side of the road to Sella whichever way the bull faces.
  if (clip==='special' || clip==='dazed') {
    const back=clip==='special' ? H.ramp(t,rule.hits[1],rule.hits[2]) : 1;
    const facing=J.base.parent?.parent?.parent?.rotation.y ?? -PI/2;
    J.base.position.x+=1.02*back*sin(facing);
    J.base.position.z-=1.02*back*cos(facing);
  }
}
// Sample the fixed rule once, including the end of each contact interval.
const strikes = rule.hits.map((hit,i) => {
  const spots={at:[0,0,0]};
  const area=rule.danger(hit,spots)[0];
  let lo=hit, hi=rule.hits[i+1] || rule.time;
  for (let k=0;k<52;k++) {
    const t=(lo+hi)/2;
    if (rule.danger(t,spots).some(d=>d.n===i)) lo=t;
    else hi=t;
  }
  return {hit, end:hi, h:area.y1, r:area.r};
});
let flash=0;
for (let end=hits.special, i=0;i<52;i++) {
  const t=(flash+end)/2;
  if (rule.light(t)) end=t;
  else flash=t;
}

export function effect(T,kit) {
  const {rand,ramp,mix}=kit, root=new T.Group();
  const white=new T.Color('#fffbe5'), ice=new T.Color('#b0e8ff'), sky=new T.Color('#659fec');
  const dusk=new T.Color('#303765'), sun=new T.Color('#ffd46d'), rose=new T.Color('#ffaba3');
  const edge=new T.Color('#ffa599'), dark=new T.Color(0), rim=new T.Color('#3260a1');

  // The cut shapes and their luminous edges use the same paths.
  function sheet(count, add) {
    const g=new T.BufferGeometry(), m=kit.paint('#ffffff',{add});
    const p=new T.BufferAttribute(new Float32Array(count*9),3);
    const c=new T.BufferAttribute(new Float32Array(count*9),3);
    m.vertexColors=true;
    g.setAttribute('position',p);
    g.setAttribute('color',c);
    const mesh=new T.Mesh(g,m);
    mesh.frustumCulled=false;
    root.add(mesh);
    let n=0;
    function point(x,y,z,tint) {
      p.setXYZ(n,x,y,z);
      c.setXYZ(n++,tint.r,tint.g,tint.b);
    }
    function quad(x,z,y,a,b,d,e,f,h,color,mid=color,tip=color) {
      point(x,y,z,color);
      point(x,b,a,mid);
      point(x,e,d,tip);
      point(x,e,d,tip);
      point(x,b,a,mid);
      point(x,h,f,mid);
    }
    function finish() {
      mesh.visible=n>0;
      g.setDrawRange(0,n);
      p.needsUpdate=c.needsUpdate=true;
      n=0;
    }
    return {point,quad,finish};
  }
  const ink=sheet(1410,false), glow=sheet(900,true);
  // Tapered lines share their cross sections at the corners.
  function band(x,z,y,Z,Y,w,W,dx,dy,c) {
    ink.quad(x,z-w*dx,y-w*dy,z+w*dx,y+w*dy,Z-W*dx,Y-W*dy,Z+W*dx,Y+W*dy,c);
  }
  function bolt(x,z,y,Z,Y,w,seed,edge=sky) {
    if (w<.004) return;
    const d=Math.hypot(Z-z,Y-y), count=min(16,3+Math.floor(d*2));
    const dx=(Y-y)/max(.001,d), dy=(z-Z)/max(.001,d);
    let a=z,b=y,previous=w*.68;
    for (let i=1;i<=count;i++) {
      const u=i/count, k=(rand(seed,i)-.5)*min(.88,d*.24)*sin(PI*u);
      const c=mix(z,Z,u)+k, e=mix(y,Y,u)+k*.42;
      const r=w*(.59+.62*rand(i,seed));
      const width=i===count?w*.18:r;
      band(x,a,b,c,e,previous*1.48,width*1.48,dx,dy,edge);
      band(x+.012,a,b,c,e,previous*.77,width*.77,dx,dy,white);
      for (let d=-1;d<=1;d+=2) {
        const q=d*3.1*previous,Q=d*3.1*width;
        glow.quad(x+.02,a+q*dx,b+q*dy,a,b,c+Q*dx,e+Q*dy,c,e,dark,rim,dark);
      }
      previous=width;
      a=c; b=e;
    }
  }

  // A frontal apparition. The nose, cheek and brows split into forks as it dives.
  let origin,height,along,up;
  function plane(x,c,u,v,U,V,r,h) {
    ink.point(x,height+up*u+along*v,origin+along*u-up*v,c);
    ink.point(x,height+up*U+along*V,origin+along*U-up*V,c);
    ink.point(x,height+up*r+along*h,origin+along*r-up*h,c);
  }
  // Hooves rise against the chest, then drive down the outside of the fork.
  function shoulders(d,reach) {
    const elbow=(1.34+.16*(1-reach))*d, knee=(1.05+.24*(1-reach))*d;
    const foot=(.96+.48*(1-reach))*d, sole=-1.24-.94*reach;
    plane(-.65,sky,0,1.1,1.42*d,.52,.52*d,-1.23);
    plane(-.64,ice,0,.98,0,-1.55,1.05*d,-.47);
    plane(-.63,ice,0,-1.55,.24*d,-1.08,0,-.8);
    plane(-.62,white,.58*d,-1,.19*d,-1.24,.39*d,-.37);
    plane(-.61,ice,.48*d,.48,1.1*d,.79,elbow,-.38);
    plane(-.6,white,1.1*d,.79,1.45*d,.42,elbow,-.38);
    plane(-.59,white,1.11*d,.18,.77*d,-.61,elbow,-.38);
    plane(-.58,sky,.77*d,-.61,knee,sole+.18,elbow,-.38);
    plane(-.57,ice,elbow,-.38,knee-.18*d,sole+.21,knee+.14*d,sole+.17);
    plane(-.56,white,elbow,-.38,knee+.1*d,sole+.23,elbow+.14*d,-.51);
    plane(-.55,dusk,knee,sole+.42,foot-.23*d,sole,foot+.22*d,sole-.04);
    plane(-.54,sun,knee-.13*d,sole+.35,foot-.23*d,sole,foot-.08*d,sole);
    plane(-.53,white,knee+.12*d,sole+.35,foot+.22*d,sole-.04,foot-.018*d,sole);
    plane(-.57,white,0,1.38,d*.62,.6,d*.46,1.1);
    plane(-.56,ice,0,1.38,0,.23,d*.62,.6);
  }
  function bull(z,y,k,tilt,hot,reach) {
    const a=cos(tilt)*k, b=sin(tilt)*k;
    origin=z; height=y; along=a; up=b;
    for (let d=-1;d<=1;d+=2) {
      shoulders(d,reach);
      plane(-.54,white,0,-.97,.78*d,.47,0,.72);
      plane(-.53,ice,0,-.97,.78*d,.47,.42*d,-.52);
      plane(-.525,sky,.42*d,.04,.84*d,.16,.51*d,-.59);
      plane(-.52,ice,.61*d,.09,.79*d,.11,.86*d,-.26);
      plane(-.51,white,.42*d,-.52,.68*d,.14,.72*d,-.71);
      plane(-.5,ice,.46*d,.26,1.08*d,.39,.69*d,-.03);
      plane(-.49,white,.46*d,.26,1.08*d,.39,.83*d,.21);
      plane(-.45,dusk,0,-.27,.64*d,.18,.39*d,-.29);
      plane(-.43,sun,.15*d,-.19,.55*d,.075,.34*d,-.205);
      plane(-.41,ice,0,-.64,0,.68,.23*d,.31);
      plane(-.41,white,0,-.64,.23*d,.31,.12*d,-.71);
      plane(-.39,dusk,0,-.46,.44*d,-.59,0,-.96);
      plane(-.39,dusk,0,-.96,.44*d,-.59,.34*d,-.89);
      plane(-.38,sun,.18*d,-.85,.13*d,-1.05,0,-1.14);
      plane(-.38,sun,.18*d,-.85,.12*d,-.86,0,-1.14);
      plane(-.37,ice,.09*d,-.76,.36*d,-.61,.28*d,-.78);
      for (let layer=0;layer<3;layer++) {
        const depth=-.36+layer*.025, color=layer===0 ? (hot?edge:sky) : layer===1 ? (ice) : white;
        const thick=layer===0 ? .285 : layer===1 ? .218 : .126;
        let x=0,l=0,m=0,n=0;
        for (let i=0;i<=14;i++) {
          const t=i*.125,sn=sin(t),cs=cos(t),u=1.16*sn*d,v=1.48-1.05*cs;
          const r=thick*(1-(i/14)**2), dz=(a*sn*d+b*cs)*r, dy=(b*sn*d-a*cs)*r;
          const X=z+a*u-b*v,H=y+b*u+a*v;
          if (i) ink.quad(depth,x,l,m,n,X-dz,H-dy,X+dz,H+dy,color);
          x=X-dz;l=H-dy;m=X+dz;n=H+dy;
        }
      }
    }
  }
  // A folded night-flower petal spins out of the flash, then flutters down.
  const shape=new T.BufferGeometry();
  shape.setAttribute('position',new T.Float32BufferAttribute([
    0,-1,0, 0,.22,-.58, .36,.46,0, 0,1.16,0, 0,.22,.58
  ],3));
  shape.setIndex([0,1,2,2,1,3,0,2,4,4,2,3]);
  const petals=kit.many(shape,kit.paint('#ffffff'),48);
  root.add(petals);
  const position=[0,0,0], petal={turn:[0,0,0],size:1,color:white};
  function shower(s,i,z,y,age) {
    const last=i===2;
    for (let j=0;j<(last?38:14);j++) {
      const t=age/(last ? .87+.46*rand(j,6) : .42+.23*rand(j,5));
      if (t<=0 || t>=1) continue;
      const spin=j+7*t, k=rand(j,9), d=j%2 ? 1 : -1;
      const reach=(last?1.5:1)*(1+1.6*rand(j,14));
      position[0]=.36+rand(j,10)*.22;
      position[2]=z+d*reach*(1-(1-t)**3)+.19*sin(spin);
      position[1]=mix(y,s.ground(position[2]),t)+.09+(last?1.95:.15)*(1-t)+
        (last?2.45:1.04)*4*t*(1-t)*(.26+.74*k);
      petal.turn[0]=spin;
      petal.turn[1]=sin(spin)*1.25;
      petal.turn[2]=.34*cos(3*spin);
      petal.size=(.058+.071*k)*(1-ramp(t,.72,1));
      petal.color=j%4===0 ? rose : white;
      petals.put(position,petal);
    }
  }
  // A low rolling crest follows the surface. Break the rim into scallops of vapour.
  const haze=new T.Color('#bdaacf'), peach=new T.Color('#ffdfbb');
  function impact(s,z,y,age,r) {
    const t=age/.49;
    if (t<=0 || t>=1) return;
    const spread=1-(1-t)**3, wake=sin(PI*t)**.65, radius=r*(.43+1.53*spread);
    for (let j=0;j<20;j++) {
      const a=tau*j/20, x=.76*sin(a), u=z+radius*cos(a);
      const h=s.ground(u)+.045, w=(.38+.34*rand(j,5))*wake;
      const size=w*(.54+.34*rand(j,9))*(.4+.6*Math.abs(cos(a)));
      for (let k=0;k<8;k++) {
        const f=k*PI/8, g=f+PI/8;
        const c=h+size*sin(f)*(k===2 || k===6 ? .67 : 1);
        const b=h+size*sin(g)*(k===1 || k===5 ? .67 : 1);
        ink.point(x,h,u,haze);
        ink.point(x,c,u+w*cos(f),peach);
        ink.point(x,b,u+w*cos(g),white);
      }
    }
    const burst=1-ramp(age,.035,.23);
    if (burst>0) {
      for (let j=0;j<14;j++) {
        const a=PI*j/13, length=(j%2 ? 1.18 : 2)*burst;
        const x=z+r*length*cos(a), h=y+.07+length*.64*sin(a);
        glow.point(.21,y+.06,z-.25*burst,sun);
        glow.point(.21,y+.06,z+.25*burst,white);
        glow.point(.21,h,x,dark);
      }
      glow.quad(.19,z-2*r,y,z,y,z-2*r,y+.36*burst,z,y+.36*burst,dark,peach,dark);
      glow.quad(.19,z+2*r,y,z,y,z+2*r,y+.36*burst,z,y+.36*burst,dark,peach,dark);
    }
  }
  function draw(t,s) {
    // The effect root follows the charge direction. Keep the brow facing the camera.
    root.scale.x=root.rotation.y>0 ? -1 : 1;
    petals.start();
    const frame=Math.floor(18*t);
    if (t>.27 && t<flash+.16) {
      const up=ramp(t,.27,flash), fade=1-ramp(t,flash,flash+.16);
      for (let i=0;i<4;i++) {
        const a=i<2 ? .91 : -1.32;
        bolt(i%2 ? -.67 : .77,a+.17*(i%2),0,a+up*.48,up*2.83,.078*fade,i+frame);
      }
      if (up>.51) {
        bolt(.85,-1.34,1.93,2.1,2.1,.09*fade*up,frame);
        bolt(.92,1.68,1.52,2.57,2.9,.072*fade*up,frame+7);
      }
    }
    for (let i=0;i<strikes.length;i++) {
      const {hit,end,h,r}=strikes[i], begin=i ? strikes[i-1].end : flash;
      if (t>hit && t<hit+.49) impact(s,s.at[i],s.ground(s.at[i]),t-hit,r);
      if (t<hit+1.35 && t>hit) shower(s,i,s.at[i],s.ground(s.at[i]),t-hit);
      if (t<begin || t>end+.24) continue;
      const z=s.at[i], y=s.ground(z), prev=i?s.at[i-1]:0;
      const age=t-hit, hot=t>=hit && t<end;
      const u=ramp(t,begin,hit-.095), v=ramp(t,hit-.12,hit);
      const a=mix(prev,z,u), b=mix(s.ground(prev)+2.36,y+3.97,u)+1.34*sin(PI*u)-v*(i===2?2.88:1.28);
      if (age<0) {
        bolt(-.6,prev,1.7+s.ground(prev),a,b,.102*(1-u),frame);
        // Two leaders bend back along the arc of the jump.
        const lean=sin(PI*u)*(z-prev)*.42;
        for (let d=-1;d<=1;d+=2) {
          bolt(-.7,a+d,b+1.1,a+d*.5-lean,b+3,.067,frame+d);
          bolt(-.71,a+d*.62,b+.1,a+d*1.14-lean,b+2.35,.034,frame+7*d);
        }
      } else {
        const w=1-ramp(t,end,end+.24);
        bolt(-.86,z,y,z,y+h,.24*w,frame,hot?edge:sky);
        for (let d=-1;d<=1;d+=2) {
          bolt(-.78,z+d*r,y,z,y+h*.79,.106*w,frame+d,hot?edge:sky);
          bolt(.18,z+d*r,y,z+d*r*.68,y+h*.39,.057*w,frame+d*3,hot?edge:ice);
          bolt(-.73,z,y+h*.92,z+d*r*.86,y+h*.64,.049*w,frame+5*d,ice);
          bolt(-.67,z+d*r*.89,y+.02,z+d*r*.24,y+h*.31,.041*w,frame+8*d,ice);
        }
      }
      if (i===2 || t<end) {
        const scale=i===2 ? 1-ramp(t,hit,end) : 1;
        if (scale>0) bull(a,b,scale*(1.18+.23*sin(PI*u)),.21*sin(PI*u)*(i===1?-1:1),hot,v);
      }
    }
    petals.end();
    ink.finish();
    glow.finish();
  }
  return {root,draw};
}
