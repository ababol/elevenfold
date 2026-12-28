// The Eagle of Zeus turns broadside to show the full span of his cloak.
const rule = ATTACKS.sky, {sin, cos, PI, max, min} = Math;
export const size = {hw: 38, h: 80, aim: 42}, stride = 2.54;
export const hits = {strike: .7, special: rule.hit, drop: .9};
export const clips = {
  arrive: {time: 1.8}, idle: {time: 4, loop: true},
  walk: {loop: true, stride, speed: 1.9, time: stride/1.9},
  strike: {time: 1.2, blend: .1}, special: {time: rule.time, blend: .08},
  hurt: {time: .35, blend: .04}, dazed: {time: 2.4, loop: true}, fall: {time: 1.5, blend: .08}
};
function side(d, name) {
  return {d, wing:'wing'+name, fan:'fan'+name, flash:'flash'+name, eye:'eye'+name, hip:'leg'+name, knee:'shin'+name,
    sole:[d*.39,0,.12], goal:[0,0,0], options:{foot:'foot'+name,pitch:0,yaw:0,way:[0,0,-1]}};
}
const sides = [side(1,'L'),side(-1,'R')];
function pulse(t,a,b,c,d,H) {
  return H.ramp(t,a,b)-H.ramp(t,c,d);
}
export function pose(J, clip, t, s, H) {
  const {ramp,ring}=H;
  let y=0, z=0, lean=0, nod=0, bank=0, jaw=0, crest=0, look=0, blink=0;
  let charge=0, show=0, lift=0, trail=0, tail=0, tuck=0, land=0, down=0;
  const phase=s.run/stride, beat=2*PI*phase;
  if (clip==='idle') {
    lean=-.064*pulse(t,0,.84,1,1.94,H);
    look=.47*pulse(t,1.97,2.18,2.77,3.06,H);
    blink=pulse(t,2.63,2.69,2.72,2.81,H);
    crest=.18*pulse(t,3.11,3.23,3.24,3.65,H);
  } else if (clip==='walk') {
    y=-.064-.061*cos(2*beat-.24);
    J.body.position.x+=.094*sin(beat);
    lean=-.154+.029*sin(2*beat-.68);
    nod=.036*sin(2*beat-1.42);
    look=.19+.245*cos(beat);
    tail=.114+.094*sin(2*beat-1.7);
    trail=-.036+.037*sin(2*beat-1.68);
    crest=.061*sin(2*beat-2);
  } else if (clip==='arrive') {
    const bow=1-ramp(t,.19,.64), call=pulse(t,.32,.65,1.04,1.55,H);
    show=pulse(t,.16,.63,1.14,1.73,H);
    lift=.84*show+.11*pulse(t,.47,.74,.74,1,H);
    trail=-.26*pulse(t,.26,.56,.58,.86,H)+.28*pulse(t,1.18,1.45,1.5,1.79,H);
    y=-.39*bow+.08*show-.14*pulse(t,1.22,1.54,1.54,1.8,H);
    lean=.37*bow-.13*show;
    nod=.48*bow-.49*call;
    jaw=.79*call; tail=.24*bow;
  } else if (clip==='strike') {
    const high=pulse(t,0,.43,.55,hits.strike,H), peck=pulse(t,.55,hits.strike,.82,1.18,H);
    const jolt=ring(t-hits.strike,49,17);
    y=.06*high-.28*peck;
    z=-.21*high+.43*peck;
    lean=-.36*high+1.02*peck;
    nod=-.55*high+.44*peck+.12*jolt;
    jaw=.71*pulse(t,.17,.49,.63,.735,H);
    lift=.48*high+.51*peck;
    trail=.35*pulse(t,.63,.79,.84,1.16,H);
    tail=.84*peck;
    crest=-.28*high+.27*peck;
  } else if (clip==='special') {
    const {up,down:drop,hit,bolt}=rule;
    const wind=pulse(t,0,up-.17,up-.07,up+.1,H);
    const soar=pulse(t,up-.06,up+.19,rule.gone,drop,H);
    const dive=pulse(t,rule.gone,drop,hit,hit+.09,H);
    land=pulse(t,hit-.045,hit+.085,hit+.13,bolt,H);
    const thunder=pulse(t,hit+.09,bolt,bolt+.16,rule.until,H);
    show=pulse(t,.06,up-.29,bolt+.19,rule.until,H);
    lift=1.1*wind+.39*soar+1.47*dive+.68*land+.86*thunder;
    trail=.075*show-.48*wind*ramp(t,0,.4)*(1-ramp(t,.41,.69))-.12*soar;
    lean=.29*wind-.27*soar+.16*dive+.26*land-.14*thunder;
    nod=.26*wind-.76*soar+.72*dive+.46*land-.41*thunder;
    jaw=.64*thunder+.36*soar;
    y=-.408*wind+.083*soar-.52*land+.063*thunder;
    tuck=pulse(t,up,up+.29,drop,hit,H);
    charge=pulse(t,.29,up-.07,up,up+.26,H)+pulse(t,hit+.07,bolt,bolt+.14,bolt+.35,H);
    // Leave the foreground to the victim during the central strike.
    J.base.position.x-=1.04*pulse(t,drop,hit,bolt+.03,rule.until,H);
    tail=.28*wind+.31*land;
  } else if (clip==='hurt') {
    const k=pulse(t,0,.079,.09,.35,H);
    z=-.17*k; lean=-.25*k; nod=-.49*k; blink=k;
  } else if (clip==='dazed') {
    const a=2*PI*t/2.4;
    y=-.42+.052*cos(2*a);
    lean=.47; nod=.81+.18*sin(2*a);
    look=.41+.28*sin(a); bank=.35*cos(a);
    jaw=.37; crest=.33*sin(2*a-.72); tail=.31;
    lift=.15; blink=.73;
  } else if (clip==='fall') {
    const rear=pulse(t,0,.18,.23,.49,H), crash=ramp(t,.39,hits.drop);
    const bounce=pulse(t,.9,.99,.99,1.23,H);
    down=ramp(t,.23,.87);
    lean=-.32*rear+1.55*crash-.14*bounce;
    y=-.245*down+.113*bounce;
    nod=-.47*rear+.474*crash-.25*bounce;
    blink=down; tail=.13*down;
    lift=.53*rear+.08*crash;
  }
  J.body.position.y+=y;
  J.body.position.z+=z;
  J.breast.rotation.set(lean,1.28*show,0,'YXZ');
  J.head.rotation.set(nod-lean,look-1.02*show,bank,'YXZ');
  J.crest.rotation.x=crest;
  J.jaw.rotation.x=jaw;
  J.tail.rotation.x=tail-.26*(1-show)*(1-down);
  J.tail.scale.z=.78+.22*show;
  for (let i=0;i<2;i++) {
    const f=sides[i], d=f.d;
    J[f.eye].scale.y=1-.96*blink;
    const fold=1-show;
    J[f.flash].scale.setScalar(max(.001,charge));
    J[f.wing].rotation.set(lift-.334*fold-.55*lean,-d*1.48*show,0,'YXZ');
    J[f.wing].scale.set(1,.922+.418*show,.91+1.1*show);
    J[f.fan].rotation.x=trail-.49*fold+.56*down;
    let dz=.21*d-.71*down+.31*d*show, dy=.37*tuck, pitch=.84*tuck;
    if (clip==='walk') {
      const a=H.frac(phase+.5*i), u=max(0,(a-.6)/.4);
      dz=(a<.6 ? .3-a : .6*(H.soft(u)-.5))*stride;
      dy=.394*sin(PI*u);
      pitch=dy*(.29+1.2*cos(PI*u));
    }
    f.goal[0]=d*(.39+.29*down+.16*land);
    f.goal[1]=dy; f.goal[2]=.12+dz;
    f.options.pitch=pitch; f.options.yaw=d*.12;
    H.limb(f.hip,f.knee,f.sole,f.goal,f.options);
  }
}

