import * as T from 'three';
import {X,Y,lerp,smooth} from './kit.js';
const {sin,cos,PI,max,min,abs} = Math, tau=2*PI;
const sides=[-1,1];

// Camera-facing silk with a crimson belly and a narrow gold lip.
function ribbon(scene,n,dyed=false) {
  const geo=new T.BufferGeometry(), pos=new T.BufferAttribute(new Float32Array((n+1)*15),3);
  const colours=[], idx=[], points=Array.from({length:n+1},()=>new T.Vector3());
  const mint=['#006957','#00ffdc','#49ffe4','#ffcd48','#fff4ba'].map(c=>new T.Color(c));
  const scarlet=['#770d37','#ff2947','#ff4249','#ffcd48','#fff4ba'].map(c=>new T.Color(c));
  for(let i=0;i<=n;i++) {
    for(const c of scarlet) colours.push(...c.toArray());
    if(i<n) for(let j=0;j<4;j++) {
      const k=i*5+j;
      idx.push(k,k+1,k+5,k+1,k+6,k+5);
    }
  }
  geo.setAttribute('position',pos.setUsage(T.DynamicDrawUsage));
  geo.setAttribute('color',new T.Float32BufferAttribute(colours,3));
  geo.setIndex(idx);
  const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true}));
  mesh.frustumCulled=mesh.visible=false;
  scene.add(mesh);
  const edges=[-1,-.76,.49,.59,1];
  function draw(width) {
    mesh.visible=width>.003;
    if(!mesh.visible)return;
    let distance=0;
    for(let i=0;i<=n;i++){
      const a=points[max(0,i-1)], b=points[min(n,i+1)], p=points[i];
      if(dyed) {
        distance+=p.distanceTo(a);
        const band=distance<1.17?mint:scarlet;
        for(let j=0;j<5;j++) band[j].toArray(geo.attributes.color.array,(5*i+j)*3);
      }
      const x=b.y-a.y, y=a.x-b.x, r=width/max(.0001,Math.hypot(x,y));
      for(let j=0;j<5;j++) pos.setXYZ(5*i+j,p.x+x*r*edges[j],p.y+y*r*edges[j],p.z);
    }
    if(dyed) geo.attributes.color.needsUpdate=true;
    pos.needsUpdate=true;
  }
  return {mesh,points,draw,n};
}

// Silk leaves the spindle in elliptical coils. The back half passes behind the
// shoulders. Each coil settles in place, then flattens into the book road.
function skein(scene) {
  const guide=new T.Vector3();
  const turns=Array.from({length:3},()=>ribbon(scene,64));
  function hide() { for (const t of turns) t.mesh.visible=false; }
  function spill(x,y,age,last,wind,scale,face,line) {
    for(let i=0;i<turns.length;i++) {
      const t=turns[i], a=age-i*.069, sign=i%2?1:-1;
      const out=smooth(0,.29,a), fall=smooth(.26,.72,a), gathered=smooth(0,.81,wind);
      const width=out*(1-(last?smooth(.84,1,wind):smooth(1.19,1.34,a)));
      t.draw(0);
      if(width<.01)continue;
      const reel=last?0:smooth(.89,1.32,a);
      const veil=last?sin(PI*wind):0;
      const h=(1-fall)*(y+scale*(1.72+i*.29+1.62*sin(PI*out*.6)))+gathered*(1.04+1.32*i);
      const r=lerp(scale*(.86+(4.59+i*.63)*out)*(1-fall*.56),3.7-.16*i,gathered);
      const cx=x+sign*scale*(1.73+i*.23)*fall*(1-gathered);
      for(let j=0;j<=t.n;j++) {
        const f=j/t.n, theta=sign*2.7+i*2.4+face*(tau*1.04*f+10*min(.8,a)+8*wind);
        const radial=r*(.71+.31*f), z=sin(theta);
        const tilt=sign*(1-fall)*(.14+.066*i);
        const lift=cos(theta)*tilt*radial-z*(.65+.37*i)*(1-fall)+(.5-f)*min(1.3,h);
        const point=t.points[j];
        point.set(cx+radial*cos(theta),.135+i*.051+max(0,h+lift),-.39+z*(2.44+veil*1.1));
        // Take up the discarded winding along the same strand as the knot.
        if(reel>0) {
          const k=(1-reel)*(.59+.15*f)*line.n, l=Math.floor(k);
          guide.lerpVectors(line.points[l],line.points[l+1],k-l);
          point.lerp(guide,smooth(0,.69,reel));
        }
      }
      t.draw(width*((i%2?.132:.154)+.78*veil));
    }
  }
  return {hide,spill};
}

