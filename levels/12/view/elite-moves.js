// Level 12: how the elite moves, and what one sees of its big attack. By Astra. ATTACKS: rules/elite-attacks.js. Loaded by view/elite.js
import {RED, RED_L} from './elite.js';
const rule=ATTACKS['12'];
export const size = {hw: 12, h: 67, aim: 40}, stride = 1.86;
export const hits = {strike: .7, special: rule.open, drop: .9};
export const clips = {
  arrive: {time: 1.8}, idle: {time: 4, loop: true},
  walk: {loop: true, stride, speed: 1.9, time: 1},
  strike: {time: 1.2, blend: .1}, special: {time: rule.time, blend: .1},
  hurt: {time: .35, blend: .05}, dazed: {time: 2.4, loop: true}, fall: {time: 1.5, blend: .08}
};
export function pose(J, clip, t, s, H) {
  const {sin,cos,PI} = Math, {ramp,mix} = H;
  const ease=(a,b)=>ramp(t,a,b), pulse=(a,b,c,d)=>ease(a,b)*(1-ease(c,d));
  // The staff is the master of the arms. The grips travel in world space.
  let staff=[-.912,1.277,1.517,.514], free=[1.145,.721,1.164], together=0, release=0;
  const to=(target,w)=>{staff=staff.map((a,i)=>mix(a,target[i],w))};
  const reach=(target,w)=>{free=free.map((a,i)=>mix(a,target[i],w))};
  let sink=0, shift=0, sway=0, lean=0, nod=0, flare=0, phase=0, cloth=0;
  let clock=0, tilt=.349, retract=0, arrive=0;
  let rewind=0, toes=0, slide=0, lift=0;
  let roll=0, collapse=0, tuck=0;
  if (clip==='idle') {
    clock=PI*2*ease(.08,3.04);
    nod=.123*pulse(3.05,3.35,3.55,4);
  }
  if (clip==='walk') {
    const a=2*PI*(s.run/stride-.055), b=sin(a);
    sink=-.082-.04*cos(2*a);
    shift=.027*b;
    sway=.074*b;
    lean=.066+.032*b;
    nod=-.06-.025*cos(2*a-.52);
    cloth=.15+.065*cos(2*a-1);
    clock=.607*sin(a+.45);
    staff=[-.893,1.286-.055*cos(2*a-.68),1.535+.047*cos(a),.532+.093*cos(a-.4)];
    free=[1.132,.704-.035*cos(2*a),1.153-.17*cos(a)];
  }
  if (clip==='arrive') {
    arrive=1-ease(.04,.44);
    const low=1-ease(.26,.88), crown=pulse(.3,.93,1.2,1.8);
    sink=-.239*low+.096*crown;
    lean=.151*low-.18*crown;
    nod=.35*low-.16*crown;
    shift=-.16*low;
    phase=.817*crown;
    cloth=.38*(1-ease(.48,1.26))+.18*pulse(.84,1.26,1.26,1.8);
    clock=2*PI*ease(.17,1.55);
    to([-.877,1.338,1.411,2.523],low);
    to([-1.11,2.388,1.526,.824],crown);
    reach([1.296,1.076,.67],crown);
    retract=.89*pulse(.18,.46,.74,1.19);
  }
  if (clip==='strike') {
    const load=ease(0,.446), chop=ease(.546,.7), reset=ease(.79,1.2);
    const up=load*(1-chop), down=chop*(1-reset);
    const kick=t>.7?sin(44*(t-.7))*Math.exp(-12*(t-.7))*(1-reset):0;
    sink=-.127*up-.231*down-.055*kick;
    lean=-.18*up+.308*down+.079*kick;
    shift=-.084*up-.152*down;
    nod=.36*up-.18*down;
    phase=-.136*up;
    cloth=.215*up+.41*pulse(.61,.79,.79,1.2);
    retract=pulse(0,.23,.84,1.19);
    const sweep=ease(.195,.452);
    to([-1.145,2.623,-.655,-1.297],sweep);
    to([-1.175,1.333,1.15,2.484],chop);
    to([-.912,1.277,1.517,.514],reset);
    staff[1]+=.063*kick;
    staff[0]-=.282*sin(PI*load)+.394*sin(PI*chop);
    staff[1]+=.997*sin(PI*load)+.403*sin(PI*sweep)+.47*sin(PI*chop);
    staff[2]+=.246*sin(PI*load)+.971*sin(PI*chop)+.103*sin(PI*reset);
    reach([1.199,1.507,1.723],load);
    reach([1.211,.582,.997],chop);
    reach([1.145,.721,1.164],reset);
  }
  if (clip==='special') {
    const {open,strikes,time}=rule, wind=Math.min(1,t/open);
    const brace=pulse(0,.24,.24,.7), high=ease(.206,open-.29), slam=ease(open-.141,open);
    const back=ease(strikes+.074,time), up=high*(1-slam), low=slam*(1-back);
    const jolt=t>open?sin((t-open)*43)*Math.exp(-15*(t-open))*(1-back):0;
    const chime=rule.hand(t), count=t<strikes ? sin(PI*3*chime)**6 : 0;
    const snap=pulse(strikes,strikes+.077,strikes+.077,strikes+.23);
    const droop=pulse(strikes+.128,strikes+.293,strikes+.336,time);
    together=pulse(.012,.23,strikes+.26,time-.043);
    retract=.76*pulse(0,.185,strikes+.29,time-.018);
    toes=.648*up;
    sink=-.194*brace+.338*up-.31*low-.071*jolt+.131*snap;
    shift=-.11*brace+.173*up-.376*low;
    lean=.123*brace-.557*up+.242*low+.081*jolt-.103*snap;
    nod=.22*brace+.32*up-.163*low+.32*count-.36*snap+.43*droop;
    lift=up;
    slide=.405*up+.307*low-.294*sin(PI*slam);
    tuck=low;
    phase=PI*.5*high*(1-ease(open-.14,open+.156))+.132*count-.79*droop;
    cloth=.201*brace+.673*up+.129*low+.76*pulse(open-.16,open+.05,open+.05,open+.619)
          +.35*pulse(strikes,strikes+.181,strikes+.181,time);
    // Wind the long hand back to twelve, lock it there, then trip the escapement.
    const restart=ease(strikes,strikes+.31);
    clock=2*PI*(wind**2+restart)-(t>=strikes?4*PI:0);
    rewind=(4*PI-.53)*wind**2.5+.53*restart+.48*snap-lean-(t>=strikes?4*PI:0);
    tilt+=.634*up+.093*low-.43*snap;
    to([0,1.385,1.451,.431],ease(0,.245));
    to([0,3.209,1.849,-.887],high);
    const end=3.36;
    to([0,.46-1.06*cos(end),1.129-1.06*sin(end),end],slam);
    staff[2]+=(.013+.392*slam)*sin(PI*slam)+.057*sin(PI*high);
    staff[1]+=.044*Math.abs(jolt)-.159*sin(PI*slam);
    to([-.912,1.277,1.517,.514],back);
    staff[2]+=.161*sin(PI*back);
    staff[1]+=.285*sin(PI*back);
  }
  if (clip==='hurt') {
    const w=pulse(0,.083,.086,.35);
    lean=-.282*w; nod=-.23*w; sink=-.125*w;
    cloth=.166*pulse(.027,.124,.18,.35);
    to([-.95,1.323,1.187,.934],w);
    reach([1.283,.864,1.151],w);
  }
  if (clip==='dazed') {
    const a=t/2.4*2*PI;
    sway=.128*sin(a); roll=.28*sin(a-.55);
    sink=-.202+.039*sin(2*a); shift=-.28;
    lean=.262+.084*cos(a); nod=.55+.19*sin(2*a);
    phase=-.872+.347*sin(a); flare=-.51;
    tilt=.438+.203*sin(a+.7); clock=-a;
    cloth=.306+.089*cos(a-.6);
    free=[1.126+sway,.412+.055*sin(2*a),1.084+.243*cos(a-.55)];
    const angle=2.783+.135*sin(a);
    staff=[-.927,.472-1.06*cos(angle),1.754-1.06*sin(angle),angle];
  }
  let buckle=0, bounce=0, spin=0, hipLift=0;
  if (clip==='fall') {
    // Drop onto the knees first. Let the weight roll over them, accelerating into the bridge.
    const stagger=pulse(0,.146,.146,.406);
    buckle=ease(.133,.485);
    const tip=Math.min(1,Math.max(0,(t-.45)/.45));
    collapse=tip*(.34+.66*tip);
    const u=Math.min(1,Math.max(0,(t-.9)/.239));
    bounce=4*u*(1-u);
    release=ease(.278,.555);
    shift=-.196*buckle-.26*collapse+.014*bounce;
    hipLift=pulse(.465,.616,.669,.845);
    sink=-.051*stagger-.361*buckle-.136*collapse+.065*bounce+.377*hipLift;
    lean=-.177*stagger+.178*buckle+1.256*collapse-.127*bounce;
    nod=-.18*stagger+.26*buckle-.238*collapse;
    cloth=.392*buckle+.465*collapse-.263*ease(.891,1.361);
    retract=ease(.103,.449);
    spin=4.47*PI*ease(.292,1.181);
    to([-1.285,.924,1.18,1.976],ease(.054,.366));
    const a=Math.acos((.462-.158)/1.603);
    to([-1.651,.462-1.06*cos(a),.921,a],ease(.36,.802));
    reach([1.267,.482,1.402],buckle);
    reach([1.237,.257,1.723],collapse);
    free[1]+=.088*bounce;
    J.eye.scale.setScalar(1-.999*ease(.751,.82));
  }
  J.body.position.set(sway,1.05+sink,shift);
  // The barrel rolls forward in its hip saddle. Leave the prize facing up.
  J.chest.position.y+=.405*collapse+.14*bounce-.308*hipLift;
  J.chest.position.z+=.08*collapse;
  J.chest.rotation.x=lean;
  J.prize.position.z-=.914*collapse;
  J.cape.rotation.x=cloth-lean;
  J.cape.scale.setScalar(1-.041*collapse);
  J.head.rotation.set(nod,0,roll);
  // The curved carrier seats under the red shell as it turns. When the pin
  // shears the broken arm stays with the drum and the crescent tumbles free.
  const halo=H.now('chest',[0,3.29,.555]), hub=H.now('dial');
  halo[1]=Math.max(halo[1],hub[1]+1.477)+.071*lift;
  const anchor=H.now('chest',H.rest('bracket'));
  const seat=Math.max(-1.22,phase-.675);
  const r=(.36+.178*(seat/1.72)**2)*(1+.185*flare);
  const socket=[0,halo[1]-r*cos(seat-phase),halo[2]+r*sin(seat-phase)];
  if (clip==='fall') {
    const snap=ease(.585,.806), loose=ease(.594,1.123);
    const stub=H.now('chest',[0,2.77,-.243]);
    for(let i=1;i<3;i++)socket[i]=mix(socket[i],stub[i],snap);
    halo[0]=.56*ease(.549,.879);
    halo[1]=mix(halo[1],.527,loose)+.245*sin(PI*loose)+.086*pulse(1.123,1.188,1.188,1.321);
    halo[2]=mix(halo[2],2.028,loose);
    phase=5.438*loose;
    // Extinguish into the middle of the casting, keeping the shell concentric.
    const dark=ease(.844,.91);
    J.fire.position.y-=.36*dark;
    J.fire.scale.setScalar(1-.999*dark);
  }
  const dy=socket[1]-anchor[1], dz=socket[2]-anchor[2];
  J.bracket.position.set(...anchor);
  J.bracket.rotation.x=Math.atan2(dz,dy);
  J.bracket.scale.set(1,Math.hypot(dy,dz)/.78,1-.58*collapse);
  J.phase.rotation.x=phase;
  J.phase.position.set(...halo);
  J.phase.scale.set(1+.12*flare,1+.185*flare,1+.185*flare);
  J.dial.rotation.x=clip==='special'?rewind:spin-.435*sin(clock);
  const orbitSize=1-.535*retract-.236*collapse;
  J.orbit.position.y+=.179;
  J.orbit.scale.set(1.132*orbitSize,orbitSize,1.146*orbitSize);
  J.orbit.rotation.x=tilt;
  J.planet.rotation.y=clock;
  J.mace.position.set(...staff.slice(0,3));
  J.mace.rotation.x=staff[3];
  for (const [e,k] of [['L',1],['R',-1]]) {
    let z=-k*.335, y=0, pitch=0, wide=0, pivot=0;
    if (clip==='walk') {
      const foot=H.step(s.run/stride+(k>0?0:.5),.606,stride);
      z=foot.z;
      y=.262*foot.y;
      pitch=foot.y*(.58-.88*foot.t);
    } else if (clip==='special') {
      const plant=k>0 ? pulse(0,.134,rule.time-.183,rule.time) : pulse(.134,.28,rule.time-.37,rule.time-.183);
      y=.095*sin(plant*PI);
      z-=k*.024*plant;
      pitch=toes; pivot=.445;
      wide=.128*plant;
    } else if (clip==='arrive' && k<0) {
      z-=.68*arrive; y=.218*sin(PI*arrive);
    }
    if (clip==='fall') {
      const trail=ease(.457,.941);
      pivot=.445;
      pitch=1.131*trail;
      z=mix(z,-1.878+.024*k,trail);
      y=k>0 ? .126*sin(PI*trail) : 0;
      wide=.15*trail+.169*sin(PI*trail);
    }
    H.limb('leg'+e,'shin'+e,[k*.335,0,pivot],[k*(.36+wide),y,z+pivot],{foot:'foot'+e,pitch});
    const grip=H.now('mace',[0,1.58+slide-(k>0?.411:0),.8]);
    grip[0]+=k*.119*together;
    const goal=k>0 ? free.map((v,i)=>mix(v,grip[i],together))
                    : grip.map((v,i)=>mix(v,[-1.244,.263+.12*bounce+.12*pulse(.392,.568,.598,.783),1.415][i],release));
    // The shoulder rolls up the drum while both hands slide toward the stone.
    J['arm'+e].position.z+=.289*lift;
    H.limb('arm'+e,'fore'+e,H.rest('hand'+e),goal,{way:[k*.928,-.453-1.62*tuck,-.553+1.375*tuck]});
    J['hand'+e].position.set(...goal);
    J['hand'+e].rotation.x=k>0 ? together*staff[3] : staff[3]*(1-release);
  }
}

