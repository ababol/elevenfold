// Six plaits of cloud. Each instance holds a cubic from the chin to its cuff.
import * as T from 'three';
import {X,Y,lerp,smooth} from './kit.js';
const {sin,cos,max}=Math;
export function locks(root,wool){
  const curves=[18,13,9].map(n=>new T.PlaneGeometry(1,1,1,n));
  const plaits=new T.InstancedMesh(curves[0],new T.ShaderMaterial({
    uniforms:{wool:{value:wool}},side:T.DoubleSide,
    vertexShader:`
    varying vec4 p;
    void main(){
      float t=uv.y, x=uv.x*2.-1.;
      vec4 a=instanceMatrix[0],b=instanceMatrix[1],c=instanceMatrix[2],d=instanceMatrix[3];
      vec3 l=mix(mix(a.xyz,b.xyz,t),mix(b.xyz,c.xyz,t),t);
      vec3 r=mix(mix(b.xyz,c.xyz,t),mix(c.xyz,d.xyz,t),t);
      vec3 q=mix(l,r,t);
      float width=a.w*(1.46-.49*t+.079*cos(28.*t+b.w));
      if(c.w>1.5){
        float curl=smoothstep(.75,1.,t);
        q.x+=.32*sin(16.*t+b.w)*sin(t*3.14159)+.91*sin(4.7*curl)*min(1.,a.y-d.y);
        width*=mix(2.12,.86,smoothstep(0.,.68,t))*(1.-.99*curl);
      }
      vec2 n=normalize(vec2(l.y-r.y,r.x-l.x)+.0001);
      q.xy+=x*n*width;
      p=vec4(x,t,b.w,c.w);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);
    }`,
    fragmentShader:`
    uniform sampler2D wool;
    varying vec4 p;
    void main(){
      vec4 m=texture2D(wool,vec2(p.x*.31+p.z,p.y*1.52));
      float u=p.x+.09*sin(p.y*18.+p.z), d=abs(u);
      if(d>.68+.28*m.a+.08*(m.g-m.r))discard;
      float twist=sin(9.*p.y+p.z);
      float rib=sin(15.*u+3.*twist)+.35*sin(36.*u+8.*twist);
      float l=.51-.50*u*u-.21*u+.33*(m.g-m.r)+.31*m.b-.21+.08*rib;
      l-=.12*smoothstep(.83,1.,p.y);
      vec3 c=mix(vec3(.15,.212,.382),vec3(1.,.94,.87),smoothstep(.05,.81,l));
      c+=vec3(.36,.16,.055)*smoothstep(.6,.9,-u);
      c*=mix(vec3(1.),vec3(.105,.175,.391),smoothstep(-.31,-.03,p.w-p.y));
      c+=vec3(.14,.28,.84)*max(0.,1.-abs(p.y-p.w)*5.);
      gl_FragColor=vec4(c,1.);
    }`
  }),15);
  const gold=new T.InstancedMesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    vertexShader:`
    varying vec2 q;
    varying float open;
    void main(){
      q=position.xy;open=instanceColor.r;
      gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
    }`,
    fragmentShader:`
    varying vec2 q;
    varying float open;
    void main(){
      float r=length(q);
      if(r>.99 || r<.59)discard;
      float a=atan(q.y,q.x), l=.52+.31*q.y-.13*q.x+.15*sin(28.*r);
      float rim=abs(r-.791);
      if(rim<.08)l*=.32+.7*smoothstep(.85,1.,sin(12.*a));
      vec3 c=mix(vec3(.21,.045,.02),vec3(1.48,.67,.085),smoothstep(.11,.87,l));
      c+=vec3(1.12,.86,.52)*(.51*smoothstep(.65,1.,sin(31.*r+2.))+.74*pow(abs(sin(a+.81)),28.));
      gl_FragColor=vec4(c*(.8+.15*open),1.);
    }`
  }),6);
  const tint=new T.Color(), mat=new T.Matrix4(), v=new T.Vector3();
  gold.setColorAt(0,tint);
  plaits.frustumCulled=gold.frustumCulled=false;
  root.add(plaits,gold);
  return (b,s,t,cloud,lod)=>{
    const k=1-b.t/b.long, m=b.mode;
    plaits.geometry=curves[lod];
    let n=0;
    s.charge=-1;
    for(let i=0;i<6;i++){
      if(cuffGone(i)||s.awake<=0)continue;
      const side=cuffSide(i), rank=2-(i>>1), active=b.lock===i, bare=cuffBare(i);
      v.set(side*(.34+.48*rank),-1.3+.14*rank,1.85).applyMatrix4(s.face);
      const start=active&&(m==='lift'||m==='comb')?smooth(0,.61,k):0;
      const moving=active&&(m==='sweep'||m==='spent'||m==='idle'&&b.turn);
      const f=moving&&b.phase<3?(m==='idle'?1-smooth(0,.9,k):1):start;
      const peek=m==='part'?smooth(0,1,k):m==='peek'?1:m==='hide'?1-smooth(0,1,k):0;
      const show=s.stand*peek, hide=s.stand*(1-peek);
      const dx=side*(1.15+2.35*rank+(2.2+rank*1.6)*s.sit+.22*sin(t*2+i));
      const dy=1.14+.24*rank+.16*sin(t*2.7+i)+s.sit*(2.5+rank*4.4);
      const staticLift=active?0:s.comb;
      let x=lerp(dx*(1-.23*staticLift),X((m==='sweep'?sweepX():b.sweep&&m==='lift'?sweepFrom():b.spot)-b.x),f);
      let y=lerp(dy+staticLift*3.64,Y(floorAt(b.spot))+1.3,f)+s.lift*(active?(b.sweep?4.7:7.92):.51);
      x=lerp(x,side*4.9,show); y=lerp(y,3.5,show);
      x=lerp(x,s.lip.x+side*1.09,hide); y=lerp(y,s.lip.y+2.24-.72*s.adjust,hide);
      const z=lerp(-1.23-.13*rank,-.55,max(f,s.stand));
      if(m==='sweep'&&active)y=1.02;
      if(bare){
        y+=.06*sin(t*16+i)+b.strike*.34*cos(t*24);
        x+=.055*sin(t*19);
      }
      const arc=active?s.lift*2.35+s.comb*1.6:0;
      const ax=v.x+side*(.56+.61*rank+hide*1.65), ay=v.y-1.82+arc;
      const trail=active&&m==='sweep'?sin(Math.PI*k):0;
      const cx=x+.4*side+sin(t*2+i)*.37-5*b.face*trail, cy=y+2.21+arc-hide*3.4-2*trail;
      const charge=active&&m==='comb'?1-b.t/1.1:-2;
      if(charge>=0){
        s.charge=charge;
        s.path.set(v.x,ax,cx,x,v.y,ay,cy,y,0,0,0,0,0,0,0,0);
      }
      const width=s.awake*(.99+.17*f+.39*hide-.19*staticLift);
      mat.set(v.x,ax,cx,x,v.y,ay,cy,y,v.z,z-.41,z,z,width,i*.731,charge,1);
      plaits.setMatrixAt(n,mat);
      // Pull a few torn tufts out of the trailing edge of the lock.
      for(let j=1;j<=3-lod;j++){
        const r=.18+.196*j, g=1-r;
        const u=v.x*g*g*g+3*ax*r*g*g+3*cx*r*r*g+x*r*r*r;
        const h=v.y*g*g*g+3*ay*r*g*g+3*cy*r*r*g+y*r*r*r;
        const dark=1-.78*smooth(-.3,0,charge-r), w=width*(1.34+.23*sin(i*8+j));
        cloud.put(u+side*(.66+.17*cos(t*2+j))-b.face*trail,h,z-.41,w,w*1.25,j*.86,dark,dark,.24+.76*dark);
      }
      const roll=bare?smooth(0,.23,b.long-b.t):0;
      const size=width*(1+.045*roll-.23*hide);
      mat.makeScale(size,size*(.48+.38*roll+.29*hide),1).setPosition(x,y,z+.12);
      gold.setMatrixAt(n,mat); gold.setColorAt(n++,tint.setRGB(+bare,0,0));
      const tail=width*(1-.58*sin(b.strike*7.14)*f);
      cloud.put(x,y-.67*width,z-.05,tail*2.46,tail*2.46,.32*side);
      cloud.put(x+side*.51,y-1.11*width,z-.07,tail*1.56,tail*1.24,side*.44);
    }
    gold.count=n;
    // In the last part each downpour hangs from the gathered shavings.
    const fall=m==='rain'?smooth(.61,1,k):m==='shower'?1:0;
    if(fall>0)for(let i=-5;i<=5;i++)if(rainHere(i)){
      const x=X(i*ZEUS.step), y=lerp(15.7,Y(floorAt(b.x+i*ZEUS.step)),fall);
      const r=m==='shower'?smooth(0,.12,b.t):smooth(0,.34,fall);
      mat.set(x,x+.42,x-.39,x,16.3,lerp(16,y,.3),lerp(16,y,.74),y,-2.14,-1.08,-1.11,-.81,
        .77*r,i*.31,2,1);
      cloud.put(x,16.38,-1.45,6.52*r,4.52*r,.19*sin(i*3),.17,.23,.43);
      plaits.setMatrixAt(n++,mat);
    }
    plaits.count=n;
    plaits.instanceMatrix.needsUpdate=gold.instanceMatrix.needsUpdate=gold.instanceColor.needsUpdate=true;
  };
}
