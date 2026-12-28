import * as T from 'three';
import {X, Y, smooth, lerp} from './kit.js';
import {ROWS} from './puppet.js';
const {sin,cos,PI,max,min}=Math;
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
    top:Array.from({length:ROWS+1},(_,j)=>silk['up'+i+'_'+j]),
    end:Array.from({length:ROWS+1},(_,j)=>silk['end'+i+'_'+j])
  }));
  const value=new Float32Array(32), velocity=value.slice();
  let fresh, step, time;
  function reset() {
    fresh=true; time=0; velocity.fill(0);
    for(const line of lines) line.age=-1;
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
  function pose(g,b,dt) {
    step=min(.5,max(0,dt)); time+=step;
    const J=g.J, mode=b.mode, hoist=mode==='s-hoist', hang=mode==='s-hang';
    const swing=mode==='s-swing', drop=mode==='s-drop', last=mode==='s-last';
    const active=hoist||hang||swing||drop||last;
    const k=active?1-b.t/b.long:0, age=b.long-b.t;
    const lift=hoist?smooth(.09,.65,k):+active;
    const fall=drop?sin(PI*k):0, heap=last?smooth(0,.1,age):0;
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
    const clearance=smooth(.3,4,Y(b.y));
    const yaw=spring(0,direction*(1-2*turn)*(1.34-.28*panic+.21*panic*sin(4*time)-.26*spread),25);
    // The remaining off-centre support lifts its end of the body.
    const sag=(offset||direction*.76)*(.29*min(2,lost)+.26*shock);
    const lean=spring(1,clearance*lift*(sag+direction*.16*reach+.055*sin(time*4))*(1-spread)
      -direction*.17*speed,24,.67)*(1-spread);
    const slope=lean*sin(yaw);
    g.root.rotation.set(0,yaw,lean,'ZXY');
    const squash=1-.36*heap-.17*bounce;
    J.body.scale.y=squash;
    J.body.position.y=2.24+.39*lift+.22*shock-1.55*heap-.26*bounce;
    J.body.rotation.x=.1*speed;
    // Rotate around the centre of the breast instead of around the floor.
    g.rig.position.set(0,2.4,0).applyQuaternion(g.root.quaternion.conjugate());
    g.rig.position.y-=2.4;
    g.root.quaternion.conjugate();
    g.rig.position.z-=.18;
    J.chest.rotation.x=-.14*reach-.14*shock-.2*heap;
    J.neck1.position.z=1.066+.45*lift-.6*heap;
    J.neck1.rotation.x=.06*reach-.26*panic+.11*sin(5*time)*lift-.41*heap;
    J.neck2.rotation.x=.62*slope-.12-.25*shock-.19*heap;
    J.head.rotation.set(.16*lift+.38*slope-.64*panic-.34*shock-.35*fall+.48*heap+.46*bounce,
      -.23*direction*panic,.15*sin(time*5)+heap*sin(age*13)*.65);
    J.jaw.rotation.x=0;
    J.tail1.rotation.set(.44*speed+.97*heap,.19*sin(time*5),0);
    J.tail2.rotation.x=.22*sin(time*5-.7);
    J.tail3.rotation.x=-.54+.51*shock;
    J.tail4.rotation.x=-.61+.28*sin(time*6-1.7);
    for(let l=0;l<2;l++) {
      const s=l?-1:1, side=l?'R':'L', near=-s*sin(yaw);
      const paddle=sin(time*14+s*1.57)*(hoist?lift:.22+.55*panic);
      const open=spring(2+l,min(1,.18*lift+.35*reach+.29*speed+.42*shock+.54*fall+.47*spread),17);
      const bank=spring(4+l,1.49-.74*open-.54*min(lost,2)*max(near,0)*clearance+.11*paddle-.18*heap,16);
      J['wing'+side+1].rotation.set(.14*open+.22*shock+.36*fall-slope-.09*heap,s*(1.23-.95*open),s*bank,'XZY');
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
        upper.rotation.x=spring(i,lerp(aim+slope-.52*shock,front?-1.83+.28*near:1.87-.16*near,spread),27,.72);
        lower.rotation.x=spring(i+1,lerp(bend+.25*paddle*clearance,front?.94:-1.44,spread),21,.74);
        wrist.rotation.x=front?-.39*lift+.24*reach:1.03*lift;
        foot.rotation.x=.44*lift-.37*reach-.12*paddle-.6*speed+spread*(front?.79:-1.17);
        upper.rotation.z=s*(.12*lift+.35*shock+.26*fall);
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
    for(let i=0;i<3;i++) {
      const line=lines[i], r=active?b.ribbons[i]:null, x=r?X(r.off):0;
      const whip=hoist?smooth(.02+.034*i,.23+.034*i,k):+active;
      const tie=hoist?smooth(.21+.034*i,.34+.034*i,k):+active;
      const front=smooth(.3,1.9,x*sin(yaw));
      const base=3.43+x*lean*.62-.15*front-1.42*heap;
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
      // An edge-on twist relaxes to full width when the first pass unlocks the silk.
      const twist=spring(17+i,b.swings&&b.fresh>0?.24:.59,24);
      for(let j=0;j<=ROWS;j++){
        const u=j/ROWS, h=20*u;
        const upper=line.top[j], lower=line.end[j];
        const wave=sin(time*13+i+h*1.2);
        const tension=.045*wave-.19*direction*speed*sin(h*.55);
        upper.position.set(x+tension+(r?.cut?line.x-X(b.x+r.off)+.51*wave*loose:0),
          (r?.cut?line.y-Y(b.y)+cut*30:base+21*(1-whip))+h,lerp(depth-.14,.16,smooth(0,2,h))-.17*sin(h));
        upper.rotation.y=twist*sin(h*.73+time*3+i);
        upper.scale.setScalar(r?.cut&&cut>.85?.001:1);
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
    fresh=false;
  }
  return {reset,pose};
}
