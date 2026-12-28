import * as T from 'three';
import {X, Y, smooth, lerp} from './kit.js';
import {ROWS} from './puppet.js';
const {sin,cos,PI,max,min,abs}=Math;
const shutX=[.292,.285,.232,.169,.104,.057,0];
const shutY=[.054,-.032,-.131,-.228,-.328,-.42,-.516];
const shutZ=[.378,.325,.234,.155,.089,.046,0];

export function puppetMotion(silk) {
  const pos=new T.Vector3(), sideAxis=new T.Vector3();
  const pins=Object.keys(silk).filter(n=>/^(fore|hind)/.test(n)).map(name=>({
    name, pin:silk[name], side:name[4]==='L'?1:-1, radius:[0,.71,.43,.28][name[5]]
  }));
  const lines=Array.from({length:3},(_,i)=>({
    bow:silk['bow'+i], age:-1, x:0, y:0, length:0,
    spark:silk['spark'+i], thread:silk['thread'+i], ring:1, strike:0, arrow:null,
    wire:Array.from({length:ROWS+1},(_,j)=>silk['wire'+i+'_'+j]),
    top:Array.from({length:ROWS+1},(_,j)=>silk['up'+i+'_'+j]),
    end:Array.from({length:ROWS+1},(_,j)=>silk['end'+i+'_'+j])
  }));
  const value=new Float32Array(32), velocity=value.slice();
  let fresh, step, time, prevX, prevY, lastCut;
  const eyes=['L','R'].map((side,i)=>({white:silk['white'+side], pupil:silk['pupil'+side], side:i?-1:1}));
  const bill=new T.Vector3(), faceEye=new T.Vector3();
  const turnHead=new T.Quaternion(), parent=new T.Quaternion(), euler=new T.Euler();
  function reset() {
    fresh=true; time=0; velocity.fill(0);
    lastCut=-1;
    for(const line of lines) {
      line.age=-1; line.ring=1; line.arrow=null;
    }
  }
  function spring(i,target,hz=20,d=.78) {
    if(fresh) return value[i]=target;
    let x=value[i], v=velocity[i];
    for(let t=step;t>0;){
      const h=min(t,.008);
      v+=h*(hz*hz*(target-x)-2*hz*d*v);
      x+=v*h; t-=h;
    }
    velocity[i]=v;
    return value[i]=x;
  }
  // Sample the arrow's path relative to the moving cord, including on
  // slow frames. This is purely visual. The arrow keeps its rules velocity.
  function pluck(b,r,line,arrows) {
    for(const a of arrows) {
      if(a.mode!=='fly'||a===line.arrow||a.gone) continue;
      const dx=a.x-b.x-r.off, dy=b.y-a.y, t=min(a.age,step);
      const oldX=dx-a.vx*t+b.x-prevX, oldY=dy+a.vy*t+prevY-b.y;
      if(min(oldX,dx)>3||max(oldX,dx)<-3) continue;
      const k=oldX===dx?1:max(0,min(1,oldX/(oldX-dx)));
      const at=lerp(oldY,dy,k);
      if(at<=62) continue;
      line.strike=at*.05;
      line.ring=0; line.arrow=a;
    }
  }
  // Once the three upper ends have snapped out of the picture, their
  // loose lengths drift back. The hem lands first and the slack piles up.
  function drape(row,order,u,age,d) {
    const rest=smooth(.04+.14*order,.84+.16*order+.12*u,age);
    const flight=1-rest, phase=age*9+order*2.7-u*6;
    let x,y,z;
    if(order===0) {
      x=d*(-3.9+3.46*u+.38*sin(u*7));
      y=.32+1.49*sin(PI*u)**2;
      z=2.16+.37*cos(PI*u);
    } else {
      const target=order===1?faceEye:bill;
      const t=u-.56;
      x=target.x+d*(t*(order===1?-1:1)*1.32+.28*sin(7*t));
      y=target.y+t*(order===1?3.6:4.2)-3.4*t*t;
      z=target.z+.52+.34*cos(t*6);
    }
    row.position.set(x+flight*(1.3*sin(phase)+1.2*d*(order-1)),
      max(.19,y)+flight*(16+3*u+.67*cos(phase)),z+.53*flight*cos(phase));
    row.rotation.set(0,.3*sin(7*u)+flight*cos(phase),0);
    row.scale.setScalar(order===0?.81:order===1?.59:.65);
  }
  function pose(g,b,dt,arrows) {
    step=min(.5,max(0,dt)); time+=step;
    const J=g.J, mode=b.mode, hoist=mode==='s-hoist', hang=mode==='s-hang';
    const swing=mode==='s-swing', drop=mode==='s-drop', last=mode==='s-last';
    const active=hoist||hang||swing||drop||last;
    const k=active?1-b.t/b.long:0, age=b.long-b.t;
    const lift=hoist?smooth(.09,.65,k):+active;
    const fall=drop?sin(PI*k):0, heap=last?smooth(0,.1,age):0;
    const pile=last?smooth(.01,.24,age):0;
    const spread=last?1:drop?smooth(.14,.83,k):0;
    const bounce=last?sin(17*age)*Math.exp(-age*4):0;
    const direction=hoist||hang||swing?-b.side:b.face;
    const speed=swing?sin(PI*k):0;
    // Draw up the far paw first. Hold the silhouette until the descent.
    const reach=spring(16,hang?smooth(.12,.65,k):swing?smooth(.69,.46,k):0,33);
    const turn=swing?smooth(.75,1,k):0;
    let lost=0, offset=0;
    if(active) for(const r of b.ribbons) if(r.cut){lost++;offset-=r.off/46;}
    const panic=spring(14,+(lost===2),23), shock=spring(15,active?smooth(.01,.21,b.flash):0,43);
    const clearance=smooth(.5,3.8,Y(b.y));
    const hook=panic*clearance;
    const limp=spring(20,+(lost===1),27)*clearance;
    const grab=hook*(.5+.5*sin(time*6));
    const yaw=spring(0,direction*(1-2*turn)*(1.34-.42*hook+.36*hook*sin(2.6*time)-.26*spread),25);
    // The remaining off-centre support lifts its end of the body.
    const sag=(offset||direction*.83)*(.52*limp+.89*panic+.35*shock);
    const lean=spring(1,clearance*lift*(sag+direction*.16*reach*(1-panic)+(.055+.08*panic)*sin(time*4))*(1-spread)
      -direction*.17*speed,27,.56)*(1-spread);
    const slope=lean*sin(yaw);
    g.root.rotation.set(0,yaw,lean,'ZXY');
    const squash=1-.18*heap-.21*bounce;
    J.body.scale.y=squash;
    J.body.position.y=2.24+.39*lift+.42*shock-1.47*heap-.23*bounce+.21*hook+.14*pile;
    J.body.rotation.x=.1*speed+.42*pile;
    // Rotate around the centre of the breast instead of around the floor.
    g.rig.position.set(offset*(.98*hook+.26*limp),2.4,0).applyQuaternion(g.root.quaternion.conjugate());
    g.rig.position.y-=2.4;
    g.root.quaternion.conjugate();
    g.rig.position.z-=.18;
    J.chest.rotation.x=-.14*reach-.14*shock-.22*heap-.42*pile;
    J.neck1.position.z=1.066+.45*lift-.7*heap;
    J.neck1.rotation.x=.06*reach-.16*panic+.11*sin(5*time)*lift-.43*heap;
    J.neck2.rotation.x=.74*slope-.12-.25*shock-.27*heap-.26*hook;
    J.neck2.position.y=.614+.12*hook+.77*heap;
    J.neck2.position.x=-direction*1.03*pile;
    J.head.rotation.set(.16*lift+.38*slope-.59*panic-.34*shock-.35*fall+1.12*heap+.46*bounce,
      -direction*(.5*hook+.7*heap),.15*sin(time*5)+heap*sin(age*13)*.24+direction*1.14*pile);
    // Look up towards the supporting bow, even as the torso twists
    // underneath it. On landing roll the face back towards the camera.
    if(hook>.001 || pile>0) {
      parent.copy(g.root.quaternion).multiply(J.body.quaternion).multiply(J.chest.quaternion)
        .multiply(J.neck1.quaternion).multiply(J.neck2.quaternion).invert();
      const look=offset*.96-.31*sin(yaw);
      euler.set(lerp(-1.04,-.23+.14*sin(16*age),pile),
        lerp(look,direction*.33,pile),lerp(.13*lean,direction*(1.12+.2*cos(11*age)),pile),'YXZ');
      turnHead.setFromEuler(euler).premultiply(parent);
      J.head.quaternion.slerp(turnHead,min(1,hook+pile));
    }
    J.jaw.rotation.x=0;
    J.tail1.rotation.set(.44*speed+.97*heap,.19*sin(time*5),0);
    J.tail2.rotation.x=.22*sin(time*5-.7);
    J.tail3.rotation.x=-.54+.51*shock;
    J.tail4.rotation.x=-.61+.28*sin(time*6-1.7);
    for(let l=0;l<2;l++) {
      const s=l?-1:1, side=l?'R':'L', near=-s*sin(yaw);
      const droop=limp*smooth(-.32,.42,near);
      const umbrella=smooth(-.4,.4,-near)*pile;
      const paddle=sin(time*14+s*1.57)*(hoist?lift:.22+.55*panic);
      const open=spring(2+l,min(1,.18*lift+.35*reach+.29*speed+.42*shock+.54*fall+.47*spread+.15*umbrella-.12*hook),17);
      const bank=spring(4+l,1.49-.74*open-1.36*droop-.47*hook+.11*paddle-.38*heap+.55*umbrella,16);
      J['wing'+side+1].rotation.set(.14*open+.22*shock+.36*fall-slope-.09*heap-.72*droop+.88*umbrella,s*(1.23-.95*open),s*bank,'XZY');
      J['wing'+side+2].rotation.set(0,-1.137*s*(1-open),-.27*s*(1-open));
      J['wing'+side+3].rotation.set(0,.728*s*(1-open),0);
      J['wing'+side+4].rotation.y=0;
      for(let f=0;f<7;f++){
        J['prim'+side+f].rotation.set(shutX[f]*(1-open)+.04*sin(time*8-f*.5),
          s*shutY[f]*(1-open),s*shutZ[f]*(1-open));
      }
      J['crest'+side].rotation.z=s*(.17+.47*shock);
      for(let a=0;a<2;a++){
        const front=!a, name=(front?'fore':'hind')+side;
        const upper=J[name+1], lower=J[name+2], wrist=J[name+3], foot=J[name+4];
        const i=6+4*l+2*a, drag=.33*sin(time*4+s)*lift;
        const aim=front?-.52*lift-.64*reach+.73*speed+.26*near*reach+.41*paddle*clearance
          :.48*lift+.43*speed+.3*near-drag;
        const bend=front?1.26*lift-.89*reach+.28*speed:.1*speed-1.37*lift;
        // A limp paw straightens first. One forearm then snatches at
        // the surviving bow, with the other one half a cycle behind.
        const snatch=front?(near>0?grab:hook-grab):0;
        const slack=front?droop+hook:hook;
        const arm=lerp(aim,front?-.52+.14*paddle:.61+.2*paddle,slack)-1.96*snatch;
        const elbow=lerp(bend+.25*paddle*clearance,front?1.32:-1.73,slack)-1.67*snatch;
        const rear=lerp(1.87-.16*near,3.5-.24*near,pile);
        upper.rotation.x=spring(i,lerp(arm+slope-.52*shock,front?-1.83+.28*near+.13*pile:rear,spread),27,.72);
        lower.rotation.x=spring(i+1,lerp(elbow,front?.94:-1.44+.12*pile,spread),21,.74);
        wrist.rotation.x=front?-.39*lift+.24*reach:1.03*lift-.13*pile;
        foot.rotation.x=.44*lift-.37*reach-.12*paddle-.6*speed+spread*(front?.79:-1.17);
        upper.rotation.z=s*(.12*lift+.35*shock+.26*fall+.22*pile);

      }
    }
    g.flash.set(1,.48,.12,.15*shock);
    g.root.updateMatrixWorld(true);
    for(const {name,pin,side,radius} of pins) {
      const j=J[name];
      sideAxis.setFromMatrixColumn(j.matrixWorld,0).normalize();
      pos.setFromMatrixPosition(j.matrixWorld).sub(g.root.position);
      pin.position.copy(pos).addScaledVector(sideAxis,side*radius);
      pin.rotation.y=yaw+side*PI/2;
      pin.scale.setScalar(max(.001,lift));
    }
    // Two little paper eyes sit in the dark masks. Keep their ink
    // pupils round through the tumble, even with a squashed chest.
    const wide=min(1,panic+heap+.65*shock);
    bill.set(0,-.26,1.23).applyMatrix4(J.head.matrixWorld).sub(g.root.position);
    for(const {white,pupil,side} of eyes) {
      const v=white.position.set(.78*side,.11,.73).applyMatrix4(J.head.matrixWorld).sub(g.root.position);
      v.z+=.32+.37*pile;
      const size=wide*smooth(-.07,.62,v.z-J.head.matrixWorld.elements[14]+g.root.position.z-.28);
      white.scale.setScalar(max(.001,size));
      pupil.scale.copy(white.scale);
      pupil.position.set(v.x+size*lerp(.1*offset,.132*sin(age*15),heap),
        v.y+size*lerp(.13,.132*cos(age*15),heap),v.z+.045);
      if(side*direction>0) faceEye.copy(v);
    }
    const unlocked=b.swings>0 && b.fresh>0 && !(b.last2>0) && (hang||swing);
    for(let i=0;i<3;i++) {
      if(active && b.ribbons[i].cut && lines[i].age<0) lastCut=i;
    }
    for(let i=0;i<3;i++) {

      const line=lines[i], r=active?b.ribbons[i]:null, x=r?X(r.off):0;
      const whip=hoist?smooth(.02+.034*i,.23+.034*i,k):+active;
      const tie=hoist?smooth(.21+.034*i,.34+.034*i,k):+active;
      const front=smooth(.3,1.9,x*sin(yaw));
      const base=3.43+x*lean*.52-.15*front-1.42*heap+.32*hook+.12*hook*sin(time*13);
      const depth=1.74-.38*front;
      if(r?.cut){
        if(line.age<0){
          line.age=0;line.x=X(b.x+r.off);line.y=Y(r.y);
          line.length=max(.32,line.y-Y(b.y)-base);
        } else line.age+=step;
      } else line.age=-1;
      const cut=max(0,line.age), loose=smooth(0,.38,cut);
      const spill=smooth(.12,.98,cut);
      const bow=line.bow;
      bow.position.set(x,base,depth);
      bow.rotation.z=lean+.09*sin(time*8+i)+loose*.91;
      bow.scale.setScalar(max(.001,tie*(.94-.17*front)*(1-loose)));
      const free=unlocked || !!r?.cut;
      const width=spring(17+i,+free,39,.52);
      const wound=max(0,1-width);
      line.ring+=step;
      if(!free && active && !fresh && arrows && whip===1) pluck(b,r,line,arrows);
      const note=line.ring, twang=.41*sin(note*54)*Math.exp(-note*9);
      line.spark.position.set(x,line.strike,1.95);
      line.spark.scale.setScalar(max(.001,.88*(1-smooth(.03,.24,note))));
      const fray=(time*1.92)%1;
      line.thread.position.set(x,base+.14,depth+.2);
      line.thread.rotation.z=.21*sin(time*12);
      line.thread.scale.setScalar(max(.001,panic*(r?.cut?0:1)*sin(PI*fray)**3));
      for(let j=0;j<=ROWS;j++){
        const u=j/ROWS, h=20*u;
        const upper=line.top[j], lower=line.end[j], wire=line.wire[j];
        const wave=sin(time*13+i+h*1.2);
        const tension=.065*wave-.19*direction*speed*sin(h*.55);
        const z=lerp(depth-.14,.16,smooth(0,2,h))-.17*sin(h);
        const foot=base+21*(1-whip);
        const vibration=twang*min(1,h)*Math.exp(-.32*abs(base+h-line.strike));
        upper.position.set(x+tension+(r?.cut?line.x-X(b.x+r.off)+.51*wave*loose:0),
          (r?.cut?line.y-Y(b.y)+cut*30:foot)+h,z);
        upper.rotation.y=.27*sin(h*.73+time*3+i)+wound*(h*1.28+3.1);
        upper.scale.setScalar(r?.cut&&cut>.85?.001:max(.0001,width));
        wire.position.set(x+vibration-.13*direction*speed*sin(h*.55),foot+h,z);
        wire.rotation.y=width*6.28;
        wire.scale.set(max(.0001,wound*1.21),.83,max(.0001,wound*1.21));
        if(wound<.002) wire.position.set(0,0,0);
        if(width<.002 || cut>.85) upper.position.set(0,0,0);
        if(last) {
          const order=(i-lastCut+2)%3;
          drape(upper,order,u,age,direction);
        }
        if(!r?.cut || cut>1.17) {
          lower.position.set(0,0,0);
          lower.scale.setScalar(.0001);
          continue;
        }
        // The free end keeps its height for a beat, then folds over in
        // a travelling S. Let the road catch the hem before the rest.
        const side=i===1?-1:1, phase=6*u-10*cut+i;
        const bend=loose*sin(phase), sag=sin(loose*PI);
        const length=min(line.length,10);
        const y=lerp(base,base+length*u,1-loose)
          +sag*(1.9*sin(PI*u)-1.2*u)+loose*(1.46*sin(phase*.7)*u-3.8*u*spill);
        lower.position.set(x+side*(1.35*bend*u+sag*u+spill*(1.8*u-.5)),
          max(.1-Y(b.y),y),lerp(depth,1.8,loose)+loose*u*.4);
        lower.rotation.set(.5*bend,.65*bend,loose*.83*cos(phase));
        lower.scale.setScalar(max(.001,(1-.26*loose)*(1-smooth(.52,1.17,cut))));
      }
    }
    if(last) for(const {top} of lines) {
      for(let j=0;j<=ROWS;j++) {
        const a=top[max(0,j-1)].position, c=top[min(ROWS,j+1)].position;
        top[j].rotation.z=Math.atan2(a.x-c.x,c.y-a.y);
      }
    }
    prevX=b.x; prevY=b.y; fresh=false;
  }
  return {reset,pose};
}
