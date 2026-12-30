// Sun Breath. Layered strokes in one transparent draw, back to front.
// Width along the bridge (not along the normal to the ray) is what burns.
import * as T from 'three';
import {S,X,Y} from './kit.js';
const {min,max,sin,cos,PI,hypot}=Math;
const sat=x=>min(1,max(0,x)), mix=(a,b,k)=>a+(b-a)*k;
function ease(x){x=sat(x);return x*x*(3-2*x)}
const wine=[.19,.002,.025],coral=[1.28,.025,.008],gold=[2.6,.93,.018],white=[4.1,3.8,1.96];
const amber=[1.6,.36,.017];
const paints=[wine,coral,gold,white];

export function makeSunbeam({scene,camera}){
  const geometry=new T.BufferGeometry(),capacity=1500;
  const pos=new T.BufferAttribute(new Float32Array(3*capacity),3).setUsage(T.DynamicDrawUsage);
  const rgba=new T.BufferAttribute(new Float32Array(4*capacity),4).setUsage(T.DynamicDrawUsage);
  const index=new T.BufferAttribute(new Uint16Array(3*capacity),1).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('position',pos);geometry.setAttribute('color',rgba);geometry.setIndex(index);
  const ink=new T.MeshBasicMaterial({vertexColors:true,transparent:true,side:T.DoubleSide,
    depthWrite:false,fog:false,toneMapped:false});
  ink.forceSinglePass=true;
  const page=new T.Mesh(geometry,ink);
  page.frustumCulled=page.visible=false;page.renderOrder=3;scene.add(page);
  const source=new T.Vector3(),hinge=new T.Vector3(),tip=new T.Vector3();
  let n=0,count=0;
  // Successive cross sections of one brush stroke.
  function span(i,x,y,z,dx,dy,dz,c,a=1){
    if(i){
      const ix=index.array;
      ix[count++]=n-2;ix[count++]=n-1;ix[count++]=n;
      ix[count++]=n;ix[count++]=n-1;ix[count++]=n+1;
    }
    pos.setXYZ(n,x-dx,y-dy,z-dz);pos.setXYZ(n+1,x+dx,y+dy,z+dz);
    rgba.setXYZW(n++,c[0],c[1],c[2],a);rgba.setXYZW(n++,c[0],c[1],c[2],a);
  }
  // Bring the flattened head up to the paper without moving it in the picture.
  function paper(p){
    const eye=camera.position;
    p.sub(eye).multiplyScalar((-.3-eye.z)/p.z).add(eye);
  }
  // A hooked flame. Its second edge is shorter and sweeps into the first.
  function tongue(x,y,dx,dy,width,bend,a,steps=8,coats=3){
    const l=max(.01,hypot(dx,dy)),nx=-dy/l,ny=dx/l;
    for(let k=0;k<coats;k++){
      for(let i=0;i<=steps;i++){
        const s=i/steps*(1-.18*k),arch=4*s*(1-s);
        const w=width*sat((1-i/steps)*1.3)*(.72+.46*arch)*(1-.32*k);
        const offset=bend*arch*(1.38-s)+k*.06*width;
        span(i,x+s*dx+nx*offset,y+s*dy+ny*offset,-.32,nx*w,ny*w,0,paints[k+1],a);
      }
    }
  }
  function drink(t,d){
    const time=min(BEAM.sweep.load-.25,t),x=source.x,y=source.y;
    const dx=tip.x-x,dy=tip.y-y;
    // On the left bank the sun can be immediately behind the crown.
    // Curl round it in front of the open jaws, then turn back into them.
    const short=ease((dx*d+9)/12);
    for(let j=-1;j<=1;j++){
      const reach=ease((time-.065*Math.abs(j))/.48);
      if(!reach)continue;
      for(let k=0;k<3;k++){
        for(let i=0;i<=36;i++){
          const s=i/36*reach,r=1-s,arc=sin(PI*s),slope=PI*cos(PI*s);
          const phase=12*s-time*14+j*2;
          const curl=d*(2.5*s+short*(2.6+j*.94));
          const lift=1.36+1.67*j+.7*sin(phase*.56)*r-.68*short;
          const cx=x+dx*s+arc*curl,cy=y+dy*s+arc*lift;
          const tx=dx+slope*curl+arc*d*2.5;
          const ty=dy+slope*lift+arc*.7*(6.72*r*cos(phase*.56)-sin(phase*.56));
          const w=(j?.32:.93)*ease(s*6)*ease((reach-s)*16+.37)*(.37+.84*r)
            *(.89+.3*sin(phase))*(k===0?1:k===1?.79:.42)/max(.1,hypot(tx,ty));
          span(i,cx,cy,-.3,-ty*w,tx*w,0,paints[k+1],ease(time*6)*ease(s*9));
        }
      }
    }
  }
  function scorch(b,t,after,foot){
    const B=BEAM.sweep,d=b.beam.dir,x=X(foot),y=Y(standAt(foot));
    const duration=t-after,life=1-ease(after/B.rest);
    const speed=(B.to-B.from)*S/B.fire;
    // Each plank has its own time of impact, also when the ray cuts short.
    for(let i=0;i*.55<=(B.to-B.from)*S;i++){
      const struck=i*.55/speed,age=t-struck;
      if(struck>duration||age>=.6)continue;
      const at=sweepAt(b,B.load+struck),u=X(at),v=Y(standAt(at))+.067;
      const heat=1-ease(age/.6),deep=(1.74+.23*sin(i*7.7))*(.55+.45*heat);
      for(let j=0;j<2;j++){
        const w=j?.22:.26,z=j?deep*.7:deep;
        const alpha=life*(j?1-ease(age/.31):heat*.86);
        const c=j?(age<.1?white:gold):amber;
        span(0,u,v,-z,w*.86,0,0,c,alpha);
        span(1,u,v,0,w,0,0,c,alpha);
        span(2,u,v,z,w*.94,0,0,c,alpha);
      }
    }
    const hot=1-ease(after/.155);
    if(hot>0){
      const size=hot*(1.17+.54*(1-ease(t/.18)));
      for(let j=-1;j<=1;j+=2){
        const beat=sin(t*34+j);
        tongue(x,y+.13,j*d*1.54*size,(.67+.26*beat)*size,.24*size,-j*d*.17*size,hot);
        tongue(x,y+.11,j*d*.79*size,(1.25-.36*beat)*size,.19*size,-j*d*.25*size,hot);
      }
      tongue(x,y+.1,-d*.13,.91*size,.52*size,0,hot);
    }
    // A few splinters leap from the place they were struck.
    for(let i=0;i<5;i++){
      const age=(t+i*.076)%.38,hit=t-age;
      if(hit<0||hit>duration)continue;
      const at=sweepAt(b,B.load+hit),vx=d*(i%2?7:-3),vy=15+3*sin(i*4);
      const a=life*(1-ease((age-.12)/.26));
      tongue(X(at)+vx*age,Y(standAt(at))+.12+age*(vy-35*age),vx*.064,(vy-70*age)*.063,.21*a,.05,a,5,3);
    }
  }
  function jet(b,foot,t,after){
    const B=BEAM.sweep,y=Y(standAt(foot)),x=X(foot),d=b.beam.dir;
    const start=X(b.x+d*20),top=Y(b.y+12);
    const drain=sat(after/.105);
    if(drain>=1)return;
    for(let k=0;k<4;k++){
      for(let i=0;i<=64;i++){
        const s=drain+(1-drain)*i/64,phase=34*s-39*t;
        const wave=sin(phase)+.53*sin(phase*1.78+1),curl=sin(17*s-26*t);
        const w=B.half*S*(k===0?1.09+.055*wave:k===1?.86+.098*wave:k===2?.64+.11*wave:.26+.13*wave);
        const taper=1-ease((drain-s+.24)/.24)*ease(drain*11);
        const offset=(k<2?0:.063*curl)*d;
        // The tooth line gives way to the exact rule segment by the muzzle.
        const root=1-ease(s/.16);
        const px=mix(start,x,s)+(hinge.x-start)*root;
        const py=mix(top,y,s)+(hinge.y-top)*root;
        span(i,px+offset,py,-.3*(1-s),w*taper,0,0,paints[k],1-drain*drain);
      }
    }
  }
  return (dt,now,D,sun)=>{
    page.visible=false;
    const b=boss,q=b?.beam;
    if(!D?.root.visible||q?.kind!=='sweep'||q.t<=0||!D.breath)return;
    n=count=0;
    const B=BEAM.sweep,d=q.dir,t=q.t,f=t-B.load,after=max(q.out,f-B.fire);
    const jaw=D.head.J.jaw;
    jaw.getWorldPosition(hinge);
    tip.set(0,-.46,2.51);
    D.head.root.localToWorld(tip);
    tip.lerp(jaw.localToWorld(source.set(0,-.58,1.91)),.5);
    paper(hinge);paper(tip);
    if(f<0){
      sun(-.3,source);
      drink(t,d);
      const fill=ease((t-.36)/.75);
      if(fill){
        tongue(hinge.x,hinge.y,tip.x-hinge.x,tip.y-hinge.y,.67*fill,.09*d,fill);
        tongue(hinge.x,hinge.y,d*.56,1.18,.34*fill,.24*d,fill);
        tongue(tip.x,tip.y,-.98*d,-.58,.41*fill,-.16*d,fill);
      }
    }else{
      const foot=sweepAt(b,t-after);
      scorch(b,f,after,foot);
      if(!q.out)jet(b,foot,f,after);
      if(firing(b)){
        const dx=tip.x-hinge.x,dy=tip.y-hinge.y;
        for(let i=-1;i<=1;i+=2){
          const l=1.04+.23*sin(f*38+i);
          tongue(hinge.x,hinge.y,dx*l,dy*l,.26,i*.48,1);
        }
      }else if(after>0){
        // Release from the last firing pose, independent of the coughing head.
        const a=1-ease(after/B.rest),l=1.69+after*2.7;
        source.set(X(b.x+d*20)+d*l*cos(D.breathAngle),Y(b.y+12)-l*sin(D.breathAngle)-17*after*after,
          D.root.position.z-D.root.scale.z);
        paper(source);
        tongue(source.x,source.y,-d*.44,1.28*a,.36*a,.23*d,a);
      }
    }
    if(!count)return;
    geometry.setDrawRange(0,count);
    pos.needsUpdate=rgba.needsUpdate=index.needsUpdate=true;
    page.visible=true;
  };
}
