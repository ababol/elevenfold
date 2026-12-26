// Level 10: how the elite moves, and what one sees of its big attack. By Astra. ATTACKS: rules/elite-attacks.js. Loaded by view/elite.js
import {RED, RED_L} from './elite.js';
const rule = ATTACKS['10'], shoot = rule.open - .1;
export const size = {hw: 33, h: 66, aim: 34}, stride = 1.8;
export const hits = {strike: .7, special: shoot, drop: .9};
export const clips = {arrive: {time: 1.8}, idle: {time: 4, loop: true}, walk: {loop: true, stride, speed: 1.9, time: 1}, strike: {time: 1.2, blend: .1}, special: {time: rule.time, blend: .1}, hurt: {time: .35, blend: .05}, dazed: {time: 2.4, loop: true}, fall: {time: 1.5, blend: .08}};
const {sin, cos, PI, atan2, acos, hypot, max} = Math;
export function pose(J, clip, t, s, H) {
  const {ramp, step, mix, clamp, now, rest, limb} = H;
  let y=0, z=0, x=0, tilt=0, nod=0, turn=0, roll=0, jaw=0;
  let tail=0, silk=0, fan=0, flutter=0, crouch=0, lift=0, smash=0, down=0, spread=0;
  const pulse=(a,b,c,d)=>ramp(t,a,b)*(1-ramp(t,c,d));
  const bounce=(a,f=32)=>max(0,t-a)*f<PI ? sin(max(0,t-a)*f) : 0;
  const walk=s.run/stride, phase=walk*2*PI;
  if (clip==='idle') {
    nod=-.064*pulse(0,.84,.91,1.79);
    tail=.22*pulse(2,2.52,2.57,3.32);
    silk=-.53*pulse(2.24,2.78,2.84,3.45)+.17*pulse(3.2,3.55,3.58,4);
  }
  if (clip==='walk') {
    y=-.083-.044*cos(2*phase-.31);
    x=.083*sin(phase-.14);
    tilt=.025*sin(2*phase);
    nod=.047*cos(2*phase-.9);
    tail=.119*sin(phase); silk=.22*sin(phase-1.6);
    flutter=.036*sin(2*phase-1.2);
  }
  if (clip==='arrive') {
    crouch=1-ramp(t,.08,.51);
    const roar=pulse(.35,.76,1.03,1.59);
    y=-.3*crouch+.013*roar;
    z=-.21*crouch; tilt=.126*crouch-.045*roar;
    nod=.36*crouch-.51*roar+.085*pulse(1.38,1.57,1.58,1.8);
    jaw=.74*pulse(.39,.66,1.18,1.48);
    fan=.159*pulse(.53,.87,1.1,1.71);
    tail=.41*crouch-.26*roar;
    silk=.68*pulse(.43,.88,1.17,1.79);
  }
  if (clip==='strike') {
    const prep=pulse(0,.12,.13,.32), jolt=bounce(.77);
    lift=pulse(.085,.48,.554,.7);
    smash=pulse(.55,.7,.838,1.18);
    y=-.09*prep-.059*lift-.057*smash+.039*jolt;
    z=-.048*lift+.271*smash; x=-.077*lift;
    tilt=.034*prep-.068*lift+.367*smash;
    nod=-.274*lift+.382*smash-.078*jolt;
    turn=-.173*lift;
    jaw=.33*lift;
    tail=.27*lift-.34*smash;
    silk=-.54*pulse(.23,.53,.73,1.18);
    flutter=-.093*pulse(.57,.696,.703,.8)+.072*pulse(.73,.82,.84,1.11);
  }
  if (clip==='special') {
    // Brace under the weight of the fan. Break the pose in a single roar.
    const bow=pulse(0,rule.lock[0],shoot-.098,shoot), roar=pulse(shoot-.098,shoot,rule.open+.12,rule.open+.55);
    const hold=pulse(rule.open,rule.open+.35,rule.shut-.12,rule.shut);
    const snap=pulse(rule.shut-.07,rule.shut,rule.shut+.044,rule.shut+.195);
    const nodYes=pulse(rule.shut+.135,rule.shut+.381,rule.shut+.43,rule.time);
    y=-.245*bow-.065*roar-.045*hold-.088*snap-.028*nodYes;
    z=-.16*bow+.146*roar+.048*hold+.093*snap;
    tilt=.164*bow-.072*roar+.055*snap;
    nod=.443*bow-.474*roar-.095*hold+.27*snap+.168*nodYes;
    jaw=.075*bow+.83*roar+.205*hold+.085*nodYes;
    tail=.31*bow-.43*roar-.21*hold+.115*nodYes;
    silk=-.39*pulse(.24,shoot,rule.open,rule.open+.644)+.18*nodYes;
    fan=.12*bow; flutter=.164*bounce(shoot,17)-.1*bounce(rule.shut,21);
    J.eyeL.scale.y=J.eyeR.scale.y=1-.96*nodYes;
  }
  if (clip==='hurt') {
    const hit=pulse(0,.079,.095,.35);
    y=-.109*hit; z=-.174*hit; nod=-.27*hit; jaw=.262*hit;
    flutter=-.106*pulse(.02,.13,.153,.35);
  }
  if (clip==='dazed') {
    const a=2*PI*t/2.4;
    y=-.278+.036*cos(a*2); x=.128*sin(a); tilt=.107;
    nod=.499+.124*sin(a*2-.5); roll=.335*cos(a); turn=.28*sin(a);
    jaw=.277+.108*sin(a*2-1); tail=-.578; silk=.23*sin(a-1); fan=-.11;
    spread=1;
  }
  if (clip==='fall') {
    const rear=pulse(0,.156,.198,.407), knees=ramp(t,.295,.547), thud=bounce(.828,22);
    down=ramp(t,.46,.83);
    x=.11*rear-.14*knees;
    y=-.115*rear-.251*knees-.075*down;
    z=-.165*rear+.118*knees; tilt=.272*(knees-down)+.093*down;
    nod=-.347*rear+.432*knees+.036*down-.15*thud;
    jaw=.32*rear+.176*knees; turn=.124*down;
    tail=.243*knees-1.236*ramp(t,.9,1.282); silk=-1.116*ramp(t,.943,1.305);
    fan=-.126*ramp(t,.634,1.071); flutter=.184*thud;
    spread=knees;
  }
  J.body.position.x+=x; J.body.position.y+=y; J.body.position.z+=z;
  J.body.rotation.x=tilt;
  J.head.rotation.set(nod-tilt,turn,roll,'XYZ');
  J.jaw.rotation.x=jaw;
  J.tail.rotation.set(tail-tilt,0,0,'XYZ');
  J.silk.rotation.x=silk-tail;
  J.top.rotation.x=-.72*Math.abs(fan)+flutter*.51;
  J.mid.rotation.x=flutter*.52-.175*fan;
  J.low.rotation.x=fan*.65+flutter*.34;
  if (clip==='strike') J.low.rotation.x+=.112*lift;

  // The gutter of each volume pivots independently underneath the clasp.
  const casting=clip==='special', wheel=casting?pulse(.09,shoot-.092,shoot+.063,rule.open+.53):0;
  J.crest.rotation.x=flutter*.79+.15*wheel;
  J.bib.rotation.x=.45*fan+.22*flutter-.153*wheel;
  J.top.rotation.x+=.105*wheel;
  J.low.rotation.x-=.035*wheel;
  if (casting) {
    J.crest.scale.y=1+.38*wheel;
    J.top.scale.set(1,1+.32*wheel,1+.34*wheel);
    J.mid.scale.z=1+.5*wheel;
    J.low.scale.z=1+.32*wheel;
    J.flap.rotation.x=.12*wheel;
    J.pageA.rotation.x=.21*wheel;
    J.pageB.rotation.x=-.19*wheel;
  }
  // Travelling folds. Drive the panels by absolute angles so a late tip never
  // accumulates all the motion of the bends before it.
  for(let i=0;i<2;i++) {
    let prev=tilt;
    for(let j=0;j<4;j++) {
      const d=.064*j+.038*i;
      let a=.146*silk+.37*flutter;
      if(clip==='walk') a=.115+.108*sin(phase-1.11*j-1.51*i);
      if(clip==='idle') a=.073*pulse(1+d,1.52+d,1.59+d,2.1+d);
      if(clip==='strike') a+=.36*pulse(.47+d,.716+d,.72+d,.947+d);
      if(clip==='arrive') a+=.22*pulse(.24+d,.53+d,.72+d,1.08+d);
      if(clip==='dazed') a+=.09*sin(2*PI*t/2.4-1.4*j-i);
      if(clip==='hurt') a+=.18*pulse(.024*j,.102+.024*j,.146+.024*j,.31+.01*j);
      if(casting) a+=(i?.83:.54)*pulse(.16+d,shoot-.17+d,shoot+.01+d,rule.open+.23+d)
                      +.19*pulse(rule.shut-.075+d,rule.shut+.034+d,rule.shut+.056+d,rule.shut+.38+d);
      if(clip==='fall') a+=.32*pulse(.35+d,.68+d,.74+d,1.08+d);
      J['fly'+i+j].rotation.x=a-prev;
      prev=a;
    }
  }
  if (clip==='fall') {
    J.eyeL.scale.y=J.eyeR.scale.y=1-.991*ramp(t,.52,.755);
    const open=ramp(t,.71,.957);
    J.drape.scale.x=1-.19*down;
    J.bib.position.y+=.16*down;
    J.bib.rotation.x-=.26*down;
    J.top.position.y+=.19*open;
    J.top.position.z-=.18*open;
    J.flap.rotation.x=.821*open+.089*bounce(.957,18);
    J.pageA.rotation.x=.54*ramp(t,.777,1.02)+.147*bounce(1.02,16);
    J.pageB.rotation.x=.135*ramp(t,.826,1.12)+.145*bounce(1.12,18);
  }

  for (const [e,sign] of [['L',1],['R',-1]]) {
    for (const front of [true,false]) {
      const a=(front?'arm':'hip')+e, b=(front?'fore':'calf')+e, c=(front?'hand':'foot')+e;
      const [px,,pz]=rest(c);
      let dz=sign*(front?.159:-.134), dy=0, pitch=0;
      if (clip==='walk') {
        const f=step(walk+(front?0:.73)+(sign<0?.5:0),.59,stride);
        dz=f.z; dy=f.y*(front?.235:.183); pitch=.28*f.y*cos(PI*f.t);
      }
      if (clip==='arrive' && (front?sign===1:sign===-1)) {
        const p=ramp(t,front?.12:0,front?.52:.32);
        dz-=.47*(1-p); dy=.256*sin(p*PI);
      }
      if (clip==='fall' || clip==='dazed') {
        dz+=front?.438*spread+.376*down:-.16*spread-.491*down;
        if (clip==='fall') {
          if (front) {
            const slip=ramp(t,.335,.557);
            dz=mix(.159*sign,.785+.136*sign,slip)-down*(sign>0?-.015:.542);
            dy=(sign<0?.161*pulse(.09,.211,.216,.337):0)+.128*down;
            pitch=(sign<0?-.92:-.53)*down;
          } else {
            dz=-.134*sign+down*(sign>0?.085:-1.135);
            dy=(sign>0?.18*pulse(.18,.265,.279,.393):0)+(sign>0?.16:.414)*down;
            pitch=down*(sign>0?.716:.882);
          }
        }
      }
      if (front && clip==='strike' && sign>0) {
        const [,,za]=now(a);
        const recover=ramp(t,.849,.849+.30);
        const back=sin(PI*recover);
        const contact=ramp(t,.55,hits[clip])*(1-recover);
        const goalZ=mix(pz+dz+.754*contact,za+1.304,lift);
        const goalY=.33+.116*back+1.362*lift;
        pitch=-1.545*lift;
        J[a].position.x+=sign*.098*lift;
        const [,ay,az]=now(a);
        const dz1=goalZ-az, dy1=ay-goalY;
        const length=hypot(dy1,dz1), l=hypot(.58,.215), m=hypot(.64,.35);
        const angle=atan2(dz1,dy1)-acos(clamp((length*length+l*l-m*m)/(2*length*l),-1,1));
        const lower=angle+acos(clamp((length*length-l*l-m*m)/(2*l*m),-1,1));
        const upperRot=atan2(-.215,.58)-angle, foreRot=atan2(.35,.64)-lower;
        J[a].rotation.x=upperRot-tilt;
        J[b].rotation.x=foreRot-upperRot;
        J[c].rotation.x=pitch-foreRot;
      } else {
        limb(a,b,[px,0,pz],[px,dy,pz+dz],{foot:c,pitch});
      }
    }
  }
  if (clip==='fall') {
    // The upper hind leg follows the ribs down after impact.
    J.hipR.rotateZ(.44*ramp(t,.776,1.049));
    // Roll over the near feet, with the head lagging the ribs.
    const impact=bounce(.83,22);
    const bank=-1.697*down+.142*impact;
    J.base.rotation.z=bank;
    J.base.position.x=.78*(1-cos(bank));
    J.base.position.y=-.78*sin(bank);
    J.head.position.x-=.454*down;
    J.head.rotation.set(.39*down+nod*(1-down)-tilt,-turn,-.265*down-bank,'ZXY');
    J.tail.rotation.set(tail-tilt,0,-bank-ramp(t,.99,1.292)*.25,'ZXY');
    if (down>0) {
      // Roll from rear sole over its bevel to the forepaw and its upper edge.
      const support=Math.min(now('footL',[.67,0,-.563])[1],now('footL',[.705,.036,-.563])[1],
        now('handL',[.745,.036,.663])[1],now('handL',[.745,.244,1.287])[1]);
      J.base.position.y-=support;
    }
  }
}