// Both transformations use the actual outer paper skin. Separate each flight
// feather from its neighbour, then turn the leaves edge on over the new wings.
function wrapping(paper) {
  const high={mode:'high',headY:3.85,t:3,length:3,face:-1,side:1,phase:2};
  const folds=[];
  for(const key in paper.J) if(/^(prim|sec)/.test(key)){
    const j=paper.J[key];
    folds.push({j,at:j.position.clone(),side:key.includes('L')?1:-1,n:Number(key.slice(-1))});
  }
  return function peel(g,b,k,asleep) {
    g.root.visible=k<1;

    if(!g.root.visible)return;
    const J=g.J;
    high.headY=asleep?2.54:3.85;
    high.face=b.face;
    high.side=-b.face;
    g.motion.reset(high);
    g.root.position.set(X(b.x),Y(b.y),0);
    g.rig.position.z=-.8;
    g.root.rotation.y=b.face*1.36;
    g.root.scale.setScalar(1);
    g.flash.w=g.hurt.value=0;
    J.jaw.rotation.x=0;
    J.body.scale.setScalar(1-.89*smooth(.28,.99,k));
    J.body.position.y+=k*.42;
    for(const f of folds) {
      const t=smooth(.03*f.n,1,k);
      f.j.position.copy(f.at);
      f.j.position.x+=t*f.side*(4+f.n*.45);
      f.j.position.y+=t*(5-f.n*1.5);
      f.j.position.z+=t*(f.n-3)*2.8;
      f.j.rotation.z+=t*2*f.side;
      f.j.scale.setScalar(1-smooth(.6,1,k)*.999);
    }
  };
}

// Critically damped follow-through. A skipped picture goes straight to its pose.
function spring() {
  let x=0,v=0;
  return (goal,dt,w)=>{
    if(dt>.2) { x=goal; v=0; }
    const a=x-goal, b=v+a*w, decay=Math.exp(-w*dt);
    x=goal+(a+b*dt)*decay;
    v=(v-w*b*dt)*decay;
    return x;
  };
}

