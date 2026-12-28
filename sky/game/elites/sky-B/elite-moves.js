// Brontes sets down his travelling forge, then hammers out three thunderbolts.
const rule = ATTACKS.sky, {sin, cos, PI, max, min} = Math;
export const size = {hw: 42, h: 78, aim: 43}, stride = 2.24;
export const hits = {strike: .7, special: rule.blows[0], drop: .9};
export const clips = {
  arrive: {time: 1.8}, idle: {time: 4, loop: true},
  walk: {loop: true, stride, speed: 2, time: stride/2},
  strike: {time: 1.2, blend: .1}, special: {time: rule.time, blend: .08},
  hurt: {time: .35, blend: .04}, dazed: {time: 2.4, loop: true}, fall: {time: 1.5, blend: .08}
};

const way = [0,0,1];
const feet = ['L','R'].map((side,i) => {
  const x = i ? -.5 : .5;
  return {hip:'leg'+side, knee:'knee'+side, end:[x,0,0], goal:[x,0,0], opt:{way,foot:'boot'+side,pitch:0}};
});
const grip = [1.17,1.68,.58], hand = [0,0,0], wrist = {way,foot:'handL',pitch:0,yaw:0};

const farGrip=[-1.17,1.68,.58], reach=[0,0,0], farWrist={way,foot:'handR'};
const pulse=(t,a,b,c,d)=>smooth(t,a,b)-smooth(t,c,d);
function smooth(t,a,b) {
  const x=max(0,min(1,(t-a)/(b-a)));
  return x*x*(3-2*x);
}