/* ---------- its big attack ---------- */
export const effect = (() => {
const {PI,sin,cos,min,max}=Math, TAU=2*PI, hour=TAU/12;
const ink='#101541', blue='#2967c6', azure='#40beff', ice='#8ef4ff', white='#f0ffff', gold='#ffdc88', ivory='#fff5cf';

// Dynamic, flat-cut glass. Each layer owns its buffers for the lifetime of the attack.
function glass(T,kit,root,budget,order) {
  const geo=new T.BufferGeometry(), mat=kit.paint('#ffffff',{alpha:.99});
  mat.vertexColors=true;
  mat.forceSinglePass=true;
  const xyz=new T.BufferAttribute(new Float32Array(budget*9),3);
  const rgba=new T.BufferAttribute(new Float32Array(budget*12),4);
  geo.setAttribute('position',xyz);
  geo.setAttribute('color',rgba);
  const mesh=new T.Mesh(geo,mat);
  mesh.renderOrder=order;
  mesh.frustumCulled=false;
  root.add(mesh);
  const colors=Object.create(null);
  for(const key of [ink,blue,azure,ice,white,gold,ivory,RED,RED_L]) colors[key]=new T.Color(key);
  let count=0,x=0,y=0,z=0,road=null,base=0,flat=false;
  // In face space u points right on screen (-z), v points to twelve.
  function point(u,v,c,a) {
    const k=colors[c], p=z-u;
    xyz.setXYZ(count,flat ? -v*.63 : x,y+(flat ? 0 : v)+(road ? road(p)-base : 0),p);
    rgba.setXYZW(count++,k.r,k.g,k.b,a);
  }
  function tri(c,a,i,j,k,l,m,n) {
    point(i,j,c,a); point(k,l,c,a); point(m,n,c,a);
  }
  function quad(c,a,i,j,k,l,m,n,o,p) {
    tri(c,a,i,j,k,l,m,n); tri(c,a,i,j,m,n,o,p);
  }
  function arc(c,a,r,s,b,e,n) {
    for(let i=0;i<n;i++) {
      const t=b+(e-b)*i/n,u=b+(e-b)*(i+1)/n;
      if(r===0) tri(c,a,0,0,s*sin(t),s*cos(t),s*sin(u),s*cos(u));
      else quad(c,a,r*sin(t),r*cos(t),s*sin(t),s*cos(t),s*sin(u),s*cos(u),r*sin(u),r*cos(u));
    }
  }
  function kite(c,a,t,b,h,w,d) {
    const u=sin(t),v=cos(t);
    quad(c,a,b*u,b*v,d*u+w*v,d*v-w*u,h*u,h*v,d*u-w*v,d*v+w*u);
  }
  return {tri,quad,arc,kite,
    begin(offset) { count=0; base=offset; },
    plane(depth,height,centre,ground=null,onRoad=false) { x=depth; y=height; z=centre; road=ground; flat=onRoad; },
    end() {
      if(count>budget*3) throw Error('Clock geometry exceeds budget');
      geo.setDrawRange(0,count);
      mesh.visible=count>0;
      xyz.needsUpdate=rgba.needsUpdate=true;
    }};
}

function effect(T,kit) {
  const {rule,ramp,clamp,rand}=kit;
  const {open,strikes,until,wide}=rule;
  const anchor=new T.Group(), root=new T.Group();
  anchor.add(root);
  const floor=glass(T,kit,root,720,1), face=glass(T,kit,root,990,2);
  const cut=glass(T,kit,root,350,3), debris=glass(T,kit,root,320,4);
  root.renderOrder=10;
  // Cache the fixed damage profile in target-local space, including its half-open end.
  const sample={at:[0]}, hit=rule.danger(strikes,sample)[0];
  let end=strikes,hi=until;
  for(let i=0;i<54;i++) {
    const t=(end+hi)*.5;
    if(rule.danger(t,sample).length) end=t;
    else hi=t;
  }
  const gone=hi;

  // Share the road profile across the oval, its reflection and the striking edge.
  const heights=new Float32Array(33);
  let centre=0;
  function road(z) {
    const u=clamp(16+16*(z-centre)/wide,0,32), i=min(31,Math.floor(u));
    return heights[i]+(heights[i+1]-heights[i])*(u-i);
  }

  function dial(g,r,a,p,ground) {
    const angle=p*TAU;
    g.arc(ink,a*(ground ? .29 : .78),0,r,0,TAU,60);
    g.arc(azure,a*(ground ? .13 : .14),0,r*.95,0,angle,48);
    g.arc(blue,a*.94,r*.891,r,0,TAU,72);
    g.arc(ice,a,r*.967,r,0,TAU,72);
    if(!ground) g.arc(white,a*.85,r*.887,r*.9,0,TAU,72);
    for(let i=0;i<12;i++) {
      const h=i*hour, big=i%3===0;
      g.kite(i/12<p?gold:big?white:ice,a,h,r*(big ? .61 : .698),r*.959,r*(big ? .067 : .047),r*.872);
      if(!ground) {
        g.kite(big?gold:azure,a,h,r*.788,r*(big ? 1.095 : .945),r*.027,r*.908);
        for(let j=1;j<=4;j++) g.kite(ice,.93*a,h+hour*j/5,r*.905,r*.959,r*.012,r*.935);
      }
    }
    // A garnet lance with a silver bevel and a counterweight.
    g.kite(ink,a,angle,-r*.265,r*.967,r*.095,r*.64);
    g.kite(ground?gold:RED,a,angle,-r*.24,r*.94,r*.076,r*.64);
    g.kite(ground?white:RED_L,a,angle,-r*.09,r*.875,r*.021,r*.626);
    if(!ground) {
      // The crest flashes on the four quarters.
      for(let i=0;i<4;i++) {
        const h=i*PI/2;
        const f=.076+.07*cos(angle*4);
        g.kite(white,a,h,r*.89,r*(1.07+f),r*.022,r*1.04);
        g.kite(gold,a,h,r*.055,r*.205,r*.048,r*.098);
      }
    }
    g.arc(gold,a,0,r*.115,0,TAU,12);
    g.arc(ink,a,0,r*.076,0,TAU,10);
    g.kite(white,a,angle,-r*.054,r*.054,r*.039,0);
  }

  // Suspended drops and the sparks at the foot of the mace share a batch.
  function shard(g,x,y,theta,length,width,a,c) {
    const u=sin(theta),v=cos(theta),l=length*.38;
    g.tri(c,a,x-l*u,y-l*v,x+u*length,y+v*length,x+v*width,y-u*width);
    g.tri(white,a,x-l*u,y-l*v,x+u*length,y+v*length,x-v*width*.7,y+u*width*.7);
  }
  const clockHeight=wide*.805;
  function fragments(t,z,p,s,base) {
    const age=t-strikes, u=clamp(age/(until-strikes));
    const burst=1-(1-u)**3;
    const fade=1-ramp(u,.24,1);
    for(let i=0;i<24;i++) {
      const k=rand(i,6), h=rand(i,9), j=rand(i,18);
      const side=i%2?1:-1;
      const lift=ramp(t,open+j*.14,open+.2+k*.14);
      const x=side*(.19+.687*h)*wide*(.93+.07*lift+.35*burst);
      const y=(.22+2.41*j)*lift+(.25+.26*k)*p*rule.slow(min(t,strikes-.001),s,z-x)+burst*(.64+k*2.7)-2.94*u*u;
      if(y<.12) continue;
      debris.plane(-.21-k*.46,y+s.ground(z-x)-base,z-x);
      const a=lift*fade;
      const size=(.077+k*.111)*(1+1.36*burst)*a;
      const theta=.36*(h-.5)+.22*p+side*(1.9+j*5)*burst;
      shard(debris,0,0,theta,size,.35*size,a,i%4?azure:gold);
      if(i%5===1) shard(debris,0,.26*size,theta+PI/2,size*.72,.16*size,a,white);
    }
  }

  // Split on the twelve hour lines. Each pane carries its own piece of the
  // chapter ring. Rotate about the pane's centre, not the old clock axle.
  function shatter(age,z) {
    const u=clamp(age/.4), travel=1-(1-u)**2, r=clockHeight;
    const crack=1-ramp(age,.026,.13);
    for(let i=0;i<12;i++) {
      const h=(i+.5)*hour, side=sin(h), up=cos(h);
      const fade=1-ramp(u,.23+.2*rand(i,2),1);
      const turn=h+travel*(.35+rand(i,4))*(i%2?1:-1);
      const size=r*(1-(.48+.28*rand(i,5))*travel*travel);
      const flight=travel*(2.27+.94*rand(i,3));
      const x=side*(r*.68+flight)-.68*size*sin(turn);
      const y=r+.06+up*.68*r+max(-.16,up)*flight+1.23*travel-.86*u*u;
      const a=turn-hour*.5,b=turn+hour*.5;
      const ax=size*sin(a),ay=size*cos(a),bx=size*sin(b),by=size*cos(b);
      face.plane(-1.04,max(y-.68*size*cos(turn),.04-min(0,ay,by)),z-x);
      face.arc(ink,.76*fade,0,size,a,b,5);
      face.arc(azure,(.16+.27*travel)*fade,0,size,a,b,5);
      face.tri(ice,(.17+.28*travel)*fade,0,0,ax,ay,bx*.72,by*.72);
      face.arc(blue,.94*fade,.89*size,size,a,b,5);
      face.arc(ice,fade,.957*size,size,a,b,5);
      // The tapered fracture catches a flash of white as the glass parts.
      const k=.018+.035*crack;
      face.tri(white,fade,0,0,ax,ay,ax+k*ay,ay-k*ax);
      face.tri(ice,fade,0,0,bx,by,bx-k*by,by+k*bx);
      const big=i%3===0;
      face.kite(gold,fade,a+.027,size*(big ? .61 : .698),size*.96,size*.035,size*.873);
      for(let j=1;j<=4;j++) face.kite(white,fade,a+hour*j/5,size*.903,size*.953,size*.012,size*.93);
    }
  }

  // The hand starts at twelve. It reaches the right rim, then crosses the
  // lower half of the dial in 120 ms, grazing the road at six.
  function cleave(t,z) {
    const age=t-strikes, sweep=.12, lead=.033, hub=clockHeight+.06;
    const a=1-ramp(t,strikes+lead+sweep,gone);
    const head=age<lead ? ramp(age,0,lead)*PI*.5 :
      PI*(.5+clamp((age-lead)/sweep));
    const tail=max(0,head-PI*(1.17-.5*(1-a)));
    cut.plane(-.41,hub,z);
    // One continuous ribbon. Its outer ivory edge meets the bevel of the hand.
    const n=34;
    let x0=0,y0=0,w0=0;
    for(let i=0;i<=n;i++) {
      const f=i/n, angle=tail+(head-tail)*f;
      const x=wide*sin(angle), depth=road(z-x)-road(z);
      const y=cos(angle)*(angle<PI*.5 ? clockHeight*.94 : hub-.052-depth);
      const w=.41*f*(1.96-f)*ramp(age,0,.043)*a;
      if(i) {
        const alpha=a*min(1,3*f);
        cut.quad(RED,alpha,x0,y0,x,y,x*(1-w),y*(1-w),x0*(1-w0),y0*(1-w0));
        cut.quad(ivory,alpha,x0,y0,x,y,x*(1-.23*w),y*(1-.23*w),
                 x0*(1-.23*w0),y0*(1-.23*w0));
        cut.quad(RED_L,.87*alpha,x0*(1-.81*w0),y0*(1-.81*w0),
                 x*(1-.81*w),y*(1-.81*w),x*(1-w),y*(1-w),x0*(1-w0),y0*(1-w0));
      }
      x0=x; y0=y; w0=w;
    }
    const angle=Math.atan2(x0,y0), length=Math.hypot(x0,y0);
    const blade=.198+.29*ramp(age,0,lead);
    cut.kite(ink,a,angle,-.66,length,blade+.055,length*.665);
    cut.kite(RED,a,angle,-.61,length,blade,length*.665);
    cut.kite(ivory,a,angle,-.23,length*.986,blade*.29,length*.665);
    for(let i=0;i<4;i++) cut.kite(gold,a,i*PI*.5,.13,.54,.124,.25);
    cut.arc(gold,a,0,.29,0,TAU,12);
    cut.arc(ink,a,0,.192,0,TAU,10);
    cut.kite(white,a,angle,-.14,.14,.105,0);
  }

  function ripple(t,z) {
    const travel=1-(1-clamp((t-strikes)/.145))**2;
    const radius=hit.r*travel, w=radius*(.21-.15*travel);
    const fade=1-ramp(t,gone,gone+.083);
    floor.plane(0,hit.y0+.062,z+hit.z,road,true);
    floor.arc(gold,.6*fade,radius-w,radius,0,TAU,64);
    floor.arc(ivory,fade,radius-.46*w,radius,0,TAU,64);
  }

  const stone=[0,2.64,.8];
  function release(t,z,s,base,now) {
    const u=clamp((t-open)/.32), a=(1-u)**2;
    const m=now.point('mace',stone), y=s.ground(m[2])-base+.074;
    debris.plane(.07,y,m[2]);
    for(let i=-1;i<=1;i+=2) {
      shard(debris,0,0,i*1.09,.92+u,.14*a,a,ice);
      shard(debris,0,0,i*.53,.63+.61*u,.08*a,a,gold);
    }
    // A cut of light joins the two points of contact along the road.
    const span=z-m[2], n=20;
    for(let i=0;i<n;i++) {
      const x=span*i/n,b=span*(i+1)/n;
      const h=s.ground(m[2]+x)-base-y+.13;
      const k=s.ground(m[2]+b)-base-y+.13;
      const f=a*sin(i*PI/n), g=a*sin((i+1)*PI/n);
      debris.quad(ice,.88*a,-x,h,-b,k,-b,k+.21*g,-x,h+.21*f);
      debris.quad(white,a,-x,h,-b,k,-b,k+.066*g,-x,h+.066*f);
    }
  }

  function draw(t,s,now) {
    root.visible=t>=open && t<until;
    if(!root.visible) return;
    const z=s.at[0], base=s.ground(z), p=rule.hand(t);
    root.position.set(0,base,0);
    centre=z;
    if(t<gone+.167) {
      for(let i=0;i<33;i++) heights[i]=s.ground(z+wide*(i/16-1));
    }
    floor.begin(base); face.begin(base); cut.begin(base); debris.begin(base);
    const rise=1-(1-clamp((t-open)/.208))**3, flash=ramp(t,strikes,strikes+.057);
    const a=1-flash, r=clockHeight;
    if(a>0) {
      floor.plane(0,.049,z,road,true);
      dial(floor,wide,a,p,true);
    }
    if(t<strikes) {
      face.plane(-1.04,r*rise+.06,z);
      dial(face,r*(.06+.94*rise),a,p,false);
    } else {
      if(t<strikes+.4) shatter(t-strikes,z);
      if(t<gone) cleave(t,z);
      if(t<gone+.083) ripple(t,z);
    }
    fragments(t,z,p,s,base);
    if(t<open+.32) release(t,z,s,base,now);
    floor.end(); face.end(); cut.end(); debris.end();
  }
  return {root:anchor,draw};
}
return effect;
})();
