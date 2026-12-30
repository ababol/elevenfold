// Level 9: how the elite moves, and what one sees of its big attack. By Astra. ATTACKS: rules/elite-attacks.js. Loaded by view/elite.js
import {RED, RED_L} from './elite.js';
const magnet=ATTACKS['09'];
export const drumL=.17, drumR=.333;
// Magnet is a fixed field. Find the two edges of its pull directly
// from the rule, once at load time. Neither depends on a target.
export function magnetPhases(rule) {
  const probe=rule.reach[0], hit=rule.hit, area=rule.danger(hit)[0];
  const pulling=t=>rule.push(t,undefined,probe)!==0;
  let peak=hit;
  while (peak>0 && !pulling(peak)) peak-=.01;
  function edge(lo,hi,test,on) {
    for(let i=0;i<55;i++) {
      const mid=(lo+hi)/2;
      if(test(mid)===on) hi=mid;
      else lo=mid;
    }
    return hi;
  }
  return {
    start:edge(0,peak,pulling,true), end:edge(peak,hit,pulling,false), hit, area,
    inner:edge(0,probe,z=>rule.push(peak,undefined,-z)!==0,true),
    gone:edge(hit,rule.until,t=>rule.danger(t).length>0,false)
  };
}
const {start,end,hit:clap,area}=magnetPhases(magnet);
const turns=Math.round((clap-.16)*1.12); // whole turns of the wheel while he pulls, always at the same pace
export const size = {hw: 28, h: 68, aim: 36}, stride = 1.65;
export const hits = {strike: .7, special: magnet.hit, drop: .9};
export const clips = {
  arrive: {time: 1.8}, idle: {time: 4, loop: true},
  walk: {loop: true, stride, speed: 1.9, time: 1},
  strike: {time: 1.2, blend: .1}, special: {time: magnet.time, blend: .1},
  hurt: {time: .35, blend: .05}, dazed: {time: 2.4, loop: true}, fall: {time: 1.5, blend: .08}
};
const {sin, cos, atan2, acos, hypot, PI} = Math, TAU = 2 * PI;
// Solve in the plane of the swing. Measuring both links from vertical
// lets the hammer turn past horizontal without reversing the elbow.
const upper = hypot(.64,.22), lower = hypot(.96,1);
const homeA = atan2(-.22,.64), homeB = atan2(1,.96);
export function pose(J, clip, t, s, H) {
  const {step, mix, clamp} = H;
  const r = (a,b) => H.ramp(t,a,b);
  const pulse = (a,b,c,d) => r(a,b)*(1-r(c,d));
  const shock = at => t < at ? 0 : sin((t-at)*32)*Math.exp(-12*(t-at));
  let sink=0, push=0, sway=0, lean=0, nod=0, jaw=0, roll=0;
  let wheel=0, reach=0, lift=0, spread=0, trail=0, tuck=0, toe=0;
  let swing=0, a=0, b=0, curl=0, stagger=1;
  const phase=s.run/stride;
  let crash=0, rebound=0;
  let raise=0, open=0, squeeze=0, snap=0, stick=0, tug=0, pop=0, strain=0;
  switch (clip) {
    case 'idle': {
      const breathe=pulse(0,1.05,1.13,2.1);
      lean=-.036*breathe;
      nod=.105*pulse(2.42,2.8,3.19,3.72);
      wheel=t*PI/8;
      break;
    }
    case 'walk': {
      const u=TAU*phase;
      sink=-.067-.06*cos(2*u-.53);
      sway=.091*sin(u-.25);
      lean=.04*cos(2*u-.96);
      nod=-.054*cos(2*u-1.42);
      roll=.048*sin(u);
      wheel=phase*PI/2;
      stagger=0;
      break;
    }
    case 'arrive': {
      const down=1-r(.15,.55), rise=pulse(.25,.68,1.16,1.76);
      sink=-.263*down+.097*rise-.088*shock(1.59)*(1-r(1.67,1.8));
      push=-.13*down+.076*rise;
      lean=.105*down-.47*rise;
      nod=.24*down-.13*pulse(.4,.8,1.05,1.5);
      jaw=.88*pulse(.48,.73,1.15,1.51);
      spread=.1*down; lift=.087*pulse(.175,.293,.47,.583);
      swing=pulse(.18,.73,1.13,1.59);
      a=.06; b=1.44+.25*pulse(.59,.83,.94,1.24); curl=-1.05;
      wheel=r(.2,1.65)*PI/2;
      break;
    }
    case 'strike': {
      const load=pulse(0,.154,.16,.34), up=pulse(.11,.47,.55,.69);
      const hit=pulse(.567,.7,.824,1.2);
      sink=-.16*load+.06*up-.092*hit-.047*shock(.7)*(1-r(.94,1.2));
      push=-.105*up+.537*hit;
      lean=.056*load-.216*up+.398*hit;
      nod=.125*up-.108*pulse(.62,.735,.85,1.17);
      jaw=.42*pulse(.26,.5,.72,1.01);
      swing=pulse(.112,.48,.568,.7);
      a=2.94; b=2.214; curl=-2.21;
      reach=.478*hit; spread=.096*hit;
      lift=.245*up;
      wheel=-.41*up+.35*hit;
      break;
    }
    case 'special': {
      // Double chest drum, brace, snap, then two tries to get unstuck.
      const thump=pulse(.108,drumL,.179,.256)+pulse(.261,drumR,.346,.422);
      raise=pulse(0,.15,magnet.until,magnet.time);
      open=r(start-.187,start);
      squeeze=r(start,end);
      snap=r(end,clap);
      stick=pulse(end,clap,magnet.until-.162,magnet.until-.063);
      tug=pulse(clap+.155,clap+.274,clap+.294,clap+.37)
          +1.25*pulse(clap+.37,magnet.until-.16,magnet.until-.16,magnet.until-.064);
      pop=pulse(magnet.until-.16,magnet.until-.055,magnet.until,magnet.time);
      strain=pulse(start,start+.13,end,clap);
      const brace=open*(1-snap), jolt=shock(clap)*(1-r(clap+.12,clap+.25));
      sink=.077*raise-.053*thump-.186*brace-.273*stick-.092*jolt-.12*pop;
      lean=-.19*raise-.121*thump+.062*squeeze*brace+.091*stick-.182*tug-.16*pop;
      push=-.119*brace-.066*stick-.137*tug;
      nod=.16*thump+.205*brace+.065*stick-.185*pop;
      jaw=.34*thump+.22*brace+.44*pop;
      roll=.14*tug;
      wheel=TAU*(r(.06,.38)+turns*r(.16,clap))+.4*stick-.18*tug;
      break;
    }
    case 'hurt': {
      const j=pulse(0,.078,.084,.35);
      push=-.198*j; lean=-.147*j; sink=-.091*j;
      nod=-.23*pulse(.018,.1,.11,.343);
      jaw=.27*j; lift=.223*j;
      break;
    }
    case 'dazed': {
      const u=t*TAU/2.4;
      sink=-.205+.041*cos(2*u);
      lean=-.49+.085*sin(u);
      sway=.108*cos(u); push=-.14;
      nod=.66+.115*sin(2*u-.58);
      roll=.35*cos(u-.58);
      jaw=.49+.127*sin(2*u-.74);
      swing=1; a=-.64+.13*cos(u); b=.964+.17*sin(u); curl=.49;
      wheel=-.23*sin(u);
      break;
    }
    case 'fall': {
      // The escapement runs away, then the axle slips down its saddle.
      const jerk=pulse(0,.086,.132,.376);
      const give=r(.394,.748);
      crash=r(.485,.9);
      rebound=t<.9 ? 0 : Math.abs(sin((t-.9)*18))*Math.exp(-8*(t-.9))*(1-r(1.17,1.42));
      sink=.091*jerk-.651*crash+.164*rebound;
      lean=-.242*jerk+.369*crash-.043*rebound;
      push=-.14*jerk+.115*crash;
      nod=.068*jerk+.194*pulse(.24,.45,.5,.88)-.069*crash;
      jaw=.52*pulse(.025,.167,.416,.817);
      lift=.463*jerk;
      swing=give;
      a=1.174; b=1.556; curl=.352;
      J.ribs.rotation.x=-.218*crash;
      J.ribs.position.y+=.097*crash;
      J.wheel.position.y-=.232*crash;
      const run=Math.min(.4,t), coast=Math.min(1,(t-run)/1.07);
      wheel=16*run+4.28*(1-(1-coast)**4);
      break;
    }
  }
  J.body.position.x+=sway;
  J.body.position.y+=sink;
  J.body.position.z+=push;
  J.chest.rotation.x=lean;
  J.head.rotation.x=nod;
  J.head.rotation.z=roll;
  J.jaw.rotation.x=jaw;
  // Four matching spokes. Use the same rest transform at each loop seam.
  J.wheel.rotation.x=wheel%(PI/2);
  for (const e of ['L','R']) {
    const d=e==='L'?1:-1;
    let footZ=trail-.069*d*stagger, footY=tuck*(.874+.153*d), pitch=toe;
    let z=1.05+reach+.172*d*stagger, y=.28+lift, wrist=0;
    let weight=swing, A=a, B=b, handPitch=curl;
    if (clip==='walk') {
      const offset=d===1?0:.5;
      const foot=step(phase+offset+.38,.608,stride);
      const hand=step(phase+offset,.594,stride);
      footZ=foot.z; footY=foot.y*.225; pitch=.32*foot.y;
      z+=hand.z; y+=hand.y*.294; wrist=.23*hand.y;
    }
    if (clip==='arrive') {
      // The leading foot catches the portal step before the chest rises.
      const plant = d>0 ? r(0,.334) : r(.284,.642);
      const arc = sin(PI*plant);
      footZ-=(1-plant)*(d>0?.385:.257);
      footY=.182*arc;
      pitch=.26*arc;
    }
    if (clip==='fall') {
      // The luminous band withdraws into the hand as the drive dies.
      J['light'+e].scale.setScalar(1-.99*r(.884,1.24));
      B+=.17*(1-crash);
    }
    if (clip==='strike') {
      if (d<0) {
        weight=pulse(.541,.7,.824,1.187);
        A=-1.797; B=-1.97; handPitch=1.791;
        const arc=4*weight*(1-weight);
        A-=1.1*arc;
        y+=.816*arc;
        z-=reach;
      } else y=.28+.175*pulse(.59,.664,.664,.7);
    }
    if (clip==='dazed') {
      A+=d*.42; B+=d*.193;
    }
    if (clip==='arrive') {
      A+=d*.16; B+=d*.15;
    }
    if (clip==='fall' && t>=.394) {
      // Release both feet together and let the shins kick up behind.
      const slip=r(.394,.729), flick=sin(PI*slip);
      const l1=hypot(.43,.38), l2=hypot(.46,.54);
      const dz=-.16+footZ, len=hypot(.89,dz);
      const bend=acos((len*len-l1*l1-l2*l2)/(2*l1*l2));
      const thigh=atan2(dz,.89)+atan2(l2*sin(bend),l1+l2*cos(bend));
      const ta=atan2(.38,.43)-mix(thigh,-1.34,slip);
      const sa=atan2(-.54,.46)-mix(thigh-bend,-1.615,slip)+.48*flick;
      J['leg'+e].rotation.x=ta;
      J['shin'+e].rotation.x=sa-ta;
      J['foot'+e].rotation.x=-.831*slip-sa;
    } else H.limb('leg'+e,'shin'+e,[.37*d,0,-1.12],[.37*d,footY,-1.12+footZ],{foot:'foot'+e,pitch});
    const arm=J['arm'+e], fore=J['fore'+e], fist=J['fist'+e];
    arm.position.x+=d*spread;
    const [sx,sy,sz]=H.now('arm'+e);
    if (clip==='special') {
      const beat=d>0 ? pulse(.098,drumL,.181,.258) : pulse(.26,drumR,.346,.414);
      const shake=strain*(.026+.021*squeeze)*sin(67*t+2*d);
      const middle=(area.y0+area.y1)/2;
      const gap=(area.y1-area.y0)*(.49-.219*squeeze);
      const pullY=middle+.596-.23*squeeze-d*gap+shake;
      let height=mix(1.36-.18*d+.23*beat,pullY,open);
      height=mix(height,middle-.086*d-.304*tug,snap);
      height+=pop*(.677-.566*d);
      let forward=mix(1.635-.821*beat,area.z-.226*squeeze+shake,open);
      forward=mix(forward,area.z-.627*tug,snap)+.3*pop;
      const width=mix(.85-.287*beat,.978-.257*squeeze,open);
      const x=d*mix(.85,mix(width,.508,stick)+.348*pop,raise);
      z=mix(z,forward,raise);
      y=mix(y,height,raise);
      wrist=raise*mix(-.55,-PI/2,open)+.45*pop;
      // Swing in the vertical plane through each wrist, then turn the
      // pole back down the road independently of the elbow.
      const dist=hypot(z-sz,x-sx), yaw=atan2(x-sx,z-sz);
      const len=clamp(hypot(dist,sy-y),lower-upper+.001,lower+upper-.001);
      const bend=acos((len*len-upper*upper-lower*lower)/(2*upper*lower));
      const shoulder=atan2(dist,sy-y)-atan2(lower*sin(bend),upper+lower*cos(bend));
      const ua=homeA-shoulder, fa=homeB-shoulder-bend;
      arm.rotation.set(-lean,yaw,0,'XYZ');
      arm.rotateX(ua);
      fore.rotation.x=fa-ua;
      fist.rotation.set(-fa,-yaw,0,'XYZ');
      fist.rotateX(wrist);
      continue;
    }
    const dx=d*(.85+spread)-sx, dy=sy-y, dz=z-sz;
    const len=clamp(hypot(dx,dy,dz),lower-upper+.001,lower+upper-.001);
    const angle=atan2(dz,hypot(dx,dy));
    const elbow=acos((len*len-upper*upper-lower*lower)/(2*upper*lower));
    const shoulder=angle-atan2(lower*sin(elbow),upper+lower*cos(elbow));
    const ua=homeA-mix(shoulder,A,weight), fa=homeB-mix(shoulder+elbow,B,weight);
    // Cancel torso pitch before banking the arm into the load.
    const bank=atan2(dx,dy)*(1-weight);
    const fan=clip==='fall' ? d*.68*r(.438,.848) : 0;
    arm.rotation.set(-lean,fan,bank,'XZY');
    arm.rotateX(ua);
    fore.rotation.x=fa-ua;
    fist.rotation.x=mix(wrist,handPitch,weight)-fa;
    fist.rotateZ(-bank);
  }
}