export function pose(J, clip, t, s, H) {
  const {ramp,limb,frac,soft,ring} = H;
  let dy=0, dz=0, lean=0, nod=0, sway=0, beard=0, blink=0;
  let y=1.77, z=.82, pitch=.48, yaw=0;
  const walk=clip==='walk', phase=s.run/stride, a=2*PI*phase;
  let forge=0, brace=0, width=1.17;
  let buckle=0, crash=0, look=.72, tilt=0, stomp=0, offArm=0;
  if (clip==='idle') {
    const breath=pulse(t,0,.91,1,2.1);
    lean=-.057*breath;
    nod=.08*breath;
    y+=.09*breath;
    blink=pulse(t,2.17,2.25,2.27,2.44);
    pitch-=.18*pulse(t,2.82,3.18,3.26,4);
  }
  if (clip==='arrive') {
    const rise=ramp(t,0,.68), show=pulse(t,.17,.81,1.04,1.62);
    stomp=ramp(t,.66,1.16);
    const stamp=pulse(t,1.02,1.18,1.22,1.68);
    dy=-.37*(1-rise)-.27*stamp;
    lean=.4*(1-rise)-.2*show+.17*stamp;
    nod=.31*(1-rise)-.34*show+.25*stamp;
    look+=.28*show;
    y+=1.75*show-.36*(1-rise)-.14*stamp;
    z+=.55*show;
    pitch-=1.62*show;
    offArm=.77*show;
    beard=.45*pulse(t,1.08,1.28,1.29,1.75);
  }
  if (clip==='strike') {
    const draw=pulse(t,0,.48,.54,.7), slam=pulse(t,.54,.7,.84,1.2);
    const bounce=pulse(t,.73,.81,.82,.98);
    lean=-.255*draw+.54*slam;
    dy=-.31*slam+.09*bounce;
    dz=-.18*draw+.31*slam;
    nod=.07*draw+.31*slam;
    y+=1.97*draw-.14*slam;
    z+=.06*draw+.96*slam;
    pitch-=2.29*draw-.18*slam+.17*bounce;
    beard=.52*pulse(t,.6,.77,.81,1.17);
    offArm=.93*slam;
  }
  if (clip==='hurt') {
    const recoil=pulse(t,0,.078,.099,.35);
    dy=-.13*recoil;
    lean=-.19*recoil;
    nod=-.32*recoil;
    blink=recoil;
    pitch-=.26*recoil;
  }
  if (clip==='dazed') {
    const turn=t*2*PI/clips.dazed.time;
    dy=-.33+.044*cos(2*turn);
    lean=.37+.12*sin(turn);
    nod=.45+.21*cos(2*turn);
    sway=.18*sin(turn);
    tilt=.34*cos(turn);
    look+=.34*sin(turn+.56);
    blink=.53-.29*cos(2*turn);
    y=1.27; pitch=.384;
    z+=.08*sin(turn);
    beard=-.4+.2*cos(2*turn-.67);
    offArm=.6;
  }
  if (clip==='fall') {
    const rear=pulse(t,0,.18,.23,.47), spring=pulse(t,.87,.949,.95,1.15);
    buckle=ramp(t,.18,.57);
    crash=ramp(t,.53,.87);
    dy=-.58*buckle+.083*spring+.135*sin(PI*buckle);
    dz=-.17*rear-.18*buckle;
    lean=-.27*rear+.32*buckle+.974*crash-.139*spring;
    nod=-.38*rear+.28*buckle+.076*crash;
    tilt=.34*crash;
    look+=.4*crash;
    blink=ramp(t,.54,.77);
    beard=-.47*crash;
    y+=.6*rear-.59*buckle-.528*crash+.14*spring;
    z+=.33*buckle+.55*crash;
    pitch-=.8*rear+.29*buckle+.204*crash;
    offArm=-.87*crash;
  }
  if (clip==='special') {
    // Throw the anvil over the far shoulder. Catch it again by the heel.
    const first=rule.blows[0], last=rule.blows[2];
    forge=pulse(t,.16,first-.42,last+.43,rule.time-.16);
    brace=pulse(t,0,.16,first-.34,first-.08)+pulse(t,last+.13,last+.43,rule.time-.16,rule.time);
    const plant=pulse(t,first-.56,first-.42,first-.39,first-.19);
    const haul=pulse(t,last+.19,last+.48,last+.54,last+.81);
    dy-=.25*plant+.32*haul;
    lean+=.35*plant+.38*haul;
    nod=-.32*sin(PI*forge)+.17*forge;
    beard=.33*plant-.31*haul;
    for(let i=0;i<rule.blows.length;i++) {
      const high=rule.high[i], u=t-rule.blows[i];
      const wind=pulse(u,i===0?-.98:-.65,-.29,-.16,0);
      const hit=pulse(u,-.16,0,.105,.36);
      const jar=ring(u,49,14)*ramp(u,-.02,.01)*(1-ramp(u,.13,.32));
      dy+=(high ? .052:-.23)*wind-.27*hit-.056*jar;
      dz-=.21*wind;
      lean-=(high ? .21:.07)*wind;
      lean+=.42*hit+.037*jar;
      nod-=(high ? .43:.1)*wind;
      nod+=.19*hit;
      beard+=.37*pulse(u,-.07,.08,.105,.37);
      y+=(high?2.16:-.51)*wind+.074*hit-.042*jar;
      z-=(high ? .98:1.75)*wind+.47*hit;
      pitch-=(high?2.26:.12)*wind+.442*hit;
      yaw+=high?0:PI*wind;
      width-=.46*hit;
      if(high) {
        J.socketL.rotation.y=-.72*wind;
        z-=.4*sin(PI*wind);
      }
    }
  }
  if (walk) {
    dy=-.12-.075*cos(2*a-1);
    sway=.094*sin(a);
    lean=.064+.046*sin(2*a);
    nod=.055*sin(2*a-.85);
    beard=.12*sin(2*a-1.6);
    y+=dy+.068*sin(a);
    z-=.31*cos(a);
    pitch+=.126*sin(a-.53);
    J.armR.rotation.x=-.44*cos(a);
  }
  J.body.position.set(sway,1.42+dy,dz);
  J.chest.rotation.x=lean;
  J.armR.rotation.x+=offArm-lean;
  // Face slightly out of the picture on either march. The outer group turns in redmoon.js.
  const facing=J.base.parent?.parent?.parent?.rotation.y ?? -1.39;
  J.head.rotation.set(nod-lean,-look*sin(facing),tilt,'XYZ');
  J.apron.rotation.x=-.48*buckle-.18*crash;
  J.beard.rotation.x=beard;
  J.eye.scale.y=1-.96*blink;
  J.forge.position.set(sway,1.65+dy+.67*cos(lean)+1.34*sin(lean),dz+.67*sin(lean)-1.34*cos(lean));
  J.forge.rotation.x=lean;
  if(buckle) {
    const drop=ramp(t,.24,.71);
    const tip=ramp(t,.18,.38), v=J.forge.position;
    v.z+=(-1.34-.72*buckle-v.z)*tip;
    v.y+=(2.32*(1-drop)+.154*pulse(t,.71,.79,.79,.93)-v.y)*tip;
    J.forge.rotation.x=lean*(1-tip)-.36*sin(PI*drop);
  }
  if(forge || brace) {
    const lift=sin(PI*forge), f=J.forge, v=f.position;
    v.x=v.x*(1-forge)-.98*lift+.32*forge;
    v.y=v.y*(1-forge)+lift*(2.08+2.06*forge);
    v.z+=(rule.from+.2-v.z)*forge;
    f.rotation.set(lean*(1-forge)+.11*lift,PI*forge,0);
    // The free hand eases out from the shoulder even as the torso rotates.
    const freeY=1.65+dy+1.12*cos(lean)-1.09;
    const freeZ=dz+1.12*sin(lean)+.58;
    reach[0]=-1.17+brace*(.54+.48*v.x-.87*lift);
    reach[1]=freeY+brace*(v.y+.57-.7*lift+.52*forge-freeY);
    reach[2]=freeZ+brace*(v.z-freeZ-.37*forge);
    J.socketR.rotation.y=1.42*brace;
    limb('armR','elbowR',farGrip,reach,farWrist);
  }
  for(let i=0;i<2;i++) {
    const f=feet[i], p=frac(phase+.5*i), u=max(0,(p-.6)/.4);
    f.goal[1]=walk ? .28*sin(PI*u):0;
    f.goal[2]=walk?stride*(p<.6?.3-p:.6*soft(u)-.3):i?-.34:.34;
    f.opt.pitch=walk ? .22*sin(2*PI*u):0;
    if(!i && clip==='arrive') {
      f.goal[1]=.54*sin(PI*stomp);
      f.goal[2]-=.7*(1-stomp);
    }
    if(buckle) {
      f.goal[2]-=(i?1.19:1.86)*buckle;
      f.goal[1]=.401*buckle+.254*sin(PI*buckle);
      f.opt.pitch=.686*buckle;
    }
    limb(f.hip,f.knee,f.end,f.goal,f.opt);
  }
  hand[0]=width+sway; hand[1]=y; hand[2]=z;
  wrist.pitch=pitch; wrist.yaw=yaw;
  limb('armL','elbowL',grip,hand,wrist);
}