export function threadMotion(scene,bird,toy,shell,hatch) {
  const J=bird.J, K=toy.J, line=ribbon(scene,80,true), tip=new T.Vector3(), ankle=new T.Vector3();
  const axis=new T.Vector3(0,0,1), peel=wrapping(shell), loops=skein(scene);
  const turn=spring(), drag=spring(), bounce=spring(), pull=spring(), fan=spring();
  const fledgling=chickMotion(hatch);
  const legs=[], wings=[];
  for (const s of sides) {
    wings.push({s,wing:J['wing'+s],harp:J['fan'+s],strings:J['strings'+s],ear:J['ear'+s],eye:J['eye'+s]});
    for (const a of sides) legs.push({a,s,leg:J['leg'+s+a],paw:J['foot'+s+a]});
  }
  let owner, pinTime=0, beat=0;
  function hide() {
    hatch.root.visible=bird.root.visible=toy.root.visible=line.mesh.visible=shell.root.visible=false;
    loops.hide();
    owner=null;
  }
  function draw(g,b,dt,now) {
    g.root.visible=g.glow.visible=false;
    if(owner!==b){ owner=b; dt=1; pinTime=0; beat=0; }
    const m=b.mode, u=1-b.t/b.long, e=b.long-b.t, q=b.knot;
    const begin=m==='t-begin', last=m==='t-last', hurt=m==='t-hurt'||last;
    const wind=last?smooth(2.94,3.39,e):0;
    const unfold=begin?smooth(.1,.49,u):1-last*smooth(3.18,3.39,e);
    peel(shell,b,unfold,last);
    const molt=last?smooth(.45,.74,e):0;
    const show=smooth(.15,.83,unfold)*(1-molt);
    const size=lerp(b.size,1,wind), small=(1-size)/.6, bare=smooth(1,.78,size), plucked=smooth(.78,.56,size);
    fledgling(b,last?e:0,wind);
    const speed=1+.56*small;
    beat+=dt*speed;
    const flap=sin(beat*5);
    const stalk=m==='t-lurk', leap=m==='t-leap', landed=m==='t-land';
    const warn=m==='t-warn'?smooth(0,.66,u):leap?1-smooth(0,.18,u):0;
    const air=leap?smooth(0,.17,u):hurt?1-smooth(0,.17,e):landed?1-smooth(0,.085,e):0;
    const leapBeat=leap?sin(u*PI):0;
    const impact=landed?sin(PI*smooth(0,.21,e)):0;
    const land=bounce(landed?smooth(.05,.18,e):0,dt,31);
    const hop=land*abs(sin(beat*8)), sit=hurt?smooth(.36,.62,e)*(last?1-wind:1-smooth(.8,1,u)):0;
    const stretch=begin?sin(PI*smooth(.28,.83,u)):0;
    const shake=begin?sin(39*e)*sin(PI*smooth(.48,.91,u)):0;
    const turnTo=b.face>0?PI-.22:.22;
    const spin=hurt?smooth(.025,last?.76:.67,e):0;
    const whirl=sin(PI*spin), yank=hurt?sin(PI*smooth(0,.41,e)):0;
    const dizzy=sit*sin(e*17)*Math.exp(-max(0,e-.56)*3);
    const kick=sin(17*beat);
    const gait=stalk?sin(PI*smooth(0,.56,e)):0;
    const yaw=turn(turnTo,dt,19)+b.face*tau*(spin*(last?3:2)+wind);
    const tow=q.pinned && stalk ? smooth(.05,.42,e)*smooth(.02,.26,b.t) : 0;
    const glance=tow*smooth(.16,.4,e)*smooth(.04,.31,b.t);
    const tread=sin(e*17);
    const strain=q.pinned && (stalk || m==='t-warn' || leap) ? 1 : 0;
    const unwound=stalk?smooth(.07,.82,e):1;
    const slip=unwound*(hurt?1-smooth(.1,.3,e):strain);
    const length=1-.08*small;
    bird.root.visible=show>.005;
    bird.root.position.set(X(b.x)+Math.sign(q.x-b.x)*yank*1.12,
      Y(b.y)+size*(hop*.58+1.97*whirl+yank*1.18)+(1-show)*1.6,-.84);
    bird.root.rotation.y=yaw;
    bird.root.scale.setScalar(size*max(.001,show));
    const pitch=.56*warn-.18*air-.49*sit-.36*land+.22*impact-.85*yank+.16*dizzy;
    J.belly.position.set(-.17*warn,2.38+.35*bare*(1-sit)-.12*warn-.44*sit+.064*flap-.54*impact+.27*stretch+.11*gait*cos(27*e),0);
    J.belly.rotation.set(.08*tow*tread,-b.face*.21*tow,pitch);
    J.belly.scale.set(length,1-.28*bare,1-.26*bare);
    J.neck.position.x=-1+.47*glance;
    J.neck.scale.set(1-.12*bare,1+.24*bare,1);
    J.neck.rotation.z=-.42*glance;
    J.head.rotation.set(.16*shake,.28*dizzy-2.37*glance*b.face,-pitch+.17*warn+.52*sit+.11*glance-.2*stretch+.2*shake);
    J.head.scale.setScalar(1+small*.41);
    J.jaw.rotation.z=.48*whirl;
    J.wrap.scale.setScalar(1-.99*bare);
    J.inner.scale.setScalar(1-.99*plucked);
    J.outer.scale.setScalar(1-.99*bare);
    J.collar.scale.setScalar(1-.99*bare);
    // The aft band walks down the hips, then slips onto the tail.
    J.slip.position.set(slip*1.42,slip*(.06+.21*tread),0);
    J.slip.rotation.x=slip*PI;
    J.slip.scale.setScalar((1-.99*bare)*(1-.99*smooth(.35,1,slip)));
    // A pin lasts through the jerk even though the rules have released it.
    const pinned=q.pinned||hurt&&e<.38;
    pinTime=pinned?pinTime+dt:0;
    const taut=pull(+pinned,dt,34), loose=1-taut;
    const lead=smooth(-.2,.7,-cos(yaw)*Math.sign(q.x-b.x))*(1-smooth(.02,.34,land)*(1-taut));
    const tuck=lead*(1-(hurt?smooth(0,.22,e):0));
    const free=.27*flap-.27*warn+.42*air+.31*shake+.29*land*kick+.37*sit;
    const pulled=-.81-pitch*.81+.105*tow*tread+.31*sit;
    J.tail.rotation.z=drag(lerp(free,pulled,tuck),dt,26);
    J.tail.scale.set(1+.45*tuck,1+.18*tuck,1);
    // Lift the paper off the floor before folding it aft into a low pounce.
    const wingAngle=fan(-.36-.79*warn+.78*air+.47*stretch+.17*land*kick+.3*land+.16*shake+.07*flap-.52*whirl,dt,32);
    for(const {s,wing,harp,strings,ear,eye} of wings) {
      const near=s*cos(yaw);
      const blink=smooth(.974,1,cos(beat*3.3))*(1-warn)*(1-air);
      eye.scale.set(1+.49*small,(1+.49*small)*(1-.9*blink-.17*warn),1);
      ear.rotation.z=-.66*warn+.31*shake+.14*flap;
      wing.scale.set(1,1+.18*bare,1);
      wing.rotation.set(s*.18*whirl,s*(.13+.39*whirl),wingAngle-.24*near+.18*land*near+.31*sit+.13*tuck-.03*tow);
      harp.scale.setScalar(1-.23*bare-.41*plucked);
      strings.scale.setScalar(1-.999*bare);
    }
    // Place toes in road coordinates first. Stretch the bound shank between
    // the rolling shoulder and the fixed foot, including on the support leg.
    for(const {a,s,leg,paw} of legs) {
      const front=a<0, lifted=front?1.52:s*cos(yaw)>0?1:0;
      const step=a*s*gait, stride=16*e;
      leg.position.set(a*1.22*length,0,s*.69).applyAxisAngle(axis,pitch).add(J.belly.position);
      paw.position.set(a*1.36*length+s*.21+(front?-warn*.91-air*1.09:air*.61)
        +land*lifted*.38*kick+step*.67*cos(stride)+a*whirl*1.22-.52*sit-(front?1.31*land+.71*sit:0),
        .27+air*(front?.26:1.04)+land*lifted*(1+.24*kick)+sit*(front?.59:.04)
        +max(0,step*sin(stride))*.76+.74*whirl,s*.69);
      paw.rotation.z=(front?.25:-.42)*air+.4*land*lifted*kick-.57*sit;
      const dx=paw.position.x-leg.position.x, dy=leg.position.y-paw.position.y;
      leg.rotation.z=Math.atan2(dx,dy);
      leg.scale.set(1-.37*bare,Math.hypot(dx,dy)/2.07,1-.37*bare);
      paw.scale.setScalar(1-.11*bare);
      if(front && s*b.face<0) ankle.copy(paw.position);
    }
    bird.root.updateMatrixWorld(true);
    J.end.getWorldPosition(tip);
    ankle.applyMatrix4(bird.root.matrixWorld);

    const reveal=(begin?smooth(.36,.62,u):1)*(last?1-smooth(.25,.62,e):1);
    const bob=.24*loose*max(0,sin(beat*8))**2;
    toy.root.visible=reveal>.001;
    toy.root.position.set(X(q.x),Y(q.y)+.68+bob,.41);
    toy.root.scale.setScalar(max(.001,reveal));
    K.tie.rotation.z=.14*sin(beat*8)+taut*.12*sin(now*46)+leapBeat*1.25;
    K.tie.scale.y=1+.12*loose*sin(beat*8)-.22*taut;
    K.fringe.rotation.z=.2*flap+.13*taut*kick;
    K.pin.scale.setScalar(max(.001,taut));
    K.pin.rotation.z=.23+sin(pinTime*39)*.27*Math.exp(-pinTime*6);
    const start=toy.root.position;
    // Feed the strand through two turns round the lifted wrist before it
    // returns to the tail. The turns slip off as the toy takes the tension.
    const snag=land*loose, r=size*.92, slack=loose*(1-.82*leapBeat);
    for(let i=0;i<=line.n;i++) {
      const t=i/line.n, p=line.points[i].lerpVectors(start,tip,t);
      p.y=lerp(p.y,.155+.18*(1+sin(t*tau*2+now*4))*sin(t*PI),slack*(1-abs(2*t-1)**3));
      p.z+=slack*.69*sin(t*tau*2);
      if(snag>.001) {
        const f=min(1,max(0,(t-.36)/.39)), angle=f*tau*2;
        const w=snag*min(1,t/.36,(1-t)/.25);
        p.x=lerp(p.x,ankle.x+r*cos(angle),w);
        p.y=lerp(p.y,ankle.y+size*(.6-f+.3*cos(angle)),w);
        p.z=lerp(p.z,ankle.z+r*sin(angle),w);
      }
      // Route the strand under the paws on the camera side of the rump.
      // Keep the entire turn at the tail visible even when the knot is ahead.
      const f=max(0,(t-.73)/.27);
      if(tuck>0) {
        const run=min(1,t/.73);
        const turn=sin(PI*f), lift=1-cos(.5*PI*f);
        const heel=Y(b.y)+size*(.32+.33*taut+.17*tow*tread);
        const back=Math.sign(q.x-b.x);
        const rx=lerp(start.x,tip.x,run)-back*turn*size*(.92+.19*tow*tread);
        const sag=sin(PI*run)*(.22+.13*sin(12*t-6*beat))*loose;
        const ry=lerp(lerp(start.y,heel,run)-sag,tip.y,lift);
        p.x=lerp(p.x,rx,tuck);
        p.y=lerp(p.y,ry,tuck);
        p.z=lerp(p.z,lerp(.35-.97*sin(PI*run),tip.z,lift),tuck);
      }
      // Each tug pays out another fold. Stop at the forefoot, leaving
      // the long run from the paws to the planted arrow dead straight.
      if(tow>0 && t>.48) {
        const d=sin(t*22+e*17)*smooth(.48,.69,t)*smooth(1,.83,t);
        p.y+=size*tow*.18*d;
        // A bight of the released band draws tight under the rump.
        const bight=smooth(.67,.81,t)*smooth(.97,.81,t)*tow;
        p.y+=bight*size*.75*cos(2*PI*f);
        p.x+=bight*size*.58*sin(2*PI*f);
      }
      p.y=max(.112,p.y);
      p.lerp(tip,1-reveal);
    }
    line.draw(.104*reveal);
    if(hurt) loops.spill(X(b.x),Y(b.y),e,last,wind,size+.14,b.face,line);
    else loops.hide();
  }
  function sleep(b,age) {
    peel(shell,b,0,true);
    const back=smooth(0,.37,age);
    shell.root.position.z=-5.4*back;
    shell.root.position.y-=.7*back;
    shell.root.scale.setScalar(1+back*.37);
    shell.root.position.x=lerp(X(b.x),X(gate.x),back);
  }
  return {hide,draw,sleep,stand:b=>peel(shell,b,0,false)};
}

