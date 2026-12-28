// Briareos walks in profile with the fan of hands turned toward the road.
import {Quaternion} from 'three';
import {step} from './foe-gait.js';
const rule = ATTACKS.sky, {sin, cos, PI, max, min} = Math;
export const size = {hw:44,h:80,aim:42}, stride = 1.68;
export const hits = {strike:.7, special:rule.close[0], drop:.9};
export const clips = {
  arrive:{time:1.8}, idle:{time:4,loop:true}, walk:{loop:true,stride,speed:1.9,time:stride/1.9},
  strike:{time:1.2,blend:.1}, special:{time:rule.time,blend:.09},
  hurt:{time:.35,blend:.04}, dazed:{time:2.4,loop:true}, fall:{time:1.5,blend:.12}
};
const shoulder=new Quaternion(), joint=new Quaternion(), palm=new Quaternion();
const grips=[1,-1].map((w,i)=>({arm:i?'arm11':'arm5',elbow:i?'elbow11':'elbow5',foot:i?'hand11':'hand5',
  end:[.32,.45,w*1.23], goal:[0,.45,0],way:[0,0,w]}));
// Absolute pitches of each link in the fan plane. A positive angle opens out.
const rad=PI/180, hands=Array.from({length:12},(_,k)=>({
  arm:'arm'+k, elbow:'elbow'+k, hand:'hand'+k, i:k%6, side:k<6?1:-1
}));
const rake=[-46,8,47,76,121,180];
function pulse(t,a,b,c,d,ramp) { return ramp(t,a,b)-ramp(t,c,d); }
export function pose(J, clip, t, s, H) {
  const phase=s.run/stride, beat=2*PI*phase, walk=clip==='walk';
  const {ramp,ring}=H, arrive=clip==='arrive', big=clip==='special', fall=clip==='fall';
  // The host turns the whole rig. Keep the two ranks broadside on either bank.
  const turn=J.base.parent?.parent?.parent?.rotation.y ?? -PI/2+.18, dir=turn>0?-1:1;
  let dy=0, push=0, lean=0, nod=0, spread=0, fold=0, brace=0, slam=0, raise=0, sink=0;
  let loose=0, tilt=0, crown=0, drop=0;
  if(walk) {
    dy=-.074-.065*cos(2*beat-1.6);
    J.body.position.x+=.09*sin(beat);
    lean=.046*sin(beat);
    nod=.07*sin(2*beat-.6);
  } else if(clip==='idle') {
    dy=.037*sin(PI*t);
    nod=.04*sin(PI*t);
  } else if(arrive) {
    fold=1-ramp(t,.28,.96);
    spread=pulse(t,.47,.95,1.08,1.8,ramp);
    dy=-.68*fold+.12*spread-1.42*(1-ramp(t,0,.54));
    nod=.48*fold-.32*spread;
    crown=.25*spread;
  } else if(clip==='strike') {
    brace=pulse(t,0,.49,.535,.69,ramp);
    slam=pulse(t,.53,hits.strike,.87,1.2,ramp);
    dy=-.13*brace-.22*slam;
    push=-.26*brace+.86*slam;
    lean=-.22*brace+.24*slam;
    nod=.21*brace+.19*slam;
    crown=.06*ring(t-hits.strike)*slam;
  } else if(big) {
    const first=rule.rise[0], second=rule.rise[1];
    raise=pulse(t,.06,.87,first-.26,first,ramp);
    sink=pulse(t,first-.26,first,rule.clap[1]+.14,rule.time,ramp);
    const haul=pulse(t,rule.clap[0]+.03,second-.24,second-.19,second,ramp);
    const hit=(ring(t-first)+ring(t-second))*sink;
    sink-=.5*haul;
    dy=.11*raise-.91*sink-.055*hit;
    nod=-.44*raise+.12*sink+.08*hit;
    push=.31*sink;
    crown=.16*raise+.09*sink+.16*haul;
    tilt=.22*sin(8*t)*sink;
  } else if(clip==='hurt') {
    const j=ring(t,20,9)*(1-ramp(t,.2,.35));
    push=-.22*j; nod=-.38*j; lean=-.1*j;
  } else if(clip==='dazed') {
    loose=1;
    dy=-.36+.07*sin(5*PI*t/3);
    tilt=.35*cos(5*PI*t/3);
    lean=.14*sin(5*PI*t/6);
    nod=.49+.08*sin(5*PI*t/3);
  } else if(fall) {
    drop=ramp(t,.25,.82);
    const flail=pulse(t,0,.26,.26,.68,ramp);
    dy=.14*flail-1.03*drop+.13*pulse(t,.82,.93,.93,1.16,ramp);
    lean=-.22*flail+.06*drop;
    nod=-.38*flail+.56*drop;
    fold=drop;
    spread=flail;
    crown=.38*flail-2.31*ramp(t,.68,1.19)+.21*pulse(t,1.19,1.29,1.29,1.49,ramp);
    J.moon.position.x+=.88*drop;
    J.moon.position.z-=dir*1.98*ramp(t,.42,1.24);
    tilt=-dir*1.21*ramp(t,.6,1.24);
  }
  J.body.position.y+=dy;
  J.body.position.z+=push;
  J.body.rotation.y=-PI/2-turn;
  J.chest.rotation.x=dir*lean;
  J.eyes.scale.y=1-.97*max(drop,loose,clip==='idle'?pulse(t,1.44,1.51,1.56,1.64,ramp):0);
  J.beard.rotation.z=-.49*nod;
  J.head.rotation.set(-.28*tilt,-dir*(.34+.23*sink),-nod);
  J.head.position.y-=.44*sink;
  J.head.position.x+=.38*sink;
  const count=walk?.5-.5*cos(beat*.5):clip==='idle'?pulse(t,0,.62,.97,1.63,ramp):0;
  J.count10.rotation.z=-1.24*count;
  J.count11.rotation.z=-1.35*max(0,2*count-1);
  J.count70.rotation.z=-.94*count;
  J.count71.rotation.z=-1.12*max(0,2*count-1);
  // As the top pair lets go, seat the crescent on the moving hairline.
  J.moon.position.x+=1.03*sink;
  J.moon.position.z+=dir*.29*sink;
  J.moon.position.y+=crown-.82*sink-1.08*sink*(1-sink);
  J.moon.rotation.x=tilt;
  for(let k=0;k<12;k++) {
    const h=hands[k], i=h.i, w=h.side, a=J[h.arm], b=J[h.elbow], c=J[h.hand];
    const A=Math.atan2(w*b.position.z,b.position.y)/rad;
    const B=Math.atan2(w*c.position.z,c.position.y)/rad;
    const C=rake[i];
    let u=A, v=B, f=C;
    if(i>0) {
      const sway=walk?sin(beat-.36*i)*w:0;
      u+=3*sway-(7+i*2)*spread;
      v+=5*sway+(8-i*2)*spread;
      f+=7*sway+(12-i*4)*spread;
      const gather=arrive?1-ramp(t,.16+.064*i,.74+.058*i):fold;
      u+=(126+7*i-u)*gather;
      v+=(45+20*i-v)*gather;
      f+=(75+13*i-f)*gather;
      u+=(119+9*i-u)*loose;
      v+=(67+18*i-v)*loose;
      f+=(128+9*i+12*sin(5*PI*t/3+i)-f)*loose;
      if(clip==='strike' && w===dir && i>=2 && i<5) {
        u+=(15+i*19-u)*brace;
        v+=(-70+i*21-v)*brace;
        f+=(-56+i*16-f)*brace;
        const tap=pulse(t,.44+.028*i,.56+.035*i,.79+.025*i,1.08+.03*i,ramp);
        u+=(76+4*i-u)*tap;
        v+=(106+i*2-v)*tap;
        f+=(68+i*4-f)*tap;
        a.position.z+=w*.165*tap;
      }
      // The rear hand rubs his temple. The fingers of the other hand count.
      if(i===1 && w!==dir) {
        const rub=walk?pulse(s.run%6,.16,.68,1.24,1.82,ramp):clip==='idle'?pulse(t,1.73,2.15,3.28,3.86,ramp):0;
        u+=(90-u)*rub;
        v+=(-22-v)*rub;
        f+=(-86+11*sin(21*(walk?s.run:t))-f)*rub;
        a.position.x+=.65*rub;
      }
      if(i===3 && w===dir) {
        const think=walk?pulse(s.run%6,2.8,3.53,4.87,5.69,ramp):clip==='idle'?pulse(t,.1,.51,1.04,1.64,ramp):0;
        u+=(164-u)*think;
        v+=(-52-v)*think;
        f+=(-98-f)*think;
        a.rotation.order='YXZ';
        a.rotation.y=-w*.65*think;
        a.position.x+=.44*think;
      }
      u+=(14+i*10-u)*raise;
      v+=(-10+10*i-v)*raise;
      f+=(-25+16*i-f)*raise;
    } else {
      u-=12*spread+7*raise;
      v+=12*spread+7*raise;
      f-=6*spread;
      u+=(118-u)*drop;
      v+=(70-v)*drop;
      f+=(124-f)*drop;
    }
    if(big) {
      const down=sink*(1+(i-2)*.23*(1-sink));
      u+=(112+i*5-u)*down;
      a.position.z+=w*(.44-.044*i)*down;
      v+=(162+i*3-v)*down;
      f+=(170+i*2-f)*down;
    }
    a.rotation.x=w*(u-A)*rad;
    b.rotation.x=w*(v-B-u+A)*rad;
    c.rotation.x=w*(f-C-v+B)*rad;
  }
  // Blend the supporting arms out of their stride as the whole wheel lifts.
  const planted=fall?0:arrive?ramp(t,.38,.71):big?1-pulse(t,0,.2,rule.time-.21,rule.time,ramp):1;
  for(let i=0;i<2 && planted>0;i++) {
    const l=grips[i], foot=step(phase+i*.5,.57,stride,.14);
    const d=(i?-1:1)*1.13+dir*(walk?foot.z:push*.78);
    const yaw=J.body.rotation.y;
    l.goal[0]=.32*cos(yaw)+d*sin(yaw);
    l.goal[1]=.45+(walk?.33*foot.up:0);
    l.goal[2]=d*cos(yaw)-.32*sin(yaw);
    l.yaw=yaw;
    l.pitch=walk?foot.pitch*.48:0;
    if(planted<1) {
      shoulder.copy(J[l.arm].quaternion);
      joint.copy(J[l.elbow].quaternion);
      palm.copy(J[l.foot].quaternion);
    }
    H.limb(l.arm,l.elbow,l.end,l.goal,l);
    if(planted<1) {
      J[l.arm].quaternion.slerp(shoulder,1-planted);
      J[l.elbow].quaternion.slerp(joint,1-planted);
      J[l.foot].quaternion.slerp(palm,1-planted);
    }
  }
}