/* ---------- its big attack ---------- */
export const effect = (() => {
function effect(T, kit) {
  const {rule, ramp, mix, paint} = kit;
  const {open, shut, until}=rule, launch=hits.special, tear=shut+.35, finish=until-.05;
  const {sin,cos,PI,max}=Math;
  const root=new T.Group(), book=kit.copy();
  root.add(book.root);

  // The slow field is wider than the bite. Find its edge using the same
  // predicate the game uses, once, in coordinates relative to the prey.
  const reference={at:[0]};
  let radius=0, hi=rule.reach[1];
  for(let n=0;n<18;n++) {
    const z=(radius+hi)*.5;
    if(rule.slow(open,reference,z)<1) radius=z;
    else hi=z;
  }

  // Four pieces of bias-cut silk, each with a metallic selvedge.
  const N=28, bands=[], widths=[-1,-.63,-.63,.37,.37,1];
  const silk=paint('#ffffff');
  silk.vertexColors=true;
  for(let i=0;i<4;i++) {
    const g=new T.BufferGeometry(), p=new T.BufferAttribute(new Float32Array(18*(N+1)),3);
    const colors=[], indices=[];
    const shades=['#ffce60',i%2?'#a565ed':'#eb4380',i%2?'#542697':'#992054'];
    for(let j=0;j<=N;j++) {
      for(let k=0;k<6;k++) {
        colors.push(...new T.Color(shades[k>>1]).toArray());
        const a=j*6+k;
        if(j<N && !(k%2)) indices.push(a,a+1,a+7,a,a+7,a+6);
      }
    }
    g.setAttribute('position',p);
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    g.setIndex(indices);
    const m=new T.Mesh(g,silk);
    m.frustumCulled=false;
    root.add(m);
    bands.push({p,from:[i%2?-.76:.76,i<2?2.36:1.55,1.04]});
  }

  // Light through the silk lining. The solid boards stay behind the hero.
  // These translucent profiles make the turning leaves legible against hangings.
  const lining=[], gauze=paint('#ffffff',{alpha:.69});
  gauze.vertexColors=true;
  for(const d of [1,-1]) {
    const g=new T.BufferGeometry(), v=[], c=[];
    function panel(a,b,e,f,shade) {
      for(const pt of [a,b,e,e,f,a]) {
        v.push(0,pt[1],d*pt[0]);
        c.push(...new T.Color(shade).toArray());
      }
    }
    panel([0,-.415],[2.39,-.415],[2.39,-.26],[0,-.26],'#552195');
    panel([0,-.26],[2.29,-.26],[2.31,-.053],[0,0],'#ffda88');
    panel([0,0],[1.76,.083],[2.24,.037],[2.31,-.052],'#fff4c2');
    panel([2.17,-.423],[2.4,-.423],[2.4,-.26],[2.04,-.26],'#ffbd42');
    g.setAttribute('position',new T.Float32BufferAttribute(v,3));
    g.setAttribute('color',new T.Float32BufferAttribute(c,3));
    const m=new T.Mesh(g,gauze);
    root.add(m);
    lining.push(m);
  }

  // Crimped leaves: a lit face, a deeper fold and a dog-ear.
  const leaf=new T.BufferGeometry();
  leaf.setAttribute('position',new T.Float32BufferAttribute([
    0,-.52,-.37, .1,-.4,.05, -.05,-.46,.375,
    -.13,.44,-.37, -.01,.55,.04, -.12,.3,.375, -.02,.48,.21
  ],3));
  leaf.setAttribute('color',new T.Float32BufferAttribute([
    1,.95,.8, 1,1,1, .84,.53,.24, 1,1,1, 1,.96,.78, .87,.61,.41, 1,.83,.62
  ],3));
  leaf.setIndex([0,1,4,0,4,3,1,2,5,1,5,4,4,5,6]);
  const leaves=kit.many(leaf,silk,36);
  root.add(leaves);
  const pos=[0,0,0],turn=[0,0,0], page={size:1,turn,color:'#fff6d8'};
  const seeds=Array.from({length:36},(_,i)=>({
    a:kit.rand(i),b:kit.rand(i,4),c:kit.rand(i,6),side:i%2?1:-1
  }));

  // Pairs of sharply folded leaves frame the entire contact volume.
  // Their red outer cuts only exist while the rule reports damage.
  const flash=new T.BufferGeometry(), cuts=[], hues=[];
  for(const d of [-1,1]) {
    for(let i=0;i<3;i++) {
      const low=i*.24, high=i===2?1:low+.48;
      const base=i===0?.12:.29;
      const face=(x,y,c)=>{cuts.push(.956,y,x*d); hues.push(...new T.Color(c).toArray());};
      face(base,low,'#ffbc47');face(.61,high-.16,'#fff6b8');face(1,high,RED_L);
      face(base,low,RED_L);face(1,high,RED);face(.96,high-.24,RED);
      face(base,low,RED_L);face(.96,high-.24,RED);face(.78,low,RED);
    }
  }
  flash.setAttribute('position',new T.Float32BufferAttribute(cuts,3));
  flash.setAttribute('color',new T.Float32BufferAttribute(hues,3));
  const bite=new T.Mesh(flash,Object.assign(paint('#ffffff',{alpha:.88}),{vertexColors:true}));
  root.add(bite);

  function draw(t,s,now) {
    root.visible=t>=launch && t<finish;
    if(!root.visible) return;
    const z=s.at[0], ground=s.ground(z);
    const hit=rule.danger(t,s)[0];
    bite.visible=!!hit;
    if(hit) {
      bite.position.set(0,s.ground(hit.z)+hit.y0,hit.z);
      bite.scale.set(1,hit.y1-hit.y0,hit.r);
    }
    const lift=ramp(t,open+.09,shut-.254);
    const tense=ramp(t,shut-.315,shut-.24)*(1-ramp(t,shut-.119,shut-.08));
    const snap=ramp(t,shut-.092,shut), unravel=ramp(t,tear,finish);
    const grow=ramp(t,open,open+.086), loss=ramp(t,tear,tear+.228);
    book.root.visible=t>=open && loss<1;
    lining[0].visible=lining[1].visible=book.root.visible;
    if(book.root.visible) {
      const angle=mix(.92*lift+.062*tense*sin(76*t),PI/2,snap);
      book.root.position.set(-.22,ground+(.433*cos(angle)+.003)*grow*(1-loss)+.53*loss,z);
      book.root.scale.set(1-loss,max(.001,grow*(1-loss)),max(.001,grow*(1-loss)));
      book.J.recto.rotation.x=-angle;
      book.J.verso.rotation.x=angle;
      for(let i=0;i<2;i++) {
        const m=lining[i];
        m.position.set(.91,book.root.position.y,z);
        m.rotation.x=i?angle:-angle;
        m.scale.copy(book.root.scale);
      }
    }
    leaves.start();
    const source=now.point('head',bands[0].from);
    for(let i=0;i<36;i++) {
      const {a,b,c,side}=seeds[i];
      const roar=i<10, burst=i>=10 && i<24;
      const born=roar?launch+.073*a:burst?shut+.029*a:tear+.13*a;
      const life=roar?.46+.31*b:burst?.34+.29*b:finish-born;
      const u=(t-born)/life;
      if(u<=0 || u>=1) continue;
      const f=1-(1-u)*(1-u);
      pos[0]=.79+.15*c;
      if(roar) {
        pos[2]=mix(source[2],z,.12+.84*b)*f+source[2]*(1-f);
        pos[1]=mix(source[1],s.ground(pos[2])+.23,u)+sin(PI*u)*(.4+1.33*c);
      } else {
        pos[2]=z+side*(.06+(burst?2.54:1.75)*(.31+c)*f);
        pos[1]=s.ground(pos[2])+mix(burst?1.39+a:2.61*b,.33,u)+sin(PI*u)*(.9+1.78*a);
      }
      turn[0]=side*(c*3+u*(4+4*b));
      turn[1]=a*2+u*(2+5*c);
      turn[2]=b+2.7*u;
      page.size=(roar?.35:burst?.51:.71)*(.76+.47*b)*ramp(u,0,.1)*(1-ramp(u,.47,1));
      page.color=i%4?'#fff5cd':'#ffce74';
      leaves.put(pos,page);
    }
    leaves.end();
    const rush=ramp(t,launch,open), gather=ramp(t,open+.015,open+.32);
    const bind=ramp(t,open,open+.3);
    for(let i=0;i<4;i++) {
      const {p,from}=bands[i], sign=i<2?1:-1;
      const start=now.point('head',from);
      for(let j=0;j<=N;j++) {
        const u=j/N, f=u*rush, loop=gather*(1-u)+u;
        const sweep=PI*(f*(1+i*.11)+i*.55);
        const back=unravel;
        const v=loop*rush;
        const roll=(u-.5)*PI*1.14+.79*i+3*lift+2*back;
        const arc=sign*(-.16+1.16*u)*radius*(1-.5*ramp(t,shut,shut+.061)*(1-back));
        const target=mix(z,z+arc,bind);
        const zz=mix(start[2],target,v)+sin(PI*v)*.36*cos(sweep)+back*sign*(1.9*u-.2);
        const xx=mix(start[0],.057*sin(roll)+.923,v);
        const road=s.ground(zz);
        const yy=mix(start[1],road+.217+.21*(i%2)+.07*cos(roll),v)
                 +sin(PI*v)*(.22+.58*sin(sweep*2+t*9))
                 +bind*(.17*sin(roll)+.16)*(1-snap)+back*(1.76+1.23*sin(roll));
        const w=(.116+.036*sin(roll))*rush*(1-unravel)*(.22+.78*sin(PI*u)**.45);
        for(let k=0;k<6;k++) {
          const b=w*widths[k];
          p.setXYZ(6*j+k,xx+b*.21*sin(roll),max(road+.008,yy+b),zz+b*.22*cos(roll));
        }
      }
      p.needsUpdate=true;
    }
  }
  return {root,draw};
}
return effect;
})();
