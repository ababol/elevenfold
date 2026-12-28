// Lightning grows from the road. Forks, sparks and the filaments of the ball share one ribbon buffer.
import * as T from 'three';
import {X,Y,S,rnd,smooth} from './kit.js';
import {hillY} from './hills.js';
const {sin,cos,min,max}=Math;
export function storm(root,halo) {
  // Each segment is a four-vertex ribbon. Leave space for the cape and warnings at every detail.
  const geo=new T.BufferGeometry(), pos=new T.BufferAttribute(new Float32Array(4000*3),3), uv=new T.BufferAttribute(new Float32Array(4000*3),3);
  const ix=[];
  for(let i=0;i<4000;i+=4) ix.push(i,i+1,i+2,i+1,i+3,i+2);
  geo.setAttribute('position',pos);
  geo.setAttribute('light',uv);
  geo.setIndex(ix);
  const mesh=new T.Mesh(geo,new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,forceSinglePass:true,side:T.DoubleSide,
    vertexShader:`attribute vec3 light; varying vec3 p;
    void main(){p=light; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 p;
    void main(){
      float r=abs(p.x)*6.;
      if(p.z<0.){
        gl_FragColor=vec4(vec3(.94,.16,.22)*(1.-smoothstep(2.,6.,r))*p.y,1.);
        return;
      }
      vec3 halo=mix(vec3(.12,.45,1.),vec3(1.,.51,.118),p.z);
      gl_FragColor=vec4((vec3(3.2)*(1.-smoothstep(.15,.83,r))+halo*1.9*exp(-r*1.2))*p.y,1.);
    }`
  }));
  mesh.frustumCulled=false; mesh.renderOrder=8;
  const light=halo('#82cfff',5);
  root.add(mesh,light);
  let count,limit;
  function line(x,y,a,b,z,w,power,warm=0){
    if(count>=limit)return;
    const k=6*w/(Math.hypot(a-x,b-y)||1),dx=(y-b)*k,dy=(a-x)*k;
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
  function tree(q,x,y,h,power,grow,lod){
    const steps=lod===0?32:16, branches=lod===0?6:4, n=q.n;
    let u=x,v=y;
    for(let j=1;j<=steps;j++){
      const f=min(grow,j/steps), a=x+h*(.07*sin(8*f+n)*f+.045*(rnd(n,j)-.5)+.19*(rnd(n)-.5)*f), b=y+f*h;
      line(u,v,a,b,.21,.08,power);
      if(j% (steps/8)===0 && j<=branches*steps/8){
        const k=j*8/steps, l=min(grow-f,(1-f)*.61);
        if(l>0){
          const dx=h*l*(k%2?1:-1)*(.33+.48*rnd(j,n)),dy=h*l;
          fork(a,b,a+dx,b+dy,.21,.035,power,n+k,lod?6:12,1);
          if(!lod) fork(a+dx*.5,b+dy*.5,a+dx*.28,b+dy,.21,.021,power,n-j,5,1);
        }
      }
      u=a;v=b;
      if(f>=grow)break;
    }
    for(let i=0;i<8;i++)line(x,y,x+cos(i*.44)*.81,y+.11+sin(i*.44)*rnd(i),.22,.034,power);
  }
  const start=new T.Vector3(),end=new T.Vector3();
  function arc(face,side,x,y,a,b,w,power,seed,warm=0){
    start.set(side*x,y,2.24).applyMatrix4(face);
    end.set(side*a,b,2.24).applyMatrix4(face);
    fork(start.x,start.y,end.x,end.y,max(start.z,end.z)+.49,w,power,side*seed,9,warm);
  }
  return (b,s,t,cloud,lod,quiet)=>{
    count=0;limit=lod===0?4000:lod===1?2192:1456;
    light.visible=false;
    const center=X(b.x),m=b.mode, strength=quiet ? .52:1;
    for(let i=0;i<bolts.length;i++){
      const q=bolts[i],x=X(q.x),y=hillY(x);
      if(q.on>0){
        const age=(q.tree ? .42:.24)-q.on;
        tree(q,x-center,y,q.tree?9:m==='spark'?max(1.9,Y(b.hand.y)-.45):14,strength*smooth(0,.1,q.on),q.tree?smooth(-.04,.18,age):1,lod);
      }
    }
    const ball=b.ball;
    if(ball||m==='ballWarn'){
      const size=ball?1:smooth(0,.71,1-b.t/b.long), r=TUNE.boss.ballR*S*size;
      const x=ball?X(ball.x-b.x):X(b.hand.x-b.x)+1.08*b.t/b.long,y=ball?Y(ball.y):Y(b.hand.y)-1.44;
      const spin=ball?-ball.spin:t*3, back=ball&&ball.back;
      if(back && x>-7){
        fork(x,y,s.sun.x,s.sun.y,.56,.061,strength*smooth(-7,-3,x),19,24,1);
      }
      light.visible=true; light.position.set(x,y,1.25);
      light.scale.setScalar(5*size);
      cloud.put(x,y,0,r*2.35,r*2.4,spin,.34,.62,1.24);
      for(let j=0;j<8;j++){
        const a=spin+j*.7854, dx=r*cos(a),dy=r*sin(a);
        cloud.put(x+.61*dx,y+.61*dy,.28,r*1.31,r*1.17,a,back?1.48:.36,.69,back ? .45:1.25);
        fork(x,y,x+dx,y+dy,.63,.053*size,strength,j+6,7,j%2);
        fork(x+dx,y+dy,x+r*cos(a+.7854),y+r*sin(a+.7854),.64,.04*size,strength,j,5);
      }
    }
    for(let i=0;i<waves.length;i++){
      const w=waves[i],x=X(w.x),a=x-center,y=hillY(x);
      if(w.crackle){
        for(let l=0;l<4;l++)fork(a,y+.59,a+cos(l*1.57+t*5)*.81-w.d*.61,y+.65+sin(l*1.57+t*5)*.64,.36,.065,strength,l+4,8,l%2);
      }else{
        // A rolling white curl separates moving cloud from the lilac road.
        for(let l=0;l<4;l++)cloud.put(a-w.d*l*.53,y+.69-l*.12,-.19-l*.06,2.24-l*.23,2.16-l*.3,-w.d*t*6+l,.52+l*.15,.66+l*.11,1.26);
        let u=a,v=y+.71;
        for(let j=1;j<=16;j++){
          const f=j/16,theta=f*7.9-t*w.d*5,r=.76*f;
          const h=a+r*cos(theta),k=y+.71+r*sin(theta);
          line(u,v,h,k,.12,.044,strength*.76*sin(f*3.14),.36);
          u=h;v=k;
        }
      }
    }
    if(b.slammed>0 && (m==='pinch'||m==='clap')){
      const f=1-b.slammed/.3,x=m==='pinch'?X(b.spot-b.x):-2,y=m==='pinch'?0:5.3;
      for(let j=0;j<7;j++){
        const a=j*2.39;
        cloud.put(x+cos(a)*f*3,y+(.5+.5*sin(a))*f*2.8,m==='pinch'?-.81:.62,2.4*(1-f),1.79*(1-f),a);
      }
    }
    if(s.spark>.1 || s.point>.1){
      const {x,y,z}=s.finger,d=s.point*3.1-s.spark*.86;
      fork(x,y,x-1.06,y+d,z+.27,.061,strength*max(s.point,s.spark),7,13);
    }
    const charge=max(s.wind,s.laugh,.58*s.stand);
    if(charge>.05){
      for(let i=-1;i<=1;i+=2){
        const power=strength*charge*(.46+.23*sin(5*s.time+i));
        arc(s.face,i,.89,.86,2.13,1.08,.04,power,5,1);
        arc(s.face,i,1.51,-1.68,3.16,-2.36,.046,power,19);
        arc(s.face,i,2.26,-1.97,2.77,-2.72,.028,power,8,1);
      }
    }
    if(s.inhale>0)for(let i=0;i<34;i++){
      const a=s.time*4+i*2.39,f=(s.time*.89+rnd(i,3))%1;
      const x=s.lip.x-(1-f)*(6+rnd(i)*17),y=s.lip.y*f*f+(1-f)*(1+rnd(2,i)*6)+sin(a)*.5;
      line(x,y,x+.21*cos(a),y+.14*sin(a),-.56,.014,s.inhale*sin(f*3.14),-1);
    }
    if(s.wipe>.1){
      const f=(t*1.12)%1, x=s.tear.x+.25*f,y=s.tear.y-1.19*f;
      line(x,y,x+.044,y-.23,-.81,.074,s.wipe*sin(f*3.14));
    }
    if(s.daze>.1){
      for(let i=0;i<5;i++){
        const a=t*3+i*1.2566,x=-1+3.9*cos(a),y=8.91+heightOffset(s)+.74*sin(a);
        line(x-.26,y,x+.26,y,-1,.064,s.daze,1);
        line(x,y-.39,x,y+.39,-1,.056,s.daze,1);
      }
    }
    mesh.visible=count>0;
    geo.setDrawRange(0,count*1.5);
    pos.needsUpdate=uv.needsUpdate=true;
  };
}
function heightOffset(s){return 3.8*s.sit+2.35*s.stand;}
