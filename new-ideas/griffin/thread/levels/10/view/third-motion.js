import * as T from 'three';
import {X,Y,lerp,smooth} from './kit.js';
const {sin,cos,PI,max,min,abs} = Math, tau=2*PI;
const sides=[-1,1];

// Camera-facing silk with a crimson belly and a narrow gold lip.
function ribbon(scene,n) {
  const geo=new T.BufferGeometry(), pos=new T.BufferAttribute(new Float32Array((n+1)*15),3);
  const colours=[], idx=[], points=Array.from({length:n+1},()=>new T.Vector3());
  for(let i=0;i<=n;i++) {
    for(const c of ['#770d37','#ff2947','#ff4249','#ffcd48','#fff4ba']) colours.push(...new T.Color(c).toArray());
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
    for(let i=0;i<=n;i++){
      const a=points[max(0,i-1)], b=points[min(n,i+1)], p=points[i];
      const x=b.y-a.y, y=a.x-b.x, r=width/max(.0001,Math.hypot(x,y));
      for(let j=0;j<5;j++) pos.setXYZ(5*i+j,p.x+x*r*edges[j],p.y+y*r*edges[j],p.z);
    }
    pos.needsUpdate=true;
  }
  return {mesh,points,draw,n};
}

// Silk leaves the spindle in elliptical coils. The back half passes behind the
// shoulders. Each coil settles in place, then flattens into the book road.
function skein(scene) {
  const turns=Array.from({length:3},()=>ribbon(scene,64));
  function hide() { for (const t of turns) t.mesh.visible=false; }
  function spill(x,y,age,last,wind,scale,face) {
    for(let i=0;i<turns.length;i++) {
      const t=turns[i], a=age-i*.069, sign=i%2?1:-1;
      const out=smooth(0,.29,a), fall=smooth(.26,.72,a), gathered=smooth(0,.81,wind);
      const width=out*(1-(last?smooth(.66,1,wind):smooth(.92,1.26,a)));
      t.draw(0);
      if(width<.01)continue;
      const h=(1-fall)*(y+scale*(1.72+i*.29+1.62*sin(PI*out*.6)))+gathered*(1.25+1.11*i);
      const r=lerp(scale*(.86+(4.59+i*.63)*out)*(1-fall*.56),2.6-.19*i,gathered);
      const cx=x+sign*scale*(1.73+i*.23)*fall*(1-gathered);
      for(let j=0;j<=t.n;j++) {
        const f=j/t.n, theta=sign*2.7+i*2.4+face*(tau*1.04*f+10*min(.8,a)+8*wind);
        const radial=r*(.71+.31*f), z=sin(theta);
        const tilt=sign*(1-fall)*(.14+.066*i);
        const lift=cos(theta)*tilt*radial+-z*(.65+.37*i)*(1-fall)+(.5-f)*min(1.3,h);
        t.points[j].set(cx+radial*cos(theta),.135+i*.051+max(0,h+lift),-.39+z*2.44);
      }
      t.draw(width*(i%2?.132:.154));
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

export function threadMotion(scene,bird,toy,shell) {
  const J=bird.J, K=toy.J, line=ribbon(scene,80), tip=new T.Vector3(), ankle=new T.Vector3();
  const axis=new T.Vector3(0,0,1), peel=wrapping(shell), loops=skein(scene);
  const turn=spring(), drag=spring(), bounce=spring(), pull=spring(), fan=spring();
  const legs=[], wings=[];
  for (const s of sides) {
    wings.push({s,wing:J['wing'+s],harp:J['fan'+s],ear:J['ear'+s],eye:J['eye'+s]});
    for (const a of sides) legs.push({a,s,leg:J['leg'+s+a],paw:J['foot'+s+a]});
  }
  let owner, pinTime=0, beat=0;
  function hide() {
    bird.root.visible=toy.root.visible=line.mesh.visible=shell.root.visible=false;
    loops.hide();
    owner=null;
  }
  function draw(g,b,dt,now) {
    g.root.visible=g.glow.visible=false;
    if(owner!==b){ owner=b; dt=1; pinTime=0; beat=0; }
    const m=b.mode, u=1-b.t/b.long, e=b.long-b.t, q=b.knot;
    const begin=m==='t-begin', last=m==='t-last', hurt=m==='t-hurt'||last;
    const wind=last?smooth(.54,.91,u):0, unfold=begin?smooth(.1,.49,u):1-smooth(.79,.97,u)*last;
    peel(shell,b,unfold,last);
    const show=smooth(.15,.83,unfold);
    const size=lerp(b.size,1,wind), small=(1-size)/.6, chick=last?smooth(.13,.33,u)*(1-wind):0;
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
    const yaw=turn(turnTo,dt,19)+b.face*(tau*(spin*(last?3:2)+wind)-.43*chick);
    const length=1-.14*small;
    bird.root.visible=show>.005;
    bird.root.position.set(X(b.x)+Math.sign(q.x-b.x)*yank*1.12,
      Y(b.y)+size*(hop*.58+1.97*whirl+yank*1.18)+(1-show)*1.6,-.84);
    bird.root.rotation.y=yaw;
    bird.root.scale.setScalar(size*max(.001,show));
    const pitch=.56*warn-.18*air-.49*sit-.36*land+.22*impact-.85*yank+.16*dizzy;
    J.belly.position.set(-.17*warn,2.38-.12*warn-.44*sit+.064*flap-.54*impact+.27*stretch+.11*gait*cos(27*e),0);
    J.belly.rotation.z=pitch;
    J.belly.scale.set(length+.24*chick,1+.07*small,1+.25*chick);
    J.neck.position.x=-1+.31*chick;
    J.head.rotation.set(.16*shake,.28*dizzy-.26*chick*b.face,-pitch+.17*warn+.52*sit-1.03*chick-.2*stretch+.2*shake+.14*chick*kick);
    J.head.scale.setScalar(1+small*.51+.22*chick);
    J.jaw.rotation.z=chick*(.48+.38*sin(31*e))+.48*whirl;
    J.wrap.scale.setScalar(1-.99*chick);
    J.collar.scale.copy(J.wrap.scale);
    J.tail.rotation.z=drag(.27*flap-.27*warn+.42*air+.31*shake+.29*land*kick+.37*sit,dt,21);
    J.tail.scale.copy(J.wrap.scale);
    // Lift the paper off the floor before folding it aft into a low pounce.
    const wingAngle=fan(-.36-.79*warn+.78*air+.47*stretch+.17*land*kick+.3*land+.16*shake+.07*flap-.52*whirl,dt,32);
    for(const {s,wing,harp,ear,eye} of wings) {
      const near=s*cos(yaw);
      const blink=smooth(.974,1,cos(beat*3.3))*(1-warn)*(1-air);
      eye.scale.set(1+.49*small,(1+.49*small)*(1-.9*blink-.17*warn),1);
      ear.rotation.z=-.66*warn+.31*shake+.14*flap+.38*chick;
      wing.scale.setScalar(1+.48*chick);
      wing.rotation.set(s*.18*whirl,s*(.13+.39*whirl-.37*chick),wingAngle-.24*near+.18*land*near+.31*sit-1.46*chick);
      harp.scale.setScalar((1-.18*small)*(1-.998*chick));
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
      leg.scale.set(1-.99*chick,Math.hypot(dx,dy)/2.07,1-.99*chick);
      paw.scale.setScalar(1-.98*chick);
      if(front && s*b.face<0) ankle.copy(paw.position);
    }
    bird.root.updateMatrixWorld(true);
    J.end.getWorldPosition(tip);
    ankle.applyMatrix4(bird.root.matrixWorld);
    if(hurt) loops.spill(X(b.x),Y(b.y),e,last,wind,size+.14,b.face);
    else loops.hide();

    // A pin lasts through the jerk even though the rules have released it.
    const pinned=q.pinned||hurt&&e<.38;
    pinTime=pinned?pinTime+dt:0;
    const taut=pull(+pinned,dt,34), loose=1-taut;
    const reveal=(begin?smooth(.36,.62,u):1)*(last?1-smooth(.09,.27,u):1);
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
    const snag=land*loose, r=size*.92;
    for(let i=0;i<=line.n;i++) {
      const t=i/line.n, p=line.points[i].lerpVectors(start,tip,t);
      const slack=loose*(1-.82*leapBeat);
      p.y=lerp(p.y,.155+.18*(1+sin(t*tau*2+now*4))*sin(t*PI),slack*(1-abs(2*t-1)**3));
      p.z+=slack*.69*sin(t*tau*2);
      if(snag>.001) {
        const f=min(1,max(0,(t-.36)/.39)), angle=f*tau*2;
        const w=snag*min(1,t/.36,(1-t)/.25);
        p.x=lerp(p.x,ankle.x+r*cos(angle),w);
        p.y=lerp(p.y,ankle.y+size*(.6-f+.3*cos(angle)),w);
        p.z=lerp(p.z,ankle.z+r*sin(angle),w);
      }
      p.lerp(tip,1-reveal);
    }
    line.draw(.094*reveal);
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