// The bright metal is inside the hit window. Only thin blue arcs trail behind.
export function effect(T, kit) {
  const {rule,paint,rand}=kit;
  const windows=rule.blows.map((t,i)=>rule.danger(t).find(w=>w.n===i));
  const root=new T.Group(), g=new T.BufferGeometry(), mat=paint('#ffffff',{alpha:.998});
  const pos=new T.BufferAttribute(new Float32Array(9*256),3);
  const rgb=new T.BufferAttribute(new Float32Array(pos.array.length),3);
  g.setAttribute('position',pos);
  g.setAttribute('color',rgb);
  mat.vertexColors=true;
  mat.forceSinglePass=true;
  const mesh=new T.Mesh(g,mat);
  mesh.frustumCulled=false;
  root.add(mesh);
  const [red,amber,white,ice,blue]=[0xff3b2f,0xffbd55,0xfffbe0,0xacebff,0x6772eb].map(c=>new T.Color(c));
  let n=0, x=0;
  function point(z,y,c) {
    pos.setXYZ(n,x,y,z);
    rgb.setXYZ(n++,c.r,c.g,c.b);
  }
  function needle(z,y,h,k,w,c,d) {
    const l=w/max(1e-8,Math.hypot(h,k)), a=z+.32*h, b=y+.32*k;
    point(z,y,c); point(a-l*k,b+l*h,d); point(a+l*k,b-l*h,d);
    point(z+h,y+k,c); point(a-l*k,b+l*h,d); point(a+l*k,b-l*h,d);
  }
  // Lightning with a sharp reversed middle stroke.
  function fork(z,y,h,k,w,c,d) {
    const l=w/max(1e-8,Math.hypot(h,k)), a=z+.38*h, b=y+.38*k;
    const u=a-l*k, v=b+l*h, r=a+l*k, s=b-l*h;
    point(z,y,c); point(u,v,d); point(u+.32*h,v+.32*k,c);
    point(u+.32*h,v+.32*k,c); point(r,s,d); point(u,v,d);
    point(r,s,d); point(r+.32*h,s+.32*k,c); point(u+.32*h,v+.32*k,c);
    point(z+h,y+k,c); point(r,s,d); point(r+.32*h,s+.32*k,c);
  }
  // Swept shards of cloud at the foot of the anvil.
  function plant(age) {
    if(age<0 || age>.42) return;
    const u=age/.42, rise=4*u*(1-u);
    x=.39;
    for(let i=0;i<13;i++) {
      const d=i%2?1:-1, k=rand(i,7);
      const z=rule.from+.2+d*(.19+u*(1+k)), y=.034+rise*k*.61;
      needle(z,y,d*(.86-.58*u),rise*k*.28,.113*(1-u),ice,white);
    }
  }
  function blow(age,i,z) {
    x=.58;
    const u=age/.32, flash=1-u;
    // A stroke climbs to the high bolt. Both low ones spill off the horn.
    if(z!==null && age>.01) {
      const d=windows[i], h=d.y0+(d.y1-d.y0)*.52-1.18;
      for(let j=0;j<2;j++) {
        const w=(j ? .083:.185)*flash;
        fork(rule.from+.33,1.18,z-rule.from-.33,h+.114*sin(age*53),w,j?white:ice,j?white:blue);
      }
    }
    for(let j=0;j<16;j++) {
      const a=rand(j,i)*3.9-.48, h=cos(a), k=sin(a);
      const r=u*(1.1+1.6*rand(j,i+4));
      needle(rule.from+.36+r*h,1.18+r*k-1.6*u*u,h*flash*.57,k*flash*.59,.06*flash,amber,white);
    }
    if(u<.55) for(let j=0;j<9;j++) {
      const a=2*PI*j/9+.04*i, r=(1-.87*u)*(j%2?1.82:.92);
      needle(rule.from+.36,1.18,r*cos(a),r*sin(a),.145*(1-u),amber,white);
    }
  }
  function bolt(t,i,z,s,age) {
    const w=windows[i], high=rule.high[i], r=w.r, h=w.y1-w.y0;
    const bottom=s.ground(z)+w.y0, y=bottom+.5*h;
    const beat=sin(age*45), span=min(z-rule.from,3.5);
    x=-.46;
    for(let j=0;j<2;j++) {
      let a=z, b=y+(j?1:-1)*.18*h;
      for(let k=1;k<=10 && span>0;k++) {
        const f=k/10, v=z-span*f*(1-j*.25);
        const q=s.ground(v)+w.y0+h*(.5+.23*(j?1:-1)+.16*sin(t*53+k*4.4+j));
        const width=(1-.86*f)*(j ? .04:.066);
        needle(a,b,(v-a)*1.15,(q-b)*1.15,width,blue,ice);
        a=v; b=q;
      }
    }
    x=-.21;
    for(let j=0;j<3;j++) {
      const scale=1-.18*j, c=j===0?red:j===1?amber:white;
      if(high) {
        fork(z-.46*r,bottom+h,.92*r,-h,.5*r*scale**2,c,c);
        fork(z-.99*r,bottom+.84*h,1.86*r,-.6*h,.21*r*scale**2,c,c);
      } else {
        const count=i===0?2:3;
        for(let k=0;k<count;k++) {
          const d=k/(count-1)-.5;
          fork(z-r,y+d*h,2*r,-d*h*(i===0?1:.4)+.04*beat,.195*scale**2,c,c);
        }
      }
    }
  }
  function draw(t,s) {
    n=0;
    plant(t-rule.blows[0]+.42);
    for(let i=0;i<rule.blows.length;i++) {
      const age=t-rule.blows[i], z=rule.bolt(t,i);
      if(age>=0 && age<.32) blow(age,i,z);
      if(z!==null) bolt(t,i,z,s,age);
    }
    mesh.visible=n>0;
    g.setDrawRange(0,n);
    pos.needsUpdate=rgb.needsUpdate=true;
  }
  return {root,draw};
}
