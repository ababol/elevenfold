// Thunderbolts, flying splinters and their filaments share one ribbon buffer.
import {forge} from './zeus-iron.js';
import * as T from 'three';
import {X,Y,S,rnd,smooth,lerp} from './kit.js';
const {sin,cos,min,max}=Math;
const clampFlight=t=>min(1,max(0,t/.158));
export function storm(root,halo) {
  // Each segment is a four-vertex ribbon. Leave space for the cape and warnings at every detail.
  const steel=forge(root);
  const geo=new T.BufferGeometry(), pos=new T.BufferAttribute(new Float32Array(3520*3),3), uv=new T.BufferAttribute(new Float32Array(3520*3),3);
  const ix=[];
  for(let i=0;i<3520;i+=4) ix.push(i,i+1,i+2,i+1,i+3,i+2);
  geo.setAttribute('position',pos);
  geo.setAttribute('light',uv);
  geo.setIndex(ix);
  const mesh=new T.Mesh(geo,new T.ShaderMaterial({
    transparent:true,depthWrite:false,forceSinglePass:true,side:T.DoubleSide,
    vertexShader:`attribute vec3 light; varying vec3 p;
    void main(){p=light; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 p;
    void main(){
      float r=abs(p.x);
      if(p.z<-.5){
        float haze=1.-smoothstep(.07,1.,r);
        gl_FragColor=vec4(mix(vec3(.29,.32,.43),vec3(.92,.9,.86),.6+.4*p.x),p.y*haze);
        return;
      }
      float heat=smoothstep(.5,.91,p.z);
      vec3 gold=mix(vec3(.33,.19,.95),vec3(1.,.51,.045),heat);
      vec3 c=mix(vec3(2.4,2.,1.43),gold,smoothstep(.18,.36,r));
      c=mix(c,vec3(.11,.039,.24),smoothstep(.42,.64,r));
      gl_FragColor=vec4(c,p.y*(1.-smoothstep(.62,1.,r)));
    }`
  }));
  mesh.frustumCulled=false; mesh.renderOrder=8;
  const light=halo('#82cfff',5);
  root.add(mesh,light);
  let count,limit;
  function line(x,y,a,b,z,w,power,warm=0){
    if(count>=limit)return;
    const k=3*w/(Math.hypot(a-x,b-y)||1),dx=(y-b)*k,dy=(a-x)*k;
    pos.setXYZ(count,x+dx,y+dy,z);
    pos.setXYZ(count+1,x-dx,y-dy,z);
    pos.setXYZ(count+2,a+dx,b+dy,z);
    pos.setXYZ(count+3,a-dx,b-dy,z);
    for(let i=0;i<4;i++) uv.setXYZ(count++,i%2?1:-1,power,warm);
  }
  function fork(x,y,a,b,z,w,power,seed,steps,warm=0){
    let u=x,v=y;
    for(let i=1;i<=steps;i++){
      const k=i/steps, d=(rnd(i,seed)-.5)*(i===steps?0:.88/steps);
      const h=x+(a-x)*k+(b-y)*d, l=y+(b-y)*k+(x-a)*d;
      line(u,v,h,l,z,w*(1-.32*k),power,warm);
      u=h;v=l;
    }
  }
  function rod(x,y,z,length,angle,power,seed,twist){
    const c=cos(angle),s=sin(angle);
    steel.put(x,y,z,length,angle,twist);
    for(let i=0;i<(limit<1000?1:3);i++){
      const sign=i%2?1:-1, dy=length*(i*.31+.14),dx=length*sign*.074;
      const a=x+c*dx+s*dy,b=y-s*dx+c*dy,h=length*(.092+.07*rnd(seed,i));
      fork(a,b,a+(sign*c+s)*h,b+(c-s*sign)*h,z+.04,.031*min(length/5,1.56),power,seed+i,6);
    }
  }
  return (b,s,t,cloud,lod,quiet)=>{
    steel.mesh.count=0;
    count=0;limit=lod===0?3520:lod===1?1440:656;
    light.visible=false;
    const m=b.mode,k=1-b.t/b.long,seed=Math.floor(t*(quiet?4:12));
    const power=quiet?.76:1;
    if(s.giant>.01){
      const size=s.giant;
      const len=(11.85+1.7*s.charge)*size;
      rod(-.49*len,14.69+.27*s.charge,-2.14,len,Math.PI/2,size,seed,.21*sin(t*4));
      for(let j=-1;j<=1;j+=2){
        fork(j*5,14.78,j*8.15,15.36,-1.34,.056,size,seed+j,12);
        fork(j*4.9,14.86,j*3.1,13.61,-1.38,.043,size,seed-j,9,1);
      }
    }
    for(let i=b.old?-1:0;i<bolts.length;i++){
      const q=i<0?b.old:bolts[i],side=i===bolts.length-1?b.side:-b.side;
      const palm=side<0?s.L:s.R;
      const centre=b.phase===3&&i===1;
      const fly=i>=0&&m==='cast'?1-clampFlight(b.t):1, size=i>=0&&m==='cast'?smooth(.28,.59,k):1;
      if(size<=0||q.lift>=1)continue;
      let x=X(q.x-b.x),y=Y(floorAt(q.x)), angle=0;
      let z=-.63;
      const beat=sin(q.age*19+max(0,q.age-5)**2*13);
      const surge=b.phase===1?smooth(5,7,q.age):0;
      if(fly<1){
        angle=(side*.43-.28*sin(k*9))*(1-fly);
        x=lerp(centre?s.lip.x:palm.x-2.52*size*sin(angle),x,fly);
        y=lerp(centre?s.lip.y-4.2:palm.y-2.52*size*cos(angle),y,fly)+1.55*sin(fly*Math.PI);
        z=lerp(centre?-.8:palm.z,z,fly);
      }else angle=(quiet?.003:.012+.025*surge)*beat;
      const lift=smooth(0,1,q.lift);
      if(lift&&b.phase===3)fork(x,y+3,0,15,-.63,.081,power*sin(lift*3.14),seed,24);
      if(lift){
        x+=((b.phase===3?0:palm.x)-x)*lift;
        y+=((b.phase===3?15:palm.y)-y)*lift;
        angle=1.57*lift;
      }
      rod(x,y,z,5.32*size*(1-lift)*(.99+.15*surge+.012*beat),angle,size*(1-lift),seed+i,.31+.19*sin(4*t+i)+1.5*fly*(1-fly));
      if(fly===1&&lift===0){

        const impact=1-smooth(0,.52,q.age);
        for(let d=-1;d<=1;d+=2){
          fork(x,y+.13,x+d*(1.15+.38*beat+impact),y+.21,-.37,.047+.036*impact,power,seed+d,8);
          cloud.put(x+d*.62,y+.2,-.37,1.81,.94+.15*beat,d*.37,1.35,1.16,.94);
          cloud.put(x+d*.91,y+.19,-1.16,2.52,1.36,-d*.37);
          if(impact)cloud.put(x+d*(1-impact)*2.1,y+.57,-.77,2.68*impact,1.88*impact,d*impact);
        }
        if(q.age>5)for(let j=0;j<3;j++){
          const a=(q.age-5)*(.9+j*.13)+j/3, f=a%1;
          fork(x,y+f*3,x+sin(7*a)*1.58,y+f*3+1,-.28,.047,power*sin(f*3.14),seed+j,7,1);
        }
      }
    }
    if(b.phase===2&&m==='live'&&b.t>1.4&&b.t<7.21){
      const h=b.arc*S, x=X(b.spot-b.x);
      for(let d=0;d<2;d++){
        const a=X(bolts[d].x-b.x);
        fork(a,h,a+(x===a?-1:1)*b.side*1.14,h,-.51,.069,power,seed+d,9);
      }
    }
    if(liveArc(b)){
      const a=X(bolts[0].x-b.x), x=X(b.spot-b.x), y=b.arc*S;
      fork(a,y,x,y,-.44,.31,power,seed,13);
      fork(a,y,x,y,-.36,.166,power,seed+21,9,1);
      fork(a,y,x,y,-.36,.055,power,seed-52,6);
    }
    for(let i=0;i<waves.length;i++){
      const w=waves[i],x=X(w.x-b.x);
      fork(x-.62,.14,x,1.15,.22,.11,power,i+seed,6);
      fork(x,1.15,x+.62,.14,.22,.11,power,i+seed,6,1);
    }
    for(let i=0;i<arrows.length;i++){
      const a=arrows[i];
      if(!a.charge||a.mode!=='fly')continue;
      const x=X(a.x-b.x),y=Y(a.y);
      const tail=min(5,Math.hypot(x-X(a.fromX-b.x),y-Y(a.fromY)));
      fork(x,y,x-tail*cos(a.a),y+tail*sin(a.a),.31,.174,power,seed,11,1);
      fork(x,y,x-tail*cos(a.a),y+tail*sin(a.a),.29,.072,power,seed+26,6);
      light.visible=true; light.position.set(x,y,.26);
      light.scale.setScalar(2.95); light.material.opacity=.83*power;
    }
    if(s.reach>.03||s.shock>.03&&b.shock>2.32){
      for(let j=0;j<6;j++){
        const a=j*1.047+t;
        fork(s.lip.x,s.lip.y,s.lip.x+3*cos(a),s.lip.y-1.3+2*sin(a),-.4,.054,max(s.reach,s.shock),seed+j,8,j%2);
      }
    }
    if(s.puff>0 && s.puff<1){
      // A soft tube, drifting away from the mouth, unravels from the upper edge.
      const f=s.puff, x=s.lip.x+(b.side<0?-1:1)*5.85*f, y=s.lip.y+2.42*f*f;
      for(let j=0;j<32&&count<limit;j++)for(let l=0;l<4;l++){
        const a=(j+(l>>1))*Math.PI/16, edge=l%2?1:-1;
        const roll=.5+.5*sin(a*5+t*4), r=.35+1.53*f+.21*roll;
        const w=min(.72,r*.78)*(.92+.34*sin(7*a-5*t));
        pos.setXYZ(count,x+(r+w*edge)*.87*cos(a),y+(r+w*edge)*sin(a),-.19);
        uv.setXYZ(count++,edge,smooth(0,.13,f)*smooth(1,.52+.24*roll,f),-1);
      }
    }
    if(b.shock>0){
      const f=1-smooth(2.46,3.2,b.shock);
      for(let j=-1;j<=1;j+=2){
        if(f<1){
          fork(j*4.8,14.4,j*10.2,.25,-.6,.19,power*(1-f),seed+j,28);
          fork(j*5,14.4,j*17,8,-.52,.087,power*(1-f),seed-j,19,1);
          for(let l=0;l<6;l++){
            const d=(f-.042*l)*18;
            if(d>0)cloud.put(j*d,.5+.74*sin(f*3.14),-.71,4*(1-f),2.63*(1-f),j*f);
          }
        }
        for(let l=0;l<6;l++){
          const a=t*.56+2.42*l, x=j*(5.3+2.1*sin(a)),y=10+5.33*cos(a);
          fork(x,y,x+j*.9,y+.64,-1.23,.046,s.shock*power,seed+l,6,l%2);
        }
      }
    }
    if(s.offer>.93 && gate && Math.abs(p.x-gate.x)<38 && !s.rise){
      fork(s.lip.x,s.lip.y,s.lip.x-1.6,s.lip.y+.52,-.72,.044,power*max(0,sin(6*t)),seed,10,1);
    }
    // A countershot leaves its luminous path visible for a beat.
    if(b.flash>0&&b.atX){
      const f=1-b.flash/.35,x=X(b.atX-b.x),y=Y(b.atY);
      if(b.fromX)fork(X(b.fromX-b.x),Y(b.fromY),x,y,.04,.109,power*(1-f),seed,24,1);
      light.visible=true; light.position.set(x,y,.23);
      light.scale.setScalar(7*(1-f)); light.material.opacity=.65*power;
      for(let i=0;i<(lod?9:16);i++){
        const a=i*2.39,d=(1+f*3.83)*(.54+rnd(i)*.56);
        fork(x,y,x+d*cos(a),y+d*sin(a),-.28,.082*(1-f),power*(1-f),i,6,i%2);
      }
    }
    steel.mesh.visible=steel.mesh.count>0;
    steel.mesh.instanceMatrix.needsUpdate=true;
    mesh.visible=count>0;
    geo.setDrawRange(0,count*1.5);
    pos.needsUpdate=uv.needsUpdate=true;
  };
}
