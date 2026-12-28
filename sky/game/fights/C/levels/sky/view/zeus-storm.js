// Thunder runs from the moustache to each exposed shelf, leaving the hollow safe.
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
    transparent:true,depthWrite:false,forceSinglePass:true,side:T.DoubleSide,
    vertexShader:`attribute vec3 light; varying vec3 p;
    void main(){p=light; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 p;
    void main(){
      float r=abs(p.x);
      vec3 rim=mix(vec3(.034,.064,.39),vec3(.11,.037,.27),p.z);
      vec3 c=mix(rim,vec3(.12,.37,1.3),(1.-smoothstep(.46,.85,r)));
      c=mix(c,vec3(2.,1.16,.22),1.-smoothstep(.27,.53,r));
      c=mix(c,vec3(4.,4.,5.),1.-smoothstep(.16,.3,r));
      gl_FragColor=vec4(c,p.y*(1.-smoothstep(.59,1.,r)));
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
  return (b,s,t,cloud,lod,quiet)=>{
    count=0;limit=lod===0?1940:lod===1?1168:688;
    light.visible=false;
    const m=b.mode, strength=quiet?.63:1, k=1-b.t/b.long, seed=Math.floor(t*(quiet?4:13));
    const x=X(b.spot-b.x), y=b.summit&&b.phase===3?15.35:Y(floorAt(b.spot));
    if(b.slammed>0){
      const f=1-b.slammed/.45;
      for(let j=0;j<10;j++){
        const a=j*2.39;
        cloud.put(x+cos(a)*(1+f*3.35),y+f*(1+.86*sin(a)),-.62,2.4*(1-f),1.87*(1-f),a);
        fork(x,y+.51,x+4*cos(a)*f,y+.24+2.6*f*Math.abs(sin(a)),-.34,.14,strength*(1-f),seed+j,6,j%2);
      }
    }
    if(m==='gulp'||m==='laugh'){
      const age=kingAge(b), power=strength*(m==='gulp'?smooth(.14,.81,k):smooth(1.7,.7,age));
      for(let d=-1;d<=1;d+=2){
        fork(s.lip.x+.43*d,s.lip.y,d*2.83,10.06,-.48,.096,power,seed+d,11);
        if(m!=='laugh')continue;
        let a=d*2.83,h=10.06;
        for(let i=2;i>=0;i--){
          const l=b.ledges[i], v=kingShock(b,i);
          const edge=X(l.x-b.x+(d<0?0:l.w)), top=Y(l.y);
          const f=smooth(-.32,.08,v), glow=strength*smooth(.67,.26,v);
          if(f>0&&glow>0&&d*edge>1.55){
            const u=lerp(a,edge,f),w=lerp(h,top,f);
            fork(a,h,u,w,-.24,.161,glow,seed+i,9);
            fork(u,w,d*1.55,top+.16,-.26,.123,glow*f,seed-i,9,1);
            fork(u,w,u+.89*d,w+.81,-.32,.074,glow,seed,6);
            light.visible=true; light.position.set(u,w,-.13); light.scale.setScalar(4.1); light.material.opacity=.58*glow;
          }
          a=edge;h=top;
        }
      }
    }
    const bank=s.stand*(m==='fallen'?1-smooth(0,2.3,b.long-b.crumble):1);
    if(bank>0){
      const at=m==='feel'?smooth(0,.78,k):b.slammed/.45;
      const path=lerp(-14+6*sin(3*t),x,at);
      for(let i=-7;i<=7;i++){
        const a=i*3.67+.78*sin(t*.71+i*4), l=18.41+1.23*sin(.47*t+i*3.73)+.11*i*i+7*(1-bank);
        const glint=(quiet?.26:.95)*Math.exp(-.071*(a-path)**2)*(.72+.18*sin(12*t));
        const w=10.6+3.1*cos(7*i);
        cloud.put(a,l+3,-11+.18*cos(i),w*1.66,13*bank,.27*sin(i*3+t*.49),.17,.23,.46);
        cloud.put(a,l,-9+.24*sin(i),w,bank*(6.73+1.85*cos(i*4)),.43*sin(i*1.8+t*.43),.22+glint,.29+glint,.54+glint);
        if(lod<2)cloud.put(a+1.67,l-.84,-8+.19*cos(i),w*.61,bank*4.9,.53*sin(i*3+t*.31),.31+.64*glint,.39+.71*glint,.68+.64*glint);
      }
    }
    mesh.visible=count>0;
    geo.setDrawRange(0,count*1.5);
    pos.needsUpdate=uv.needsUpdate=true;
  };
}
