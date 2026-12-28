// The lightning follows the same cubic as the lock and splits at the cuff.
import * as T from 'three';
import {X,Y,rnd,smooth,lerp} from './kit.js';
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
      vec3 halo=mix(vec3(.32,.23,1.),vec3(1.,.51,.118),p.z);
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
  function curve(path,i,f){
    const g=1-f;
    return path[i]*g*g*g+3*path[i+4]*f*g*g+3*path[i+8]*f*f*g+path[i+12]*f*f*f;
  }
  function crown(x,y,f,amp,short){
    for(let i=0;i<(short?7:13);i++){
      const a=.27+i*2.39, r=(.85+rnd(i,7)*2.09)*f;
      fork(x,y,x+cos(a)*r,y+Math.abs(sin(a))*r,-.14,.051,amp,i,short?4:7,i%2);
    }
  }
  return (b,s,t,cloud,lod,quiet)=>{
    count=0;limit=lod===0?3560:lod===1?1840:1216;
    light.visible=false;
    const m=b.mode, strength=quiet ? .52:1, k=1-b.t/b.long, seed=Math.floor(t*(quiet?4:14));
    const x=X(b.spot-b.x), y=Y(floorAt(b.spot));
    if(s.charge>=0){
      const path=s.path.elements, f=s.charge;
      let u=path[0],v=path[1];
      for(let j=1;j<=26;j++){
        const a=f*j/26, h=curve(path,0,a)+.31*(rnd(j,seed)-.5), l=curve(path,1,a)+.42*(rnd(seed,j)-.5);
        line(u,v,h,l,-.19,.084,strength*(.23+.82*j/26),j%3===0?1:0);
        if(j%4===0)fork(h,l,h+1.6*sin(j+seed),l+1.32*cos(seed-j),-.18,.044,strength*.88,j,7,1);
        u=h;v=l;
      }
      light.visible=true; light.position.set(u,v,.09); light.scale.setScalar(4.7);
      light.material.opacity=.67*strength;
      for(let j=0;j<5;j++)fork(u,v,u+1.12*cos(j*2.39+t),v+1.12*sin(j*2.39+t),-.21,.047,strength,j,6,j%2);
    }
    if(m==='comb'){
      for(let i=-1;i<=1;i+=2){
        const power=strength*s.comb;
        fork(s.lip.x,s.lip.y,s.lip.x+2.55*i,s.lip.y-1.6,-.62,.043,power,seed+i,14);
        fork(s.lip.x+i*2.2,s.lip.y-1,s.lip.x+i*4.4,s.lip.y+.35,-.64,.028,power,seed-i,9,1);
      }
    }
    if(b.strike>0){
      const f=1-b.strike/.44;
      for(let i=0;i<8;i++){
        const a=i*2.39;
        cloud.put(x+cos(a)*3.2*f,y+f*(1+.86*sin(a)),-.62,2.4*(1-f),1.87*(1-f),a);
      }
      if(b.phase===2&&m==='spent'){
        crown(x,y+.27,.5+f,strength*(1-f),lod);
        fork(x,y+.07,x+.34,y+2.33,-.14,.14,(1-f)*strength,seed,10);
      }
    }
    for(let i=0;i<waves.length;i++){
      const w=waves[i], a=X(w.x-b.x), d=w.d, trail=min(3,Math.abs(a-x));
      cloud.put(a-d*trail*.5,.51,-.55,trail*1.78,1.52,0,.13,.14,.31);
      for(let j=0;j<3;j++)fork(a-d*trail,.37,a+d*.38,.55+.29*j,-.29,.091,strength,j+seed,9,j%2);
      fork(a,.14,a+d*.13,1.41,-.28,.097,strength,seed,8);
    }
    if(m==='sweep'){
      const a=X(sweepX()-b.x), d=b.face;
      for(let j=0;j<6;j++)cloud.put(a+d*(1.15+j*.29),.72+.21*sin(j+t*17),-.31,2.34-j*.26,1.96-j*.24,t*3+j);
      for(let j=0;j<5;j++)fork(a-d*3,.26+j*.2,a,.29+j*.2,-.18,.029,.74*strength,seed+j,8,1);
    }
    for(let i=0;i<6;i++)if(cuffBare(i)){
      const a=X(cuffX(i)-b.x), h=Y(cuffY(i)), speed=6+6*smooth(1.7,0,b.t);
      for(let j=0;j<4;j++){
        const r=t*speed+j*1.571;
        fork(a+.85*cos(r),h+.85*sin(r),a+1.8*cos(r+.38),h+1.67*sin(r+.38),-.21,.034,strength*(.66+.29*sin(t*9+j)),j+seed,6,j%2);
      }
    }
    if(b.loose>0){
      const f=1-b.loose/1.2, a=X(b.cutX-b.x), h=Y(b.cutY);
      for(let j=0;j<14;j++){
        const r=j/14, q=2.3*(1-f*f), dx=sin(j*3.7)*f*3.54;
        cloud.put(lerp(a,s.lip.x,r)+dx,lerp(h,s.lip.y,r)+.82*sin(j+f*2)+f*3.48,-.81-.05*j,q*1.32,q,j+f);
        const u=a+cos(j*2.39)*f*4, v=h+sin(j*2.39)*f*4+f*(3-4*f);
        line(u,v,u+.16*cos(j),v+.17*sin(j),-.36,.089*(1-f),strength,1);
      }
    }
    const bank=s.stand*(m==='fallen'?1-smooth(0,2.3,b.long-b.crumble):1);
    if(bank>0){
      for(let i=-6;i<=6;i++){
        const a=i*4.05+.53*sin(t*.71+i*4), l=17.33+.67*cos(t*.81+i)-.056*i*i+6.85*(1-bank);
        const glint=(quiet ? .08:.36)*max(0,sin(3*t+i*2.39))**6;
        cloud.put(a,l-.64,-7.8+.18*cos(i),10.32,(8.74+.92*cos(i))*bank,.17*sin(i*3+t*.49),.12+glint,.17+glint,.34+glint);
        cloud.put(a+1.6,l+.36,-5.7+.18*cos(i),9.38,7.36*bank,.21*sin(i*3+t*.39),.21+glint,.27+glint,.48+glint);
        if(glint>.03)fork(a-2,l-.83,a+1.41,l-1.27,-4.82,.044,glint*bank,i,9);
      }
      if(m==='shower'||m==='rain')for(let i=-5;i<=5;i++)if(rainHere(i)){
        const a=X(i*ZEUS.step), hit=m==='shower', h=Y(floorAt(b.x+i*ZEUS.step));
        const l=hit?h:lerp(15.7,h,smooth(.61,1,k)), power=strength*(hit?smooth(0,.14,b.t):smooth(.43,.98,k));
        fork(a,15.9,a,l,-.44,.095,power,i+seed,lod?15:28);
        fork(a,lerp(l,16,.47),a+1.16*sin(i*3+seed),lerp(l,16,.24),-.43,.052,power,i,7,1);
        if(hit){
          for(let j=-1;j<=1;j++){
            fork(a,h+.53,a+j*1.47,h+.18+1.36*rnd(seed,j),-.37,.072,power,seed+j,5,j?1:0);
            cloud.put(a+j*k*1.56,h+.85*k,-.65,2.1*sin(k*3.14),1.81*sin(k*3.14),j+k,.62,.75,1.06);
          }
        }
      }
    }
    if(m==='fallen'){
      const f=b.long-b.crumble, curl=smooth(5.33,5.67,f)*(1+.23*sin(17*(f-5.67))*Math.exp(-4*max(0,f-5.67)));
      cloud.put(s.lip.x+.23,s.lip.y-.84,-1.21,1.54*curl,1.42*curl,.55);
    }
    mesh.visible=count>0;
    geo.setDrawRange(0,count*1.5);
    pos.needsUpdate=uv.needsUpdate=true;
  };
}