// Sample both damage windows once. Only the target and the road move.
function windowAt(start, limit) {
  const centre={at:[0]}, area=rule.danger(start,centre)[0];
  let a=start, b=limit;
  for (let i=0;i<48;i++) {
    const t=(a+b)/2;
    if (rule.danger(t,centre).length) a=t; else b=t;
  }
  return {r:area.r, height:area.y1, end:b};
}

export function effect(T, kit) {
  const {up,gone,down,hit,bolt,until}=rule, lock=rule.lock[0];
  const slam=windowAt(hit,bolt), fork=windowAt(bolt,until);
  const {ramp,rand,clamp}=kit;
  const root=new T.Group(), geo=new T.BufferGeometry(), mat=kit.paint(0xffffff,{alpha:.999});
  mat.vertexColors=true; mat.forceSinglePass=true;
  const pos=new T.BufferAttribute(new Float32Array(2500*9),3);
  const rgba=new T.BufferAttribute(new Float32Array(2500*12),4);
  geo.setAttribute('position',pos);
  geo.setAttribute('color',rgba);
  const mesh=new T.Mesh(geo,mat);
  root.renderOrder=4;
  mesh.frustumCulled=false;
  root.add(mesh);
  const white=new T.Color(0xfffee1), gold=new T.Color(0xffc15b), hot=new T.Color(0xff3b2f);
  const ice=new T.Color(0xc3e6ff), haze=new T.Color(0xb596c9), dark=new T.Color(0x291734);
  let count, x, alpha, color;
  function point(z,y) {
    pos.setXYZ(count,x,y,z);
    rgba.setXYZW(count++,color.r,color.g,color.b,alpha);
  }
  function strip(z,y,w,Z,Y,W) {
    point(z-w,y); point(z+w,y); point(Z+W,Y);
    point(Z+W,Y); point(Z-W,Y); point(z-w,y);
  }
  // The passing bird casts a single cut silhouette across the cloud.
  const contour=[0,1.35,.24,1.19,.33,.51,1.38,.86,2.52,1.66,2.01,.71,
    2.53,1,1.98,.12,2.26,.19,1.72,-.54,.41,-.49,.62,-1.23,0,-1];
  function shadow(t,s,at) {
    const drift=ramp(t,up+.14,lock-.16), k=ramp(t,gone,hit);
    const mid=at*drift, w=(.55+.81*drift+.57*k)*ramp(t,up,up+.18);
    const beat=sin(2*PI*ramp(t,gone,lock));
    const height=.53+.69*k;
    alpha=.87*(1-ramp(t,down+.12,hit));
    color=dark;
    for(let d=-1;d<=1;d+=2) {
      for(let i=0;i<contour.length-2;i+=2) {
        x=0; point(mid,s.ground(mid)+.29);
        for(let j=i;j<=i+2;j+=2) {
          const u=contour[j], z=mid+d*w*u;
          const v=contour[j+1]+(.26*beat+.08)*u;
          x=-v*1.22;
          point(z,s.ground(z)+.29+height*.21*v);
        }
      }
    }
  }
  // Lit scallops break from the cloud lip in a widening circle.
  function crater(s,z,age) {
    const spread=ramp(age,-.08,.32);
    for(let j=0;j<20;j++) {
      const a=j*PI/10, u=clamp(age/(.37+.24*rand(j,31)));
      if(u>=1) continue;
      const far=cos(a), span=slam.r*(.81+.82*spread);
      const centre=z+span*sin(a);
      x=.47*far*span;
      const y=s.ground(centre)+.04+4*u*(1-u)*(.22+.89*rand(j,11))*(1-.64*far);
      const r=(.32+.41*rand(j,2))*(1-u*u)*(.61+spread*.55);
      for(let i=0;i<13;i++) {
        const b=i*PI*2/13, c=(i+1)*PI*2/13;
        const rb=r*(1+.14*cos(5*b+j)), rc=r*(1+.14*cos(5*c+j));
        alpha=.92*(1-u*u); color=ice; point(centre,y);
        color=sin(b)>0?white:haze; point(centre+rb*cos(b),y+.69*rb*sin(b));
        color=sin(c)>0?white:haze; point(centre+rc*cos(c),y+.69*rc*sin(c));
      }
    }
  }
  function flash(s,z,age) {
    const f=1-ramp(age,0,.24), y=s.ground(z);
    for(let j=0;j<2;j++) {
      x=j?.81:-1.84;
      for(let i=0;i<24;i++) {
        const a=i*PI/12, b=(i+1)*PI/12;
        color=ice; alpha=f*(j?.68:.54);
        point(z,y+.23);
        alpha=0;
        point(z+6.6*cos(a),y+.23+(j?.86:7)*sin(a));
        point(z+6.6*cos(b),y+.23+(j?.86:7)*sin(b));
      }
    }
  }
  // A downstroke rolls the vapour into two breakers with warm lit rims.
  function wind(s,age,z,scale) {
    const f=clamp(age/.74), lift=ramp(f,0,.37);
    for(let d=-1;d<=1;d+=2) {
      const centre=z+d*scale*(.47+3.46*f*(2-f));
      const h=s.ground(centre), r=scale*lift*(1-f*f);
      x=-.47;
      for(let j=0;j<2;j++) {
        color=j?white:haze;
        alpha=(j?.89:.69)*(1-ramp(f,.43,1));
        let p=z+d*.35, q=h+.02, w=0;
        for(let i=1;i<=24;i++) {
          const u=i/24, a=u*7.42-1.96, b=(1-u*.86)*r;
          const Z=centre+d*(1.17*b*cos(a)-1.44*(1-u)**7);
          const Y=h+r*.91+b*sin(a);
          const W=r*(j?.13:.41)*(1-u)*(.87+.16*cos(u*34));
          strip(p,q,w,Z,Y,W);
          p=Z; q=Y; w=W;
        }
      }
    }
  }
  // The lightning splits into two narrow barbs either side of the main stroke.
  function lightning(s,t,z,r,height,d,live,energy) {
    const seed=Math.floor(22*t)+d*19, base=s.ground(z);
    x=-.54;
    for(let j=-1;j<=1;j++) {
      for(let layer=0;layer<3;layer++) {
        let p=z+j*r*.87, q=s.ground(p), w=0;
        const width=(j?.069:.16)*energy*(layer===0?2.45:layer===1?1:.52);
        color=layer===2?white:live?hot:ice;
        alpha=(layer===0?.19:layer===1?.96:1)*energy;
        for(let i=1;i<=12;i++) {
          const u=i/12, g=j?u*.58:u;
          const Z=z+r*(j*(.87-1.5*g)+d*(.21*sin(g*13)+.59*(rand(i,seed+j)-.5)));
          const Y=base+height*g;
          const W=width*(.72+.54*rand(seed,i))*(1-.63*u);
          strip(p,q,w,Z,Y,W);
          p=Z; q=Y; w=W;
        }
      }
    }
  }
  function sparks(s,z,age,r,seed) {
    x=.34;
    for(let i=0;i<22;i++) {
      const u=(age-rand(i,seed)*.059)/(.28+.33*rand(seed,i));
      if(u<=0 || u>=1) continue;
      const d=i%2?1:-1, span=d*(.58+rand(i,21)*1.81)*r;
      const lift=.48+rand(i,14)*1.43;
      const p=z+span*(.19+u), q=s.ground(p)+4*lift*u*(1-u);
      const w=.063*(1-u);
      alpha=1-u*u;
      color=i%3?gold:white;
      point(p-w,q);point(p+w,q);point(p+span*.066,q+.47*(1-u)*(1-2*u));
    }
  }
  function draw(t,s) {
    const at=s.at[0];
    count=0;
    if(t>up && t<hit) shadow(t,s,at);
    if(t>up && t<up+.74) {
      wind(s,t-up,0,1);
      sparks(s,0,t-up,1.41,31);
    }
    if(t>=hit && t<hit+.74) {
      if(t<hit+.24) flash(s,at,t-hit);
      crater(s,at,t-hit);
      wind(s,t-hit,at,.68);
      sparks(s,at,t-hit,slam.r,17);
    }
    for(let d=-1;d<=1;d+=2) {
      if(t>=down && t<slam.end) {
        const live=t>=hit;
        lightning(s,t,at+d*.71*slam.r,.29*slam.r,slam.height,d,live,live?1:.5*ramp(t,down,hit));
      }
      const z=at+d*rule.side;
      if(t>=hit && t<fork.end+.2) {
        const live=t>=bolt && t<fork.end;
        const k=t<bolt?.34*ramp(t,hit,bolt):1-ramp(t,fork.end,fork.end+.2);
        lightning(s,t,z,fork.r,fork.height,d,live,k);
      }
      if(t>=bolt && t<bolt+.24) flash(s,z,t-bolt);
      if(t>=bolt && t<until) sparks(s,z,t-bolt,fork.r,37+d);
    }
    geo.setDrawRange(0,count);
    mesh.visible=count>0;
    pos.needsUpdate=rgba.needsUpdate=true;
  }
  return {root,draw};
}