// Both hands and the break in the cloud share one coloured triangle buffer.
export function effect(T, kit) {
  const {rule,ramp,rand}=kit;
  const root=new T.Group(), g=new T.BufferGeometry(), material=kit.paint('#ffffff');
  material.vertexColors=true;
  const P=new T.BufferAttribute(new Float32Array(1600*9),3).setUsage(T.DynamicDrawUsage);
  const C=new T.BufferAttribute(new Float32Array(1600*9),3).setUsage(T.DynamicDrawUsage);
  g.setAttribute('position',P); g.setAttribute('color',C);
  const mesh=new T.Mesh(g,material);
  mesh.frustumCulled=false;
  root.add(mesh);
  const palette=['#393454','#686294','#a49dcc','#e3d6ed','#fff1ce','#db8852','#ffc665','#ff3b2f','#ffb09a','#fffce9'].map(c=>new T.Color(c));
  const white=[0,1,2,3,4], gold=[0,5,5,6,4], blue=[0,0,1,1,2];
  let n=0, face=1, base=0, z=0, w=1, height=1, wide=1;
  function vertex(x,y,d,i) {
    const c=palette[i];
    P.setXYZ(n,face*x,base+height*y,z+w*wide*d);
    C.setXYZ(n++,c.r,c.g,c.b);
  }
  // Loft knuckles and wrists from oval sections. The thumb side catches the dawn.
  const rings=new Float32Array(2*8*4);
  const sx=Array.from({length:8},(_,i)=>cos(i*PI/4));
  const sz=Array.from({length:8},(_,i)=>sin(i*PI/4));
  function put(j) { vertex(rings[j],rings[j+1],rings[j+2],rings[j+3]); }
  function section(row,x,y,d,rx,rz,col,light) {
    for(let i=0;i<8;i++) {
      const j=(row%2)*32+i*4;
      rings[j]=x+rx*sx[i]; rings[j+1]=y; rings[j+2]=d+rz*sz[i];
      rings[j+3]=col[max(0,min(4,Math.round(light+sx[i]-1.4*sz[i])))];
    }
    if(!row) return;
    for(let i=0;i<8;i++) {
      const a=row%2*32+i*4, b=row%2*32+(i+1)%8*4;
      put(a); put(b); put(a^32); put(b); put(b^32); put(a^32);
    }
  }
  function cloud(x,y,d,r,col) {
    section(0,x,y-.75*r,d,.02,.02,col,0);
    section(1,x,y-.16*r,d,r,r,col,1);
    section(2,x,y+.51*r,d,.8*r,.83*r,col,2);
    section(3,x,y+.78*r,d,.01,.01,col,3);
  }
  function slash(x,y,d,Y,D,r,col) {
    const a=Math.atan2(Y-y,D-d), dy=cos(a)*r, dz=-sin(a)*r;
    vertex(x,y,d,col); vertex(x,(y+Y)/2+dy,(d+D)/2+dz,col); vertex(x,Y,D,col);
    vertex(x,y,d,col); vertex(x,(y+Y)/2-dy,(d+D)/2-dz,col); vertex(x,Y,D,col);
  }
  function palm(t,s,i,side,end) {
    const rise=rule.rise[i], close=rule.close[i], clap=rule.clap[i];
    const grow=ramp(t,rise,rise+.31), press=ramp(t,close-.14,close), age=t-clap;
    const vanish=ramp(t,end,end+.31), live=t>=close && t<end;
    const gap=rule.gap(t,i);
    z=s.at[i]+side*gap;
    base=s.ground(z);
    w=side;
    height=(.05+.95*grow)*(2.31-.16*press)*(1-vanish);
    wide=(.38+.62*grow)*(1.84-.5*press)*(1-.26*ramp(t,clap-.044,clap))*(1-vanish);
    const x=-.98;
    section(0,x,-.34,.12,.28,.18,blue,1);
    section(1,x,.34,.06,.37,.31,blue,2);
    section(2,x,.59,.05,.41,.31,white,1);
    section(3,x,.92,.01,.54,.39,white,2);
    section(4,x,1.18,.06,.51,.28,white,2);
    section(5,x,1.29,.1,.23,.14,white,2);
    section(6,x,1.32,.1,.01,.01,white,3);
    for(let j=0;j<4;j++) {
      const u=j-1.5, d=u*.146+.05, palmX=x+.19*u;
      const h=1.89-.092*(u+.48)**2, bend=(1-press)*.083*u;
      section(0,palmX,1.03,d,.205,.168,white,1);
      section(1,palmX,1.31,d,.17,.138,white,2);
      section(2,palmX,h-.22,d+bend,.155,.132,white,2);
      section(3,palmX,h-.058,d-.065+bend,.121,.11,white,3);
      section(4,palmX,h,d-.088+bend,.008,.008,white,4);
    }
    section(0,x+.15,.52,-.04,.15,.15,white,1);
    section(1,x+.32,.8,-.19,.21,.21,white,1);
    section(2,x+.46,1,-.38,.165,.129,white,2);
    section(3,x+.52,1.21,-.415,.115,.092,white,3);
    section(4,x+.52,1.29,-.39,.01,.01,white,4);
    section(0,x,.2,.08,.42,.36,gold,1);
    section(1,x,.29,.08,.47,.41,gold,2);
    section(2,x,.48,.08,.47,.41,gold,2);
    section(3,x,.515,.08,.4,.32,gold,3);
    for(let j=0;j<5;j++) cloud(-.46-.18*sin(4*j),.055+.065*sin(j*4),.35*j-.57,.28+.1*rand(j),white);
    if(live) {
      height=wide=1;
      const {r,y0,y1}=bounds[i];
      slash(-.12,y0,-r,y1,-r,.075,7);
      slash(-.11,y0+.05,-r,y1-.05,-r,.034,8);
      slash(-.12,y0+.04,r,y1-.13,r,.058,7);
    }
    if(age>=0 && age<.38) {
      wide=height=1;
      const u=age/.38, reach=1-(1-u)**3;
      for(let j=0;j<9;j++) {
        const a=j*.36+.19, l=(1.34+rand(j,1)*1.8)*reach;
        const y=.86+sin(a)*l, d=Math.abs(cos(a))*l;
        slash(-.21,y,d,y+sin(a)*1.36*(1-u),d+Math.abs(cos(a))*(1-u),.115*(1-u),j%2?6:9);
      }
    }
  }
  // Find the exclusive release of each pair once, using the same clock as the hits.
  const sample={at:rule.clap.map(()=>rule.reach[0])};
  const bounds=rule.close.map((t,i)=>rule.danger(t,sample).find(d=>d.n===i));
  const ends=rule.clap.map((c,i)=>{
    let a=c,b=rule.rise[i+1]||rule.until;
    for(let k=0;k<54;k++) {
      const t=(a+b)*.5;
      if(rule.danger(t,sample).some(d=>d.n===i)) a=t; else b=t;
    }
    return b;
  });
  // Vapour shears into two curls where the elbows drive down.
  function eddies(t,s) {
    const k=pulse(t,rule.rise[0]-.12,rule.rise[0]+.13,rule.clap[1]+.09,rule.until,ramp);
    if(k<=0) return;
    height=wide=1;
    for(let side=-1;side<=1;side+=2) {
      w=side;
      z=.28+1.49*side;
      base=s.ground(z);
      for(let j=0;j<3;j++) {
        const r=(.43+.17*j)*k;
        let x=0,y=0,d=0;
        for(let l=0;l<=12;l++) {
          const u=l/12, a=6*t+j*2.1-u*4.6;
          const X=.54*sin(a), Y=.06+.32*k*u+.09*sin(a), D=r*cos(a);
          if(l) {
            const thick=.053*k*sin(PI*(l-.5)/12), col=X>0?3:2;
            vertex(x,y-thick,d,col); vertex(X,Y-thick,D,col); vertex(X,Y+thick,D,col);
            vertex(X,Y+thick,D,col); vertex(x,y+thick,d,col); vertex(x,y-thick,d,col);
          }
          x=X; y=Y; d=D;
        }
      }
    }
  }
  function spark(t,s) {
    const k=pulse(t,.19,.88,rule.rise[0]-.21,rule.rise[0],ramp);
    if(k<=0) return;
    z=0; base=s.ground(0); w=height=wide=1;
    const r=k*(.026+.014*cos(40*t));
    slash(.72,.93,.14,.67,-.1,r,3);
    slash(.72,.67,-.1,.69,.07,r,4);
    slash(.72,.69,.07,.27,-.11,r,3);
  }
  function draw(t,s) {
    n=0;
    face=root.rotation.y>0?-1:1;
    eddies(t,s);
    spark(t,s);
    for(let i=0;i<rule.clap.length;i++) if(t>=rule.rise[i] && t<ends[i]+.31) {
      palm(t,s,i,-1,ends[i]);
      palm(t,s,i,1,ends[i]);
    }
    g.setDrawRange(0,n);
    P.needsUpdate=C.needsUpdate=n>0;
    mesh.visible=n>0;
  }
  return {root,draw};
}