// Let the loose coils settle before the chick springs out. Its local -X
// points at Sella, with a quarter turn towards the camera to show both eyes.
function chickMotion(chick) {
  const J=chick.J, pair=sides.map(s=>({s,stub:J['stub'+s],brow:J['brow'+s],
    eye:J['pupil'+s],toe:J['toe'+s]}));
  return (b,t,wind)=>{
    const up=smooth(.85,1.09,t);
    chick.root.visible=t>.64 && wind<.94;
    if(!chick.root.visible)return;
    const pop=sin(PI*up), look=smooth(1.25,1.51,t)*smooth(2.03,1.78,t);
    const cover=smooth(1.55,1.79,t), cry=smooth(1.95,2.1,t)*smooth(3.07,2.88,t);
    const beat=PI*(t-2.01)/.31, hop=cry*abs(sin(beat)), shout=cry*max(0,sin(2*beat));
    const yaw=b.face>0?PI-1.02:1.02;
    chick.root.position.set(X(b.x),Y(b.y)+.41*hop+.13*pop,-.15);
    chick.root.rotation.y=yaw+b.face*(.16*look+.13*cry*cos(beat)+tau*wind);
    const scale=(.09+.96*up)*(1-smooth(.3,.96,wind));
    chick.root.scale.set(scale,scale*(1+.18*pop+.09*hop-.09*look),scale);
    J.face.rotation.set(.13*look,.09*b.face*look,.69*look-.21*cry-.11*shout);
    J.face.position.y=.77-.12*look+.08*hop;
    J.chin.rotation.z=.06+.73*cry+.59*shout;
    for(const {s,stub,brow,eye,toe} of pair) {
      stub.position.set(-.12-.41*cover,.17+.05*hop+s*.04*cover,s*(.44-.14*cover));
      stub.rotation.set(s*(-.98*(1-cover)+.83*cover+.12*cry*cos(2*beat)),0,-.27*cover);
      brow.rotation.z=-.32*look+.21*cry;
      eye.scale.y=1-.91*sin(PI*smooth(1.72,1.85,t));
      toe.rotation.z=.54*hop;
    }
  };
}