/* ---------- its big attack ---------- */
export const effect = (() => {
const {PI, sin, cos, min, max, hypot} = Math;
const tau=2*PI;

// One strip batch per depth/opacity. Each section is a pair of vertices,
// so the field can turn back on itself without overlapping bevels.
function ribbons(T,kit,root,count,alpha) {
  const geo=new T.BufferGeometry(), mat=kit.paint('#ffffff',{alpha});
  mat.vertexColors=true;
  mat.forceSinglePass=true;
  const pos=new T.BufferAttribute(new Float32Array(count*6),3);
  const col=new T.BufferAttribute(new Float32Array(count*6),3);
  const ix=new Uint16Array(count*6);
  geo.setAttribute('position',pos);
  geo.setAttribute('color',col);
  geo.setIndex(new T.BufferAttribute(ix,1));
  const mesh=new T.Mesh(geo,mat);
  root.add(mesh);
  mesh.frustumCulled=false;
  mesh.renderOrder=root.children.length;
  let v=0, n=0;
  return {
    begin() { v=n=0; },
    pair(x,y,z,dy,dz,color,first=false,other=color) {
      pos.setXYZ(v,x,y-dy,z-dz);
      pos.setXYZ(v+1,x,y+dy,z+dz);
      col.setXYZ(v,color.r,color.g,color.b);
      col.setXYZ(v+1,other.r,other.g,other.b);
      if(!first) {
        ix[n++]=v-2; ix[n++]=v-1; ix[n++]=v;
        ix[n++]=v; ix[n++]=v-1; ix[n++]=v+1;
      }
      v+=2;
    },
    end() {
      mesh.visible=n>0;
      geo.setDrawRange(0,n);
      pos.needsUpdate=col.needsUpdate=geo.index.needsUpdate=true;
    }
  };
}

function effect(T,kit) {
  const root=new T.Group();
  const {rule,ramp,mix,clamp}=kit;
  const {start,end,hit,area,inner,gone}=magnetPhases(rule);
  const range=rule.reach[1], speed=-rule.push((start+end)/2,undefined,rule.reach[0]);
  const field=ribbons(T,kit,root,320,.82);
  const fire=ribbons(T,kit,root,480,.98);
  const sky=new T.Color('#27d7ff'), ice=new T.Color('#b6ffff'), deep=new T.Color('#097bbd');
  const brass=new T.Color('#ff7933'), hot=new T.Color('#ffddb1'), amber=new T.Color('#e62112');
  const white=new T.Color('#f8ffff'), red=new T.Color(RED), blush=new T.Color(RED_L);
  const hue=new T.Color();
  const cy=(area.y0+area.y1)/2, ry=(area.y1-area.y0)/2;
  // A short fan of brass sparks escapes below the struck chest plate.
  const plate=[0,1.34,.49];
  function drum(age,now) {
    if(age<0 || age>=.116) return;
    const p=now.point('ribs',plate), u=age/.116;
    for(let i=-1;i<=1;i++) {
      const a=.12+.48*i, y=-cos(a), z=sin(a);
      const len=(i===0?1:.79)*(.91+.48*u);
      const tail=mix(.26,len,u*u), belly=mix(tail,len,.63), w=.085*(1-u);
      fire.pair(.53,p[1]+y*tail,p[2]+z*tail,0,0,brass,true);
      fire.pair(.53,p[1]+y*belly,p[2]+z*belly,z*w,-y*w,hot,false,white);
      fire.pair(.53,p[1]+y*len,p[2]+z*len,0,0,brass);
    }
  }
  // Wheel blanks with six teeth, a dark bevel and a punched centre.
  const metal=new T.BufferGeometry(), points=[], colors=[], faces=[];
  for(let i=0;i<24;i++) {
    const a=tau*i/24, y=sin(a), z=cos(a), outer=i%4<2?1:.694;
    points.push(-.2,y*outer,z*outer, .11,y*outer,z*outer,
                .222,y*(outer-.103),z*(outer-.103), .222,y*.363,z*.363);
    colors.push(.07,.05,.04, .35,.31,.26, 1,1,1, .745,.626,.55);
    for(let b=0;b<3;b++) {
      const h=4*i+b, next=(h+4)%96;
      faces.push(h,h+1,next,next,next+1,h+1);
    }
  }
  metal.setAttribute('position',new T.Float32BufferAttribute(points,3));
  metal.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  metal.setIndex(faces);
  const enamel=kit.paint('#ffffff');
  enamel.vertexColors=true;
  const bits=kit.many(metal,enamel,6);
  root.add(bits);
  const loc=[0,0,0], style={size:1,turn:[0,0,0],color:'#ffc558'};
  function scrap(t,s,top,bottom) {
    const release=rule.until-.069;
    for(let i=0;i<6;i++) {
      const d=i%2===0?1:-1, row=i>>1;
      const born=start+.053+.106*(end-start)*i, elapsed=t-born; // spread over the whole pull
      if(elapsed<0)continue;
      const pole=d>0?top:bottom;
      const from=range*(.553+.426*kit.rand(i,4));
      const travel=min(end-born-.027,(from-area.z)/(speed*2.28));
      const u=clamp(elapsed/travel), lock=ramp(u,.08,1);
      const fall=clamp((t-release)/(.201+.036*row));
      const landZ=area.z+.29+.405*row+.143*d;
      const size=(.147+.031*row)*ramp(elapsed,0,.063)*(1-ramp(fall,.75,1));
      if(size<=0)continue;
      const gain=1-u*u;
      const dest=pole[2]+.322+.05*d+.079*sin(2.4*i);
      const z=mix(dest+(from-dest)*gain,landZ,fall);
      const base=s.ground(z)+.22;
      const y=mix(base,pole[1]+(row-1)*.281+.094+.061*sin(3.72*i),lock)+(.224+.323*kit.rand(i))*sin(PI*u);
      loc[0]=mix(-.44,pole[0]+.262+.157*cos(4.7*i),lock);
      loc[1]=mix(y,base,fall*fall)+.112*sin(fall*PI);
      loc[2]=z;
      style.size=size;
      style.turn[0]=d*(u*7.42+fall*4.28)+i;
      style.turn[1]=.67*sin(6*u+i)+.49*fall;
      style.turn[2]=.152*cos(6*u+i);
      style.color=i%3===0?'#acdbec':'#ffbd50';
      bits.put(loc,style);
    }
  }
  // Each half of a field line turns smoothly through a shared vertical
  // tangent at its far end. u runs from pole to turnaround.
  let px,py,pz,ny,nz;
  function sample(s,pole,j,sign,u,k) {
    const angle=u*PI/2, a=sin(angle), b=cos(angle), f=j/3;
    const edge=mix(area.z+.26,range-.04,(.243+.757*f)*k);
    const reach=edge-pole[2];
    const mid=1.64+.07*f;
    const lift=sign>0 ? -.244+2.764*f : -.505+1.835*f;
    const dy=pole[1]-mid+sign*lift*a;
    pz=pole[2]+a*reach;
    py=mid+b*dy+s.ground(pz)*a;
    px=mix(pole[0],-.48-.12*j,1-(1-a)**6);
    const vz=b*reach, vy=-a*dy+b*b*sign*lift;
    const len=max(.001,hypot(vz,vy));
    ny=vz/len; nz=-vy/len;
  }
  function loops(t,s,top,bottom,power) {
    const drawOut=ramp(t,start,start+.135);
    const collapse=1-ramp(t,end,hit);
    const k=drawOut*collapse;
    if(k<=0) return;
    for(let j=0;j<4;j++) {
      for(let d=-1;d<=1;d+=2) {
        const pole=d>0 ? top : bottom;
        for(let i=0;i<=28;i++) {
          const u=i/28;
          sample(s,pole,j,d,u,k);
          const w=(.033+.014*j/3)*k*(.66+.48*cos(PI*u/2))*(.84+.16*power);
          hue.copy(d>0?brass:sky).lerp(ice,ramp(u,.67,1));
          field.pair(px,py,pz,w*ny,w*nz,hue,i===0);
        }
        // A broad leading barb and a long tapered wake race down the arc.
        const phase=(t-start)*(1.96-.19*j)+.247*j+.17*d+1;
        const u0=1-phase%1, span=.335-.044*j;
        const size=.134*k*ramp(u0,0,.09)*(1-ramp(u0,.79,1));
        for(let i=0;i<=10;i++) {
          const h=i/10, u=min(1,u0+h*span);
          sample(s,pole,j,d,u,k);
          const w=(i===0?0:i===2?1:i===1?.48:.35*(1-h))*size;
          fire.pair(px+.024,py,pz,w*ny,w*nz,d>0?hot:ice,!i,white);
        }
      }
    }
    // The attraction also reaches behind the ape. Keep that wake low.
    for(let i=0;i<4;i++) {
      const u=((t-start)*1.12+.25*i)%1;
      const z=mix(-range+.84,-inner,u);
      const h=.145+.31*sin(u*PI), w=.095*k*sin(PI*u);
      const y=s.ground(z)+h;
      fire.pair(-.26,y,z,0,0,white,true);
      fire.pair(-.26,y,z-.28,w,0,sky);
      fire.pair(-.26,y,z-.22,.45*w,0,sky);
      fire.pair(-.26,y,z-.84,0,0,deep);
    }
  }

  function pole(x,y,z,sign,k) {
    const outer=sign>0?amber:deep, inner=sign>0?brass:ice;
    for(let i=0;i<=12;i++) {
      const t=i/12, a=PI*t, w=sin(a)*.149*k;
      fire.pair(x+.407,y-.394+1.012*t,z+.225+.154*sin(a),0,w,outer,!i,inner);
    }
  }

  function impact(t,s) {
    const live=t>=hit&&t<gone;
    const age=t-hit;
    const fade=1-ramp(t,gone-.024,gone+.21);
    const rise=ramp(age,0,.074);
    const center=cy+s.ground(area.z);
    // Twelve split teeth flare across the centre as the poles meet.
    const spark=ramp(age,-.065,0)*(1-ramp(age,.026,.172));
    if(spark>0) {
      for(let j=0;j<12;j++) {
        const a=tau*j/12+.073, y=sin(a)*ry, z=cos(a)*area.r;
        const length=spark*(j%2?.57:.961);
        const w=.155*spark;
        fire.pair(.45,center,area.z,0,0,white,true);
        fire.pair(.45,center+y*.29*length,area.z+z*.29*length,z*w,-y*w,ice,false,white);
        fire.pair(.45,center+y*length,area.z+z*length,0,0,sky);
      }
    }
    if(t<hit)return;
    for(let i=0;i<=96;i++) {
      const a=i/96*tau, y=sin(a)*ry, z=cos(a)*area.r;
      const tooth=(i+4)%8, tip=tooth===4;
      const r=1-(tip?0:tooth===3||tooth===5?.08:.148);
      const width=(tip?.31:.127)*fade*(1.9-rise);
      const mid=r-width/2;
      field.pair(.32,center+y*mid,area.z+z*mid,y*width/2,z*width/2,sky,!i,ice);
      const edge=.053*fade;
      fire.pair(.35,center+y*(r-edge),area.z+z*(r-edge),y*edge,z*edge,
                live?blush:white,!i,live?red:sky);
    }
  }

  function draw(t,s,now) {
    field.begin(); fire.begin(); bits.start();
    if(t>=0 && t<rule.until+.3) {
      drum(t-drumL,now);
      drum(t-drumR,now);
      if(t>=start-.12) {
        const top=now.at('fistR'), bottom=now.at('fistL');
        scrap(t,s,top,bottom);
        if(t<hit) {
          const power=-rule.push(t,s,rule.reach[0])/speed;
          loops(t,s,top,bottom,power);
          const k=ramp(t,start-.12,start);
          pole(top[0],top[1],top[2],1,k);
          pole(bottom[0],bottom[1],bottom[2],-1,k);
        }
      }
      if(t>=hit-.065 && t<gone+.21) impact(t,s);
    }
    field.end(); fire.end(); bits.end();
  }
  return {root,draw};
}
return effect;
})();
