// Heart of the Sun. One sheet of cut colour, ordered back to front.
// All lengths in metres. Only the hot strip is shaded in lane coordinates.
import * as T from 'three';
import {S,X,Y} from './kit.js';
const {sin,cos,min,max,PI}=Math;
const clamp=t=>min(1,max(0,t)), ease=t=>(t=clamp(t),t*t*(3-2*t));
const wine=[.105,.002,.014], coral=[1.16,.06,.021], amber=[1.97,.65,.028],
      gold=[2.6,1.56,.19], white=[4.4,3.8,1.94];

export function makeSunbeam({scene,camera}){
  const g=new T.BufferGeometry(),clock={value:new T.Vector3()};
  const pos=new T.BufferAttribute(new Float32Array(1600*3),3).setUsage(T.DynamicDrawUsage);
  const ink=new T.BufferAttribute(new Float32Array(1600*4),4).setUsage(T.DynamicDrawUsage);
  const indices=new T.BufferAttribute(new Uint16Array(1200*3),1).setUsage(T.DynamicDrawUsage);
  g.setAttribute('position',pos);g.setAttribute('paint',ink);g.setIndex(indices);
  g.setDrawRange(0,3);
  const mesh=new T.Mesh(g,new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    uniforms:{clock},
    vertexShader:`
      attribute vec4 paint; varying vec4 c;
      void main(){
        c=paint;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        // Keep the lane in the road plane but let the fighters cover it.
        if(c.a<0.)gl_Position.z+=.00045*gl_Position.w;
      }`,
    fragmentShader:`
      uniform vec3 clock; varying vec4 c;
      void main(){
        if(c.a>=0.) {gl_FragColor=c;return;}
        float x=c.x, t=clock.x, end=clock.y;
        float drain=smoothstep(.0,.087,end-.0028*x);
        float y=c.y/max(.001,1.-drain);
        float p=x-33.*t, wave=sin(p*3.1+y*1.9+.9*sin(p*2.3));
        float r=abs(y);
        float arc=fract(.121*(p+.92*r*r+.71*sin(p*.87)));
        float rim=smoothstep(.923,.994,arc);
        float width=1.018+.056*exp(-x)+.033*wave+.042*rim;
        float a=(1.-smoothstep(width-.034,width+.015,r))*(1.-drain)*clock.z;
        vec3 col=mix(vec3(.052,.0,.011),vec3(.94,.014,.002),1.-smoothstep(.76,.83,r/width));
        float tongue= .59+.109*wave+.06*sin(p*1.35+y*3.)+.11*rim;
        col=mix(col,vec3(1.25,.48,.002),1.-smoothstep(tongue-.04,tongue+.02,r));
        float core=.24+.115*sin(p*1.8-y*4.)+.21*rim+.2*exp(-x);
        col=mix(col,vec3(2.62,2.38,1.28),1.-smoothstep(core,core+.08,r));
        gl_FragColor=vec4(mix(col,vec3(3.2,1.94,.39),rim*step(arc,.981)*.82),a);
      }`
  }));
  mesh.layers.set(1);mesh.visible=false;mesh.frustumCulled=false;mesh.renderOrder=1;scene.add(mesh);
  const source=new T.Vector3(),wrist=new T.Vector3(),heart=new T.Vector3();
  let n,count,first;
  function begin(){first=n}
  function pair(x,y,z,dx,dy,color,a){
    pos.setXYZ(n,x-dx,y-dy,z);pos.setXYZ(n+1,x+dx,y+dy,z);
    for(let i=n;i<n+2;i++)ink.setXYZW(i,color[0],color[1],color[2],a);
    if(n>first){
      indices.setXYZ(count,n-2,n-1,n);
      indices.setXYZ(count+3,n,n-1,n+1);
      count+=6;
    }
    n+=2;
  }
  // Project the same joint onto both paint planes. The fan reaches
  // towards the camera, so simply copying x and y leaves a visible gap.
  function project(p,z){
    const c=camera.position,k=(z-c.z)/(p.z-c.z);
    p.set(c.x+k*(p.x-c.x),c.y+k*(p.y-c.y),z);
  }
  // The rolls of sunlight never drift past the wrist. The trailing edge
  // is pulled off the disc just before the held drawing.
  function gather(D,sun,t,d){
    const arm=D.shoulders[d>0?0:1];
    arm.tip.getWorldPosition(wrist);arm.heart.getWorldPosition(heart);
    project(wrist,-4);
    sun(-4,source);
    const start=ease((t-1.01)/.24),dx=wrist.x-source.x,dy=wrist.y-source.y;
    const len=max(.01,Math.hypot(dx,dy));
    for(let j=-1;j<=1;j++){
      const end=ease((t-.04-.07*Math.abs(j))/.46);
      if(end<=start)continue;
      for(let layer=0;layer<3;layer++){
        begin();
        for(let i=0;i<=36;i++){
          const u=i/36, f=start+(end-start)*u, arch=sin(f*PI);
          const phase=f*11-t*15+j*2;
          const bend=clamp(len/13)*arch*(j*(1.6+.83*sin(phase*.5))+.54*sin(phase))+.52*j*(1-f);
          const twist=sin(f*PI*1.6)*arch;
          const x=source.x+dx*f-dy/len*bend+d*.96*twist;
          const y=source.y+dy*f+dx/len*bend+.44*arch-.92*twist;
          const r=(j?.43:.97)*(1-.59*f)*(.86+.32*sin(phase))*ease(u*5)*ease((1-u)*5)*ease(end*2.7);
          const w=r*(layer===0?1:layer===1?.81:.37+.23*cos(phase));
          pair(x,y,-4,-dy/len*w,dx/len*w,layer===0?wine:layer===1?amber:white,ease((t-.09)*6)*ease((end-start)*5));
        }
      }
    }
    const end=ease((t-.42)/.43);
    if(!end||start===1)return;
    project(wrist,-.55);project(heart,-.55);
    for(let j=-1;j<=1;j+=2){
      for(let layer=0;layer<2;layer++){
        begin();
        for(let i=0;i<=22;i++){
          const u=i/22, f=start+(end-start)*u, arch=sin(PI*f);
          const x=wrist.x+(heart.x-wrist.x)*f-d*arch*(1.23+j*.5);
          const y=wrist.y+(heart.y-wrist.y)*f-.61*arch;
          const w=arch*(.16+.06*cos(f*13-t*20))*(layer?.58:1);
          pair(x,y,-.55,w,0,layer?white:amber,1);
        }
      }
    }
  }
  // Paint across each board, with a bright lip on its near edge.
  // Leave the middle for the warning strip (drawn afterwards).
  function road(x,d,length,t,shot,rest){
    const warm=ease((t-.63)/.6),cool=1-ease(rest/.55);
    if(!warm||!cool)return;
    const power=shot<0?0:cool, glow=shot<0?warm*.7:power;
    for(let i=0;i<66;i++){
      const s=i*length/66;
      if(shot<0&&s>5.2*warm)break;
      const a=glow*(shot<0?ease((5.2*warm-s)/2):1)*(.78+.2*cos(i*4.6));
      for(let j=0;j<2;j++){
        begin();
        for(let k=0;k<2;k++){
          const px=x+d*(s+k*(length/66-.046)), py=Y(LEVEL.floor(px/S))+.05;
          const z=j?1.39:-1.84;
          pair(px,py,z,0,0,j?gold:coral,a);
          pos.setZ(n-2,j?1.32:-1.84);
          pos.setZ(n-1,j?1.84:1.32);
          if(!j)ink.setXYZW(n-1,1.8,.52,.014,.8*a);
        }
      }
    }
    if(!power)return;
    // Pressure runs low across the boards, kicked away from the shooter.
    for(let i=0;i<14;i++){
      const f=clamp((shot-.006*(i%6))/.48),h=sin(f*PI);
      if(f===0||f===1)continue;
      const base=2.58*i+f*(2.3+1.3*sin(i*7));
      begin();
      for(let j=0;j<=8;j++){
        const u=j/8,px=x+d*(base+u*2.7*h);
        const y=Y(LEVEL.floor(px/S))+.15+h*(.21+.4*sin(u*PI)*sin(u*PI)+.14*cos(i));
        pair(px,y,-.68,0,h*.18*sin(PI*u),j>5?gold:amber,h*.82*power);
      }
    }
  }
  // Three flaring points lead the eye along the lane before ignition.
  function crown(x,y,d,t,shot,rest){
    const focus=ease((t-.75)/.49),burst=ease(shot/.045)*(1-ease((shot-.055)/.17));
    const a=focus*(1-ease(shot/.38))*(1-ease(rest/.09));
    if(!a)return;
    for(let j=-1;j<=1;j++){
      const reach=(j===0?3.7:2.27)*focus+burst*1.35;
      for(let layer=0;layer<3;layer++){
        begin();
        for(let i=0;i<=15;i++){
          const u=i/15, taper=(1-u)*(1-u), h=sin(u*PI);
          const py=y+j*(.39+.42*h+.11*u);
          const r=(j===0?.64:.29)*taper*(layer===0?1:layer===1?.79:.46);
          pair(x+d*reach*u,py,-.49,0,r,layer===0?wine:layer===1?amber:white,a);
        }
      }
    }
  }
  function smoke(x,y,d,rest){
    if(!rest)return;
    for(let j=0;j<2;j++){
      const f=clamp((rest-.062*j)/.43),a=sin(PI*f);
      if(f===0||f===1)continue;
      begin();
      for(let i=0;i<=18;i++){
        const u=i/18,phi=u*5.85+1.37*j+f*2.7;
        const px=x+d*(.5+ease(f*2)*(2.94+.9*j)+.61*cos(phi)+.64*u);
        const py=y+.3*j-.35+f*.9+u*(1.46+f*1.6)+.36*sin(phi);
        const r=a*sin(PI*u)*(.39+.15*cos(phi));
        pair(px,py,-.58,r,.08*a*sin(phi),wine,.83*a);
      }
    }
  }
  function scrape(D,d,shot,rest){
    const a=ease(shot/.065)*(1-ease((rest-.06)/.32));
    if(!a)return;
    for(const h of D.hips){
      h.claws.getWorldPosition(wrist);
      const x=wrist.x,z=h.a*d<0?.93:-.96;
      for(let j=0;j<3;j++){
        begin();
        for(let i=0;i<=4;i++){
          const u=i*.25,px=x+d*(u-.42)*1.58;
          const py=Y(LEVEL.floor(px/S))+.07;
          pair(px,py,z+j*.22,0,0,i===0?amber:wine,a);
          pos.setZ(n-1,z+j*.22+.17*sin(u*PI));
        }
      }
    }
  }
  function bolt(x,y,d,B,shot,rest,cut){
    const length=(B.long-B.from)*S;
    clock.value.set(shot,cut?rest*1.65:rest,cut?.84*(1-ease(rest/.105)):1);
    begin();
    for(let i=0;i<2;i++){
      const s=i*length;
      pair(x+d*s,y,0,0,B.half*S*1.2,white,1);
      ink.setXYZW(n-2,s,-1.2,0,-1);ink.setXYZW(n-1,s,1.2,0,-1);
    }
  }
  return (dt,now,D,sun)=>{
    mesh.visible=false;
    const b=boss,q=b.beam;
    if(!D||!D.root.visible||q?.kind!=='heart'||q.t<0||(b.mode!=='beamWarn'&&b.mode!=='beam'))return;
    const B=BEAM.heart,t=q.t,d=q.dir,x=X(b.x+d*B.from),y=B.up*S;
    const shot=t-B.load,rest=q.out||max(0,shot-B.fire);
    n=count=0;
    road(x,d,(B.long-B.from)*S,t,shot,rest);
    if(t<B.load-.25)gather(D,sun,t,d);
    scrape(D,d,shot,rest);
    crown(x,y,d,t,shot,rest);
    smoke(x,y,d,rest);
    if(firing(b)||rest>0&&rest<(q.out?.105:.192))bolt(x,y,d,B,shot,rest,q.out);
    if(!count)return;
    g.setDrawRange(0,count);
    pos.needsUpdate=ink.needsUpdate=indices.needsUpdate=true;
    mesh.visible=true;
  };
}
// How much of its light the sun has lost to the dragon, 0 to 1. level.js asks once at the start of every picture and keeps it in morning.drain (areas.js). A stand-in: only the clock is right, nothing in the sky reads it yet.
let lost = 0;
export function sunDrain(dt) {
  const q = boss.beam?.kind === 'heart' && boss.phase === 2 ? boss.beam : null, B = BEAM.heart;
  if (q && q.t >= 0 && q.t < B.load + 0.12) return lost = T.MathUtils.smoothstep(q.t, 0.15, B.load - 0.25);
  return lost = Math.max(0, lost - dt / 1.1);
}
